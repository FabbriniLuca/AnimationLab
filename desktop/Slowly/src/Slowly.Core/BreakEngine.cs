namespace Slowly.Core;

public enum BreakKind { Eyes, Posture, Movement, Long }
public enum SessionState { Available, Locked, Suspended, Paused }
public sealed record BreakRule(BreakKind Kind, TimeSpan Interval, TimeSpan Duration, bool Enabled = true);
public sealed record Reminder(BreakKind Kind, TimeSpan Duration, IReadOnlyList<BreakKind> Due);
public sealed record ActiveBreak(BreakKind Kind, TimeSpan Required, TimeSpan Elapsed);

/// <summary>Deterministic state machine. No wall clock, UI, input monitoring or threads.</summary>
public sealed class BreakEngine
{
    public static IReadOnlyList<BreakRule> DefaultRules { get; } = Array.AsReadOnly(new[]
    {
        new BreakRule(BreakKind.Eyes, TimeSpan.FromMinutes(20), TimeSpan.FromSeconds(20)),
        new BreakRule(BreakKind.Posture, TimeSpan.FromMinutes(30), TimeSpan.FromMinutes(1)),
        new BreakRule(BreakKind.Movement, TimeSpan.FromMinutes(60), TimeSpan.FromMinutes(5)),
        new BreakRule(BreakKind.Long, TimeSpan.FromMinutes(120), TimeSpan.FromMinutes(15))
    });
    private BreakRule[] rules;
    private readonly Dictionary<BreakKind, TimeSpan> work;
    private TimeSpan clock, snoozeUntil, away;
    private SessionState session;
    public ActiveBreak? Active { get; private set; }
    public bool Suppressed { get; private set; }
    public BreakEngine(IEnumerable<BreakRule>? rules = null)
    {
        this.rules = (rules ?? DefaultRules).OrderBy(r => r.Duration).ToArray();
        if (this.rules.Length != 4 || this.rules.Select(r => r.Kind).Distinct().Count() != 4 ||
            this.rules.Any(r => !Enum.IsDefined(r.Kind) || r.Interval <= TimeSpan.Zero || r.Duration <= TimeSpan.Zero))
            throw new ArgumentException("Exactly four unique, positive rules are required.", nameof(rules));
        work = this.rules.ToDictionary(r => r.Kind, _ => TimeSpan.Zero);
    }
    public TimeSpan Worked(BreakKind kind) => work[kind];
    public Reminder? Pending
    {
        get
        {
            var due = rules.Where(r => r.Enabled && work[r.Kind] >= r.Interval).ToArray();
            if (due.Length == 0) return null;
            var chosen = due[^1];
            return new Reminder(chosen.Kind, chosen.Duration, due.Select(r => r.Kind).ToArray());
        }
    }
    public Reminder? Visible => Active is null && session == SessionState.Available &&
        !Suppressed && clock >= snoozeUntil ? Pending : null;

    /// <summary>Host supplies trusted elapsed time. Idle is only a visibility hint, never proof of rest.</summary>
    public void Advance(TimeSpan elapsed, SessionState state = SessionState.Available, bool idle = false)
    {
        if (elapsed < TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(elapsed));
        clock += elapsed;
        Suppressed = idle;
        if (state != SessionState.Available)
        {
            Active = null; // Lock/suspend cannot silently complete a user-started break.
            if (state == SessionState.Paused) away = TimeSpan.Zero;
            else away += elapsed;
            session = state;
            return;
        }
        if (session != SessionState.Available)
        {
            // Only a known lock/suspend absence of at least 15 min resets continuous work.
            if (away >= rules.Single(r => r.Kind == BreakKind.Long).Duration) ResetCovered(TimeSpan.MaxValue);
            away = TimeSpan.Zero;
        }
        session = state;
        if (Active is { } active)
        {
            var progressed = active.Elapsed + elapsed;
            if (progressed >= active.Required)
            {
                ResetCovered(active.Required);
                work[active.Kind] = TimeSpan.Zero;
                if (active.Kind is BreakKind.Movement or BreakKind.Long) work[BreakKind.Long] = TimeSpan.Zero;
                Active = null;
                snoozeUntil = clock;
                // Excess elapsed is deliberately not charged as work after a break.
            }
            else Active = active with { Elapsed = progressed };
            return;
        }
        foreach (var kind in work.Keys) work[kind] += elapsed;
    }
    public bool StartBreak()
    {
        if (Visible is not { } reminder) return false;
        Active = new(reminder.Kind, reminder.Duration, TimeSpan.Zero);
        return true;
    }
    public bool StartBreak(BreakKind kind)
    {
        if (Active is not null || session != SessionState.Available) return false;
        var rule = rules.Single(r => r.Kind == kind);
        Active = new(kind, rule.Duration, TimeSpan.Zero);
        return true;
    }
    public void Reconfigure(BreakSchedule schedule)
    {
        if (!schedule.IsValid()) throw new ArgumentException("Invalid break schedule.", nameof(schedule));
        // Preserve accrued work and any active break's originally agreed duration.
        rules = schedule.Rules().OrderBy(r => r.Duration).ToArray();
    }
    public void CancelBreak() => Active = null;
    public void Snooze(TimeSpan duration)
    {
        if (duration <= TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(duration));
        if (Active is not null) return;
        snoozeUntil = clock + duration;
    }
    private void ResetCovered(TimeSpan duration)
    {
        foreach (var rule in rules.Where(r => r.Duration <= duration)) work[rule.Kind] = TimeSpan.Zero;
        // A confirmed movement break interrupts continuous work. Microbreaks do not.
        if (duration >= rules.Single(r => r.Kind == BreakKind.Movement).Duration)
            work[BreakKind.Long] = TimeSpan.Zero;
    }
}

namespace Slowly.Core;

public enum ActivityMode { Work, Study }
public enum PomodoroPhase { Ready, Focus, BreakReady, ShortBreak, LongBreak, FocusReady, SmallStep, SmallStepComplete }

public sealed record PomodoroSettings
{
    public int FocusMinutes { get; init; } = 25;
    public int ShortBreakMinutes { get; init; } = 5;
    public int LongBreakMinutes { get; init; } = 15;
    public int SessionsBeforeLongBreak { get; init; } = 4;
    public bool IsValid() => FocusMinutes is >= 1 and <= 180 && ShortBreakMinutes is >= 1 and <= 60
        && LongBreakMinutes >= ShortBreakMinutes && LongBreakMinutes <= 120 && SessionsBeforeLongBreak is >= 2 and <= 12;
}

/// <summary>Explicit starts at every boundary. Offline reading counts as focus; lock,
/// suspend and unknown process stalls pause the session until the user resumes.</summary>
public sealed class PomodoroEngine
{
    private PomodoroSettings settings;
    private SessionState session;
    private TimeSpan required;
    public PomodoroEngine(PomodoroSettings? settings = null) { this.settings = new(); Reconfigure(settings ?? new()); }
    public PomodoroPhase Phase { get; private set; } = PomodoroPhase.Ready;
    public bool IsPaused { get; private set; }
    public int CompletedSessions { get; private set; }
    public TimeSpan Elapsed { get; private set; }
    public bool Running => Phase is PomodoroPhase.Focus or PomodoroPhase.ShortBreak or PomodoroPhase.LongBreak or PomodoroPhase.SmallStep;
    public bool IsBreak => Phase is PomodoroPhase.ShortBreak or PomodoroPhase.LongBreak;
    public bool Waiting => Phase is PomodoroPhase.BreakReady or PomodoroPhase.FocusReady or PomodoroPhase.SmallStepComplete;
    public bool NextBreakIsLong => CompletedSessions > 0 && CompletedSessions % settings.SessionsBeforeLongBreak == 0;
    public TimeSpan Remaining => Running ? required - Elapsed : TimeSpan.FromMinutes(Phase == PomodoroPhase.BreakReady
        ? (NextBreakIsLong ? settings.LongBreakMinutes : settings.ShortBreakMinutes) : settings.FocusMinutes);
    public void Reconfigure(PomodoroSettings proposed)
    {
        if (!proposed.IsValid()) throw new ArgumentException("Invalid Pomodoro settings.", nameof(proposed));
        settings = proposed; // The duration agreed at the start of the running phase remains unchanged.
    }
    public void StartOrResume()
    {
        if (session != SessionState.Available) return;
        if (Running) { IsPaused = false; return; }
        Phase = Phase == PomodoroPhase.BreakReady ? (NextBreakIsLong ? PomodoroPhase.LongBreak : PomodoroPhase.ShortBreak) : PomodoroPhase.Focus;
        required = TimeSpan.FromMinutes(Phase switch { PomodoroPhase.Focus => settings.FocusMinutes, PomodoroPhase.LongBreak => settings.LongBreakMinutes, _ => settings.ShortBreakMinutes });
        Elapsed = TimeSpan.Zero; IsPaused = false;
    }
    public void Pause() { if (Running) IsPaused = true; }
    public bool StartSmallStep()
    {
        if(session != SessionState.Available || Running || Phase == PomodoroPhase.BreakReady) return false;
        Phase = PomodoroPhase.SmallStep; required = TimeSpan.FromMinutes(5); Elapsed = TimeSpan.Zero; IsPaused = false; return true;
    }
    public void Reset() { Phase = PomodoroPhase.Ready; Elapsed = required = TimeSpan.Zero; CompletedSessions = 0; IsPaused = false; }
    public void Advance(TimeSpan delta, SessionState state = SessionState.Available)
    {
        if (delta < TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(delta));
        session = state;
        if (state != SessionState.Available) { Pause(); return; }
        if (!Running || IsPaused) return;
        var remaining = required - Elapsed;
        if (delta < remaining) { Elapsed += delta; return; }
        if (Phase == PomodoroPhase.SmallStep) Phase = PomodoroPhase.SmallStepComplete;
        else if (Phase == PomodoroPhase.Focus) { CompletedSessions++; Phase = PomodoroPhase.BreakReady; }
        else Phase = PomodoroPhase.FocusReady;
        Elapsed = TimeSpan.Zero; required = TimeSpan.Zero;
        // Excess time is deliberately not carried across a phase awaiting explicit user action.
    }
}

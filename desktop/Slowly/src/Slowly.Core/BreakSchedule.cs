namespace Slowly.Core;

public sealed record BreakPreference
{
    public bool Enabled { get; init; } = true;
    public int IntervalMinutes { get; init; }
    public int DurationSeconds { get; init; }
    public bool IsValid() => IntervalMinutes is >= 1 and <= 1440 && DurationSeconds is >= 5 and <= 3600;
}

public sealed record BreakSchedule
{
    public BreakPreference Eyes { get; init; } = new() { IntervalMinutes = 20, DurationSeconds = 20 };
    public BreakPreference Posture { get; init; } = new() { IntervalMinutes = 30, DurationSeconds = 60 };
    public BreakPreference Movement { get; init; } = new() { IntervalMinutes = 60, DurationSeconds = 300 };
    public BreakPreference Long { get; init; } = new() { IntervalMinutes = 120, DurationSeconds = 900 };
    public BreakPreference For(BreakKind kind) => kind switch { BreakKind.Eyes => Eyes, BreakKind.Posture => Posture, BreakKind.Movement => Movement, _ => Long };
    public bool IsValid() => Eyes is not null && Posture is not null && Movement is not null && Long is not null
        && Enum.GetValues<BreakKind>().All(k => For(k).IsValid())
        && Eyes.DurationSeconds <= Posture.DurationSeconds && Posture.DurationSeconds <= Movement.DurationSeconds
        && Movement.DurationSeconds <= Long.DurationSeconds;
    public IReadOnlyList<BreakRule> Rules() => Enum.GetValues<BreakKind>().Select(k => new BreakRule(k,
        TimeSpan.FromMinutes(For(k).IntervalMinutes), TimeSpan.FromSeconds(For(k).DurationSeconds), For(k).Enabled)).ToArray();
}

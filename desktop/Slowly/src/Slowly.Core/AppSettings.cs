namespace Slowly.Core;

public enum PresenceMode { Always, OnReminder }
public sealed record AppSettings
{
    public int Version { get; init; } = 1;
    public string Language { get; init; } = "it";
    public PresenceMode Presence { get; init; } = PresenceMode.Always;
    public ActivityMode Mode { get; init; } = ActivityMode.Work;
    public PomodoroSettings Pomodoro { get; init; } = new();
    public bool Audio { get; init; }
    public bool OccasionalBreakUpdates { get; init; } = true;
    public bool FocusCoachEnabled { get; init; } = true;
    public string UserName { get; init; } = "Luca";
    public int CoachIntervalMinutes { get; init; } = 15;
    public string MotivationVideoPath { get; init; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Videos", "Motivation", "can you take one more step@davidgoggins.mp4");
    public bool Animations { get; init; } = true;
    public bool CompanionEnabled { get; init; } = true;
    public CompanionStyle CompanionStyle { get; init; } = CompanionStyle.Balanced;
    public bool CompanionReading { get; init; } = true;
    public bool CompanionTyping { get; init; } = true;
    public bool CompanionWalking { get; init; } = true;
    public bool ReducedMotion { get; init; }
    public int MascotSize { get; init; } = 200;
    public double AnimationSpeed { get; init; } = 1;
    public bool StartWithWindows { get; init; }
    public BreakSchedule Schedule { get; init; } = new();
    public int SnoozeMinutes { get; init; } = 5;
    public int IdleSeconds { get; init; } = 120;
    public int? PixelX { get; init; }
    public int? PixelY { get; init; }
    public bool IsValid() => Version == 1 && Language is "it" or "en" && Enum.IsDefined(Presence) && Enum.IsDefined(CompanionStyle)
        && Enum.IsDefined(Mode) && Pomodoro is not null && Pomodoro.IsValid()
        && MotivationVideoPath is { Length: > 0 and <= 32767 } && Path.IsPathFullyQualified(MotivationVideoPath)
        && UserName is { Length: > 0 and <= 40 } && !string.IsNullOrWhiteSpace(UserName) && !UserName.Any(char.IsControl)
        && CoachIntervalMinutes is >= 10 and <= 60
        && SnoozeMinutes is >= 1 and <= 60 && IdleSeconds is >= 30 and <= 3600
        && MascotSize is >= 120 and <= 320 && double.IsFinite(AnimationSpeed) && AnimationSpeed is >= .5 and <= 1.5
        && Schedule is not null && Schedule.IsValid()
        && PixelX.HasValue == PixelY.HasValue;
}

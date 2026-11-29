namespace Slowly.Core;

public enum CompanionStyle { Quiet, Balanced, Lively }
public readonly record struct CompanionActivity(MascotPose Pose, TimeSpan Elapsed);

/// <summary>Offline, deterministic work companionship. Call with monotonic animation time.
/// Pauses, previews, dragging and reminders reset the plan; they never accrue activities.</summary>
public sealed class CompanionScheduler
{
    private TimeSpan origin, last;
    private bool running;
    private AppSettings? previous;
    public void Reset() { running = false; }
    public CompanionActivity Update(TimeSpan now, AppSettings settings, bool working)
    {
        if (now < last) throw new ArgumentOutOfRangeException(nameof(now));
        last = now;
        if (!working || settings.Presence != PresenceMode.Always || !settings.CompanionEnabled
            || !settings.Animations || settings.ReducedMotion)
        { running = false; return new(MascotPose.Idle, TimeSpan.Zero); }
        if (!running || previous is null || previous.CompanionStyle != settings.CompanionStyle
            || previous.CompanionReading != settings.CompanionReading || previous.CompanionTyping != settings.CompanionTyping
            || previous.CompanionWalking != settings.CompanionWalking)
        { origin = now; running = true; previous = settings; }
        var plan = new List<(MascotPose Pose, double Seconds)>();
        var rest = settings.CompanionStyle switch { CompanionStyle.Quiet => 18, CompanionStyle.Lively => 3, _ => 6 };
        var dwell = settings.CompanionStyle switch { CompanionStyle.Quiet => 64, CompanionStyle.Lively => 16, _ => 32 };
        void Add(MascotPose pose, double seconds) => plan.Add((pose, seconds));
        Add(MascotPose.Idle, rest);
        if (settings.CompanionReading) { Add(MascotPose.ReadEnter, 2); Add(MascotPose.Read, dwell); Add(MascotPose.ReadExit, 2); Add(MascotPose.Idle, rest); }
        Add(MascotPose.LookAround, 6); Add(MascotPose.Idle, rest);
        if (settings.CompanionTyping) { Add(MascotPose.TypingEnter, 2); Add(MascotPose.Typing, dwell + 8); Add(MascotPose.TypingExit, 2); Add(MascotPose.Idle, rest); }
        if (settings.CompanionWalking) { Add(MascotPose.Walk, 4); Add(MascotPose.Idle, rest); }
        var elapsed = (now - origin).TotalSeconds % plan.Sum(p => p.Seconds);
        foreach (var phase in plan)
        {
            if (elapsed < phase.Seconds) return new(phase.Pose, TimeSpan.FromSeconds(elapsed));
            elapsed -= phase.Seconds;
        }
        return new(MascotPose.Idle, TimeSpan.Zero);
    }
}

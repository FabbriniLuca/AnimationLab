namespace Slowly.Core;

public enum MascotPose { Idle, Appear, Wave, EyeRest, Stretch, Drink, Sleep, Celebrate, Disappear, Impatient, Walk, Read, ReadEnter, ReadExit, Typing, TypingEnter, TypingExit, LookAround }

public sealed record AnimationClip
{
    public string Id { get; init; } = "";
    public double DurationSeconds { get; init; }
    public int Frames { get; init; }
    public bool Loop { get; init; }
    public string Directory { get; init; } = "";
    public bool IsValid() => DurationSeconds is > 0 and <= 60 && Frames is > 0 and <= 3600
        && Id.Length > 0 && Directory.Length > 0 && !Directory.Contains("..") && !Path.IsPathRooted(Directory);
    public int FrameIndex(TimeSpan elapsed, int fps, double speed = 1)
    {
        var seconds = Math.Max(0, elapsed.TotalSeconds * speed);
        if (Loop) seconds %= DurationSeconds;
        return Math.Clamp((int)Math.Min(int.MaxValue, Math.Floor(seconds * fps)), 0, Frames - 1);
    }
}

public sealed record AnimationManifest
{
    public int SchemaVersion { get; init; }
    public string Character { get; init; } = "";
    public string Format { get; init; } = "";
    public int Fps { get; init; }
    public int FrameWidth { get; init; }
    public int FrameHeight { get; init; }
    public AnimationClip[] Clips { get; init; } = [];
    public bool IsValid() => SchemaVersion == 1 && Format == "png-sequence" && Fps is >= 1 and <= 60
        && FrameWidth is >= 32 and <= 1024 && FrameHeight is >= 32 and <= 1024
        && Clips.Length == Enum.GetValues<MascotPose>().Length && Clips.All(c => c.IsValid()) && Clips.Select(c => c.Id).Distinct().Count() == Clips.Length
        && Enum.GetValues<MascotPose>().All(p => Clips.Any(c => c.Id == Id(p)));
    public static string Id(MascotPose pose) => pose switch { MascotPose.EyeRest => "eye_rest", MascotPose.ReadEnter => "read_enter", MascotPose.ReadExit => "read_exit", MascotPose.TypingEnter => "typing_enter", MascotPose.TypingExit => "typing_exit", MascotPose.LookAround => "look_around", _ => pose.ToString().ToLowerInvariant() };
}

public readonly record struct AnimationDisplay(MascotPose Pose, TimeSpan Elapsed, bool Visible, bool Preview, bool Transient = false);

/// <summary>Monotonic-time animation sequencing, independent of the WPF rendering clock.</summary>
public sealed class AnimationDirector
{
    private MascotPose? transient;
    private TimeSpan started, duration, baseStarted;
    private MascotPose basePose;
    private bool shown, lastWanted, preview;
    private MascotPose? next;
    private TimeSpan lastTime;
    public static TimeSpan Duration(MascotPose pose) => TimeSpan.FromSeconds(pose switch
    {
        MascotPose.Read or MascotPose.Typing => 8, MascotPose.Idle or MascotPose.Sleep or MascotPose.LookAround => 6, MascotPose.Walk or MascotPose.Stretch or MascotPose.Drink => 4,
        MascotPose.EyeRest or MascotPose.Impatient => 3, _ => 2
    });
    public void Play(MascotPose pose, TimeSpan now, bool isPreview = false)
    {
        if (now < lastTime) throw new ArgumentOutOfRangeException(nameof(now));
        transient = pose; started = now; duration = Duration(pose); preview = isPreview; shown = true;
        next = null;
    }
    public void PlayThen(MascotPose first, MascotPose second, TimeSpan now) { Play(first, now); next = second; }
    public AnimationDisplay Update(TimeSpan now, bool wanted, MascotPose restingPose, bool blocked = false, bool reduced = false)
    {
        if (now < lastTime) throw new ArgumentOutOfRangeException(nameof(now));
        lastTime = now;
        if (blocked) { transient = next = null; shown = false; lastWanted = false; preview = false; return new(restingPose, TimeSpan.Zero, false, false); }
        if (basePose != restingPose) { basePose = restingPose; baseStarted = now; }
        if (reduced)
        {
            if (preview && transient is { } example && now - started < duration) return new(example, Duration(example) / 2, true, true);
            transient = next = null; preview = false; shown = wanted; lastWanted = wanted;
            return new(restingPose, Duration(restingPose) / 2, wanted, false);
        }
        if (transient.HasValue && now - started >= duration)
        {
            var ended = transient.Value;
            transient = null; preview = false;
            if (ended == MascotPose.Disappear) shown = false;
            if (next is { } following) { started += duration; transient = following; duration = Duration(following); next = null; }
        }
        if (wanted && !lastWanted && !shown && transient is null) Play(MascotPose.Appear, now);
        if (!wanted && shown && transient is null) Play(MascotPose.Disappear, now);
        lastWanted = wanted;
        if (wanted) shown = true;
        return transient is { } pose ? new(pose, now - started, true, preview, true)
            : new(basePose, now - baseStarted, shown && wanted, false);
    }
}

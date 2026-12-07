namespace Slowly.Core;

public readonly record struct BreakCheckIn(bool Visible, bool Started);

/// <summary>Brief, irregular check-ins in real monotonic time, independent of mascot speed.</summary>
public sealed class BreakCheckInScheduler(Func<double>? random = null)
{
    private readonly Func<double> sample = random ?? Random.Shared.NextDouble;
    private TimeSpan lastTime, previousRemaining, nextAt, visibleUntil;
    private string? context;
    public void Reset() { context = null; visibleUntil = TimeSpan.Zero; }
    private double Between(double min, double max) => min + Math.Clamp(sample(), 0, 1) * (max - min);
    public BreakCheckIn Update(TimeSpan now, TimeSpan? remaining, string session, bool available = true)
    {
        if (now < lastTime) throw new ArgumentOutOfRangeException(nameof(now));
        lastTime = now;
        if (!available || remaining is null || remaining <= TimeSpan.Zero) { Reset(); return default; }
        if (context != session || remaining > previousRemaining)
        {
            context = session; visibleUntil = TimeSpan.Zero;
            var maximum = Math.Clamp(remaining.Value.TotalSeconds * .15, 6, 18);
            nextAt = now + TimeSpan.FromSeconds(Between(5, maximum));
        }
        previousRemaining = remaining.Value;
        if (now < visibleUntil) return new(true, false);
        if (now < nextAt) return default;
        // A late dispatcher tick produces one check-in, never a burst of missed messages.
        visibleUntil = now + TimeSpan.FromSeconds(7);
        nextAt = visibleUntil + TimeSpan.FromSeconds(Between(20, 45));
        return new(true, true);
    }
}

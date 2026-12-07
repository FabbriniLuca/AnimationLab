namespace Slowly.Core;

public enum CoachMessageKind { Question, Praise, SmallStepInvite }
public enum CoachReply { Studying, NeedMotivation, SmallStep, NotNow, Pomodoro }
public enum CoachAction { None, PlayMotivation, StartSmallStep, StartPomodoro }
public sealed record CoachMessage(CoachMessageKind Kind, int Variant);

/// <summary>Local, opt-out encouragement. No attention inference; only explicit replies.</summary>
public sealed class FocusCoach(Func<double>? random = null)
{
    private readonly Func<double> sample = random ?? Random.Shared.NextDouble;
    private readonly Queue<TimeSpan> questions = new();
    private TimeSpan lastTime, nextAt, expires;
    private bool initialized, wasEligible;
    public CoachMessage? Message { get; private set; }
    private double Between(double min, double max) => min + Math.Clamp(sample(), 0, 1) * (max - min);
    private void Time(TimeSpan now)
    {
        if(now < lastTime) throw new ArgumentOutOfRangeException(nameof(now));
        lastTime = now;
    }
    public CoachMessage? Update(TimeSpan now, AppSettings settings, bool eligible)
    {
        Time(now);
        if(!settings.FocusCoachEnabled) { Message = null; initialized = wasEligible = false; return null; }
        if(!initialized) { nextAt = now + TimeSpan.FromMinutes(Between(2,4)); initialized = true; }
        if(!eligible)
        {
            if(Message?.Kind is CoachMessageKind.Question or CoachMessageKind.SmallStepInvite)
                nextAt = Max(nextAt, now + TimeSpan.FromMinutes(30));
            Message = null; wasEligible = false; return null;
        }
        if(!wasEligible) { nextAt = Max(nextAt, now + TimeSpan.FromMinutes(2)); wasEligible = true; }
        if(Message is not null)
        {
            if(now < expires) return Message;
            if(Message.Kind != CoachMessageKind.Praise) nextAt = Max(nextAt, now + TimeSpan.FromMinutes(30));
            Message = null;
        }
        while(questions.TryPeek(out var first) && now - first >= TimeSpan.FromHours(1)) questions.Dequeue();
        if(now < nextAt || questions.Count >= 3) return null;
        questions.Enqueue(now);
        Message = new(CoachMessageKind.Question, Math.Min(3,(int)Between(0,4)));
        expires = now + TimeSpan.FromSeconds(20);
        nextAt = now + TimeSpan.FromMinutes(Between(settings.CoachIntervalMinutes*.75,settings.CoachIntervalMinutes*1.5));
        return Message;
    }
    public CoachAction Respond(TimeSpan now, CoachReply reply)
    {
        Time(now);
        if(!Enum.IsDefined(reply)) throw new ArgumentOutOfRangeException(nameof(reply));
        if(Message is null || Message.Kind == CoachMessageKind.Praise || now >= expires) return CoachAction.None;
        if(Message.Kind == CoachMessageKind.Question && reply == CoachReply.Pomodoro) return CoachAction.None;
        if(Message.Kind == CoachMessageKind.SmallStepInvite && reply is CoachReply.Studying or CoachReply.NeedMotivation) return CoachAction.None;
        Message = null;
        nextAt = now + TimeSpan.FromMinutes(reply is CoachReply.Studying or CoachReply.SmallStep or CoachReply.Pomodoro ? 45 : 30);
        if(reply == CoachReply.Studying)
        {
            Message = new(CoachMessageKind.Praise,Math.Min(2,(int)Between(0,3))); expires = now + TimeSpan.FromSeconds(8);
        }
        return reply switch { CoachReply.NeedMotivation => CoachAction.PlayMotivation, CoachReply.SmallStep => CoachAction.StartSmallStep, CoachReply.Pomodoro => CoachAction.StartPomodoro, _ => CoachAction.None };
    }
    public void OfferSmallStep(TimeSpan now)
    {
        Time(now);
        // Only called after an explicitly requested motivational video has finished.
        Message = new(CoachMessageKind.SmallStepInvite,0); expires = now + TimeSpan.FromSeconds(30);
        nextAt = now + TimeSpan.FromMinutes(30);
    }
    private static TimeSpan Max(TimeSpan a, TimeSpan b) => a > b ? a : b;
}

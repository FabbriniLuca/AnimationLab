using Slowly.Core;

namespace Slowly.Windows;

internal sealed class Localization(string language)
{
    private bool Italian => language == "it";
    public string Pick(string it, string en) => Italian ? it : en;
    public string PomodoroTitle(PomodoroEngine engine) => engine.IsPaused ? Pick("Pomodoro in pausa", "Pomodoro paused") : engine.Phase switch
    {
        PomodoroPhase.Focus => Pick("Concentrazione", "Focus"),
        PomodoroPhase.SmallStep => Pick("Un piccolo inizio", "A small start"),
        PomodoroPhase.SmallStepComplete => Pick("Cinque minuti fatti!", "Five minutes done!"),
        PomodoroPhase.ShortBreak => Pick("Pausa breve", "Short break"),
        PomodoroPhase.LongBreak => Pick("Pausa lunga", "Long break"),
        PomodoroPhase.BreakReady => engine.NextBreakIsLong ? Pick("È il momento di una pausa lunga", "Time for a long break") : Pick("È il momento di una pausa", "Time for a break"),
        PomodoroPhase.FocusReady => Pick("Pausa completata", "Break completed"),
        _ => Pick("Pronto per studiare", "Ready to study")
    };
    public static string Countdown(TimeSpan remaining)
    {
        var value = TimeSpan.FromSeconds(Math.Ceiling(Math.Max(0, remaining.TotalSeconds)));
        return value.ToString(value.TotalHours >= 1 ? @"hh\:mm\:ss" : @"mm\:ss");
    }
    public string Title(BreakKind kind) => kind switch
    {
        BreakKind.Eyes => Pick("Riposo degli occhi", "Rest your eyes"),
        BreakKind.Posture => Pick("Cambia postura", "Change posture"),
        BreakKind.Movement => Pick("È ora di muoversi", "Time to move"),
        _ => Pick("Una pausa più lunga", "Take a longer break")
    };
    public string Advice(BreakKind kind) => kind switch
    {
        BreakKind.Eyes => Pick("Guarda un oggetto lontano dallo schermo.", "Look at something away from the screen."),
        BreakKind.Posture => Pick("Rilassa le spalle e cambia posizione.", "Relax your shoulders and change position."),
        BreakKind.Movement => Pick("Alzati e cammina un poco.", "Stand up and walk a little."),
        _ => Pick("Allontanati dallo schermo e prenditi tempo.", "Step away from the screen and take your time.")
    };
    public string AnimationName(MascotPose pose) => pose switch
    {
        MascotPose.Idle => Pick("Respiro e occhi", "Breathing and blinking"), MascotPose.Walk => Pick("Camminata", "Walk"),
        MascotPose.Appear => Pick("Comparsa", "Appear"), MascotPose.Wave => Pick("Saluto", "Wave"),
        MascotPose.EyeRest => Pick("Riposo degli occhi", "Eye rest"), MascotPose.Stretch => Pick("Stretching", "Stretch"),
        MascotPose.Drink => Pick("Un sorso", "A sip"), MascotPose.Sleep => Pick("Sonno", "Sleep"),
        MascotPose.Celebrate => Pick("Pausa completata", "Break completed"), MascotPose.Disappear => Pick("Scomparsa", "Disappear"),
        MascotPose.Read => Pick("Legge un libro", "Reading a book"), MascotPose.ReadEnter => Pick("Apre il libro", "Opens the book"), MascotPose.ReadExit => Pick("Ripone il libro", "Puts the book away"),
        MascotPose.Typing => Pick("Scrive al portatile", "Typing on a laptop"), MascotPose.TypingEnter => Pick("Apre il portatile", "Opens the laptop"), MascotPose.TypingExit => Pick("Chiude il portatile", "Closes the laptop"), MascotPose.LookAround => Pick("Si guarda intorno", "Looks around"),
        _ => Pick("Pausa rimandata", "Snoozed break")
    };
}

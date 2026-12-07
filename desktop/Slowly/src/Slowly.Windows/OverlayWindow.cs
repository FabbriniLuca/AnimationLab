using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;
using Slowly.Core;

namespace Slowly.Windows;

internal sealed class OverlayWindow : Window
{
    private readonly TextBlock heading = new() { FontSize = 17, FontWeight = FontWeights.SemiBold, TextWrapping = TextWrapping.Wrap };
    private readonly TextBlock description = new() { FontSize = 13, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 8, 0, 7) };
    private readonly TextBlock status = new() { FontSize = 12, TextWrapping = TextWrapping.Wrap };
    private readonly Image mascot = new() { Stretch = Stretch.Uniform };
    private readonly TextBlock missing = new() { TextAlignment = TextAlignment.Center, FontSize = 16, Margin = new Thickness(10) };
    private readonly Button start = new(), snooze = new(), cancel = new();
    private readonly Border bubble;
    private readonly WrapPanel actionButtons = new(), coachButtons = new() { Margin = new Thickness(0,8,0,0) };
    private readonly Button coachStudy = new(), coachMotivation = new(), coachSmallStep = new(), coachLater = new(), coachPomodoro = new();
    private CoachMessage? coachMessage;
    public event Action<CoachReply>? CoachReplyRequested;
    public void SetCoach(CoachMessage? message) => coachMessage = message;
    private readonly IMascotSource source;
    private readonly bool headless;
    private readonly AnimationDirector director = new();
    private readonly CompanionScheduler companion = new();
    private bool working, autoWalking;
    private NativeDesktop.Rect walkOrigin;
    private int walkDirection = -1;
    private TimeSpan holdUntil;
    private TimeSpan lastWalkElapsed;
    private readonly Stopwatch clock = Stopwatch.StartNew();
    private TimeSpan lastFrameTime, animationTime;
    private readonly DispatcherTimer animator = new() { Interval = TimeSpan.FromMilliseconds(1000d / 12) };
    private AppSettings preferences = new();
    private MascotPose resting;
    private bool wanted = true, blocked, dragging;
    private NativeDesktop.Point pointerOrigin;
    private NativeDesktop.Rect windowOrigin;
    public MascotPose CurrentPose { get; private set; }
    public event Action? StartRequested, SnoozeRequested, CancelRequested, SettingsRequested, PositionChanged;
    public OverlayWindow(IMascotSource source, bool headless = false)
    {
        this.source = source;
        this.headless = headless;
        Width = 330; Height = 390;
        WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize;
        AllowsTransparency = true; Background = Brushes.Transparent;
        Topmost = true; ShowInTaskbar = false; ShowActivated = false;
        Title = "Slowly · Bradipo";
        var root = new Grid(); root.RowDefinitions.Add(new() { Height = GridLength.Auto });
        root.RowDefinitions.Add(new() { Height = new GridLength(1, GridUnitType.Star) }); root.RowDefinitions.Add(new() { Height = GridLength.Auto });
        var card = new StackPanel(); card.Children.Add(heading); card.Children.Add(description); card.Children.Add(status);
        var buttons = actionButtons; buttons.Margin = new Thickness(0,8,0,0);
        buttons.Children.Add(start); buttons.Children.Add(snooze); buttons.Children.Add(cancel); card.Children.Add(buttons); card.Children.Add(coachButtons);
        foreach(var (button,reply) in new[]{(coachStudy,CoachReply.Studying),(coachMotivation,CoachReply.NeedMotivation),(coachSmallStep,CoachReply.SmallStep),(coachPomodoro,CoachReply.Pomodoro),(coachLater,CoachReply.NotNow)})
        {
            button.Click += (_,_) => CoachReplyRequested?.Invoke(reply); coachButtons.Children.Add(button);
        }
        bubble = new Border { CornerRadius = new CornerRadius(20), Padding = new Thickness(16), Background = new SolidColorBrush(Color.FromRgb(246, 248, 239)), BorderBrush = new SolidColorBrush(Color.FromRgb(194, 210, 187)), BorderThickness = new Thickness(1), Child = card, Margin = new Thickness(8, 0, 8, 0) };
        root.Children.Add(bubble);
        var drag = new Grid { Background = Brushes.Transparent, Cursor = Cursors.SizeAll, HorizontalAlignment = HorizontalAlignment.Right };
        drag.Children.Add(mascot); drag.Children.Add(missing);
        var settings = new Button { Content = "⚙", Padding = new Thickness(5), Opacity = .5, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, ToolTip = "Slowly", FontSize = 16 };
        settings.Click += (_, e) => { SettingsRequested?.Invoke(); e.Handled = true; }; drag.Children.Add(settings);
        drag.MouseLeftButtonDown += (_, e) =>
        {
            if (e.ClickCount == 2) { SettingsRequested?.Invoke(); return; }
            if (!NativeDesktop.GetCursorPos(out pointerOrigin) || !NativeDesktop.GetWindowRect(new WindowInteropHelper(this).Handle, out windowOrigin)) return;
            autoWalking = false; companion.Reset(); holdUntil = AnimationNow() + TimeSpan.FromSeconds(6); dragging = true; drag.CaptureMouse(); e.Handled = true;
        };
        drag.MouseMove += (_, _) =>
        {
            if (dragging && NativeDesktop.GetCursorPos(out var point)) NativeDesktop.Move(new WindowInteropHelper(this).Handle, windowOrigin.Left + point.X - pointerOrigin.X, windowOrigin.Top + point.Y - pointerOrigin.Y);
        };
        drag.MouseLeftButtonUp += (_, _) => { if (!dragging) return; dragging = false; drag.ReleaseMouseCapture(); NativeDesktop.Clamp(this); PositionChanged?.Invoke(); };
        drag.LostMouseCapture += (_, _) => dragging = false;
        var menu = new ContextMenu(); var open = new MenuItem { Header = "Slowly…" }; open.Click += (_, _) => SettingsRequested?.Invoke();
        menu.Items.Add(open); drag.ContextMenu = menu;
        Grid.SetRow(drag, 2); root.Children.Add(drag); Content = root;
        start.Click += (_, _) => StartRequested?.Invoke(); snooze.Click += (_, _) => SnoozeRequested?.Invoke(); cancel.Click += (_, _) => CancelRequested?.Invoke();
        SourceInitialized += (_, _) => { var handle = new WindowInteropHelper(this).Handle; NativeDesktop.Configure(handle); HwndSource.FromHwnd(handle)?.AddHook(Hook); };
        animator.Tick += (_, _) => Animate(); Closed += (_, _) => animator.Stop();
    }
    private nint Hook(nint handle, int message, nint wParam, nint lParam, ref bool handled)
    {
        if (message == 0x0021) { handled = true; return 3; }
        if (message is NativeDesktop.DpiChanged or NativeDesktop.DisplayChanged) { autoWalking = false; companion.Reset(); Dispatcher.BeginInvoke(() => NativeDesktop.Clamp(this)); }
        return 0;
    }
    private TimeSpan AnimationNow()
    {
        var now = clock.Elapsed;
        animationTime += TimeSpan.FromTicks((long)((now - lastFrameTime).Ticks * preferences.AnimationSpeed));
        lastFrameTime = now; return animationTime;
    }
    public void Play(MascotPose pose)
    {
        var now = AnimationNow();
        var close = CurrentPose is MascotPose.Read or MascotPose.ReadEnter ? MascotPose.ReadExit
            : CurrentPose is MascotPose.Typing or MascotPose.TypingEnter ? MascotPose.TypingExit : (MascotPose?)null;
        if (close is { } exit) director.PlayThen(exit, pose, now); else director.Play(pose, now);
        companion.Reset(); Animate();
    }
    public void Remind()
    {
        if (!IsVisible) director.PlayThen(MascotPose.Appear, MascotPose.Wave, AnimationNow());
        else { Play(MascotPose.Wave); return; }
        Animate();
    }
    public void Preview(MascotPose pose) { companion.Reset(); director.Play(pose, AnimationNow(), true); Animate(); }
    public void Reposition(int? x = null, int? y = null)
    {
        autoWalking = false; companion.Reset(); holdUntil = AnimationNow() + TimeSpan.FromSeconds(6);
        NativeDesktop.Place(this, x, y);
    }
    private void Animate()
    {
        var now = AnimationNow();
        var display = director.Update(now, wanted, resting, blocked, preferences.ReducedMotion || !preferences.Animations);
        var activity = companion.Update(now, preferences, working && !dragging && now >= holdUntil && !display.Transient && !display.Preview);
        if (!display.Transient && !display.Preview && working && resting == MascotPose.Idle)
            display = display with { Pose = activity.Pose, Elapsed = activity.Elapsed };
        WalkAlongDesktop(display);
        CurrentPose = display.Pose;
        if (!display.Visible) { if (IsVisible) Hide(); animator.Stop(); return; }
        var sample = preferences.Animations ? display.Elapsed : TimeSpan.Zero;
        var frame = source.Frame(display.Pose, sample);
        if (!ReferenceEquals(mascot.Source, frame)) mascot.Source = frame;
        mascot.Visibility = frame is null ? Visibility.Collapsed : Visibility.Visible; missing.Visibility = frame is null ? Visibility.Visible : Visibility.Collapsed;
        if (!IsVisible && !headless) Show();
        if (preferences.ReducedMotion || !preferences.Animations) animator.Stop();
        else if (!animator.IsEnabled) animator.Start();
    }
    private void WalkAlongDesktop(AnimationDisplay display)
    {
        var walking = display.Visible && display.Pose == MascotPose.Walk && !display.Transient && !display.Preview
            && working && !blocked && !dragging && preferences.CompanionWalking && !preferences.ReducedMotion;
        if (!walking)
        {
            if (autoWalking && !dragging) { NativeDesktop.Move(new WindowInteropHelper(this).Handle, walkOrigin.Left, walkOrigin.Top); NativeDesktop.Clamp(this); }
            autoWalking = false; mascot.RenderTransform = Transform.Identity; return;
        }
        if (IsMouseOver) { companion.Reset(); holdUntil = AnimationNow() + TimeSpan.FromSeconds(6); return; }
        var handle = new WindowInteropHelper(this).Handle;
        if (!autoWalking || display.Elapsed < lastWalkElapsed)
        {
            if (!NativeDesktop.GetWindowRect(handle, out walkOrigin)) return;
            autoWalking = true; walkDirection = -walkDirection;
            var area = System.Windows.Forms.Screen.FromRectangle(System.Drawing.Rectangle.FromLTRB(walkOrigin.Left, walkOrigin.Top, walkOrigin.Right, walkOrigin.Bottom)).WorkingArea;
            var distance = (int)(60 * NativeDesktop.GetDpiForWindow(handle) / 96d);
            if (walkOrigin.Right + distance > area.Right) walkDirection = -1;
            else if (walkOrigin.Left - distance < area.Left) walkDirection = 1;
        }
        lastWalkElapsed = display.Elapsed;
        // A round trip preserves the user-chosen location. No settings writes or focus changes.
        var u = Math.Clamp(display.Elapsed.TotalSeconds / 4, 0, 1);
        var offset = Math.Pow(Math.Sin(Math.PI * u), 2) * 60 * NativeDesktop.GetDpiForWindow(handle) / 96d;
        var direction = u < .5 ? walkDirection : -walkDirection;
        mascot.RenderTransformOrigin = new Point(.5,.5); mascot.RenderTransform = new ScaleTransform(direction < 0 ? 1 : -1, 1);
        NativeDesktop.Move(handle, walkOrigin.Left + (int)(walkDirection * offset), walkOrigin.Top); NativeDesktop.Clamp(this);
        if (u > .97) { NativeDesktop.Move(handle, walkOrigin.Left, walkOrigin.Top); }
    }
    public void Render(BreakEngine engine, AppSettings settings, Localization text, bool paused = false, bool unavailable = false, bool showBreakCountdown = true)
    {
        preferences = settings; blocked = unavailable;
        working = !unavailable && !paused && !engine.Suppressed && engine.Active is null && engine.Visible is null;
        var active = engine.Active; var reminder = engine.Visible;
        wanted = !unavailable && ((active is not null && showBreakCountdown) || reminder is not null || settings.Presence == PresenceMode.Always);
        resting = engine.Suppressed || paused ? MascotPose.Sleep : MascotPose.Idle;
        if (settings.ReducedMotion && active is not null) resting = active.Kind switch { BreakKind.Eyes => MascotPose.EyeRest, BreakKind.Posture => MascotPose.Stretch, _ => MascotPose.Drink };
        ApplyPreferences(settings, text);
        mascot.ToolTip = "Slowly";
        start.Content = text.Pick("Inizia pausa", "Start break"); snooze.Content = text.Pick($"Tra {settings.SnoozeMinutes} min", $"In {settings.SnoozeMinutes} min"); cancel.Content = text.Pick("Interrompi", "Cancel break");
        start.Visibility = snooze.Visibility = reminder is not null ? Visibility.Visible : Visibility.Collapsed; cancel.Visibility = active is not null ? Visibility.Visible : Visibility.Collapsed;
        bubble.Visibility = (active is not null && showBreakCountdown) || reminder is not null ? Visibility.Visible : Visibility.Collapsed;
        var kind = active?.Kind ?? reminder?.Kind; heading.Text = kind.HasValue ? text.Title(kind.Value) : "slowly.";
        description.Text = kind.HasValue ? text.Advice(kind.Value) : "";
        status.Text = active is not null ? text.Pick("Mancano ", "Remaining: ") + Localization.Countdown(active.Required - active.Elapsed) + text.Pick(" alla fine della pausa", " until the break ends")
            : reminder is not null ? text.Pick("Durata · ", "Duration · ") + reminder.Duration.ToString(@"mm\:ss") : "";
        ApplyCoach(settings, text); Animate();
    }
    private void ApplyPreferences(AppSettings settings, Localization text)
    {
        var size = settings.MascotSize;
        if (mascot.Width != size) { mascot.Width = mascot.Height = size; Width = Math.Max(330, size + 20); Height = size + 190; if (IsLoaded) Dispatcher.BeginInvoke(() => NativeDesktop.Clamp(this)); }
        missing.Text = text.Pick("slowly.\nImmagini non disponibili", "slowly.\nImages unavailable");
    }
    public void RenderStudy(PomodoroEngine study, AppSettings settings, Localization text, bool idle, bool unavailable, bool showBreakCountdown = true)
    {
        preferences = settings; blocked = unavailable;
        ApplyPreferences(settings, text);
        working = !unavailable && !idle && study.Phase is PomodoroPhase.Focus or PomodoroPhase.SmallStep && !study.IsPaused;
        resting = idle || study.IsPaused ? MascotPose.Sleep : MascotPose.Idle;
        wanted = !unavailable && (settings.Presence == PresenceMode.Always || study.Waiting || study.IsPaused || (study.IsBreak && showBreakCountdown));
        var showCard = study.Waiting || study.IsPaused || (study.IsBreak && showBreakCountdown);
        bubble.Visibility = showCard ? Visibility.Visible : Visibility.Collapsed;
        start.Visibility = study.Waiting || study.IsPaused ? Visibility.Visible : Visibility.Collapsed;
        snooze.Visibility = Visibility.Collapsed;
        cancel.Visibility = study.IsBreak && !study.IsPaused ? Visibility.Visible : Visibility.Collapsed;
        start.Content = study.IsPaused ? text.Pick("Riprendi", "Resume") : study.Phase == PomodoroPhase.BreakReady ? text.Pick("Inizia pausa", "Start break") : text.Pick("Inizia concentrazione", "Start focus");
        cancel.Content = text.Pick("Metti in pausa", "Pause");
        heading.Text = text.PomodoroTitle(study);
        description.Text = study.IsPaused ? text.Pick("Il tempo è fermo. Riprendi quando sei pronto.", "Time is stopped. Resume when you are ready.")
            : study.Phase == PomodoroPhase.SmallStepComplete ? text.Pick($"Hai iniziato, {settings.UserName}! Vuoi continuare con un Pomodoro?", "You made a start! Ready for a Pomodoro?")
            : study.Phase == PomodoroPhase.FocusReady ? text.Pick("Puoi iniziare una nuova sessione di studio.", "You can start a new study session.")
            : text.Pick("Allontanati dallo schermo e prenditi un momento per te.", "Step away from the screen and take a moment for yourself.");
        status.Text = study.IsBreak && !study.IsPaused ? text.Pick("Mancano ", "Remaining: ") + Localization.Countdown(study.Remaining) + text.Pick(" alla fine della pausa", " until the break ends") : Localization.Countdown(study.Remaining);
        mascot.ToolTip = text.PomodoroTitle(study) + " · " + status.Text;
        ApplyCoach(settings, text); Animate();
    }
    private void ApplyCoach(AppSettings settings, Localization text)
    {
        actionButtons.Visibility = Visibility.Visible; coachButtons.Visibility = Visibility.Collapsed;
        if(coachMessage is not { } message) return;
        working = false; wanted = true; bubble.Visibility = Visibility.Visible;
        actionButtons.Visibility = Visibility.Collapsed;
        coachButtons.Visibility = message.Kind == CoachMessageKind.Praise ? Visibility.Collapsed : Visibility.Visible;
        var question = message.Kind == CoachMessageKind.Question;
        coachStudy.Visibility = coachMotivation.Visibility = question ? Visibility.Visible : Visibility.Collapsed;
        coachPomodoro.Visibility = question ? Visibility.Collapsed : Visibility.Visible;
        coachStudy.Content = text.Pick("Studio", "I'm studying"); coachMotivation.Content = text.Pick("Sono pigro", "I need a push");
        coachSmallStep.Content = text.Pick("Inizio per 5 minuti", "I'll start for 5 minutes"); coachLater.Content = text.Pick("Non ora", "Not now"); coachPomodoro.Content = text.Pick("Inizia Pomodoro", "Start Pomodoro");
        var name = settings.UserName;
        heading.Text = message.Kind switch
        {
            CoachMessageKind.Question => message.Variant switch
            {
                0 => text.Pick($"Che fai, {name}?", $"What are you up to, {name}?"),
                1 => text.Pick($"Come va, {name}?", $"How's it going, {name}?"),
                2 => text.Pick($"Facciamo un piccolo passo, {name}?", $"One small step, {name}?"),
                _ => text.Pick($"Ci sei, {name}?", $"Still with me, {name}?")
            },
            CoachMessageKind.Praise => text.Pick($"Bravo, {name}!", $"Well done, {name}!"),
            _ => text.Pick($"Partiamo, {name}?", $"Shall we start, {name}?")
        };
        description.Text = message.Kind switch
        {
            CoachMessageKind.Praise => message.Variant switch
            {
                0 => text.Pick("Un passo alla volta. Ti lascio concentrarti.", "One step at a time. I'll let you focus."),
                1 => text.Pick("Continua così. Sono qui a farti compagnia.", "Keep going. I'm here to keep you company."),
                _ => text.Pick("Bene così: conta esserci, anche poco alla volta.", "That's good: showing up matters, a little at a time.")
            },
            CoachMessageKind.SmallStepInvite => text.Pick("Non serve decidere tutta la giornata. Possiamo cominciare con cinque minuti.", "You don't have to plan the whole day. We can start with five minutes."),
            _ => text.Pick("Stai studiando o ti serve una piccola spinta?", "Are you studying, or could you use a little push?")
        };
        status.Text = "";
    }

}

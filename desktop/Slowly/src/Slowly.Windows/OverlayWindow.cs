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
    private readonly IMascotSource source;
    private readonly AnimationDirector director = new();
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
    public OverlayWindow(IMascotSource source)
    {
        this.source = source;
        Width = 330; Height = 390;
        WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize;
        AllowsTransparency = true; Background = Brushes.Transparent;
        Topmost = true; ShowInTaskbar = false; ShowActivated = false;
        Title = "Slowly · Bradipo";
        var root = new Grid(); root.RowDefinitions.Add(new() { Height = GridLength.Auto });
        root.RowDefinitions.Add(new() { Height = new GridLength(1, GridUnitType.Star) }); root.RowDefinitions.Add(new() { Height = GridLength.Auto });
        var card = new StackPanel(); card.Children.Add(heading); card.Children.Add(description); card.Children.Add(status);
        var buttons = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) };
        buttons.Children.Add(start); buttons.Children.Add(snooze); buttons.Children.Add(cancel); card.Children.Add(buttons);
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
            dragging = true; drag.CaptureMouse(); e.Handled = true;
        };
        drag.MouseMove += (_, _) =>
        {
            if (dragging && NativeDesktop.GetCursorPos(out var point)) NativeDesktop.Move(new WindowInteropHelper(this).Handle, windowOrigin.Left + point.X - pointerOrigin.X, windowOrigin.Top + point.Y - pointerOrigin.Y);
        };
        drag.MouseLeftButtonUp += (_, _) => { if (!dragging) return; dragging = false; drag.ReleaseMouseCapture(); NativeDesktop.Clamp(this); PositionChanged?.Invoke(); };
        drag.LostMouseCapture += (_, _) => dragging = false;
        var menu = new ContextMenu(); var open = new MenuItem { Header = "Slowly…" }; open.Click += (_, _) => SettingsRequested?.Invoke();
        var wave = new MenuItem { Header = "👋" }; wave.Click += (_, _) => Preview(MascotPose.Wave); menu.Items.Add(open); menu.Items.Add(wave); drag.ContextMenu = menu;
        Grid.SetRow(drag, 2); root.Children.Add(drag); Content = root;
        start.Click += (_, _) => StartRequested?.Invoke(); snooze.Click += (_, _) => SnoozeRequested?.Invoke(); cancel.Click += (_, _) => CancelRequested?.Invoke();
        SourceInitialized += (_, _) => { var handle = new WindowInteropHelper(this).Handle; NativeDesktop.Configure(handle); HwndSource.FromHwnd(handle)?.AddHook(Hook); };
        animator.Tick += (_, _) => Animate(); Closed += (_, _) => animator.Stop();
    }
    private nint Hook(nint handle, int message, nint wParam, nint lParam, ref bool handled)
    {
        if (message == 0x0021) { handled = true; return 3; }
        if (message is NativeDesktop.DpiChanged or NativeDesktop.DisplayChanged) Dispatcher.BeginInvoke(() => NativeDesktop.Clamp(this));
        return 0;
    }
    private TimeSpan AnimationNow()
    {
        var now = clock.Elapsed;
        animationTime += TimeSpan.FromTicks((long)((now - lastFrameTime).Ticks * preferences.AnimationSpeed));
        lastFrameTime = now; return animationTime;
    }
    public void Play(MascotPose pose) { director.Play(pose, AnimationNow()); Animate(); }
    public void Remind()
    {
        if (!IsVisible) director.PlayThen(MascotPose.Appear, MascotPose.Wave, AnimationNow());
        else director.Play(MascotPose.Wave, AnimationNow());
        Animate();
    }
    public void Preview(MascotPose pose) { director.Play(pose, AnimationNow(), true); Animate(); }
    private void Animate()
    {
        var display = director.Update(AnimationNow(), wanted, resting, blocked, preferences.ReducedMotion || !preferences.Animations);
        CurrentPose = display.Pose;
        if (!display.Visible) { if (IsVisible) Hide(); animator.Stop(); return; }
        var sample = preferences.Animations ? display.Elapsed : TimeSpan.Zero;
        var frame = source.Frame(display.Pose, sample);
        if (!ReferenceEquals(mascot.Source, frame)) mascot.Source = frame;
        mascot.Visibility = frame is null ? Visibility.Collapsed : Visibility.Visible; missing.Visibility = frame is null ? Visibility.Visible : Visibility.Collapsed;
        if (!IsVisible) Show();
        if (preferences.ReducedMotion || !preferences.Animations) animator.Stop();
        else if (!animator.IsEnabled) animator.Start();
    }
    public void Render(BreakEngine engine, AppSettings settings, Localization text, bool paused = false, bool unavailable = false)
    {
        preferences = settings; blocked = unavailable;
        var active = engine.Active; var reminder = engine.Visible;
        wanted = !unavailable && (active is not null || reminder is not null || settings.Presence == PresenceMode.Always);
        resting = engine.Suppressed || paused ? MascotPose.Sleep : MascotPose.Idle;
        if (settings.ReducedMotion && active is not null) resting = active.Kind switch { BreakKind.Eyes => MascotPose.EyeRest, BreakKind.Posture => MascotPose.Stretch, _ => MascotPose.Drink };
        var size = settings.MascotSize;
        if (mascot.Width != size) { mascot.Width = mascot.Height = size; Width = Math.Max(330, size + 20); Height = size + 190; if (IsLoaded) Dispatcher.BeginInvoke(() => NativeDesktop.Clamp(this)); }
        missing.Text = text.Pick("slowly.\nImmagini non disponibili", "slowly.\nImages unavailable");
        start.Content = text.Pick("Inizia pausa", "Start break"); snooze.Content = text.Pick($"Tra {settings.SnoozeMinutes} min", $"In {settings.SnoozeMinutes} min"); cancel.Content = text.Pick("Interrompi", "Cancel break");
        start.Visibility = snooze.Visibility = reminder is not null ? Visibility.Visible : Visibility.Collapsed; cancel.Visibility = active is not null ? Visibility.Visible : Visibility.Collapsed;
        bubble.Visibility = active is not null || reminder is not null ? Visibility.Visible : Visibility.Collapsed;
        var kind = active?.Kind ?? reminder?.Kind; heading.Text = kind.HasValue ? text.Title(kind.Value) : "slowly.";
        description.Text = kind.HasValue ? text.Advice(kind.Value) : "";
        status.Text = active is not null ? text.Pick("Pausa in corso · ", "Break in progress · ") + (active.Required - active.Elapsed).ToString(@"mm\:ss")
            : reminder is not null ? text.Pick("Durata · ", "Duration · ") + reminder.Duration.ToString(@"mm\:ss") : "";
        Animate();
    }
}

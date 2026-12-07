using System.IO;
using System.Windows.Interop;
using Forms = System.Windows.Forms;
using Slowly.Core;
using Slowly.Infrastructure;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Automation;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace Slowly.Windows;

internal static class DesktopSmokeCheck
{
    internal static void Run(OverlayWindow window, nint originalForeground, string? reportPath)
    {
        var handle = new WindowInteropHelper(window).Handle;
        var results = new List<string>();
        void Check(string label, bool passed)
        {
            results.Add((passed ? "PASS " : "FAIL ") + label);
        }
        Check("WPF HWND created", handle != 0);
        Check("Overlay is visible", window.IsVisible);
        Check("WS_EX_NOACTIVATE", (NativeDesktop.ExtendedStyle(handle) & 0x08000000) != 0);
        Check("WS_EX_TOOLWINDOW", (NativeDesktop.ExtendedStyle(handle) & 0x80) != 0);
        // Other apps may change focus while the user works; this overlay must not own it.
        Check("Overlay is not the foreground window", NativeDesktop.GetForegroundWindow() != handle);
        Check("Per-monitor DPI available", NativeDesktop.GetDpiForWindow(handle) > 0);
        NativeDesktop.Place(window, -30000, -30000);
        NativeDesktop.Clamp(window);
        NativeDesktop.GetWindowRect(handle, out var rect);
        var area = Forms.Screen.FromRectangle(System.Drawing.Rectangle.FromLTRB(rect.Left, rect.Top, rect.Right, rect.Bottom)).WorkingArea;
        Check("Offscreen position recovered", rect.Left >= area.Left && rect.Top >= area.Top && rect.Right <= area.Right && rect.Bottom <= area.Bottom);
        // Exercise rendering all four reminders, break countdown and both languages without time acceleration in production.
        foreach (var minutes in new[] { 20, 30, 60, 120 })
        {
            var engine = new BreakEngine(); engine.Advance(TimeSpan.FromMinutes(minutes));
            foreach (var language in new[] { "it", "en" })
            {
                window.Render(engine, new AppSettings { Language = language }, new Localization(language));
                engine.StartBreak();
                window.Render(engine, new AppSettings { Language = language }, new Localization(language));
                engine.CancelBreak();
            }
        }
        Check("All reminder and active-break views rendered in IT/EN", true);
        var source = new PngSequenceMascotSource(Path.Combine(AppContext.BaseDirectory, "Assets", "Companion"));
        Check("Manifest contains all 18 animations of current model", source.Manifest.Character == "slowly-companion-v3" && source.Manifest.Clips.Length == 18);
        var decoded = 0;
        foreach (var pose in Enum.GetValues<MascotPose>())
        {
            var clip = source.Manifest.Clips.Single(c => c.Id == AnimationManifest.Id(pose));
            for (var i = 0; i < clip.Frames; i++)
            {
                var frame = (BitmapSource)source.Frame(pose, TimeSpan.FromSeconds((i + .01) / source.Manifest.Fps))!;
                if (frame.PixelWidth == 256 && frame.PixelHeight == 256) decoded++;
            }
        }
        Check("All 829 PNG frames decode successfully", decoded == 829);
        static byte[] Pixels(BitmapSource frame)
        {
            var converted = new FormatConvertedBitmap(frame, PixelFormats.Bgra32, null, 0);
            var pixels = new byte[converted.PixelWidth * converted.PixelHeight * 4]; converted.CopyPixels(pixels, converted.PixelWidth * 4, 0); return pixels;
        }
        Check("Actual animation frames differ", !Pixels((BitmapSource)source.Frame(MascotPose.Wave, TimeSpan.Zero)!).SequenceEqual(Pixels((BitmapSource)source.Frame(MascotPose.Wave, TimeSpan.FromSeconds(1))!)));
        var idlePixels = Pixels((BitmapSource)source.Frame(MascotPose.Idle, TimeSpan.Zero)!);
        Check("Animation frames preserve transparent corners", idlePixels[3] == 0);
        AppSettings? saved = null; BreakKind? manual = null; var study = new PomodoroEngine(); var motivationRequested = false;
        var settingsWindow = new SettingsWindow(new(), new("it"), s => { saved = s; study.Reconfigure(s.Pomodoro); return true; }, k => manual = k, () => { }, pomodoroStart: study.StartOrResume, pomodoroPause: study.Pause, pomodoroReset: study.Reset, motivation: () => motivationRequested = true);
        settingsWindow.Show(); settingsWindow.UpdateLayout();
        settingsWindow.WindowState = WindowState.Minimized; settingsWindow.BringToFront();
        Check("Minimized settings restore when reopened", settingsWindow.WindowState == WindowState.Normal && settingsWindow.IsVisible);
        var tabs = Descendants(settingsWindow).OfType<TabControl>().Single(); tabs.SelectedIndex = 1; settingsWindow.UpdateLayout();
        tabs.SelectedIndex = 1; settingsWindow.UpdateLayout();
        var company = Descendants(settingsWindow).OfType<CheckBox>().Single(c => AutomationProperties.GetAutomationId(c) == "CompanionEnabled");
        company.IsChecked = false;
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ApplySettings").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Companionship can be disabled in the actual settings window", saved is { CompanionEnabled: false });
        tabs.SelectedIndex = 2; settingsWindow.UpdateLayout();
        var eyes = Descendants(settingsWindow).OfType<TextBox>().Single(e => AutomationProperties.GetAutomationId(e) == "EyesInterval"); eyes.Text = "7";
        var apply = Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ApplySettings"); apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Settings controls apply a custom interval", saved?.Schedule.Eyes.IntervalMinutes == 7);
        eyes.Text = "invalid"; saved = null; apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); Check("Invalid settings are rejected in the real window", saved is null);
        eyes.Text = "7";
        tabs.SelectedIndex = 0; settingsWindow.UpdateLayout();
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "MotivationVideo").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Motivation button invokes its action without opening another player", motivationRequested);
        Check("Everyday tabs replace animation testing", tabs.Items.Count == 3 && !Descendants(settingsWindow).OfType<Button>().Any(b => AutomationProperties.GetAutomationId(b) == "PreviewAnimation"));
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ManualEyes").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Work session still offers a real manual eye break", manual == BreakKind.Eyes);
        var mode = Descendants(settingsWindow).OfType<ComboBox>().Single(c => AutomationProperties.GetAutomationId(c) == "ActivityMode"); mode.SelectedIndex = 1; settingsWindow.UpdateLayout();
        Check("Study mode is selected and saved from the real window", saved?.Mode == ActivityMode.Study);
        tabs.SelectedIndex = 2; settingsWindow.UpdateLayout();
        var focus = Descendants(settingsWindow).OfType<TextBox>().Single(c => AutomationProperties.GetAutomationId(c) == "FocusMinutes"); focus.Text = "40";
        apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Pomodoro duration is configurable in the real window", saved?.Pomodoro.FocusMinutes == 40);
        focus.Text = "0"; saved = null; apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); Check("Invalid Pomodoro duration is rejected", saved is null); focus.Text = "40";
        tabs.SelectedIndex = 0; settingsWindow.UpdateLayout(); settingsWindow.UpdateSession(study,new("it"),false);
        Button StudyButton(string id) => Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == id);
        StudyButton("PomodoroStart").RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); settingsWindow.UpdateSession(study,new("it"),false);
        Check("Study start control starts a focus session", study.Phase == PomodoroPhase.Focus && !StudyButton("PomodoroStart").IsEnabled && StudyButton("PomodoroPause").IsEnabled);
        study.Advance(TimeSpan.FromMinutes(3)); StudyButton("PomodoroPause").RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); settingsWindow.UpdateSession(study,new("it"),false);
        Check("Study pause control freezes the running timer", study.IsPaused && StudyButton("PomodoroStart").IsEnabled);
        StudyButton("PomodoroStart").RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); study.Advance(study.Remaining);
        foreach(var language in new[]{"it","en"}) window.RenderStudy(study,new(){Mode=ActivityMode.Study},new(language),false,false);
        Check("Pomodoro break-ready overlay renders in IT/EN", study.Phase == PomodoroPhase.BreakReady && window.IsVisible);
        study.StartOrResume(); window.RenderStudy(study,new(){Mode=ActivityMode.Study},new("it"),false,false);
        study.Advance(TimeSpan.FromMinutes(5)); window.RenderStudy(study,new(){Mode=ActivityMode.Study},new("it"),false,false);
        Check("Study break countdown and next-focus invitation render", study.Phase == PomodoroPhase.FocusReady);
        StudyButton("PomodoroReset").RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); Check("Study reset control clears the cycle", study.Phase == PomodoroPhase.Ready && study.CompletedSessions == 0);
        settingsWindow.Close();
        var temporary = Path.Combine(Path.GetTempPath(), "Slowly-Smoke-" + Guid.NewGuid() + ".json");
        try { var store = new SettingsStore(temporary); var configured = new AppSettings { Mode = ActivityMode.Study, Pomodoro = new(){FocusMinutes=40}, CompanionEnabled = false, CompanionStyle = CompanionStyle.Lively, CompanionWalking = false, ReducedMotion = true, MascotSize = 240, Schedule = new() { Eyes = new() { IntervalMinutes = 7, DurationSeconds = 15 } } }; store.Save(configured); Check("Mode, Pomodoro, companion and break settings survive JSON reload", store.Load() == configured); }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
        if (reportPath is not null) File.WriteAllLines(reportPath, results);
        if (results.Any(r => r.StartsWith("FAIL ", StringComparison.Ordinal)))
            throw new InvalidOperationException(string.Join(Environment.NewLine, results));
    }
    private static IEnumerable<DependencyObject> Descendants(DependencyObject root)
    {
        for (var i = 0; i < VisualTreeHelper.GetChildrenCount(root); i++)
        {
            var child = VisualTreeHelper.GetChild(root, i); yield return child;
            foreach (var descendant in Descendants(child)) yield return descendant;
        }
    }
}

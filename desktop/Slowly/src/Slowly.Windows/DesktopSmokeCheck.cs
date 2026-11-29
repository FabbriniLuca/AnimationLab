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
        AppSettings? saved = null; MascotPose? previewed = null; BreakKind? manual = null;
        var settingsWindow = new SettingsWindow(new(), new("it"), s => { saved = s; return true; }, p => previewed = p, k => manual = k, () => { });
        settingsWindow.Show(); settingsWindow.UpdateLayout();
        settingsWindow.WindowState = WindowState.Minimized; settingsWindow.BringToFront();
        Check("Minimized settings restore when reopened", settingsWindow.WindowState == WindowState.Normal && settingsWindow.IsVisible);
        var tabs = Descendants(settingsWindow).OfType<TabControl>().Single(); tabs.SelectedIndex = 1; settingsWindow.UpdateLayout();
        tabs.SelectedIndex = 0; settingsWindow.UpdateLayout();
        var company = Descendants(settingsWindow).OfType<CheckBox>().Single(c => AutomationProperties.GetAutomationId(c) == "CompanionEnabled");
        company.IsChecked = false;
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ApplySettings").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Companionship can be disabled in the actual settings window", saved is { CompanionEnabled: false });
        tabs.SelectedIndex = 1; settingsWindow.UpdateLayout();
        var eyes = Descendants(settingsWindow).OfType<TextBox>().Single(e => AutomationProperties.GetAutomationId(e) == "EyesInterval"); eyes.Text = "7";
        var apply = Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ApplySettings"); apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Settings controls apply a custom interval", saved?.Schedule.Eyes.IntervalMinutes == 7);
        eyes.Text = "invalid"; saved = null; apply.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); Check("Invalid settings are rejected in the real window", saved is null);
        tabs.SelectedIndex = 2; settingsWindow.UpdateLayout();
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "PreviewAnimation").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Animation preview control invokes selected pose", previewed == MascotPose.Wave);
        Descendants(settingsWindow).OfType<Button>().Single(b => AutomationProperties.GetAutomationId(b) == "ManualEyes").RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Check("Manual break control invokes real break action", manual == BreakKind.Eyes);
        settingsWindow.Close();
        var temporary = Path.Combine(Path.GetTempPath(), "Slowly-Smoke-" + Guid.NewGuid() + ".json");
        try { var store = new SettingsStore(temporary); var configured = new AppSettings { CompanionEnabled = false, CompanionStyle = CompanionStyle.Lively, CompanionWalking = false, ReducedMotion = true, MascotSize = 240, Schedule = new() { Eyes = new() { IntervalMinutes = 7, DurationSeconds = 15 } } }; store.Save(configured); Check("Companion, animation and break settings survive JSON reload", store.Load() == configured); }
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

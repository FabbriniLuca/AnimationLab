using System.Diagnostics;
using System.IO;
using System.Windows.Interop;
using System.Windows.Threading;
using Slowly.Core;

namespace Slowly.Windows;

/// <summary>Opt-in integration test of real dispatcher timing, PNG playback and Win32 movement.</summary>
internal static class DesktopCompanionCheck
{
    internal static void Start(OverlayWindow overlay, string report, Action<int> finish)
    {
        var handle = new WindowInteropHelper(overlay).Handle;
        var timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
        var clock = Stopwatch.StartNew();
        var seen = new HashSet<MascotPose>(); var positions = new List<int>();
        var tookFocus = false; var returned = false; var origin = 0; var walking = false;
        var area = System.Windows.Forms.Screen.PrimaryScreen!.WorkingArea;
        NativeDesktop.GetWindowRect(handle, out var rect);
        overlay.Reposition(area.Left + 40, area.Bottom - (rect.Bottom - rect.Top) - 30);
        timer.Tick += (_, _) =>
        {
            var pose = overlay.CurrentPose; seen.Add(pose);
            tookFocus |= NativeDesktop.GetForegroundWindow() == handle;
            NativeDesktop.GetWindowRect(handle, out var current);
            if (pose == MascotPose.Walk)
            {
                if (!walking) { origin = current.Left; walking = true; }
                positions.Add(current.Left);
            }
            else if (walking) returned |= Math.Abs(current.Left - origin) <= 3;
            if (clock.Elapsed < TimeSpan.FromSeconds(55)) return;
            timer.Stop(); var results = new List<string>();
            void Check(string name, bool pass) => results.Add((pass ? "PASS " : "FAIL ") + name);
            foreach (var required in new[] { MascotPose.ReadEnter, MascotPose.Read, MascotPose.ReadExit, MascotPose.LookAround, MascotPose.TypingEnter, MascotPose.Typing, MascotPose.TypingExit, MascotPose.Walk })
                Check("Actual WPF companionship displayed " + required, seen.Contains(required));
            Check("Companion never owned the foreground window", !tookFocus);
            Check("Walk moved the native window by more than 15 pixels", positions.Count > 5 && positions.Max() - positions.Min() > 15);
            Check("Walk returned to its original position", returned);
            File.WriteAllLines(report, results);
            finish(results.Any(s => s.StartsWith("FAIL ", StringComparison.Ordinal)) ? 1 : 0);
        };
        timer.Start();
    }
}

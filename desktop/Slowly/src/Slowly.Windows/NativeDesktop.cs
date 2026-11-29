using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using Forms = System.Windows.Forms;

namespace Slowly.Windows;

internal static class NativeDesktop
{
    internal const int DpiChanged = 0x02E0, DisplayChanged = 0x007E;
    [StructLayout(LayoutKind.Sequential)] internal struct Point { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] internal struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] private struct LastInput { public uint Size, Time; }
    [DllImport("user32.dll")] private static extern bool GetLastInputInfo(ref LastInput info);
    [DllImport("user32.dll")] internal static extern bool GetCursorPos(out Point point);
    [DllImport("user32.dll")] internal static extern bool GetWindowRect(nint window, out Rect rect);
    [DllImport("user32.dll")] private static extern int GetWindowLong(nint window, int index);
    [DllImport("user32.dll")] private static extern int SetWindowLong(nint window, int index, int value);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(nint window, nint after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll")] internal static extern uint GetDpiForWindow(nint window);
    [DllImport("user32.dll")] internal static extern nint GetForegroundWindow();
    [DllImport("user32.dll", SetLastError = true)] private static extern nint OpenInputDesktop(uint flags, bool inherit, uint access);
    [DllImport("user32.dll")] private static extern bool CloseDesktop(nint desktop);
    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] private static extern bool GetUserObjectInformation(nint handle, int index, System.Text.StringBuilder info, int length, out int needed);
    internal static bool InputDesktopUnavailable()
    {
        var desktop = OpenInputDesktop(0, false, 1);
        if (desktop == 0) return true;
        try
        {
            var name = new System.Text.StringBuilder(256);
            return !GetUserObjectInformation(desktop, 2, name, 512, out _) || !string.Equals(name.ToString(), "Default", StringComparison.OrdinalIgnoreCase);
        }
        finally { CloseDesktop(desktop); }
    }
    internal static int ExtendedStyle(nint window) => GetWindowLong(window, -20);
    internal static TimeSpan? IdleTime()
    {
        var input = new LastInput { Size = (uint)Marshal.SizeOf<LastInput>() };
        return GetLastInputInfo(ref input) ? TimeSpan.FromMilliseconds(unchecked((uint)Environment.TickCount - input.Time)) : null;
    }
    internal static void Configure(nint handle)
    {
        const int extendedStyle = -20, noActivate = 0x08000000, toolWindow = 0x80;
        SetWindowLong(handle, extendedStyle, GetWindowLong(handle, extendedStyle) | noActivate | toolWindow);
    }
    internal static void Move(nint handle, int x, int y) => SetWindowPos(handle, 0, x, y, 0, 0, 0x0015); // no size/z-order/activation
    internal static void Place(Window window, int? x = null, int? y = null)
    {
        var handle = new WindowInteropHelper(window).Handle;
        if (!GetWindowRect(handle, out var rect)) return;
        var screen = x.HasValue && y.HasValue
            ? Forms.Screen.FromPoint(new System.Drawing.Point(x.Value, y.Value))
            : Forms.Screen.PrimaryScreen!;
        var area = screen.WorkingArea;
        // First move to target monitor, then measure again: WPF applies that monitor's DPI.
        Move(handle, x ?? area.Right - (rect.Right - rect.Left) - 24, y ?? area.Bottom - (rect.Bottom - rect.Top) - 24);
        Clamp(window);
    }
    internal static void Clamp(Window window)
    {
        var handle = new WindowInteropHelper(window).Handle;
        if (!GetWindowRect(handle, out var rect)) return;
        var area = Forms.Screen.FromRectangle(System.Drawing.Rectangle.FromLTRB(rect.Left, rect.Top, rect.Right, rect.Bottom)).WorkingArea;
        var x = Math.Clamp(rect.Left, area.Left, Math.Max(area.Left, area.Right - (rect.Right - rect.Left)));
        var y = Math.Clamp(rect.Top, area.Top, Math.Max(area.Top, area.Bottom - (rect.Bottom - rect.Top)));
        Move(handle, x, y);
    }
}

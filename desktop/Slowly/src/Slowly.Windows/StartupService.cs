using Microsoft.Win32;
using System.IO;

namespace Slowly.Windows;

internal static class StartupService
{
    public static void Apply(bool enabled)
    {
        const string path = @"Software\Microsoft\Windows\CurrentVersion\Run";
        if (enabled)
        {
            var executable = Path.Combine(AppContext.BaseDirectory, "Slowly.exe");
            if (!File.Exists(executable)) throw new IOException("Slowly.exe is unavailable.");
            using var key = Registry.CurrentUser.CreateSubKey(path, true);
            key.SetValue("Slowly", '"' + executable + '"' + " --background", RegistryValueKind.String);
        }
        else
        {
            using var key = Registry.CurrentUser.OpenSubKey(path, true);
            key?.DeleteValue("Slowly", false);
        }
    }
}

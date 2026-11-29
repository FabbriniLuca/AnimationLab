using System.Text.Json;
using Slowly.Core;

namespace Slowly.Infrastructure;

public sealed class SettingsStore(string path)
{
    private static readonly JsonSerializerOptions Options = new() { WriteIndented = true };
    public string? Warning { get; private set; }
    public AppSettings Load()
    {
        Warning = null;
        try
        {
            if (!File.Exists(path)) return new();
            var settings = JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(path), Options);
            if (settings is null || !settings.IsValid()) throw new JsonException("Unsupported or invalid settings.");
            return settings;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            Warning = ex.Message;
            // Keep the original intact until the user explicitly saves valid settings.
            return new();
        }
    }
    public void Save(AppSettings settings)
    {
        if (!settings.IsValid()) throw new ArgumentException("Invalid settings.", nameof(settings));
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            File.WriteAllText(temporary, JsonSerializer.Serialize(settings, Options));
            if (File.Exists(path)) File.Replace(temporary, path, path + ".bak", true);
            else File.Move(temporary, path);
        }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
    }
}

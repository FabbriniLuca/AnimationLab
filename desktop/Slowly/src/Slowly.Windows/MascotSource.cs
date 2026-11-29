using System.IO;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Text.Json;
using Slowly.Core;

namespace Slowly.Windows;

/// <summary>Animation adapter seam: elapsed is pose-local monotonic time. Never synthesize missing assets.</summary>
public interface IMascotSource
{
    ImageSource? Frame(MascotPose pose, TimeSpan elapsed);
}

/// <summary>Decodes approved prerendered frames lazily; at most 96 bitmaps are retained.</summary>
public sealed class PngSequenceMascotSource : IMascotSource
{
    private readonly string root;
    private readonly AnimationManifest manifest;
    private readonly StaticMascotSource fallback;
    private readonly Dictionary<(MascotPose, int), BitmapSource> cache = new();
    private readonly LinkedList<(MascotPose, int)> recent = new();
    public AnimationManifest Manifest => manifest;
    public string? Warning { get; private set; }
    public PngSequenceMascotSource(string root)
    {
        this.root = Path.GetFullPath(root);
        fallback = new StaticMascotSource(Path.GetDirectoryName(this.root)!);
        manifest = JsonSerializer.Deserialize<AnimationManifest>(File.ReadAllText(Path.Combine(root, "animation-manifest.json")),
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? throw new InvalidDataException("Missing animation manifest.");
        if (!manifest.IsValid()) throw new InvalidDataException("Invalid animation manifest.");
    }
    public ImageSource? Frame(MascotPose pose, TimeSpan elapsed)
    {
        try { return LoadFrame(pose, elapsed); }
        catch (Exception ex) when (ex is IOException or NotSupportedException or FileFormatException)
        {
            Warning = ex.Message; return fallback.Frame(pose, TimeSpan.Zero);
        }
    }
    private ImageSource LoadFrame(MascotPose pose, TimeSpan elapsed)
    {
        var clip = manifest.Clips.Single(c => c.Id == AnimationManifest.Id(pose));
        var index = clip.FrameIndex(elapsed, manifest.Fps);
        var key = (pose, index);
        if (cache.TryGetValue(key, out var cached))
        {
            recent.Remove(key); recent.AddLast(key); return cached;
        }
        var path = Path.GetFullPath(Path.Combine(root, clip.Directory, $"{index:0000}.png"));
        if (!path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("Invalid animation path.");
        var frame = new BitmapImage(); frame.BeginInit(); frame.CacheOption = BitmapCacheOption.OnLoad;
        frame.UriSource = new Uri(path); frame.EndInit(); frame.Freeze();
        if (frame.PixelWidth != manifest.FrameWidth || frame.PixelHeight != manifest.FrameHeight) throw new InvalidDataException("Unexpected frame dimensions.");
        cache[key] = frame; recent.AddLast(key);
        if (recent.Count > 96) { cache.Remove(recent.First!.Value); recent.RemoveFirst(); }
        return frame;
    }
}

public sealed class StaticMascotSource : IMascotSource
{
    private readonly Dictionary<MascotPose, ImageSource> images = new();
    public StaticMascotSource(string directory)
    {
        foreach (var pose in Enum.GetValues<MascotPose>())
        {
            var path = Path.Combine(directory, pose + ".png");
            if (!File.Exists(path)) continue;
            try
            {
                var image = new BitmapImage();
                image.BeginInit(); image.CacheOption = BitmapCacheOption.OnLoad;
                image.UriSource = new Uri(Path.GetFullPath(path)); image.EndInit(); image.Freeze();
                images[pose] = image;
            }
            catch (Exception ex) when (ex is IOException or NotSupportedException or System.IO.FileFormatException) { }
        }
    }
    public ImageSource? Frame(MascotPose pose, TimeSpan elapsed) =>
        images.GetValueOrDefault(pose) ?? images.GetValueOrDefault(MascotPose.Idle);
}

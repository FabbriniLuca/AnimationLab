using System.IO;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;

namespace Slowly.Windows;

/// <summary>Owns only its local media stream; never launches or terminates another player.</summary>
internal sealed class MotivationWindow : Window
{
    private readonly MediaElement video = new() { LoadedBehavior = MediaState.Manual, UnloadedBehavior = MediaState.Close, Stretch = Stretch.Uniform, Volume = .8 };
    private readonly Button toggle = new() { IsEnabled = false };
    private bool paused;
    private readonly string resumeLabel;
    public string VideoPath { get; }
    public bool Completed { get; private set; }
    public MotivationWindow(string path, Localization text)
    {
        VideoPath = Path.GetFullPath(path);
        resumeLabel = text.Pick("Riprendi", "Resume");
        Title = text.Pick("Slowly · Motivazione", "Slowly · Motivation");
        Width = 960; Height = 640; MinWidth = 420; MinHeight = 320;
        WindowStartupLocation = WindowStartupLocation.CenterScreen; Background = Brushes.Black;
        var root = new DockPanel();
        var controls = new StackPanel { Orientation = Orientation.Horizontal, Background = new SolidColorBrush(Color.FromRgb(245,247,240)), Margin = new Thickness(0) };
        toggle.Content = text.Pick("Pausa", "Pause"); toggle.Margin = new Thickness(8);
        toggle.Click += (_,_) => { if(paused) video.Play(); else video.Pause(); paused = !paused; toggle.Content = paused ? text.Pick("Riprendi", "Resume") : text.Pick("Pausa", "Pause"); };
        controls.Children.Add(toggle);
        controls.Children.Add(new TextBlock { Text = text.Pick("Volume", "Volume"), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(12,0,8,0) });
        var volume = new Slider { Minimum = 0, Maximum = 1, Value = .8, Width = 130, VerticalAlignment = VerticalAlignment.Center };
        volume.ValueChanged += (_,_) => video.Volume = volume.Value; controls.Children.Add(volume);
        var close = new Button { Content = text.Pick("Chiudi video", "Close video"), Margin = new Thickness(16,8,8,8) }; close.Click += (_,_) => Close(); controls.Children.Add(close);
        DockPanel.SetDock(controls, Dock.Bottom); root.Children.Add(controls);
        var status = new TextBlock { Text = text.Pick("Caricamento…", "Loading…"), Foreground = Brushes.White, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(16) };
        DockPanel.SetDock(status, Dock.Bottom); root.Children.Add(status); root.Children.Add(video); Content = root;
        video.MediaOpened += (_,_) => { toggle.IsEnabled = true; status.Visibility = Visibility.Collapsed; };
        video.MediaEnded += (_,_) => { Completed = true; Close(); };
        video.MediaFailed += (_,_) => { toggle.IsEnabled = false; status.Visibility = Visibility.Visible; status.Text = text.Pick("Non riesco a riprodurre questo video. Controlla il file o scegli un altro video nelle preferenze avanzate.", "This video could not be played. Check the file or choose another video in advanced preferences."); };
        Loaded += (_,_) => { video.Source = new Uri(VideoPath, UriKind.Absolute); video.Play(); };
        Closed += (_,_) => { video.Stop(); video.Close(); };
        KeyDown += (_,e) => { if(e.Key == Key.Escape) { Close(); e.Handled = true; } };
    }
    public void PauseForSession()
    {
        if (!toggle.IsEnabled || paused) return;
        video.Pause(); paused = true; toggle.Content = resumeLabel;
    }
    public void BringToFront() { if(WindowState == WindowState.Minimized) WindowState = WindowState.Normal; Activate(); }
}

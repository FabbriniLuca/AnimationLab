using System.Windows.Media;
using System.Windows.Threading;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        // Codec/end-event check only. No Window, no audible output, no user input.
        var result = 1;
        var player = new MediaPlayer { IsMuted = true, Volume = 0 };
        var timeout = new DispatcherTimer { Interval = TimeSpan.FromSeconds(20) };
        void Finish(int code) { timeout.Stop(); player.Close(); result = code; Dispatcher.CurrentDispatcher.BeginInvokeShutdown(DispatcherPriority.Background); }
        timeout.Tick += (_,_) => { Console.WriteLine("FAIL media timed out"); Finish(2); };
        player.MediaFailed += (_,e) => { Console.WriteLine("FAIL " + e.ErrorException.Message); Finish(1); };
        player.MediaOpened += (_,_) =>
        {
            if (!player.NaturalDuration.HasTimeSpan || !player.HasVideo) { Console.WriteLine("FAIL video/duration missing"); Finish(1); return; }
            Console.WriteLine($"PASS opened local video; duration={player.NaturalDuration.TimeSpan.TotalSeconds:F2}s; size={player.NaturalVideoWidth}x{player.NaturalVideoHeight}; muted={player.IsMuted}");
            player.Position = player.NaturalDuration.TimeSpan - TimeSpan.FromSeconds(Math.Min(.5, player.NaturalDuration.TimeSpan.TotalSeconds));
            player.Play();
        };
        player.MediaEnded += (_,_) => { Console.WriteLine("PASS native playback reached MediaEnded; resources closed"); Finish(0); };
        timeout.Start(); player.Open(new Uri(System.IO.Path.GetFullPath(args[0]),UriKind.Absolute)); Dispatcher.Run(); return result;
    }
}

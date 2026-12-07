using System.IO;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Slowly.Core;

namespace Slowly.Windows;

internal static class CoachHeadlessCheck
{
    internal static void Run(string directory)
    {
        Directory.CreateDirectory(directory);
        var report = new List<string>();
        void Check(string name, bool pass) { report.Add((pass ? "PASS " : "FAIL ") + name); }
        var window = new OverlayWindow(new StaticMascotSource(Path.Combine(AppContext.BaseDirectory,"Assets")), headless:true);
        var settings = new AppSettings { MascotSize = 150 };
        var root = (FrameworkElement)window.Content;
        void Layout() { root.Measure(new Size(window.Width,window.Height)); root.Arrange(new Rect(0,0,window.Width,window.Height)); root.UpdateLayout(); }
        void Present(CoachMessage message, string language = "it") { window.SetCoach(message); window.Render(new BreakEngine(),settings,new(language)); Layout(); }
        bool Displayed(FrameworkElement element)
        {
            for(DependencyObject? node=element;node is not null && node!=root;node=VisualTreeHelper.GetParent(node))
                if(node is UIElement ui && ui.Visibility!=Visibility.Visible)return false;
            return element.ActualHeight>0;
        }
        Button Button(string label) => Descendants(root).OfType<Button>().Single(b => Equals(b.Content,label));
        Present(new(CoachMessageKind.Question,0));
        Check("Personalized question is rendered", Descendants(root).OfType<TextBlock>().Any(t=>t.Text=="Che fai, Luca?"));
        var labels = new[]{"Studio","Sono pigro","Inizio per 5 minuti","Non ora"};
        Check("Four everyday replies are displayed",labels.All(l=>Displayed(Button(l))));
        CoachReply? reply=null; window.CoachReplyRequested += r=>reply=r;
        Button("Studio").RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Button.ClickEvent)); Check("Study button sends Studying",reply==CoachReply.Studying);
        Button("Sono pigro").RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Button.ClickEvent)); Check("Motivation button sends explicit video intent",reply==CoachReply.NeedMotivation);
        var bitmap=new RenderTargetBitmap((int)window.Width,(int)window.Height,96,96,PixelFormats.Pbgra32);bitmap.Render(root);
        var encoder=new PngBitmapEncoder();encoder.Frames.Add(BitmapFrame.Create(bitmap));using(var file=File.Create(Path.Combine(directory,"coach-preview.png")))encoder.Save(file);
        Present(new(CoachMessageKind.Praise,0));Check("Praise has encouragement and no reply buttons",Descendants(root).OfType<TextBlock>().Any(t=>t.Text=="Bravo, Luca!")&&!Displayed(Button("Studio"))&&!Displayed(Button("Non ora")));
        Present(new(CoachMessageKind.SmallStepInvite,0)); Check("Video follow-up offers a small step and a Pomodoro",Displayed(Button("Inizio per 5 minuti"))&&Displayed(Button("Inizia Pomodoro"))&&!Displayed(Button("Sono pigro")));
        Present(new(CoachMessageKind.Question,0),"en");Check("Question and replies are localized in English",Displayed(Button("I'm studying"))&&Displayed(Button("I need a push")));
        window.Close();
        var player=new MotivationWindow(Path.Combine(directory,"not-opened.mp4"),new("it"));var closed=false;player.Closed+=(_,_)=>closed=true;
        LogicalDescendants(player).OfType<MediaElement>().Single().RaiseEvent(new RoutedEventArgs(MediaElement.MediaEndedEvent));
        Check("MediaEnded closes its own unshown window and marks completion",closed&&player.Completed);
        var cancelled=new MotivationWindow(Path.Combine(directory,"not-opened.mp4"),new("it"));cancelled.Close();Check("Manual close does not trigger a completed-video follow-up",!cancelled.Completed);
        File.WriteAllLines(Path.Combine(directory,"coach-headless-results.txt"),report);
        if(report.Any(r=>r.StartsWith("FAIL ",StringComparison.Ordinal)))throw new InvalidOperationException(string.Join(Environment.NewLine,report));
    }
    private static IEnumerable<DependencyObject> Descendants(DependencyObject root)
    {
        for(var i=0;i<VisualTreeHelper.GetChildrenCount(root);i++){var child=VisualTreeHelper.GetChild(root,i);yield return child;foreach(var next in Descendants(child))yield return next;}
    }
    private static IEnumerable<DependencyObject> LogicalDescendants(DependencyObject root)
    {
        foreach(var child in LogicalTreeHelper.GetChildren(root).OfType<DependencyObject>()){yield return child;foreach(var next in LogicalDescendants(child))yield return next;}
    }
}

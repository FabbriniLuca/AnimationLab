using System.Globalization;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Media;
using Slowly.Core;

namespace Slowly.Windows;

internal sealed class SettingsWindow : Window
{
    private readonly TextBlock live = new() { FontSize = 14, TextWrapping = TextWrapping.Wrap };
    public void UpdateStatus(string status) => live.Text = status;
    public void BringToFront()
    {
        if (WindowState == WindowState.Minimized) WindowState = WindowState.Normal;
        if (!IsVisible) Show();
        Activate();
    }
    public SettingsWindow(AppSettings current, Localization text, Func<AppSettings, bool> save,
        Action<MascotPose> preview, Action<BreakKind> manual, Action pause, Action? exit = null)
    {
        string T(string it, string en) => text.Pick(it, en);
        Title = T("Slowly · Impostazioni", "Slowly · Settings"); Width = 720; Height = 690; MinWidth = 610; MinHeight = 560;
        WindowStartupLocation = WindowStartupLocation.CenterScreen; Background = new SolidColorBrush(Color.FromRgb(247, 249, 242));
        var root = new DockPanel { Margin = new Thickness(24) };
        var header = new StackPanel { Margin = new Thickness(0, 0, 0, 18) };
        header.Children.Add(new TextBlock { Text = "slowly.", FontSize = 32, FontWeight = FontWeights.SemiBold, Foreground = new SolidColorBrush(Color.FromRgb(53, 83, 58)) });
        header.Children.Add(new TextBlock { Text = "Take your time.", Margin = new Thickness(0, 0, 0, 10) });
        header.Children.Add(new Border { Background = new SolidColorBrush(Color.FromRgb(227, 237, 220)), CornerRadius = new CornerRadius(10), Padding = new Thickness(12), Child = live });
        DockPanel.SetDock(header, Dock.Top); root.Children.Add(header);
        var error = new TextBlock { Foreground = Brushes.Firebrick, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 0, 0, 8) };
        var footer = new StackPanel { Margin = new Thickness(0, 14, 0, 0) }; footer.Children.Add(error);
        var actions = new WrapPanel { HorizontalAlignment = HorizontalAlignment.Right };
        var defaults = new Button { Content = T("Valori iniziali", "Defaults") }; var apply = new Button { Content = T("Applica", "Apply"), IsDefault = true }; var close = new Button { Content = T("Chiudi", "Close"), IsCancel = true };
        AutomationProperties.SetAutomationId(apply, "ApplySettings");
        actions.Children.Add(defaults); actions.Children.Add(apply); actions.Children.Add(close); footer.Children.Add(actions); DockPanel.SetDock(footer, Dock.Bottom); root.Children.Add(footer);
        var tabs = new TabControl(); root.Children.Add(tabs); Content = root;
        var general = new StackPanel { Margin = new Thickness(18) }; tabs.Items.Add(new TabItem { Header = T("Generale", "General"), Content = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = general } });
        var language = new ComboBox { ItemsSource = new[] { "Italiano", "English" }, SelectedIndex = current.Language == "it" ? 0 : 1 };
        var presence = new ComboBox { ItemsSource = new[] { T("Sempre visibile", "Always visible"), T("Solo ai promemoria", "On reminders only") }, SelectedIndex = (int)current.Presence };
        AutomationProperties.SetAutomationId(presence, "PresenceMode");
        void Field(Panel panel, string label, FrameworkElement control) { panel.Children.Add(new TextBlock { Text = label, Margin = new Thickness(0, 6, 0, 4) }); control.Margin = new Thickness(0, 0, 0, 8); panel.Children.Add(control); }
        Field(general, "Lingua / Language", language); Field(general, T("Presenza del bradipo", "Sloth presence"), presence);
        var animations = new CheckBox { Content = T("Riproduci le animazioni", "Play animations"), IsChecked = current.Animations, Margin = new Thickness(0, 10, 0, 6) };
        var reduced = new CheckBox { Content = T("Movimento ridotto (pose ferme)", "Reduced motion (still poses)"), IsChecked = current.ReducedMotion, Margin = new Thickness(0, 0, 0, 6) };
        var audio = new CheckBox { Content = T("Segnale sonoro ai promemoria", "Play a sound for reminders"), IsChecked = current.Audio, Margin = new Thickness(0, 0, 0, 6) };
        var startup = new CheckBox { Content = T("Avvia Slowly quando accedo a Windows", "Start Slowly when I sign in to Windows"), IsChecked = current.StartWithWindows, Margin = new Thickness(0, 0, 0, 12) };
        general.Children.Add(animations); general.Children.Add(reduced); general.Children.Add(audio); general.Children.Add(startup);
        var companion = new CheckBox { Content = T("Ti fa compagnia mentre lavori", "Keeps you company while you work"), IsChecked = current.CompanionEnabled, Margin = new Thickness(0, 12, 0, 6) };
        AutomationProperties.SetAutomationId(companion, "CompanionEnabled");
        var style = new ComboBox { ItemsSource = new[] { T("Tranquillo", "Quiet"), T("Equilibrato", "Balanced"), T("Vivace", "Lively") }, SelectedIndex = (int)current.CompanionStyle };
        var reading = new CheckBox { Content = T("Legge un libro", "Reads a book"), IsChecked = current.CompanionReading, Margin = new Thickness(0, 0, 0, 6) };
        var typing = new CheckBox { Content = T("Scrive al portatile", "Types on a laptop"), IsChecked = current.CompanionTyping, Margin = new Thickness(0, 0, 0, 6) };
        var walking = new CheckBox { Content = T("Fa piccoli passi vicino alla posizione scelta", "Takes small steps near your chosen position"), IsChecked = current.CompanionWalking, Margin = new Thickness(0, 0, 0, 6) };
        general.Children.Add(companion); Field(general, T("Carattere", "Personality"), style); general.Children.Add(reading); general.Children.Add(typing); general.Children.Add(walking);
        general.Children.Add(new TextBlock { Text = T("Le attività partono con Sempre visibile e si fermano durante pause, inattività e promemoria. Movimento ridotto le disattiva. Passa a Prova e usa per vederle subito.", "Activities run in Always visible mode and stop for breaks, inactivity and reminders. Reduced motion disables them. Use Try and use for an immediate preview."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray });
        var size = new Slider { Minimum = 120, Maximum = 320, Value = current.MascotSize, TickFrequency = 10, IsSnapToTickEnabled = true, ToolTip = T("Dimensione sul desktop", "Desktop size") };
        Field(general, T("Dimensione del bradipo", "Sloth size"), size);
        var speed = new ComboBox { ItemsSource = new[] { .5, .75, 1, 1.25, 1.5 }, SelectedItem = current.AnimationSpeed }; if (speed.SelectedIndex < 0) { speed.ItemsSource = new[] { .5, .75, 1, 1.25, 1.5, current.AnimationSpeed }.Distinct().Order().ToArray(); speed.SelectedItem = current.AnimationSpeed; }
        Field(general, T("Velocità delle animazioni", "Animation speed"), speed);
        var snooze = new TextBox { Text = current.SnoozeMinutes.ToString(CultureInfo.InvariantCulture) };
        Field(general, T("Rinvio dei promemoria (minuti, da 1 a 60)", "Snooze (minutes, 1 to 60)"), snooze);
        var idle = new TextBox { Text = current.IdleSeconds.ToString(CultureInfo.InvariantCulture) };
        Field(general, T("Nascondi gli inviti dopo inattività (secondi, da 30 a 3600)", "Hide reminders after inactivity (seconds, 30 to 3600)"), idle);
        var pausePanel = new StackPanel { Margin = new Thickness(18) }; tabs.Items.Add(new TabItem { Header = T("Pause", "Breaks"), Content = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = pausePanel } });
        pausePanel.Children.Add(new TextBlock { Text = T("Ogni pausa ha il suo ritmo.", "Each break has its own rhythm."), FontSize = 20, Margin = new Thickness(0, 0, 0, 14) });
        var inputs = new Dictionary<BreakKind, (CheckBox On, TextBox Interval, TextBox Duration)>();
        string DurationText(BreakKind k, int seconds) => (seconds / (k == BreakKind.Eyes ? 1m : 60m)).ToString("0.###", CultureInfo.CurrentCulture);
        foreach (var kind in Enum.GetValues<BreakKind>())
        {
            var rule = current.Schedule.For(kind); var card = new StackPanel { Margin = new Thickness(0, 0, 0, 12) };
            var on = new CheckBox { Content = text.Title(kind), IsChecked = rule.Enabled, FontWeight = FontWeights.SemiBold, Margin = new Thickness(0, 0, 0, 6) };
            var interval = new TextBox { Text = rule.IntervalMinutes.ToString(CultureInfo.InvariantCulture), Width = 70 };
            var duration = new TextBox { Text = DurationText(kind, rule.DurationSeconds), Width = 70 };
            AutomationProperties.SetAutomationId(interval, kind + "Interval"); AutomationProperties.SetAutomationId(duration, kind + "Duration");
            var row = new WrapPanel(); row.Children.Add(new TextBlock { Text = T("Ogni (min): ", "Every (min): "), VerticalAlignment = VerticalAlignment.Center }); row.Children.Add(interval);
            row.Children.Add(new TextBlock { Text = kind == BreakKind.Eyes ? T("   Durata (sec): ", "   Duration (sec): ") : T("   Durata (min): ", "   Duration (min): "), VerticalAlignment = VerticalAlignment.Center }); row.Children.Add(duration);
            card.Children.Add(on); card.Children.Add(row); pausePanel.Children.Add(card); inputs[kind] = (on, interval, duration);
        }
        pausePanel.Children.Add(new TextBlock { Text = T("Intervalli da 1 a 1440 minuti. Per gli occhi la durata è in secondi; per le altre pause è in minuti (anche decimali). Durate crescenti da occhi a pausa lunga, fra 5 secondi e 60 minuti. Le pause più lunghe comprendono quelle brevi. Cambiare i tempi conserva il lavoro già conteggiato.", "Intervals: 1 to 1440 minutes. Eye rest uses seconds; other breaks use minutes (decimals allowed). Durations increase from eyes to long break, between 5 seconds and 60 minutes. Longer breaks cover shorter ones. Changing times preserves accumulated work."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray });
        var tryPanel = new StackPanel { Margin = new Thickness(18) }; tabs.Items.Add(new TabItem { Header = T("Prova e usa", "Try and use"), Content = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = tryPanel } });
        tryPanel.Children.Add(new TextBlock { Text = T("Guarda il bradipo in movimento", "See the sloth move"), FontSize = 20, Margin = new Thickness(0, 0, 0, 12) });
        var examples = new ComboBox { ItemsSource = Enum.GetValues<MascotPose>().Select(p => new KeyValuePair<MascotPose, string>(p, text.AnimationName(p))).ToArray(), DisplayMemberPath = "Value", SelectedValuePath = "Key", SelectedValue = MascotPose.Wave };
        Field(tryPanel, T("Animazione da provare", "Animation to preview"), examples);
        var show = new Button { Content = T("Mostra animazione sul desktop", "Preview animation on desktop"), HorizontalAlignment = HorizontalAlignment.Left };
        AutomationProperties.SetAutomationId(show, "PreviewAnimation"); show.Click += (_, _) => preview((MascotPose)examples.SelectedValue); tryPanel.Children.Add(show);
        tryPanel.Children.Add(new TextBlock { Text = T("L’anteprima non modifica i timer delle pause. Con movimento ridotto viene mostrata una posa ferma.", "Preview does not change break timers. Reduced motion shows a still pose."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray, Margin = new Thickness(0, 7, 0, 22) });
        tryPanel.Children.Add(new TextBlock { Text = T("Fai una pausa adesso", "Take a break now"), FontSize = 20, Margin = new Thickness(0, 0, 0, 10) });
        foreach (var kind in Enum.GetValues<BreakKind>())
        {
            var start = new Button { Content = text.Title(kind), HorizontalAlignment = HorizontalAlignment.Left }; start.Click += (_, _) => manual(kind); AutomationProperties.SetAutomationId(start, "Manual" + kind); tryPanel.Children.Add(start);
        }
        var pauseButton = new Button { Content = T("Sospendi per 30 min / riprendi", "Pause for 30 min / resume"), HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(3, 16, 3, 3) }; pauseButton.Click += (_, _) => pause(); tryPanel.Children.Add(pauseButton);
        if (exit is not null) { var quit = new Button { Content = T("Esci da Slowly", "Quit Slowly"), HorizontalAlignment = HorizontalAlignment.Left }; quit.Click += (_, _) => exit(); tryPanel.Children.Add(quit); }
        tryPanel.Children.Add(new TextBlock { Text = T("Puoi sempre continuare a lavorare. Fai doppio clic sul bradipo o sull’icona vicino all’orologio per tornare qui.", "You can always keep working. Double-click the sloth or the tray icon to return here."), TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 14, 0, 0) });
        defaults.Click += (_, _) =>
        {
            var d = new AppSettings(); companion.IsChecked = reading.IsChecked = typing.IsChecked = walking.IsChecked = true; style.SelectedIndex = 1; animations.IsChecked = true; reduced.IsChecked = false; audio.IsChecked = false; presence.SelectedIndex = 0; size.Value = d.MascotSize; speed.SelectedItem = 1d; snooze.Text = "5"; idle.Text = "120";
            foreach (var entry in inputs) { var r = d.Schedule.For(entry.Key); entry.Value.On.IsChecked = r.Enabled; entry.Value.Interval.Text = r.IntervalMinutes.ToString(CultureInfo.InvariantCulture); entry.Value.Duration.Text = DurationText(entry.Key, r.DurationSeconds); }
        };
        apply.Click += (_, _) =>
        {
            error.Text = "";
            error.Foreground = Brushes.Firebrick;
            try
            {
                int Number(TextBox box) => int.Parse(box.Text.Trim(), NumberStyles.None, CultureInfo.InvariantCulture);
                BreakPreference Rule(BreakKind k)
                {
                    var i = inputs[k]; var value = decimal.Parse(i.Duration.Text.Trim().Replace(',', '.'), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture);
                    var seconds = checked((int)Math.Round(value * (k == BreakKind.Eyes ? 1 : 60), MidpointRounding.AwayFromZero));
                    return new() { Enabled = i.On.IsChecked == true, IntervalMinutes = Number(i.Interval), DurationSeconds = seconds };
                }
                var proposed = current with { Language = language.SelectedIndex == 0 ? "it" : "en", Presence = (PresenceMode)presence.SelectedIndex, Audio = audio.IsChecked == true,
                    CompanionEnabled = companion.IsChecked == true, CompanionStyle = (CompanionStyle)style.SelectedIndex, CompanionReading = reading.IsChecked == true, CompanionTyping = typing.IsChecked == true, CompanionWalking = walking.IsChecked == true, Animations = animations.IsChecked == true, ReducedMotion = reduced.IsChecked == true, StartWithWindows = startup.IsChecked == true, MascotSize = (int)size.Value, AnimationSpeed = (double)speed.SelectedItem,
                    SnoozeMinutes = Number(snooze), IdleSeconds = Number(idle), Schedule = new() { Eyes = Rule(BreakKind.Eyes), Posture = Rule(BreakKind.Posture), Movement = Rule(BreakKind.Movement), Long = Rule(BreakKind.Long) } };
                if (!proposed.IsValid()) throw new FormatException();
                if (save(proposed)) { if (proposed.Language != current.Language) Close(); else { error.Foreground = Brushes.DarkGreen; error.Text = T("Impostazioni salvate.", "Settings saved."); } }
            }
            catch (Exception ex) when (ex is FormatException or OverflowException) { error.Text = T("Controlla i numeri e gli intervalli indicati. Le durate devono essere crescenti da occhi a pausa lunga.", "Check the numbers and allowed ranges. Durations must increase from eyes to long break."); }
        };
        close.Click += (_, _) => Close();
    }
}

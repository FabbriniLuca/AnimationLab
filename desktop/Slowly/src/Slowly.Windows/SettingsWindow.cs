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
    private readonly Button studyStart = new(), studyPause = new(), studyReset = new();
    public void UpdateSession(PomodoroEngine engine, Localization text, bool unavailable)
    {
        studyStart.Content = engine.IsPaused ? text.Pick("Riprendi", "Resume") : engine.Phase == PomodoroPhase.BreakReady ? text.Pick("Inizia pausa", "Start break") : text.Pick("Inizia concentrazione", "Start focus");
        studyStart.IsEnabled = !unavailable && (!engine.Running || engine.IsPaused);
        studyPause.IsEnabled = engine.Running && !engine.IsPaused;
        studyReset.IsEnabled = engine.Phase != PomodoroPhase.Ready || engine.CompletedSessions != 0;
    }
    public void UpdateStatus(string status) => live.Text = status;
    public void BringToFront()
    {
        if (WindowState == WindowState.Minimized) WindowState = WindowState.Normal;
        if (!IsVisible) Show();
        Activate();
    }
    public SettingsWindow(AppSettings current, Localization text, Func<AppSettings, bool> save,
        Action<BreakKind> manual, Action pause, Action? exit = null, Action? pomodoroStart = null, Action? pomodoroPause = null, Action? pomodoroReset = null, Action? motivation = null)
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
        var session = new StackPanel { Margin = new Thickness(18) };
        tabs.Items.Add(new TabItem { Header = T("Sessione", "Session"), Content = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = session } });
        session.Children.Add(new TextBlock { Text = T("Come vuoi usare Slowly?", "How would you like to use Slowly?"), FontSize = 22, Margin = new Thickness(0,0,0,12) });
        var mode = new ComboBox { ItemsSource = new[] { T("Lavoro · promemoria soft", "Work · soft reminders"), T("Studio · metodo Pomodoro", "Study · Pomodoro") }, SelectedIndex = (int)current.Mode };
        AutomationProperties.SetAutomationId(mode, "ActivityMode"); session.Children.Add(mode);
        var workSession = new StackPanel { Margin = new Thickness(0,18,0,0) };
        var studySession = new StackPanel { Margin = new Thickness(0,18,0,0) };
        session.Children.Add(workSession); session.Children.Add(studySession);
        workSession.Children.Add(new TextBlock { Text = T("Lavora al tuo ritmo. Slowly ti invita a riposare occhi, postura e movimento senza interromperti.", "Work at your own pace. Slowly gently reminds you to rest your eyes, change posture and move."), TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0,0,0,16) });
        var eyeBreak = new Button { Content = T("Pausa occhi adesso", "Take an eye break"), HorizontalAlignment = HorizontalAlignment.Left };
        AutomationProperties.SetAutomationId(eyeBreak, "ManualEyes"); eyeBreak.Click += (_,_) => manual(BreakKind.Eyes); workSession.Children.Add(eyeBreak);
        var workPause = new Button { Content = T("Sospendi per 30 min / riprendi", "Pause for 30 min / resume"), HorizontalAlignment = HorizontalAlignment.Left }; workPause.Click += (_,_) => pause(); workSession.Children.Add(workPause);
        studySession.Children.Add(new TextBlock { Text = T("Un momento per concentrarti, poi una pausa. Avvii ogni fase quando sei pronto. I promemoria di Lavoro restano sospesi.", "A time to focus, then a break. Start each phase when you are ready. Work reminders stay suspended."), TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0,0,0,16) });
        studyStart.Content = T("Inizia concentrazione", "Start focus"); studyPause.Content = T("Metti in pausa", "Pause"); studyReset.Content = T("Azzera il ciclo", "Reset cycle");
        AutomationProperties.SetAutomationId(studyStart, "PomodoroStart"); AutomationProperties.SetAutomationId(studyPause, "PomodoroPause"); AutomationProperties.SetAutomationId(studyReset, "PomodoroReset");
        studyStart.Click += (_,_) => pomodoroStart?.Invoke(); studyPause.Click += (_,_) => pomodoroPause?.Invoke(); studyReset.Click += (_,_) => pomodoroReset?.Invoke();
        foreach(var button in new[]{studyStart,studyPause,studyReset}) { button.HorizontalAlignment = HorizontalAlignment.Left; studySession.Children.Add(button); }
        studySession.Children.Add(new TextBlock { Text = T("I tempi si cambiano nella scheda Ritmo. Leggere senza usare mouse e tastiera conta come concentrazione. Dopo il blocco del PC premi Riprendi.", "Change durations in Rhythm. Reading without mouse or keyboard input counts as focus. After locking the PC, choose Resume."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray, Margin = new Thickness(0,16,0,0) });
        var motivate = new Button { Content = T("Vai con la motivazione", "Time for motivation"), HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(0,20,0,0) };
        AutomationProperties.SetAutomationId(motivate, "MotivationVideo"); motivate.Click += (_,_) => motivation?.Invoke(); session.Children.Add(motivate);
        if(exit is not null) { var quit = new Button { Content = T("Esci da Slowly", "Quit Slowly"), HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(0,24,0,0) }; quit.Click += (_,_) => exit(); session.Children.Add(quit); }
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
        var breakUpdates = new CheckBox { Content = T("Mostra il tempo della pausa con comparse occasionali", "Show occasional break countdown updates"), IsChecked = current.OccasionalBreakUpdates, Margin = new Thickness(0,0,0,8), ToolTip = T("Se disattivato, il conto alla rovescia resta visibile durante la pausa.", "When disabled, the break countdown stays visible.") };
        AutomationProperties.SetAutomationId(breakUpdates, "OccasionalBreakUpdates"); general.Children.Add(breakUpdates);
        general.Children.Add(audio); general.Children.Add(startup); general.Children.Add(reduced);
        var coachEnabled = new CheckBox { Content = T("Chiedimi ogni tanto cosa sto facendo", "Occasionally ask me how I'm doing"), IsChecked = current.FocusCoachEnabled, Margin = new Thickness(0,8,0,8) };
        general.Children.Add(coachEnabled);
        var companion = new CheckBox { Content = T("Ti fa compagnia", "Keeps you company"), IsChecked = current.CompanionEnabled, Margin = new Thickness(0, 12, 0, 6) };
        AutomationProperties.SetAutomationId(companion, "CompanionEnabled");
        var style = new ComboBox { ItemsSource = new[] { T("Tranquillo", "Quiet"), T("Equilibrato", "Balanced"), T("Vivace", "Lively") }, SelectedIndex = (int)current.CompanionStyle };
        var reading = new CheckBox { Content = T("Legge un libro", "Reads a book"), IsChecked = current.CompanionReading, Margin = new Thickness(0, 0, 0, 6) };
        var typing = new CheckBox { Content = T("Scrive al portatile", "Types on a laptop"), IsChecked = current.CompanionTyping, Margin = new Thickness(0, 0, 0, 6) };
        var walking = new CheckBox { Content = T("Fa piccoli passi vicino alla posizione scelta", "Takes small steps near your chosen position"), IsChecked = current.CompanionWalking, Margin = new Thickness(0, 0, 0, 6) };
        general.Children.Add(companion); Field(general, T("Carattere", "Personality"), style); general.Children.Add(reading); general.Children.Add(typing); general.Children.Add(walking);
        general.Children.Add(new TextBlock { Text = T("Le attività partono con Sempre visibile e si fermano durante pause, inattività e promemoria. Movimento ridotto le disattiva.", "Activities run in Always visible mode and stop for breaks, inactivity and reminders. Reduced motion disables them."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray });
        var size = new Slider { Minimum = 120, Maximum = 320, Value = current.MascotSize, TickFrequency = 10, IsSnapToTickEnabled = true, ToolTip = T("Dimensione sul desktop", "Desktop size") };
        Field(general, T("Dimensione del bradipo", "Sloth size"), size);
        var advanced = new StackPanel { Margin = new Thickness(8) };
        general.Children.Add(new Expander { Header = T("Preferenze avanzate", "Advanced preferences"), Content = advanced, Margin = new Thickness(0,12,0,0) }); advanced.Children.Add(animations);
        var userName = new TextBox { Text = current.UserName };
        var coachInterval = new TextBox { Text = current.CoachIntervalMinutes.ToString(CultureInfo.InvariantCulture) };
        Field(advanced, T("Come ti chiami?", "Your name"), userName);
        Field(advanced, T("Intervallo indicativo degli inviti (minuti, 10–60)", "Approximate check-in interval (minutes, 10–60)"), coachInterval);
        var videoPath = new TextBox { Text = current.MotivationVideoPath, TextWrapping = TextWrapping.Wrap };
        Field(advanced, T("Video per la motivazione", "Motivation video"), videoPath);
        var chooseVideo = new Button { Content = T("Scegli video…", "Choose video…"), HorizontalAlignment = HorizontalAlignment.Left };
        chooseVideo.Click += (_,_) =>
        {
            var picker = new Microsoft.Win32.OpenFileDialog { Filter = T("Video|*.mp4;*.wmv;*.avi;*.m4v|Tutti i file|*.*", "Video|*.mp4;*.wmv;*.avi;*.m4v|All files|*.*"), CheckFileExists = true };
            if(picker.ShowDialog(this) == true) videoPath.Text = picker.FileName;
        };
        advanced.Children.Add(chooseVideo);
        var speed = new ComboBox { ItemsSource = new[] { .5, .75, 1, 1.25, 1.5 }, SelectedItem = current.AnimationSpeed }; if (speed.SelectedIndex < 0) { speed.ItemsSource = new[] { .5, .75, 1, 1.25, 1.5, current.AnimationSpeed }.Distinct().Order().ToArray(); speed.SelectedItem = current.AnimationSpeed; }
        Field(advanced, T("Velocità delle animazioni", "Animation speed"), speed);
        var snooze = new TextBox { Text = current.SnoozeMinutes.ToString(CultureInfo.InvariantCulture) };
        Field(advanced, T("Rinvio dei promemoria (minuti, da 1 a 60)", "Snooze (minutes, 1 to 60)"), snooze);
        var idle = new TextBox { Text = current.IdleSeconds.ToString(CultureInfo.InvariantCulture) };
        Field(advanced, T("Nascondi gli inviti dopo inattività (secondi, da 30 a 3600)", "Hide reminders after inactivity (seconds, 30 to 3600)"), idle);
        var pausePanel = new StackPanel { Margin = new Thickness(18) }; tabs.Items.Add(new TabItem { Header = T("Ritmo", "Rhythm"), Content = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = pausePanel } });
        var rhythmRoot = pausePanel;
        var pomodoroPanel = new StackPanel(); rhythmRoot.Children.Add(pomodoroPanel);
        pomodoroPanel.Children.Add(new TextBlock { Text = T("Il tuo ritmo di studio", "Your study rhythm"), FontSize = 20, Margin = new Thickness(0,0,0,12) });
        var focusMinutes = new TextBox { Text = current.Pomodoro.FocusMinutes.ToString(CultureInfo.InvariantCulture) };
        var shortMinutes = new TextBox { Text = current.Pomodoro.ShortBreakMinutes.ToString(CultureInfo.InvariantCulture) };
        var longMinutes = new TextBox { Text = current.Pomodoro.LongBreakMinutes.ToString(CultureInfo.InvariantCulture) };
        var sessionsBeforeLong = new TextBox { Text = current.Pomodoro.SessionsBeforeLongBreak.ToString(CultureInfo.InvariantCulture) };
        AutomationProperties.SetAutomationId(focusMinutes, "FocusMinutes"); AutomationProperties.SetAutomationId(shortMinutes, "ShortBreakMinutes"); AutomationProperties.SetAutomationId(longMinutes, "LongBreakMinutes"); AutomationProperties.SetAutomationId(sessionsBeforeLong, "SessionsBeforeLongBreak");
        Field(pomodoroPanel, T("Concentrazione (minuti, 1–180)", "Focus (minutes, 1–180)"), focusMinutes);
        Field(pomodoroPanel, T("Pausa breve (minuti, 1–60)", "Short break (minutes, 1–60)"), shortMinutes);
        Field(pomodoroPanel, T("Pausa lunga (minuti, fino a 120)", "Long break (minutes, up to 120)"), longMinutes);
        Field(pomodoroPanel, T("Sessioni prima della pausa lunga (2–12)", "Sessions before a long break (2–12)"), sessionsBeforeLong);
        pomodoroPanel.Children.Add(new TextBlock { Text = T("La pausa lunga deve durare almeno quanto quella breve. Le modifiche valgono dalle prossime fasi; il timer in corso conserva la durata iniziale.", "The long break must be at least as long as the short break. Changes apply to future phases; the current timer keeps its original duration."), TextWrapping = TextWrapping.Wrap, Foreground = Brushes.DimGray });
        pausePanel = new StackPanel(); rhythmRoot.Children.Add(pausePanel);
        void ShowMode()
        {
            var study = mode.SelectedIndex == (int)ActivityMode.Study;
            studySession.Visibility = pomodoroPanel.Visibility = study ? Visibility.Visible : Visibility.Collapsed;
            workSession.Visibility = pausePanel.Visibility = study ? Visibility.Collapsed : Visibility.Visible;
        }
        ShowMode();
        var changingMode = false;
        mode.SelectionChanged += (_,_) =>
        {
            if(changingMode) return;
            var proposed = current with { Mode = (ActivityMode)mode.SelectedIndex };
            if(save(proposed)) current = proposed;
            else { changingMode = true; mode.SelectedIndex = (int)current.Mode; changingMode = false; }
            ShowMode();
        };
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
        defaults.Click += (_, _) =>
        {
            var d = new AppSettings(); coachEnabled.IsChecked = true; userName.Text = d.UserName; coachInterval.Text = "15"; breakUpdates.IsChecked = true; videoPath.Text = d.MotivationVideoPath; companion.IsChecked = reading.IsChecked = typing.IsChecked = walking.IsChecked = true; style.SelectedIndex = 1; animations.IsChecked = true; reduced.IsChecked = false; audio.IsChecked = false; presence.SelectedIndex = 0; size.Value = d.MascotSize; speed.SelectedItem = 1d; snooze.Text = "5"; idle.Text = "120";
            focusMinutes.Text = "25"; shortMinutes.Text = "5"; longMinutes.Text = "15"; sessionsBeforeLong.Text = "4";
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
                var proposed = current with { Language = language.SelectedIndex == 0 ? "it" : "en", Presence = (PresenceMode)presence.SelectedIndex, Audio = audio.IsChecked == true, FocusCoachEnabled = coachEnabled.IsChecked == true, UserName = userName.Text.Trim(), CoachIntervalMinutes = Number(coachInterval), OccasionalBreakUpdates = breakUpdates.IsChecked == true, MotivationVideoPath = videoPath.Text.Trim(),
                    CompanionEnabled = companion.IsChecked == true, CompanionStyle = (CompanionStyle)style.SelectedIndex, CompanionReading = reading.IsChecked == true, CompanionTyping = typing.IsChecked == true, CompanionWalking = walking.IsChecked == true, Animations = animations.IsChecked == true, ReducedMotion = reduced.IsChecked == true, StartWithWindows = startup.IsChecked == true, MascotSize = (int)size.Value, AnimationSpeed = (double)speed.SelectedItem,
                    Pomodoro = mode.SelectedIndex == (int)ActivityMode.Work ? current.Pomodoro : new() { FocusMinutes = Number(focusMinutes), ShortBreakMinutes = Number(shortMinutes), LongBreakMinutes = Number(longMinutes), SessionsBeforeLongBreak = Number(sessionsBeforeLong) }, SnoozeMinutes = Number(snooze), IdleSeconds = Number(idle), Schedule = mode.SelectedIndex == (int)ActivityMode.Study ? current.Schedule : new() { Eyes = Rule(BreakKind.Eyes), Posture = Rule(BreakKind.Posture), Movement = Rule(BreakKind.Movement), Long = Rule(BreakKind.Long) } };
                if (!proposed.IsValid()) throw new FormatException();
                if (save(proposed)) { var changedLanguage = proposed.Language != current.Language; current = proposed; if (changedLanguage) Close(); else { error.Foreground = Brushes.DarkGreen; error.Text = T("Impostazioni salvate.", "Settings saved."); } }
            }
            catch (Exception ex) when (ex is FormatException or OverflowException) { error.Text = T("Controlla il nome (1–40 caratteri), il percorso completo del video e i tempi indicati. In Lavoro le durate crescono da occhi a pausa lunga; in Studio la pausa lunga non può essere più breve di quella breve.", "Check your name (1–40 characters), full video path, durations and ranges. Work breaks increase from eyes to long break; the study long break cannot be shorter than the short break."); }
        };
        close.Click += (_, _) => Close();
    }
}

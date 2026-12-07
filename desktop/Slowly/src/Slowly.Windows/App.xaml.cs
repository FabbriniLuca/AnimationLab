using System.Diagnostics;
using System.IO;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Win32;
using Slowly.Core;
using Slowly.Infrastructure;
using Forms = System.Windows.Forms;

namespace Slowly.Windows;

public partial class App : System.Windows.Application
{
    private readonly BreakEngine engine = new();
    private readonly PomodoroEngine pomodoro = new();
    private readonly BreakCheckInScheduler breakCheckIns = new();
    private readonly FocusCoach focusCoach = new();
    private CoachMessage? lastCoachMessage;
    private bool offerStudyAfterVideo;
    private MotivationWindow? motivationWindow;
    private static string SettingsPath()
    {
        var args = Environment.GetCommandLineArgs(); var i = Array.IndexOf(args, "--data-dir");
        var root = i >= 0 && i + 1 < args.Length ? args[i + 1] : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Slowly");
        return Path.Combine(root, "settings.json");
    }
    private readonly SettingsStore store = new(SettingsPath());
    private AppSettings settings = new();
    private Localization text = new("it");
    private OverlayWindow overlay = null!;
    private SettingsWindow? preferences;
    private Forms.NotifyIcon tray = null!;
    private readonly DispatcherTimer timer = new() { Interval = TimeSpan.FromMilliseconds(500) };
    private readonly Stopwatch elapsed = new();
    private TimeSpan previous;
    private bool locked, disconnected, suspended, reminderWasVisible, quitting, idleNow;
    private PomodoroPhase lastStudyPhase;
    private bool lastStudyPaused, hadActiveWorkBreak;
    private TimeSpan shownAt;
    private TimeSpan pauseUntil;
    private Mutex? instance;
    private EventWaitHandle? showSettings;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var renderCheck = Array.IndexOf(e.Args,"--coach-headless-check");
        if(renderCheck>=0)
        {
            if(renderCheck+1>=e.Args.Length) { Shutdown(2); return; }
            try { CoachHeadlessCheck.Run(e.Args[renderCheck+1]); Shutdown(0); }
            catch(Exception ex) { File.WriteAllText(Path.Combine(e.Args[renderCheck+1],"coach-headless-error.txt"),ex.ToString()); Shutdown(1); }
            return;
        }
        var originalForeground = NativeDesktop.GetForegroundWindow();
        var smokeSuffix = e.Args.Contains("--smoke-test") || e.Args.Contains("--companion-check") ? ".Smoke." + Environment.ProcessId : "";
        instance = new Mutex(true, "Local\\Slowly.Desktop.SingleInstance" + smokeSuffix, out var first);
        if (!first)
        {
            if (!e.Args.Contains("--background") && !e.Args.Contains("--smoke-test"))
            {
                try { using var signal = EventWaitHandle.OpenExisting("Local\\Slowly.ShowSettings"); signal.Set(); }
                catch (WaitHandleCannotBeOpenedException) { }
            }
            instance.Dispose(); instance = null; Shutdown(e.Args.Contains("--smoke-test") ? 2 : 0); return;
        }
        showSettings = new(false, EventResetMode.AutoReset, "Local\\Slowly.ShowSettings" + smokeSuffix);
        var firstLaunch = !File.Exists(SettingsPath());
        settings = store.Load(); text = new(settings.Language); engine.Reconfigure(settings.Schedule); pomodoro.Reconfigure(settings.Pomodoro);
        IMascotSource images;
        try { images = new PngSequenceMascotSource(Path.Combine(AppContext.BaseDirectory, "Assets", "Companion")); }
        catch (Exception ex) when (ex is IOException or System.Text.Json.JsonException) { images = new StaticMascotSource(Path.Combine(AppContext.BaseDirectory, "Assets")); }
        overlay = new(images);
        overlay.StartRequested += () => { if (settings.Mode == ActivityMode.Study) { StartStudy(); return; } Tick(); if (engine.StartBreak()) { breakCheckIns.Reset(); PlayActive(); } Refresh(); };
        overlay.SnoozeRequested += () => { Tick(); engine.Snooze(TimeSpan.FromMinutes(settings.SnoozeMinutes)); overlay.Play(MascotPose.Impatient); Refresh(); };
        overlay.CancelRequested += () => { if (settings.Mode == ActivityMode.Study) PauseStudy(); else CancelWorkBreak(); };
        overlay.SettingsRequested += OpenSettings;
        overlay.PositionChanged += SavePosition;
        overlay.CoachReplyRequested += ReplyToCoach;
        tray = new Forms.NotifyIcon { Icon = System.Drawing.SystemIcons.Information, Text = "Slowly", Visible = true };
        tray.DoubleClick += (_, _) => Dispatcher.Invoke(OpenSettings);
        UpdateTray();
        SystemEvents.SessionSwitch += OnSessionSwitch;
        SystemEvents.PowerModeChanged += OnPowerChanged;
        SystemEvents.DisplaySettingsChanged += OnDisplayChanged;
        locked = NativeDesktop.InputDesktopUnavailable();
        engine.Advance(TimeSpan.Zero, State);
        SessionEnding += (_, _) => Quit();
        elapsed.Start(); timer.Tick += (_, _) => Tick(); timer.Start();
        overlay.Render(engine, settings, text);
        overlay.Show(); overlay.Reposition(settings.PixelX, settings.PixelY);
        Refresh();
        if (!e.Args.Contains("--smoke-test") && !e.Args.Contains("--background") && (firstLaunch || e.Args.Contains("--settings"))) OpenSettings();
        if (e.Args.Contains("--companion-check"))
        {
            var index = Array.IndexOf(e.Args, "--smoke-report");
            if (index < 0 || index + 1 >= e.Args.Length) { Quit(2); return; }
            DesktopCompanionCheck.Start(overlay, e.Args[index + 1], Quit);
        }
        if (store.Warning is not null)
            Dispatcher.BeginInvoke(() => System.Windows.MessageBox.Show(text.Pick("Impossibile leggere le impostazioni. Uso i valori iniziali; il file originale è conservato.\n", "Settings could not be read. Using defaults; the original file is preserved.\n") + store.Warning, "Slowly"));
        if (e.Args.Contains("--smoke-test"))
        {
            // Opt-in lifecycle check: actual WPF window, native placement and tray, then clean exit.
            var smoke = new DispatcherTimer { Interval = TimeSpan.FromSeconds(3) };
            smoke.Tick += (_, _) =>
            {
                smoke.Stop();
                var index = Array.IndexOf(e.Args, "--smoke-report");
                var report = index >= 0 && index + 1 < e.Args.Length ? e.Args[index + 1] : null;
                try { DesktopSmokeCheck.Run(overlay, originalForeground, report); Quit(); }
                catch (Exception ex)
                {
                    if (report is not null) File.AppendAllText(report, Environment.NewLine + ex);
                    Quit(1);
                }
            }; smoke.Start();
        }
    }
    private SessionState State => suspended ? SessionState.Suspended : locked || disconnected ? SessionState.Locked
        : elapsed.Elapsed < pauseUntil ? SessionState.Paused : SessionState.Available;
    private void Tick()
    {
        if (quitting) return;
        if (showSettings?.WaitOne(0) == true) OpenSettings();
        var now = elapsed.Elapsed;
        var delta = now - previous; previous = now;
        // Unknown dispatcher stalls are not work or break evidence. Known away sessions can be long.
        if (State == SessionState.Available && delta > TimeSpan.FromSeconds(5))
        {
            engine.CancelBreak(); pomodoro.Pause(); delta = TimeSpan.Zero;
        }
        var idle = NativeDesktop.IdleTime();
        idleNow = idle is null || idle >= TimeSpan.FromSeconds(settings.IdleSeconds);
        if (settings.Mode == ActivityMode.Study) pomodoro.Advance(delta, State);
        else
        {
            var activeBefore = engine.Active;
            engine.Advance(delta, State, idleNow);
            if (activeBefore is not null && engine.Active is null && State == SessionState.Available && activeBefore.Elapsed + delta >= activeBefore.Required)
                overlay.Play(MascotPose.Celebrate);
            if (engine.Visible is not null && reminderWasVisible && now - shownAt >= TimeSpan.FromSeconds(45))
                engine.Snooze(TimeSpan.FromMinutes(settings.SnoozeMinutes));
        }
        Refresh();
    }
    private void Refresh()
    {
        TimeSpan? remaining = settings.Mode == ActivityMode.Study
            ? (pomodoro.IsBreak && !pomodoro.IsPaused ? pomodoro.Remaining : null)
            : (engine.Active is { } currentBreak ? currentBreak.Required - currentBreak.Elapsed : null);
        var context = settings.Mode == ActivityMode.Study ? "study:" + pomodoro.Phase : "work:" + engine.Active?.Kind;
        var checkIn = breakCheckIns.Update(elapsed.Elapsed, remaining, context, State == SessionState.Available && settings.OccasionalBreakUpdates);
        var showBreakCountdown = !settings.OccasionalBreakUpdates || checkIn.Visible;
        if(checkIn.Started) overlay.Remind();
        var eligible = State == SessionState.Available && !idleNow && preferences is null && motivationWindow is null
            && (settings.Mode == ActivityMode.Study || (engine.Active is null && engine.Visible is null && engine.Pending is null)) && !pomodoro.Running && !pomodoro.Waiting;
        var coachMessage = focusCoach.Update(elapsed.Elapsed, settings, eligible);
        overlay.SetCoach(coachMessage);
        if(coachMessage != lastCoachMessage && coachMessage?.Kind is CoachMessageKind.Question or CoachMessageKind.SmallStepInvite) overlay.Remind();
        lastCoachMessage = coachMessage;

        if (settings.Mode == ActivityMode.Study)
        {
            if (pomodoro.Phase != lastStudyPhase)
            {
                if (pomodoro.Phase == PomodoroPhase.BreakReady) { overlay.Remind(); NotifyStudy(); }
                if (pomodoro.Phase is PomodoroPhase.FocusReady or PomodoroPhase.SmallStepComplete) { overlay.Play(MascotPose.Celebrate); NotifyStudy(); }
                lastStudyPhase = pomodoro.Phase;
                UpdateTray();
            }
            if(lastStudyPaused != pomodoro.IsPaused) { lastStudyPaused = pomodoro.IsPaused; UpdateTray(); }
            overlay.RenderStudy(pomodoro, settings, text, idleNow, State is SessionState.Locked or SessionState.Suspended, showBreakCountdown);
            tray.Text = ("Slowly · " + text.PomodoroTitle(pomodoro) + " · " + Localization.Countdown(pomodoro.Remaining))[..Math.Min(63, ("Slowly · " + text.PomodoroTitle(pomodoro) + " · " + Localization.Countdown(pomodoro.Remaining)).Length)];
        }
        else
        {
            if(hadActiveWorkBreak != (engine.Active is not null)) { hadActiveWorkBreak = engine.Active is not null; UpdateTray(); }
            var visible = State is SessionState.Available or SessionState.Paused && (engine.Active is not null || engine.Visible is not null || settings.Presence == PresenceMode.Always);
            var reminderVisible = visible && engine.Visible is not null;
            if (reminderVisible && !reminderWasVisible)
            {
                shownAt = elapsed.Elapsed; overlay.Remind();
                if (settings.Audio) System.Media.SystemSounds.Asterisk.Play();
            }
            reminderWasVisible = reminderVisible;
            overlay.Render(engine, settings, text, State == SessionState.Paused, State is SessionState.Locked or SessionState.Suspended, showBreakCountdown);
            tray.Text = text.Pick("Slowly · Lavoro", "Slowly · Work");
        }
        preferences?.UpdateStatus(StatusText());
        preferences?.UpdateSession(pomodoro, text, State is SessionState.Locked or SessionState.Suspended);
    }
    private void NotifyStudy() { if (settings.Audio) System.Media.SystemSounds.Asterisk.Play(); }
    private void OnSessionSwitch(object sender, SessionSwitchEventArgs e) => Dispatcher.Invoke(() =>
    {
        Tick();
        if (e.Reason == SessionSwitchReason.SessionLock) locked = true;
        if (e.Reason == SessionSwitchReason.SessionUnlock) locked = false;
        if (e.Reason is SessionSwitchReason.RemoteDisconnect or SessionSwitchReason.ConsoleDisconnect) disconnected = true;
        if (e.Reason is SessionSwitchReason.RemoteConnect or SessionSwitchReason.ConsoleConnect)
        {
            disconnected = false; locked = NativeDesktop.InputDesktopUnavailable();
        }
        engine.Advance(TimeSpan.Zero, State); pomodoro.Advance(TimeSpan.Zero, State);
        if(State is SessionState.Locked or SessionState.Suspended) motivationWindow?.PauseForSession();
        Refresh();
    });
    private void OnPowerChanged(object sender, PowerModeChangedEventArgs e) => Dispatcher.Invoke(() =>
    {
        // Tick before transition attributes the suspended interval to the previous state.
        Tick();
        if (e.Mode == PowerModes.Suspend) suspended = true;
        if (e.Mode == PowerModes.Resume) suspended = false;
        engine.Advance(TimeSpan.Zero, State); pomodoro.Advance(TimeSpan.Zero, State);
        if(State is SessionState.Locked or SessionState.Suspended) motivationWindow?.PauseForSession();
        Refresh();
    });
    private void OnDisplayChanged(object? sender, EventArgs e) => Dispatcher.BeginInvoke(() => NativeDesktop.Clamp(overlay));
    private void UpdateTray()
    {
        var old = tray.ContextMenuStrip;
        var menu = new Forms.ContextMenuStrip();
        menu.Items.Add(text.Pick("Impostazioni…", "Settings…"), null, (_, _) => Dispatcher.Invoke(OpenSettings));
        var modes = new Forms.ToolStripMenuItem(text.Pick("Modalità", "Mode"));
        foreach(var mode in Enum.GetValues<ActivityMode>())
        {
            var item = new Forms.ToolStripMenuItem(mode == ActivityMode.Work ? text.Pick("Lavoro", "Work") : text.Pick("Studio · Pomodoro", "Study · Pomodoro")) { Checked = settings.Mode == mode };
            item.Click += (_,_) => Dispatcher.Invoke(() => { if (ApplySettings(settings with { Mode = mode })) { preferences?.Close(); OpenSettings(); } }); modes.DropDownItems.Add(item);
        }
        menu.Items.Add(modes);
        if(settings.Mode == ActivityMode.Study)
        {
            var start = menu.Items.Add(pomodoro.IsPaused ? text.Pick("Riprendi Pomodoro", "Resume Pomodoro") : pomodoro.Phase == PomodoroPhase.BreakReady ? text.Pick("Inizia pausa", "Start break") : text.Pick("Inizia concentrazione", "Start focus"), null, (_,_) => Dispatcher.Invoke(StartStudy));
            start.Enabled = !pomodoro.Running || pomodoro.IsPaused;
            var pause = menu.Items.Add(text.Pick("Metti in pausa", "Pause"), null, (_,_) => Dispatcher.Invoke(PauseStudy)); pause.Enabled = pomodoro.Running && !pomodoro.IsPaused;
            menu.Items.Add(text.Pick("Azzera il ciclo", "Reset cycle"), null, (_,_) => Dispatcher.Invoke(ResetStudy));
        }
        else
        {
            if(engine.Active is not null) menu.Items.Add(text.Pick("Interrompi pausa", "Cancel break"), null, (_,_) => Dispatcher.Invoke(CancelWorkBreak));
            menu.Items.Add(text.Pick("Rimanda promemoria", "Snooze reminders"), null, (_, _) => Dispatcher.Invoke(() => { Tick(); engine.Snooze(TimeSpan.FromMinutes(settings.SnoozeMinutes)); Refresh(); }));
            menu.Items.Add(text.Pick("Pausa occhi adesso", "Take an eye break now"), null, (_, _) => Dispatcher.Invoke(() => StartManual(BreakKind.Eyes)));
            menu.Items.Add(text.Pick("Sospendi / riprendi promemoria", "Pause / resume reminders"), null, (_, _) => Dispatcher.Invoke(TogglePause));
        }
        menu.Items.Add(text.Pick("Riporta sullo schermo principale", "Move to primary display"), null, (_, _) => Dispatcher.Invoke(() => { overlay.Reposition(); SavePosition(); }));
        menu.Items.Add(text.Pick("Esci", "Exit"), null, (_, _) => Dispatcher.Invoke(Quit));
        tray.ContextMenuStrip = menu; old?.Dispose();
    }
    private void OpenSettings()
    {
        if (preferences is not null) { preferences.BringToFront(); return; }
        preferences = new(settings, text, ApplySettings, StartManual, TogglePause, Quit, StartStudy, PauseStudy, ResetStudy, ShowMotivation);
        preferences.Closed += (_, _) => preferences = null;
        preferences.Show();
        Refresh();
        preferences.UpdateStatus(StatusText());
        preferences.UpdateSession(pomodoro, text, State is SessionState.Locked or SessionState.Suspended);
    }
    private bool ApplySettings(AppSettings proposed)
    {
        Tick();
        proposed = proposed with { PixelX = settings.PixelX, PixelY = settings.PixelY };
        if (!TrySave(proposed)) return false;
        if(proposed.Mode != settings.Mode)
        {
            pomodoro.Pause(); engine.CancelBreak(); engine.Advance(TimeSpan.Zero, SessionState.Paused);
            pauseUntil = TimeSpan.Zero; reminderWasVisible = false;
        }
        engine.Reconfigure(proposed.Schedule); pomodoro.Reconfigure(proposed.Pomodoro);
        settings = proposed; text = new(settings.Language);
        if(settings.Mode == ActivityMode.Work) engine.Advance(TimeSpan.Zero, State, idleNow);
        UpdateTray(); Refresh(); return true;
    }
    private void ShowMotivation() => OpenMotivation(false);
    private void OpenMotivation(bool offerStudy)
    {
        try
        {
            if(!File.Exists(settings.MotivationVideoPath))
            {
                System.Windows.MessageBox.Show(text.Pick("Non trovo il video. Puoi scegliere il file in Generale → Preferenze avanzate.\n", "Video not found. Choose the file in General → Advanced preferences.\n") + settings.MotivationVideoPath, "Slowly"); return;
            }
            if(motivationWindow is not null)
            {
                if(string.Equals(motivationWindow.VideoPath, Path.GetFullPath(settings.MotivationVideoPath), StringComparison.OrdinalIgnoreCase)) { offerStudyAfterVideo |= offerStudy; motivationWindow.BringToFront(); return; }
                motivationWindow.Close();
            }
            var player = new MotivationWindow(settings.MotivationVideoPath, text);
            motivationWindow = player; offerStudyAfterVideo = offerStudy;
            player.Closed += (_,_) =>
            {
                if(!ReferenceEquals(motivationWindow, player)) return;
                motivationWindow = null;
                if(!quitting && offerStudyAfterVideo && player.Completed) focusCoach.OfferSmallStep(elapsed.Elapsed);
                offerStudyAfterVideo = false;
                if(!quitting) Refresh();
            };
            player.Show();
        }
        catch(Exception ex) when(ex is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException)
        {
            System.Windows.MessageBox.Show(text.Pick("Non riesco ad aprire il video.\n", "Could not open the video.\n") + ex.Message, "Slowly");
        }
    }
    private void ReplyToCoach(CoachReply reply)
    {
        Tick();
        var action = focusCoach.Respond(elapsed.Elapsed, reply);
        if(reply == CoachReply.Studying && focusCoach.Message?.Kind == CoachMessageKind.Praise) overlay.Play(MascotPose.Celebrate);
        if(action == CoachAction.PlayMotivation) OpenMotivation(true);
        if(action is CoachAction.StartSmallStep or CoachAction.StartPomodoro)
        {
            if(State != SessionState.Available || pomodoro.Running || pomodoro.Waiting) { Refresh(); return; }
            if(settings.Mode != ActivityMode.Study && !ApplySettings(settings with { Mode = ActivityMode.Study })) { Refresh(); return; }
            if(action == CoachAction.StartSmallStep) pomodoro.StartSmallStep(); else pomodoro.StartOrResume();
            UpdateTray();
        }
        Refresh();
    }
    private void StartStudy()
    {
        if(settings.Mode != ActivityMode.Study) return;
        Tick(); if(State != SessionState.Available) return;
        var wasBreak = pomodoro.IsBreak;
        pomodoro.StartOrResume();
        if(pomodoro.IsBreak && !wasBreak) { breakCheckIns.Reset(); overlay.Play(MascotPose.Drink); }
        UpdateTray(); Refresh();
    }
    private void PauseStudy() { if(settings.Mode != ActivityMode.Study) return; Tick(); pomodoro.Pause(); UpdateTray(); Refresh(); }
    private void ResetStudy() { if(settings.Mode != ActivityMode.Study) return; Tick(); pomodoro.Reset(); UpdateTray(); Refresh(); }
    private void PlayActive()
    {
        if (engine.Active is { } a) overlay.Play(a.Kind switch { BreakKind.Eyes => MascotPose.EyeRest, BreakKind.Long => MascotPose.Drink, _ => MascotPose.Stretch });
    }
    private void CancelWorkBreak()
    {
        if(settings.Mode != ActivityMode.Work) return;
        Tick(); if(engine.Active is null) return;
        engine.CancelBreak(); engine.Snooze(TimeSpan.FromMinutes(settings.SnoozeMinutes)); overlay.Play(MascotPose.Impatient); Refresh();
    }
    private void StartManual(BreakKind kind)
    {
        if(settings.Mode != ActivityMode.Work) return;
        Tick(); pauseUntil = TimeSpan.Zero; engine.Advance(TimeSpan.Zero, State);
        if (engine.StartBreak(kind)) { breakCheckIns.Reset(); PlayActive(); } Refresh();
    }
    private void TogglePause()
    {
        if(settings.Mode != ActivityMode.Work) return;
        Tick(); pauseUntil = State == SessionState.Paused ? TimeSpan.Zero : elapsed.Elapsed + TimeSpan.FromMinutes(30);
        engine.Advance(TimeSpan.Zero, State); UpdateTray(); Refresh();
    }
    private string StatusText()
    {
        if(settings.Mode == ActivityMode.Study) return text.Pick("Studio · ", "Study · ") + text.PomodoroTitle(pomodoro) + " · " + Localization.Countdown(pomodoro.Remaining)
            + text.Pick($" · sessioni completate: {pomodoro.CompletedSessions}", $" · completed sessions: {pomodoro.CompletedSessions}");
        if (State == SessionState.Paused) return text.Pick("Promemoria sospesi · ripresa tra ", "Reminders paused · resuming in ") + (pauseUntil - elapsed.Elapsed).ToString(@"mm\:ss");
        if (engine.Active is { } a) return text.Title(a.Kind) + " · " + (a.Required - a.Elapsed).ToString(@"mm\:ss");
        if (engine.Pending is { } pending) return text.Pick("Pausa dovuta: ", "Break due: ") + text.Title(pending.Kind);
        var enabled = settings.Schedule.Rules().Where(r => r.Enabled).ToArray();
        if (enabled.Length == 0) return text.Pick("Promemoria disattivati", "Reminders disabled");
        var next = enabled.OrderBy(r => r.Interval - engine.Worked(r.Kind)).First();
        return text.Pick("Prossima pausa: ", "Next break: ") + text.Title(next.Kind) + " · " + (next.Interval - engine.Worked(next.Kind)).ToString(@"hh\:mm\:ss");
    }
    private bool TrySave(AppSettings proposed)
    {
        var startupChanged = proposed.StartWithWindows != settings.StartWithWindows;
        try
        {
            if (startupChanged) StartupService.Apply(proposed.StartWithWindows);
            store.Save(proposed); return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Security.SecurityException)
        {
            if (startupChanged)
            {
                try { StartupService.Apply(settings.StartWithWindows); }
                catch (Exception rollback) when (rollback is IOException or UnauthorizedAccessException or System.Security.SecurityException) { }
            }
            System.Windows.MessageBox.Show(text.Pick("Impossibile salvare le impostazioni.\n", "Could not save settings.\n") + ex.Message, "Slowly"); return false;
        }
    }
    private void SavePosition()
    {
        if (!NativeDesktop.GetWindowRect(new WindowInteropHelper(overlay).Handle, out var rect)) return;
        var proposed = settings with { PixelX = rect.Left, PixelY = rect.Top };
        if (TrySave(proposed)) settings = proposed;
    }
    private void Quit() => Quit(0);
    private void Quit(int exitCode)
    {
        if (quitting) return;
        quitting = true; timer.Stop();
        motivationWindow?.Close(); preferences?.Close(); overlay.Close(); Shutdown(exitCode);
    }
    protected override void OnExit(ExitEventArgs e)
    {
        timer.Stop();
        SystemEvents.SessionSwitch -= OnSessionSwitch;
        SystemEvents.PowerModeChanged -= OnPowerChanged;
        SystemEvents.DisplaySettingsChanged -= OnDisplayChanged;
        if (tray is not null) { tray.Visible = false; tray.ContextMenuStrip?.Dispose(); tray.Dispose(); }
        showSettings?.Dispose(); instance?.ReleaseMutex(); instance?.Dispose();
        base.OnExit(e);
    }
}

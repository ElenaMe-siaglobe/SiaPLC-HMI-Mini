/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Media.Imaging;
using Avalonia.Threading;
using SiaPLC.FbdMini;
using SiaPLC.FbdMini.Controls;
using SiaPLC.FbdMini.Services;
using SiaPLC.FbdMini.Views;

namespace SiaPLC.HmiMini;

/// <summary>
    /// Отдельный редактор панели оператора: своя панель окна FBD ChromeWindow,
/// страница /panel-editor/ в WebView2 и локальный API.
/// Проекты общие с SiaPLC-FBD-Mini — панель и схема лежат в одной папке проекта.
/// </summary>
public partial class MainWindow : ChromeWindow
{
    private readonly string _root = AppContext.BaseDirectory;
    private string _projectsDir;
    private readonly int _port;
    private string _case = string.Empty;
    private string _themeId = HmiThemeCatalog.Default.Id;
    private MiniApi? _server;
    private PanelEditorApi? _panelApi;
    private readonly HmiDemoBackend _hmiDemo = new();

    private TextBlock _brandText = null!;
    private TextBlock _roleText = null!;
    private Button? _saveButton;
    private Button? _reloadButton;
    private Button? _settingsButton;
    private Button? _helpButton;
    private Button? _updateButton;
    private Button? _bottomButton;
    private Button? _moreSettingsButton;
    private ComboBox? _themeBox;
    private bool _suppressThemeEvent;
    private int _atlasPort = 48812;
    private bool _toBottom;
    private Size _launchSize;
    private PixelPoint _launchPosition;
    private WindowPlacement.Bounds? _launchOuter;
    private readonly Dictionary<string, Button> _langButtons = new(StringComparer.Ordinal);
    private static readonly Dictionary<string, Bitmap?> FlagCache = new();

    public MainWindow()
    {
        InitializeComponent();

        // Основная форма — прямоугольная, с тонкой акцентной рамкой и штатным
        // изменением размера за край/угол, как в SiaPLC-FBD-Mini и SiaAI-Status.
        WindowDecorations = Avalonia.Controls.WindowDecorations.BorderOnly;
        ExtendClientAreaToDecorationsHint = true;
        ExtendClientAreaTitleBarHeightHint = 46;
        TransparencyLevelHint = new[] { WindowTransparencyLevel.None };
        SquareWindowFrame = true;

        var config = ReadConfig();
        _port = config["port"]?.GetValue<int>() ?? 48902;
        _case = config["case"]?.GetValue<string>()?.Trim() ?? string.Empty;
        _atlasPort = config["atlas_port"]?.GetValue<int>() ?? 48812;
        _themeId = HmiThemeCatalog.Find(config["theme"]?.GetValue<string>()).Id;

        // Из SiaPLC-FBD-Mini панель открывается с --case <id> и --projects <папка проектов>:
        // показываем именно её и берём проекты из фактической папки запустившего FBD,
        // а не из устаревшего config.json рядом с HMI (программы могут лежать в разных местах).
        var argv = Environment.GetCommandLineArgs();
        var projectsDirArg = string.Empty;
        for (var i = 0; i + 1 < argv.Length; i++)
        {
            if (argv[i].Equals("--case", StringComparison.OrdinalIgnoreCase))
            {
                _case = argv[i + 1].Trim();
            }
            else if (argv[i].Equals("--projects", StringComparison.OrdinalIgnoreCase))
            {
                projectsDirArg = argv[i + 1].Trim().Trim('"');
            }
        }
        _projectsDir = ResolveProjectsDir(projectsDirArg.Length > 0 ? projectsDirArg : config["projectsDir"]?.GetValue<string>());
        if (projectsDirArg.Length > 0)
        {
            SaveProjectsDirToConfig(_projectsDir);
        }

        Loc.Init(_root);
        ConfigurePanel();
        ApplyKitLook(UiSettingsStore.Current);
        BuildFooter();
        ApplyHmiTheme(_themeId);

        // Окно не должно вылезать за рабочий стол: на 1366×768 или при
        // масштабе 125% стартовые 1500×950 оказывались шире/выше экрана.
        FitLaunchToWorkArea();

        // Стартовые размер и положение — их и возвращает кнопка «на весь экран».
        // Запоминаем сразу, до открытия окна: после разворота этих значений уже нет.
        _launchSize = new Size(Width, Height);
        _launchPosition = Position;
        Opened += (_, _) =>
        {
            var handle = TryGetPlatformHandle()?.Handle ?? IntPtr.Zero;
            if (handle != IntPtr.Zero)
            {
                _launchOuter = WindowPlacement.Outer(handle);
            }
        };

        _panelApi = new PanelEditorApi(_root, _projectsDir, () => _case, Log);
        StartServer();
        LoadProjects();

        WebHost.Ready += (_, _) =>
        {
            FooterStatus.Text = "страница редактора готова";
            Log("страница редактора готова: " + _case);
        };
        WebHost.Failed += (_, message) =>
        {
            FooterStatus.Text = "страница не открылась";
            Log("страница не открылась: " + message);
        };
        WebHost.Source = EditorUrl(_case);

        Log("старт: порт " + _port + ", проекты " + _projectsDir + ", кейс " + (_case.Length == 0 ? "—" : _case));
    }

    /// <summary>
    /// Подогнать стартовое окно под рабочую область монитора с запасом на рамку.
    /// Размеры считаем в DIP (Avalonia), рабочий стол Windows возвращает пиксели.
    /// </summary>
    private void FitLaunchToWorkArea()
    {
        try
        {
            var screen = Screens.Primary ?? Screens.All.FirstOrDefault();
            if (screen is null)
            {
                return;
            }

            var scale = screen.Scaling > 0 ? screen.Scaling : RenderScaling;
            if (!(scale > 0))
            {
                scale = 1;
            }

            var area = screen.WorkingArea;
            var maxWidth = Math.Max(720, area.Width / scale - 32);
            var maxHeight = Math.Max(500, area.Height / scale - 40);
            MinWidth = Math.Min(MinWidth, maxWidth);
            MinHeight = Math.Min(MinHeight, maxHeight);
            Width = Math.Min(Width, maxWidth);
            Height = Math.Min(Height, maxHeight);

            WindowStartupLocation = WindowStartupLocation.Manual;
            var outerWidth = (int)Math.Ceiling(Width * scale);
            var outerHeight = (int)Math.Ceiling(Height * scale);
            Position = new PixelPoint(
                area.X + Math.Max(0, (area.Width - outerWidth) / 2),
                area.Y + Math.Max(0, (area.Height - outerHeight) / 2));
        }
        catch (Exception ex)
        {
            Log("окно: подгонка под экран не удалась — " + ex.Message);
        }
    }

    // ── панель окна ────────────────────────────────────────────────────────
    private void ConfigurePanel()
    {
        ChromeOptions.Title = "SiaPLC-HMI-Mini";
        ChromeOptions.Subtitle = "редактор панели оператора";
        ChromeOptions.PanelHeight = 46;
        ChromeOptions.SetButtons();

        UiSettingsStore.Load(_root);
        var kit = UiSettingsStore.Current;
        UiSettingsStore.ApplyToWindow(this, kit);
        ApplyKitLook(kit);
        UiSettingsStore.Changed += () => Dispatcher.UIThread.Post(() =>
        {
            try
            {
                UiSettingsStore.ApplyToWindow(this);
                ApplyKitLook(UiSettingsStore.Current);
            }
            catch (Exception ex)
            {
                Log("кит настроек: " + ex.Message);
            }
        });
        SettingsUpdated += () => Dispatcher.UIThread.Post(() => ApplyKitLook(UiSettingsStore.Current));

        // Слева: значок «S», имя программы и роль. Текущий проект живёт в подвале,
        // в синей панели его название больше не дублируется.
        var leftBar = new Grid
        {
            ColumnDefinitions = new ColumnDefinitions("Auto,Auto,Auto,*"),
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Stretch,
            Margin = new Thickness(6, 0, 0, 0)
        };

        var icon = new Border
        {
            Width = 24,
            Height = 24,
            CornerRadius = new CornerRadius(12),
            Background = ThemeManager.Br("ThAccentBrush"),
            VerticalAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, 8, 0),
            Child = new TextBlock
            {
                Text = "S",
                FontSize = 15,
                FontWeight = FontWeight.Black,
                Foreground = ThemeManager.Br("ThLogoFgBrush"),
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center
            }
        };
        leftBar.Children.Add(icon);

        _brandText = new TextBlock
        {
            Text = "SiaPLC-HMI-Mini",
            FontSize = 15,
            FontWeight = FontWeight.Bold,
            Foreground = Brushes.White,
            VerticalAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, 10, 0)
        };
        Grid.SetColumn(_brandText, 1);
        leftBar.Children.Add(_brandText);

        // Роль программы в шапке: имя и назначение читаются одной строкой.
        _roleText = new TextBlock
        {
            Text = "· " + Loc.T("Редактор интерфейса HMI"),
            FontSize = 13,
            FontWeight = FontWeight.Medium,
            Foreground = Brushes.White,
            Opacity = 0.78,
            VerticalAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, 12, 0)
        };
        Grid.SetColumn(_roleText, 2);
        leftBar.Children.Add(_roleText);

        HeaderLeft = leftBar;

        // Справа: действия панели, языки и настройки. Кнопки окна рисует кит.
        var rightBar = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 6,
            VerticalAlignment = VerticalAlignment.Center
        };
        _saveButton = PanelButton(Loc.T("Сохранить"), Loc.T("Сохранить панель в проект (Ctrl+S)"), SavePanel, bold: true);
        rightBar.Children.Add(_saveButton);
        _reloadButton = PanelButton(Loc.T("Обновить"), Loc.T("Перечитать панель из проекта"), ReloadEditor);
        rightBar.Children.Add(_reloadButton);
        // Развернуть окно до низа монитора (поверх панели задач) — та же кнопка и то же
        // поведение, что в FBD-Mini: стрелки стоят рядом с языками, перед настройками.
        _bottomButton = PanelButton("\uE740", "Развернуть на весь экран (поверх панели задач)",
            ToggleBottomEdge, icon: true);
        rightBar.Children.Add(_bottomButton);
        BuildLanguageSwitcher(rightBar);
        BuildThemePicker(rightBar);
        _moreSettingsButton = PanelButton(Loc.T("Доп. настройки"), Loc.T("Доп. настройки холста"), ToggleMoreSettings);
        rightBar.Children.Add(_moreSettingsButton);
        _helpButton = HelpButton(Loc.T("Открыть SiaPLC-Atlas в браузере — локальный адрес этой сети (F1)"), OpenAtlasInBrowser);
        rightBar.Children.Add(_helpButton);
        _updateButton = UpdateButton(Loc.T("Запустить SiaUpdater"), Loc.T("Обновление"), RunSiaUpdater);
        rightBar.Children.Add(_updateButton);
        _settingsButton = PanelButton("\uE713", Loc.T("Настройки"), ShowSettings, icon: true);
        rightBar.Children.Add(_settingsButton);
        HeaderRight = rightBar;

        BuildChrome();
        RefreshNativeLanguage();
        KeyDown += (_, e) =>
        {
            if (e.Key == Avalonia.Input.Key.F1)
            {
                e.Handled = true;
                OpenAtlasInBrowser();
            }
        };
    }

    // ── выбор темы в нативной шапке — сразу справа от флагов ──────────────
    private void BuildThemePicker(StackPanel host)
    {
        var names = ThemeManager.Themes.Select(t => t.DisplayName).ToList();
        _themeBox = new ComboBox
        {
            MinWidth = 116,
            MaxWidth = 136,
            Height = 30,
            FontSize = 12.5,
            Classes = { "tool" },
            ItemsSource = names,
            VerticalAlignment = Avalonia.Layout.VerticalAlignment.Center
        };
        _themeBox.SelectionChanged += (_, _) =>
        {
            if (_suppressThemeEvent || _themeBox is null) return;
            int index = _themeBox.SelectedIndex;
            if (index < 0 || index >= ThemeManager.Themes.Count) return;
            ApplyHmiTheme(ThemeManager.Themes[index].Id);
        };
        ToolTip.SetTip(_themeBox, "Тема оформления");
        Avalonia.Automation.AutomationProperties.SetAutomationId(_themeBox, "ThemePicker");
        Avalonia.Automation.AutomationProperties.SetName(_themeBox, "Тема");
        host.Children.Add(_themeBox);
        RefreshThemePicker();
    }

    private void RefreshThemePicker()
    {
        if (_themeBox is null) return;
        _suppressThemeEvent = true;
        try
        {
            var current = ThemeManager.Current;
            _themeBox.SelectedIndex = Math.Max(0, ThemeManager.Themes.ToList().FindIndex(t => t.Id == current.Id));
        }
        finally { _suppressThemeEvent = false; }
    }

    private async void ToggleMoreSettings()
    {
        try
        {
            if (WebHost is not null && WebHost.IsReady)
                await WebHost.ExecuteScriptAsync("window.__hmiToggleMoreSettings&&window.__hmiToggleMoreSettings()");
        }
        catch (Exception ex) { Log("доп. настройки: " + ex.Message); }
    }

    // ── разворот окна до низа монитора ─────────────────────────────────────
    /// <summary>
    /// Развернуть окно на весь монитор, перекрыв панель задач, и вернуть стартовый размер.
    /// Поведение то же, что в SiaPLC-FBD-Mini: панель задач всегда поверх обычных окон,
    /// поэтому в этом режиме окно становится Topmost, а кнопка стрелок возвращает
    /// размер и положение, с которыми программа запускалась.
    /// </summary>
    private void ToggleBottomEdge()
    {
        if (_bottomButton is null)
        {
            return;
        }

        try
        {
            if (!_toBottom)
            {
                var screen = Screens.ScreenFromWindow(this) ?? Screens.Primary ?? Screens.All.FirstOrDefault();
                if (screen is null)
                {
                    FooterStatus.Text = "не вижу монитор — не могу развернуть окно";
                    return;
                }

                var handle = TryGetPlatformHandle()?.Handle ?? IntPtr.Zero;
                var scale = RenderScaling > 0 ? RenderScaling : 1;
                var area = screen.Bounds;

                if (WindowState != WindowState.Normal)
                {
                    WindowState = WindowState.Normal;
                }

                Width = Math.Max(MinWidth, area.Width / scale);
                Height = Math.Max(MinHeight, area.Height / scale);
                Position = new PixelPoint(area.X, area.Y);
                Topmost = true;

                if (handle != IntPtr.Zero)
                {
                    WindowPlacement.CoverClient(handle,
                        new WindowPlacement.Bounds(area.X, area.Y, area.Width, area.Height));
                }

                _toBottom = true;
                _bottomButton.Content = "\uE73F";
                ToolTip.SetTip(_bottomButton, Loc.T("Вернуть стартовый размер окна"));
                Log("окно: развёрнуто на весь экран " + area.Width + "x" + area.Height + " px");
            }
            else
            {
                RestoreLaunchGeometry();
                Log("окно: вернулось к стартовому размеру");
            }
        }
        catch (Exception ex)
        {
            Log("окно: не удалось изменить размер — " + ex.Message);
        }
    }

    /// <summary>Вернуть окно к стартовым размеру и положению и снять Topmost.</summary>
    private void RestoreLaunchGeometry()
    {
        Topmost = false;
        if (WindowState != WindowState.Normal)
        {
            WindowState = WindowState.Normal;
        }

        if (_launchSize.Width > 0 && _launchSize.Height > 0)
        {
            Width = _launchSize.Width;
            Height = _launchSize.Height;
            Position = _launchPosition;
        }

        var handle = TryGetPlatformHandle()?.Handle ?? IntPtr.Zero;
        if (handle != IntPtr.Zero && _launchOuter is { } launch)
        {
            WindowPlacement.RestoreOuter(handle, launch);
        }

        _toBottom = false;
        if (_bottomButton is not null)
        {
            _bottomButton.Content = "\uE740";
            ToolTip.SetTip(_bottomButton, Loc.T("Развернуть на весь экран (поверх панели задач)"));
        }
    }

    /// <summary>
    /// Кнопка разворота кита меняет состояние окна. Наш режим от этого не ломается:
    /// Topmost снимаем (развёрнутое окно живёт обычной жизнью), а стрелки остаются
    /// в состоянии «вернуть стартовый размер».
    /// </summary>
    protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
    {
        base.OnPropertyChanged(change);

        if (change.Property == WindowStateProperty && _toBottom && WindowState != WindowState.Normal)
        {
            Topmost = false;
        }
    }

    private void ApplyKitLook(UiSettings ui)
    {
        var font = ui.FontSize > 4 ? ui.FontSize : 14;
        FontSize = font;
        var zoom = ui.Zoom > 0 ? ui.Zoom : 1.0;
        if (WebHost is not null)
        {
            WebHost.ZoomFactor = zoom;
        }

        // Шапка HMI теперь живёт на тех же ресурсах, что шапка FBD-Mini:
        // цвет текста и кнопок берём из активной ThemeManager, а не из старого кита.
        var panelText = ThemeManager.Br("ThHeaderTextBrush");
        Resources["KitPanelText"] = panelText;
        Resources["PanelButtonText"] = panelText;
        Resources["KitButtonText"] = ThemeManager.Br("ThPrimaryFgBrush");
        if (_brandText is not null)
        {
            _brandText.Foreground = panelText;
        }

        if (_roleText is not null)
        {
            _roleText.Foreground = panelText;
        }
    }

    /// <summary>
    /// Тема HMI — одна палитра на всё: шапка и подвал окна, холст, палитра
    /// виджетов, инспектор, поля, журналы и диалоги. Нативная шапка, рамка и
    /// подвал перекрашиваются общим FBD ThemeManager; выбранный id храним в
    /// config.json и отдаём web-части через /api/theme.
    /// </summary>
    private void ApplyHmiTheme(string id)
    {
        var theme = HmiThemeCatalog.Find(id);
        _themeId = theme.Id;
        RefreshThemePicker();
        if (ThemeManager.Has(theme.Id))
        {
            // Один источник палитры — web/themes/*.json из FBD-Mini.
            ThemeManager.Apply(theme.Id, persist: false);
        }
        SaveThemeToConfig(theme.Id);
        if (WebHost is not null && WebHost.IsReady)
        {
            try
            {
                var idJson = JsonSerializer.Serialize(theme.Id);
                _ = WebHost.ExecuteScriptAsync(
                    "(function(){document.documentElement.dataset.hmiTheme=" + idJson +
                    ";var s=document.getElementById('theme-select');if(s)s.value=" + idJson +
                    ";document.dispatchEvent(new CustomEvent('hmi-theme-changed'));})()");
            }
            catch (Exception ex)
            {
                Log("тема: web-часть не обновлена — " + ex.Message);
            }
        }
        FooterStatus.Text = "тема оформления: " + theme.Title;
        Log("тема: " + theme.Id);
    }

    private void SaveThemeToConfig(string id)
    {
        try
        {
            var path = Path.Combine(_root, "config.json");
            var json = File.Exists(path)
                ? JsonNode.Parse(File.ReadAllText(path)) as JsonObject ?? new JsonObject()
                : new JsonObject();
            json["theme"] = id;
            File.WriteAllText(path, json.ToJsonString(new JsonSerializerOptions { WriteIndented = true }),
                new UTF8Encoding(false));
        }
        catch (Exception ex)
        {
            Log("config темы: " + ex.Message);
        }
    }

    /// <summary>Запомнить фактическую папку проектов, полученную от FBD: при следующем
    /// самостоятельном запуске HMI откроет проекты из того же места.</summary>
    private void SaveProjectsDirToConfig(string dir)
    {
        try
        {
            var path = Path.Combine(_root, "config.json");
            var json = File.Exists(path)
                ? JsonNode.Parse(File.ReadAllText(path)) as JsonObject ?? new JsonObject()
                : new JsonObject();
            json["projectsDir"] = dir;
            File.WriteAllText(path, json.ToJsonString(new JsonSerializerOptions { WriteIndented = true }),
                new UTF8Encoding(false));
        }
        catch (Exception ex)
        {
            Log("config папки проектов: " + ex.Message);
        }
    }

    private MenuFlyout BuildProjectMenu()
    {
        var flyout = new MenuFlyout();
        flyout.Opening += (_, _) => FillProjectMenu(flyout);
        FillProjectMenu(flyout);
        return flyout;
    }

    private void FillProjectMenu(MenuFlyout flyout)
    {
        flyout.Items.Clear();
        var projects = ProjectCatalog.List(_projectsDir);
        foreach (var project in projects)
        {
            var item = new MenuItem { Header = project.Title };
            item.Click += (_, _) => SwitchCase(project.Case);
            flyout.Items.Add(item);
        }

        if (projects.Count == 0)
        {
            flyout.Items.Add(new MenuItem { Header = "Проектов нет", IsEnabled = false });
        }

        flyout.Items.Add(new Separator());
        var folder = new MenuItem { Header = "Папка проектов" };
        folder.Click += (_, _) => OpenFolder();
        flyout.Items.Add(folder);
        var refresh = new MenuItem { Header = "Обновить список" };
        refresh.Click += (_, _) => LoadProjects();
        flyout.Items.Add(refresh);
    }

    // ── язык интерфейса ────────────────────────────────────────────────────
    private void BuildLanguageSwitcher(StackPanel host)
    {
        foreach (var code in Loc.Codes)
        {
            var flag = LoadFlag(code);
            var content = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                Spacing = 6,
                VerticalAlignment = VerticalAlignment.Center
            };
            if (flag is not null)
            {
                content.Children.Add(new Image
                {
                    Source = flag,
                    Width = 22,
                    Height = 15,
                    VerticalAlignment = VerticalAlignment.Center
                });
            }
            else
            {
                content.Children.Add(new TextBlock
                {
                    Text = ShortLanguage(code),
                    FontWeight = FontWeight.Bold,
                    VerticalAlignment = VerticalAlignment.Center
                });
            }

            var button = new Button
            {
                Content = content,
                MinWidth = 34,
                Height = 28,
                Padding = new Thickness(5, 0),
                VerticalAlignment = VerticalAlignment.Center,
                Classes = { "panelbar" }
            };
            Avalonia.Automation.AutomationProperties.SetName(button, NativeLanguage(code));
            ToolTip.SetTip(button, NativeLanguage(code));
            button.Click += (_, _) => ChangeLanguage(code);
            host.Children.Add(button);
            _langButtons[code] = button;
        }

        RefreshLanguageButtons();
    }

    private void RefreshLanguageButtons()
    {
        foreach (var pair in _langButtons)
        {
            var active = pair.Key == Loc.Language;
            pair.Value.Background = active
                ? new SolidColorBrush(Color.Parse("#1E3A8A"))
                : Brushes.Transparent;
            pair.Value.BorderBrush = active
                ? new SolidColorBrush(Color.Parse("#60A5FA"))
                : Brushes.Transparent;
            pair.Value.BorderThickness = active ? new Thickness(1.5) : new Thickness(0);
        }
    }

    private void ChangeLanguage(string code)
    {
        if (string.IsNullOrWhiteSpace(code) || code == Loc.Language)
        {
            return;
        }

        Loc.SetLanguage(_root, code);
        RefreshLanguageButtons();
        RefreshNativeLanguage();
        ReloadEditor();
        FooterStatus.Text = "язык интерфейса: " + NativeLanguage(code);
        Log("язык: " + code);
    }

    private void RefreshNativeLanguage()
    {
        if (_roleText is not null) _roleText.Text = "· " + Loc.T("Редактор интерфейса HMI");
        if (_saveButton is not null) { _saveButton.Content = Loc.T("Сохранить"); ToolTip.SetTip(_saveButton, Loc.T("Сохранить панель в проект (Ctrl+S)")); }
        if (_reloadButton is not null) { _reloadButton.Content = Loc.T("Обновить"); ToolTip.SetTip(_reloadButton, Loc.T("Перечитать панель из проекта")); }
        if (_moreSettingsButton is not null) { _moreSettingsButton.Content = Loc.T("Доп. настройки"); ToolTip.SetTip(_moreSettingsButton, Loc.T("Доп. настройки холста")); }
        if (_helpButton is not null) ToolTip.SetTip(_helpButton, Loc.T("Открыть SiaPLC-Atlas в браузере — локальный адрес этой сети (F1)"));
        if (_updateButton is not null)
        {
            ToolTip.SetTip(_updateButton, Loc.T("Запустить SiaUpdater"));
            Avalonia.Automation.AutomationProperties.SetName(_updateButton, Loc.T("Обновление"));
        }
        if (_settingsButton is not null) ToolTip.SetTip(_settingsButton, Loc.T("Настройки"));
        if (_themeBox is not null) ToolTip.SetTip(_themeBox, Loc.T("Тема оформления"));
        if (_bottomButton is not null) ToolTip.SetTip(_bottomButton, Loc.T(_toBottom ? "Вернуть стартовый размер окна" : "Развернуть на весь экран (поверх панели задач)"));
    }

    private static string NativeLanguage(string code) => code switch
    {
        "en" => "English",
        "zh" => "中文",
        _ => "Русский"
    };

    private static string ShortLanguage(string code) => code switch
    {
        "en" => "EN",
        "zh" => "中文",
        _ => "RU"
    };

    private static Bitmap? LoadFlag(string code)
    {
        if (FlagCache.TryGetValue(code, out var cached))
        {
            return cached;
        }

        Bitmap? bitmap = null;
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "web", "flags", code + ".png");
            if (File.Exists(path))
            {
                bitmap = new Bitmap(path);
            }
        }
        catch
        {
            // без картинки останется код языка
        }

        FlagCache[code] = bitmap;
        return bitmap;
    }

    /// <summary>Кнопка панели кита: светлый текст, мягкая подложка при наведении.</summary>
    private static Button PanelButton(string caption, string tip, Action click, bool bold = false, bool icon = false)
    {
        var button = new Button
        {
            Content = caption,
            MinHeight = 32,
            Padding = new Thickness(12, 0),
            VerticalAlignment = VerticalAlignment.Center,
            FontWeight = bold ? FontWeight.Bold : FontWeight.SemiBold,
            Classes = { "panelbar" }
        };

        if (icon)
        {
            button.FontFamily = new FontFamily("Segoe Fluent Icons, Segoe MDL2 Assets, Segoe UI Symbol");
            button.FontSize = 17;
            button.Padding = new Thickness(0);
            button.MinWidth = 34;
        }

        ToolTip.SetTip(button, tip);
        Avalonia.Automation.AutomationProperties.SetName(button, icon ? tip : caption);
        button.Click += (_, _) => click();
        return button;
    }

    /// <summary>
    /// Кнопка справки: крупный знак «?» без круга — в одном масштабе со значком настроек.
    /// Круг вокруг знака убран: на тёмной панели он читался как отдельная иконка и мельчил символ.
    /// </summary>
    private static Button HelpButton(string tip, Action click)
    {
        var button = new Button
        {
            Content = new TextBlock
            {
                Text = "?",
                FontSize = 18,
                FontWeight = FontWeight.Bold,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center
            },
            MinWidth = 34,
            MinHeight = 32,
            Padding = new Thickness(0),
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalContentAlignment = HorizontalAlignment.Center,
            VerticalContentAlignment = VerticalAlignment.Center,
            Classes = { "panelbar" }
        };
        ToolTip.SetTip(button, tip);
        Avalonia.Automation.AutomationProperties.SetName(button, "Справка");
        button.Click += (_, _) => click();
        return button;
    }

    /// <summary>
    /// Иконка обновления по Стандарту №1 (круг со стрелкой, viewBox 24×24,
    /// штрих 1.75, круглые концы). Нажатие только запускает SiaUpdater рядом
    /// с программой: что делать с обновлением, решает человек.
    /// </summary>
    private const string UpdateIconPath = "M21 12a9 9 0 1 1-2.64-6.36L21 8 M21 3v5h-5";

    private static Button UpdateButton(string tip, string name, Action click)
    {
        var glyph = new Avalonia.Controls.Shapes.Path
        {
            Data = Avalonia.Media.Geometry.Parse(UpdateIconPath),
            Width = 18,
            Height = 18,
            Stretch = Avalonia.Media.Stretch.Uniform,
            StrokeThickness = 1.75,
            StrokeLineCap = Avalonia.Media.PenLineCap.Round,
            StrokeJoin = Avalonia.Media.PenLineJoin.Round,
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center
        };
        var button = new Button
        {
            Content = glyph,
            MinWidth = 34,
            MinHeight = 32,
            Padding = new Thickness(0),
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalContentAlignment = HorizontalAlignment.Center,
            VerticalContentAlignment = VerticalAlignment.Center,
            Classes = { "panelbar" }
        };
        glyph.Bind(Avalonia.Controls.Shapes.Shape.StrokeProperty,
            button.GetObservable(Avalonia.Controls.Primitives.TemplatedControl.ForegroundProperty));
        ToolTip.SetTip(button, tip);
        Avalonia.Automation.AutomationProperties.SetAutomationId(button, "Update");
        Avalonia.Automation.AutomationProperties.SetName(button, name);
        button.Click += (_, _) => click();
        return button;
    }

    /// <summary>Ручной запуск SiaUpdater без аргументов: он сам найдёт программу в своей папке.</summary>
    private void RunSiaUpdater()
    {
        string exe = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "SiaUpdater.exe"));
        if (!File.Exists(exe))
        {
            Log("SiaUpdater: ручной запуск не выполнен — рядом с программой нет SiaUpdater.exe");
            FooterStatus.Text = "Рядом с программой нет SiaUpdater.exe — обновление недоступно";
            return;
        }

        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = exe,
                WorkingDirectory = AppContext.BaseDirectory,
                UseShellExecute = true
            });
            Log("SiaUpdater: ручной запуск по кнопке «Обновление» — " + exe);
            FooterStatus.Text = "SiaUpdater запущен";
        }
        catch (Exception ex)
        {
            Log("SiaUpdater: ручной запуск не удался — " + ex.GetType().Name + ": " + ex.Message);
            FooterStatus.Text = "Не удалось запустить SiaUpdater";
        }
    }

    // ── подвал окна ────────────────────────────────────────────────────────
    private void BuildFooter()
    {
        FooterCenter.Children.Clear();

        // Переключатель проекта живёт в подвале: в синей панели название не дублируется.
        FooterProject.Content = "Проект: —";
        FooterProject.Flyout = BuildProjectMenu();
        ToolTip.SetTip(FooterProject, "Проекты: выбрать, открыть папку");

        void Text(string value, bool bold = false) => FooterCenter.Children.Add(new TextBlock
        {
            Text = value,
            FontSize = 12,
            FontWeight = bold ? FontWeight.Bold : FontWeight.Normal,
            Foreground = ThemeManager.Br("ThTextBrush"),
            VerticalAlignment = VerticalAlignment.Center
        });

        void Link(string caption, string url)
        {
            var link = new Button
            {
                Content = caption,
                FontSize = 12,
                Padding = new Thickness(0),
                Background = Brushes.Transparent,
                BorderThickness = new Thickness(0),
                Foreground = ThemeManager.Br("ThAccentBrush"),
                Cursor = new Avalonia.Input.Cursor(Avalonia.Input.StandardCursorType.Hand),
                VerticalAlignment = VerticalAlignment.Center
            };
            ToolTip.SetTip(link, "Открыть в браузере: " + url);
            link.Click += (_, _) =>
            {
                try
                {
                    Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
                }
                catch (Exception ex)
                {
                    Log("ссылка " + url + ": " + ex.Message);
                }
            };
            FooterCenter.Children.Add(link);
        }

        // Центр подвала — сведения о лицензии и авторе, стоят ровно по центру окна.
        Text("SiaGlobe © 2026", bold: true);
        Link("Сайт: " + AppConfig.SiteUrl, AppConfig.SiteUrl);
        Text("Разработчик: Elena Me");
        Link(AppConfig.AuthorUrl, AppConfig.AuthorUrl);
        Text("Лицензия: MIT");

        BuildStampText.Text = AppConfig.Version + "+" + CurrentBuildMode + " · " + DateTime.Now.ToString("HH:mm");
    }

    // ── проект и страница ──────────────────────────────────────────────────
    private void LoadProjects()
    {
        var projects = ProjectCatalog.List(_projectsDir);
        var selected = projects.FirstOrDefault(item => item.Case.Equals(_case, StringComparison.OrdinalIgnoreCase));
        if (selected is null && projects.Count > 0)
        {
            selected = projects[0];
            _case = selected.Case;
            WebHost.Source = EditorUrl(_case);
        }

        FooterProject.Content = selected is null ? "Проект: —" : "Проект: " + selected.Title;
        ToolTip.SetTip(FooterProject, selected is null
            ? _projectsDir
            : selected.Path + Environment.NewLine + _projectsDir);
        Log("проектов в папке: " + projects.Count);
    }

    /// <summary>Переключить проект в уже открытом окне (выбор в панели или просьба из FBD).</summary>
    private void SwitchCase(string caseId, bool forceReload = false)
    {
        _case = caseId;
        var project = ProjectCatalog.List(_projectsDir)
            .FirstOrDefault(item => item.Case.Equals(caseId, StringComparison.OrdinalIgnoreCase));
        FooterProject.Content = "Проект: " + (project?.Title ?? caseId);
        ToolTip.SetTip(FooterProject,
            (project?.Path ?? Path.Combine(_projectsDir, caseId)) + Environment.NewLine + _projectsDir);
        WebHost.Source = EditorUrl(_case, forceReload ? DateTime.Now.Ticks : 0);
        FooterStatus.Text = "проект открыт";
        Log("проект выбран: " + caseId);
    }

    /// <summary>
    /// Запрос из FBD «Панель HMI» или от второй копии: переключить проект и
    /// обязательно показать это окно человеку поверх остальных приложений.
    /// Раньше здесь менялась только страница, а окно оставалось под FBD —
    /// казалось, что кнопка зависла.
    /// </summary>
    private void ShowCaseFromRequest(string caseId, string projectsDir = "")
    {
        var rootChanged = false;
        // FBD передаёт свою фактическую папку проектов: программы могут стоять в
        // разных местах, а в config.json HMI мог остаться старый корень. Меняем
        // корень на лету (и запоминаем), иначе --case ищется не в той папке.
        if (!string.IsNullOrWhiteSpace(projectsDir))
        {
            try
            {
                var full = Path.GetFullPath(projectsDir.Trim());
                if (Directory.Exists(full))
                {
                    if (!string.Equals(_projectsDir, full, StringComparison.OrdinalIgnoreCase))
                    {
                        _projectsDir = full;
                        rootChanged = true;
                        _panelApi = new PanelEditorApi(_root, _projectsDir, () => _case, Log);
                        SaveProjectsDirToConfig(_projectsDir);
                        Log("папка проектов из FBD: " + _projectsDir);
                        LoadProjects();
                    }
                }
                else
                {
                    Log("папка проектов из FBD не найдена: " + full);
                }
            }
            catch (Exception ex)
            {
                Log("папка проектов из FBD: " + ex.Message);
            }
        }

        if (!string.IsNullOrWhiteSpace(caseId))
        {
            SwitchCase(caseId, rootChanged);
        }
        else
        {
            LoadProjects();
            WebHost.Source = EditorUrl(_case, rootChanged ? DateTime.Now.Ticks : 0);
        }
        try
        {
            if (!IsVisible)
            {
                Show();
            }

            if (WindowState == WindowState.Minimized)
            {
                WindowState = WindowState.Normal;
            }

            // Обычное окно кратко поднимаем верхним слоем: это надёжно выводит
            // его на экран, даже если Windows не отдаёт foreground фоновому
            // процессу. Режим «поверх панели задач» (_toBottom) не трогаем.
            if (!_toBottom)
            {
                Topmost = true;
                Topmost = false;
            }

            Activate();
            var handle = TryGetPlatformHandle()?.Handle ?? IntPtr.Zero;
            var foreground = WindowPlacement.BringToForeground(handle);
            if (!foreground)
            {
                Activate();
            }

            Log("окно: показано на переднем плане по запросу — " + caseId
                + (foreground ? " (foreground ok)" : " (Activate fallback)"));
        }
        catch (Exception ex)
        {
            Log("окно: не удалось показать по запросу — " + ex.Message);
        }
    }

    private string EditorUrl(string caseId, long reloadToken = 0)
    {
        var url = "http://127.0.0.1:" + _port + "/panel-editor/panel-editor.html";
        var query = new List<string>();
        if (caseId.Length > 0)
        {
            query.Add("case=" + Uri.EscapeDataString(caseId));
        }
        if (reloadToken != 0) query.Add("v=" + reloadToken);
        int noticeSeconds = Math.Clamp(UiSettingsStore.Current.NoticeSeconds,
            UiSettings.NoticeSecondsMin, UiSettings.NoticeSecondsMax);
        query.Add("notice=" + noticeSeconds);
        return url + "?" + string.Join("&", query);
    }

    private void ReloadEditor()
    {
        WebHost.Source = EditorUrl(_case, DateTime.Now.Ticks);
        FooterStatus.Text = "страница перезагружена";
    }

    /// <summary>Кнопка панели окна: сохранить панель той же кнопкой страницы (Ctrl+S).</summary>
    private async void SavePanel()
    {
        try
        {
            var result = await WebHost.ExecuteScriptAsync(
                "(function(){var b=document.getElementById('btn-save');if(b){b.click();return 'ok';}return 'нет';})()");
            FooterStatus.Text = result is not null && result.Contains("ok")
                ? "панель: сохранение запрошено"
                : "панель: страница ещё не готова";
            Log("сохранение панели: " + result);
        }
        catch (Exception ex)
        {
            FooterStatus.Text = "панель: сохранить не удалось";
            Log("сохранение панели: " + ex.Message);
        }
    }

    private void ShowSettings()
    {
        try
        {
            var context = new SettingsContext
            {
                ProgramId = AppConfig.ProgramId,
                ProgramName = AppConfig.ProgramName,
                Version = AppConfig.Version,
                Mode = CurrentBuildMode,
                ProgramDir = AppContext.BaseDirectory
            };
            context.GeneralRows.Add(("Режим сборки", CurrentBuildMode));
            context.GeneralRows.Add(("Тема", ThemeManager.Current.DisplayName));
            context.GeneralRows.Add(("Панель окна", "ChromeWindow FBD · 46 px"));
            SettingsWindow.ShowSettings(this, context);
        }
        catch (Exception ex)
        {
            Log("настройки: " + ex.Message);
        }
    }

    private static string CurrentBuildMode
    {
        get
        {
#if DEBUG
            return "debug";
#else
            return "release";
#endif
        }
    }

    /// <summary>Кнопка «?» и F1: открыть живой SiaPLC-Atlas в браузере по LAN-IP, как в FBD.</summary>
    private async void OpenAtlasInBrowser()
    {
        try
        {
            var url = await AtlasLink.ResolveAsync(_atlasPort);
            if (string.IsNullOrWhiteSpace(url))
            {
                FooterStatus.Text = "SiaPLC-Atlas не запущен — запустите локальный атлас";
                Log("атлас: не отвечает на 127.0.0.1:" + _atlasPort);
                return;
            }
            if (!AtlasLink.TryOpenInBrowser(url, out var error))
            {
                FooterStatus.Text = "Не удалось открыть браузер для SiaPLC-Atlas";
                Log("атлас: браузер не открылся — " + error);
                return;
            }
            FooterStatus.Text = "SiaPLC-Atlas открыт в браузере";
        }
        catch (Exception ex)
        {
            FooterStatus.Text = "Не удалось открыть SiaPLC-Atlas";
            Log("атлас: " + ex.Message);
        }
    }

    private void OpenFolder()
    {
        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = _projectsDir,
                UseShellExecute = true
            });
        }
        catch (Exception ex)
        {
            Log("папка проектов: " + ex.Message);
        }
    }

    // ── конфиг и сервер ────────────────────────────────────────────────────
    private JsonObject ReadConfig()
    {
        try
        {
            var path = Path.Combine(_root, "config.json");
            if (File.Exists(path)
                && JsonNode.Parse(File.ReadAllText(path)) is JsonObject json)
            {
                return json;
            }
        }
        catch (Exception ex)
        {
            Log("config: " + ex.Message);
        }

        return new JsonObject();
    }

    private string ResolveProjectsDir(string? configured)
    {
        var value = (configured ?? string.Empty).Trim();
        if (value.Length == 0)
        {
            value = Path.Combine("..", "..", "DEBUG_ZIP", "SiaPLC-FBD-Mini", "Projects");
        }

        var full = Path.GetFullPath(Path.Combine(_root, value));
        if (!Directory.Exists(full))
        {
            var fallback = Path.Combine(_root, "Projects");
            Directory.CreateDirectory(fallback);
            Log("папка проектов не найдена (" + full + "), беру " + fallback);
            return fallback;
        }

        return full;
    }

    private void StartServer()
    {
        _server = new MiniApi(_port, Handle);
        _server.Start();
    }

    private MiniResponse Handle(string method, string path, string query, string body)
    {
        if (path.Equals("/api/showcase-shot", StringComparison.OrdinalIgnoreCase))
        {
            return ShowcaseShot(query);
        }

        // Просьба от SiaPLC-FBD-Mini (или второй копии HMI): показать другой проект.
        // Окно одно — меняем проект в нём, а не открываем второе.
        if (path.StartsWith("/api/open-case", StringComparison.OrdinalIgnoreCase))
        {
            var caseId = RequestedCase(query, body);
            var projectsDir = RequestedProjectsDir(query, body);
            if (caseId.Length > 0 || projectsDir.Length > 0)
            {
                Avalonia.Threading.Dispatcher.UIThread.Post(() => ShowCaseFromRequest(caseId, projectsDir));
            }

            return MiniResponse.Json("{\"ok\":true}");
        }

        // Тема HMI: GET /api/theme — текущая и список; ?code=… — применить и запомнить.
        if (path.Equals("/api/theme", StringComparison.OrdinalIgnoreCase))
        {
            var requested = RequestedTheme(query, body);
            if (requested.Length > 0)
            {
                var known = HmiThemeCatalog.All.FirstOrDefault(theme =>
                    theme.Id.Equals(requested, StringComparison.OrdinalIgnoreCase));
                if (known is null)
                {
                    return MiniResponse.Json(400, JsonSerializer.Serialize(new
                    {
                        ok = false,
                        error = "неизвестная тема: " + requested
                    }));
                }

                if (!known.Id.Equals(_themeId, StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        Dispatcher.UIThread.InvokeAsync(() => ApplyHmiTheme(known.Id)).GetAwaiter().GetResult();
                    }
                    catch (Exception ex)
                    {
                        Log("тема: применить не удалось — " + ex.Message);
                        return MiniResponse.Json(500, JsonSerializer.Serialize(new
                        {
                            ok = false,
                            error = "не удалось применить тему"
                        }));
                    }
                }
            }

            return MiniResponse.Json(JsonSerializer.Serialize(new
            {
                ok = true,
                theme = _themeId,
                title = HmiThemeCatalog.Find(_themeId).Title,
                themes = HmiThemeCatalog.All.Select(theme => new { id = theme.Id, title = theme.Title })
            }));
        }

        // Живой предпросмотр в отдельном редакторе: платы нет, значит отдаём
        // демо-состояние с ПК по тому же контракту, что пульт и плата.
        if (path.StartsWith("/api/hmi/", StringComparison.OrdinalIgnoreCase))
        {
            return HmiDemo(path, query, body);
        }

        // bench_panel и mode_selector сами опрашивают /api/state (и /hmi/api/state);
        // в редакторе HMI это тот же живой демо-снимок, что и /api/hmi/state.
        if (path.Equals("/api/state", StringComparison.OrdinalIgnoreCase)
            || path.Equals("/hmi/api/state", StringComparison.OrdinalIgnoreCase))
        {
            var demoCase = RequestedCase(query, string.Empty);
            if (demoCase.Length == 0)
            {
                demoCase = _case;
            }
            return MiniResponse.Json(_hmiDemo.GetState(demoCase));
        }

        var answer = _panelApi?.Handle(method, path, query, body);
        if (answer is not null)
        {
            return answer;
        }

        answer = EditorStatic.TryServe(_root, method, path);
        if (answer is not null)
        {
            return answer;
        }

        // Редактору нужен минимум окружения: предпросмотр без платы и служебные заглушки.
        if (path.StartsWith("/hmi/api/state", StringComparison.OrdinalIgnoreCase))
        {
            return MiniResponse.Json("{\"ok\":true,\"sim\":false,\"temperature\":null,\"setpoint\":0,\"heater\":false,\"power\":0}");
        }
        if (path.StartsWith("/api/web/js-errors", StringComparison.OrdinalIgnoreCase))
        {
            if (!string.IsNullOrWhiteSpace(body))
            {
                Log("js: " + (body.Length > 600 ? body[..600] : body));
            }

            return MiniResponse.Json("{\"ok\":true}");
        }
        // Настройки оператора для предпросмотра: файл проекта, иначе пустой объект.
        if (path.StartsWith("/hmi/operator.json", StringComparison.OrdinalIgnoreCase))
        {
            try
            {
                var operatorFile = Path.Combine(_projectsDir, _case, "operator.json");
                if (File.Exists(operatorFile))
                {
                    return MiniResponse.File("application/json; charset=utf-8", File.ReadAllBytes(operatorFile));
                }
            }
            catch (Exception ex)
            {
                Log("operator.json: " + ex.Message);
            }

            return MiniResponse.Json("{}");
        }
        if (path.StartsWith("/api/external-json", StringComparison.OrdinalIgnoreCase))
        {
            return MiniResponse.Json("{\"ok\":true,\"available\":false,\"files\":[]}");
        }
        if (path.StartsWith("/api/board/", StringComparison.OrdinalIgnoreCase))
        {
            return MiniResponse.Json("{\"ok\":false,\"error\":\"плата не подключена к HMI-редактору\"}");
        }

        return MiniResponse.Json(404, "{\"ok\":false,\"error\":\"нет такого метода\"}");
    }

    private static string ShotArg(string query, string name)
    {
        foreach (var pair in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var at = pair.IndexOf('=');
            var key = at < 0 ? pair : pair[..at];
            if (!key.Equals(name, StringComparison.OrdinalIgnoreCase)) continue;
            return at < 0 ? "" : Uri.UnescapeDataString(pair[(at + 1)..].Replace('+', ' '));
        }
        return "";
    }

    /// <summary>
    /// GET|POST /api/showcase-shot?out=...png|webp&amp;format=png|webp&amp;theme=luma-1&amp;privacy=1
    /// Полный кадр HMI по DWM-контуру, только через встроенный Win32 PrintWindow. Privacy
    /// загружает редактор с ?privacy=1 и заменяет личный путь в статусной строке; после
    /// кадра тема и URL возвращаются. WebP кодируется самой программой (Skia).
    /// </summary>
    private MiniResponse ShowcaseShot(string query)
    {
        var output = ShotArg(query, "out");
        if (string.IsNullOrWhiteSpace(output))
            return MiniResponse.Json("{\"ok\":false,\"error\":\"не задан out\"}");
        output = Path.GetFullPath(output);
        var format = ShotArg(query, "format").TrimStart('.').ToLowerInvariant();
        if (format.Length == 0) format = Path.GetExtension(output).TrimStart('.').ToLowerInvariant();
        if (format is not ("png" or "webp"))
            return MiniResponse.Json("{\"ok\":false,\"error\":\"формат только png или webp\"}");
        var quality = int.TryParse(ShotArg(query, "quality"), out var q) ? Math.Clamp(q, 1, 100) : 100;
        var privacy = ShotArg(query, "privacy") != "0";
        var theme = ShotArg(query, "theme").Trim().ToLowerInvariant();
        var known = HmiThemeCatalog.All.FirstOrDefault(x => x.Id.Equals(theme, StringComparison.OrdinalIgnoreCase));
        var previous = _themeId;
        string? saved = null;
        string error = "";
        try
        {
            if (known is not null && !known.Id.Equals(previous, StringComparison.OrdinalIgnoreCase))
            {
                Dispatcher.UIThread.InvokeAsync(() => ApplyHmiTheme(known.Id)).GetAwaiter().GetResult();
                Thread.Sleep(500);
            }

            if (privacy)
            {
                Dispatcher.UIThread.InvokeAsync(() => WebHost.Source = EditorUrl(_case) + "&privacy=1").GetAwaiter().GetResult();
                Thread.Sleep(2800);
            }

            Directory.CreateDirectory(Path.GetDirectoryName(output) ?? ".");
            var hwnd = TryGetPlatformHandle()?.Handle ?? IntPtr.Zero;
            if (format == "png")
            {
                saved = Dispatcher.UIThread.InvokeAsync(() => WindowShot.Capture(hwnd, output)).GetAwaiter().GetResult();
            }
            else
            {
                var temp = Path.Combine(Path.GetTempPath(), "sia-hmi-showcase-" + Guid.NewGuid().ToString("N") + ".png");
                try
                {
                    var png = Dispatcher.UIThread.InvokeAsync(() => WindowShot.Capture(hwnd, temp)).GetAwaiter().GetResult();
                    if (png is not null)
                        saved = ShowcaseExport.TryWebp(png, output, quality, out error) ? output : null;
                    else error = "PrintWindow вернул пустой кадр";
                }
                finally { try { if (File.Exists(temp)) File.Delete(temp); } catch { } }
            }
            if (saved is null && error.Length == 0) error = "PrintWindow вернул пустой кадр";
        }
        catch (Exception ex) { error = ex.Message; }
        finally
        {
            try
            {
                if (privacy)
                    Dispatcher.UIThread.InvokeAsync(() => WebHost.Source = EditorUrl(_case, DateTime.Now.Ticks)).GetAwaiter().GetResult();
                if (known is not null && !known.Id.Equals(previous, StringComparison.OrdinalIgnoreCase))
                    Dispatcher.UIThread.InvokeAsync(() => ApplyHmiTheme(previous)).GetAwaiter().GetResult();
            }
            catch (Exception ex) { Log("showcase: восстановление вида — " + ex.Message); }
        }

        var size = saved is null ? (0, 0) : ShowcaseExport.RasterSize(saved);
        return MiniResponse.Json(JsonSerializer.Serialize(new
        {
            ok = saved is not null,
            path = saved ?? "",
            format,
            theme = _themeId,
            privacy,
            width = size.Item1,
            height = size.Item2,
            error
        }));
    }

    /// <summary>
    /// Демо-состояние для живого предпросмотра: платы нет, но виджеты панели
    /// показывают числа и статусы, а команды меняют state в памяти на каждый case.
    /// Контракт тот же, что у пульта и платы: GET /api/hmi/state, POST /api/hmi/command.
    /// </summary>
    private MiniResponse HmiDemo(string path, string query, string body)
    {
        var caseId = RequestedCase(query, string.Empty);
        if (caseId.Length == 0)
        {
            caseId = _case;
        }

        if (path.StartsWith("/api/hmi/command", StringComparison.OrdinalIgnoreCase))
        {
            var reply = _hmiDemo.Command(caseId, body);
            return MiniResponse.Json(reply.Status, reply.Json);
        }

        if (path.StartsWith("/api/hmi/simulation", StringComparison.OrdinalIgnoreCase))
        {
            return MiniResponse.Json(_hmiDemo.GetSimulation(caseId));
        }

        return MiniResponse.Json(_hmiDemo.GetState(caseId));
    }

    private static string RequestedCase(string query, string body)    {
        try
        {
            if (!string.IsNullOrWhiteSpace(body) && JsonNode.Parse(body) is JsonObject json)
            {
                var value = json["case"]?.GetValue<string>()?.Trim();
                if (!string.IsNullOrWhiteSpace(value))
                {
                    return value;
                }
            }
        }
        catch
        {
            // не json — пробуем строку запроса
        }

        try
        {
            foreach (var pair in (query ?? string.Empty).TrimStart('?')
                         .Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var index = pair.IndexOf('=');
                if (index <= 0 || !pair[..index].Equals("case", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var value = Uri.UnescapeDataString(pair[(index + 1)..]).Trim();
                if (value.Length > 0)
                {
                    return value;
                }
            }
        }
        catch
        {
            // битая строка запроса — без переключения
        }

        return string.Empty;
    }

    private static string RequestedProjectsDir(string query, string body)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(body) && JsonNode.Parse(body) is JsonObject json)
            {
                var value = json["projectsDir"]?.GetValue<string>()?.Trim()
                    ?? json["projects"]?.GetValue<string>()?.Trim();
                if (!string.IsNullOrWhiteSpace(value))
                {
                    return value;
                }
            }
        }
        catch
        {
            // не json — пробуем строку запроса
        }

        try
        {
            foreach (var pair in (query ?? string.Empty).TrimStart('?')
                         .Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var index = pair.IndexOf('=');
                if (index <= 0 || (!pair[..index].Equals("projectsDir", StringComparison.OrdinalIgnoreCase)
                    && !pair[..index].Equals("projects", StringComparison.OrdinalIgnoreCase)))
                {
                    continue;
                }

                var value = Uri.UnescapeDataString(pair[(index + 1)..]).Trim();
                if (value.Length > 0)
                {
                    return value;
                }
            }
        }
        catch
        {
            // битая строка запроса — без переключения корня
        }

        return string.Empty;
    }

    private static string RequestedTheme(string query, string body)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(body) && JsonNode.Parse(body) is JsonObject json)
            {
                var value = json["theme"]?.GetValue<string>()?.Trim()
                    ?? json["code"]?.GetValue<string>()?.Trim()
                    ?? json["id"]?.GetValue<string>()?.Trim();
                if (!string.IsNullOrWhiteSpace(value))
                {
                    return value;
                }
            }
        }
        catch
        {
            // не json — пробуем строку запроса
        }

        try
        {
            foreach (var pair in (query ?? string.Empty).TrimStart('?')
                         .Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var index = pair.IndexOf('=');
                if (index <= 0)
                {
                    continue;
                }

                var key = pair[..index];
                if (!key.Equals("theme", StringComparison.OrdinalIgnoreCase)
                    && !key.Equals("code", StringComparison.OrdinalIgnoreCase)
                    && !key.Equals("id", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var value = Uri.UnescapeDataString(pair[(index + 1)..]).Trim();
                if (value.Length > 0)
                {
                    return value;
                }
            }
        }
        catch
        {
            // битая строка запроса — оставляем текущую тему
        }

        return string.Empty;
    }

    private static void Log(string message)
    {
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "SiaPLC-HMI-Mini.log");
            File.AppendAllText(path, "[" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "] " + message + Environment.NewLine);
        }
        catch
        {
            // журнал — не повод падать
        }
    }

    /// <summary>Строка списка проектов: папка (case), заголовок и полный путь.</summary>
    public sealed record ProjectItem(string Case, string Title, string Path)
    {
        public override string ToString() => Title;
    }
}

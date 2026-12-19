/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using Avalonia;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using System.IO;
using SiaPLC.FbdMini.Services;

namespace SiaPLC.HmiMini;

public partial class App : Application
{
    public override void Initialize()
    {
        AvaloniaXamlLoader.Load(this);
    }

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            // Та же тема и та же шапка, что в SiaPLC-FBD-Mini: цвета — из общих
            // web/themes/*.json, панель окна — собственный ChromeWindow FBD.
            UiSettingsStore.Load(AppContext.BaseDirectory);
            ThemeManager.Initialize(Path.Combine(AppContext.BaseDirectory, "web", "themes"));
            ThemeManager.Apply(AppConfig.ReadTheme(AppContext.BaseDirectory));
            desktop.MainWindow = new MainWindow();
        }

        base.OnFrameworkInitializationCompleted();
    }
}

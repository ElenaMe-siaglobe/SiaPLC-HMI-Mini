/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
namespace SiaPLC.FbdMini.Services;

/// <summary>
/// Минимальные сервисы, которые ожидают связанные файлы редактора панели:
/// журнал и имена виртуальных хостов WebView2. Полный журнал ведёт MainWindow.
/// </summary>
public static class SessionLog
{
    public static void System(string message) => Console.WriteLine("[system] " + message);
}

public static class AppConfig
{
    public const string WebHostName = "hmi.local";
    public const string WidgetHostName = "hmiwidgets.local";
}

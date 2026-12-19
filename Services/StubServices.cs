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
    public const string ProgramId = "SiaPLC-HMI-Mini";
    public const string ProgramName = "SiaPLC-HMI-Mini";
    public const string WebHostName = "hmi.local";
    public const string WidgetHostName = "hmiwidgets.local";
    public const string SiteUrl = "https://siaplc.ru";
    public const string AuthorUrl = "https://vk.ru/siaplc";
    public static string Version => typeof(AppConfig).Assembly.GetName().Version?.ToString(3) ?? "0.0.0";

    /// <summary>Тема из config.json; без записи — QUBIT-11 (общий ThemeManager FBD).</summary>
    public static string ReadTheme(string baseDir)
    {
        try
        {
            var path = Path.Combine(baseDir, "config.json");
            if (File.Exists(path)
                && System.Text.Json.Nodes.JsonNode.Parse(File.ReadAllText(path)) is System.Text.Json.Nodes.JsonObject config
                && config["theme"] is System.Text.Json.Nodes.JsonValue value
                && value.TryGetValue<string>(out var theme)
                && !string.IsNullOrWhiteSpace(theme))
            {
                return theme.Trim();
            }
        }
        catch
        {
            // битый config — тема по умолчанию
        }
        return "qubit-11";
    }

    /// <summary>Запомнить выбранную тему в config.json рядом с exe, остальные ключи сохраняются.</summary>
    public static void SaveTheme(string id)
    {
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "config.json");
            var config = File.Exists(path)
                ? System.Text.Json.Nodes.JsonNode.Parse(File.ReadAllText(path)) as System.Text.Json.Nodes.JsonObject
                  ?? new System.Text.Json.Nodes.JsonObject()
                : new System.Text.Json.Nodes.JsonObject();
            config["theme"] = id;
            File.WriteAllText(path, config.ToJsonString(new System.Text.Json.JsonSerializerOptions { WriteIndented = true }),
                new System.Text.UTF8Encoding(false));
        }
        catch (Exception error)
        {
            Log.Write("тема не сохранена в config.json: " + error.Message);
        }
    }
}

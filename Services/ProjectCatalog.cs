/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using System.Text.Json.Nodes;

namespace SiaPLC.HmiMini;

/// <summary>
/// Список проектов общей папки: имя папки — case, заголовок — из panel.json/settings.json.
/// </summary>
public static class ProjectCatalog
{
    public static List<MainWindow.ProjectItem> List(string projectsDir)
    {
        var result = new List<MainWindow.ProjectItem>();
        if (!Directory.Exists(projectsDir))
        {
            return result;
        }

        var options = new EnumerationOptions
        {
            RecurseSubdirectories = true,
            IgnoreInaccessible = true,
            AttributesToSkip = FileAttributes.ReparsePoint,
        };
        foreach (var dir in Directory.EnumerateDirectories(projectsDir, "*", options))
        {
            if (!File.Exists(Path.Combine(dir, "panel.json")) &&
                !File.Exists(Path.Combine(dir, "scheme.json")))
            {
                continue;
            }

            var relative = Path.GetRelativePath(projectsDir, dir).Replace('\\', '/');
            if (string.IsNullOrWhiteSpace(relative))
            {
                continue;
            }

            var title = ReadTitle(dir) ?? Path.GetFileName(dir);
            result.Add(new MainWindow.ProjectItem(relative, title, dir));
        }

        result.Sort((a, b) => string.Compare(a.Title, b.Title, StringComparison.CurrentCultureIgnoreCase));
        return result;
    }

    private static string? ReadTitle(string dir)
    {
        try
        {
            var panel = Path.Combine(dir, "panel.json");
            if (File.Exists(panel)
                && JsonNode.Parse(File.ReadAllText(panel)) is JsonObject panelJson)
            {
                var name = panelJson["name"]?.GetValue<string>()?.Trim();
                if (!string.IsNullOrWhiteSpace(name))
                {
                    return name;
                }
            }

            var settings = Path.Combine(dir, "settings.json");
            if (File.Exists(settings)
                && JsonNode.Parse(File.ReadAllText(settings)) is JsonObject settingsJson)
            {
                var title = settingsJson["title"]?.GetValue<string>()?.Trim();
                if (!string.IsNullOrWhiteSpace(title))
                {
                    return title;
                }
            }
        }
        catch
        {
            // битый json — показываем имя папки
        }

        return null;
    }
}

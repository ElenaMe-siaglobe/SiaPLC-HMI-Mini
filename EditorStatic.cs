/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using System.Text.Json;
using SiaPLC.FbdMini;
using SiaPLC.FbdMini.Services;

namespace SiaPLC.HmiMini;

/// <summary>
/// Статика редактора панели: web\panel-editor\**, а widgets\* — из эталонного
/// Standards\widgets. Редактор схем больше не отдаёт эти файлы (это отдельная
/// программа), поэтому за страницу редактора отвечает сам SiaPLC-HMI-Mini.
/// </summary>
internal static class EditorStatic
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    private static MiniResponse Error(int status, string message) =>
        MiniResponse.Json(status, JsonSerializer.Serialize(new { ok = false, error = message }, JsonOptions));

    private static string ContentTypeFor(string file) => Path.GetExtension(file).ToLowerInvariant() switch
    {
        ".html" or ".htm" => "text/html; charset=utf-8",
        ".js" or ".mjs" => "text/javascript; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".json" => "application/json; charset=utf-8",
        ".svg" => "image/svg+xml",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".gif" => "image/gif",
        ".webp" => "image/webp",
        ".ico" => "image/x-icon",
        ".woff" => "font/woff",
        ".woff2" => "font/woff2",
        ".ttf" => "font/ttf",
        ".txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream"
    };

    /// <summary>GET|HEAD /panel-editor/... — страница редактора, её скрипты, стили и виджеты.</summary>
    public static MiniResponse? TryServe(string editorRoot, string method, string path)
    {
        var isEditor = path.Equals("/panel-editor", StringComparison.OrdinalIgnoreCase)
            || path.Equals("/panel-editor/", StringComparison.OrdinalIgnoreCase)
            || path.StartsWith("/panel-editor/", StringComparison.OrdinalIgnoreCase);
        if (!isEditor)
        {
            return null;
        }

        if (method is not ("GET" or "HEAD"))
        {
            return Error(405, "Нужен GET");
        }

        var relative = path.StartsWith("/panel-editor/", StringComparison.OrdinalIgnoreCase)
            ? path["/panel-editor/".Length..]
            : string.Empty;
        if (relative.Length == 0)
        {
            relative = "panel-editor.html";
        }

        relative = relative.Replace('\\', '/').TrimStart('/');
        if (relative.Contains(".."))
        {
            return Error(403, "путь вне редактора");
        }

        // Справочник экранов — общие данные, а не файл редактора: отдаём его
        // по адресу /panel-editor/screen-presets.json из Standards.
        if (relative.Equals("screen-presets.json", StringComparison.OrdinalIgnoreCase))
        {
            var presets = Path.Combine(editorRoot, "Standards", "screen_presets.json");
            if (!File.Exists(presets))
            {
                return Error(404, "нет справочника экранов: Standards\\screen_presets.json");
            }

            return MiniResponse.File(ContentTypeFor(presets), File.ReadAllBytes(presets));
        }

        // Эталон виджетов: по нему палитра ставит метку «Стандарт» на прошедших
        // приёмку. Файл общий для студии, поэтому отдаём его по адресу редактора.
        if (relative.Equals("widget-standard.json", StringComparison.OrdinalIgnoreCase))
        {
            var standard = Path.Combine(editorRoot, "Standards", "widgets", "STANDARD.json");
            if (!File.Exists(standard))
            {
                return Error(404, "нет эталона виджетов: Standards\\widgets\\STANDARD.json");
            }

            return MiniResponse.File(ContentTypeFor(standard), File.ReadAllBytes(standard));
        }

        // Редактор просит widgets\<id>\..., а мастер-каталог виджетов лежит отдельно.
        // Языки, флаги и общий i18n.js — из web\: страницы редактора и пульта
        // тоже должны видеть те же пакеты, что и основной редактор.
        string root;
        if (relative.StartsWith("widgets/", StringComparison.OrdinalIgnoreCase))
        {
            root = Path.Combine(editorRoot, "Standards", "widgets");
            relative = relative["widgets/".Length..];
        }
        else if (relative.Equals("i18n.js", StringComparison.OrdinalIgnoreCase)
            || relative.StartsWith("lang/", StringComparison.OrdinalIgnoreCase)
            || relative.StartsWith("flags/", StringComparison.OrdinalIgnoreCase))
        {
            root = Path.Combine(editorRoot, "web");
        }
        else
        {
            root = Path.Combine(editorRoot, "web", "panel-editor");
        }

        var rootFull = Path.GetFullPath(root);
        var full = Path.GetFullPath(Path.Combine(rootFull, relative.Replace('/', Path.DirectorySeparatorChar)));
        var guard = rootFull.EndsWith(Path.DirectorySeparatorChar)
            ? rootFull
            : rootFull + Path.DirectorySeparatorChar;
        if (!full.StartsWith(guard, StringComparison.OrdinalIgnoreCase))
        {
            return Error(403, "путь вне редактора");
        }

        if (!File.Exists(full))
        {
            return Error(404, "нет файла: " + relative);
        }

        return MiniResponse.File(ContentTypeFor(full), File.ReadAllBytes(full));
    }
}

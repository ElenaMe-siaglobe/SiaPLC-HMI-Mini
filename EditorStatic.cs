/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using System.Text.Json;
using System.Text.Json.Serialization;
using SiaPLC.FbdMini;
using SiaPLC.FbdMini.Services;

namespace SiaPLC.HmiMini;

/// <summary>
/// Статика редактора панели: web\panel-editor\**, а widgets\* — из эталонного
/// Standards\widgets. Редактор схем больше не отдаёт эти файлы (это отдельная
/// программа), поэтому за страницу редактора отвечает сам SiaPLC-HMI-Mini.
///
/// Каталог виджетов лежит деревом: Standards\widgets\&lt;раздел&gt;\&lt;подраздел&gt;\&lt;id&gt;\...
/// Фронтенд по-прежнему просит файлы по стабильному id:
/// /panel-editor/widgets/&lt;id&gt;/widget.html — здесь id находится в widget.json
/// любой глубины и запрос перенаправляется в фактическую папку. Прямые пути
/// /panel-editor/widgets/&lt;раздел&gt;/... тоже работают: сначала проверяется файл
/// по указанному пути, и только потом включается поиск по id.
/// /panel-editor/widgets-tree.json — дерево разделов/подразделов и счётчики,
/// построенное из фактических папок (левая палитра редактора строится из него).
/// </summary>
internal static class EditorStatic
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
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

        // Дерево каталога для левой палитры: строится из фактических папок
        // Standards\widgets (widget.json + необязательные _meta.json разделов).
        if (relative.Equals("widgets-tree.json", StringComparison.OrdinalIgnoreCase))
        {
            return WidgetTree(editorRoot);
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

        // Редактор просит widgets\<id>\..., а мастер-каталог виджетов лежит деревом.
        // Языки, флаги и общий i18n.js — из web\: страницы редактора и пульта
        // тоже должны видеть те же пакеты, что и основной редактор.
        string root;
        var widgetsRequest = false;
        if (relative.StartsWith("widgets/", StringComparison.OrdinalIgnoreCase))
        {
            root = Path.Combine(editorRoot, "Standards", "widgets");
            relative = relative["widgets/".Length..];
            widgetsRequest = true;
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
        var full = ResolveInside(rootFull, relative);
        if (full is null)
        {
            return Error(403, "путь вне редактора");
        }

        if (!File.Exists(full) && widgetsRequest)
        {
            // Стабильный id важнее папки: /widgets/<id>/<файл> ищется по индексу
            // widget.json → относительный путь (id остаётся прежним после переноса).
            var byId = ResolveWidgetById(rootFull, relative);
            if (byId is not null)
            {
                full = byId;
            }
        }

        // Живой предпросмотр использует тот же hmi-audience.css, что и пульт.
        // В опубликованной программе файл лежит рядом (Link в csproj); при
        // запуске из исходников берём общий файл FBD, чтобы не держать копию.
        if (!File.Exists(full) && relative.Equals("hmi-audience.css", StringComparison.OrdinalIgnoreCase))
        {
            var shared = Path.GetFullPath(Path.Combine(editorRoot, "..", "SiaPLC-FBD-Mini", "web", "hmi", "hmi-audience.css"));
            if (File.Exists(shared))
            {
                full = shared;
            }
        }

        if (!File.Exists(full))
        {
            return Error(404, "нет файла: " + relative);
        }

        // Тема редактора должна быть в HTML до первой отрисовки. Раньше здесь
        // был жёсткий qubit-11, а theme.js применял LUMA только после async /api/theme.
        if (relative.Equals("panel-editor.html", StringComparison.OrdinalIgnoreCase))
        {
            var html = File.ReadAllText(full, System.Text.Encoding.UTF8);
            var currentTheme = ThemeManager.Current.Id;
            html = html.Replace("{{HMI_THEME}}", System.Net.WebUtility.HtmlEncode(currentTheme));
            return MiniResponse.File(ContentTypeFor(full), System.Text.Encoding.UTF8.GetBytes(html));
        }
        return MiniResponse.File(ContentTypeFor(full), File.ReadAllBytes(full));
    }

    private static string? ResolveInside(string rootFull, string relative)
    {
        try
        {
            var full = Path.GetFullPath(Path.Combine(rootFull, relative.Replace('/', Path.DirectorySeparatorChar)));
            var guard = rootFull.EndsWith(Path.DirectorySeparatorChar)
                ? rootFull
                : rootFull + Path.DirectorySeparatorChar;
            return full.StartsWith(guard, StringComparison.OrdinalIgnoreCase) ? full : null;
        }
        catch (Exception)
        {
            return null;
        }
    }

    private static bool IsServicePath(string relativePath)
    {
        foreach (var part in relativePath.Split('/', StringSplitOptions.RemoveEmptyEntries))
        {
            if (part.StartsWith("_", StringComparison.Ordinal) || part.StartsWith(".", StringComparison.Ordinal))
            {
                return true;
            }
        }

        return false;
    }

    private static string ReadString(JsonElement obj, string name)
    {
        if (!obj.TryGetProperty(name, out var value) || value.ValueKind != JsonValueKind.String)
        {
            return string.Empty;
        }

        return (value.GetString() ?? string.Empty).Trim();
    }

    private static string ReadStringOr(JsonElement obj, string name, string fallback)
    {
        var value = ReadString(obj, name);
        return value.Length > 0 ? value : fallback;
    }

    /// <summary>Индекс widget.json (id → относительная папка) по фактическому дереву.</summary>
    private static Dictionary<string, string> WidgetIndex(string widgetsRoot)
    {
        var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        try
        {
            var options = new EnumerationOptions
            {
                RecurseSubdirectories = true,
                IgnoreInaccessible = true,
                MatchCasing = MatchCasing.CaseInsensitive
            };
            foreach (var manifest in Directory.EnumerateFiles(widgetsRoot, "widget.json", options))
            {
                var folder = Path.GetDirectoryName(manifest);
                if (folder is null)
                {
                    continue;
                }

                var relativeFolder = Path.GetRelativePath(widgetsRoot, folder).Replace('\\', '/');
                if (IsServicePath(relativeFolder))
                {
                    continue;
                }

                try
                {
                    using var doc = JsonDocument.Parse(File.ReadAllText(manifest));
                    if (doc.RootElement.ValueKind != JsonValueKind.Object)
                    {
                        continue;
                    }

                    var id = ReadString(doc.RootElement, "id");
                    if (id.Length == 0 || map.ContainsKey(id))
                    {
                        continue;
                    }

                    map[id] = relativeFolder;
                }
                catch (Exception)
                {
                    // битый widget.json не должен ронять весь каталог
                }
            }
        }
        catch (Exception)
        {
            // каталога нет или он недоступен — остаётся пустой индекс
        }

        return map;
    }

    private static string? ResolveWidgetById(string widgetsRoot, string relative)
    {
        var slash = relative.IndexOf('/');
        if (slash <= 0 || slash >= relative.Length - 1)
        {
            return null;
        }

        var id = relative[..slash];
        var rest = relative[(slash + 1)..];
        if (!WidgetIndex(widgetsRoot).TryGetValue(id, out var folder))
        {
            return null;
        }

        return ResolveInside(widgetsRoot, folder + "/" + rest);
    }

    private sealed class CatalogNode
    {
        public string Title { get; set; } = "";
        public string Path { get; set; } = "";
        public string Hint { get; set; } = "";
        [JsonIgnore] public int Order { get; set; } = 1000;
        public int Count { get; set; }
        public List<CatalogNode> Children { get; set; } = new();
        public List<WidgetLeaf> Widgets { get; set; } = new();
    }

    private sealed class WidgetLeaf
    {
        public string Id { get; set; } = "";
        public string Name { get; set; } = "";
        public string Dir { get; set; } = "";
        public string Path { get; set; } = "";
        public string Status { get; set; } = "";
        public JsonElement? Params { get; set; }
    }

    private static void LoadNodeMeta(string widgetsRoot, CatalogNode node)
    {
        var title = node.Path;
        var slash = title.LastIndexOf('/');
        if (slash >= 0)
        {
            title = title[(slash + 1)..];
        }

        node.Title = title;
        try
        {
            var meta = Path.Combine(widgetsRoot, node.Path.Replace('/', Path.DirectorySeparatorChar), "_meta.json");
            if (!File.Exists(meta))
            {
                return;
            }

            using var doc = JsonDocument.Parse(File.ReadAllText(meta));
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return;
            }

            // Имя раздела — всегда имя фактической папки. _meta.json хранит
            // только подсказку/порядок; после переименования папки в Проводнике
            // старый title не должен перекрывать новое имя.
            node.Hint = ReadString(root, "hint");
            if (root.TryGetProperty("order", out var order) && order.ValueKind == JsonValueKind.Number
                && order.TryGetInt32(out var number))
            {
                node.Order = number;
            }
        }
        catch (Exception)
        {
            // без _meta.json раздел называется именем папки
        }
    }

    private static int CompareNodes(CatalogNode a, CatalogNode b)
    {
        var byOrder = a.Order.CompareTo(b.Order);
        return byOrder != 0 ? byOrder : StringComparer.CurrentCultureIgnoreCase.Compare(a.Title, b.Title);
    }

    private static int CountAndSort(CatalogNode node)
    {
        node.Children.Sort(CompareNodes);
        node.Widgets.Sort((a, b) => StringComparer.CurrentCultureIgnoreCase.Compare(a.Name, b.Name));
        var count = node.Widgets.Count;
        foreach (var child in node.Children)
        {
            count += CountAndSort(child);
        }

        node.Count = count;
        return count;
    }

    /// <summary>GET /panel-editor/widgets-tree.json — дерево каталога из фактических папок.</summary>
    private static MiniResponse WidgetTree(string editorRoot)
    {
        try
        {
            var widgetsRoot = Path.GetFullPath(Path.Combine(editorRoot, "Standards", "widgets"));
            var root = new CatalogNode();
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var total = 0;
            if (Directory.Exists(widgetsRoot))
            {
                var options = new EnumerationOptions
                {
                    RecurseSubdirectories = true,
                    IgnoreInaccessible = true,
                    MatchCasing = MatchCasing.CaseInsensitive
                };
                foreach (var manifest in Directory.EnumerateFiles(widgetsRoot, "widget.json", options))
                {
                    var folder = Path.GetDirectoryName(manifest);
                    if (folder is null)
                    {
                        continue;
                    }

                    var relativeFolder = Path.GetRelativePath(widgetsRoot, folder).Replace('\\', '/');
                    if (IsServicePath(relativeFolder))
                    {
                        continue;
                    }

                    WidgetLeaf leaf;
                    try
                    {
                        using var doc = JsonDocument.Parse(File.ReadAllText(manifest));
                        if (doc.RootElement.ValueKind != JsonValueKind.Object)
                        {
                            continue;
                        }

                        var id = ReadString(doc.RootElement, "id");
                        if (id.Length == 0 || !seen.Add(id))
                        {
                            continue; // дубль id в дерево не попадает
                        }

                        JsonElement? widgetParams = null;
                        if (doc.RootElement.TryGetProperty("params", out var paramsEl)
                            && paramsEl.ValueKind == JsonValueKind.Object)
                        {
                            widgetParams = paramsEl.Clone();
                        }

                        leaf = new WidgetLeaf
                        {
                            Id = id,
                            Name = ReadStringOr(doc.RootElement, "name", id),
                            Dir = "widgets/" + id,
                            Path = relativeFolder,
                            Status = ReadString(doc.RootElement, "status"),
                            Params = widgetParams
                        };
                    }
                    catch (Exception)
                    {
                        continue;
                    }

                    var parts = relativeFolder.Split('/', StringSplitOptions.RemoveEmptyEntries);
                    if (parts.Length == 0)
                    {
                        continue;
                    }

                    // Папка самого виджета — лист; разделы и подразделы — его родители.
                    var node = root;
                    for (var i = 0; i < parts.Length - 1; i++)
                    {
                        var nodePath = string.Join("/", parts, 0, i + 1);
                        var child = node.Children.FirstOrDefault(c => c.Path == nodePath);
                        if (child is null)
                        {
                            child = new CatalogNode { Path = nodePath, Title = parts[i] };
                            LoadNodeMeta(widgetsRoot, child);
                            node.Children.Add(child);
                        }

                        node = child;
                    }

                    node.Widgets.Add(leaf);
                    total++;
                }
            }

            // Виджет может лежать прямо в корне каталога (пользователь перетащил
            // папку на верхний уровень). Не теряем его: показываем отдельной
            // верхней группой «Без раздела».
            if (root.Widgets.Count > 0)
            {
                var loose = new CatalogNode
                {
                    Path = "__root__",
                    Title = "Без раздела",
                    Hint = "Виджеты лежат прямо в Standards\\widgets",
                    Order = 10000,
                    Widgets = root.Widgets
                };
                root.Widgets = new List<WidgetLeaf>();
                root.Children.Add(loose);
            }

            CountAndSort(root);
            var payload = new
            {
                ok = true,
                root = "Standards/widgets",
                count = total,
                tree = root.Children
            };
            return MiniResponse.Json(JsonSerializer.Serialize(payload, JsonOptions));
        }
        catch (Exception ex)
        {
            return Error(500, "не удалось построить дерево виджетов: " + ex.Message);
        }
    }
}

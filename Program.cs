/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using Avalonia;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading;

namespace SiaPLC.HmiMini;

internal static class Program
{
    [STAThread]
    public static void Main(string[] args)
    {
        using var mutex = new Mutex(true, @"Local\SiaPLC-HMI-Mini_SingleInstance", out var created);
        if (!created)
        {
            // Вторая копия не открывает второе окно: она просит первую показать
            // нужный проект (из SiaPLC-FBD-Mini приходят --case и --projects) и уходит.
            ForwardToRunningInstance(CaseArg(args), ProjectsArg(args));
            return;
        }

        BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);
    }

    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .LogToTrace();

    private static string CaseArg(string[] args)
    {
        for (var i = 0; i + 1 < args.Length; i++)
        {
            if (args[i].Equals("--case", StringComparison.OrdinalIgnoreCase))
            {
                return args[i + 1].Trim();
            }
        }

        return string.Empty;
    }

    private static string ProjectsArg(string[] args)
    {
        for (var i = 0; i + 1 < args.Length; i++)
        {
            if (args[i].Equals("--projects", StringComparison.OrdinalIgnoreCase))
            {
                return args[i + 1].Trim().Trim('"');
            }
        }

        return string.Empty;
    }

    /// <summary>Порт первой копии — из её config.json рядом с exe.</summary>
    private static int ReadPort()
    {
        try
        {
            var path = Path.Combine(AppContext.BaseDirectory, "config.json");
            if (File.Exists(path)
                && JsonNode.Parse(File.ReadAllText(path)) is JsonObject json
                && json["port"] is JsonNode portNode
                && portNode.GetValue<int>() is int port
                && port > 0)
            {
                return port;
            }
        }
        catch
        {
            // конфиг недоступен — остаётся штатный порт
        }

        return 48902;
    }

    private static void ForwardToRunningInstance(string caseId, string projectsDir)
    {
        if (caseId.Length == 0 && projectsDir.Length == 0)
        {
            return;
        }

        try
        {
            using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(2) };
            var payload = new JsonObject { ["case"] = caseId };
            if (projectsDir.Length > 0)
            {
                payload["projectsDir"] = projectsDir;
            }
            var body = new StringContent(payload.ToJsonString(), Encoding.UTF8, "application/json");
            client.PostAsync("http://127.0.0.1:" + ReadPort() + "/api/open-case", body)
                .GetAwaiter()
                .GetResult();
        }
        catch
        {
            // первая копия ещё поднимается — второй запуск просто не мешает ей
        }
    }
}

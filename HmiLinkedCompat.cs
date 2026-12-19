/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
namespace SiaPLC.FbdMini.Services;

/// <summary>Минимальный журнал для общих сервисов FBD-Mini: пишем в txt рядом с HMI.</summary>
public static class Log
{
    public static void Write(string message)
    {
        try
        {
            File.AppendAllText(Path.Combine(AppContext.BaseDirectory, "SiaPLC-HMI-Mini.log"),
                "[" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "] " + message + Environment.NewLine);
        }
        catch
        {
            // журнал — не повод падать
        }
    }
}

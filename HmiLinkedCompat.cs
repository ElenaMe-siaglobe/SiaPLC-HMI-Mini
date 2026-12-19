/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using Avalonia;
using Avalonia.Controls;
using SiaSettingsKit;

namespace SiaPLC.FbdMini.Services;

/// <summary>
/// Мостик к общей справке FBD-Mini: новый общий SiaSettingsKit хранит настройки
/// в SettingsKit.Current, а импортированное окно справки ещё обращается к
/// прежнему фасаду UiSettingsStore. Не дублируем настройки — просто перекрываем
/// три члена тем же самым китом.
/// </summary>
public static class UiSettingsStore
{
    public static UiSettings Current => SettingsKit.Current;

    private static Action? _changed;

    public static event Action Changed
    {
        add
        {
            if (_changed is null)
            {
                SettingsKit.Changed += OnKitChanged;
            }
            _changed += value;
        }
        remove
        {
            _changed -= value;
            if (_changed is null)
            {
                SettingsKit.Changed -= OnKitChanged;
            }
        }
    }

    private static void OnKitChanged(UiSettings _) => _changed?.Invoke();

    public static void ApplyToWindow(Window window, UiSettings? ui = null) =>
        SettingsKit.ApplyToWindow(window, ui ?? SettingsKit.Current);
}

/// <summary>Минимальный журнал для импортированного UserStandart: пишем в общий txt рядом с HMI.</summary>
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

/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
namespace SiaPLC.HmiMini;

/// <summary>Палитра одной из четырёх тем HMI. Web-часть берёт те же id через /api/theme.</summary>
public sealed record HmiTheme(
    string Id,
    string Title,
    string Background,
    string Panel,
    string Button,
    string ButtonText,
    string Text,
    string Heading,
    string Muted,
    string Accent,
    string Card,
    string CardBorder);

/// <summary>QUBIT-11 — главная, ниже LUMA-1 → VECTRA-9 → KIBER-7 (как на сайте и в FBD).</summary>
public static class HmiThemeCatalog
{
    public static readonly HmiTheme[] All =
    {
        new("qubit-11", "QUBIT-11", "#0B1627", "#0E1D33", "#2F7BFF", "#FFFFFF", "#E4EEFB", "#7BBCFF", "#90A8C7", "#2F7BFF", "#101F36", "#1C304B"),
        new("luma-1", "LUMA-1", "#FFF8EE", "#FFFFFF", "#FF8A3D", "#FFFFFF", "#3A2E22", "#D96A1F", "#7B6853", "#D96A1F", "#FFF8EE", "#F0DFC4"),
        new("vectra-9", "VECTRA-9", "#070B12", "#0A111C", "#00E5FF", "#041420", "#D8E2F2", "#00E5FF", "#93A6BF", "#00E5FF", "#0E1522", "#1E2A3B"),
        new("kiber-7", "KIBER-7", "#F4F7FB", "#FFFFFF", "#2F80ED", "#FFFFFF", "#1F2A3A", "#2469C9", "#5C6F88", "#2469C9", "#F8FAFD", "#D9E4F2")
    };

    public static HmiTheme Default => All[0];

    public static HmiTheme Find(string? id)
    {
        var key = (id ?? string.Empty).Trim();
        return All.FirstOrDefault(theme => theme.Id.Equals(key, StringComparison.OrdinalIgnoreCase)) ?? Default;
    }
}

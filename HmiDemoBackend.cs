/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Unicode;

namespace SiaPLC.HmiMini;

/// <summary>Ответ встроенного демо-API: HTTP-статус и готовый JSON.</summary>
public sealed record HmiDemoHttpReply(int Status, string Json);

/// <summary>
/// Живое демо-состояние HMI на ПК: только память процесса, без платы, сети и файлов.
/// Состояние своё для каждого case (id проекта), доступ синхронизирован lock'ом.
/// Контракт — тот же, что у пульта/платы: state + command, плюс безопасные демо-настройки.
/// </summary>
public sealed class HmiDemoBackend
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
        WriteIndented = false
    };

    private static readonly JsonDocumentOptions DocumentOptions = new()
    {
        AllowTrailingCommas = true,
        CommentHandling = JsonCommentHandling.Skip,
        MaxDepth = 64
    };

    private static readonly string[] MetaKeys =
    {
        "action", "payload", "key", "value", "id", "values", "params", "field",
        "targetKey", "bind", "type", "source", "case", "index", "label"
    };

    private static readonly HashSet<string> MetaKeySet =
        new(MetaKeys, StringComparer.OrdinalIgnoreCase);

    private static readonly string[] MatrixPatterns =
    {
        "text", "dot", "outline", "rows", "columns", "diagonal", "modules", "checker", "walk"
    };

    private readonly ConcurrentDictionary<string, CaseState> _cases =
        new(StringComparer.OrdinalIgnoreCase);

    private readonly string _device;
    private readonly string _hint;

    public HmiDemoBackend()
        : this("ESP32-S3 · демо на ПК", "Демо-данные ПК: плата не подключена")
    {
    }

    public HmiDemoBackend(string device, string hint)
    {
        _device = string.IsNullOrWhiteSpace(device) ? "демо на ПК" : device.Trim();
        _hint = string.IsNullOrWhiteSpace(hint) ? "Демо-данные ПК" : hint.Trim();
    }

    /// <summary>GET /api/hmi/state — снимок состояния нужного case.</summary>
    public string GetState(string? caseId)
    {
        var state = GetOrCreate(caseId);
        lock (state.Sync)
        {
            return Snapshot(state).ToJsonString(JsonOptions);
        }
    }

    /// <summary>GET /api/hmi/simulation — прежний безопасный ответ-заглушка.</summary>
    public string GetSimulation(string? caseId) => "{\"ok\":true,\"sim\":true}";

    /// <summary>
    /// POST /api/hmi/command. Тело — JSON-объект (в том числе пустой/без action: это no-op).
    /// Успешная команда всегда возвращает {ok:true,state:снимок}; ошибка — только для
    /// действительно нечитаемого JSON или не-объекта в корне.
    /// </summary>
    public HmiDemoHttpReply Command(string? caseId, string? body)
    {
        if (string.IsNullOrWhiteSpace(body))
        {
            var noop = GetOrCreate(caseId);
            lock (noop.Sync)
            {
                return CommandOk(noop);
            }
        }

        JsonNode? parsed;
        try
        {
            parsed = JsonNode.Parse(body, nodeOptions: null, documentOptions: DocumentOptions);
        }
        catch (JsonException)
        {
            return Error(400, "Некорректный JSON команды");
        }
        catch (ArgumentException)
        {
            return Error(400, "Некорректный JSON команды");
        }

        if (parsed is not JsonObject root)
        {
            return Error(400, "Тело команды должно быть JSON-объектом");
        }

        var state = GetOrCreate(caseId);
        try
        {
            lock (state.Sync)
            {
                Execute(state, root);
                return CommandOk(state);
            }
        }
        catch (Exception)
        {
            // Кривые типы в полях команды не должны ронять HTTP-обработчик HMI.
            return Error(400, "Не удалось применить демо-команду");
        }
    }

    // ── выполнение команд ──────────────────────────────────────────────────

    private static void Execute(CaseState state, JsonObject root)
    {
        var payload = root["payload"] as JsonObject ?? root;
        var action = FirstText(root, payload, "action") ?? string.Empty;
        action = action.Trim();
        var lower = action.ToLowerInvariant();

        switch (lower)
        {
            case "":
            case "navigate":
                return; // переход по страницам — забота live.js, состояние не трогаем

            case "set":
            case "setnumber":
            case "mode":
            case "setbool":
                ExecuteSet(state, root, payload, lower);
                return;

            case "toggle":
            case "websw_toggle":
                ExecuteToggle(state, root, payload);
                return;

            case "pulse":
                ExecutePulse(state, root, payload);
                return;

            case "start":
            case "startcmd":
            case "startcycle":
            case "start_cycle":
                StartCycle(state);
                return;

            case "stop":
            case "stopcmd":
            case "stopcycle":
            case "stop_cycle":
                StopCycle(state);
                return;

            case "reset":
            case "resetcmd":
            case "resetcycle":
            case "reset_cycle":
                ResetCycle(state);
                return;

            case "ackalarm":
            case "alarmack":
            case "acknowledge":
            case "ack":
                AcknowledgeAlarm(state, TargetKey(root, payload));
                return;

            case "selectpreset":
                SelectPreset(state, root, payload);
                return;

            case "presets.save":
                SavePresets(state, root, payload);
                return;

            case "settings.save":
                SaveSettings(state, root, payload);
                return;

            case "settings.set":
                SetSetting(state, root, payload);
                return;

            case "settings.reset":
                ResetSettings(state, log: true);
                return;

            case "bench.set":
            case "bench.enabled":
                SetBench(state, root, payload);
                return;

            case "bench.temperature":
                SetBenchTemperature(state, root, payload);
                return;

            case "bench.fault":
                SetBenchFault(state, root, payload);
                return;

            case "bench.reset":
                ResetBench(state);
                return;

            case "bench.toggle":
            case "sim-toggle":
                ToggleBench(state);
                return;

            case "setpoint":
                ExecuteSetpoint(state, root, payload);
                return;

            case "wifi.save":
                SaveWifi(state, root, payload);
                return;

            case "wifi.forget":
                ForgetWifi(state);
                return;

            case "command":
                ExecuteGenericCommand(state, root, payload);
                return;
        }

        if (lower.StartsWith("bench.", StringComparison.Ordinal))
        {
            return; // неизвестное bench.* не ошибка
        }

        // Кастомное действие (например, action="value" у slider_control):
        // если есть адресный key и value — это обычное присваивание.
        ExecuteGenericFallback(state, root, payload);
    }

    private static void ExecuteSet(CaseState state, JsonObject root, JsonObject payload, string action)
    {
        var key = TargetKey(root, payload);
        if (key is null || !TryGetValue(root, payload, out var value))
        {
            return;
        }

        var written = false;
        if (action == "setnumber")
        {
            if (TryNumber(value, out var number) && double.IsFinite(number))
            {
                state.Values[key] = JsonValue.Create(number);
                written = true;
            }
        }
        else if (action == "setbool")
        {
            if (TryBool(value, out var flag))
            {
                state.Values[key] = JsonValue.Create(flag);
                written = true;
            }
        }
        else if (value is null)
        {
            state.Values.Remove(key);
            written = true;
        }
        else
        {
            state.Values[key] = value.DeepClone();
            written = true;
        }

        if (written)
        {
            AfterValueSet(state, key);
        }
    }

    private static void ExecuteToggle(CaseState state, JsonObject root, JsonObject payload)
    {
        var key = TargetKey(root, payload);
        if (key is null)
        {
            return;
        }

        var current = state.Values[key];
        if (current is not null)
        {
            var kind = current.GetValueKind();
            if (kind is JsonValueKind.True or JsonValueKind.False)
            {
                state.Values[key] = JsonValue.Create(!(kind == JsonValueKind.True));
                AfterValueSet(state, key);
                return;
            }

            if (kind == JsonValueKind.Number)
            {
                if (TryNumber(current, out var number))
                {
                    state.Values[key] = JsonValue.Create(number == 0 ? 1d : 0d);
                    AfterValueSet(state, key);
                    return;
                }
            }
            else if (kind == JsonValueKind.String)
            {
                if (TryBool(current, out var flag))
                {
                    state.Values[key] = JsonValue.Create(!flag);
                    AfterValueSet(state, key);
                    return;
                }
                if (TryNumber(current, out var number))
                {
                    state.Values[key] = JsonValue.Create(number == 0 ? 1d : 0d);
                    AfterValueSet(state, key);
                    return;
                }
            }
        }

        state.Values[key] = JsonValue.Create(true);
        AfterValueSet(state, key);
    }

    private static void ExecutePulse(CaseState state, JsonObject root, JsonObject payload)
    {
        var key = TargetKey(root, payload);
        var lower = (key ?? string.Empty).Trim().ToLowerInvariant();

        switch (lower)
        {
            case "start":
            case "startcmd":
            case "startcycle":
            case "start_cycle":
                StartCycle(state);
                return;
            case "stop":
            case "stopcmd":
            case "stopcycle":
            case "stop_cycle":
                StopCycle(state);
                return;
            case "reset":
            case "resetcmd":
            case "resetcycle":
            case "reset_cycle":
                ResetCycle(state);
                return;
            case "ackalarm":
            case "alarmack":
            case "acknowledge":
            case "ack":
                AcknowledgeAlarm(state, key);
                return;
        }

        if (key is not null)
        {
            // Импульсный регистр: без побочных эффектов и без случайных значений.
            state.Values[key] = JsonValue.Create(1);
            AfterValueSet(state, key);
        }
    }

    private static void ExecuteSetpoint(CaseState state, JsonObject root, JsonObject payload)
    {
        if (TryGetValue(root, payload, out var value)
            && TryNumber(value, out var number)
            && double.IsFinite(number))
        {
            state.Values["setpoint"] = JsonValue.Create(number);
        }
    }

    private static void ExecuteGenericCommand(CaseState state, JsonObject root, JsonObject payload)
    {
        var key = TargetKey(root, payload);
        if (key is null || !TryGetValue(root, payload, out var value))
        {
            return;
        }

        if (value is null)
        {
            state.Values.Remove(key);
        }
        else
        {
            state.Values[key] = value.DeepClone();
        }
        AfterValueSet(state, key);
    }

    private static void ExecuteGenericFallback(CaseState state, JsonObject root, JsonObject payload)
    {
        var key = TargetKey(root, payload);
        if (key is null || !TryGetValue(root, payload, out var value) || value is null)
        {
            return;
        }

        state.Values[key] = value.DeepClone();
        AfterValueSet(state, key);
    }

    private static void StartCycle(CaseState state)
    {
        state.Values["canStop"] = JsonValue.Create(true);
        state.Values["heater"] = JsonValue.Create(true);

        if (!(NumberValue(state.Values, "progress", 0) > 0))
        {
            state.Values["progress"] = JsonValue.Create(5d);
        }
        if (!(NumberValue(state.Values, "power", 0) > 0))
        {
            state.Values["power"] = JsonValue.Create(40d);
        }

        state.Values["stage"] = JsonValue.Create("Нагрев");
        state.Values["stageText"] = JsonValue.Create("Нагрев");
        AppendLog(state, "info", "Демо-цикл запущен");
    }

    private static void StopCycle(CaseState state)
    {
        state.Values["canStop"] = JsonValue.Create(false);
        state.Values["heater"] = JsonValue.Create(false);
        state.Values["power"] = JsonValue.Create(0d);
        state.Values["stage"] = JsonValue.Create("Остановлено");
        state.Values["stageText"] = JsonValue.Create("Остановлено");
        AppendLog(state, "info", "Демо-цикл остановлен");
    }

    private static void ResetCycle(CaseState state)
    {
        state.Values["canStop"] = JsonValue.Create(false);
        state.Values["heater"] = JsonValue.Create(false);
        state.Values["power"] = JsonValue.Create(0d);
        state.Values["progress"] = JsonValue.Create(0d);
        state.Values["alarm"] = JsonValue.Create(false);
        state.Values["fault"] = JsonValue.Create(false);
        state.Values["faultText"] = JsonValue.Create(string.Empty);
        state.Values["stage"] = JsonValue.Create("Ожидание");
        state.Values["stageText"] = JsonValue.Create("Ожидание");
        if (state.Bench["sensors"] is JsonArray sensors)
        {
            foreach (var sensor in sensors)
            {
                if (sensor is JsonObject sensorObject)
                {
                    sensorObject["fault"] = JsonValue.Create(false);
                }
            }
        }
        AppendLog(state, "info", "Демо-сброс: защита и прогресс обнулены");
    }

    private static void AcknowledgeAlarm(CaseState state, string? key)
    {
        state.Values["alarm"] = JsonValue.Create(false);
        if (key is not null && !key.Equals("alarm", StringComparison.OrdinalIgnoreCase))
        {
            state.Values[key] = JsonValue.Create(0d);
        }
        AppendLog(state, "info", "Авария квитирована (демо)");
    }

    private static void SelectPreset(CaseState state, JsonObject root, JsonObject payload)
    {
        var candidate = FirstText(root, payload, "id");
        if (string.IsNullOrWhiteSpace(candidate))
        {
            candidate = FirstText(root, payload, "value");
        }
        if (string.IsNullOrWhiteSpace(candidate))
        {
            return;
        }

        var preset = FindPreset(state, candidate);
        if (preset is null)
        {
            return;
        }

        ApplyActivePreset(state, preset, log: true);
    }

    private static void ApplyActivePreset(CaseState state, JsonObject preset, bool log)
    {
        var id = ScalarText(preset["id"]) ?? string.Empty;
        var name = ScalarText(preset["name"]) ?? "Программа";
        var no = TryNumber(preset["no"], out var noNumber) ? noNumber : 1d;

        foreach (var node in state.Presets)
        {
            if (node is JsonObject item)
            {
                item["active"] = JsonValue.Create(string.Equals(
                    ScalarText(item["id"]) ?? string.Empty, id, StringComparison.OrdinalIgnoreCase));
            }
        }

        var temperature = FirstNumber(preset, "temperatureC", "temp", "temperature", "targetC")
            ?? 80d;
        var duration = FirstNumber(preset, "durationSeconds", "durationSec", "seconds")
            ?? ParseDuration(ScalarText(preset["time"]))
            ?? 600d;

        state.Values["activePreset"] = JsonValue.Create(id);
        state.Values["activeProgram"] = JsonValue.Create(id);
        state.Values["activeProgramId"] = JsonValue.Create(id);
        state.Values["programId"] = JsonValue.Create(id);
        state.Values["programNo"] = JsonValue.Create(no);
        state.Values["programName"] = JsonValue.Create(name);
        state.Values["programLabel"] = JsonValue.Create("P" + no.ToString("0", CultureInfo.InvariantCulture) + " · " + name);
        state.Values["programTemp"] = JsonValue.Create(temperature);
        state.Values["programDuration"] = JsonValue.Create(duration);

        if (log)
        {
            AppendLog(state, "info", "Выбрана программа: " + name);
        }
    }

    private static JsonObject? FindPreset(CaseState state, string candidate)
    {
        var text = candidate.Trim();
        if (text.Length == 0)
        {
            return null;
        }

        foreach (var node in state.Presets)
        {
            if (node is JsonObject preset
                && string.Equals(ScalarText(preset["id"]), text, StringComparison.OrdinalIgnoreCase))
            {
                return preset;
            }
        }

        foreach (var node in state.Presets)
        {
            if (node is not JsonObject preset)
            {
                continue;
            }
            if (string.Equals(ScalarText(preset["no"]), text, StringComparison.OrdinalIgnoreCase)
                || string.Equals(ScalarText(preset["name"]), text, StringComparison.OrdinalIgnoreCase))
            {
                return preset;
            }
        }

        if (int.TryParse(text, NumberStyles.Integer, CultureInfo.InvariantCulture, out var number)
            && number >= 1 && number <= state.Presets.Count)
        {
            return state.Presets[number - 1] as JsonObject;
        }

        return null;
    }

    private static void SavePresets(CaseState state, JsonObject root, JsonObject payload)
    {
        var items = payload["items"] as JsonArray ?? root["items"] as JsonArray;
        if (items is null || items.Count == 0)
        {
            return;
        }

        var activeId = ScalarText(state.Values["activePreset"]);
        var replacement = new JsonArray();
        var index = 0;

        foreach (var node in items)
        {
            if (node is not JsonObject item)
            {
                continue;
            }

            var copy = item.DeepClone().AsObject();
            var id = ScalarText(copy["id"]);
            if (string.IsNullOrWhiteSpace(id))
            {
                id = "p" + (index + 1).ToString(CultureInfo.InvariantCulture);
            }
            var no = index + 1;
            var name = ScalarText(copy["name"]);
            if (string.IsNullOrWhiteSpace(name))
            {
                name = "Программа " + no.ToString(CultureInfo.InvariantCulture);
            }
            if (name.Length > 200)
            {
                name = name[..200];
            }

            copy["id"] = JsonValue.Create(id);
            copy["no"] = JsonValue.Create(no);
            copy["name"] = JsonValue.Create(name);
            copy["active"] = JsonValue.Create(string.Equals(id, activeId, StringComparison.OrdinalIgnoreCase));

            var temperature = FirstNumber(copy, "temperatureC", "temp", "temperature", "targetC")
                ?? HeatTargetFromSteps(copy["steps"]) ?? 80d;
            var duration = FirstNumber(copy, "durationSeconds", "durationSec", "seconds")
                ?? HoldSecondsFromSteps(copy["steps"])
                ?? ParseDuration(ScalarText(copy["time"])) ?? 600d;
            copy["temp"] = JsonValue.Create(temperature);
            copy["temperatureC"] = JsonValue.Create(temperature);
            copy["durationSeconds"] = JsonValue.Create(duration);
            copy["time"] = JsonValue.Create(FormatClock(duration));

            replacement.Add(copy);
            index++;
            if (index >= 64)
            {
                break;
            }
        }

        if (replacement.Count == 0)
        {
            return;
        }

        state.Presets = replacement;
        JsonObject? active = null;
        if (!string.IsNullOrWhiteSpace(activeId))
        {
            active = FindPreset(state, activeId);
        }
        active ??= state.Presets[0] as JsonObject;
        if (active is not null)
        {
            ApplyActivePreset(state, active, log: false);
        }
        AppendLog(state, "info", "Программы сохранены (демо)");
    }

    private static double? HeatTargetFromSteps(JsonNode? stepsNode)
    {
        if (stepsNode is not JsonArray steps)
        {
            return null;
        }
        foreach (var node in steps)
        {
            if (node is JsonObject step
                && string.Equals(ScalarText(step["type"]), "heat", StringComparison.OrdinalIgnoreCase)
                && TryNumber(step["targetC"], out var target)
                && double.IsFinite(target))
            {
                return target;
            }
        }
        return null;
    }

    private static double? HoldSecondsFromSteps(JsonNode? stepsNode)
    {
        if (stepsNode is not JsonArray steps)
        {
            return null;
        }
        foreach (var node in steps)
        {
            if (node is JsonObject step
                && string.Equals(ScalarText(step["type"]), "hold", StringComparison.OrdinalIgnoreCase)
                && TryNumber(step["seconds"], out var seconds)
                && double.IsFinite(seconds))
            {
                return seconds;
            }
        }
        return null;
    }

    private static double? ParseDuration(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }
        var value = text.Trim();
        if (TimeSpan.TryParseExact(value, new[] { @"hh\:mm\:ss", @"mm\:ss", @"hh\:mm" },
                CultureInfo.InvariantCulture, out var span))
        {
            return span.TotalSeconds;
        }
        if (double.TryParse(value.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out var seconds)
            && double.IsFinite(seconds))
        {
            return seconds;
        }
        return null;
    }

    private static string FormatClock(double seconds)
    {
        var total = (long)Math.Max(0, Math.Round(seconds));
        var span = TimeSpan.FromSeconds(total);
        return ((long)span.TotalHours).ToString("00", CultureInfo.InvariantCulture)
            + ":" + span.Minutes.ToString("00", CultureInfo.InvariantCulture)
            + ":" + span.Seconds.ToString("00", CultureInfo.InvariantCulture);
    }

    // ── настройки ──────────────────────────────────────────────────────────

    private static JsonObject? FindSettingsContainer(JsonObject root, JsonObject payload)
    {
        foreach (var node in new[] { payload["values"], root["values"], payload["params"], root["params"] })
        {
            if (node is JsonObject container)
            {
                return container;
            }
        }
        return null;
    }

    private static void SaveSettings(CaseState state, JsonObject root, JsonObject payload)
    {
        var changed = false;
        var container = FindSettingsContainer(root, payload);
        if (container is not null)
        {
            foreach (var pair in container)
            {
                if (ApplySetting(state, pair.Key, pair.Value))
                {
                    changed = true;
                }
            }
        }
        else
        {
            var key = FirstText(root, payload, "key");
            if (string.IsNullOrWhiteSpace(key))
            {
                key = FirstText(root, payload, "field");
            }

            if (!string.IsNullOrWhiteSpace(key))
            {
                if (TryGetValue(root, payload, out var value)
                    && ApplySetting(state, key.Trim(), value))
                {
                    changed = true;
                }
            }
            else
            {
                changed |= ApplyPlainSettings(state, root);
                if (!ReferenceEquals(root, payload))
                {
                    changed |= ApplyPlainSettings(state, payload);
                }
            }
        }

        if (changed)
        {
            AppendLog(state, "info", "Настройки сохранены (демо)");
        }
    }

    private static bool ApplyPlainSettings(CaseState state, JsonObject source)
    {
        var changed = false;
        foreach (var pair in source.ToList())
        {
            if (MetaKeySet.Contains(pair.Key) || pair.Value is null)
            {
                continue;
            }
            if (pair.Value.GetValueKind() is JsonValueKind.Object or JsonValueKind.Array)
            {
                continue;
            }
            if (ApplySetting(state, pair.Key, pair.Value))
            {
                changed = true;
            }
        }
        return changed;
    }

    private static void SetSetting(CaseState state, JsonObject root, JsonObject payload)
    {
        var changed = false;
        var container = FindSettingsContainer(root, payload);
        if (container is not null)
        {
            foreach (var pair in container)
            {
                if (ApplySetting(state, pair.Key, pair.Value))
                {
                    changed = true;
                }
            }
        }

        var key = FirstText(root, payload, "key");
        var field = FirstText(root, payload, "field");
        if (!string.IsNullOrWhiteSpace(field))
        {
            if (!string.IsNullOrWhiteSpace(key) && IsSafeSettingsKey(key.Trim()) && IsSafeSettingsKey(field.Trim()))
            {
                if (TryGetValue(root, payload, out var value)
                    && ApplySettingField(state, key.Trim(), field.Trim(), value))
                {
                    changed = true;
                }
            }
            else if (string.IsNullOrWhiteSpace(key)
                     && TryGetValue(root, payload, out var value)
                     && ApplySetting(state, field.Trim(), value))
            {
                changed = true;
            }
        }
        else if (!string.IsNullOrWhiteSpace(key)
                 && TryGetValue(root, payload, out var value)
                 && ApplySetting(state, key.Trim(), value))
        {
            changed = true;
        }

        if (changed)
        {
            AppendLog(state, "info", "Настройка обновлена (демо)");
        }
    }

    private static bool ApplySetting(CaseState state, string rawKey, JsonNode? value)
    {
        var key = rawKey.Trim();
        if (!IsSafeSettingsKey(key) || value is null)
        {
            return false;
        }

        JsonNode? template = state.DefaultSettings[key];
        if (template is null && state.Settings.TryGetPropertyValue(key, out var current))
        {
            template = current;
        }
        var coerced = CoerceSettingValue(template, value);
        if (coerced is null)
        {
            return false;
        }

        state.Settings[key] = coerced.DeepClone();
        state.Values[key] = coerced.DeepClone();
        return true;
    }

    private static bool ApplySettingField(CaseState state, string groupKey, string field, JsonNode? value)
    {
        if (value is null || !IsSafeSettingsKey(groupKey) || !IsSafeSettingsKey(field))
        {
            return false;
        }

        if (groupKey.Equals("matrix_probe", StringComparison.OrdinalIgnoreCase)
            && field.Equals("next", StringComparison.OrdinalIgnoreCase))
        {
            CycleMatrixPattern(state);
            return true;
        }

        var settingsGroup = EnsureObject(state.Settings, groupKey);
        var valuesGroup = EnsureObject(state.Values, groupKey);

        JsonNode? template = (state.DefaultSettings[groupKey] as JsonObject)?[field];
        if (template is null)
        {
            if (settingsGroup.TryGetPropertyValue(field, out var current))
            {
                template = current;
            }
            else if (valuesGroup.TryGetPropertyValue(field, out var currentValue))
            {
                template = currentValue;
            }
        }

        var coerced = CoerceSettingValue(template, value);
        if (coerced is null)
        {
            return false;
        }
        settingsGroup[field] = coerced.DeepClone();
        valuesGroup[field] = coerced.DeepClone();
        return true;
    }

    private static JsonObject EnsureObject(JsonObject parent, string key)
    {
        if (parent.TryGetPropertyValue(key, out var node) && node is JsonObject existing)
        {
            return existing;
        }
        var created = new JsonObject();
        parent[key] = created;
        return created;
    }

    private static JsonNode? CoerceSettingValue(JsonNode? template, JsonNode value)
    {
        if (template is JsonValue typed)
        {
            switch (typed.GetValueKind())
            {
                case JsonValueKind.Number:
                    if (TryNumber(value, out var number) && double.IsFinite(number))
                    {
                        return JsonValue.Create(number);
                    }
                    break;
                case JsonValueKind.True:
                case JsonValueKind.False:
                    if (TryBool(value, out var flag))
                    {
                        return JsonValue.Create(flag);
                    }
                    break;
                case JsonValueKind.String:
                    var text = ScalarText(value);
                    if (text is not null)
                    {
                        return JsonValue.Create(text);
                    }
                    break;
            }
        }
        return value.DeepClone();
    }

    private static void CycleMatrixPattern(CaseState state)
    {
        var settingsGroup = EnsureObject(state.Settings, "matrix_probe");
        var valuesGroup = EnsureObject(state.Values, "matrix_probe");
        var current = ScalarText(settingsGroup["pattern"])
            ?? ScalarText(valuesGroup["pattern"])
            ?? "text";
        var index = Array.FindIndex(MatrixPatterns,
            item => item.Equals(current, StringComparison.OrdinalIgnoreCase));
        var next = MatrixPatterns[(index + 1) % MatrixPatterns.Length];
        settingsGroup["pattern"] = JsonValue.Create(next);
        valuesGroup["pattern"] = JsonValue.Create(next);
    }

    private static void ResetSettings(CaseState state, bool log)
    {
        foreach (var key in state.Settings.Select(pair => pair.Key).ToList())
        {
            if (state.DefaultSettings.ContainsKey(key))
            {
                continue;
            }
            if (state.BaseValueKeys.Contains(key))
            {
                if (state.DefaultValues.TryGetPropertyValue(key, out var baseValue) && baseValue is not null)
                {
                    state.Values[key] = baseValue.DeepClone();
                }
                else
                {
                    state.Values.Remove(key);
                }
            }
            else
            {
                state.Values.Remove(key);
            }
        }

        state.Settings = state.DefaultSettings.DeepClone().AsObject();
        foreach (var pair in state.DefaultSettings)
        {
            if (pair.Value is null)
            {
                state.Values.Remove(pair.Key);
            }
            else
            {
                state.Values[pair.Key] = pair.Value.DeepClone();
            }
        }

        if (log)
        {
            AppendLog(state, "info", "Настройки сброшены к демо-умолчаниям");
        }
    }

    private static bool IsSafeSettingsKey(string key)
    {
        return key.Length is > 0 and <= 128
            && !key.Contains('/') && !key.Contains('\\') && !key.Contains("..")
            && !key.Any(char.IsControl);
    }

    // ── стенд ──────────────────────────────────────────────────────────────

    private static void SetBench(CaseState state, JsonObject root, JsonObject payload)
    {
        JsonNode? node = null;
        if (root.TryGetPropertyValue("enabled", out var rootEnabled))
        {
            node = rootEnabled;
        }
        else if (payload.TryGetPropertyValue("enabled", out var payloadEnabled))
        {
            node = payloadEnabled;
        }
        if (node is null && TryGetValue(root, payload, out var value))
        {
            node = value;
        }
        if (!TryBool(node, out var enabled))
        {
            return;
        }

        SetBenchEnabled(state, enabled, log: true);
    }

    private static void ToggleBench(CaseState state)
    {
        var enabled = !BoolValue(state.Bench, "enabled", false);
        SetBenchEnabled(state, enabled, log: true);
    }

    private static void SetBenchEnabled(CaseState state, bool enabled, bool log)
    {
        state.Bench["enabled"] = JsonValue.Create(enabled);
        state.Values["benchEnabled"] = JsonValue.Create(enabled);
        if (log)
        {
            AppendLog(state, "info", enabled ? "Стендовый режим включён (демо)" : "Стендовый режим выключен (демо)");
        }
    }

    private static JsonObject? FindSensor(CaseState state, string? sensorId)
    {
        var wanted = (sensorId ?? string.Empty).Trim();
        if (wanted.Length == 0)
        {
            return null;
        }
        if (state.Bench["sensors"] is not JsonArray sensors)
        {
            return null;
        }
        foreach (var node in sensors)
        {
            if (node is JsonObject sensor
                && string.Equals(ScalarText(sensor["id"]), wanted, StringComparison.OrdinalIgnoreCase))
            {
                return sensor;
            }
        }
        return null;
    }

    private static string? SensorIdFrom(JsonObject root, JsonObject payload)
    {
        return FirstText(root, payload, "sensor")
            ?? FirstText(root, payload, "id")
            ?? FirstText(root, payload, "key");
    }

    private static bool IsTemperatureSensor(string? sensorId)
    {
        return string.Equals(sensorId, "temp", StringComparison.OrdinalIgnoreCase)
            || string.Equals(sensorId, "ntc1", StringComparison.OrdinalIgnoreCase);
    }

    private static void SetBenchTemperature(CaseState state, JsonObject root, JsonObject payload)
    {
        var sensor = FindSensor(state, SensorIdFrom(root, payload));
        if (sensor is null
            || !TryGetValue(root, payload, out var value)
            || !TryNumber(value, out var number)
            || !double.IsFinite(number))
        {
            return;
        }

        sensor["value"] = JsonValue.Create(number);
        sensor["fault"] = JsonValue.Create(false);
        var sensorId = ScalarText(sensor["id"]);
        if (IsTemperatureSensor(sensorId))
        {
            SetTemperature(state, number);
        }
        RefreshBenchFaults(state);
    }

    private static void SetBenchFault(CaseState state, JsonObject root, JsonObject payload)
    {
        var sensor = FindSensor(state, SensorIdFrom(root, payload));
        if (sensor is null)
        {
            return;
        }

        JsonNode? node = null;
        if (root.TryGetPropertyValue("enabled", out var rootEnabled))
        {
            node = rootEnabled;
        }
        else if (payload.TryGetPropertyValue("enabled", out var payloadEnabled))
        {
            node = payloadEnabled;
        }
        if (node is null && TryGetValue(root, payload, out var value))
        {
            node = value;
        }
        if (!TryBool(node, out var enabled))
        {
            return;
        }

        sensor["fault"] = JsonValue.Create(enabled);
        RefreshBenchFaults(state);
    }

    private static void RefreshBenchFaults(CaseState state)
    {
        var any = false;
        if (state.Bench["sensors"] is JsonArray sensors)
        {
            foreach (var node in sensors)
            {
                if (node is JsonObject sensor && BoolValue(sensor, "fault", false))
                {
                    any = true;
                    break;
                }
            }
        }
        state.Values["fault"] = JsonValue.Create(any);
        state.Values["faultText"] = JsonValue.Create(any ? "обрыв датчика (демо)" : string.Empty);
    }

    private static void ResetBench(CaseState state)
    {
        state.Bench = state.BenchDefault.DeepClone().AsObject();
        state.Values["benchEnabled"] = JsonValue.Create(false);
        state.Values["fault"] = JsonValue.Create(false);
        state.Values["faultText"] = JsonValue.Create(string.Empty);
        if (state.Bench["sensors"] is JsonArray sensors)
        {
            foreach (var node in sensors)
            {
                if (node is JsonObject sensor
                    && IsTemperatureSensor(ScalarText(sensor["id"]))
                    && TryNumber(sensor["value"], out var temperature))
                {
                    SetTemperature(state, temperature);
                }
            }
        }
        AppendLog(state, "info", "Стенд сброшен к демо-умолчаниям");
    }

    // ── WiFi (только нейтральные демо-данные, пароль не храним) ────────────

    private static void SaveWifi(CaseState state, JsonObject root, JsonObject payload)
    {
        var source = FindSettingsContainer(root, payload) ?? payload;
        if (!TryFirstText(source, out var ssid, "wifiSsid", "ssid", "name")
            && !TryFirstText(root, out ssid, "ssid", "wifiSsid"))
        {
            return;
        }

        var value = (ssid ?? string.Empty).Trim();
        if (value.Length > 64)
        {
            value = value[..64];
        }

        state.Settings["wifiSsid"] = JsonValue.Create(value);
        state.Values["wifiSsid"] = JsonValue.Create(value);
        state.Values["wifiConfigured"] = JsonValue.Create(value.Length > 0);
        state.Values["wifiText"] = JsonValue.Create(value.Length > 0 ? value : "демо на ПК");
        state.Values["wifiStatus"] = JsonValue.Create(value.Length > 0 ? "демо · SSID задан" : "демо · сеть не подключена");
        state.Values["staConnected"] = JsonValue.Create(value.Length > 0);
        // pass/password намеренно не сохраняем и не возвращаем.
        AppendLog(state, "info", value.Length > 0 ? "Параметры WiFi сохранены (демо)" : "Параметры WiFi очищены (демо)");
    }

    private static void ForgetWifi(CaseState state)
    {
        state.Settings["wifiSsid"] = JsonValue.Create(string.Empty);
        state.Values["wifiSsid"] = JsonValue.Create(string.Empty);
        state.Values["wifiConfigured"] = JsonValue.Create(false);
        state.Values["wifiText"] = JsonValue.Create("демо на ПК");
        state.Values["wifiStatus"] = JsonValue.Create("демо · сеть не подключена");
        state.Values["staConnected"] = JsonValue.Create(false);
        state.Values["apActive"] = JsonValue.Create(false);
        state.Values["rssi"] = JsonValue.Create(0d);
        AppendLog(state, "info", "Демо-сеть забыта");
    }

    // ── общие помощники ────────────────────────────────────────────────────

    private static void SetTemperature(CaseState state, double value)
    {
        state.Values["temperature"] = JsonValue.Create(value);
        state.Values["temp"] = JsonValue.Create(value);
        state.Values["sensorText"] = JsonValue.Create(
            value.ToString("0.###", CultureInfo.InvariantCulture).Replace('.', ','));
    }

    private static void AfterValueSet(CaseState state, string key)
    {
        if (!string.Equals(key, "temperature", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(key, "temp", StringComparison.OrdinalIgnoreCase))
        {
            return;
        }
        if (TryNumber(state.Values[key], out var temperature) && double.IsFinite(temperature))
        {
            state.Values["sensorText"] = JsonValue.Create(
                temperature.ToString("0.###", CultureInfo.InvariantCulture).Replace('.', ','));
        }
    }

    private static string? TargetKey(JsonObject root, JsonObject payload)
    {
        string? key = null;
        foreach (var name in new[] { "key", "targetKey", "bind" })
        {
            if (TryFirstText(root, out var found, name))
            {
                key = found;
                break;
            }
            if (!ReferenceEquals(root, payload) && TryFirstText(payload, out found, name))
            {
                key = found;
                break;
            }
        }

        key = key?.Trim();
        if (string.IsNullOrEmpty(key)
            || key.Equals("page", StringComparison.OrdinalIgnoreCase)
            || !IsSafeSettingsKey(key))
        {
            return null;
        }
        return key;
    }

    private static bool TryGetValue(JsonObject root, JsonObject payload, out JsonNode? value)
    {
        if (root.TryGetPropertyValue("value", out value))
        {
            return true;
        }
        if (!ReferenceEquals(root, payload) && payload.TryGetPropertyValue("value", out value))
        {
            return true;
        }
        value = null;
        return false;
    }

    private static string? FirstText(JsonObject root, JsonObject payload, string name)
    {
        if (TryFirstText(root, out var value, name))
        {
            return value;
        }
        if (!ReferenceEquals(root, payload) && TryFirstText(payload, out value, name))
        {
            return value;
        }
        return null;
    }

    private static bool TryFirstText(JsonObject source, out string value, params string[] names)
    {
        foreach (var name in names)
        {
            if (source.TryGetPropertyValue(name, out var node))
            {
                var text = ScalarText(node);
                if (text is not null)
                {
                    value = text;
                    return true;
                }
            }
        }
        value = string.Empty;
        return false;
    }

    private static string? ScalarText(JsonNode? node)
    {
        if (node is null)
        {
            return null;
        }
        switch (node.GetValueKind())
        {
            case JsonValueKind.String:
                return node is JsonValue stringValue && stringValue.TryGetValue<string>(out var text)
                    ? text
                    : node.ToString();
            case JsonValueKind.Number:
                if (TryNumber(node, out var number) && double.IsFinite(number))
                {
                    return number.ToString("R", CultureInfo.InvariantCulture);
                }
                return node.ToString();
            case JsonValueKind.True:
                return "true";
            case JsonValueKind.False:
                return "false";
            default:
                return null;
        }
    }

    private static bool TryNumber(JsonNode? node, out double number)
    {
        number = 0;
        if (node is null)
        {
            return false;
        }

        switch (node.GetValueKind())
        {
            case JsonValueKind.Number:
                if (node is JsonValue numeric)
                {
                    if (numeric.TryGetValue<double>(out number))
                    {
                        return true;
                    }
                    if (numeric.TryGetValue<decimal>(out var decimalValue))
                    {
                        number = (double)decimalValue;
                        return true;
                    }
                    if (numeric.TryGetValue<long>(out var longValue))
                    {
                        number = longValue;
                        return true;
                    }
                }
                return double.TryParse(node.ToString(), NumberStyles.Float, CultureInfo.InvariantCulture, out number);
            case JsonValueKind.String:
                var text = ScalarText(node)?.Trim().Replace(',', '.');
                return double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out number);
            case JsonValueKind.True:
                number = 1;
                return true;
            case JsonValueKind.False:
                return true;
            default:
                return false;
        }
    }

    private static bool TryBool(JsonNode? node, out bool result)
    {
        result = false;
        if (node is null)
        {
            return false;
        }
        switch (node.GetValueKind())
        {
            case JsonValueKind.True:
                result = true;
                return true;
            case JsonValueKind.False:
                return true;
            case JsonValueKind.Number:
                if (TryNumber(node, out var number))
                {
                    result = number != 0;
                    return true;
                }
                return false;
            case JsonValueKind.String:
                var text = (ScalarText(node) ?? string.Empty).Trim().ToLowerInvariant();
                if (text is "true" or "1" or "on" or "yes" or "да" or "вкл")
                {
                    result = true;
                    return true;
                }
                if (text is "" or "false" or "0" or "off" or "no" or "нет" or "выкл")
                {
                    return true;
                }
                if (double.TryParse(text.Replace(',', '.'),
                        NumberStyles.Float, CultureInfo.InvariantCulture, out var parsed))
                {
                    result = parsed != 0;
                    return true;
                }
                return false;
            default:
                return false;
        }
    }

    private static double NumberValue(JsonObject source, string key, double fallback)
    {
        return source.TryGetPropertyValue(key, out var node)
            && TryNumber(node, out var number)
            && double.IsFinite(number)
            ? number
            : fallback;
    }

    private static bool BoolValue(JsonObject source, string key, bool fallback)
    {
        return source.TryGetPropertyValue(key, out var node) && TryBool(node, out var flag)
            ? flag
            : fallback;
    }

    private static string StringValue(JsonObject source, string key, string fallback)
    {
        if (source.TryGetPropertyValue(key, out var node)
            && node is not null
            && node.GetValueKind() == JsonValueKind.String)
        {
            return ScalarText(node) ?? fallback;
        }
        return fallback;
    }

    private static double? FirstNumber(JsonObject source, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (source.TryGetPropertyValue(key, out var node)
                && TryNumber(node, out var number)
                && double.IsFinite(number))
            {
                return number;
            }
        }
        return null;
    }

    private static void AppendLog(CaseState state, string level, string message)
    {
        state.Log.Add(new JsonObject
        {
            ["time"] = DateTime.Now.ToString("HH:mm:ss", CultureInfo.InvariantCulture),
            ["level"] = level,
            ["message"] = message,
            ["text"] = message
        });
        while (state.Log.Count > 64)
        {
            state.Log.RemoveAt(0);
        }
    }

    private static HmiDemoHttpReply Error(int status, string message)
    {
        var json = new JsonObject
        {
            ["ok"] = false,
            ["error"] = message
        };
        return new HmiDemoHttpReply(status, json.ToJsonString(JsonOptions));
    }

    /// <summary>Успешная команда: {ok:true,state:снимок}. live.js применяет state сразу.</summary>
    private static HmiDemoHttpReply CommandOk(CaseState state)
    {
        var json = new JsonObject
        {
            ["ok"] = true,
            ["state"] = Snapshot(state)
        };
        return new HmiDemoHttpReply(200, json.ToJsonString(JsonOptions));
    }

    // ── снимок состояния ────────────────────────────────────────────────────

    private static JsonObject Snapshot(CaseState state)
    {
        var values = state.Values.DeepClone().AsObject();
        var temperature = NumberValue(values, "temperature", 24.5);
        var sensorText = StringValue(values, "sensorText",
            temperature.ToString("0.###", CultureInfo.InvariantCulture).Replace('.', ','));

        return new JsonObject
        {
            ["ok"] = true,
            ["sim"] = true,
            ["project"] = ProjectName(state.CaseId),
            ["device"] = state.Device,
            ["hint"] = StringValue(values, "hint", state.Hint),
            ["canStop"] = BoolValue(values, "canStop", false),

            // Плоские поля прежнего демо-контракта — зеркало текущих values.
            ["temperature"] = temperature,
            ["humidity"] = NumberValue(values, "humidity", 46),
            ["setpoint"] = NumberValue(values, "setpoint", 22),
            ["heater"] = BoolValue(values, "heater", false),
            ["power"] = NumberValue(values, "power", 0),
            ["progress"] = NumberValue(values, "progress", 0),
            ["ip"] = StringValue(values, "ip", "127.0.0.1"),
            ["wifiText"] = StringValue(values, "wifiText", "демо на ПК"),
            ["sensorText"] = sensorText,

            ["values"] = values,
            ["settings"] = state.Settings.DeepClone(),
            ["log"] = state.Log.DeepClone(),
            ["presets"] = state.Presets.DeepClone(),
            ["queue"] = state.Queue.DeepClone(),
            ["bench"] = state.Bench.DeepClone(),
            ["ui"] = state.Ui.DeepClone()
        };
    }

    private static string ProjectName(string caseId)
    {
        var name = string.IsNullOrWhiteSpace(caseId) ? "демо" : caseId.Trim();
        name = name.Replace('\\', '/');
        var slash = name.LastIndexOf('/');
        if (slash >= 0 && slash + 1 < name.Length)
        {
            name = name[(slash + 1)..];
        }
        return name.Length == 0 ? "демо" : name;
    }

    private CaseState GetOrCreate(string? caseId)
    {
        var key = (caseId ?? string.Empty).Trim();
        return _cases.GetOrAdd(key, CreateState);
    }

    private CaseState CreateState(string caseId)
    {
        var defaultValues = ParseObject(DefaultValuesJson);
        var defaultSettings = ParseObject(DefaultSettingsJson);
        var state = new CaseState(caseId.Trim())
        {
            Device = _device,
            Hint = _hint,
            DefaultValues = defaultValues,
            DefaultSettings = defaultSettings,
            BaseValueKeys = new HashSet<string>(
                defaultValues.Select(pair => pair.Key), StringComparer.Ordinal),
            Values = defaultValues.DeepClone().AsObject(),
            Settings = defaultSettings.DeepClone().AsObject(),
            Log = ParseArray(DefaultLogJson),
            Presets = ParseArray(DefaultPresetsJson),
            Queue = ParseArray(DefaultQueueJson),
            Bench = ParseObject(InitialBenchJson),
            Ui = ParseObject(DefaultUiJson)
        };

        foreach (var pair in state.Settings)
        {
            if (pair.Value is null)
            {
                state.Values.Remove(pair.Key);
            }
            else
            {
                state.Values[pair.Key] = pair.Value.DeepClone();
            }
        }
        state.BenchDefault = state.Bench.DeepClone().AsObject();
        state.Ui["caseId"] = JsonValue.Create(state.CaseId);
        state.Ui["title"] = JsonValue.Create(ProjectName(state.CaseId));
        state.Ui["device"] = JsonValue.Create(state.Device);
        state.Ui["hint"] = JsonValue.Create(state.Hint);
        return state;
    }

    private static JsonObject ParseObject(string json)
    {
        return JsonNode.Parse(json, nodeOptions: null, documentOptions: DocumentOptions)?.AsObject()
            ?? new JsonObject();
    }

    private static JsonArray ParseArray(string json)
    {
        return JsonNode.Parse(json, nodeOptions: null, documentOptions: DocumentOptions)?.AsArray()
            ?? new JsonArray();
    }

    private sealed class CaseState
    {
        public CaseState(string caseId)
        {
            CaseId = caseId;
        }

        public readonly object Sync = new();
        public readonly string CaseId;
        public string Device = string.Empty;
        public string Hint = string.Empty;
        public JsonObject Values = new();
        public JsonObject DefaultValues = new();
        public JsonObject Settings = new();
        public JsonObject DefaultSettings = new();
        public HashSet<string> BaseValueKeys = new(StringComparer.Ordinal);
        public JsonArray Log = new();
        public JsonArray Presets = new();
        public JsonArray Queue = new();
        public JsonObject Bench = new();
        public JsonObject BenchDefault = new();
        public JsonObject Ui = new();
    }

    // ── нейтральные демо-данные ─────────────────────────────────────────────

    private const string DefaultValuesJson = """
{
  "temperature": 24.5,
  "temp": 24.5,
  "humidity": 46,
  "value": 46,
  "setpoint": 22,
  "pressure": 4.2,
  "press": 4.2,
  "speed": 72,
  "rpm": 1850,
  "driveMode": "normal",
  "leftSignal": false,
  "rightSignal": false,
  "warnAbs": false,
  "warnOil": false,
  "warnBat": false,
  "warnTemp": false,
  "warnDoor": false,
  "warnEsp": false,
  "fuel": 68,
  "coolant": 82,
  "battery": 13.8,
  "gear": "D",
  "volume": 42,
  "track": "Демо-композиция",
  "artist": "Учебный пример",
  "play": false,
  "level": 62,
  "flow": 12.4,
  "load": 47,
  "power": 0,
  "progress": 0,
  "mode": "Авто",
  "modeText": "Авто",
  "dayNight": 0,
  "heater": false,
  "motor": false,
  "pump": false,
  "valve": false,
  "on": true,
  "active": true,
  "alarm": false,
  "ackAlarm": false,
  "alarmAck": false,
  "fault": false,
  "faultText": "",
  "canStop": false,
  "benchEnabled": false,
  "stage": "Нагрев",
  "stageText": "Нагрев",
  "time": "12:30:45",
  "date": "20.12.2026",
  "programId": "p1",
  "programNo": 1,
  "programName": "Демо-нагрев",
  "programLabel": "P1 · Демо-нагрев",
  "programTemp": 80,
  "programDuration": 600,
  "activePreset": "p1",
  "activeProgram": "p1",
  "activeProgramId": "p1",
  "hint": "Демо-данные ПК: плата не подключена",
  "sensorText": "24,5",
  "ip": "127.0.0.1",
  "wifiText": "демо на ПК",
  "wifiStatus": "демо · сеть не подключена",
  "wifiConfigured": false,
  "wifiSsid": "",
  "rssi": -60,
  "staConnected": false,
  "apActive": false,
  "doorSafeText": "норма",
  "name": "Демо",
  "sim_uid": 0,
  "joy_x": 0,
  "joy_y": 0,
  "bars": [42, 58, 35, 64],
  "chart": [12, 18, 9, 24, 16, 21],
  "scope": [-0.8, -0.4, 0.1, 0.6, 0.9, 0.5, 0.0, -0.5, -0.9, -0.4, 0.2, 0.7, 0.4, -0.1, -0.6],
  "spectrum": [0.2, 0.4, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05],
  "trend": [21.8, 22.1, 22.4, 22.9, 23.2, 23.6, 24.0, 24.2, 24.5],
  "temperatureTrend": [21.8, 22.1, 22.4, 22.9, 23.2, 23.6, 24.0, 24.2, 24.5],
  "tempTrend": [21.8, 22.1, 22.4, 22.9, 23.2, 23.6, 24.0, 24.2, 24.5],
  "table1_json": [
    {"name": "Демо-нагрев", "temp": 80, "time": "00:10:00", "seconds": 600, "status": "ожидает"},
    {"name": "Демо-режим 100", "temp": 100, "time": "00:15:00", "seconds": 900, "status": "ожидает"}
  ]
}
""";

    private const string DefaultSettingsJson = """
{
  "filter.alpha": 0.25,
  "hysteresis.lowerOffsetC": 1,
  "hysteresis.upperOffsetC": 1,
  "relay.pulseOnMs": 400,
  "relay.pulseOffMs": 600,
  "calibration.offsetC": 0,
  "purge.targetC": 100,
  "purge.holdSeconds": 30,
  "safety.maxTemperatureC": 140,
  "clock": {
    "brightness": 8,
    "showSeconds": true,
    "secondsSmall": true,
    "blinkColon": true,
    "secondsColon": true,
    "alternate": true,
    "timeSeconds": 55,
    "dateSeconds": 5,
    "dateFormat": "date_word",
    "showYear": false,
    "padHour": true
  },
  "matrix_probe": {
    "pattern": "text",
    "map": "row",
    "flipColumns": false,
    "flipRows": false,
    "reverseModules": false,
    "brightness": 3,
    "auto": false
  }
}
""";

    private const string DefaultLogJson = """
[
  {"time": "12:30:01", "level": "info", "message": "Демо-режим: плата не подключена", "text": "Демо-режим: плата не подключена"},
  {"time": "12:30:02", "level": "ok", "message": "Датчики: демо-значения загружены", "text": "Датчики: демо-значения загружены"},
  {"time": "12:30:03", "level": "info", "message": "Выбрана программа «Демо-нагрев»", "text": "Выбрана программа «Демо-нагрев»"}
]
""";

    private const string DefaultPresetsJson = """
[
  {
    "id": "p1", "no": 1, "name": "Демо-нагрев", "temp": 80, "time": "00:10:00",
    "temperatureC": 80, "durationSeconds": 600, "active": true,
    "steps": [
      {"type": "heat", "enabled": true, "targetC": 80, "seconds": 0, "doorSafeC": 0},
      {"type": "hold", "enabled": true, "targetC": 0, "seconds": 600, "doorSafeC": 0}
    ]
  },
  {
    "id": "p2", "no": 2, "name": "Демо-режим 100", "temp": 100, "time": "00:15:00",
    "temperatureC": 100, "durationSeconds": 900, "active": false,
    "steps": [
      {"type": "heat", "enabled": true, "targetC": 100, "seconds": 0, "doorSafeC": 0},
      {"type": "hold", "enabled": true, "targetC": 0, "seconds": 900, "doorSafeC": 0}
    ]
  },
  {
    "id": "p3", "no": 3, "name": "Демо-прогрев", "temp": 60, "time": "00:05:00",
    "temperatureC": 60, "durationSeconds": 300, "active": false,
    "steps": [
      {"type": "heat", "enabled": true, "targetC": 60, "seconds": 0, "doorSafeC": 0},
      {"type": "hold", "enabled": true, "targetC": 0, "seconds": 300, "doorSafeC": 0}
    ]
  }
]
""";

    private const string DefaultQueueJson = """
[
  {
    "id": "q1", "programId": "p2", "position": 1, "name": "Демо-режим 100",
    "temp": 100, "time": "00:15:00", "temperatureC": 100, "durationSeconds": 900, "status": "ожидает"
  },
  {
    "id": "q2", "programId": "p3", "position": 2, "name": "Демо-прогрев",
    "temp": 60, "time": "00:05:00", "temperatureC": 60, "durationSeconds": 300, "status": "ожидает"
  }
]
""";

    private const string InitialBenchJson = """
{
  "enabled": false,
  "sensors": [
    {
      "id": "temp", "name": "Температура NTC", "label": "Температура NTC (демо)",
      "kind": "NTC · демо", "unit": "°C", "value": 24.5, "start": 24.5,
      "step": 0.5, "min": -40, "max": 200, "fault": false
    }
  ]
}
""";

    private const string DefaultUiJson = """
{
  "title": "Демо",
  "hint": "Демо-данные ПК: плата не подключена",
  "device": "ESP32-S3 · демо на ПК",
  "settings": {
    "title": "Настройки",
    "hint": "Демо-настройки: изменения хранятся только в памяти ПК",
    "groups": [
      {
        "title": "Регулирование",
        "fields": [
          {"id": "filter.alpha", "label": "Фильтр α", "unit": "", "value": 0.25, "type": "number", "min": 0.01, "max": 1, "step": 0.01},
          {"id": "hysteresis.lowerOffsetC", "label": "Гистерезис: нижний", "unit": "°C", "value": 1, "type": "number", "min": 0, "max": 50, "step": 0.5},
          {"id": "hysteresis.upperOffsetC", "label": "Гистерезис: верхний", "unit": "°C", "value": 1, "type": "number", "min": 0, "max": 50, "step": 0.5},
          {"id": "relay.pulseOnMs", "label": "Импульс: включение", "unit": "мс", "value": 400, "type": "number", "min": 100, "max": 10000, "step": 100},
          {"id": "relay.pulseOffMs", "label": "Импульс: пауза", "unit": "мс", "value": 600, "type": "number", "min": 100, "max": 10000, "step": 100},
          {"id": "calibration.offsetC", "label": "Калибровка", "unit": "°C", "value": 0, "type": "number", "min": -10, "max": 10, "step": 0.1}
        ]
      },
      {
        "title": "Продувка",
        "fields": [
          {"id": "purge.targetC", "label": "Продувка до", "unit": "°C", "value": 100, "type": "number", "min": 0, "max": 140, "step": 1},
          {"id": "purge.holdSeconds", "label": "Выдержка продувки", "unit": "с", "value": 30, "type": "number", "min": 0, "max": 3600, "step": 1}
        ]
      },
      {
        "title": "Безопасность",
        "fields": [
          {"id": "safety.maxTemperatureC", "label": "Максимум температуры", "unit": "°C", "value": 140, "type": "number", "min": 0, "max": 200, "step": 1}
        ]
      }
    ]
  },
  "wifi": {
    "title": "WiFi (демо)",
    "hint": "Сеть не подключена: введите нейтральное имя только для проверки формы",
    "fields": [
      {"id": "wifiSsid", "label": "SSID", "type": "text", "value": ""},
      {"id": "wifiPass", "label": "Пароль", "type": "password", "value": ""}
    ]
  },
  "bench": {
    "title": "Стендовый режим",
    "hint": "Виртуальный датчик температуры NTC; реальное оборудование не задействовано",
    "sensors": [
      {"id": "temp", "label": "Температура NTC (демо)", "kind": "NTC · демо", "unit": "°C", "start": 24.5, "step": 0.5, "min": -40, "max": 200}
    ]
  },
  "status": {
    "title": "Параметры",
    "table": {
      "rows": [
        {"label": "Температура", "tag": "temperature", "unit": "°C", "decimals": 1, "norm": "демо-значение", "status": "норма", "tone": "ok"},
        {"label": "Давление", "tag": "pressure", "unit": "бар", "decimals": 1, "norm": "демо-значение", "status": "норма", "tone": "ok"},
        {"label": "Уставка", "tag": "setpoint", "unit": "°C", "decimals": 1, "norm": "задана", "status": "—", "tone": "muted"},
        {"label": "Этап", "tag": "stage", "norm": "демо-процесс", "status": "процесс", "tone": "muted"}
      ]
    }
  }
}
""";
}

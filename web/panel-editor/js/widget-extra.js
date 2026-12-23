/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Редакторы полей для виджетов, перенесённых из SiaWidgetInspector.
// Значения по умолчанию взяты из widget.json (params/demo), размеры — из sizes.tablet или разумный fallback.
/* eslint-disable */
export const WIDGET_TYPES_EXTRA = {
  "car_shift": {
    "name": "Лампы переключения",
    "dir": "widgets/car_shift",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "value": 0,
      "bind": "rpm",
      "mode": "",
      "modeBind": "driveMode",
      "lamps": 8,
      "redLamps": 2,
      "rpmStart": 2500,
      "rpmEnd": 7000,
      "rpmScale": 1,
      "quietModes": "off,eco,comfort,normal,park,reverse,neutral,p,r,n"
    },
    "schema": [
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "mode",
        "label": "mode",
        "type": "text"
      },
      {
        "key": "modeBind",
        "label": "modeBind",
        "type": "text"
      },
      {
        "key": "lamps",
        "label": "lamps",
        "type": "number"
      },
      {
        "key": "redLamps",
        "label": "redLamps",
        "type": "number"
      },
      {
        "key": "rpmStart",
        "label": "rpmStart",
        "type": "number"
      },
      {
        "key": "rpmEnd",
        "label": "rpmEnd",
        "type": "number"
      },
      {
        "key": "rpmScale",
        "label": "rpmScale",
        "type": "number"
      },
      {
        "key": "quietModes",
        "label": "quietModes",
        "type": "text"
      }
    ]
  },
  "car_signals": {
    "name": "Поворотники",
    "dir": "widgets/car_signals",
    "defaultSize": {
      "w": 150,
      "h": 92
    },
    "defaultProps": {
      "leftSignal": false,
      "rightSignal": false,
      "leftBind": "leftSignal",
      "rightBind": "rightSignal"
    },
    "schema": [
      {
        "key": "leftSignal",
        "label": "leftSignal",
        "type": "boolean"
      },
      {
        "key": "rightSignal",
        "label": "rightSignal",
        "type": "boolean"
      },
      {
        "key": "leftBind",
        "label": "leftBind",
        "type": "text"
      },
      {
        "key": "rightBind",
        "label": "rightBind",
        "type": "text"
      }
    ]
  },
  "car_warns": {
    "name": "Контрольные лампы",
    "dir": "widgets/car_warns",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "labels": [
        "ABS",
        "OIL",
        "BAT",
        "TEMP",
        "DOOR",
        "ESP"
      ],
      "warnAbs": false,
      "warnOil": false,
      "warnBat": false,
      "warnTemp": false,
      "warnDoor": false,
      "warnEsp": false,
      "absBind": "warnAbs",
      "oilBind": "warnOil",
      "batBind": "warnBat",
      "tempBind": "warnTemp",
      "doorBind": "warnDoor",
      "espBind": "warnEsp"
    },
    "schema": [
      {
        "key": "warnAbs",
        "label": "warnAbs",
        "type": "boolean"
      },
      {
        "key": "warnOil",
        "label": "warnOil",
        "type": "boolean"
      },
      {
        "key": "warnBat",
        "label": "warnBat",
        "type": "boolean"
      },
      {
        "key": "warnTemp",
        "label": "warnTemp",
        "type": "boolean"
      },
      {
        "key": "warnDoor",
        "label": "warnDoor",
        "type": "boolean"
      },
      {
        "key": "warnEsp",
        "label": "warnEsp",
        "type": "boolean"
      },
      {
        "key": "absBind",
        "label": "absBind",
        "type": "text"
      },
      {
        "key": "oilBind",
        "label": "oilBind",
        "type": "text"
      },
      {
        "key": "batBind",
        "label": "batBind",
        "type": "text"
      },
      {
        "key": "tempBind",
        "label": "tempBind",
        "type": "text"
      },
      {
        "key": "doorBind",
        "label": "doorBind",
        "type": "text"
      },
      {
        "key": "espBind",
        "label": "espBind",
        "type": "text"
      }
    ]
  },
  "car_media": {
    "name": "Медиацентр",
    "dir": "widgets/car_media",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "МЕДИАЦЕНТР",
      "bind": "track",
      "playBind": "play",
      "volumeBind": "volume",
      "artistBind": "artist",
      "track": "—",
      "artist": "",
      "play": false,
      "volume": 0,
      "volumeMax": 100,
      "volumeUnit": "%",
      "volumeDigits": 0,
      "bars": 12,
      "prevKey": "mediaPrev",
      "nextKey": "mediaNext",
      "playKey": "play",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "playBind",
        "label": "playBind",
        "type": "text"
      },
      {
        "key": "volumeBind",
        "label": "volumeBind",
        "type": "text"
      },
      {
        "key": "artistBind",
        "label": "artistBind",
        "type": "text"
      },
      {
        "key": "track",
        "label": "track",
        "type": "text"
      },
      {
        "key": "artist",
        "label": "artist",
        "type": "text"
      },
      {
        "key": "play",
        "label": "play",
        "type": "boolean"
      },
      {
        "key": "volume",
        "label": "volume",
        "type": "number"
      },
      {
        "key": "volumeMax",
        "label": "volumeMax",
        "type": "number"
      },
      {
        "key": "volumeUnit",
        "label": "volumeUnit",
        "type": "text"
      },
      {
        "key": "volumeDigits",
        "label": "volumeDigits",
        "type": "number"
      },
      {
        "key": "bars",
        "label": "bars",
        "type": "number"
      },
      {
        "key": "prevKey",
        "label": "prevKey",
        "type": "text"
      },
      {
        "key": "nextKey",
        "label": "nextKey",
        "type": "text"
      },
      {
        "key": "playKey",
        "label": "playKey",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "car_bigspd": {
    "name": "Крупная цифровая скорость",
    "dir": "widgets/car_bigspd",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "",
      "value": 0,
      "bind": "speed",
      "unit": "км/ч",
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "car_gear": {
    "name": "Передача P R N D",
    "dir": "widgets/car_gear",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "value": "",
      "bind": "gear",
      "labels": [
        "P",
        "R",
        "N",
        "D"
      ]
    },
    "schema": [
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "car_rpm": {
    "name": "Тахометр (стрелочный)",
    "dir": "widgets/car_rpm",
    "defaultSize": {
      "w": 200,
      "h": 184
    },
    "defaultProps": {
      "title": "ТАХОМЕТР",
      "label": "ТАХОМЕТР · об/мин ×1000",
      "value": 0,
      "bind": "rpm",
      "unit": "об/мин",
      "min": 0,
      "max": 8000,
      "decimals": 0,
      "major": 8,
      "tickDivisor": 1000,
      "redFrom": 6500,
      "numbers": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "label",
        "label": "Подпись",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "major",
        "label": "major",
        "type": "number"
      },
      {
        "key": "tickDivisor",
        "label": "tickDivisor",
        "type": "number"
      },
      {
        "key": "redFrom",
        "label": "redFrom",
        "type": "number"
      },
      {
        "key": "numbers",
        "label": "numbers",
        "type": "boolean"
      }
    ]
  },
  "car_sensor": {
    "name": "Датчик-полоса (топливо/охлажд./АКБ)",
    "dir": "widgets/car_sensor",
    "defaultSize": {
      "w": 200,
      "h": 138
    },
    "defaultProps": {
      "header": "ДАТЧИКИ АВТО",
      "fuelTitle": "ТОПЛИВО",
      "fuelBind": "fuel",
      "fuelUnit": "%",
      "fuelMin": 0,
      "fuelMax": 100,
      "fuelDecimals": 0,
      "fuelWarnLow": 15,
      "fuelAlarmLow": 8,
      "fuelWarnHigh": null,
      "fuelAlarmHigh": null,
      "coolantTitle": "ОХЛАЖД.",
      "coolantBind": "coolant",
      "coolantUnit": "°C",
      "coolantMin": 0,
      "coolantMax": 120,
      "coolantDecimals": 0,
      "coolantWarnLow": null,
      "coolantAlarmLow": null,
      "coolantWarnHigh": 102,
      "coolantAlarmHigh": 114,
      "batteryTitle": "АКБ",
      "batteryBind": "battery",
      "batteryUnit": "В",
      "batteryMin": 10,
      "batteryMax": 16,
      "batteryDecimals": 1,
      "batteryWarnLow": 12,
      "batteryAlarmLow": 11.5,
      "batteryWarnHigh": null,
      "batteryAlarmHigh": null
    },
    "schema": [
      {
        "key": "header",
        "label": "header",
        "type": "text"
      },
      {
        "key": "fuelTitle",
        "label": "fuelTitle",
        "type": "text"
      },
      {
        "key": "fuelBind",
        "label": "fuelBind",
        "type": "text"
      },
      {
        "key": "fuelUnit",
        "label": "fuelUnit",
        "type": "text"
      },
      {
        "key": "fuelMin",
        "label": "fuelMin",
        "type": "number"
      },
      {
        "key": "fuelMax",
        "label": "fuelMax",
        "type": "number"
      },
      {
        "key": "fuelDecimals",
        "label": "fuelDecimals",
        "type": "number"
      },
      {
        "key": "fuelWarnLow",
        "label": "fuelWarnLow",
        "type": "number"
      },
      {
        "key": "fuelAlarmLow",
        "label": "fuelAlarmLow",
        "type": "number"
      },
      {
        "key": "coolantTitle",
        "label": "coolantTitle",
        "type": "text"
      },
      {
        "key": "coolantBind",
        "label": "coolantBind",
        "type": "text"
      },
      {
        "key": "coolantUnit",
        "label": "coolantUnit",
        "type": "text"
      },
      {
        "key": "coolantMin",
        "label": "coolantMin",
        "type": "number"
      },
      {
        "key": "coolantMax",
        "label": "coolantMax",
        "type": "number"
      },
      {
        "key": "coolantDecimals",
        "label": "coolantDecimals",
        "type": "number"
      },
      {
        "key": "coolantWarnHigh",
        "label": "coolantWarnHigh",
        "type": "number"
      },
      {
        "key": "coolantAlarmHigh",
        "label": "coolantAlarmHigh",
        "type": "number"
      },
      {
        "key": "batteryTitle",
        "label": "batteryTitle",
        "type": "text"
      },
      {
        "key": "batteryBind",
        "label": "batteryBind",
        "type": "text"
      },
      {
        "key": "batteryUnit",
        "label": "batteryUnit",
        "type": "text"
      },
      {
        "key": "batteryMin",
        "label": "batteryMin",
        "type": "number"
      },
      {
        "key": "batteryMax",
        "label": "batteryMax",
        "type": "number"
      },
      {
        "key": "batteryDecimals",
        "label": "batteryDecimals",
        "type": "number"
      },
      {
        "key": "batteryWarnLow",
        "label": "batteryWarnLow",
        "type": "number"
      },
      {
        "key": "batteryAlarmLow",
        "label": "batteryAlarmLow",
        "type": "number",
        "step": 0.1
      }
    ]
  },
  "car_speed": {
    "name": "Спидометр (стрелочный)",
    "dir": "widgets/car_speed",
    "defaultSize": {
      "w": 200,
      "h": 184
    },
    "defaultProps": {
      "title": "СПИДОМЕТР",
      "label": "СПИДОМЕТР · км/ч",
      "value": 0,
      "bind": "speed",
      "unit": "км/ч",
      "min": 0,
      "max": 220,
      "decimals": 0,
      "major": 11,
      "tickDivisor": 1,
      "redFrom": null,
      "numbers": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "label",
        "label": "Подпись",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "major",
        "label": "major",
        "type": "number"
      },
      {
        "key": "tickDivisor",
        "label": "tickDivisor",
        "type": "number"
      },
      {
        "key": "numbers",
        "label": "numbers",
        "type": "boolean"
      }
    ]
  },
  "program_list": {
    "name": "Программы (пресеты)",
    "dir": "widgets/program_list",
    "defaultSize": {
      "w": 300,
      "h": 230
    },
    "defaultProps": {
      "title": "Программы",
      "note": "10 программ",
      "active": "p3",
      "source": "auto",
      "bind": "activePreset",
      "action": "selectPreset",
      "targetKey": "programNo",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "note",
        "label": "note",
        "type": "text"
      },
      {
        "key": "active",
        "label": "active",
        "type": "text"
      },
      {
        "key": "source",
        "label": "source",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "program_progress": {
    "name": "Программа (прогресс)",
    "dir": "widgets/program_progress",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "label": "P3 · Стандарт 121/40",
      "value": 0,
      "decimals": 0,
      "showBar": true,
      "card": true,
      "background": true,
      "bind": "progress",
      "labelBind": "programLabel"
    },
    "schema": [
      {
        "key": "label",
        "label": "Подпись",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "showBar",
        "label": "showBar",
        "type": "boolean"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "labelBind",
        "label": "labelBind",
        "type": "text"
      }
    ]
  },
  "progress": {
    "name": "Прогресс-бар",
    "dir": "widgets/progress",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Программа",
      "value": 47,
      "unit": "%",
      "min": 0,
      "max": 100,
      "decimals": 0,
      "warnHigh": null,
      "alarmHigh": null,
      "surface": "card",
      "accent": "auto",
      "hint": "ожидание",
      "bind": "progress"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "surface",
        "label": "Фон",
        "type": "text"
      },
      {
        "key": "accent",
        "label": "Акцент",
        "type": "text"
      },
      {
        "key": "hint",
        "label": "hint",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "clock": {
    "name": "Цифровые часы",
    "dir": "widgets/clock",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "format": "HH:MM:SS",
      "title": "Время",
      "bind": "time",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "format",
        "label": "format",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "segclock": {
    "name": "7 сег Часы секунды большие",
    "dir": "widgets/segclock",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "format": "HH:MM:SS",
      "seconds": "auto",
      "blink": true,
      "color": "#ffd166",
      "title": "Часы (секунды большие)",
      "bind": "time",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "format",
        "label": "format",
        "type": "text"
      },
      {
        "key": "seconds",
        "label": "seconds",
        "type": "text"
      },
      {
        "key": "blink",
        "label": "blink",
        "type": "boolean"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "segclock_full": {
    "name": "7 сег Часы (полные)",
    "dir": "widgets/segclock_full",
    "defaultSize": {
      "w": 400,
      "h": 230
    },
    "defaultProps": {
      "title": "Часы 7-сег (полные)",
      "format": "24h",
      "seconds": true,
      "seconds_small": false,
      "blink": true,
      "theme": "amber",
      "show_date": true,
      "show_stats": true,
      "bind": "time",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "format",
        "label": "format",
        "type": "text"
      },
      {
        "key": "seconds",
        "label": "seconds",
        "type": "boolean"
      },
      {
        "key": "seconds_small",
        "label": "seconds_small",
        "type": "boolean"
      },
      {
        "key": "blink",
        "label": "blink",
        "type": "boolean"
      },
      {
        "key": "theme",
        "label": "theme",
        "type": "text"
      },
      {
        "key": "show_date",
        "label": "show_date",
        "type": "boolean"
      },
      {
        "key": "show_stats",
        "label": "show_stats",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "stage_timeline": {
    "name": "Этапы процесса",
    "dir": "widgets/stage_timeline",
    "defaultSize": {
      "w": 400,
      "h": 92
    },
    "defaultProps": {
      "stages": "Ожидание|Продувка|Нагрев|Стерилизация|Готово",
      "ids": "",
      "current": "0",
      "fault": false,
      "wrap": false,
      "card": true,
      "background": true,
      "bind": "stage"
    },
    "schema": [
      {
        "key": "stages",
        "label": "stages",
        "type": "text"
      },
      {
        "key": "ids",
        "label": "ids",
        "type": "text"
      },
      {
        "key": "current",
        "label": "current",
        "type": "text"
      },
      {
        "key": "fault",
        "label": "fault",
        "type": "boolean"
      },
      {
        "key": "wrap",
        "label": "wrap",
        "type": "boolean"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "steps": {
    "name": "Шаги программы",
    "dir": "widgets/steps",
    "defaultSize": {
      "w": 300,
      "h": 184
    },
    "defaultProps": {
      "title": "Шаги программы",
      "current": 2,
      "bind": "stage",
      "source": "auto",
      "action": "",
      "targetKey": "stepNo",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "current",
        "label": "current",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "source",
        "label": "source",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "gen_terminal": {
    "name": "Терминал (лог)",
    "dir": "widgets/gen_terminal",
    "defaultSize": {
      "w": 300,
      "h": 184
    },
    "defaultProps": {
      "title": "Терминал",
      "limit": 200,
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "limit",
        "label": "limit",
        "type": "number"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "hmi_log": {
    "name": "Журнал (события)",
    "dir": "widgets/hmi_log",
    "defaultSize": {
      "w": 300,
      "h": 184
    },
    "defaultProps": {
      "title": "Журнал",
      "note": "последние 6",
      "limit": 6,
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "note",
        "label": "note",
        "type": "text"
      },
      {
        "key": "limit",
        "label": "limit",
        "type": "number"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "hmi_wifi": {
    "name": "WiFi (состояние)",
    "dir": "widgets/hmi_wifi",
    "defaultSize": {
      "w": 200,
      "h": 184
    },
    "defaultProps": {
      "title": "WiFi",
      "note": "",
      "card": true,
      "background": true,
      "sensitive": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "note",
        "label": "note",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "sensitive",
        "label": "Скрывать в режиме скриншота",
        "type": "boolean"
      }
    ]
  },
  "hmi_params": {
    "name": "Параметры (таблица)",
    "dir": "widgets/hmi_params",
    "defaultSize": {
      "w": 350,
      "h": 230
    },
    "defaultProps": {
      "title": "Параметры",
      "source": "IR · live",
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "source",
        "label": "source",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "list": {
    "name": "Список",
    "dir": "widgets/list",
    "defaultSize": {
      "w": 350,
      "h": 230
    },
    "defaultProps": {
      "title": "Программы",
      "source": "presets",
      "columns": [
        {
          "key": "name",
          "label": "Название"
        },
        {
          "key": "temperatureText",
          "label": "Температура"
        },
        {
          "key": "durationText",
          "label": "Время"
        },
        {
          "key": "active",
          "label": "Выбрана"
        }
      ],
      "actions": [],
      "rowActions": [],
      "rowAction": "selectPreset",
      "limit": 0,
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "source",
        "label": "source",
        "type": "text"
      },
      {
        "key": "rowAction",
        "label": "rowAction",
        "type": "text"
      },
      {
        "key": "limit",
        "label": "limit",
        "type": "number"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "form": {
    "name": "Форма",
    "dir": "widgets/form",
    "defaultSize": {
      "w": 350,
      "h": 276
    },
    "defaultProps": {
      "title": "Форма",
      "note": "",
      "source": "settings",
      "fields": [
        {
          "name": "filter.alpha",
          "label": "Фильтр α",
          "type": "number",
          "value": "0.25",
          "min": 0.01,
          "max": 1,
          "step": 0.01
        },
        {
          "name": "hysteresis.lowerOffsetC",
          "label": "Гистерезис: нижний, °C",
          "type": "number",
          "value": "1",
          "half": true,
          "min": 0,
          "max": 50,
          "step": 0.5
        },
        {
          "name": "hysteresis.upperOffsetC",
          "label": "Гистерезис: верхний, °C",
          "type": "number",
          "value": "1",
          "half": true,
          "min": 0,
          "max": 50,
          "step": 0.5
        },
        {
          "name": "purge.targetC",
          "label": "Продувка до, °C",
          "type": "number",
          "value": "100",
          "half": true,
          "min": 0,
          "max": 140,
          "step": 1
        },
        {
          "name": "purge.holdSeconds",
          "label": "Выдержка продувки, с",
          "type": "number",
          "value": "30",
          "half": true,
          "min": 0,
          "max": 3600,
          "step": 1
        },
        {
          "name": "safety.maxTemperatureC",
          "label": "Максимум температуры, °C",
          "type": "number",
          "value": "140",
          "min": 0,
          "max": 200,
          "step": 1
        }
      ],
      "submit": {
        "label": "Сохранить",
        "action": "settings.save",
        "cancel": {
          "label": "Отмена"
        }
      },
      "card": true,
      "background": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "note",
        "label": "note",
        "type": "text"
      },
      {
        "key": "source",
        "label": "source",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "hmi_settings": {
    "name": "Настройки (поля)",
    "dir": "widgets/hmi_settings",
    "defaultSize": {
      "w": 350,
      "h": 276
    },
    "defaultProps": {
      "title": "Настройки",
      "note": "сохраняются в HMI",
      "card": true,
      "background": true,
      "groups": [
        {
          "title": "Регулирование",
          "fields": [
            {
              "id": "filter.alpha",
              "label": "Фильтр α",
              "unit": "",
              "value": 0.25,
              "type": "number",
              "min": 0.01,
              "max": 1,
              "step": 0.01
            },
            {
              "id": "hysteresis.lowerOffsetC",
              "label": "Гистерезис: нижний",
              "unit": "°C",
              "value": 1,
              "type": "number",
              "min": 0,
              "max": 50,
              "step": 0.5
            },
            {
              "id": "hysteresis.upperOffsetC",
              "label": "Гистерезис: верхний",
              "unit": "°C",
              "value": 1,
              "type": "number",
              "min": 0,
              "max": 50,
              "step": 0.5
            },
            {
              "id": "relay.pulseOnMs",
              "label": "Импульс: включение",
              "unit": "мс",
              "value": 400,
              "type": "number",
              "min": 100,
              "max": 10000,
              "step": 100
            },
            {
              "id": "relay.pulseOffMs",
              "label": "Импульс: пауза",
              "unit": "мс",
              "value": 600,
              "type": "number",
              "min": 100,
              "max": 10000,
              "step": 100
            },
            {
              "id": "calibration.offsetC",
              "label": "Калибровка",
              "unit": "°C",
              "value": 0,
              "type": "number",
              "min": -10,
              "max": 10,
              "step": 0.1
            }
          ]
        },
        {
          "title": "Продувка",
          "fields": [
            {
              "id": "purge.targetC",
              "label": "Продувка до",
              "unit": "°C",
              "value": 100,
              "type": "number",
              "min": 0,
              "max": 140,
              "step": 1
            },
            {
              "id": "purge.holdSeconds",
              "label": "Выдержка продувки",
              "unit": "с",
              "value": 30,
              "type": "number",
              "min": 0,
              "max": 3600,
              "step": 1
            }
          ]
        },
        {
          "title": "Безопасность",
          "fields": [
            {
              "id": "safety.maxTemperatureC",
              "label": "Максимум температуры",
              "unit": "°C",
              "value": 140,
              "type": "number",
              "min": 0,
              "max": 200,
              "step": 1
            }
          ]
        }
      ]
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "note",
        "label": "note",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      }
    ]
  },
  "alarm": {
    "name": "Авария (звонок)",
    "dir": "widgets/alarm",
    "defaultSize": {
      "w": 150,
      "h": 92
    },
    "defaultProps": {
      "title": "Авария",
      "bind": "",
      "active": false,
      "ackKey": "",
      "color": "#ef4444"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "active",
        "label": "active",
        "type": "boolean"
      },
      {
        "key": "ackKey",
        "label": "ackKey",
        "type": "text"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      }
    ]
  },
  "siren": {
    "name": "Сирена",
    "dir": "widgets/siren",
    "defaultSize": {
      "w": 150,
      "h": 92
    },
    "defaultProps": {
      "title": "Сирена",
      "bind": "",
      "active": false,
      "color": "#f59e0b"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "active",
        "label": "active",
        "type": "boolean"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      }
    ]
  },
  "gen_ledrow": {
    "name": "Ряд светодиодов",
    "dir": "widgets/gen_ledrow",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "Индикация",
      "bind": "",
      "value": 0,
      "count": 8,
      "colorOn": "#7ee0a1",
      "colorOff": "#22304f"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "count",
        "label": "count",
        "type": "number"
      },
      {
        "key": "colorOn",
        "label": "colorOn",
        "type": "text"
      },
      {
        "key": "colorOff",
        "label": "colorOff",
        "type": "text"
      }
    ]
  },
  "lamp": {
    "name": "Лампа",
    "dir": "widgets/lamp",
    "defaultSize": {
      "w": 100,
      "h": 92
    },
    "defaultProps": {
      "title": "Лампа",
      "bind": "",
      "value": false,
      "colorOn": "#34d399",
      "colorOff": "#334155"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "boolean"
      },
      {
        "key": "colorOn",
        "label": "colorOn",
        "type": "text"
      },
      {
        "key": "colorOff",
        "label": "colorOff",
        "type": "text"
      }
    ]
  },
  "lamps": {
    "name": "Лампы (набор)",
    "dir": "widgets/lamps",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Лампы",
      "bind": "",
      "value": 0,
      "count": 4,
      "labels": "",
      "colorOn": "#34d399",
      "colorOff": "#334155"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "count",
        "label": "count",
        "type": "number"
      },
      {
        "key": "labels",
        "label": "labels",
        "type": "text"
      },
      {
        "key": "colorOn",
        "label": "colorOn",
        "type": "text"
      },
      {
        "key": "colorOff",
        "label": "colorOff",
        "type": "text"
      }
    ]
  },
  "lamps_row": {
    "name": "Ряд ламп (светофор)",
    "dir": "widgets/lamps_row",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Светофор",
      "bind": "",
      "value": 0,
      "labels": "",
      "colors": "#ef4444,#eab308,#22c55e"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "labels",
        "label": "labels",
        "type": "text"
      },
      {
        "key": "colors",
        "label": "colors",
        "type": "text"
      }
    ]
  },
  "status": {
    "name": "Состояние (статус)",
    "dir": "widgets/status",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Состояние",
      "bind": "",
      "value": "",
      "tone": "auto"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "tone",
        "label": "tone",
        "type": "text"
      }
    ]
  },
  "status_line": {
    "name": "Строка состояния",
    "dir": "widgets/status_line",
    "defaultSize": {
      "w": 400,
      "h": 92
    },
    "defaultProps": {
      "text": "",
      "tone": "auto",
      "dot": true,
      "align": "left",
      "wrap": false,
      "card": true,
      "background": true,
      "bind": "",
      "bindTone": ""
    },
    "schema": [
      {
        "key": "text",
        "label": "Текст",
        "type": "text"
      },
      {
        "key": "tone",
        "label": "tone",
        "type": "text"
      },
      {
        "key": "dot",
        "label": "dot",
        "type": "boolean"
      },
      {
        "key": "align",
        "label": "align",
        "type": "text"
      },
      {
        "key": "wrap",
        "label": "wrap",
        "type": "boolean"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "bindTone",
        "label": "bindTone",
        "type": "text"
      }
    ]
  },
  "gen_matrix": {
    "name": "Матрица ячеек",
    "dir": "widgets/gen_matrix",
    "defaultSize": {
      "w": 150,
      "h": 138
    },
    "defaultProps": {
      "title": "Матрица",
      "bind": "",
      "value": "",
      "cols": 8,
      "rows": 8,
      "colorOn": "#7ee0a1",
      "colorOff": "#18233d",
      "scroll": true,
      "speed": 180
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "cols",
        "label": "cols",
        "type": "number"
      },
      {
        "key": "rows",
        "label": "rows",
        "type": "number"
      },
      {
        "key": "colorOn",
        "label": "colorOn",
        "type": "text"
      },
      {
        "key": "colorOff",
        "label": "colorOff",
        "type": "text"
      },
      {
        "key": "scroll",
        "label": "scroll",
        "type": "boolean"
      },
      {
        "key": "speed",
        "label": "speed",
        "type": "number"
      }
    ]
  },
  "gen_seg7": {
    "name": "Цифровое табло 7-сег",
    "dir": "widgets/gen_seg7",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Счётчик",
      "bind": "",
      "value": "",
      "digits": 4,
      "unit": "",
      "color": "#ff8b5a",
      "decimals": 0,
      "pad": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "digits",
        "label": "digits",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "pad",
        "label": "pad",
        "type": "boolean"
      }
    ]
  },
  "lcd16": {
    "name": "LCD 16×2",
    "dir": "widgets/lcd16",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "",
      "bind": "",
      "bind2": "",
      "line1": "",
      "line2": "",
      "text": "",
      "color": "#7ee0a1"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "bind2",
        "label": "bind2",
        "type": "text"
      },
      {
        "key": "line1",
        "label": "line1",
        "type": "text"
      },
      {
        "key": "line2",
        "label": "line2",
        "type": "text"
      },
      {
        "key": "text",
        "label": "Текст",
        "type": "text"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      }
    ]
  },
  "segdigits": {
    "name": "7 сег Счётчик шт",
    "dir": "widgets/segdigits",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Счётчик",
      "bind": "",
      "value": "",
      "digits": 4,
      "unit": "шт",
      "color": "#ffd166",
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "digits",
        "label": "digits",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "heater": {
    "name": "Нагреватель (ТЭН/реле)",
    "dir": "widgets/heater",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "ТЭН",
      "bind": "heater",
      "unit": "",
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "motor": {
    "name": "Двигатель",
    "dir": "widgets/motor",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Двигатель M1",
      "bind": "motor",
      "unit": "",
      "decimals": 0,
      "spinSec": 2.4
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "spinSec",
        "label": "spinSec",
        "type": "number",
        "step": 0.1
      }
    ]
  },
  "pump": {
    "name": "Насос",
    "dir": "widgets/pump",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Насос P1",
      "bind": "pump",
      "unit": "",
      "decimals": 0,
      "spinSec": 1.8
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "spinSec",
        "label": "spinSec",
        "type": "number",
        "step": 0.1
      }
    ]
  },
  "valve": {
    "name": "Клапан",
    "dir": "widgets/valve",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Клапан V1",
      "bind": "valve",
      "unit": "%",
      "decimals": 0,
      "min": 0,
      "max": 100
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      }
    ]
  },
  "web_header": {
    "name": "Веб-шапка",
    "dir": "widgets/web_header",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Пульт",
      "status": "",
      "alarm": false,
      "showClock": true,
      "showModes": true,
      "showSim": true,
      "bind": "",
      "targetKey": ""
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "status",
        "label": "status",
        "type": "text"
      },
      {
        "key": "alarm",
        "label": "alarm",
        "type": "boolean"
      },
      {
        "key": "showClock",
        "label": "showClock",
        "type": "boolean"
      },
      {
        "key": "showModes",
        "label": "showModes",
        "type": "boolean"
      },
      {
        "key": "showSim",
        "label": "showSim",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      }
    ]
  },
  "divider": {
    "name": "Черта (разделитель)",
    "dir": "widgets/divider",
    "defaultSize": {
      "w": 600,
      "h": 46
    },
    "defaultProps": {
      "thickness": 2,
      "color": "#2b3d61",
      "width": "100%",
      "align": "center"
    },
    "schema": [
      {
        "key": "thickness",
        "label": "thickness",
        "type": "number"
      },
      {
        "key": "color",
        "label": "Цвет",
        "type": "text"
      },
      {
        "key": "width",
        "label": "width",
        "type": "text"
      },
      {
        "key": "align",
        "label": "align",
        "type": "text"
      }
    ]
  },
  "row": {
    "name": "Ряд",
    "dir": "widgets/row",
    "defaultSize": {
      "w": 600,
      "h": 92
    },
    "defaultProps": {
      "items": [
        {
          "type": "button",
          "title": "A1",
          "action": "a1"
        },
        {
          "type": "button",
          "title": "A2",
          "action": "a2"
        }
      ],
      "gap": 10,
      "wrap": true,
      "justify": "start"
    },
    "schema": [
      {
        "key": "gap",
        "label": "gap",
        "type": "number"
      },
      {
        "key": "wrap",
        "label": "wrap",
        "type": "boolean"
      },
      {
        "key": "justify",
        "label": "justify",
        "type": "text"
      }
    ]
  },
  "text": {
    "name": "Текст / заголовок",
    "dir": "widgets/text",
    "defaultSize": {
      "w": 300,
      "h": 46
    },
    "defaultProps": {
      "text": "Линия №1",
      "bind": "",
      "size": "md",
      "tone": "normal",
      "align": "left"
    },
    "schema": [
      {
        "key": "text",
        "label": "Текст",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "size",
        "label": "size",
        "type": "text"
      },
      {
        "key": "tone",
        "label": "tone",
        "type": "text"
      },
      {
        "key": "align",
        "label": "align",
        "type": "text"
      }
    ]
  },
  "text_card": {
    "name": "Текст (плашка)",
    "dir": "widgets/text_card",
    "defaultSize": {
      "w": 150,
      "h": 92
    },
    "defaultProps": {
      "text": "Ожидание",
      "orientation": "vertical",
      "card": true,
      "background": true,
      "tone": "normal",
      "bind": ""
    },
    "schema": [
      {
        "key": "text",
        "label": "Текст",
        "type": "text"
      },
      {
        "key": "orientation",
        "label": "orientation",
        "type": "text"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "tone",
        "label": "tone",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "bars": {
    "name": "Столбчатая диаграмма",
    "dir": "widgets/bars",
    "defaultSize": {
      "w": 300,
      "h": 138
    },
    "defaultProps": {
      "title": "Смена",
      "labels": [
        "Работа",
        "Простой",
        "Авария"
      ],
      "colors": [
        "#22c55e",
        "#f59e0b",
        "#ef4444"
      ],
      "unit": "",
      "min": 0,
      "max": null,
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "gen_chart": {
    "name": "Столбики (чарт)",
    "dir": "widgets/gen_chart",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Нагрузка",
      "unit": "",
      "min": 0,
      "max": null,
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "gen_scope": {
    "name": "Осциллограф",
    "dir": "widgets/gen_scope",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Сигнал",
      "min": null,
      "max": null
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "gen_spectrum": {
    "name": "Спектр",
    "dir": "widgets/gen_spectrum",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Спектр",
      "max": null
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "trend": {
    "name": "График (тренд)",
    "dir": "widgets/trend",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Тренд температуры",
      "unit": "°C",
      "min": 0,
      "max": 100,
      "decimals": 1
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "pressure": {
    "name": "Датчик давления (манометр)",
    "dir": "widgets/pressure",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Давление",
      "unit": "бар",
      "min": 0,
      "max": 10,
      "decimals": 1
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "pressure_dual": {
    "name": "Манометр (вакуум двойная шкала)",
    "dir": "widgets/pressure_dual",
    "defaultSize": {
      "w": 300,
      "h": 368
    },
    "defaultProps": {
      "title": "ВАКУУМ / ДАВЛЕНИЕ",
      "model": "VG-250",
      "unit": "бар",
      "unit2": "МПа",
      "min": -1,
      "max": 9,
      "warnHigh": 7.5,
      "decimals": 1,
      "face": "SIA · VG-250",
      "label": "−1 … 9 бар · внутренняя шкала МПа"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "model",
        "label": "model",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "unit2",
        "label": "Дополнительная единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "warnHigh",
        "label": "Порог предупреждения",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "face",
        "label": "face",
        "type": "text"
      },
      {
        "key": "label",
        "label": "Подпись",
        "type": "text"
      }
    ]
  },
  "value": {
    "name": "Значение",
    "dir": "widgets/value",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Влажность",
      "unit": "%",
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "temperature": {
    "name": "Датчик температуры (термометр)",
    "dir": "widgets/temperature",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Температура",
      "unit": "°C",
      "min": 0,
      "max": 140,
      "decimals": 1,
      "warnHigh": 125,
      "alarmHigh": 140
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "warnHigh",
        "label": "Порог предупреждения",
        "type": "number"
      },
      {
        "key": "alarmHigh",
        "label": "Порог аварии",
        "type": "number"
      }
    ]
  },
  "flow": {
    "name": "Расход",
    "dir": "widgets/flow",
    "defaultSize": {
      "w": 250,
      "h": 138
    },
    "defaultProps": {
      "title": "Расход",
      "unit": "м³/ч",
      "decimals": 1
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "level": {
    "name": "Датчик уровня",
    "dir": "widgets/level",
    "defaultSize": {
      "w": 200,
      "h": 184
    },
    "defaultProps": {
      "title": "Бак",
      "unit": "%",
      "min": 0,
      "max": 100,
      "decimals": 0
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "gauge": {
    "name": "Прибор (полоса)",
    "dir": "widgets/gauge",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "Загрузка",
      "unit": "%",
      "min": 0,
      "max": 100,
      "warnHigh": null,
      "alarmHigh": null,
      "decimals": 0,
      "surface": "card",
      "accent": "auto"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "surface",
        "label": "Фон",
        "type": "text"
      },
      {
        "key": "accent",
        "label": "Акцент",
        "type": "text"
      }
    ]
  },
  "gauge_needle": {
    "name": "Прибор стрелочный",
    "dir": "widgets/gauge_needle",
    "defaultSize": {
      "w": 300,
      "h": 230
    },
    "defaultProps": {
      "title": "Давление",
      "unit": "бар",
      "min": 0,
      "max": 10,
      "warn": 7,
      "alarm": 9,
      "decimals": 1
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "warn",
        "label": "warn",
        "type": "number"
      },
      {
        "key": "alarm",
        "label": "alarm",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      }
    ]
  },
  "button": {
    "name": "Кнопка",
    "dir": "widgets/button",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "▶ ПУСК",
      "action": "pulse",
      "targetKey": "",
      "bind": "",
      "target": "",
      "kind": "primary",
      "disabled": false,
      "confirm": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "target",
        "label": "Цель",
        "type": "text"
      },
      {
        "key": "kind",
        "label": "kind",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      },
      {
        "key": "confirm",
        "label": "confirm",
        "type": "boolean"
      }
    ]
  },
  "estop": {
    "name": "Аварийный стоп",
    "dir": "widgets/estop",
    "defaultSize": {
      "w": 400,
      "h": 138
    },
    "defaultProps": {
      "title": "⚠ АВАРИЙНЫЙ СТОП",
      "action": "stop",
      "targetKey": "",
      "bind": "",
      "tags": [],
      "confirm": true,
      "confirmMs": 4000,
      "disabled": false,
      "hint": ""
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "confirm",
        "label": "confirm",
        "type": "boolean"
      },
      {
        "key": "confirmMs",
        "label": "confirmMs",
        "type": "number"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      },
      {
        "key": "hint",
        "label": "hint",
        "type": "text"
      }
    ]
  },
  "gen_buttons": {
    "name": "Кнопки команд",
    "dir": "widgets/gen_buttons",
    "defaultSize": {
      "w": 400,
      "h": 138
    },
    "defaultProps": {
      "title": "Команды",
      "items": [
        "ПУСК",
        "СТОП",
        "СБРОС"
      ],
      "action": "pulse",
      "bind": "",
      "columns": 3,
      "confirm": false,
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "columns",
        "label": "columns",
        "type": "number"
      },
      {
        "key": "confirm",
        "label": "confirm",
        "type": "boolean"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "menu_tabs": {
    "name": "Меню",
    "dir": "widgets/menu_tabs",
    "defaultSize": {
      "w": 500,
      "h": 92
    },
    "defaultProps": {
      "items": "status:Состояние|programs:Программы|settings:Настройки|wifi:WiFi|events:Журнал",
      "current": "0",
      "compact": false,
      "card": false,
      "background": true,
      "bind": "view"
    },
    "schema": [
      {
        "key": "items",
        "label": "items",
        "type": "text"
      },
      {
        "key": "current",
        "label": "current",
        "type": "text"
      },
      {
        "key": "compact",
        "label": "compact",
        "type": "boolean"
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "gen_daynight": {
    "name": "Переключатель День/Ночь (двойной)",
    "dir": "widgets/gen_daynight",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "День / Ночь",
      "items": [
        "ДЕНЬ",
        "НОЧЬ"
      ],
      "value": 0,
      "bind": "dayNight",
      "targetKey": "",
      "action": "mode",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "gen_segments": {
    "name": "Сегментный переключатель",
    "dir": "widgets/gen_segments",
    "defaultSize": {
      "w": 400,
      "h": 92
    },
    "defaultProps": {
      "title": "Режим",
      "items": [
        "Авто",
        "Ручной",
        "Стоп"
      ],
      "value": 0,
      "bind": "mode",
      "targetKey": "",
      "action": "mode",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "switch": {
    "name": "Переключатель",
    "dir": "widgets/switch",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Нагреватель",
      "bind": "heater",
      "tag": "",
      "targetKey": "",
      "action": "toggle",
      "value": false,
      "disabled": false,
      "textOn": "ВКЛ",
      "textOff": "ВЫКЛ"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "boolean"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      },
      {
        "key": "textOn",
        "label": "textOn",
        "type": "text"
      },
      {
        "key": "textOff",
        "label": "textOff",
        "type": "text"
      }
    ]
  },
  "gen_thermostat": {
    "name": "Термостат",
    "dir": "widgets/gen_thermostat",
    "defaultSize": {
      "w": 200,
      "h": 230
    },
    "defaultProps": {
      "title": "Термостат",
      "bind": "temperature",
      "setBind": "setpoint",
      "targetKey": "",
      "cur": 24.5,
      "set": 22,
      "min": 0,
      "max": 100,
      "step": 1,
      "decimals": 1,
      "unit": "°C",
      "action": "setNumber",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "setBind",
        "label": "setBind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "cur",
        "label": "cur",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "set",
        "label": "set",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "step",
        "label": "Шаг",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "gen_joystick": {
    "name": "Джойстик",
    "dir": "widgets/gen_joystick",
    "defaultSize": {
      "w": 200,
      "h": 230
    },
    "defaultProps": {
      "title": "Стик",
      "bindX": "joy_x",
      "bindY": "joy_y",
      "x": 0,
      "y": 0,
      "decimals": 2,
      "action": "setNumber",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "bindX",
        "label": "bindX",
        "type": "text"
      },
      {
        "key": "bindY",
        "label": "bindY",
        "type": "text"
      },
      {
        "key": "x",
        "label": "x",
        "type": "number"
      },
      {
        "key": "y",
        "label": "y",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "gen_knob": {
    "name": "Круглая ручка (регулятор)",
    "dir": "widgets/gen_knob",
    "defaultSize": {
      "w": 200,
      "h": 184
    },
    "defaultProps": {
      "title": "Уставка",
      "value": 22,
      "min": 0,
      "max": 100,
      "step": 1,
      "decimals": 0,
      "unit": "°C",
      "bind": "setpoint",
      "targetKey": "",
      "action": "setNumber",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "step",
        "label": "Шаг",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "gen_stepper": {
    "name": "Счётчик (±)",
    "dir": "widgets/gen_stepper",
    "defaultSize": {
      "w": 250,
      "h": 92
    },
    "defaultProps": {
      "title": "Уставка",
      "value": 22,
      "min": 0,
      "max": 100,
      "step": 1,
      "decimals": 0,
      "unit": "°C",
      "bind": "setpoint",
      "targetKey": "",
      "action": "setNumber",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "step",
        "label": "Шаг",
        "type": "number"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "input": {
    "name": "Поле ввода",
    "dir": "widgets/input",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "Имя",
      "name": "name",
      "bind": "name",
      "targetKey": "",
      "value": "",
      "placeholder": "",
      "inputType": "text",
      "action": "set",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "name",
        "label": "name",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "placeholder",
        "label": "placeholder",
        "type": "text"
      },
      {
        "key": "inputType",
        "label": "inputType",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "select": {
    "name": "Выпадающий список",
    "dir": "widgets/select",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "Режим",
      "name": "mode",
      "bind": "mode",
      "targetKey": "",
      "options": [
        "Авто",
        "Ручной"
      ],
      "value": "Авто",
      "action": "mode",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "name",
        "label": "name",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "slider": {
    "name": "Слайдер",
    "dir": "widgets/slider",
    "defaultSize": {
      "w": 300,
      "h": 92
    },
    "defaultProps": {
      "title": "Уставка",
      "value": 22,
      "min": 0,
      "max": 100,
      "step": 1,
      "unit": "°C",
      "decimals": 0,
      "bind": "setpoint",
      "tag": "",
      "targetKey": "",
      "action": "setNumber",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "step",
        "label": "Шаг",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "disabled",
        "type": "boolean"
      }
    ]
  },
  "target_value": {
    "name": "Цель (значение)",
    "dir": "widgets/target_value",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "label": "Цель",
      "value": 22,
      "unit": "°C",
      "decimals": 0,
      "card": true,
      "background": true,
      "title": "Цель (значение)",
      "min": 0,
      "max": 100,
      "warnHigh": null,
      "alarmHigh": null,
      "surface": "card",
      "accent": "auto",
      "bind": "setpoint",
      "targetKey": "",
      "editable": false,
      "action": "setNumber"
    },
    "schema": [
      {
        "key": "label",
        "label": "Подпись",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "card",
        "label": "card",
        "type": "boolean"
      },
      {
        "key": "background",
        "label": "background",
        "type": "boolean"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "surface",
        "label": "Фон",
        "type": "text"
      },
      {
        "key": "accent",
        "label": "Акцент",
        "type": "text"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      },
      {
        "key": "targetKey",
        "label": "targetKey",
        "type": "text"
      },
      {
        "key": "editable",
        "label": "editable",
        "type": "boolean"
      },
      {
        "key": "action",
        "label": "action",
        "type": "text"
      }
    ]
  },
  "gen_core": {
    "name": "Энергоядро (реактор)",
    "dir": "widgets/gen_core",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Мощность",
      "value": 60,
      "min": 0,
      "max": 100,
      "unit": "%",
      "decimals": 0,
      "active": true,
      "intensity": 0.6,
      "speed": 1,
      "bind": "power"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "active",
        "label": "active",
        "type": "boolean"
      },
      {
        "key": "intensity",
        "label": "intensity",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "speed",
        "label": "speed",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "gen_hud": {
    "name": "HUD (вектор)",
    "dir": "widgets/gen_hud",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Перегрузка",
      "value": 1.8,
      "min": 0,
      "max": 5,
      "unit": "G",
      "decimals": 1,
      "active": true,
      "intensity": 0.7,
      "speed": 1,
      "bind": ""
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "active",
        "label": "active",
        "type": "boolean"
      },
      {
        "key": "intensity",
        "label": "intensity",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "speed",
        "label": "speed",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "gen_radar": {
    "name": "Радар (сканер)",
    "dir": "widgets/gen_radar",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "Радар",
      "value": 2,
      "min": 0,
      "max": 6,
      "unit": "",
      "decimals": 0,
      "active": true,
      "intensity": 0.7,
      "speed": 1,
      "bind": ""
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      },
      {
        "key": "decimals",
        "label": "Знаков после запятой",
        "type": "number",
        "min": 0,
        "max": 3,
        "step": 1
      },
      {
        "key": "active",
        "label": "active",
        "type": "boolean"
      },
      {
        "key": "intensity",
        "label": "intensity",
        "type": "number",
        "step": 0.1
      },
      {
        "key": "speed",
        "label": "speed",
        "type": "number"
      },
      {
        "key": "bind",
        "label": "bind",
        "type": "text"
      }
    ]
  },
  "toggle-universal": {
    "name": "Тумблер Universal",
    "dir": "widgets/toggle-universal",
    "defaultSize": {
      "w": 488,
      "h": 236
    },
    "defaultProps": {
      "title": "Тумблеры",
      "columns": 2,
      "items": [
        {
          "id": "toggle-1",
          "key": "switch_1",
          "label": "Тумблер 1",
          "value": false
        },
        {
          "id": "toggle-2",
          "key": "switch_2",
          "label": "Тумблер 2",
          "value": false
        },
        {
          "id": "toggle-3",
          "key": "switch_3",
          "label": "Тумблер 3",
          "value": false
        },
        {
          "id": "toggle-4",
          "key": "switch_4",
          "label": "Тумблер 4",
          "value": false
        }
      ],
      "colorOn": "#34D399",
      "colorOff": "auto",
      "background": true,
      "themeMode": "auto",
      "disabled": false
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "columns",
        "label": "Колонок по горизонтали",
        "type": "number",
        "min": 1,
        "max": 4,
        "step": 1
      },
      {
        "key": "items",
        "label": "Тумблеры",
        "type": "toggleItems",
        "maxItems": 16
      },
      {
        "key": "themeMode",
        "label": "Оформление и текст",
        "type": "select",
        "options": [
          {
            "value": "auto",
            "label": "Авто по теме HMI"
          },
          {
            "value": "dark",
            "label": "Тёмная карточка / светлый текст"
          },
          {
            "value": "light",
            "label": "Светлая карточка / тёмный текст"
          }
        ]
      },
      {
        "key": "background",
        "label": "Подложка карточки",
        "type": "boolean"
      },
      {
        "key": "colorOn",
        "label": "Цвет включённого",
        "type": "text"
      },
      {
        "key": "colorOff",
        "label": "Цвет выключенного (auto — по теме)",
        "type": "text"
      },
      {
        "key": "disabled",
        "label": "Заблокировать все тумблеры",
        "type": "boolean"
      }
    ]
  }
};

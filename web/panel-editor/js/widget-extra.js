/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-HMI-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Редакторы полей для виджетов, перенесённых из SiaWidgetInspector.
// Значения по умолчанию взяты из widget.json (params/demo), размеры — из sizes.tablet или разумный fallback.
/* eslint-disable */
export const WIDGET_TYPES_EXTRA = {
  "car_shift": {
    "name": "Лампы переключения",
    "dir": "widgets/car_shift",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_signals": {
    "name": "Поворотники",
    "dir": "widgets/car_signals",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_warns": {
    "name": "Контрольные лампы",
    "dir": "widgets/car_warns",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_media": {
    "name": "Медиацентр",
    "dir": "widgets/car_media",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_bigspd": {
    "name": "Крупная цифровая скорость",
    "dir": "widgets/car_bigspd",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_gear": {
    "name": "Передача P R N D",
    "dir": "widgets/car_gear",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_rpm": {
    "name": "Тахометр (стрелочный)",
    "dir": "widgets/car_rpm",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "car_sensor": {
    "name": "Датчик-полоса (топливо/охлажд./АКБ)",
    "dir": "widgets/car_sensor",
    "defaultSize": {
      "w": 200,
      "h": 92
    },
    "defaultProps": {
      "title": "ОХЛАЖД.",
      "unit": "°C",
      "min": 0,
      "max": 120,
      "warnHigh": 102,
      "alarmHigh": 114,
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
        "key": "warnHigh",
        "label": "Порог предупреждения",
        "type": "number"
      },
      {
        "key": "alarmHigh",
        "label": "Порог аварии",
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
  "car_speed": {
    "name": "Спидометр (стрелочный)",
    "dir": "widgets/car_speed",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "program_list": {
    "name": "Программы (пресеты)",
    "dir": "widgets/program_list",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Программы",
      "note": "10 программ",
      "active": "p3",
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
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "label": "P3 · Стандарт 121/40",
      "value": 0,
      "decimals": 0,
      "showBar": true,
      "card": true,
      "background": true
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
      "hint": "ожидание"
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
      }
    ]
  },
  "clock": {
    "name": "Цифровые часы",
    "dir": "widgets/clock",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "format": "HH:MM:SS",
      "title": "Время"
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
      }
    ]
  },
  "segclock": {
    "name": "7 сег Часы секунды большие",
    "dir": "widgets/segclock",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "format": "HH:MM:SS",
      "title": "Часы (секунды большие)"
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
      }
    ]
  },
  "segclock_full": {
    "name": "7 сег Часы (полные)",
    "dir": "widgets/segclock_full",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Часы 7-сег (полные)",
      "format": "24h",
      "seconds": true,
      "seconds_small": false,
      "blink": true,
      "theme": "amber",
      "show_date": true,
      "show_stats": true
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
      }
    ]
  },
  "stage_timeline": {
    "name": "Этапы процесса",
    "dir": "widgets/stage_timeline",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "stages": "Ожидание|Продувка|Нагрев|Стерилизация|Готово",
      "ids": "",
      "current": "0",
      "fault": false,
      "wrap": false,
      "card": true,
      "background": true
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
      }
    ]
  },
  "steps": {
    "name": "Шаги программы",
    "dir": "widgets/steps",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "current": 2,
      "rows": [
        {
          "desc": "Нажмите «ПУСК»",
          "name": "Ожидание"
        },
        {
          "desc": "До температуры",
          "name": "Нагрев"
        },
        {
          "desc": "Держим температуру",
          "name": "Выдержка"
        },
        {
          "desc": "Остывание",
          "name": "Завершение"
        }
      ],
      "tag": "step",
      "title": "Шаги программы"
    },
    "schema": [
      {
        "key": "current",
        "label": "current",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "gen_terminal": {
    "name": "Терминал (лог)",
    "dir": "widgets/gen_terminal",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "hmi_log": {
    "name": "Журнал (события)",
    "dir": "widgets/hmi_log",
    "defaultSize": {
      "w": 260,
      "h": 140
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
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "WiFi",
      "note": "STA · DHCP",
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
  "hmi_params": {
    "name": "Параметры (таблица)",
    "dir": "widgets/hmi_params",
    "defaultSize": {
      "w": 260,
      "h": 140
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
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "actions": [
        {
          "action": "add",
          "label": "➕"
        }
      ],
      "columns": [
        {
          "key": "name",
          "label": "Название"
        },
        {
          "key": "on",
          "label": "Вкл"
        },
        {
          "key": "hi",
          "label": "Верх"
        },
        {
          "key": "tmr",
          "label": "Таймер"
        }
      ],
      "rowActions": [
        {
          "action": "edit",
          "label": "✎"
        },
        {
          "action": "del",
          "label": "🗑"
        }
      ],
      "rows": [
        {
          "record": {
            "hi": "30,5",
            "name": "Стандартная",
            "on": "да",
            "tmr": "0:03:00"
          }
        }
      ],
      "title": "Программы"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "form": {
    "name": "Форма",
    "dir": "widgets/form",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "fields": [
        {
          "label": "Название",
          "name": "name",
          "type": "text",
          "value": "Стандартная"
        },
        {
          "label": "Включена",
          "name": "on",
          "type": "bool",
          "value": true
        },
        {
          "half": true,
          "label": "Верхний гистерезис (°C)",
          "name": "hi",
          "type": "number",
          "value": "30,5"
        },
        {
          "half": true,
          "label": "Нижний гистерезис (°C)",
          "name": "lo",
          "type": "number",
          "value": "29,5"
        },
        {
          "label": "Минуты таймера",
          "name": "tm",
          "type": "number",
          "value": 3
        }
      ],
      "submit": {
        "action": "save",
        "cancel": {
          "action": "cancel",
          "label": "Отмена"
        },
        "label": "💾 Сохранить"
      },
      "title": "Программа"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "hmi_settings": {
    "name": "Настройки (поля)",
    "dir": "widgets/hmi_settings",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Настройки",
      "note": "сохраняются в HMI",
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
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "alarm",
      "title": "Авария"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "siren": {
    "name": "Сирена",
    "dir": "widgets/siren",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "siren",
      "title": "Сирена"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "gen_ledrow": {
    "name": "Ряд светодиодов",
    "dir": "widgets/gen_ledrow",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "lamp": {
    "name": "Лампа",
    "dir": "widgets/lamp",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "pump",
      "title": "Насос"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "lamps": {
    "name": "Лампы (набор)",
    "dir": "widgets/lamps",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "pump",
      "title": "Лампы"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "lamps_row": {
    "name": "Ряд ламп (светофор)",
    "dir": "widgets/lamps_row",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "status": {
    "name": "Состояние (статус)",
    "dir": "widgets/status",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Состояние",
      "value": "РАБОТА"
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
        "type": "text"
      }
    ]
  },
  "status_line": {
    "name": "Строка состояния",
    "dir": "widgets/status_line",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "text": "Готов к пуску · Стандарт 121/40 · 121 °C · 40 мин",
      "tone": "auto",
      "dot": true,
      "align": "left",
      "wrap": false,
      "card": true,
      "background": true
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
      }
    ]
  },
  "gen_matrix": {
    "name": "Матрица ячеек",
    "dir": "widgets/gen_matrix",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_seg7": {
    "name": "Цифровое табло 7-сег",
    "dir": "widgets/gen_seg7",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "lcd16": {
    "name": "LCD 16×2",
    "dir": "widgets/lcd16",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "segdigits": {
    "name": "7 сег Счётчик шт",
    "dir": "widgets/segdigits",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "digits": 4,
      "tag": "count",
      "title": "Счётчик",
      "unit": "шт"
    },
    "schema": [
      {
        "key": "digits",
        "label": "digits",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      }
    ]
  },
  "heater": {
    "name": "Нагреватель (ТЭН/реле)",
    "dir": "widgets/heater",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "heat",
      "title": "ТЭН"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "motor": {
    "name": "Двигатель",
    "dir": "widgets/motor",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "motor",
      "title": "Двигатель M1"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "pump": {
    "name": "Насос",
    "dir": "widgets/pump",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "pump",
      "title": "Насос P1"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "valve": {
    "name": "Клапан",
    "dir": "widgets/valve",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "valve",
      "title": "Клапан V1"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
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
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "row": {
    "name": "Ряд",
    "dir": "widgets/row",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "items": [
        {
          "action": "a1",
          "title": "A1",
          "type": "button"
        },
        {
          "action": "a2",
          "title": "A2",
          "type": "button"
        }
      ]
    },
    "schema": []
  },
  "text": {
    "name": "Текст / заголовок",
    "dir": "widgets/text",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "text": "Линия №1"
    },
    "schema": [
      {
        "key": "text",
        "label": "Текст",
        "type": "text"
      }
    ]
  },
  "text_card": {
    "name": "Текст (плашка)",
    "dir": "widgets/text_card",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "text": "Ожидание",
      "orientation": "vertical",
      "card": true,
      "background": true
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
      }
    ]
  },
  "bars": {
    "name": "Столбчатая диаграмма",
    "dir": "widgets/bars",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "items": [
        {
          "color": "#22c55e",
          "label": "Работа",
          "value": 6
        },
        {
          "color": "#f59e0b",
          "label": "Простой",
          "value": 2
        },
        {
          "color": "#ef4444",
          "label": "Авария",
          "value": 1
        }
      ],
      "title": "Смена"
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "gen_chart": {
    "name": "Столбики (чарт)",
    "dir": "widgets/gen_chart",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_scope": {
    "name": "Осциллограф",
    "dir": "widgets/gen_scope",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_spectrum": {
    "name": "Спектр",
    "dir": "widgets/gen_spectrum",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "trend": {
    "name": "График (тренд)",
    "dir": "widgets/trend",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "max": 100,
      "min": 0,
      "tag": "temp",
      "title": "Тренд температуры"
    },
    "schema": [
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "pressure": {
    "name": "Датчик давления (манометр)",
    "dir": "widgets/pressure",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "max": 10,
      "min": 0,
      "tag": "press",
      "title": "Давление",
      "unit": "бар"
    },
    "schema": [
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      }
    ]
  },
  "pressure_dual": {
    "name": "Манометр (вакуум двойная шкала)",
    "dir": "widgets/pressure_dual",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "value": {
    "name": "Значение",
    "dir": "widgets/value",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "Влажность",
      "unit": "%",
      "value": 55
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
        "key": "value",
        "label": "Значение",
        "type": "number"
      }
    ]
  },
  "temperature": {
    "name": "Датчик температуры (термометр)",
    "dir": "widgets/temperature",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "min": 0,
      "max": 140,
      "unit": "°C"
    },
    "schema": [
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
      }
    ]
  },
  "flow": {
    "name": "Расход",
    "dir": "widgets/flow",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "flow",
      "title": "Расход",
      "unit": "м³/ч"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
      }
    ]
  },
  "level": {
    "name": "Датчик уровня",
    "dir": "widgets/level",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "max": 100,
      "min": 0,
      "tag": "level",
      "title": "Бак",
      "unit": "%"
    },
    "schema": [
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "unit",
        "label": "Единица",
        "type": "text"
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
      "w": 600,
      "h": 92
    },
    "defaultProps": {
      "alarm": 9,
      "max": 10,
      "min": 0,
      "style": "needle",
      "tag": "press",
      "title": "Давление",
      "unit": "бар",
      "warn": 7
    },
    "schema": [
      {
        "key": "alarm",
        "label": "alarm",
        "type": "number"
      },
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "style",
        "label": "style",
        "type": "text"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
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
        "key": "warn",
        "label": "warn",
        "type": "number"
      }
    ]
  },
  "button": {
    "name": "Кнопка",
    "dir": "widgets/button",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "title": "▶ ПУСК",
      "action": "start",
      "target": ""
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
        "key": "target",
        "label": "Цель",
        "type": "text"
      }
    ]
  },
  "estop": {
    "name": "Аварийный стоп",
    "dir": "widgets/estop",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tags": [
        "pump",
        "heat"
      ],
      "title": "⚠ АВАРИЙНЫЙ СТОП",
      "wide": true
    },
    "schema": [
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "wide",
        "label": "wide",
        "type": "boolean"
      }
    ]
  },
  "gen_buttons": {
    "name": "Кнопки команд",
    "dir": "widgets/gen_buttons",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "menu_tabs": {
    "name": "Меню",
    "dir": "widgets/menu_tabs",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "items": "Состояние|Программы|Настройки|WiFi|Журнал",
      "current": "0",
      "compact": false,
      "card": false,
      "background": true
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
      }
    ]
  },
  "gen_daynight": {
    "name": "Переключатель День/Ночь (двойной)",
    "dir": "widgets/gen_daynight",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_segments": {
    "name": "Сегментный переключатель",
    "dir": "widgets/gen_segments",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "switch": {
    "name": "Переключатель",
    "dir": "widgets/switch",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "tag": "pump",
      "title": "Насос"
    },
    "schema": [
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      }
    ]
  },
  "gen_thermostat": {
    "name": "Термостат",
    "dir": "widgets/gen_thermostat",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_joystick": {
    "name": "Джойстик",
    "dir": "widgets/gen_joystick",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_knob": {
    "name": "Круглая ручка (регулятор)",
    "dir": "widgets/gen_knob",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_stepper": {
    "name": "Счётчик (±)",
    "dir": "widgets/gen_stepper",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "input": {
    "name": "Поле ввода",
    "dir": "widgets/input",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "name": "name",
      "title": "Имя",
      "value": "Значение"
    },
    "schema": [
      {
        "key": "name",
        "label": "name",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      }
    ]
  },
  "select": {
    "name": "Выпадающий список",
    "dir": "widgets/select",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "name": "mode",
      "options": [
        "Авто",
        "Ручной"
      ],
      "title": "Режим",
      "value": "Авто"
    },
    "schema": [
      {
        "key": "name",
        "label": "name",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "text"
      }
    ]
  },
  "slider": {
    "name": "Слайдер",
    "dir": "widgets/slider",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {
      "max": 100,
      "min": 0,
      "tag": "set",
      "title": "Уставка",
      "value": 60
    },
    "schema": [
      {
        "key": "max",
        "label": "Максимум",
        "type": "number"
      },
      {
        "key": "min",
        "label": "Минимум",
        "type": "number"
      },
      {
        "key": "tag",
        "label": "tag",
        "type": "text"
      },
      {
        "key": "title",
        "label": "Заголовок",
        "type": "text"
      },
      {
        "key": "value",
        "label": "Значение",
        "type": "number"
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
      "value": 121,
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
      "accent": "auto"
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
      }
    ]
  },
  "gen_core": {
    "name": "Энергоядро (реактор)",
    "dir": "widgets/gen_core",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_hud": {
    "name": "HUD (вектор)",
    "dir": "widgets/gen_hud",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  },
  "gen_radar": {
    "name": "Радар (сканер)",
    "dir": "widgets/gen_radar",
    "defaultSize": {
      "w": 260,
      "h": 140
    },
    "defaultProps": {},
    "schema": []
  }
};

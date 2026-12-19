# Список

**Ключ (ID для ИИ).** `list`

**Категория:** Данные и формы · Таблицы и списки

**Назначение.** Универсальный список из массива с колонками и действиями.

**Как работает.** Берёт массив из `scene` по `source` (`presets`, `queue`, `log`, `values.<ключ>`) или `props.items`. Колонки задаются `key`/`label`. Щелчок по строке с `id` отправляет `rowAction` (по умолчанию `selectPreset`); `actions` и `rowActions` — это `{action,label,payload}` и отправляются как `source:"sia-widget", type:"action"`. В live старые демо-строки не показываются.

**Как попросить ИИ.** Покажи список программ или очередь из массива scene. (ключ: list)

**Файлы кита:** widget.html, widget.js, widget.css, widget.json

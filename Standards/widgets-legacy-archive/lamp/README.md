# Лампа

**Ключ (ID для ИИ).** `lamp`

**Категория:** Индикация и сигнализация / Лампы и состояния

**Назначение.** Одна лампочка-индикатор (бит из live-значения).

**Как работает.** `props.bind` (или legacy `props.tag`) → `scene.values[bind]`; bool/число/строка → ВКЛ/ВЫКЛ; нет значения — «—». В edit-режиме (без scene) используется статическое `props.value`.

**Параметры.** `title`, `bind`, `value`, `colorOn`, `colorOff`.

**Как попросить ИИ.** Покажи лампочку насоса (bind: pump).  (ключ: lamp)

**Файлы кита:** widget.html, widget.js, widget.css, widget.json

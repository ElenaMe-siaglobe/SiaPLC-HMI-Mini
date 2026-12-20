# Контрольные лампы

**Ключ (ID для ИИ).** `car_warns`

**Категория:** Автомобильная панель / Лампы и поворотники

**Назначение.** Набор контрольных ламп ABS / OIL / BAT / TEMP / DOOR / ESP.

**Как работает.** Каждая лампа независимо горит только при истинном bool-сигнале из `scene.values`: `warnAbs`, `warnOil`, `warnBat`, `warnTemp`, `warnDoor`, `warnEsp` (ключи можно переопределить в `params.*Bind`). До первых данных все лампы погашены. Виджет отправляет `sia-widget:ready`, случайных генераторов и таймеров нет.

**Как попросить ИИ.** Покажи контрольные лампы ABS/OIL/BAT/TEMP/DOOR/ESP. (ключ: car_warns)

**Файлы кита:** widget.html, widget.js, widget.css, widget.json

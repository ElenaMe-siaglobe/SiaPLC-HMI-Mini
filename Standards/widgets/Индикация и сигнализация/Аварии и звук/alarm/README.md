# Авария (звонок)

**Ключ (ID для ИИ).** `alarm`

**Категория:** Сигнализация / Сигналы

**Назначение.** Сигнал аварии: красная метка «АВАРИЯ» по реальному active из live-значения.

**Как работает.** `props.bind` (или legacy `props.tag`) → `scene.values[bind]`; bool/число/строка → «АВАРИЯ» / «НОРМА»; нет значения — «—». Анимация звонка только при active. Если задан `props.ackKey`, клик отправляет `{source:'sia-widget',type:'action',action:'pulse',payload:{key:ackKey}}`.

**Параметры.** `title`, `bind`, `active`, `ackKey`, `color`.

**Как попросить ИИ.** Покажи аварию по биту alarm.  (ключ: alarm)

**Файлы кита:** widget.html, widget.js, widget.css, widget.json

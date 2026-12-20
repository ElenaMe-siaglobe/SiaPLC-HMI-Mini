# Текст / заголовок

**Ключ (ID для ИИ).** `text`

**Категория:** Оформление и оболочка / Текст

**Назначение.** Подпись или заголовок блока; статический текст или значение из `scene.values` по `bind`.

**Как работает.** `props.text` → `props.title` → `props.value`; если задан `bind` — берётся `scene.values[bind]`.
Оформление: `size` (`sm`/`md`/`lg`/`xl`), `tone` (`normal`/`muted`/`accent`/`ok`/`warn`/`bad`), `align` (`left`/`center`/`right`).
В live до первых `values` и без связанного значения показывается нейтральное тире, а не демо-текст.

**Контракт.** После установки обработчиков виджет шлёт `{source:'sia-widget', type:'ready'}`.
Принимает `{source:'sia-scene', type:'values', values}`: `props = values`, `scene = props.scene || {values: props}`.
В редакторе приходит просто `props` (демо), в live — `props.scene.values` (живые данные).

**Как попросить ИИ.** Поставь заголовок «Линия №1» или привяжи подпись к значению через `bind`.  (ключ: text)

**Файлы кита:** widget.html, widget.js, widget.css, widget.json

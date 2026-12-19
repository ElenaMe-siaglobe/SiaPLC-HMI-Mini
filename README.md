<!-- SiaGlobe · Документ ИИ · MANIFEST-DOC-AI · описывает: SiaPLC-HMI-Mini 0.1.56 · дата: 2026-12-19 -->

# SiaPLC-HMI-Mini

**Редактор панели оператора SiaPLC — часть экосистемы SiaGlobe.**

Программа в бета-тестировании. Публичная release-сборка выходит в Store,
исходный код открыт на GitHub.

## Скачать и исходный код

- **Sia Store:** https://siaplc.ru/download/SiaPLC-HMI-Mini
- **Страница программы:** https://siaplc.ru/Core/SiaPLC-HMI-Mini
- **GitHub:** https://github.com/ElenaMe-siaglobe/SiaPLC-HMI-Mini
- **Основные программы SiaGlobe:** https://siaplc.ru/core

## Что умеет

- собирает живую панель оператора из готовых виджетов: приборы и манометры,
  показания и индикация, время и этапы, управление, списки, таблицы и формы;
- пять пресетов экрана: планшет, смартфон, квадрат, широкий, баннер;
- страницы панели и общий слой для шапки, меню и тревог;
- привязка виджетов к веб-кубикам схемы SiaPLC-FBD-Mini;
- чувствительные данные (IP, SSID, пароли) по умолчанию скрыты;
- открытый `panel.json` формата `sia-panel/2`;
- справка открывается в SiaPLC-Atlas по адресу локальной сети (кнопка «?» или F1);
  отмена действий и горячие клавиши;
- четыре полные темы оформления: **QUBIT-11** (по умолчанию), **LUMA-1**,
  **VECTRA-9**, **KIBER-7**.

## Бета-тестирование

При запуске программа показывает сообщение о бета-тестировании. Все виджеты
приводятся к единому стандарту: возможны новые названия, разделение на части и
изменение набора параметров. Панель, собранную в бета-версии, после обновления
стоит проверить и поправить.

## Темы

Тема меняет всё окно программы: нативную шапку, подвал, палитру виджетов,
холст редактора, инспектор, поля, диалоги и строки состояния. Переключатель
находится в верхней панели рядом с выбором экрана; выбор сохраняется в
`config.json` (`theme`) и применяется при следующем запуске.

Палитры согласованы с SiaPLC-FBD-Mini и SiaPLC-Flasher. Главная тема — QUBIT-11.

## Окно и ширина

Окно подгоняется под рабочую область монитора с учётом масштаба Windows.
Панели и редактор перестраиваются на узком окне и не выходят за его правую
границу; окно можно менять в пределах разумного минимума.

## Данные и соседние программы

Проекты общие с SiaPLC-FBD-Mini: `config.json → projectsDir` указывает на
`Projects` соседнего проекта FBD. В одном проекте лежат `scheme.json`,
`panel.json` и `operator.json`.

Часть общих сервисов подключается из исходников SiaPLC-FBD-Mini ссылками в
`SiaPLC-HMI-Mini.csproj`: `PanelEditorApi`, `MiniApi`, `Localization`,
`HelpCatalog`, `HelpService`, `UiLocalizer`, `WindowPlacement`, `HelpWindow`,
`WebView2Panel`, `UserStandart`. Для сборки нужны оба исходных дерева.

## Сборка и публикация

Сборка и выпуск — только через SiaPublish, вручную компилировать бинарники для
выпуска нельзя. Текущая публикация — **release**, публичный канал Store:

1. `SiaVault scan <папка проекта>` — код 0;
2. `POST http://127.0.0.1:48807/publish?id=SiaPLC-HMI-Mini` через `curl.exe`;
3. дождаться `active=false` в `GET /status`;
4. проверить `GET /check?id=SiaPLC-HMI-Mini`, `/versions`, `/api/state` и темы.

Архив: `SiaPLC-HMI-Mini-0.1.56-release_19.12.2026_22-04.zip` в
`Store\Core\SiaPLC-HMI-Mini`. Канал публичный (`mode: release`,
`visibility: public`, `downloadable: true`), страница — `/Core/SiaPLC-HMI-Mini`.
GitHub-репозиторий публичный; папка `docs/` в него не отдаётся.

Нативное окно, настройки и темы HMI — на общем новом стеке FBD-Mini:
`Controls\ChromeWindow`, `Services\ThemeManager`, `Services\UiSettingsStore`,
`Views\SettingsWindow` и те же четыре `web\themes\*.json` (палитра, радиусы,
рамка). Старые `SiaChromeKit` и `SiaSettingsKit` из HMI удалены полностью.
Общий `ThemeManager` перекрашивает нативную шапку, рамку и подвал, web-часть
получает тот же id темы.

## Витрина

`showcase/program.ru.json`, `program.en.json`, `program.zh.json` и четыре
снимка тем: `screen-qubit-11.png`, `screen-luma-1.png`,
`screen-vectra-9.png`, `screen-kiber-7.png`. Каждый снимок — всё окно
программы целиком, 1875×1090, включая нативную шапку, редактор и инспектор.

## Лицензия

MIT © 2026 Elena Me · SiaGlobe. См. [LICENSE](LICENSE).

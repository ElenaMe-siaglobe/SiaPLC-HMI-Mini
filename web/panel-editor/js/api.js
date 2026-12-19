/* MIT License · Copyright (c) 2026 Elena Me · SiaPLC-FBD-Mini (SiaGlobe, SiaPLC) · Source: https://siaplc.ru · MANIFEST-CODE-MIT */
// Связь редактора с проектом SiaPLC-AiStudio: панель живёт в projects-work\<case>\panel.json.
// В демо-папке (без ?case=) сеть не трогаем — работает только localStorage.
const params = new URLSearchParams(window.location.search || "");
export const caseId = (params.get("case") || "").trim();

let timer = 0;
let webCubes = [];
let savedLabel = "";

/** Подпись последнего сохранения: «Сохранено ЧЧ:ММ» для полосы статуса. */
export function getSavedLabel() {
  return savedLabel;
}

/** Справочник веб-кубиков схемы для выпадающих списков привязки. */
export function getWebCubes() {
  return webCubes;
}

function statusEl() {
  return document.getElementById("status-message");
}

export function setStatus(text, tone) {
  const el = statusEl();
  if (!el) return;
  el.textContent = text;
  el.className = "status-message" + (tone ? " " + tone : "");
}

function shortTime() {
  const now = new Date();
  const p2 = (n) => (n < 10 ? "0" + n : String(n));
  return p2(now.getHours()) + ":" + p2(now.getMinutes());
}

/** Полный путь к panel.json — полоса статуса показывает его целиком. */
export function setFileInfo(info) {
  const el = document.getElementById("file-path");
  if (!el) return;
  if (!info) {
    el.textContent = "—";
    el.title = "";
    return;
  }

  const text = info.file || info.relative || "—";
  el.textContent = info.exists === false ? text + " · черновик" : text;
  el.title = info.file ? (info.file + (info.savedAt ? " · сохранено " + info.savedAt : "")) : text;
  const save = document.getElementById("btn-save");
  if (save) save.title = info.file ? "Сохранить в " + info.file : "Сохранить панель в проект";
}

export async function loadInfo() {
  if (!caseId) {
    webCubes = [];
    setFileInfo(null);
    return null;
  }

  try {
    const response = await fetch("/api/panel-editor/info?case=" + encodeURIComponent(caseId), {
      cache: "no-store"
    });
    if (!response.ok) {
      setFileInfo({ relative: "projects-work\\" + caseId + "\\panel.json", exists: true });
      return null;
    }
    const info = await response.json();
    webCubes = Array.isArray(info.webCubes) ? info.webCubes : [];
    setFileInfo(info);
    const brandDev = document.getElementById("brandDev");
    if (brandDev && info && info.device) {
      brandDev.textContent = info.device;
      brandDev.title = info.device;
    }
    return info;
  } catch (e) {
    webCubes = [];
    setFileInfo({ relative: "projects-work\\" + caseId + "\\panel.json", exists: true });
    return null;
  }
}

/** Быстрое создание веб-кубика в схеме из редактора панели. */
export async function createWebCube(passport) {
  if (!caseId) throw new Error("нет проекта");
  const response = await fetch("/api/panel-editor/web-cube?case=" + encodeURIComponent(caseId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passport })
  });
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(answer.error || ("HTTP " + response.status));
  await loadInfo();
  return answer;
}

async function post(data) {
  if (!caseId) {
    setStatus("демо без проекта", "");
    return false;
  }
  try {
    setStatus("Сохранение…", "");
    const response = await fetch("/api/panel-editor?case=" + encodeURIComponent(caseId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus("Не сохранено: " + (answer.error || response.status), "bad");
      return false;
    }

    setStatus("Панель сохранена в проект", "ok");
    savedLabel = "Сохранено " + shortTime();
    setFileInfo({ relative: answer.relative, file: answer.file, exists: true, savedAt: answer.savedAt });
    return true;
  } catch (e) {
    setStatus("Нет связи с программой", "bad");
    return false;
  }
}

/** Сохранить сразу: кнопка «Сохранить» и закрытие вкладки. */
export function saveNow(data) {
  clearTimeout(timer);
  timer = 0;
  return post(data);
}

/** Автосохранение: одна запись через 700 мс после последней правки. */
export function queueSave(data) {
  if (!caseId) return;
  clearTimeout(timer);
  setStatus("Есть изменения…", "");
  timer = setTimeout(() => {
    timer = 0;
    post(data);
  }, 700);
}

/** Панель проекта или шаблон {format, name} для нового проекта. */
export async function loadPanel() {
  if (!caseId) {
    setStatus("демо без проекта", "");
    return null;
  }

  try {
    const response = await fetch("/api/panel-editor?case=" + encodeURIComponent(caseId), {
      cache: "no-store"
    });
    if (!response.ok) {
      setStatus("Панель не загружена: " + response.status, "bad");
      return null;
    }

    return await response.json();
  } catch (e) {
    setStatus("Нет связи с программой", "bad");
    return null;
  }
}

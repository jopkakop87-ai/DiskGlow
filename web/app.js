// ================= DiskGlow frontend =================

const state = {
  disks: [],
  currentDisk: null,       // mountpoint like "C:/"
  currentPath: null,       // folder being browsed
  currentScanId: null,     // active scan id (stale scans are ignored)
  scanTimer: null,
  scanning: false,           // true while a Python scan is in progress
  pathHistory: [],         // [{path, name}] for breadcrumbs
  lastScanData: null,      // {entries, error} from the latest Python scan result
  dupGroups: [],           // duplicate groups from backend
  dupReclaimable: 0,       // total bytes reclaimable via duplicates
  dupScanId: null,         // active duplicate scan id
  dupTimer: null,
};

// ---------- i18n ----------

const TRANSLATIONS = {
  ru: {
    tabs: { overview: "Обзор", files: "Файлы", clean: "Очистка", duplicates: "Дубликаты", settings: "Настройки" },
    titles: {
      overview: ["Обзор диска", "Интерактивная диаграмма заполнения"],
      files: ["Файлы и папки", "Просмотр содержимого с провалом внутрь"],
      clean: ["Очистка системы", "Удаление временного мусора в корзину"],
      duplicates: ["Поиск дубликатов", "Найдите одинаковые файлы и освободите место"],
      settings: ["Настройки", "Язык, подсветка и поведение приложения"],
    },
    min: "Свернуть", max: "Развернуть", close: "Закрыть",
    disks: "Диски", summary: "Сводка",
    sum: { total: "Всего", used: "Занято", free: "Свободно" },
    scanning: "Сканирование…", analyzing: "Анализ…",
    units: ["Б", "КБ", "МБ", "ГБ", "ТБ"],
    diskFreeOf: (free, total) => `${free} свободно из ${total}`,
    overview: { empty: "Выберите диск, чтобы увидеть его заполнение" },
    donutUsed: (used, total) => `занято · ${used} из ${total}`,
    legendUsed: "Занято на диске", legendFree: "Свободно",
    files: { empty: "Выберите диск и папку для просмотра файлов", up: "↩ Наверх", emptyFolder: "Папка пуста", folderWord: "папка" },
    openInExplorer: "Открыть в Проводнике", openedInExplorer: "Открыто в Проводнике", toTrash: "В корзину", deleteFailed: "Не удалось удалить",
    movedToTrash: (name) => `«${name}» перемещено в корзину`, permanentlyDeleted: (name) => `«${name}» удалено безвозвратно`,
    clean: { desc: "Безопасная очистка временных файлов и кэшей. Всё удаляется в корзину, ничего не теряется навсегда.", willFree: "Будет освобождено", cleanNow: "✦  Очистить сейчас", cleaningInProgress: "Очистка…" },
    junkNotFound: "Мусор не найден — система чиста ✨", filesWord: (n) => `${n} файлов`,
    cleanDone: (bytes) => `✔ Освобождено ${bytes} — файлы отправлены в корзину`,
    cleanDonePermanent: (bytes) => `✔ Освобождено ${bytes} — файлы удалены безвозвратно`,
    cleanedToast: (bytes) => `Очищено: ${bytes}`, cleanError: "Ошибка очистки",
    dup: {
      reclaimLabel: "Можно освободить",
      findBtn: "🔍  Найти дубликаты",
      cleanBtn: "🗑  Удалить лишние копии",
      scanning: "Поиск дубликатов…",
      emptyHint: "Выберите диск слева и нажмите «Найти дубликаты». Файлы от 1 МБ сравниваются по размеру, быстрому хэшу и полному MD5.",
      noDisk: "Сначала выберите диск",
      groupsCount: (n) => `${n} групп дубликатов`,
      found: (bytes) => `Найдено ${bytes} дубликатов`,
      notFound: "Дубликаты не найдены — всё уникально ✨",
      phaseWalk: "Подсчёт размеров…",
      phaseQuick: "Быстрые хэши…",
      phaseFull: "Полные MD5-хэши…",
      keepTag: "Оставить",
      deleteCopy: "Удалить копию",
      cleanDone: (bytes) => `✔ Освобождено ${bytes} — лишние копии удалены`,
      cleanDonePermanent: (bytes) => `✔ Освобождено ${bytes} — копии удалены безвозвратно`,
      cleanErr: "Не удалось удалить некоторые файлы",
      nothingToClean: "Нечего удалять",
      scanFailed: "Сканирование дубликатов завершилось с ошибкой",
    },
    settings: {
      language: "Язык интерфейса", theme: "Акцентная подсветка (Theme Glow)",
      themeCyan: "Cyan / Blue", themePurple: "Purple", themeEmerald: "Emerald",
      deleteMode: "Поведение удаления", trashDesc: "Файлы перемещаются в корзину — их можно восстановить", permanentDesc: "Файлы удаляются безвозвратно, минуя корзину",
      hiddenFiles: "Скрытые файлы", hiddenDesc: "Показывать скрытые и системные папки",
      cacheTitle: "Сброс кэша", cacheDesc: "Очистить сохранённые результаты сканирования", clearCache: "Очистить кэш сканирования", cacheCleared: "Кэш сканирования очищен",
      modePermanent: "Навсегда", modeTrash: "В Корзину",
    },
  },
  en: {
    tabs: { overview: "Overview", files: "Files", clean: "Cleanup", duplicates: "Duplicates", settings: "Settings" },
    titles: {
      overview: ["Disk Overview", "Interactive usage chart"],
      files: ["Files & Folders", "Browse contents with drill-down"],
      clean: ["System Cleanup", "Move temporary junk to the recycle bin"],
      duplicates: ["Duplicate Finder", "Find identical files and reclaim space"],
      settings: ["Settings", "Language, glow theme and app behavior"],
    },
    min: "Minimize", max: "Maximize", close: "Close",
    disks: "Disks", summary: "Summary",
    sum: { total: "Total", used: "Used", free: "Free" },
    scanning: "Scanning…", analyzing: "Analyzing…",
    units: ["B", "KB", "MB", "GB", "TB"],
    diskFreeOf: (free, total) => `${free} free of ${total}`,
    overview: { empty: "Select a disk to see its usage" },
    donutUsed: (used, total) => `used · ${used} of ${total}`,
    legendUsed: "Used on disk", legendFree: "Free",
    files: { empty: "Select a disk and folder to browse files", up: "↩ Up", emptyFolder: "Folder is empty", folderWord: "folder" },
    openInExplorer: "Open in Explorer", openedInExplorer: "Opened in Explorer", toTrash: "To recycle bin", deleteFailed: "Delete failed",
    movedToTrash: (name) => `"${name}" moved to the recycle bin`, permanentlyDeleted: (name) => `"${name}" deleted permanently`,
    clean: { desc: "Safe cleanup of temporary files and caches. Everything goes to the recycle bin, nothing is lost forever.", willFree: "Space to be freed", cleanNow: "✦  Clean now", cleaningInProgress: "Cleaning…" },
    junkNotFound: "No junk found — system is clean ✨", filesWord: (n) => `${n} files`,
    cleanDone: (bytes) => `✔ Freed ${bytes} — files moved to the recycle bin`,
    cleanDonePermanent: (bytes) => `✔ Freed ${bytes} — files deleted permanently`,
    cleanedToast: (bytes) => `Cleaned up: ${bytes}`, cleanError: "Cleanup failed",
    dup: {
      reclaimLabel: "Reclaimable space",
      findBtn: "🔍  Find Duplicates",
      cleanBtn: "🗑  Clean Extra Copies",
      scanning: "Searching duplicates…",
      emptyHint: "Select a disk on the left and click \"Find Duplicates\". Files from 1 MB are compared by size, quick hash and full MD5.",
      noDisk: "Select a disk first",
      groupsCount: (n) => `${n} duplicate groups`,
      found: (bytes) => `Found ${bytes} of duplicates`,
      notFound: "No duplicates found — everything is unique ✨",
      phaseWalk: "Counting sizes…",
      phaseQuick: "Quick hashes…",
      phaseFull: "Full MD5 hashes…",
      keepTag: "Keep",
      deleteCopy: "Delete copy",
      cleanDone: (bytes) => `✔ Freed ${bytes} — extra copies removed`,
      cleanDonePermanent: (bytes) => `✔ Freed ${bytes} — copies deleted permanently`,
      cleanErr: "Failed to remove some files",
      nothingToClean: "Nothing to clean up",
      scanFailed: "Duplicate scan failed with an error",
    },
    settings: {
      language: "Interface language", theme: "Accent glow (Theme Glow)",
      themeCyan: "Cyan / Blue", themePurple: "Purple", themeEmerald: "Emerald",
      deleteMode: "Delete behavior", trashDesc: "Files are moved to the recycle bin and can be restored", permanentDesc: "Files are removed permanently, bypassing the recycle bin",
      hiddenFiles: "Hidden files", hiddenDesc: "Show hidden and system folders",
      cacheTitle: "Cache reset", cacheDesc: "Clear stored scan results", clearCache: "Clear scan cache", cacheCleared: "Scan cache cleared",
      modePermanent: "Forever", modeTrash: "To Recycle Bin",
    },
  },
};

const settings = { lang: "ru", theme: "cyan", permanent: false, showHidden: true };

function settingsPayload() {
  return {
    lang: settings.lang,
    theme: settings.theme,
    permanent_delete: !!settings.permanent,
    show_hidden: !!settings.showHidden,
  };
}

function t(path) {
  const parts = path.split(".");
  let v = TRANSLATIONS[settings.lang];
  for (const p of parts) { if (v == null) return path; v = v[p]; }
  return v ?? path;
}

function applyI18n() {
  document.documentElement.lang = settings.lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
}

// ---------- auto DOM translator (Russian -> English) for dynamic strings ----------

const AUTO_EN_DICT = {
  "Временные файлы пользователя": "User Temporary Files",
  "Системный Temp (Windows)": "System Temp (Windows)",
  "Кэш обновлений Windows": "Windows Update Cache",
  "Корзина": "Recycle Bin",
  "в корзину": "to recycle bin",
  "В корзину": "To Recycle Bin",
  "папка": "folder",
  "Папка пуста": "Folder is empty",
  "Занято на диске": "Used on disk",
  "Свободно": "Free Space",
  "ОСТАВИТЬ": "KEEP",
  "Оставить": "Keep",
  "файлов": "files",
  "Удалить копию": "Delete copy",
  "Открыть в Проводнике": "Open in Explorer",
  "Открыто в Проводнике": "Opened in Explorer",
  "Не удалось удалить": "Delete failed",
  "Мусор не найден — система чиста ✨": "No junk found — system is clean ✨",
  "Очистка…": "Cleaning…",
  "✦  Очистить сейчас": "✦  Clean now",
  "Ошибка очистки": "Cleanup failed",
};

const AUTO_EN_PATTERNS = [
  [/(\d+)\s+файлов\b/g, "$1 files"],
  [/ГБ\b/g, "GB"],
  [/МБ\b/g, "MB"],
  [/КБ\b/g, "KB"],
  [/ТБ\b/g, "TB"],
];

const AUTO_EN_KEYS = Object.keys(AUTO_EN_DICT).sort((a, b) => b.length - a.length);
let autoEnScheduled = false;

function translateTextNodeRuToEn(node) {
  let text = node.nodeValue;
  if (!/[а-яА-ЯёЁ]/.test(text)) return;
  for (const phrase of AUTO_EN_KEYS) {
    if (text.includes(phrase)) text = text.split(phrase).join(AUTO_EN_DICT[phrase]);
  }
  for (const [re, rep] of AUTO_EN_PATTERNS) {
    text = text.replace(re, rep);
  }
  if (text !== node.nodeValue) node.nodeValue = text;
}

function walkAndTranslate(root) {
  const walker = document.createTreeWalker(
    root, NodeFilter.SHOW_TEXT,
    { acceptNode: (n) => /[а-яА-ЯёЁ]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP }
  );
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(translateTextNodeRuToEn);
}

function scheduleAutoTranslate() {
  if (settings.lang !== "en" || autoEnScheduled) return;
  autoEnScheduled = true;
  requestAnimationFrame(() => {
    autoEnScheduled = false;
    walkAndTranslate(document.body);
  });
}

new MutationObserver(scheduleAutoTranslate).observe(document.body, {
  childList: true, subtree: true, characterData: true,
});

// catch strings that arrive before the observer is attached (e.g. initial static HTML)
walkAndTranslate(document.body);

// ---------- theme / settings persistence ----------

const THEMES = ["cyan", "purple", "emerald"];

function applyTheme() {
  THEMES.forEach(th => document.body.classList.toggle("theme-" + th, settings.theme === th));
}

function syncSettingsUI() {
  $("lang-ru").classList.toggle("active", settings.lang === "ru");
  $("lang-en").classList.toggle("active", settings.lang === "en");
  THEMES.forEach(th => $("theme-" + th).classList.toggle("active", settings.theme === th));

  const delBtn = $("btn-delete-mode");
  delBtn.textContent = settings.permanent ? t("settings.modePermanent") : t("settings.modeTrash");
  delBtn.classList.toggle("permanent", settings.permanent);
  $("delete-mode-desc").textContent = settings.permanent ? t("settings.permanentDesc") : t("settings.trashDesc");

  const tog = $("btn-hidden-files");
  tog.classList.toggle("on", settings.showHidden);
}

function saveSettings() {
  try { localStorage.setItem("diskglow-settings", JSON.stringify(settings)); } catch (e) {}
  if (window.pywebview && window.pywebview.api && window.pywebview.api.save_settings) {
    try { window.pywebview.api.save_settings(settingsPayload()); } catch (e) {}
  }
}

async function loadSettings() {
  // try Python settings.json first — it survives restarts even when localStorage is cleared
  if (window.pywebview && window.pywebview.api && window.pywebview.api.load_settings) {
    try {
      const saved = await window.pywebview.api.load_settings();
      if (saved && typeof saved === "object") {
        settings.lang = saved.lang === "en" ? "en" : "ru";
        if (THEMES.includes(saved.theme)) settings.theme = saved.theme;
        settings.permanent = !!saved.permanent_delete;
        settings.showHidden = saved.show_hidden !== false;
      }
    } catch (e) {}
  } else {
    try {
      const local = JSON.parse(localStorage.getItem("diskglow-settings") || "null");
      if (local && typeof local === "object") Object.assign(settings, local);
    } catch (e) {}
  }
  saveSettings();
  applyTheme();
  syncSettingsUI();
}

function refreshUI() {
  applyI18n();
  syncSettingsUI();
  renderDiskList();
  updateSummary();
  const tab = document.querySelector(".tab-btn.active");
  switchTab(tab ? tab.dataset.tab : "overview", true);
  if (state.currentScanId) return; // scan in progress — poll will re-render
  const disk = state.disks.find(d => d.mount === state.currentDisk);
  if (disk && !$("overview-content").classList.contains("hidden")) {
    renderLegendFromScan({ entries: [] }, state.currentDisk);
  }
  if (state.lastScanData && !$("tab-files").classList.contains("hidden") && !state.scanning) {
    renderFiles(state.lastScanData.entries, state.lastScanData.error);
  }
}

const $ = (id) => document.getElementById(id);

// ---------- helpers ----------

function fmtBytes(b, digits = 2) {
  if (b === null || b === undefined) return "–";
  const units = t("units");
  let i = 0;
  let v = b;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : digits)} ${units[i]}`;
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function toast(msg, type = "info") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${type === "success" ? "✔" : type === "error" ? "✖" : "ℹ"}</span><span>${esc(msg)}</span>`;
  $("toasts").appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 320);
  }, 3200);
}

// ---------- window controls ----------

$("btn-min").addEventListener("click", () => window.pywebview.api.minimize());
$("btn-max").addEventListener("click", () => window.pywebview.api.toggle_maximize());
$("btn-close").addEventListener("click", () => window.pywebview.api.close_window());

// ---------- tabs ----------

function switchTab(tab, silent) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  ["overview", "files", "clean", "duplicates", "settings"].forEach(id => $("tab-" + id).classList.toggle("hidden", id !== tab));
  const [title, subtitle] = t(`titles.${tab}`);
  $("view-title").textContent = title;
  $("view-subtitle").textContent = state.currentDisk && !["clean", "duplicates"].includes(tab)
    ? `${state.currentDisk} — ${subtitle}` : subtitle;
  if (!silent) {
    if (tab === "clean") loadJunk();
    if (tab === "files") renderFilesTabFromState();
    if (tab === "duplicates") renderDuplicates();
  }
}

function renderFilesTabFromState() {
  if (state.scanning) {
    $("files-grid").innerHTML = `
      <div class="col-span-full flex justify-center py-10"><div class="spinner"></div></div>`;
    return;
  }
  renderBreadcrumbs();
  if (state.lastScanData && state.lastScanData.path === state.currentPath) {
    renderFiles(state.lastScanData.entries, state.lastScanData.error);
  }
}

// ---------- disks ----------

async function loadDisks() {
  state.disks = await window.pywebview.api.get_disks();
  renderDiskList();
  if (!state.currentDisk && state.disks.length) selectDisk(state.disks[0].mount);
}

function renderDiskList() {
  const list = $("disk-list");
  list.innerHTML = "";
  state.disks.forEach((d) => {
    const card = document.createElement("div");
    card.className = "disk-card" + (state.currentDisk === d.mount ? " active" : "");
    const letter = d.mount.replace(/[\\/]$/, "");
    card.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-semibold text-white">${esc(letter)}</span>
        <span class="text-[11px] font-mono ${d.percent > 85 ? "text-pink-400" : "text-slate-500"}">${d.percent}%</span>
      </div>
      <div class="disk-bar"><div class="disk-fill ${d.percent > 85 ? "hot" : ""}" style="width:0%"></div></div>
      <p class="text-[11px] text-slate-500 mt-1.5 font-mono">${t("diskFreeOf")(fmtBytes(d.free), fmtBytes(d.total))}</p>`;
    card.addEventListener("click", () => selectDisk(d.mount));
    list.appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.querySelector(".disk-fill").style.width = d.percent + "%";
    }));
  });
}

function updateSummary() {
  const disk = state.disks.find(d => d.mount === state.currentDisk);
  $("summary-drive").textContent = disk ? disk.mount.replace(/[\\/]$/, "") : "—";
  if (!disk) {
    $("sum-total").textContent = $("sum-used").textContent = $("sum-free").textContent = "–";
    return;
  }
  $("sum-total").textContent = fmtBytes(disk.total, 1);
  $("sum-used").textContent = fmtBytes(disk.used, 1);
  $("sum-free").textContent = fmtBytes(disk.free, 1);
}

// ---------- disk selection: full state reset ----------

async function selectDisk(mount) {
  if (state.currentScanId) {           // stale scan → ignore its results
    window.pywebview.api._cancel && window.pywebview.api._cancel();
    state.currentScanId = null;
  }
  clearInterval(state.scanTimer);
  state.currentScanId = null;
  state.scanning = false;
  state.currentDisk = mount;

  renderDiskList();
  updateSummary();

  // reset overview
  $("overview-empty").classList.add("hidden");
  const content = $("overview-content");
  content.classList.remove("hidden");
  content.style.display = "flex";
  resetDonutCenter();

  // reset files tab: go to disk root, clear old data
  state.currentPath = mount;
  state.pathHistory = [];
  state.lastScanData = null;
  $("files-empty").classList.add("hidden");
  const fc = $("files-content");
  fc.classList.remove("hidden");
  fc.style.display = "flex";
  $("files-grid").innerHTML = "";
  renderBreadcrumbs();

  // start scan for overview + files at once
  startScan(mount);
}

// ---------- scanning ----------

async function startScan(path) {
  const res = await window.pywebview.api.start_scan(path, null, settings.showHidden);
  const scanId = res.scan_id;
  state.currentScanId = scanId;

  if (!res.cached) {
    state.scanning = true;
    showLoader(true);
    $("scan-progress").classList.remove("hidden");
    updateProgressBar(0);
  }

  clearInterval(state.scanTimer);
  state.scanTimer = setInterval(() => pollScan(scanId), 350);
}

function isStale(scanId) {
  return state.currentScanId !== scanId;
}

async function pollScan(scanId) {
  if (isStale(scanId)) { clearInterval(state.scanTimer); return; }
  const st = await window.pywebview.api.get_scan_status(scanId);
  if (st.status === "unknown") { clearInterval(state.scanTimer); state.scanning = false; return; }
  updateProgressBar(st.progress || 0);

  // always re-render the files tab while it is open, at every poll tick
  const filesOpen = !$("tab-files").classList.contains("hidden");

  if (st.entries && st.entries.length) {
    state.lastScanData = { path: state.currentPath, entries: st.entries, error: null };
  }

  if (st.status === "done" || st.status === "error") {
    clearInterval(state.scanTimer);
    state.scanning = false;
    showLoader(false);
    $("scan-progress").classList.add("hidden");
    // overview chart updates regardless of the currently open tab
    renderLegendFromScan(st, state.currentDisk);
    if (st.error) {
      state.lastScanData = { path: state.currentPath, entries: [], error: st.error };
    }
    if (filesOpen) renderFilesTabFromState();
  } else if (st.entries && st.entries.length && filesOpen) {
    // live refresh: show first-level content while sizes are still counted in background
    renderFiles(st.entries, null);
  }
}

function updateProgressBar(pct) {
  $("scan-bar").style.width = pct + "%";
  $("scan-pct").textContent = Math.round(pct) + "%";
}

// ---------- donut / overview ----------

const R = 118;
const CIRC = 2 * Math.PI * R;

function resetDonutCenter() {
  const arcUsed = $("donut-arc-used");
  const arcCache = $("donut-arc-cached");
  arcUsed.style.strokeDasharray = `0 ${CIRC}`;
  arcCache.style.strokeDasharray = `0 ${CIRC}`;
  $("donut-center").style.opacity = "1";
}

function showLoader(on) {
  // central digits hidden while scanning so they don't collide with the loader
  $("donut-loader").classList.toggle("hidden", !on);
  $("donut-loader").style.display = on ? "flex" : "";
  const center = $("donut-center");
  center.style.opacity = on ? "0" : "1";
}

function renderLegendFromScan(scanState, mount) {
  if (isStale(state.currentScanId)) return;
  const disk = state.disks.find(d => d.mount === mount);
  if (!disk) return;

  const entries = scanState.entries || [];
  let dirBytes = 0, fileBytes = 0;
  entries.forEach(e => e.is_dir ? dirBytes += (e.size || 0) : fileBytes += e.size);
  // visible scan weight of this folder (approximation for legend interest)
  const scanned = dirBytes + fileBytes;

  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent-1").trim() || "#22d3ee";
  const segments = [
    { id: "used", label: t("legendUsed"), bytes: disk.used, color: accent },
    { id: "free", label: t("legendFree"), bytes: disk.free, color: "rgba(148,163,184,.5)" },
  ];

  // animate used arc = percent of disk
  const usedFrac = disk.used / disk.total;
  setTimeout(() => {
    $("donut-arc-used").style.strokeDasharray = `${usedFrac * CIRC} ${CIRC}`;
  }, 60);

  $("donut-big").textContent = Math.round(disk.percent) + "%";
  $("donut-small").textContent = t("donutUsed")(fmtBytes(disk.used, 1), fmtBytes(disk.total, 1));

  const legend = $("donut-legend");
  legend.innerHTML = "";
  segments.forEach(seg => {
    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `
      <span class="legend-dot" style="background:${seg.color}; color:${seg.color}"></span>
      <span class="flex-1 text-slate-300">${esc(seg.label)}</span>
      <span class="font-mono text-white font-semibold" data-bytes="${seg.bytes}">${fmtBytes(seg.bytes)}</span>`;
    item.addEventListener("mouseenter", () => showCenter(seg));
    item.addEventListener("click", () => showCenter(seg, true));
    legend.appendChild(item);
  });

  if (scanned > 0) {
    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `
      <span class="legend-dot" style="background:linear-gradient(90deg,#f472b6,#fb923c); color:#f472b6"></span>
      <span class="flex-1 text-slate-300">${esc(t("files.emptyFolder"))}</span>
      <span class="font-mono text-white font-semibold">${fmtBytes(scanned)}</span>`;
    item.addEventListener("click", () => showCenter({ label: t("legendUsed"), bytes: scanned }));
    legend.appendChild(item);
  }

  function showCenter(seg, pin) {
    $("donut-big").textContent = fmtBytes(seg.bytes);
    $("donut-small").textContent = seg.label;
    if (pin) setTimeout(() => resetCenterText(), 2000);
  }
}

function resetCenterText() {
  const disk = state.disks.find(d => d.mount === state.currentDisk);
  if (!disk) return;
  $("donut-big").textContent = Math.round(disk.percent) + "%";
  $("donut-small").textContent = t("donutUsed")(fmtBytes(disk.used, 1), fmtBytes(disk.total, 1));
}

// donut arc hover shows size in GB/MB
$("donut-arc-used").addEventListener("mouseenter", () => {
  const disk = state.disks.find(d => d.mount === state.currentDisk);
  if (!disk || state.currentScanId) return;
  $("donut-big").textContent = fmtBytes(disk.used);
  $("donut-small").textContent = t("legendUsed");
});
$("donut-arc-used").addEventListener("mouseleave", resetCenterText);

// ---------- files tab ----------

function renderBreadcrumbs() {
  const nav = $("breadcrumbs");
  nav.innerHTML = "";
  if (!state.currentDisk) return;

  const rootLetter = state.currentPath.split(/[\\/]/)[0];
  const rootCrumb = document.createElement("span");
  rootCrumb.className = "crumb" + (state.currentPath === state.currentDisk ? " current" : "");
  rootCrumb.textContent = rootLetter;
  rootCrumb.addEventListener("click", () => navigateTo(state.currentDisk));
  nav.appendChild(rootCrumb);

  const parts = state.currentPath.split(/[\\/]/).slice(1);
  let acc = parts[0] ? parts[0].split(":")[0] : "";
  parts.forEach((p, i) => {
    if (i === 0 && p.includes(":")) return; // already handled root letter
    acc += "/" + p;
    const sep = document.createElement("span");
    sep.className = "text-slate-600";
    sep.textContent = "/";
    nav.appendChild(sep);
    const c = document.createElement("span");
    const isLast = i === parts.length - 1;
    c.className = "crumb" + (isLast ? " current" : "");
    c.textContent = p;
    if (!isLast) {
      const target = acc;
      c.addEventListener("click", () => navigateTo(target));
    }
    nav.appendChild(c);
  });

  $("btn-up").classList.toggle("hidden", state.currentPath === state.currentDisk || !state.pathHistory.length);
}

async function navigateTo(path) {
  if (state.currentScanId) clearInterval(state.scanTimer), state.currentScanId = null;
  state.scanning = false;
  state.currentPath = path;
  state.lastScanData = null;
  renderBreadcrumbs();
  $("files-grid").innerHTML = `
    <div class="col-span-full flex justify-center py-10"><div class="spinner"></div></div>`;
  startScan(path);
}

$("btn-up").addEventListener("click", () => {
  const parent = state.pathHistory.pop();
  if (parent) navigateTo(parent);
});

function renderFiles(entries, error) {
  const grid = $("files-grid");
  grid.innerHTML = "";

  if (error) {
    grid.innerHTML = `<div class="col-span-full glass rounded-xl p-5 text-slate-400 text-sm">⚠ ${esc(error)}</div>`;
    return;
  }

  const dirs = entries.filter(e => e.is_dir);
  const files = entries.filter(e => !e.is_dir).sort((a, b) => b.size - a.size).slice(0, 60);

  if (!dirs.length && !files.length) {
    grid.innerHTML = `<div class="col-span-full text-center text-slate-500 py-12">Папка пуста</div>`;
    return;
  }

  const makeCard = (e) => {
    const card = document.createElement("div");
    card.className = "file-card";
    const icon = e.is_dir ? "📁" : fileIcon(e.name);
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <span class="text-xl">${icon}</span>
        <div class="actions flex gap-1.5">
          <button class="mini-btn act-open" title="Открыть в Проводнике">↗</button>
          ${e.is_dir ? "" : `<button class="mini-btn danger act-del" title="В корзину">🗑</button>`}
        </div>
      </div>
      <p class="text-[13px] font-medium text-slate-200 mt-2 truncate" title="${esc(e.path)}">${esc(e.name)}</p>
      <p class="text-[11px] text-slate-500 mt-0.5 font-mono">${e.is_dir ? "папка" : fmtBytes(e.size)}</p>`;

    if (e.is_dir) {
      card.addEventListener("click", (ev) => {
        if (ev.target.closest(".mini-btn")) return;
        state.pathHistory.push(state.currentPath);
        navigateTo(e.path);
      });
    } else {
      card.addEventListener("dblclick", () => window.pywebview.api.open_in_explorer(e.path));
    }

    card.querySelector(".act-open").addEventListener("click", (ev) => {
      ev.stopPropagation();
      window.pywebview.api.open_in_explorer(e.is_dir ? e.path : parentOf(e.path));
      toast(`Открыто в Проводнике`, "success");
    });
    const del = card.querySelector(".act-del");
    if (del) del.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const res = await window.pywebview.api.delete_item(e.path, settings.permanent);
      if (res.ok) {
        toast(settings.permanent ? t("permanentlyDeleted")(e.name) : t("movedToTrash")(e.name), "success");
        startScan(state.currentPath);
      } else {
        toast(res.error || "Не удалось удалить", "error");
      }
    });
    return card;
  };

  dirs.forEach(d => grid.appendChild(makeCard(d)));
  files.forEach(f => grid.appendChild(makeCard(f)));
}

function parentOf(path) {
  const idx = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  if (idx <= 0) return path;
  const parent = path.slice(0, idx);
  return /^[A-Za-z]:$/.test(parent) ? parent + "\\" : parent;
}

function fileIcon(name) {
  const ext = name.split(".").pop().toLowerCase();
  const map = { js:"📜", ts:"📜", py:"🐍", exe:"⚙️", msi:"📦", dll:"⚙️", zip:"🗜️", rar:"🗜️", "7z":"🗜️",
    png:"🖼️", jpg:"🖼️", jpeg:"🖼️", gif:"🖼️", svg:"🖼️", mp4:"🎬", mkv:"🎬", avi:"🎬", mp3:"🎵", wav:"🎵",
    pdf:"📕", doc:"📘", docx:"📘", txt:"📄", md:"📄", json:"{ }", html:"🌐", css:"🎨" };
  return map[ext] || "📄";
}

// ---------- clean tab ----------

async function loadJunk() {
  const res = await window.pywebview.api.scan_junk();
  const wrap = $("junk-cards");
  wrap.innerHTML = "";
  if (!res.targets.length) {
    wrap.innerHTML = `<div class="glass rounded-xl p-5 text-slate-400 text-sm">Мусор не найден — система чиста ✨</div>`;
  }
  res.targets.forEach(t => {
    const card = document.createElement("div");
    card.className = "junk-card";
    card.innerHTML = `
      <div class="flex items-center gap-4">
        <span class="text-2xl">🧹</span>
        <div>
          <p class="font-semibold text-white text-sm">${esc(t.name)}</p>
          <p class="text-[11px] text-slate-500 font-mono mt-0.5">${esc(t.path)} · ${t.count} файлов</p>
        </div>
      </div>
      <span class="font-mono font-bold text-cyan-300">${fmtBytes(t.size)}</span>`;
    wrap.appendChild(card);
  });

  const row = $("junk-total-row");
  if (res.total > 0) {
    row.classList.remove("hidden");
    row.style.display = "flex";
    $("junk-total-size").textContent = fmtBytes(res.total);
    $("btn-clean").disabled = false;
  } else {
    row.classList.add("hidden");
    $("btn-clean").disabled = true;
  }
}

$("btn-clean").addEventListener("click", async () => {
  const btn = $("btn-clean");
  btn.disabled = true;
  btn.querySelector("span").textContent = "Очистка…";
  const res = await window.pywebview.api.clean_junk();
  btn.querySelector("span").innerHTML = "✦&nbsp; Очистить сейчас";
  if (res.ok) {
    const out = $("clean-result");
    out.classList.remove("hidden");
    out.textContent = `✔ Освобождено ${fmtBytes(res.freed_bytes)} — файлы отправлены в корзину`;
    toast(`Очищено: ${fmtBytes(res.freed_bytes)}`, "success");
    loadJunk();
    if (state.currentDisk) { state.disks = await window.pywebview.api.get_disks(); renderDiskList(); updateSummary(); }
  } else {
    toast("Ошибка очистки", "error");
    btn.disabled = false;
  }
});

// ---------- duplicates tab ----------

async function startDuplicateScan() {
  if (!state.currentDisk) { toast(t("dup.noDisk"), "error"); return; }
  const res = await window.pywebview.api.start_duplicate_scan(state.currentDisk);
  if (res.error) { toast(res.error, "error"); return; }
  
  state.dupScanId = res.scan_id;
  $("btn-find-dups").disabled = true;
  $("dup-progress").classList.remove("hidden");
  $("dup-empty").classList.add("hidden");
  
  pollDuplicateStatus();
}

function pollDuplicateStatus() {
  if (state.dupTimer) clearTimeout(state.dupTimer);
  
  window.pywebview.api.get_duplicate_status(state.dupScanId).then(st => {
    if (!st || st.status === "unknown") return;
    
    // update progress bar
    const pct = Math.round(st.progress || 0);
    $("dup-bar").style.width = pct + "%";
    $("dup-pct").textContent = pct + "%";
    
    // phase label
    const phases = { walk: "phaseWalk", quick: "phaseQuick", full: "phaseFull" };
    $("dup-phase").textContent = t(`dup.${phases[st.phase] || "walk"}`);
    
    if (st.status === "done") {
      state.dupGroups = st.groups;
      state.dupReclaimable = st.reclaimable;
      state.dupScanId = null;
      $("btn-find-dups").disabled = false;
      $("dup-progress").classList.add("hidden");
      renderDuplicates();
      if (state.currentDisk) {
        window.pywebview.api.get_disks().then(d => { state.disks = d; renderDiskList(); updateSummary(); });
      }
    } else if (st.status === "error") {
      toast(st.error || t("dup.scanFailed"), "error");
      $("btn-find-dups").disabled = false;
      $("dup-progress").classList.add("hidden");
      state.dupScanId = null;
    } else {
      // still scanning — poll again
      state.dupTimer = setTimeout(pollDuplicateStatus, 500);
    }
  });
}

function renderDuplicates() {
  const groupsWrap = $("dup-groups");
  groupsWrap.innerHTML = "";
  
  if (state.dupGroups.length === 0) {
    $("dup-total-size").textContent = "–";
    $("dup-groups-count").textContent = "";
    $("btn-clean-dups").disabled = true;
    $("dup-empty").classList.remove("hidden");
    return;
  }
  
  $("dup-total-size").textContent = fmtBytes(state.dupReclaimable);
  $("dup-groups-count").textContent = t("dup.groupsCount")(state.dupGroups.length);
  $("btn-clean-dups").disabled = false;
  $("dup-empty").classList.add("hidden");
  toast(t("dup.found")(fmtBytes(state.dupReclaimable)), "success");
  
  state.dupGroups.forEach((grp, idx) => {
    const card = document.createElement("div");
    card.className = "glass dup-group-card p-4";
    
    let pathsHtml = grp.paths.map((p, i) => {
      const isKeep = (i === 0);
      return `
        <div class="dup-path-row pr-3 ${isKeep ? 'keep' : ''}">
          ${isKeep ? `<span class="dup-keep-tag">${t("dup.keepTag")}</span>` : ""}
          <span class="flex-1 font-mono text-slate-300 truncate" title="${esc(p)}">${esc(p)}</span>
          <button class="mini-btn" data-open="${i}" data-group="${idx}" title="${t("openInExplorer")}">📂</button>
          ${!isKeep ? `<button class="mini-btn danger" data-del="${i}" data-group="${idx}" title="${t("dup.deleteCopy")}">🗑</button>` : ""}
        </div>`;
    }).join("");
    
    card.innerHTML = `
      <div class="flex items-start justify-between gap-4 mb-3">
        <div>
          <p class="font-semibold text-white text-sm">${esc(grp.paths[0].split(/[\\/]/).pop())}</p>
          <p class="text-xs text-slate-500 font-mono mt-1">${fmtBytes(grp.size)}</p>
        </div>
        <span class="dup-badge">×${grp.paths.length}</span>
      </div>
      <div class="flex flex-col gap-2">${pathsHtml}</div>`;
    
    groupsWrap.appendChild(card);
  });
  
  // bind actions
  groupsWrap.querySelectorAll("[data-open]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const gIdx = +btn.dataset.group, pIdx = +btn.dataset.open;
      window.pywebview.api.open_in_explorer(state.dupGroups[gIdx].paths[pIdx]);
    });
  });
  
  groupsWrap.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const gIdx = +btn.dataset.group, pIdx = +btn.dataset.del;
      const grpSize = state.dupGroups[gIdx].size;
      const res = await window.pywebview.api.delete_item(state.dupGroups[gIdx].paths[pIdx], settings.permanent);
      if (res.ok) {
        state.dupGroups[gIdx].paths.splice(pIdx, 1);
        state.dupReclaimable -= grpSize;
        if (state.dupGroups[gIdx].paths.length <= 1) {
          state.dupGroups.splice(gIdx, 1);
        } else {
          state.dupGroups[gIdx].reclaimable = grpSize * (state.dupGroups[gIdx].paths.length - 1);
        }
        renderDuplicates();
        toast(t(settings.permanent ? "permanentlyDeleted" : "movedToTrash")(grp.paths[0].split(/[\\/]/).pop()), "success");
      } else {
        toast(res.error || t("dup.cleanErr"), "error");
      }
    });
  });
}

$("btn-find-dups").addEventListener("click", startDuplicateScan);

$("btn-clean-dups").addEventListener("click", async () => {
  if (state.dupGroups.length === 0) return;
  
  const btn = $("btn-clean-dups");
  btn.disabled = true;
  let totalFreed = 0;
  let errors = [];
  
  for (const grp of state.dupGroups) {
    // keep first file, delete all others
    for (let i = 1; i < grp.paths.length; i++) {
      const res = await window.pywebview.api.delete_item(grp.paths[i], settings.permanent);
      if (res.ok) {
        totalFreed += grp.size;
      } else {
        errors.push(grp.paths[i]);
      }
    }
  }
  
  btn.disabled = false;
  
  if (totalFreed > 0) {
    toast(settings.permanent ? t("dup.cleanDonePermanent")(fmtBytes(totalFreed)) : t("dup.cleanDone")(fmtBytes(totalFreed)), "success");
    state.dupGroups = [];
    state.dupReclaimable = 0;
    renderDuplicates();
    if (state.currentDisk) {
      window.pywebview.api.get_disks().then(d => { state.disks = d; renderDiskList(); updateSummary(); });
    }
  } else if (errors.length > 0) {
    toast(t("dup.cleanErr"), "error");
  } else {
    toast(t("dup.nothingToClean"), "info");
  }
});

// ---------- settings controls ----------

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab, false));
});

$("lang-ru").addEventListener("click", () => {
  if (settings.lang === "ru") return;
  settings.lang = "ru";
  saveSettings();
  syncSettingsUI();
  refreshUI();
});

$("lang-en").addEventListener("click", () => {
  if (settings.lang === "en") return;
  settings.lang = "en";
  saveSettings();
  syncSettingsUI();
  refreshUI();
});

THEMES.forEach(th => $("theme-" + th).addEventListener("click", () => {
  settings.theme = th;
  applyTheme();
  syncSettingsUI();
  saveSettings();
}));

$("btn-delete-mode").addEventListener("click", () => {
  settings.permanent = !settings.permanent;
  syncSettingsUI();
  saveSettings();
});

$("btn-hidden-files").addEventListener("click", () => {
  settings.showHidden = !settings.showHidden;
  syncSettingsUI();
  saveSettings();
  if (state.currentDisk) startScan(state.currentPath);
});

$("btn-clear-cache").addEventListener("click", async () => {
  await window.pywebview.api.clear_scan_cache();
  toast(t("settings.cacheCleared"), "success");
});

// ---------- boot ----------

window.addEventListener("pywebviewready", async () => {
  await loadSettings();
  applyI18n();
  switchTab("overview", true);
  renderDuplicates(); // init empty state
  loadDisks();
});
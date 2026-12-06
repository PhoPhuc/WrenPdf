const siteLabel = document.getElementById("siteLabel");
const siteBadge = document.getElementById("siteBadge");
const scribdTabs = document.getElementById("scribdTabs");
const tabDirect = document.getElementById("tabDirect");
const tabPrint = document.getElementById("tabPrint");

const directPanel = document.getElementById("directPanel");
const directDownloadBtn = document.getElementById("directDownloadBtn");
const directDownloadLabel = document.getElementById("directDownloadLabel");
const directProgressBar = document.getElementById("directProgressBar");
const directProgressText = document.getElementById("directProgressText");
const directStatus = document.getElementById("directStatus");
const directDetails = document.getElementById("directDetails");

const printPanel = document.getElementById("printPanel");
const speedRange = document.getElementById("speedRange");
const speedLabel = document.getElementById("speedLabel");
const printBtn = document.getElementById("printBtn");
const clearBtn = document.getElementById("clearBtn");
const clearBtnLabel = document.getElementById("clearBtnLabel");
const restoreBtn = document.getElementById("restoreBtn");
const printStatus = document.getElementById("printStatus");

const emptyPanel = document.getElementById("emptyPanel");
const emptyMessage = document.getElementById("emptyMessage");
const retryAlert = document.getElementById("retryAlert");
const retryAlertText = document.getElementById("retryAlertText");
const retryClearBtn = document.getElementById("retryClearBtn");

const STUDOCU_NS = "studocu-native-print";
const SPEED_STORAGE_KEY = "wrenpdf-scroll-speed";
const ATTEMPTS_STORAGE_KEY = "wrenpdf-download-attempts";
const RETRY_ALERT_THRESHOLD = 3;

const SPEEDS = {
  1: { label: "Chậm", scrollStep: 0.125, scribdFactor: 2.5 },
  2: { label: "Vừa", scrollStep: 0.25, scribdFactor: 1 },
  3: { label: "Nhanh", scrollStep: 0.5, scribdFactor: 0.65 },
  4: { label: "Rất nhanh", scrollStep: 1, scribdFactor: 0.35 }
};

let currentTab = null;
let site = "unknown"; // "studocu" | "scribd" | "scribd-embed" | "unknown"
let scribdDirectFrame = null;
let scribdPrintFrameId = null;
let scribdMode = "direct"; // "direct" | "print"
let studocuPollTimer = null;
let directPollTimer = null;
let directPreparing = false;
let directPrepError = null;

function setPrintStatus(message, isError = false) {
  printStatus.textContent = message;
  printStatus.classList.toggle("error", isError);
}

function setSiteHeader(label, badgeText, active = false) {
  siteLabel.textContent = label;
  siteBadge.textContent = badgeText;
  siteBadge.className = active ? "badge badge-active" : "badge badge-neutral";
}

function loadSavedSpeed() {
  const saved = localStorage.getItem(SPEED_STORAGE_KEY);
  if (saved && SPEEDS[saved]) speedRange.value = saved;
  speedLabel.textContent = SPEEDS[speedRange.value].label;
}

/* ==============================
   RETRY TRACKER (3x SAME FILE)
============================== */

function getDocumentKey() {
  const raw = scribdDirectFrame?.url || currentTab?.url || "";
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "").toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

function renderRetryAlert(count) {
  if (count >= RETRY_ALERT_THRESHOLD) {
    retryAlertText.textContent = `Bạn đã thử tải tài liệu này ${count} lần. Nếu không được, hãy xóa cookie rồi tải lại ngay.`;
    retryAlert.hidden = false;
  } else {
    retryAlert.hidden = true;
  }
}

async function getAttemptCount(docKey) {
  if (!docKey) return 0;
  try {
    const data = await chrome.storage.local.get(ATTEMPTS_STORAGE_KEY);
    return Number(data?.[ATTEMPTS_STORAGE_KEY]?.[docKey]) || 0;
  } catch {
    return 0;
  }
}

async function recordDownloadAttempt() {
  const docKey = getDocumentKey();
  if (!docKey) return 0;
  try {
    const data = await chrome.storage.local.get(ATTEMPTS_STORAGE_KEY);
    const map = { ...(data?.[ATTEMPTS_STORAGE_KEY] || {}) };
    const next = (Number(map[docKey]) || 0) + 1;
    delete map[docKey];
    map[docKey] = next;
    const keys = Object.keys(map);
    if (keys.length > 30) {
      for (const oldKey of keys.slice(0, keys.length - 30)) delete map[oldKey];
    }
    await chrome.storage.local.set({ [ATTEMPTS_STORAGE_KEY]: map });
    renderRetryAlert(next);
    return next;
  } catch {
    return 0;
  }
}

async function resetDownloadAttempt(docKey) {
  if (!docKey) return;
  try {
    const data = await chrome.storage.local.get(ATTEMPTS_STORAGE_KEY);
    const map = { ...(data?.[ATTEMPTS_STORAGE_KEY] || {}) };
    if (docKey in map) {
      delete map[docKey];
      await chrome.storage.local.set({ [ATTEMPTS_STORAGE_KEY]: map });
    }
  } catch { /* ignore */ }
  renderRetryAlert(0);
}

/* ==============================
   STUDOCU ENGINE
============================== */

function showStudocuState(state) {
  const message = state?.message || "Sẵn sàng";
  setPrintStatus(message, state?.phase === "error");
  const busy = state?.phase === "printing" || state?.phase === "preparing";
  printBtn.disabled = busy;
  speedRange.disabled = busy;
  restoreBtn.hidden = state?.phase !== "printing";
  if (state?.phase === "printing" && state?.textPageCount !== undefined) {
    let extra = ` — Có chữ: ${state.textPageCount} trang`;
    if (state.imageOnlyCount) extra += `, chỉ ảnh: ${state.imageOnlyCount} trang`;
    printStatus.textContent += extra;
  }
}

async function injectStudocu() {
  await chrome.scripting.insertCSS({ target: { tabId: currentTab.id }, files: ["native-print.css"] });
  await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, files: ["native-print.js"] });
}

async function sendStudocu(command, options) {
  const msg = { namespace: STUDOCU_NS, command, ...(options ? { options } : {}) };
  try {
    return await chrome.tabs.sendMessage(currentTab.id, msg);
  } catch {
    await injectStudocu();
    return await chrome.tabs.sendMessage(currentTab.id, msg);
  }
}

async function connectStudocu() {
  clearInterval(studocuPollTimer);
  showStudocuState(await sendStudocu("status"));
  studocuPollTimer = setInterval(async () => {
    try {
      const state = await chrome.tabs.sendMessage(currentTab.id, { namespace: STUDOCU_NS, command: "status" });
      showStudocuState(state);
    } catch {
      clearInterval(studocuPollTimer);
    }
  }, 500);
}

function reloadAndWait(tabId, timeoutMs = 20000) {
  return new Promise(resolve => {
    let sawLoading = false;
    const done = () => {
      chrome.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      resolve();
    };
    const listener = (id, info) => {
      if (id !== tabId) return;
      if (info.status === "loading") sawLoading = true;
      if (info.status === "complete" && sawLoading) done();
    };
    const timer = setTimeout(done, timeoutMs);
    chrome.tabs.onUpdated.addListener(listener);
    chrome.tabs.reload(tabId, { bypassCache: true });
  });
}

/* ==============================
   SCRIBD: FRAME DETECTION
============================== */

function chooseScribdDirectFrame(frames, activeUrl) {
  const embed = frames.find(f => /^https:\/\/www\.scribd\.com\/embeds\/\d+\/content(?:[/?#]|$)/i.test(f.url));
  if (embed) return { ...embed, isEmbed: true };
  if (/^https:\/\/(?:www\.)?scribd\.com\/(?:doc|document)\/\d+(?:[/?#]|$)/i.test(activeUrl)) {
    const main = frames.find(f => f.frameId === 0) || { frameId: 0, url: activeUrl };
    return { ...main, isEmbed: false };
  }
  return null;
}

async function getScribdPrintFrames(frames) {
  const found = [];
  for (const frame of frames || []) {
    try {
      const response = await chrome.tabs.sendMessage(currentTab.id, { type: "SNP_PING" }, { frameId: frame.frameId });
      if (response?.pageCount) found.push({ frameId: frame.frameId, pageCount: response.pageCount });
    } catch {
      /* Frame không có scribd-print.js hoặc không phải viewer */
    }
  }
  return found.sort((a, b) => b.pageCount - a.pageCount);
}

/* ==============================
   SCRIBD: DIRECT PDF ENGINE
============================== */

function renderDirectState(state) {
  const total = Number(state?.total) || 0;
  const completed = Number(state?.completed) || 0;
  const ratio = total > 0 ? Math.min(1, completed / total) : 0;
  const pct = Math.round(ratio * 100);

  directProgressBar.style.setProperty("--progress", String(ratio));
  directProgressText.textContent = `${pct}%`;

  directStatus.textContent = state?.message || state?.phase || "Sẵn sàng tải tài liệu Scribd.";
  directStatus.className = "status";
  if (state?.phase === "failed") directStatus.classList.add("error");
  else if (state?.phase === "complete") directStatus.classList.add("success");

  const parts = [];
  if (total) parts.push(`${completed}/${total} trang`);
  if (state?.textPages) parts.push(`${state.textPages} trang có chữ`);
  if (state?.decodedTextPages) parts.push(`${state.decodedTextPages} trang giải mã font`);
  if (state?.failures?.length) parts.push(`${state.failures.length} lỗi`);
  if (state?.queued?.length) parts.push(`${state.queued.length} đang chờ`);
  if (state?.sizeMiB) parts.push(`${state.sizeMiB} MiB`);
  if (state?.title) parts.push(state.title);

  let detailText = parts.join(", ");
  if (state?.unresolvedTextPages) {
    detailText += `\n${state.unresolvedTextPages} trang dùng font tùy chỉnh chưa giải mã hết chữ (hình ảnh vẫn giữ nguyên).`;
  }
  directDetails.textContent = detailText;

  const canStart = Boolean(scribdDirectFrame) && !directPreparing;
  directDownloadBtn.disabled = !canStart;
  directDownloadLabel.textContent = directPreparing
    ? "Đang chuẩn bị tải…"
    : state?.running
      ? "Thêm tài liệu này vào hàng đợi"
      : "Tải toàn bộ trang (PDF)";
}

async function refreshDirectStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ type: "get-status" });
    if (response?.ok && !directPrepError && (!directPreparing || response.state?.running)) {
      renderDirectState(response.state);
      return response.state;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function startDirectPolling() {
  clearInterval(directPollTimer);
  void refreshDirectStatus();
  directPollTimer = setInterval(() => void refreshDirectStatus(), 700);
}

/* ==============================
   SCRIBD MODE SWITCHING
============================== */

function setScribdMode(mode) {
  scribdMode = mode;
  const isDirect = mode === "direct";
  scribdTabs.dataset.active = isDirect ? "direct" : "print";
  tabDirect.classList.toggle("active", isDirect);
  tabDirect.setAttribute("aria-selected", String(isDirect));
  tabPrint.classList.toggle("active", !isDirect);
  tabPrint.setAttribute("aria-selected", String(!isDirect));
  directPanel.hidden = !isDirect;
  printPanel.hidden = isDirect;
}

tabDirect.addEventListener("click", () => setScribdMode("direct"));
tabPrint.addEventListener("click", () => setScribdMode("print"));

/* ==============================
   BUTTON HANDLERS
============================== */

speedRange.addEventListener("input", () => {
  speedLabel.textContent = SPEEDS[speedRange.value].label;
  localStorage.setItem(SPEED_STORAGE_KEY, speedRange.value);
});

directDownloadBtn.addEventListener("click", async () => {
  if (directPreparing || !currentTab?.id) return;
  await recordDownloadAttempt();
  directPrepError = null;
  directPreparing = true;
  renderDirectState({ phase: "detecting", message: "Đang tìm tài liệu Scribd…", completed: 0, total: 0, failures: [] });

  try {
    const frames = await chrome.webNavigation.getAllFrames({ tabId: currentTab.id });
    const frame = chooseScribdDirectFrame(frames || [], currentTab.url || "");
    if (!frame) {
      throw new Error("Không tìm thấy tài liệu Scribd hỗ trợ tải trực tiếp. Hãy mở trang /doc/, /document/ hoặc chờ khung xem trước tải xong.");
    }
    scribdDirectFrame = frame;

    renderDirectState({
      phase: "detecting",
      message: "Đang đọc danh sách trang và lấy phiên truy cập…",
      completed: 0,
      total: 0,
      failures: []
    });

    let prepared;
    try {
      prepared = await chrome.tabs.sendMessage(currentTab.id, { type: "prepare-job" }, { frameId: frame.frameId });
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId: currentTab.id, frameIds: [frame.frameId] },
        files: ["scribd-direct.js"]
      });
      prepared = await chrome.tabs.sendMessage(currentTab.id, { type: "prepare-job" }, { frameId: frame.frameId });
    }
    if (!prepared?.ok) throw new Error(prepared?.error || "Không đọc được dữ liệu trang Scribd.");

    renderDirectState({
      phase: "starting",
      message: `Tìm thấy ${prepared.job.pages.length} trang. Đang khởi chạy bộ dựng PDF…`,
      completed: 0,
      total: prepared.job.pages.length,
      failures: []
    });

    const started = await chrome.runtime.sendMessage({ type: "start-job", job: prepared.job });
    if (!started?.ok) throw new Error(started?.error || "Không khởi chạy được bộ dựng PDF.");

    directPreparing = false;
    if (started.duplicate) {
      renderDirectState({
        running: true,
        phase: "queued",
        message: "Tài liệu này đang được tải hoặc đã nằm trong hàng đợi.",
        completed: 0,
        total: prepared.job.pages.length,
        failures: []
      });
      return;
    }

    renderDirectState({
      running: true,
      phase: started.position > 0 ? "queued" : "starting",
      message: started.position > 0
        ? `Đã thêm vào hàng đợi (vị trí ${started.position}).`
        : `Tìm thấy ${prepared.job.pages.length} trang. Đang dựng PDF…`,
      completed: 0,
      total: prepared.job.pages.length,
      queued: started.position > 0 ? Array.from({ length: started.position }, () => ({})) : [],
      failures: [],
      title: prepared.job.title
    });
    await refreshDirectStatus();
  } catch (error) {
    directPreparing = false;
    directPrepError = {
      phase: "failed",
      message: error.message || "Không thể bắt đầu tải PDF.",
      completed: 0,
      total: 0,
      failures: []
    };
    renderDirectState(directPrepError);
  }
});

printBtn.addEventListener("click", async () => {
  await recordDownloadAttempt();
  printBtn.disabled = true;
  speedRange.disabled = true;
  try {
    const selected = SPEEDS[speedRange.value] || SPEEDS[2];
    if (site === "studocu") {
      showStudocuState(await sendStudocu("start", { scrollStep: selected.scrollStep }));
    } else if (scribdPrintFrameId !== null) {
      setPrintStatus("Đang cuộn nạp các trang và chuẩn bị bố cục in…");
      const prepared = await chrome.tabs.sendMessage(
        currentTab.id,
        { type: "SNP_START", options: { speedFactor: selected.scribdFactor } },
        { frameId: scribdPrintFrameId }
      );
      if (!prepared?.ok) throw new Error(prepared?.error || "Không chuẩn bị được các trang Scribd.");
      restoreBtn.hidden = false;
      setPrintStatus(`Đã chuẩn bị ${prepared.pageCount} trang. Đang mở hộp thoại In…`);
      await chrome.tabs.sendMessage(currentTab.id, { type: "SNP_PRINT" }, { frameId: scribdPrintFrameId });
      printBtn.disabled = false;
    }
  } catch (error) {
    setPrintStatus(error.message || "Không thể chuẩn bị trang in.", true);
    printBtn.disabled = false;
    speedRange.disabled = false;
  } finally {
    if (site !== "studocu") speedRange.disabled = false;
  }
});

restoreBtn.addEventListener("click", async () => {
  restoreBtn.disabled = true;
  try {
    if (site === "studocu") {
      showStudocuState(await sendStudocu("restore"));
    } else {
      const frames = await chrome.webNavigation.getAllFrames({ tabId: currentTab.id });
      for (const frame of frames || []) {
        try {
          await chrome.tabs.sendMessage(currentTab.id, { type: "SNP_RESTORE" }, { frameId: frame.frameId });
        } catch {
          /* Bỏ qua frame không liên quan */
        }
      }
      restoreBtn.hidden = true;
      setPrintStatus("Đã khôi phục trang Scribd.");
    }
  } catch (error) {
    setPrintStatus(error.message || "Không thể khôi phục trang.", true);
  } finally {
    restoreBtn.disabled = false;
  }
});

function reportCookieStatus(message, isError = false) {
  if (site === "studocu" || scribdMode === "print") {
    setPrintStatus(message, isError);
  } else {
    directPrepError = isError ? { phase: "failed", message, completed: 0, total: 0, failures: [] } : null;
    renderDirectState({
      phase: isError ? "failed" : "detecting",
      message,
      completed: 0,
      total: 0,
      failures: []
    });
  }
}

async function runClearCookiesAndReload() {
  const targetDomain = site === "studocu" ? "studocu" : "scribd";
  const label = targetDomain === "studocu" ? "Studocu" : "Scribd";
  const docKey = getDocumentKey();
  clearInterval(studocuPollTimer);
  clearInterval(directPollTimer);
  clearBtn.disabled = true;
  retryClearBtn.disabled = true;
  printBtn.disabled = true;
  directDownloadBtn.disabled = true;
  reportCookieStatus(`Đang quét và xóa cookie ${label}…`);
  try {
    const result = await chrome.runtime.sendMessage({
      type: "CLEAR_COOKIES",
      domain: targetDomain,
      tabId: currentTab?.id,
      url: currentTab?.url
    });
    if (!result?.ok) throw new Error(result?.error || "Không xóa được cookie.");
    await resetDownloadAttempt(docKey);
    reportCookieStatus(`Đã xóa ${result.count} cookie và dữ liệu ${label}. Đang tải lại trang…`);
    await reloadAndWait(currentTab.id);
    directPrepError = null;
    if (site === "studocu") {
      await connectStudocu();
    } else {
      await initialize();
    }
    clearBtn.disabled = false;
    retryClearBtn.disabled = false;
  } catch (error) {
    reportCookieStatus(`Lỗi: ${error.message}`, true);
    clearBtn.disabled = false;
    retryClearBtn.disabled = false;
    printBtn.disabled = false;
    directDownloadBtn.disabled = !scribdDirectFrame;
  }
}

clearBtn.addEventListener("click", runClearCookiesAndReload);
retryClearBtn.addEventListener("click", runClearCookiesAndReload);

/* ==============================
   INITIALIZE
============================== */

async function initialize() {
  loadSavedSpeed();
  [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = currentTab?.url || "";

  // 1. Studocu
  if (/^https?:\/\/(?:[^/]+\.)?studocu\.(?:com|vn)(?:\/|$)/i.test(url)) {
    site = "studocu";
    setSiteHeader("Studocu — In PDF & Xóa cookie", "Studocu", true);
    scribdTabs.hidden = true;
    directPanel.hidden = true;
    emptyPanel.hidden = true;
    printPanel.hidden = false;
    clearBtn.hidden = false;
    clearBtn.disabled = false;
    clearBtnLabel.textContent = "Xóa cookie Studocu & tải lại";
    renderRetryAlert(await getAttemptCount(getDocumentKey()));
    await connectStudocu();
    return;
  }

  // 2. Scribd (official page or embedded preview on third-party site)
  let frames = [];
  if (currentTab?.id && /^https?:\/\//i.test(url)) {
    try {
      frames = (await chrome.webNavigation.getAllFrames({ tabId: currentTab.id })) || [];
    } catch {
      frames = [];
    }
  }

  const isScribdHost = /^https:\/\/(?:[^/]+\.)?scribd\.com\//i.test(url);
  scribdDirectFrame = chooseScribdDirectFrame(frames, url);
  const printFrames = await getScribdPrintFrames(frames);
  const bestPrintFrame = printFrames[0] || null;
  scribdPrintFrameId = bestPrintFrame ? bestPrintFrame.frameId : null;

  if (isScribdHost || scribdDirectFrame || bestPrintFrame) {
    site = scribdDirectFrame?.isEmbed && !isScribdHost ? "scribd-embed" : "scribd";
    setSiteHeader(
      site === "scribd-embed" ? "Bản xem trước Scribd nhúng" : "Scribd — Tải trực tiếp / In PDF",
      site === "scribd-embed" ? "Scribd nhúng" : "Scribd",
      true
    );

    scribdTabs.hidden = false;
    emptyPanel.hidden = true;
    clearBtn.hidden = false;
    clearBtn.disabled = false;
    clearBtnLabel.textContent = "Xóa cookie Scribd & tải lại";
    renderRetryAlert(await getAttemptCount(getDocumentKey()));

    // Setup fallback print status
    if (bestPrintFrame) {
      setPrintStatus(`Tìm thấy ${bestPrintFrame.pageCount} trang trong trình xem Scribd.`);
      printBtn.disabled = false;
    } else {
      setPrintStatus("Chưa tìm thấy trình xem trang Scribd để in. Hãy mở tài liệu hoặc dùng tab Tải trực tiếp.", true);
      printBtn.disabled = true;
    }

    // Default to Direct Download if supported; otherwise Print fallback
    if (scribdDirectFrame) {
      setScribdMode("direct");
    } else if (bestPrintFrame) {
      setScribdMode("print");
    } else {
      setScribdMode("direct");
    }

    startDirectPolling();
    return;
  }

  // 3. Unsupported page — still show direct progress if a background Scribd download is active
  const bg = await refreshDirectStatus();
  if (bg?.running) {
    setSiteHeader("Đang tải PDF Scribd ở nền", "Đang tải", true);
    scribdTabs.hidden = true;
    printPanel.hidden = true;
    emptyPanel.hidden = true;
    clearBtn.hidden = true;
    directPanel.hidden = false;
    startDirectPolling();
    return;
  }

  setSiteHeader("Chưa mở trang hỗ trợ", "Chờ", false);
  scribdTabs.hidden = true;
  directPanel.hidden = true;
  printPanel.hidden = true;
  clearBtn.hidden = true;
  retryAlert.hidden = true;
  emptyPanel.hidden = false;
}

window.addEventListener("pagehide", () => {
  clearInterval(studocuPollTimer);
  clearInterval(directPollTimer);
});

initialize().catch(error => {
  setSiteHeader("Lỗi khởi tạo", "Lỗi", false);
  scribdTabs.hidden = true;
  directPanel.hidden = true;
  printPanel.hidden = true;
  emptyPanel.hidden = false;
  emptyMessage.textContent = error.message || "Không thể kết nối với trang hiện tại.";
});

const OFFSCREEN_URL = "builder.html";
let offscreenCreation = null;

function idleState(updatedAt = Date.now()) {
  return {
    running: false,
    phase: "idle",
    message: "Mở tài liệu Scribd hoặc bản xem trước rồi nhấn Tải PDF.",
    completed: 0,
    total: 0,
    textPages: 0,
    decodedTextPages: 0,
    unresolvedTextPages: 0,
    failures: [],
    queued: [],
    currentDocumentId: null,
    title: "",
    updatedAt
  };
}

async function getState() {
  const { downloadState } = await chrome.storage.session.get("downloadState");
  return downloadState || idleState(0);
}

async function setState(next) {
  await chrome.storage.session.set({ downloadState: next });
  return next;
}

chrome.runtime.onInstalled.addListener(() => {
  void setState(idleState());
});

chrome.runtime.onStartup.addListener(() => {
  void setState(idleState());
});

/* ==============================
   CLEAR SITE COOKIES (STUDOCU / SCRIBD)
============================== */

const ALLOWED_COOKIE_DOMAINS = new Set(["studocu", "scribd"]);

const SITE_ORIGINS = {
  studocu: [
    "https://www.studocu.com",
    "https://studocu.com",
    "https://www.studocu.vn",
    "https://studocu.vn"
  ],
  scribd: [
    "https://www.scribd.com",
    "https://scribd.com"
  ]
};

async function collectMatchingCookies(keyword, storeId) {
  const seen = new Map();
  const queries = [{ storeId }, { storeId, partitionKey: {} }];

  for (const query of queries) {
    try {
      const list = await chrome.cookies.getAll(query);
      for (const cookie of list) {
        if (!cookie.domain.toLowerCase().includes(keyword)) continue;
        const pk = cookie.partitionKey ? JSON.stringify(cookie.partitionKey) : "";
        const key = `${cookie.storeId}|${cookie.domain}|${cookie.path}|${cookie.name}|${pk}`;
        if (!seen.has(key)) seen.set(key, cookie);
      }
    } catch {
      /* Trình duyệt cũ không hỗ trợ partitionKey filter */
    }
  }

  return Array.from(seen.values());
}

async function removeSingleCookie(cookie) {
  const cleanDomain = cookie.domain.startsWith(".")
    ? cookie.domain.substring(1)
    : cookie.domain;
  const protocols = cookie.secure ? ["https:", "http:"] : ["http:", "https:"];

  for (const protocol of protocols) {
    const details = {
      url: `${protocol}//${cleanDomain}${cookie.path || "/"}`,
      name: cookie.name,
      storeId: cookie.storeId
    };
    if (cookie.partitionKey) {
      details.partitionKey = cookie.partitionKey;
    }

    try {
      const removed = await chrome.cookies.remove(details);
      if (removed) return true;
    } catch (err) {
      console.warn("WrenPdf: không xóa được cookie:", cookie.name, err);
    }
  }
  return false;
}

async function clearSiteCookies(keyword, { tabId, url } = {}) {
  if (!ALLOWED_COOKIE_DOMAINS.has(keyword)) {
    throw new Error(`Tên miền không được hỗ trợ: ${keyword}`);
  }

  const stores = await chrome.cookies.getAllCookieStores();
  const targetStoreIds = new Set(stores.map(s => s.id));
  if (stores.length === 0) targetStoreIds.add("0");

  let count = 0;
  const matchedOrigins = new Set(SITE_ORIGINS[keyword] || []);
  if (url) {
    try {
      matchedOrigins.add(new URL(url).origin);
    } catch { /* ignore invalid url */ }
  }

  for (const storeId of targetStoreIds) {
    const cookies = await collectMatchingCookies(keyword, storeId);
    for (const cookie of cookies) {
      const cleanDomain = cookie.domain.startsWith(".")
        ? cookie.domain.substring(1)
        : cookie.domain;
      matchedOrigins.add(`https://${cleanDomain}`);
      if (await removeSingleCookie(cookie)) {
        count++;
      }
    }
  }

  // Xóa triệt để cookie còn sót + localStorage/IndexedDB/Cache của các origin liên quan
  if (chrome.browsingData?.remove && matchedOrigins.size > 0) {
    try {
      await chrome.browsingData.remove(
        { origins: Array.from(matchedOrigins) },
        { cookies: true, localStorage: true, indexedDB: true, cacheStorage: true }
      );
    } catch (err) {
      console.warn("WrenPdf: browsingData.remove warning:", err);
    }
  }

  // Xóa sessionStorage/localStorage trực tiếp trên tab đang mở trước khi reload
  if (tabId) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          try { sessionStorage.clear(); } catch {}
          try { localStorage.clear(); } catch {}
        }
      });
    } catch {
      /* Bỏ qua nếu tab không cho inject */
    }
  }

  return count;
}

/* ==============================
   SCRIBD: OFFSCREEN PDF BUILDER
============================== */

async function createOffscreenDocumentIfMissing() {
  const url = chrome.runtime.getURL(OFFSCREEN_URL);
  if (chrome.runtime.getContexts) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [url]
    });
    if (contexts.length) return;
  } else if (await chrome.offscreen.hasDocument()) {
    return;
  }

  await chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ["DOM_PARSER", "BLOBS"],
    justification: "Render Scribd page DOM, assemble page canvases, and create the downloadable PDF blob."
  });
}

async function ensureOffscreenDocument() {
  if (!offscreenCreation) {
    offscreenCreation = createOffscreenDocumentIfMissing().finally(() => {
      offscreenCreation = null;
    });
  }
  return offscreenCreation;
}

async function startJob(job) {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({ type: "enqueue-job", job });
  if (!response?.ok) {
    const current = await getState();
    const message = response?.error || "Không thể khởi chạy bộ dựng PDF nền.";
    await setState({ ...current, running: false, phase: "failed", message, updatedAt: Date.now() });
    return { ok: false, error: message };
  }
  return response;
}

/* ==============================
   MESSAGE ROUTER
============================== */

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "CLEAR_COOKIES" || message?.type === "CLEAR_COOKIES_OLD_LOGIC") {
    (async () => {
      try {
        const domain = message?.type === "CLEAR_COOKIES" ? message.domain : "studocu";
        const count = await clearSiteCookies(domain, {
          tabId: message.tabId,
          url: message.url
        });
        sendResponse({ ok: true, count });
      } catch (error) {
        sendResponse({ ok: false, error: error.message });
      }
    })();
    return true;
  }

  if (message?.type === "start-job") {
    (async () => {
      try {
        const result = await startJob(message.job);
        sendResponse(result);
      } catch (error) {
        sendResponse({ ok: false, error: error.message });
      }
    })();
    return true;
  }

  if (message?.type === "get-status") {
    (async () => {
      try {
        const state = await getState();
        sendResponse({ ok: true, state });
      } catch (error) {
        sendResponse({ ok: false, error: error.message });
      }
    })();
    return true;
  }

  if (message?.type === "progress-update") {
    (async () => {
      try {
        const current = await getState();
        await setState({ ...current, ...message.update, updatedAt: Date.now() });
        sendResponse({ ok: true });
      } catch (error) {
        sendResponse({ ok: false, error: error.message });
      }
    })();
    return true;
  }

  if (message?.type === "save-pdf") {
    (async () => {
      try {
        const downloadId = await chrome.downloads.download({
          url: message.url,
          filename: message.filename,
          saveAs: true
        });
        sendResponse({ ok: true, downloadId });
      } catch (error) {
        sendResponse({ ok: false, error: error.message });
      }
    })();
    return true;
  }
});

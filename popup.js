import { cleanUrl, extractUrlFromText } from "./cleaner.js";
import { addHistoryItem, clearHistory, getHistory, getSettings } from "./storage.js";

const clipboardTitle = document.getElementById("clipboardTitle");
const clipboardPreview = document.getElementById("clipboardPreview");
const clipboardMeta = document.getElementById("clipboardMeta");
const clipboardButton = document.getElementById("clipboardButton");
const clipboardPaste = document.getElementById("clipboardPaste");
const clipboardPasteInput = document.getElementById("clipboardPasteInput");

const pageTitle = document.getElementById("pageTitle");
const pageUrlPreview = document.getElementById("pageUrlPreview");
const pageMeta = document.getElementById("pageMeta");
const pageCopyButton = document.getElementById("pageCopyButton");

const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const settingsButton = document.getElementById("settingsButton");

let clipboardResult = null;
let pageResult = null;
let clipboardRevision = 0;
let clipboardBusy = false;
let autoReadStarted = false;

function compactUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const path = `${url.pathname}${url.search}${url.hash}`;
    return `${url.hostname}${path === "/" ? "" : path}`;
  } catch {
    return rawUrl;
  }
}

function resultSummary(result) {
  if (!result?.valid) return "";
  if (!result.changed) return "Already clean";
  return `${result.removedCount} ${result.removedCount === 1 ? "tracking parameter" : "tracking parameters"} removed`;
}

function relativeTime(iso) {
  const delta = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(delta / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

async function renderHistory() {
  const history = (await getHistory()).slice(0, 5);
  historyList.replaceChildren();
  clearHistoryButton.hidden = history.length === 0;

  if (history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "Cleaned links will show up here.";
    historyList.appendChild(empty);
    return;
  }

  for (const item of history) {
    const row = document.createElement("div");
    row.className = "history-item";

    const body = document.createElement("div");
    const domain = document.createElement("div");
    domain.className = "history-domain";
    domain.textContent = item.domain;

    const url = document.createElement("div");
    url.className = "history-url";
    url.textContent = compactUrl(item.cleanUrl);
    url.title = item.cleanUrl;

    const meta = document.createElement("div");
    meta.className = "history-meta";
    const removedLabel = item.removedCount === 1 ? "1 tracker removed" : `${item.removedCount} trackers removed`;
    meta.textContent = `${removedLabel} · ${relativeTime(item.createdAt)}`;

    body.append(domain, url, meta);

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy-mini";
    copy.textContent = "Copy";
    copy.addEventListener("click", async () => {
      await navigator.clipboard.writeText(item.cleanUrl);
      copy.textContent = "Copied";
      setTimeout(() => { copy.textContent = "Copy"; }, 1200);
    });

    row.append(body, copy);
    historyList.appendChild(row);
  }
}

async function showClipboardText(text, revision, fromPaste = false) {
  const sourceUrl = extractUrlFromText(text);
  if (revision !== clipboardRevision) return null;

  if (!sourceUrl) {
    clipboardResult = null;
    clipboardTitle.textContent = fromPaste ? "No link in pasted text" : "No copied link found";
    clipboardPreview.textContent = fromPaste
      ? "Paste a full http or https link."
      : "Copy a link, then click Read copied link.";
    clipboardMeta.textContent = "Your clipboard was not changed.";
    clipboardButton.textContent = "Read copied link";
    clipboardPaste.hidden = false;
    return null;
  }

  const result = await cleanUrl(sourceUrl);
  if (revision !== clipboardRevision) return null;
  if (!result.valid) throw new Error("Clipboard URL could not be parsed.");

  clipboardResult = result;
  clipboardTitle.textContent = result.domain;
  clipboardPreview.textContent = compactUrl(result.cleanUrl);
  clipboardPreview.title = result.cleanUrl;
  clipboardMeta.textContent = resultSummary(result);
  clipboardButton.textContent = "Clean copied link";
  clipboardPaste.hidden = !fromPaste;
  return result;
}

async function readClipboard(copyAfterRead = false) {
  if (clipboardBusy) return;
  clipboardBusy = true;
  clipboardButton.disabled = true;
  const revision = ++clipboardRevision;
  let result = null;

  try {
    const clipboardText = await navigator.clipboard.readText();
    result = await showClipboardText(clipboardText, revision);
  } catch (error) {
    if (revision === clipboardRevision) {
      clipboardResult = null;
      clipboardTitle.textContent = "Clipboard access blocked";
      clipboardPreview.textContent = "Click Try reading clipboard, or paste the link below.";
      clipboardMeta.textContent = "Your clipboard was not changed.";
      clipboardButton.textContent = "Try reading clipboard";
      clipboardPaste.hidden = false;
    }
    console.error("Untrack clipboard read failed", error);
  } finally {
    clipboardBusy = false;
    clipboardButton.disabled = false;
  }

  if (copyAfterRead && result) {
    clipboardButton.disabled = true;
    try {
      await copyClipboardResult(result);
    } catch (error) {
      clipboardMeta.textContent = "Could not copy the clean link. Try again.";
      console.error("Untrack clipboard write failed", error);
    } finally {
      clipboardButton.disabled = false;
    }
  }
}

async function copyClipboardResult(result) {
  try {
    await navigator.clipboard.writeText(result.cleanUrl);
  } catch (error) {
    const response = await chrome.runtime.sendMessage({
      target: "background",
      type: "write-clipboard",
      text: result.cleanUrl
    });
    if (!response?.ok) throw new Error(response?.error || String(error));
  }

  try {
    await addHistoryItem(result, "clipboard_popup");
    await renderHistory();
  } catch (error) {
    console.error("Untrack history update failed", error);
  }
  clipboardButton.textContent = result.changed ? "Cleaned & copied" : "Copied";
  clipboardMeta.textContent = result.changed
    ? `${resultSummary(result)} · clipboard updated`
    : "Already clean · copied again";
  setTimeout(() => {
    if (clipboardResult === result) clipboardButton.textContent = "Clean copied link";
  }, 1400);
}

async function loadCurrentPage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const sourceUrl = tab?.url;

    if (!sourceUrl) {
      pageResult = null;
      pageTitle.textContent = "Current tab unavailable";
      pageUrlPreview.textContent = "";
      pageMeta.textContent = "Open a regular web page to clean its URL.";
      pageCopyButton.disabled = true;
      return;
    }

    pageResult = await cleanUrl(sourceUrl);
    if (!pageResult.valid) {
      pageTitle.textContent = "This page can't be cleaned";
      pageUrlPreview.textContent = sourceUrl;
      pageMeta.textContent = "Untrack currently handles http and https links.";
      return;
    }

    pageTitle.textContent = pageResult.domain;
    pageUrlPreview.textContent = compactUrl(pageResult.cleanUrl);
    pageUrlPreview.title = pageResult.cleanUrl;
    pageMeta.textContent = resultSummary(pageResult);
    pageCopyButton.disabled = false;
  } catch (error) {
    pageTitle.textContent = "Can't read this page";
    pageMeta.textContent = "Try another regular web page.";
    console.error(error);
  }
}

clipboardButton.addEventListener("click", async () => {
  if (!clipboardResult?.valid) {
    await readClipboard(true);
    return;
  }

  clipboardButton.disabled = true;
  try {
    await copyClipboardResult(clipboardResult);
  } catch (error) {
    clipboardMeta.textContent = "Could not copy the clean link. Try again.";
    console.error("Untrack clipboard write failed", error);
  } finally {
    clipboardButton.disabled = false;
  }
});

clipboardPasteInput.addEventListener("input", async () => {
  const revision = ++clipboardRevision;
  clipboardResult = null;
  clipboardButton.disabled = true;
  try {
    await showClipboardText(clipboardPasteInput.value, revision, true);
  } catch (error) {
    clipboardMeta.textContent = "Could not read that link.";
    console.error("Untrack pasted URL failed", error);
  } finally {
    if (revision === clipboardRevision && !clipboardBusy) clipboardButton.disabled = false;
  }
});

pageCopyButton.addEventListener("click", async () => {
  if (!pageResult?.valid) return;

  await navigator.clipboard.writeText(pageResult.cleanUrl);
  await addHistoryItem(pageResult, "popup_page");
  await renderHistory();

  pageCopyButton.textContent = "Copied";
  setTimeout(() => { pageCopyButton.textContent = "Copy clean page link"; }, 1400);
});

clearHistoryButton.addEventListener("click", async () => {
  await clearHistory();
  await renderHistory();
});

settingsButton.addEventListener("click", () => chrome.runtime.openOptionsPage());

async function startAutoRead() {
  if (autoReadStarted || !document.hasFocus()) return;
  autoReadStarted = true;
  try {
    if ((await getSettings()).autoReadClipboard) await readClipboard();
  } catch (error) {
    console.error("Untrack settings load failed", error);
  }
}

window.addEventListener("focus", startAutoRead);
if (document.hasFocus()) startAutoRead();
await Promise.all([loadCurrentPage(), renderHistory()]);

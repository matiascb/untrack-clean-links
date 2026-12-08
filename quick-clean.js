const MAX_COPIED_TEXT_LENGTH = 32768;
const PROMPT_DURATION_MS = 8000;

let enabled = false;
let revision = 0;
let copiedText = null;
let preview = null;
let promptHost = null;
let promptParts = null;
let dismissTimer = null;
let copying = false;
let recentlyWrittenUrl = null;

function dismissPrompt() {
  clearTimeout(dismissTimer);
  promptHost?.remove();
  promptHost = null;
  promptParts = null;
  preview = null;
  copiedText = null;
}

function scheduleDismiss(delay = PROMPT_DURATION_MS) {
  clearTimeout(dismissTimer);
  dismissTimer = setTimeout(dismissPrompt, delay);
}

function createPrompt() {
  const host = document.createElement("div");
  host.setAttribute("data-untrack-quick-clean", "");
  host.style.cssText = "all: initial; position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; pointer-events: none;";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
    <style>
      :host { color-scheme: light dark; }
      * { box-sizing: border-box; }
      .card {
        width: min(340px, calc(100vw - 32px)); padding: 15px; pointer-events: auto;
        border: 1px solid #cbd9d5; border-radius: 16px;
        background: #fff; color: #101716; box-shadow: 0 12px 36px rgba(0, 0, 0, .18);
        font: 14px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .title { margin: 0; font-size: 15px; font-weight: 700; }
      .detail { margin: 5px 0 13px; color: #52625e; overflow-wrap: anywhere; }
      .actions { display: flex; align-items: center; gap: 10px; }
      button { font: inherit; cursor: pointer; }
      .clean { border: 0; border-radius: 9px; padding: 8px 12px; background: #167b68; color: #fff; font-weight: 700; }
      .clean:hover { background: #116754; }
      .clean:disabled { opacity: .65; cursor: default; }
      .close { border: 0; padding: 0 2px; background: transparent; color: #52625e; font-size: 19px; line-height: 1; }
      .close:hover { color: #101716; }
      @media (prefers-color-scheme: dark) {
        .card { border-color: #435550; background: #1b2220; color: #f2f7f5; }
        .detail, .close { color: #b1c0ba; }
        .close:hover { color: #fff; }
        .clean { background: #37bfa6; color: #101716; }
        .clean:hover { background: #5ed8c2; }
      }
      @media (max-width: 480px) { :host { right: 16px; bottom: 16px; } }
    </style>
    <div class="card" role="status" aria-live="polite">
      <div class="top">
        <p class="title">Link copied</p>
        <button class="close" type="button" aria-label="Dismiss Untrack notice">×</button>
      </div>
      <p class="detail"></p>
      <div class="actions"><button class="clean" type="button">Clean &amp; copy</button></div>
    </div>`;

  const title = shadow.querySelector(".title");
  const detail = shadow.querySelector(".detail");
  const cleanButton = shadow.querySelector(".clean");
  shadow.querySelector(".close").addEventListener("click", dismissPrompt);
  cleanButton.addEventListener("click", cleanAndCopy);
  document.documentElement.appendChild(host);
  promptHost = host;
  promptParts = { title, detail, cleanButton };
}

function showPrompt(result, text) {
  dismissPrompt();
  preview = result;
  copiedText = text;
  createPrompt();
  const count = result.removedCount;
  promptParts.detail.textContent = `${result.domain} · ${count} tracking ${count === 1 ? "parameter" : "parameters"} found`;
  scheduleDismiss();
}

async function readCopiedText() {
  return navigator.clipboard.readText();
}

async function inspectClipboard() {
  if (!enabled || !document.hasFocus()) return;
  if (copying) {
    revision++;
    return;
  }
  const currentRevision = ++revision;

  try {
    const text = await readCopiedText();
    if (currentRevision !== revision || !enabled) return;
    if (text === recentlyWrittenUrl) return;
    recentlyWrittenUrl = null;

    if (text.length > MAX_COPIED_TEXT_LENGTH || !/https?:\/\//i.test(text)) {
      dismissPrompt();
      return;
    }

    const response = await chrome.runtime.sendMessage({
      target: "background",
      type: "quick-clean-preview",
      text
    });
    if (currentRevision !== revision || !enabled) return;
    if (response?.ok && response.result?.valid && response.result.changed) {
      showPrompt(response.result, text);
    } else {
      dismissPrompt();
    }
  } catch {
    if (currentRevision === revision) dismissPrompt();
  }
}

async function cleanAndCopy() {
  if (!preview || copiedText === null || copying) return;
  copying = true;
  const result = preview;
  const expectedText = copiedText;
  const currentPrompt = promptHost;
  const startRevision = revision;
  promptParts.cleanButton.disabled = true;

  try {
    const currentText = await readCopiedText();
    if (promptHost !== currentPrompt || !enabled) return;
    if (currentText !== expectedText || revision !== startRevision) {
      copying = false;
      dismissPrompt();
      await inspectClipboard();
      return;
    }

    try {
      await navigator.clipboard.writeText(result.cleanUrl);
    } catch {
      const response = await chrome.runtime.sendMessage({
        target: "background",
        type: "write-clipboard",
        text: result.cleanUrl
      });
      if (!response?.ok) throw new Error(response?.error || "Clipboard write failed.");
    }

    recentlyWrittenUrl = result.cleanUrl;
    if (promptHost === currentPrompt && promptParts) {
      promptParts.title.textContent = "Clean link copied";
      promptParts.detail.textContent = `${result.removedCount} tracking ${result.removedCount === 1 ? "parameter" : "parameters"} removed`;
      promptParts.cleanButton.textContent = "Copied";
      scheduleDismiss(2200);
    }

    try {
      await chrome.runtime.sendMessage({
        target: "background",
        type: "quick-clean-record",
        originalUrl: result.originalUrl,
        cleanUrl: result.cleanUrl
      });
    } catch {
      // The copied URL is still usable if optional history cannot be saved.
    }
  } catch {
    if (promptParts) {
      promptParts.detail.textContent = "Could not copy. Open Untrack to try again.";
      promptParts.cleanButton.disabled = false;
      scheduleDismiss();
    }
  } finally {
    copying = false;
  }
}

function setEnabled(nextEnabled) {
  const supported = Boolean(navigator.clipboard && "onclipboardchange" in navigator.clipboard);
  const shouldEnable = Boolean(nextEnabled && supported);
  if (enabled === shouldEnable) return;
  enabled = shouldEnable;

  if (enabled) {
    navigator.clipboard.addEventListener("clipboardchange", inspectClipboard);
  } else {
    navigator.clipboard?.removeEventListener("clipboardchange", inspectClipboard);
    revision++;
    dismissPrompt();
  }
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.settings) {
    setEnabled(changes.settings.newValue?.quickCleanPrompt);
  }
});

chrome.storage.local.get("settings")
  .then(({ settings }) => setEnabled(settings?.quickCleanPrompt))
  .catch(() => {});

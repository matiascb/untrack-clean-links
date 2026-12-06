import { clearHistory, getHistory, getSettings, saveSettings } from "./storage.js";

const version = document.getElementById("version");
const autoReadClipboardInput = document.getElementById("autoReadClipboard");
const saveHistoryInput = document.getElementById("saveHistory");
const saveOriginalUrlsInput = document.getElementById("saveOriginalUrls");
const clearHistoryButton = document.getElementById("clearHistory");
const historyCount = document.getElementById("historyCount");
const historyList = document.getElementById("historyList");
const status = document.getElementById("status");

version.textContent = "Version " + chrome.runtime.getManifest().version;

function showStatus(message) {
  status.textContent = message;
  setTimeout(() => {
    if (status.textContent === message) status.textContent = "";
  }, 1800);
}

function urlField(label, value, emptyMessage) {
  const field = document.createElement("div");
  field.className = "history-url-field";

  const heading = document.createElement("span");
  heading.className = "history-url-label";
  heading.textContent = label;

  const url = document.createElement("span");
  url.className = value ? "history-url" : "history-url history-url-missing";
  url.textContent = value || emptyMessage;

  field.append(heading, url);
  return field;
}

function renderHistory(history) {
  const items = Array.isArray(history) ? history : [];
  historyCount.textContent = items.length + " saved " + (items.length === 1 ? "link" : "links");
  clearHistoryButton.disabled = items.length === 0;
  historyList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "No saved links yet. New links appear here when Save cleaned links is on.";
    historyList.appendChild(empty);
    return;
  }

  for (const item of items) {
    const entry = document.createElement("article");
    entry.className = "history-entry";

    const details = document.createElement("div");
    details.className = "history-details";
    const date = new Date(item.createdAt);
    const dateLabel = Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    const removed = item.removedCount === 0
      ? "Already clean"
      : item.removedCount + " " + (item.removedCount === 1 ? "parameter" : "parameters") + " removed";
    details.textContent = [item.domain || "Link", dateLabel, removed].filter(Boolean).join(" · ");

    entry.append(
      details,
      urlField("Original", item.originalUrl, "Original URL was not saved"),
      urlField("Cleaned", item.cleanUrl, "Cleaned URL unavailable")
    );
    historyList.appendChild(entry);
  }
}

const [settings, history] = await Promise.all([getSettings(), getHistory()]);
autoReadClipboardInput.checked = settings.autoReadClipboard;
saveHistoryInput.checked = settings.saveHistory;
saveOriginalUrlsInput.checked = settings.saveOriginalUrls;
saveOriginalUrlsInput.disabled = !settings.saveHistory;
renderHistory(history);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.history) renderHistory(changes.history.newValue);
});

autoReadClipboardInput.addEventListener("change", async () => {
  await saveSettings({ autoReadClipboard: autoReadClipboardInput.checked });
  showStatus("Saved");
});

saveHistoryInput.addEventListener("change", async () => {
  await saveSettings({ saveHistory: saveHistoryInput.checked });
  saveOriginalUrlsInput.disabled = !saveHistoryInput.checked;
  showStatus("Saved");
});

saveOriginalUrlsInput.addEventListener("change", async () => {
  await saveSettings({ saveOriginalUrls: saveOriginalUrlsInput.checked });
  showStatus("Saved");
});

clearHistoryButton.addEventListener("click", async () => {
  await clearHistory();
  renderHistory([]);
  showStatus("History cleared");
});

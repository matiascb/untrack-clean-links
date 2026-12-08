import { clearHistory, getHistory, getSettings, saveSettings } from "./storage.js";

const version = document.getElementById("version");
const autoReadClipboardInput = document.getElementById("autoReadClipboard");
const quickCleanPromptInput = document.getElementById("quickCleanPrompt");
const saveHistoryInput = document.getElementById("saveHistory");
const saveOriginalUrlsInput = document.getElementById("saveOriginalUrls");
const clearHistoryButton = document.getElementById("clearHistory");
const historyCount = document.getElementById("historyCount");
const historyList = document.getElementById("historyList");
const activityLinks = document.getElementById("activityLinks");
const activityParameters = document.getElementById("activityParameters");
const activityDomains = document.getElementById("activityDomains");
const topWebsites = document.getElementById("topWebsites");
const topParameters = document.getElementById("topParameters");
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

function removedField(item) {
  const field = document.createElement("div");
  field.className = "history-url-field";

  const heading = document.createElement("span");
  heading.className = "history-url-label";
  heading.textContent = "Removed";

  const names = document.createElement("div");
  names.className = "history-removal-list";
  const removedParams = Array.isArray(item.removedParams)
    ? item.removedParams.filter((name) => typeof name === "string")
    : [];

  if (removedParams.length === 0) {
    const empty = document.createElement("span");
    empty.className = "history-removal-empty";
    empty.textContent = item.removedCount > 0 ? "Names unavailable for this entry" : "None";
    names.appendChild(empty);
  } else {
    for (const name of removedParams) {
      const pill = document.createElement("span");
      pill.className = "parameter-pill";
      pill.textContent = name;
      names.appendChild(pill);
    }
  }

  field.append(heading, names);
  return field;
}

function renderRanking(list, entries, unit, emptyMessage) {
  list.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement("li");
    empty.className = "activity-list-empty";
    empty.textContent = emptyMessage;
    list.appendChild(empty);
    return;
  }

  for (const [name, count] of entries.slice(0, 5)) {
    const item = document.createElement("li");
    const row = document.createElement("div");
    row.className = "activity-list-row";
    const label = document.createElement("span");
    label.textContent = name;
    const value = document.createElement("span");
    value.textContent = `${count} ${count === 1 ? unit : `${unit}s`}`;
    row.append(label, value);
    item.appendChild(row);
    list.appendChild(item);
  }
}

function renderActivity(items) {
  const cleanedItems = items.filter((item) => Number.isFinite(item.removedCount) && item.removedCount > 0);
  const domains = new Map();
  const parameters = new Map();
  let removedCount = 0;

  for (const item of cleanedItems) {
    removedCount += Number.isFinite(item.removedCount) ? Math.max(0, item.removedCount) : 0;
    if (typeof item.domain === "string" && item.domain) {
      domains.set(item.domain, (domains.get(item.domain) || 0) + 1);
    }
    if (Array.isArray(item.removedParams)) {
      for (const name of new Set(item.removedParams.filter((value) => typeof value === "string"))) {
        parameters.set(name, (parameters.get(name) || 0) + 1);
      }
    }
  }

  const sortCounts = (counts) => [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  activityLinks.textContent = String(cleanedItems.length);
  activityParameters.textContent = String(removedCount);
  activityDomains.textContent = String(domains.size);
  renderRanking(topWebsites, sortCounts(domains), "link", "No cleaned links in saved history");
  renderRanking(topParameters, sortCounts(parameters), "link", "No removed parameters in saved links");
}

function renderHistory(history) {
  const items = Array.isArray(history) ? history : [];
  renderActivity(items);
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
      urlField("Cleaned", item.cleanUrl, "Cleaned URL unavailable"),
      removedField(item)
    );
    historyList.appendChild(entry);
  }
}

const [settings, history] = await Promise.all([getSettings(), getHistory()]);
autoReadClipboardInput.checked = settings.autoReadClipboard;
quickCleanPromptInput.checked = settings.quickCleanPrompt;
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

quickCleanPromptInput.addEventListener("change", async () => {
  await saveSettings({ quickCleanPrompt: quickCleanPromptInput.checked });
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

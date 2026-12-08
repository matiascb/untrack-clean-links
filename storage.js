export const DEFAULT_SETTINGS = {
  autoReadClipboard: false,
  quickCleanPrompt: false,
  saveHistory: false,
  saveOriginalUrls: false,
  maxHistoryItems: 200
};

export async function getSettings() {
  const stored = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...(stored.settings || {}) };
}

export async function saveSettings(nextSettings) {
  const merged = { ...(await getSettings()), ...nextSettings };
  await chrome.storage.local.set({ settings: merged });
  return merged;
}

export async function getHistory() {
  const stored = await chrome.storage.local.get("history");
  return Array.isArray(stored.history) ? stored.history : [];
}

export async function addHistoryItem(result, source = "unknown") {
  const settings = await getSettings();
  if (!settings.saveHistory || !result?.valid) return;

  const history = await getHistory();
  const item = {
    id: crypto.randomUUID(),
    cleanUrl: result.cleanUrl,
    originalUrl: settings.saveOriginalUrls ? result.originalUrl : null,
    domain: result.domain,
    removedParams: result.removedParams,
    removedCount: result.removedCount,
    source,
    createdAt: new Date().toISOString()
  };

  const next = [item, ...history].slice(0, settings.maxHistoryItems);
  await chrome.storage.local.set({ history: next });
}

export async function clearHistory() {
  await chrome.storage.local.set({ history: [] });
}

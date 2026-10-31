import { clearHistory, getSettings, saveSettings } from "./storage.js";

const saveHistoryInput = document.getElementById("saveHistory");
const saveOriginalUrlsInput = document.getElementById("saveOriginalUrls");
const clearHistoryButton = document.getElementById("clearHistory");
const status = document.getElementById("status");

function showStatus(message) {
  status.textContent = message;
  setTimeout(() => {
    if (status.textContent === message) status.textContent = "";
  }, 1800);
}

const settings = await getSettings();
saveHistoryInput.checked = settings.saveHistory;
saveOriginalUrlsInput.checked = settings.saveOriginalUrls;
saveOriginalUrlsInput.disabled = !settings.saveHistory;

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
  showStatus("History cleared");
});

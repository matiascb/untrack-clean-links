import { cleanUrl } from "./cleaner.js";
import { addHistoryItem } from "./storage.js";

const OFFSCREEN_URL = "offscreen.html";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "untrack-link",
      title: "Copy clean link with Untrack",
      contexts: ["link"]
    });

    chrome.contextMenus.create({
      id: "untrack-page",
      title: "Copy clean page URL",
      contexts: ["page"]
    });
  });
});

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_URL);

  if (chrome.runtime.getContexts) {
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });
    if (contexts.length > 0) return;
  }

  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ["CLIPBOARD"],
      justification: "Copy cleaned URLs to the clipboard after an explicit user action."
    });
  } catch (error) {
    if (!String(error?.message || error).includes("Only a single offscreen document")) {
      throw error;
    }
  }
}

async function writeClipboard(text) {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({
    target: "offscreen",
    type: "copy-to-clipboard",
    text
  });

  if (!response?.ok) {
    throw new Error(response?.error || "Could not copy the cleaned URL.");
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== "background" || message?.type !== "write-clipboard") return;
  writeClipboard(message.text)
    .then(() => sendResponse({ ok: true }))
    .catch((error) => sendResponse({ ok: false, error: String(error) }));
  return true;
});

async function flashBadge(tabId, text) {
  if (!tabId) return;
  await chrome.action.setBadgeText({ tabId, text });
  setTimeout(() => chrome.action.setBadgeText({ tabId, text: "" }), 1600);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const sourceUrl = info.menuItemId === "untrack-link" ? info.linkUrl : info.pageUrl;
  if (!sourceUrl) return;

  try {
    const result = await cleanUrl(sourceUrl);
    if (!result.valid) {
      await flashBadge(tab?.id, "!");
      return;
    }

    await writeClipboard(result.cleanUrl);
    await addHistoryItem(result, info.menuItemId === "untrack-link" ? "context_link" : "context_page");
    await flashBadge(tab?.id, "✓");
  } catch (error) {
    console.error("Untrack context-menu error", error);
    await flashBadge(tab?.id, "!");
  }
});

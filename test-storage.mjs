import assert from "node:assert/strict";
import { addHistoryItem, clearHistory, getHistory, getSettings, saveSettings } from "./storage.js";

const values = {};
globalThis.chrome = {
  storage: {
    local: {
      async get(key) { return { [key]: values[key] }; },
      async set(next) { Object.assign(values, next); }
    }
  }
};

const result = {
  valid: true,
  originalUrl: "https://x.com/example/status/123?s=20",
  cleanUrl: "https://x.com/example/status/123",
  domain: "x.com",
  removedParams: ["s"],
  removedCount: 1
};

assert.deepEqual(
  (({ autoReadClipboard, quickCleanPrompt, saveHistory, saveOriginalUrls }) =>
    ({ autoReadClipboard, quickCleanPrompt, saveHistory, saveOriginalUrls }))(await getSettings()),
  { autoReadClipboard: false, quickCleanPrompt: false, saveHistory: false, saveOriginalUrls: false }
);

await addHistoryItem(result, "clipboard_popup");
assert.deepEqual(await getHistory(), [], "fresh installs must not save links");

await saveSettings({ saveHistory: true });
await addHistoryItem(result, "clipboard_popup");
assert.equal((await getHistory())[0].originalUrl, null, "original URL needs a separate opt-in");

await saveSettings({ saveOriginalUrls: true });
await addHistoryItem(result, "clipboard_popup");
assert.equal((await getHistory())[0].originalUrl, result.originalUrl);

await clearHistory();
assert.deepEqual(await getHistory(), []);

console.log("✓ history and original URL opt-in tests passed");

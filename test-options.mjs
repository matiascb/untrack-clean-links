import assert from "node:assert/strict";
import fs from "node:fs/promises";

class FakeElement {
  constructor() {
    this.children = [];
    this.listeners = new Map();
    this.textContent = "";
    this.checked = false;
    this.disabled = false;
  }

  addEventListener(type, listener) { this.listeners.set(type, listener); }
  async fire(type) { await this.listeners.get(type)?.(); }
  append(...children) { this.children.push(...children); }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
}

const elements = new Map();
const element = (id) => {
  if (!elements.has(id)) elements.set(id, new FakeElement());
  return elements.get(id);
};

const manifest = JSON.parse(await fs.readFile(new URL("./manifest.json", import.meta.url), "utf8"));
const first = {
  domain: "x.com",
  originalUrl: "https://x.com/example/status/123?a=xyz&s=20",
  cleanUrl: "https://x.com/example/status/123",
  removedParams: ["a", "s"],
  removedCount: 2,
  createdAt: "2026-11-02T12:00:00.000Z"
};
const withoutOriginal = {
  domain: "example.com",
  originalUrl: null,
  cleanUrl: "https://example.com/article",
  removedCount: 0,
  createdAt: "2026-11-01T12:00:00.000Z"
};
const storage = {
  settings: { autoReadClipboard: false, quickCleanPrompt: false, saveHistory: true, saveOriginalUrls: true },
  history: [first, withoutOriginal, ...Array.from({ length: 5 }, () => first)]
};
let onStorageChanged;

globalThis.document = {
  getElementById: element,
  createElement: () => new FakeElement()
};
globalThis.chrome = {
  runtime: { getManifest: () => manifest },
  storage: {
    local: {
      async get(key) { return { [key]: storage[key] }; },
      async set(values) { Object.assign(storage, values); }
    },
    onChanged: { addListener(listener) { onStorageChanged = listener; } }
  }
};

await import("./options.js");

const list = element("historyList");
assert.equal(element("version").textContent, "Version 0.3.0");
assert.equal(element("autoReadClipboard").checked, false);
assert.equal(element("quickCleanPrompt").checked, false);
assert.equal(element("historyCount").textContent, "7 saved links");
assert.equal(element("activityLinks").textContent, "6");
assert.equal(element("activityParameters").textContent, "12");
assert.equal(element("activityDomains").textContent, "1");
assert.equal(element("topWebsites").children[0].children[0].children[0].textContent, "x.com");
assert.equal(element("topWebsites").children[0].children[0].children[1].textContent, "6 links");
assert.equal(element("topParameters").children[0].children[0].children[0].textContent, "a");
assert.equal(element("topParameters").children[1].children[0].children[0].textContent, "s");
assert.equal(list.children.length, 7, "Settings should show every saved entry");
assert.equal(list.children[0].children[1].children[1].textContent, first.originalUrl);
assert.equal(list.children[0].children[2].children[1].textContent, first.cleanUrl);
assert.equal(list.children[0].children[3].children[1].children[0].textContent, "a");
assert.equal(list.children[0].children[3].children[1].children[1].textContent, "s");
assert.equal(
  list.children[1].children[1].children[1].textContent,
  "Original URL was not saved"
);

onStorageChanged({ history: { newValue: [withoutOriginal] } }, "local");
assert.equal(element("historyCount").textContent, "1 saved link");
assert.equal(element("activityLinks").textContent, "0");
assert.equal(element("activityParameters").textContent, "0");
assert.equal(element("activityDomains").textContent, "0");
assert.equal(list.children.length, 1);
assert.equal(list.children[0].children[3].children[1].children[0].textContent, "None");

await element("clearHistory").fire("click");
assert.deepEqual(storage.history, []);
assert.equal(element("historyCount").textContent, "0 saved links");
assert.equal(element("clearHistory").disabled, true);
assert.match(list.children[0].textContent, /No saved links yet/);

element("autoReadClipboard").checked = true;
await element("autoReadClipboard").fire("change");
assert.equal(storage.settings.autoReadClipboard, true);

element("quickCleanPrompt").checked = true;
await element("quickCleanPrompt").fire("change");
assert.equal(storage.settings.quickCleanPrompt, true);

console.log("✓ settings, removed-parameter breakdown, and saved-activity tests passed");

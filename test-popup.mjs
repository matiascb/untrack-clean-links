import assert from "node:assert/strict";
import fs from "node:fs/promises";

class FakeElement {
  constructor() {
    this.listeners = new Map();
    this.textContent = "";
    this.value = "";
    this.disabled = false;
    this.hidden = false;
    this.children = [];
  }

  addEventListener(type, listener) { this.listeners.set(type, listener); }
  async fire(type) { await this.listeners.get(type)?.(); }
  replaceChildren(...children) { this.children = children; }
  appendChild(child) { this.children.push(child); }
  append(...children) { this.children.push(...children); }
}

const elements = new Map();
const element = (id) => {
  if (!elements.has(id)) elements.set(id, new FakeElement());
  return elements.get(id);
};

let focused = false;
let readMode = "blocked";
let writeMode = "direct";
let reads = 0;
const writes = [];
const messages = [];
const windowListeners = new Map();
const storage = {};
const xUrl = "https://x.com/JulioAPolizzi/status/2115125452163657962?s=20";
const cleanXUrl = "https://x.com/JulioAPolizzi/status/2115125452163657962";
const rules = JSON.parse(await fs.readFile(new URL("./rules.json", import.meta.url), "utf8"));

globalThis.document = {
  getElementById: element,
  createElement: () => new FakeElement(),
  hasFocus: () => focused
};
globalThis.window = { addEventListener: (type, listener) => windowListeners.set(type, listener) };
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    clipboard: {
      async readText() {
        reads++;
        if (readMode === "blocked") throw new DOMException("Document is not focused.", "NotAllowedError");
        return xUrl;
      },
      async writeText(text) {
        if (writeMode === "blocked") throw new DOMException("Write blocked", "NotAllowedError");
        writes.push(text);
      }
    }
  }
});
globalThis.chrome = {
  runtime: {
    getURL: (path) => path,
    async sendMessage(message) { messages.push(message); return { ok: true }; },
    openOptionsPage() {}
  },
  tabs: { async query() { return [{ url: "https://example.com/?utm_source=test" }]; } },
  storage: {
    local: {
      async get(key) { return { [key]: storage[key] }; },
      async set(values) { Object.assign(storage, values); }
    }
  }
};
globalThis.fetch = async () => ({ ok: true, async json() { return rules; } });

await import("./popup.js");
assert.equal(reads, 0, "opening before focus should not read the clipboard");
assert.equal(element("clipboardButton").disabled, false);

focused = true;
windowListeners.get("focus")();
await new Promise((resolve) => setImmediate(resolve));
assert.equal(reads, 0, "clipboard must not be read on open without opt-in");

await element("clipboardButton").fire("click");
assert.equal(reads, 1, "clicking Read copied link explicitly reads the clipboard");
assert.equal(element("clipboardTitle").textContent, "Clipboard access blocked");
assert.equal(element("clipboardButton").disabled, false, "a failed read must not strand the button");
assert.equal(element("clipboardPaste").hidden, false);

readMode = "allowed";
await element("clipboardButton").fire("click");
assert.equal(writes.at(-1), cleanXUrl, "retry should read and copy the clean X link");
assert.equal(storage.history, undefined, "history must remain off by default");

element("clipboardPasteInput").value = xUrl;
await element("clipboardPasteInput").fire("input");
writeMode = "blocked";
await element("clipboardButton").fire("click");
assert.equal(messages.at(-1).type, "write-clipboard", "blocked direct writes should use the offscreen writer");
assert.equal(messages.at(-1).text, cleanXUrl);
assert.equal(storage.history, undefined);

console.log("✓ popup opt-in, retry, paste, and copy fallback tests passed");

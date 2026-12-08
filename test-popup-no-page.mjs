import assert from "node:assert/strict";

class FakeElement {
  constructor() {
    this.textContent = "";
    this.disabled = false;
    this.hidden = false;
    this.children = [];
  }

  addEventListener() {}
  replaceChildren(...children) { this.children = children; }
  appendChild(child) { this.children.push(child); }
  append(...children) { this.children.push(...children); }
}

const elements = new Map();
const element = (id) => {
  if (!elements.has(id)) elements.set(id, new FakeElement());
  return elements.get(id);
};

globalThis.document = {
  getElementById: element,
  createElement: () => new FakeElement(),
  hasFocus: () => false
};
globalThis.window = { addEventListener() {} };
globalThis.chrome = {
  runtime: { getURL: (path) => path },
  tabs: { async query() { return [{}]; } },
  storage: { local: { async get(key) { return { [key]: undefined }; } } }
};

const errors = [];
const originalConsoleError = console.error;
console.error = (...args) => errors.push(args);
try {
  await import("./popup.js");
} finally {
  console.error = originalConsoleError;
}

assert.equal(element("pageTitle").textContent, "Current tab unavailable");
assert.equal(element("pageMeta").textContent, "Open a regular web page to clean its URL.");
assert.equal(element("pageCopyButton").disabled, true);
assert.equal(element("clipboardButton").disabled, false);
assert.deepEqual(errors, [], "restricted Chrome pages must not register an extension error");

console.log("✓ restricted current-tab popup test passed");

import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { cleanUrlWithRules, extractUrlFromText } from "./cleaner.js";

const rules = JSON.parse(await fs.readFile(new URL("./rules.json", import.meta.url), "utf8"));

const cases = [
  {
    input: "https://example.com/article?id=123&utm_source=test&utm_campaign=launch",
    output: "https://example.com/article?id=123"
  },
  {
    input: "https://www.airbnb.com/rooms/123?guests=2&source_impression_id=abc&s=76",
    output: "https://www.airbnb.com/rooms/123?guests=2"
  },
  {
    input: "https://youtu.be/abc123?si=tracker&t=45",
    output: "https://youtu.be/abc123?t=45"
  },
  {
    input: "https://example.com/search?q=cats&unknown=keepme",
    output: "https://example.com/search?q=cats&unknown=keepme"
  },
  {
    input: "https://open.spotify.com/track/123?si=abc&utm_medium=copy-link",
    output: "https://open.spotify.com/track/123"
  },
  {
    input: "https://x.com/matias/status/2121992577566359707?a=y5jQUDdZsv3rqf4BxLI&s=20",
    output: "https://x.com/matias/status/2121992577566359707"
  },
  {
    input: "https://twitter.com/matias/status/2121992577566359707?a=share&lang=en",
    output: "https://twitter.com/matias/status/2121992577566359707?lang=en"
  },
  {
    input: "https://example.com/article?a=section&utm_source=x",
    output: "https://example.com/article?a=section"
  }
];

for (const testCase of cases) {
  const result = cleanUrlWithRules(testCase.input, rules);
  assert.equal(result.valid, true);
  assert.equal(result.cleanUrl, testCase.output);
}

console.log(`✓ ${cases.length} cleaner tests passed`);

assert.equal(
  extractUrlFromText("Check this out: https://x.com/JulioAPolizzi/status/2115125452163657962?s=20"),
  "https://x.com/JulioAPolizzi/status/2115125452163657962?s=20"
);
assert.equal(extractUrlFromText("nothing to clean here"), null);
console.log("✓ clipboard URL extraction tests passed");

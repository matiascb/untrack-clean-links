let cachedRules = null;

export async function loadRules() {
  if (cachedRules) return cachedRules;
  const response = await fetch(chrome.runtime.getURL("rules.json"));
  if (!response.ok) throw new Error("Unable to load Untrack rules.");
  cachedRules = await response.json();
  return cachedRules;
}

function normalizeHost(hostname) {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function matchingDomainRules(hostname, domains = {}) {
  const host = normalizeHost(hostname);
  const matches = [];

  for (const [domain, ruleSet] of Object.entries(domains)) {
    const normalizedDomain = normalizeHost(domain);
    if (host === normalizedDomain || host.endsWith(`.${normalizedDomain}`)) {
      matches.push(ruleSet);
    }
  }

  return matches;
}

function normalizeRuleSet(ruleSet = {}) {
  return {
    exact: new Set((ruleSet.exact || []).map((value) => value.toLowerCase())),
    prefix: (ruleSet.prefix || []).map((value) => value.toLowerCase())
  };
}

function shouldRemove(name, ruleSets) {
  const normalizedName = name.toLowerCase();

  return ruleSets.some(({ exact, prefix }) => {
    if (exact.has(normalizedName)) return true;
    return prefix.some((candidate) => normalizedName.startsWith(candidate));
  });
}


export function extractUrlFromText(input) {
  const text = String(input || "").trim();
  if (!text) return null;

  try {
    const direct = new URL(text);
    if (direct.protocol === "http:" || direct.protocol === "https:") return text;
  } catch {
    // Fall through and look for an http(s) URL inside copied text.
  }

  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return null;

  let candidate = match[0].replace(/[.,;!?]+$/, "");
  while (candidate.endsWith(")")) {
    const opens = (candidate.match(/\(/g) || []).length;
    const closes = (candidate.match(/\)/g) || []).length;
    if (closes <= opens) break;
    candidate = candidate.slice(0, -1);
  }

  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? candidate : null;
  } catch {
    return null;
  }
}

export function cleanUrlWithRules(rawUrl, rules) {
  const originalUrl = String(rawUrl || "").trim();
  if (!originalUrl) {
    return { valid: false, reason: "empty_url" };
  }

  let url;
  try {
    url = new URL(originalUrl);
  } catch {
    return { valid: false, reason: "invalid_url" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { valid: false, reason: "unsupported_scheme" };
  }

  const globalRules = normalizeRuleSet(rules.global);
  const domainRules = matchingDomainRules(url.hostname, rules.domains).map(normalizeRuleSet);
  const activeRuleSets = [globalRules, ...domainRules];
  const kept = new URLSearchParams();
  const removed = [];

  for (const [name, value] of url.searchParams.entries()) {
    if (shouldRemove(name, activeRuleSets)) {
      removed.push(name);
    } else {
      kept.append(name, value);
    }
  }

  const nextSearch = kept.toString();
  url.search = nextSearch ? `?${nextSearch}` : "";

  return {
    valid: true,
    originalUrl,
    cleanUrl: url.toString(),
    domain: normalizeHost(url.hostname),
    removedParams: [...new Set(removed)],
    removedCount: removed.length,
    changed: removed.length > 0
  };
}

export async function cleanUrl(rawUrl) {
  const rules = await loadRules();
  return cleanUrlWithRules(rawUrl, rules);
}

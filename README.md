# Untrack

Untrack is a small Chrome extension for copying links without known tracking query parameters. It cleans URLs locally and leaves parameters it does not recognize in place.

**Status:** version 0.2.2, an experimental Manifest V3 build for personal testing. It has not been published to the Chrome Web Store.

## What it does

- **Copied link:** Copy a link from a site or app, open Untrack, review the cleaned preview, and click **Clean copied link** to replace the clipboard contents. Untrack can find the first HTTP or HTTPS URL inside copied text.
- **Current tab:** Open Untrack on a web page and click **Copy clean page link**.
- **Context menu:** Right-click a link and choose **Copy clean link with Untrack**, or right-click a page and choose **Copy clean page URL**. A brief ✓ badge indicates a successful copy.
- **Local history:** See recent links in the popup and the full saved history in Settings, with original and cleaned URLs. Clear history or change what is saved.

For example:

~~~text
https://x.com/JulioAPolizzi/status/2115125452163657962?s=20
→ https://x.com/JulioAPolizzi/status/2115125452163657962
~~~

Untrack removes matching query parameters. It does not expand short links, follow redirects, change the destination domain, or remove tracking embedded in a URL path.

## Install for local testing

1. Download or clone this repository.
2. Open <code>chrome://extensions</code> in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the repository folder, the one containing <code>manifest.json</code>.
4. Pin Untrack to the toolbar if you want quick access.

The manifest requires Chrome 109 or newer. There is no build step or dependency installation. After editing the source, click **Reload** on the Untrack card in <code>chrome://extensions</code>.

If another unpacked copy of Untrack is already installed from a different folder, remove that copy to avoid two toolbar actions.

## Use the copied-link flow

1. Use a site's **Copy link** action, such as **Share → Copy link** on X.
2. Open Untrack from the toolbar. Once the popup has focus, it tries to read the clipboard and shows a preview and the number of parameters it would remove.
3. Click **Clean copied link**, then paste the cleaned URL where you need it.

If Chrome blocks the initial read, click **Try reading clipboard**. If it is still blocked, paste the URL into the field in the top card and click **Clean copied link**. The button remains available after a failed read. Chrome may reject a clipboard read before the popup gains focus, and the operating system may also restrict clipboard access.

Only HTTP and HTTPS URLs are accepted. If copied text contains multiple URLs, Untrack uses the first one it finds.

## Rules and limits

The cleaning rules are in [rules.json](rules.json). They include common tracking parameters such as <code>utm_*</code>, <code>fbclid</code>, and <code>gclid</code>, plus rules for Airbnb, Amazon, YouTube, Spotify, X/Twitter, LinkedIn, Reddit, Instagram, and TikTok. Domain rules apply to the named domain and its subdomains.

Unknown parameters are kept. This is a conservative rule list, not a guarantee that every cleaned link will work or that every tracker will be removed. Some query parameters can affect a site's behavior, and the browser's URL parser may normalize URL encoding while rebuilding a query string. Check important links before sharing them.

To propose a rule change, include a real example URL, explain why the parameter is only used for tracking, and add a case to [test-cleaner.mjs](test-cleaner.mjs). Avoid removing parameters when their purpose is uncertain.

## Privacy and storage

URL cleaning happens inside the extension. This version has no account, backend, analytics, remote rules, URL uploads, or Chrome Sync. It reads clipboard text when the popup gains focus or when you explicitly retry; it writes a cleaned URL only after you choose a copy action.

History uses <code>chrome.storage.local</code> in the current Chrome profile. **History is on by default, and it stores both the original and cleaned URL by default.** It keeps up to 200 entries; the popup shows the five most recent, while Settings lists every saved entry with its original and cleaned URL. Entries saved while original-URL storage was off show “Original URL was not saved.” URLs can contain private information, including tokens or search terms. In **Settings**, you can turn off future history saves, turn off future original-URL saves, and clear existing history. Changing either setting does not erase entries already saved; use **Clear local history** for that. Settings also displays the installed extension version.

The manifest requests these permissions:

| Permission | Why it is used |
| --- | --- |
| <code>activeTab</code> | Read the current page URL when you open the popup. |
| <code>clipboardRead</code> | Read a link copied elsewhere for the copied-link flow. |
| <code>clipboardWrite</code> | Copy the cleaned URL. |
| <code>contextMenus</code> | Add the two right-click actions. |
| <code>offscreen</code> | Copy from the background context menu and provide a copy fallback in Manifest V3. |
| <code>storage</code> | Keep settings and local history. |

## Development and tests

The extension uses plain JavaScript, HTML, and CSS. No package manager or bundler is required.

~~~sh
node test-cleaner.mjs
node test-popup.mjs
node test-options.mjs
~~~

The cleaner test covers representative global and domain rules, including the X example. The popup test covers a focus-related read failure, a click retry, manual paste, and the offscreen copy fallback. The Settings test covers the version, full saved history, missing original URLs, live updates, and clearing history. These tests run with Node.js 22. The copied-link read and both normal and fallback writes were also checked in Chrome for Testing 156 on macOS.

For a manual browser check, try a copied X link, a current-tab link with <code>utm_source</code>, and both context-menu actions. Also verify the paste fallback by denying clipboard access or testing a browser state where the read is blocked.

| File | Purpose |
| --- | --- |
| <code>manifest.json</code> | Manifest V3 entry point and permissions. |
| <code>rules.json</code>, <code>cleaner.js</code> | Rule definitions and URL cleaning. |
| <code>popup.html</code>, <code>popup.css</code>, <code>popup.js</code> | Copied-link and current-tab UI. |
| <code>background.js</code>, <code>offscreen.html</code>, <code>offscreen.js</code> | Context menus and background clipboard copy. |
| <code>storage.js</code>, <code>options.html</code>, <code>options.css</code>, <code>options.js</code> | Local history and settings. |

## Release status

This repository is a prototype. Before a public release, the rule list and link behavior need broader testing, the history defaults need a privacy review, and the Chrome Web Store listing and privacy disclosures need to match the actual behavior. A store upload ZIP must contain <code>manifest.json</code> at the ZIP root; selecting this repository folder is intended for unpacked installation.

No open source license has been selected yet. Making the repository public and choosing a license are separate release decisions.

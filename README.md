# Untrack

Untrack is a small Chrome extension for copying links without known tracking query parameters. It cleans URLs locally and leaves parameters it does not recognize in place.

**Version:** 0.2.5 (Manifest V3). See the [privacy policy](PRIVACY.md) and [MIT license](LICENSE).

## What it does

- **Copied link:** Copy a link from a site or app, open Untrack, and click **Read copied link** to preview the result. Click **Clean copied link** to replace the clipboard contents. You can opt in to automatic clipboard preview in Settings. Untrack can find the first HTTP or HTTPS URL inside copied text.
- **Current tab:** Open Untrack on a web page and click **Copy clean page link**. Chrome's internal pages do not provide a cleanable page URL.
- **Context menu:** Right-click a link and choose **Copy clean link with Untrack**, or right-click a page and choose **Copy clean page URL**. A brief ✓ badge indicates a successful copy.
- **Local history:** See recent links in the popup and the full saved history in Settings, with original and cleaned URLs. Clear history or change what is saved.

For example:

~~~text
https://x.com/matias/status/2121992577566359707?a=y5jQUDdZsv3rqf4BxLI&s=20
→ https://x.com/matias/status/2121992577566359707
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
2. Open Untrack from the toolbar and click **Read copied link**. It reads the clipboard and shows a preview and the number of parameters it would remove. You can enable automatic preview in Settings if you prefer the popup to read the clipboard when it opens.
3. Click **Clean copied link**, then paste the cleaned URL where you need it.

If Chrome blocks the read, click **Try reading clipboard**. If it is still blocked, paste the URL into the field in the top card and click **Clean copied link**. The button remains available after a failed read. Chrome may reject a clipboard read before the popup gains focus, and the operating system may also restrict clipboard access.

Only HTTP and HTTPS URLs are accepted. If copied text contains multiple URLs, Untrack uses the first one it finds.

## Rules and limits

The cleaning rules are in [rules.json](rules.json). They include common tracking parameters such as <code>utm_*</code>, <code>fbclid</code>, and <code>gclid</code>, plus rules for Airbnb, Amazon, YouTube, Spotify, X/Twitter, LinkedIn, Reddit, Instagram, and TikTok. Domain rules apply to the named domain and its subdomains.

Unknown parameters are kept. This is a conservative rule list, not a guarantee that every cleaned link will work or that every tracker will be removed. Some query parameters can affect a site's behavior, and the browser's URL parser may normalize URL encoding while rebuilding a query string. Check important links before sharing them.

To propose a rule change, include a real example URL, explain why the parameter is only used for tracking, and add a case to [test-cleaner.mjs](test-cleaner.mjs). Avoid removing parameters when their purpose is uncertain.

## Privacy and storage

URL cleaning happens inside the extension. Untrack has no account, backend, analytics, remote rules, URL uploads, or Chrome Sync. It reads clipboard text when you click **Read copied link** or, if you opt in, when the popup opens. It writes a cleaned URL only after you choose a copy action.

History uses <code>chrome.storage.local</code> in the current Chrome profile. **History and original-URL storage are off by default.** If you turn on history, it keeps up to 200 entries; the popup shows the five most recent, while Settings lists every saved entry with its original and cleaned URL when the original was saved. Entries saved while original-URL storage was off show “Original URL was not saved.” URLs can contain private information, including tokens or search terms. In **Settings**, you can change future history and original-URL saves and clear existing history. Changing either setting does not erase entries already saved; use **Clear local history** for that. If you used an earlier build, its saved history remains until you clear it. Settings also displays the installed extension version. See the full [privacy policy](PRIVACY.md).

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
node test-popup-no-page.mjs
node test-options.mjs
node test-storage.mjs
~~~

The cleaner test covers representative global and domain rules, including the X example. The popup test covers clipboard opt-in, a blocked read, a click retry, manual paste, and the offscreen copy fallback. A separate popup test covers opening Untrack when Chrome does not expose the current tab URL. The Settings test covers the version, full saved history, missing original URLs, live updates, and clearing history. The storage test checks that history and original URLs need separate opt-ins. These tests run with Node.js 22. The copied-link read and both normal and fallback writes were also checked in Chrome for Testing 156 on macOS in an earlier build; version 0.2.5 still needs its own manual browser check before store submission.

For a manual browser check, try a copied X link, a current-tab link with <code>utm_source</code>, and both context-menu actions. Also verify the paste fallback by denying clipboard access or testing a browser state where the read is blocked.

| File | Purpose |
| --- | --- |
| <code>manifest.json</code> | Manifest V3 entry point and permissions. |
| <code>rules.json</code>, <code>cleaner.js</code> | Rule definitions and URL cleaning. |
| <code>popup.html</code>, <code>popup.css</code>, <code>popup.js</code> | Copied-link and current-tab UI. |
| <code>background.js</code>, <code>offscreen.html</code>, <code>offscreen.js</code> | Context menus and background clipboard copy. |
| <code>storage.js</code>, <code>options.html</code>, <code>options.css</code>, <code>options.js</code> | Local history and settings. |

## Release

The source is available under the [MIT license](LICENSE). The draft [Chrome Web Store listing](STORE_LISTING.md) includes privacy and permission explanations and reviewer test steps. The [privacy policy](PRIVACY.md) describes local processing and optional history.

Run `./scripts/package.sh` to create the store ZIP in `.release/`. The ZIP contains only extension files with `manifest.json` at its root. The extension can also be loaded unpacked from the repository folder for local testing.

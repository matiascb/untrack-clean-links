# Untrack

Untrack is a small Chrome extension for copying links without known tracking query parameters. It cleans URLs locally and leaves parameters it does not recognize in place.

**Version:** 0.3.0 (Manifest V3). See the [privacy policy](PRIVACY.md) and [MIT license](LICENSE).

## What it does

- **Quick clean prompt:** Opt in under Settings → Clipboard. On HTTPS web pages in Chrome 145 or newer, Untrack checks the clipboard when it changes and shows a small notice only when a copied link has known tracking parameters. Click **Clean & copy** to replace that link on the clipboard. The notice closes after a few seconds. It also detects links copied through page buttons that use the Clipboard API; X's **Share → Copy link** is the intended workflow to check before release.
- **Copied link in the popup:** Copy a link from a site or app, open Untrack, and click **Read copied link** to preview the result. Click **Clean copied link** to replace the clipboard contents. You can separately opt in to automatic clipboard preview when the popup opens. Untrack can find the first HTTP or HTTPS URL inside copied text.
- **Current tab:** Open Untrack on a web page and click **Copy clean page link**. Chrome's internal pages do not provide a cleanable page URL.
- **Context menu:** Right-click a link and choose **Copy clean link with Untrack**, or right-click a page and choose **Copy clean page URL**. A brief ✓ badge indicates a successful copy.
- **Local history:** See recent links in the popup and the full saved history in Settings, with original and cleaned URLs and the names of removed parameters. Settings also summarizes saved activity and shows the link domains cleaned most often. Clear history or change what is saved.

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

The manifest requires Chrome 109 or newer; the quick clean prompt requires Chrome 145 or newer. There is no build step or dependency installation. After editing the source, click **Reload** on the Untrack card in <code>chrome://extensions</code> and refresh web pages to load the updated page script.

If another unpacked copy of Untrack is already installed from a different folder, remove that copy to avoid two toolbar actions.

## Use the quick clean prompt

1. In Untrack Settings, turn on **Show a quick clean prompt after copying a link**. This is off by default. If you just loaded or updated the extension, refresh open web pages.
2. On a regular web page, copy a URL with known tracking parameters. For example, on X choose **Share → Copy link**.
3. When the notice appears, click **Clean & copy**. The clipboard now contains the cleaned URL. You can dismiss the notice or let it close automatically.

The notice appears only when Untrack can remove at least one known tracking parameter. It checks that the copied text has not changed before replacing it. It works on HTTPS pages while they are focused; Chrome's internal pages, HTTP pages, and other apps cannot display the in-page notice. If Chrome blocks clipboard reading, use the popup instead. On Chrome versions before 145, the prompt is unavailable and the manual workflows still work.

## Use the popup copied-link flow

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

URL cleaning happens inside the extension. Untrack has no account, backend, usage telemetry, remote rules, URL uploads, or Chrome Sync. It reads clipboard text when you click **Read copied link**, when the popup opens if you enable automatic preview, or after clipboard changes on focused web pages if you enable the quick clean prompt. The quick clean setting is off by default. Untrack does not save unrelated copied text. It writes a cleaned URL only after you choose a copy action.

History uses <code>chrome.storage.local</code> in the current Chrome profile. **History and original-URL storage are off by default.** If you turn on history, it keeps up to 200 entries; the popup shows the five most recent, while Settings lists every saved entry with its original and cleaned URL when the original was saved. Each entry shows the removed parameter names and total removed; parameter values are not saved separately. Entries saved while original-URL storage was off show “Original URL was not saved.” URLs can contain private information, including tokens or search terms. In **Settings**, you can change future history and original-URL saves and clear existing history. Changing either setting does not erase entries already saved; use **Clear local history** for that. If you used an earlier build, its saved history remains until you clear it. Settings also displays the installed extension version. See the full [privacy policy](PRIVACY.md).

The **Saved activity** section is calculated from the currently saved local history. It shows links that had parameters removed, the total number removed, distinct link domains, and the most common domains and parameter names. Domain counts refer to the links' destinations, not the pages where you copied them. Parameter-name rankings count how many saved links contained each name. These figures cover at most the latest 200 saved entries; they are not lifetime totals and reset when you clear history.

The manifest requests these permissions:

| Permission | Why it is used |
| --- | --- |
| <code>activeTab</code> | Read the current page URL when you open the popup. |
| <code>clipboardRead</code> | Read a link copied elsewhere for the copied-link flow. |
| <code>clipboardWrite</code> | Copy the cleaned URL. |
| <code>contextMenus</code> | Add the two right-click actions. |
| <code>offscreen</code> | Copy from the background context menu and provide a copy fallback in Manifest V3. |
| <code>storage</code> | Keep settings and local history. |

The quick clean prompt uses a content script on HTTPS pages. Chrome may describe this as access to websites you visit. The script listens for clipboard changes only while the prompt setting is enabled; it uses the clipboard to check for links locally and does not send page or clipboard content to a server.

## Development and tests

The extension uses plain JavaScript, HTML, and CSS. No package manager or bundler is required.

~~~sh
node test-cleaner.mjs
node test-popup.mjs
node test-popup-no-page.mjs
node test-options.mjs
node test-storage.mjs
~~~

The cleaner test covers representative global and domain rules, including the X example. The popup test covers clipboard opt-in, a blocked read, a click retry, manual paste, and the offscreen copy fallback. A separate popup test covers opening Untrack when Chrome does not expose the current tab URL. The Settings test covers the version, prompt opt-in, full saved history, missing original URLs, live updates, and clearing history. The storage test checks that the quick prompt and history are off by default. These tests run with Node.js 22. The quick clean prompt was tested in isolated Chrome for Testing 158 on macOS with a page that copies the X example programmatically, including opt-in, clean copy, optional history, and unrelated copied text. On December 8, 2026, the owner also confirmed that the X copy flow works in their signed-in Chrome profile with Untrack 0.3.0.

For a manual browser check, enable the quick prompt, refresh X, and use **Share → Copy link** on a post with tracking parameters. Confirm the notice appears and **Clean & copy** puts the clean URL on the clipboard. Then try a copied X link in the popup, a current-tab link with <code>utm_source</code>, and both context-menu actions. Also verify the paste fallback by denying clipboard access or testing a browser state where the read is blocked.

| File | Purpose |
| --- | --- |
| <code>manifest.json</code> | Manifest V3 entry point and permissions. |
| <code>rules.json</code>, <code>cleaner.js</code> | Rule definitions and URL cleaning. |
| <code>popup.html</code>, <code>popup.css</code>, <code>popup.js</code> | Copied-link and current-tab UI. |
| <code>background.js</code>, <code>offscreen.html</code>, <code>offscreen.js</code> | Context menus and background clipboard copy. |
| <code>quick-clean.js</code> | Optional in-page notice after a copied link changes the clipboard. |
| <code>storage.js</code>, <code>options.html</code>, <code>options.css</code>, <code>options.js</code> | Local history and settings. |

## Release

The source is available under the [MIT license](LICENSE). The draft [Chrome Web Store listing](STORE_LISTING.md) includes privacy and permission explanations and reviewer test steps. The [privacy policy](PRIVACY.md) describes local processing and optional history.

Run `./scripts/package.sh` to create the store ZIP in `.release/`. The ZIP contains only extension files with `manifest.json` at its root. The extension can also be loaded unpacked from the repository folder for local testing.

# Chrome Web Store listing draft

This document contains copy for the first Untrack listing. Use the packaged ZIP with `manifest.json` at its root.

## Store listing

**Name:** Untrack

**Category:** Productivity

**Short description:** Copy cleaner links by removing known tracking parameters locally on your device.

**Detailed description:**

Untrack removes known tracking query parameters from links you choose to copy. On Chrome 145 or newer, you can enable a quick prompt that appears on a web page after you copy a link with removable tracking parameters. Click **Clean & copy** to replace it on the clipboard. You can also open Untrack and click **Read copied link** to preview a copied URL, copy a clean link from the current tab, or use the right-click menu on a page or link.

Untrack keeps unknown parameters in place. It does not follow redirects, expand short links, change the destination domain, or remove tracking inside a URL path. Review important links before sharing them.

Cleaning happens locally in Chrome. Untrack has no account, usage telemetry, backend, or URL uploads. The quick prompt, automatic popup clipboard preview, and local history are off by default and can be enabled separately in Settings. History holds up to 200 copied links; saving original URLs is a separate choice. Settings shows removed parameter names and figures calculated from saved history, including top link domains. You can clear history at any time.

Settings also links to the source code and issue tracker on GitHub and the creator's X profile.

Example: `https://x.com/example/status/123?s=20` → `https://x.com/example/status/123`

**Support URL:** https://github.com/matiascb/untrack-clean-links/issues

**Privacy policy URL:** https://github.com/matiascb/untrack-clean-links/blob/main/PRIVACY.md

## Privacy tab

**Single purpose:** Remove known tracking query parameters from links that the user chooses to copy, with optional local history.

**Permission explanations:**

| Permission | Reason |
| --- | --- |
| `activeTab` | Show a cleaned preview of the current tab URL when the user opens the popup. |
| `clipboardRead` | Read clipboard text after the user clicks Read copied link, on popup open if they enable automatic preview, or after clipboard changes on focused web pages if they enable the quick prompt. |
| `clipboardWrite` | Copy the cleaned URL after a user action. |
| `contextMenus` | Offer copy-clean-link actions on pages and links. |
| `offscreen` | Write to the clipboard from the background context-menu workflow and provide an MV3 copy fallback. |
| `storage` | Save settings and optional local history in this Chrome profile. |

**Website access:** The quick prompt uses a content script on HTTPS pages to detect clipboard changes and show the notice. This site access is required for the optional in-page feature. The script does not collect page content. It only reads clipboard text after the user enables the feature, and all processing is local.

**Data handling:** Untrack processes clipboard text, selected links, and the current tab URL locally to produce cleaned URLs. It does not transmit them to the developer or third parties. Local history is optional and off by default. If enabled, it stores cleaned URLs; original URLs are stored only with a second opt-in. Review the dashboard's user-data categories against these facts before submitting.

## Reviewer test instructions

1. Copy `https://x.com/example/status/123?s=20`, open the popup, and click **Read copied link**. The preview should omit `s=20`.
2. Click **Clean copied link** and paste; the pasted URL should be `https://x.com/example/status/123`.
3. Open `https://example.com/?utm_source=test&article=1`, open Untrack, and click **Copy clean page link**. The pasted URL should keep `article=1` and omit `utm_source`.
4. In Settings, enable **Save cleaned links** and **Keep original URLs**, then clean another link. The History section should show both URLs and the removed parameter names; Saved activity should update its counts and top link domains. Clear local history to reset both.
5. Optionally enable automatic clipboard preview in Settings, copy another link, and reopen the popup.
6. On Chrome 145 or newer, enable **Show a quick clean prompt after copying a link** in Settings, then refresh the test page. Copy the X example using a site's Copy button. Click **Clean & copy** on the notice and confirm the pasted URL is clean. Copy unrelated text and confirm no notice appears.

No login or test credentials are required.

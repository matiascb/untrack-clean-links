# Untrack privacy policy

Last updated: December 8, 2026

Untrack is a Chrome extension that removes known tracking query parameters from links you choose to copy. Link processing happens in your Chrome profile. The extension has no account, usage telemetry, advertising, backend, remote rules, or URL upload. The developer does not receive your links or clipboard contents.

## What Untrack accesses

- **Clipboard text:** Untrack reads the clipboard when you click **Read copied link**. If you turn on **Preview copied links when Untrack opens** in Settings, it also reads the clipboard when you open the popup. If you turn on **Show a quick clean prompt after copying a link**, a page script on HTTPS websites reads clipboard text after Chrome reports a clipboard change while the page is focused. It looks for the first HTTP or HTTPS link in the text and shows a small notice only if known tracking parameters can be removed. Both automatic settings are off by default. Other clipboard text is not saved.
- **Current tab and selected links:** When you open the popup, Untrack reads the current tab's URL to show a preview. When you use a context-menu action, it processes only the link or page URL you selected.
- **Clipboard writes:** Untrack writes a cleaned link to the clipboard when you choose a copy action, including **Clean & copy** on the quick prompt. It checks that the copied text has not changed before acting on the prompt. It does not change links on websites or redirect your browsing.

The quick prompt needs site access so its page script can display the notice. The script does not collect page content or run clipboard checks when the prompt setting is off. Clipboard checks, URL cleaning, and the notice happen locally in Chrome; no clipboard text or URL is sent to the developer.

## Optional local history

History is off by default. If you enable **Save cleaned links** in Settings, Untrack stores up to 200 links copied through the extension in `chrome.storage.local` in your Chrome profile. Each entry includes the cleaned URL, site domain, removed parameter names and count, source action, and time. **Keep original URLs** is a separate setting, also off by default. If enabled along with history, it also stores each full original URL. URLs can contain private information, including search terms or tokens.

Settings shows removed parameter names for each saved link and calculates saved-activity figures from this same local history. These figures show cleaned-link counts, removed-parameter totals, and the most common link domains and parameter names. They are not lifetime totals, and no separate usage log or telemetry is created. Parameter values are not stored separately; original URL storage remains optional.

You can view saved entries in Settings, turn off future saves, and clear existing history. Turning off a setting does not erase previously saved entries. If you used an earlier test version that saved history by default, those entries remain until you clear them.

Untrack does not use Chrome Sync. No history or settings are sent to the developer or a third party by the extension.

## Sharing and retention

The extension does not share or sell user data. It does not use links or clipboard data for advertising or human review. Clipboard content is processed in memory for the requested preview and is not retained as clipboard text. Optional history remains in the local Chrome profile until you clear it, uninstall the extension, or Chrome removes its storage. The 200-entry limit discards the oldest entries as new ones are saved.

The use of information received from Google APIs will adhere to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies/), including the Limited Use requirements. Untrack uses the data only to provide its link-cleaning and optional local-history features.

## Contact

For privacy questions or requests, open an issue in the [Untrack GitHub repository](https://github.com/matiascb/untrack-clean-links/issues).

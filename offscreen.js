const textarea = document.getElementById("clipboard");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== "offscreen" || message?.type !== "copy-to-clipboard") return;

  try {
    textarea.value = message.text;
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.value = "";
    sendResponse(ok ? { ok: true } : { ok: false, error: "Clipboard copy command failed." });
  } catch (error) {
    textarea.value = "";
    sendResponse({ ok: false, error: String(error) });
  }
});

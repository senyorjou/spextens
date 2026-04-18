chrome.runtime.onInstalled.addListener(() => {
  console.log("Chrome Extension Scaffold installed");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "PING") {
    return;
  }

  sendResponse({ message: "Background service worker responded" });
});

chrome.action.onClicked.addListener((tab) => {
  if (!tab.id) {
    return;
  }

  console.log("Action clicked for tab", tab.id);
});

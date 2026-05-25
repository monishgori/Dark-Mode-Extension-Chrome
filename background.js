// background.js – Midnight Dark Mode Extension

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    globalEnabled: false,
    sites: {},
    globalSettings: {
      brightness: 100,
      contrast: 100,
      sepia: 0,
      mode: 'smart'
    }
  });
});

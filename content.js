// content.js – Midnight Dark Mode Extension

(function () {
  const STYLE_ID = 'midnight-darkmode-style';
  const THEME_ATTR = 'data-midnight-darkmode';

  function getHostname() {
    return window.location.hostname;
  }

  function buildCSS(settings) {
    const { brightness, contrast, sepia, mode } = settings;

    if (mode === 'invert') {
      return `
        html[${THEME_ATTR}="invert"] {
          filter: invert(${brightness}%) sepia(${sepia}%) contrast(${contrast}%) !important;
          background: #000 !important;
          color-scheme: dark !important;
        }
        html[${THEME_ATTR}="invert"] :is(img, video, canvas, svg, picture, iframe) {
          filter: invert(100%) !important;
        }
      `;
    }

    if (mode === 'dim') {
      return `
        html[${THEME_ATTR}="dim"] {
          filter: brightness(${Math.round(brightness * 0.5)}%) contrast(${contrast}%) !important;
          color-scheme: dark !important;
        }
      `;
    }

    // Default: smart CSS dark mode
    const brightnessScale = Math.max(0.75, Math.min(1.2, brightness / 100));
    const contrastScale = Math.max(0.85, Math.min(1.25, contrast / 100));
    const sepiaScale = Math.max(0, Math.min(0.35, sepia / 100));
    const mediaBrightness = Math.max(0.72, Math.min(1.05, brightness / 108));

    return `
      html[${THEME_ATTR}="smart"] {
        color-scheme: dark !important;
        background: #0b0d10 !important;
      }

      html[${THEME_ATTR}="smart"],
      html[${THEME_ATTR}="smart"] body {
        color: #f4f7fb !important;
        text-shadow: none !important;
      }

      html[${THEME_ATTR}="smart"] body {
        background: #0f1117 !important;
      }

      html[${THEME_ATTR}="smart"] body :is(
        div, section, article, main, aside, nav, header, footer,
        ul, ol, li, table, thead, tbody, tfoot, tr, td, th,
        form, fieldset, details, summary, dialog, menu
      ) {
        background-color: #11151c !important;
        border-color: #303846 !important;
        box-shadow: none !important;
      }

      html[${THEME_ATTR}="smart"] body :is(
        h1, h2, h3, h4, h5, h6, p, span, strong, b, em, i,
        small, label, legend, li, dt, dd, td, th, figcaption,
        blockquote, cite, code, pre, time, address, button
      ),
      html[${THEME_ATTR}="smart"] body [style*="color"],
      html[${THEME_ATTR}="smart"] body [class*="text"],
      html[${THEME_ATTR}="smart"] body [class*="title"],
      html[${THEME_ATTR}="smart"] body [class*="heading"],
      html[${THEME_ATTR}="smart"] body [class*="label"] {
        color: #f3f6fb !important;
        -webkit-text-fill-color: #f3f6fb !important;
        text-shadow: none !important;
        opacity: 1 !important;
      }

      html[${THEME_ATTR}="smart"] body :is(a, a span, a strong, a b) {
        color: #8ec5ff !important;
        -webkit-text-fill-color: #8ec5ff !important;
      }

      html[${THEME_ATTR}="smart"] body a:visited,
      html[${THEME_ATTR}="smart"] body a:visited :is(span, strong, b) {
        color: #c4b5ff !important;
        -webkit-text-fill-color: #c4b5ff !important;
      }

      html[${THEME_ATTR}="smart"] body :is(input, textarea, select, button, [role="button"]) {
        background: #1a2029 !important;
        color: #f7f9fc !important;
        -webkit-text-fill-color: #f7f9fc !important;
        border-color: #495466 !important;
        outline-color: #7dd3fc !important;
      }

      html[${THEME_ATTR}="smart"] body :is(input, textarea, select)::placeholder {
        color: #aeb8c7 !important;
        -webkit-text-fill-color: #aeb8c7 !important;
      }

      html[${THEME_ATTR}="smart"] body :is(code, pre, kbd, samp) {
        background: #171c24 !important;
        color: #f8fafc !important;
        -webkit-text-fill-color: #f8fafc !important;
        border-color: #394456 !important;
      }

      html[${THEME_ATTR}="smart"] body :is(img, video, canvas, picture) {
        filter: brightness(${mediaBrightness}) contrast(${contrastScale}) sepia(${sepiaScale}) !important;
      }

      html[${THEME_ATTR}="smart"] body svg {
        filter: brightness(${Math.max(0.85, brightnessScale)}) contrast(${contrastScale}) !important;
      }

      html[${THEME_ATTR}="smart"] body :is(mark, [aria-selected="true"]) {
        background: #3b2f12 !important;
        color: #fff3bf !important;
        -webkit-text-fill-color: #fff3bf !important;
      }

      html[${THEME_ATTR}="smart"] body ::selection {
        background: #2563eb !important;
        color: #ffffff !important;
      }
    `;
  }

  function applyDarkMode(settings) {
    document.documentElement.setAttribute(THEME_ATTR, settings.mode || 'smart');
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = buildCSS(settings);
  }

  function removeDarkMode() {
    document.documentElement.removeAttribute(THEME_ATTR);
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  function init() {
    const host = getHostname();
    chrome.storage.local.get(['globalEnabled', 'sites', 'globalSettings'], (data) => {
      const globalEnabled = data.globalEnabled !== undefined ? data.globalEnabled : false;
      const sites = data.sites || {};
      const globalSettings = data.globalSettings || { brightness: 100, contrast: 100, sepia: 0, mode: 'smart' };

      const siteData = sites[host];
      const siteEnabled = siteData ? siteData.enabled : globalEnabled;
      const siteSettings = siteData ? { ...globalSettings, ...siteData.settings } : globalSettings;

      if (siteEnabled) {
        applyDarkMode(siteSettings);
      } else {
        removeDarkMode();
      }
    });
  }

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'apply') {
      applyDarkMode(msg.settings);
      sendResponse({ ok: true });
    } else if (msg.action === 'remove') {
      removeDarkMode();
      sendResponse({ ok: true });
    } else if (msg.action === 'getHost') {
      sendResponse({ host: getHostname() });
    }
    return true;
  });

  init();

  // Re-apply on navigation (for SPAs)
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      init();
    }
  }).observe(document, { subtree: true, childList: true });
})();

// popup.js – Midnight Dark Mode Extension

let currentHost = '';
let currentScope = 'site'; // 'site' | 'global'

const defaults = { brightness: 100, contrast: 100, sepia: 0, mode: 'smart' };
const presets = {
  comfort: { brightness: 96, contrast: 108, sepia: 8, mode: 'smart' },
  focus: { brightness: 104, contrast: 118, sepia: 0, mode: 'smart' },
  oled: { brightness: 90, contrast: 125, sepia: 0, mode: 'smart' }
};

// DOM refs
const mainToggle = document.getElementById('mainToggle');
const toggleSub = document.getElementById('toggleSub');
const siteHostEl = document.getElementById('siteHost');
const controlsWrap = document.getElementById('controlsWrap');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('resetBtn');

const brightnessSlider = document.getElementById('brightness');
const contrastSlider = document.getElementById('contrast');
const sepiaSlider = document.getElementById('sepia');
const brightnessVal = document.getElementById('brightnessVal');
const contrastVal = document.getElementById('contrastVal');
const sepiaVal = document.getElementById('sepiaVal');

const scopeTabs = document.querySelectorAll('.scope-tab');
const modeBtns = document.querySelectorAll('.mode-btn');
const presetBtns = document.querySelectorAll('.preset-btn');

function showStatus() {
  statusEl.classList.add('show');
  clearTimeout(statusEl._t);
  statusEl._t = setTimeout(() => statusEl.classList.remove('show'), 1500);
}

function getSettings() {
  return {
    brightness: parseInt(brightnessSlider.value),
    contrast: parseInt(contrastSlider.value),
    sepia: parseInt(sepiaSlider.value),
    mode: document.querySelector('.mode-btn.active')?.dataset.mode || 'smart'
  };
}

function setSliders(settings) {
  brightnessSlider.value = settings.brightness ?? 100;
  contrastSlider.value = settings.contrast ?? 100;
  sepiaSlider.value = settings.sepia ?? 0;
  brightnessVal.textContent = (settings.brightness ?? 100) + '%';
  contrastVal.textContent = (settings.contrast ?? 100) + '%';
  sepiaVal.textContent = (settings.sepia ?? 0) + '%';

  modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === (settings.mode || 'smart')));
}

function updateToggleUI(enabled) {
  mainToggle.checked = enabled;
  controlsWrap.classList.toggle('disabled', !enabled);
  toggleSub.textContent = enabled
    ? (currentScope === 'site' ? 'On for this site' : 'On for all sites')
    : (currentScope === 'site' ? 'Off for this site' : 'Off for all sites');
}

async function loadState() {
  const data = await chrome.storage.local.get(['globalEnabled', 'sites', 'globalSettings']);
  const sites = data.sites || {};
  const globalEnabled = data.globalEnabled || false;
  const globalSettings = data.globalSettings || { ...defaults };

  if (currentScope === 'site') {
    const site = sites[currentHost];
    const enabled = site ? site.enabled : globalEnabled;
    const settings = site ? { ...globalSettings, ...site.settings } : { ...globalSettings };
    updateToggleUI(enabled);
    setSliders(settings);
  } else {
    updateToggleUI(globalEnabled);
    setSliders(globalSettings);
  }
}

async function saveAndApply() {
  const data = await chrome.storage.local.get(['globalEnabled', 'sites', 'globalSettings']);
  const sites = data.sites || {};
  const settings = getSettings();
  const enabled = mainToggle.checked;

  if (currentScope === 'site') {
    sites[currentHost] = { enabled, settings };
    await chrome.storage.local.set({ sites });
  } else {
    await chrome.storage.local.set({ globalEnabled: enabled, globalSettings: settings });
  }

  // Send to active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    chrome.tabs.sendMessage(tab.id, {
      action: enabled ? 'apply' : 'remove',
      settings
    }).catch(() => {
      // Content script might not be loaded; inject it
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
    });
  }

  showStatus();
}

// Init
(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url) {
    try {
      currentHost = new URL(tab.url).hostname;
    } catch {
      currentHost = 'this page';
    }
  }
  siteHostEl.textContent = currentHost || 'this page';
  siteHostEl.title = currentHost;
  await loadState();
})();

// Scope tabs
scopeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    scopeTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentScope = tab.dataset.scope;
    loadState();
  });
});

// Main toggle
mainToggle.addEventListener('change', saveAndApply);

// Mode buttons
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (mainToggle.checked) saveAndApply();
  });
});

// Presets
presetBtns.forEach(btn => {
  btn.addEventListener('click', async () => {
    const preset = presets[btn.dataset.preset];
    if (!preset) return;
    setSliders(preset);
    await saveAndApply();
  });
});

// Sliders
function bindSlider(slider, valEl) {
  slider.addEventListener('input', () => {
    valEl.textContent = slider.value + '%';
    if (mainToggle.checked) saveAndApply();
  });
}
bindSlider(brightnessSlider, brightnessVal);
bindSlider(contrastSlider, contrastVal);
bindSlider(sepiaSlider, sepiaVal);

// Reset
resetBtn.addEventListener('click', async () => {
  setSliders({ ...defaults });
  await saveAndApply();
});

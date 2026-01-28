/**
 * Settings Storage Handler using Chrome Storage API
 */

const STORAGE_KEY = 'focusTimeSettings';

const DEFAULT_SETTINGS = {
  duration: 60,
  numBlocks: 3,
  weeksAhead: 2,
  startHour: 9,
  endHour: 18,
  description: ''
};

/**
 * Get stored settings
 * @returns {Promise<Object>} Settings object
 */
export async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get([STORAGE_KEY], (result) => {
      const settings = result[STORAGE_KEY] || {};
      resolve({ ...DEFAULT_SETTINGS, ...settings });
    });
  });
}

/**
 * Save settings
 * @param {Object} settings - Settings to save
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
  return new Promise((resolve, reject) => {
    const dataToStore = {
      [STORAGE_KEY]: {
        ...settings,
        lastUpdated: Date.now()
      }
    };

    chrome.storage.sync.set(dataToStore, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Clear all stored settings
 * @returns {Promise<void>}
 */
export async function clearSettings() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.remove([STORAGE_KEY], () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Get default settings
 * @returns {Object} Default settings object
 */
export function getDefaultSettings() {
  return { ...DEFAULT_SETTINGS };
}

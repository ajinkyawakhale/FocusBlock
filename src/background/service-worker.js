/**
 * Background Service Worker
 * Handles settings storage and slot generation (no OAuth required)
 */

import { getSettings, saveSettings } from '../lib/storage.js';
import { generateAvailableSlots } from '../utils/slot-finder.js';

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch(error => {
      console.error('Message handler error:', error);
      sendResponse({ success: false, error: error.message });
    });

  // Return true to indicate async response
  return true;
});

/**
 * Handle incoming messages from popup
 * @param {Object} message - Message object with action and params
 * @returns {Promise<Object>} Response object
 */
async function handleMessage(message) {
  switch (message.action) {
    case 'getSettings':
      return handleGetSettings();

    case 'saveSettings':
      return handleSaveSettings(message.settings);

    case 'generateSlots':
      return handleGenerateSlots(message.settings);

    default:
      throw new Error(`Unknown action: ${message.action}`);
  }
}

/**
 * Get saved settings
 */
async function handleGetSettings() {
  const settings = await getSettings();
  return { settings };
}

/**
 * Save settings
 */
async function handleSaveSettings(settings) {
  await saveSettings(settings);
  return { success: true };
}

/**
 * Generate available slots based on settings (no calendar query)
 */
async function handleGenerateSlots(settings) {
  try {
    const slots = generateAvailableSlots(settings);
    return {
      success: true,
      slots: slots
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Install handler
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Focus Time Booking extension installed');
  } else if (details.reason === 'update') {
    console.log('Focus Time Booking extension updated');
  }
});

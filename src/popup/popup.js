import './popup.css';

// DOM Elements
const settingsSection = document.getElementById('settings-section');
const slotsSection = document.getElementById('slots-section');
const findSlotsBtn = document.getElementById('find-slots-btn');
const backBtn = document.getElementById('back-btn');
const bookBtn = document.getElementById('book-btn');
const slotsList = document.getElementById('slots-list');
const loading = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');
const status = document.getElementById('status');

// Settings elements
const durationSelect = document.getElementById('duration');
const numBlocksSelect = document.getElementById('num-blocks');
const weeksAheadSelect = document.getElementById('weeks-ahead');
const startHourSelect = document.getElementById('start-hour');
const endHourSelect = document.getElementById('end-hour');
const descriptionInput = document.getElementById('description');

// State
let availableSlots = [];
let selectedSlots = new Set();

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadSettings();
  setupEventListeners();
}

function setupEventListeners() {
  findSlotsBtn.addEventListener('click', handleFindSlots);
  backBtn.addEventListener('click', handleBack);
  bookBtn.addEventListener('click', handleBook);

  // Save settings on change
  [durationSelect, numBlocksSelect, weeksAheadSelect, startHourSelect, endHourSelect].forEach(el => {
    el.addEventListener('change', saveSettings);
  });
}

// Slot Finding
async function handleFindSlots() {
  const settings = getSettings();

  if (settings.startHour >= settings.endHour) {
    showStatus('Start hour must be before end hour', 'error');
    return;
  }

  showLoading('Generating available slots...');
  hideStatus();

  try {
    const response = await sendMessage({
      action: 'generateSlots',
      settings
    });

    if (response.success) {
      availableSlots = response.slots;
      if (availableSlots.length === 0) {
        showStatus('No slots available in the specified time range', 'info');
        hideLoading();
        return;
      }
      renderSlots();
      settingsSection.classList.add('hidden');
      slotsSection.classList.remove('hidden');
    } else {
      showStatus(response.error || 'Failed to generate slots', 'error');
    }
  } catch (error) {
    showStatus('Error generating slots: ' + error.message, 'error');
  }
  hideLoading();
}

function renderSlots() {
  slotsList.innerHTML = '';
  selectedSlots.clear();
  updateBookButton();

  const numBlocks = parseInt(numBlocksSelect.value);
  const slotsToShow = availableSlots.slice(0, numBlocks * 3); // Show 3x requested for more choice

  slotsToShow.forEach((slot, index) => {
    const slotEl = document.createElement('div');
    slotEl.className = 'slot-item';
    slotEl.dataset.index = index;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `slot-${index}`;

    const slotInfo = document.createElement('div');
    slotInfo.className = 'slot-info';

    const slotDate = document.createElement('div');
    slotDate.className = 'slot-date';
    slotDate.textContent = formatDate(slot.start);

    const slotTime = document.createElement('div');
    slotTime.className = 'slot-time';
    slotTime.textContent = `${formatTime(slot.start)} - ${formatTime(slot.end)}`;

    slotInfo.appendChild(slotDate);
    slotInfo.appendChild(slotTime);

    slotEl.appendChild(checkbox);
    slotEl.appendChild(slotInfo);

    slotEl.addEventListener('click', (e) => {
      if (e.target !== checkbox) {
        checkbox.checked = !checkbox.checked;
      }
      toggleSlotSelection(index, checkbox.checked);
    });

    slotsList.appendChild(slotEl);
  });
}

function toggleSlotSelection(index, selected) {
  const slotEl = slotsList.querySelector(`[data-index="${index}"]`);

  if (selected) {
    selectedSlots.add(index);
    slotEl.classList.add('selected');
  } else {
    selectedSlots.delete(index);
    slotEl.classList.remove('selected');
  }

  updateBookButton();
}

function updateBookButton() {
  bookBtn.disabled = selectedSlots.size === 0;
  bookBtn.textContent = selectedSlots.size > 0
    ? `Book ${selectedSlots.size} Slot${selectedSlots.size > 1 ? 's' : ''}`
    : 'Book Selected';
}

// Booking - Opens Google Calendar URLs
async function handleBook() {
  if (selectedSlots.size === 0) return;

  const slotsToBook = Array.from(selectedSlots).map(i => availableSlots[i]);
  const description = descriptionInput.value.trim();

  showLoading('Opening Google Calendar...');
  hideStatus();

  try {
    // Generate and open Google Calendar URLs for each slot
    for (const slot of slotsToBook) {
      const url = generateCalendarUrl(slot, description);
      window.open(url, '_blank');
      // Small delay between opening tabs to avoid popup blocker
      await sleep(300);
    }

    showStatus(`Opened ${slotsToBook.length} calendar tab${slotsToBook.length > 1 ? 's' : ''}. Please confirm each booking in Google Calendar.`, 'success');

    // Save settings including description for next time
    saveSettings();

  } catch (error) {
    showStatus('Error opening calendar: ' + error.message, 'error');
  }
  hideLoading();
}

/**
 * Generate Google Calendar event URL
 */
function generateCalendarUrl(slot, description) {
  const title = 'Focus Time';
  const details = description || 'Focus Time - Do not disturb';

  // Format dates for Google Calendar URL (YYYYMMDDTHHmmss)
  const startDate = new Date(slot.start);
  const endDate = new Date(slot.end);

  const formatForUrl = (date) => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };

  const dates = `${formatForUrl(startDate)}/${formatForUrl(endDate)}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: dates,
    details: details,
    // These settings help with privacy
    trp: 'true', // Show as busy
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function handleBack() {
  slotsSection.classList.add('hidden');
  settingsSection.classList.remove('hidden');
  selectedSlots.clear();
  availableSlots = [];
}

// Settings
function getSettings() {
  return {
    duration: parseInt(durationSelect.value),
    numBlocks: parseInt(numBlocksSelect.value),
    weeksAhead: parseInt(weeksAheadSelect.value),
    startHour: parseInt(startHourSelect.value),
    endHour: parseInt(endHourSelect.value)
  };
}

async function loadSettings() {
  try {
    const response = await sendMessage({ action: 'getSettings' });
    if (response.settings) {
      const s = response.settings;
      if (s.duration) durationSelect.value = s.duration;
      if (s.numBlocks) numBlocksSelect.value = s.numBlocks;
      if (s.weeksAhead) weeksAheadSelect.value = s.weeksAhead;
      if (s.startHour) startHourSelect.value = s.startHour;
      if (s.endHour) endHourSelect.value = s.endHour;
      if (s.description) descriptionInput.value = s.description;
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

async function saveSettings() {
  const settings = {
    ...getSettings(),
    description: descriptionInput.value
  };
  try {
    await sendMessage({ action: 'saveSettings', settings });
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

// Utility Functions
function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

function formatDate(isoString) {
  const date = new Date(isoString);
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function showLoading(text) {
  loadingText.textContent = text;
  loading.classList.remove('hidden');
}

function hideLoading() {
  loading.classList.add('hidden');
}

function showStatus(message, type) {
  status.textContent = message;
  status.className = `status ${type}`;
  status.classList.remove('hidden');

  if (type === 'success') {
    setTimeout(hideStatus, 5000);
  }
}

function hideStatus() {
  status.classList.add('hidden');
}

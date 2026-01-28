/**
 * Google Calendar API Wrapper
 */

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

/**
 * Fetch events from the primary calendar
 * @param {string} token - Access token
 * @param {Date} timeMin - Start of date range
 * @param {Date} timeMax - End of date range
 * @returns {Promise<Array>} List of calendar events
 */
export async function fetchEvents(token, timeMin, timeMax) {
  const params = new URLSearchParams({
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '2500'
  });

  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events?${params}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch events');
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Create a Focus Time event
 * @param {string} token - Access token
 * @param {Object} slot - Slot with start and end times
 * @param {string} description - Private description
 * @returns {Promise<Object>} Created event
 */
export async function createFocusTimeEvent(token, slot, description = '') {
  const event = {
    summary: 'Focus Time',
    description: description || 'Focus Time - Do not disturb',
    start: {
      dateTime: slot.start,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
    },
    end: {
      dateTime: slot.end,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
    },
    transparency: 'opaque',  // Show as busy
    visibility: 'private',   // Description only visible to owner
    colorId: '7',            // Peacock color for focus time
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 5 }
      ]
    }
  };

  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event)
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to create event');
  }

  return response.json();
}

/**
 * Batch create multiple Focus Time events
 * @param {string} token - Access token
 * @param {Array} slots - Array of slots to book
 * @param {string} description - Private description
 * @returns {Promise<{success: Array, failed: Array}>}
 */
export async function batchCreateEvents(token, slots, description = '') {
  const results = {
    success: [],
    failed: []
  };

  for (const slot of slots) {
    try {
      const event = await createFocusTimeEvent(token, slot, description);
      results.success.push(event);
    } catch (error) {
      results.failed.push({
        slot,
        error: error.message
      });
    }
  }

  return results;
}

/**
 * Get the user's calendar timezone
 * @param {string} token - Access token
 * @returns {Promise<string>} Timezone string
 */
export async function getCalendarTimezone(token) {
  const response = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary`,
    {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    // Fallback to browser timezone
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  const data = await response.json();
  return data.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
}

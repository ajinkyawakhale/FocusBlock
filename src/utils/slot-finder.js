/**
 * Slot Generation Logic
 * Generates available time slots within office hours
 * Note: Without OAuth, we can't check for conflicts - user will verify in Google Calendar
 */

/**
 * Generate available slots for Focus Time booking
 * @param {Object} settings - User settings
 * @returns {Array} Available slots sorted by date/time
 */
export function generateAvailableSlots(settings) {
  const {
    duration,      // in minutes
    weeksAhead,
    startHour,     // office hours start (0-23)
    endHour        // office hours end (0-23)
  } = settings;

  const now = new Date();
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + (weeksAhead * 7));

  const availableSlots = [];
  const currentDate = new Date(now);

  // Start from tomorrow if it's already past office hours today
  if (currentDate.getHours() >= endHour - (duration / 60)) {
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Reset to start of day
  currentDate.setHours(startHour, 0, 0, 0);

  while (currentDate < endDate) {
    // Skip weekends
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(startHour, 0, 0, 0);
      continue;
    }

    // Generate one slot per day at preferred times
    const daySlots = generateDaySlots(currentDate, startHour, endHour, duration);

    for (const slot of daySlots) {
      // Skip if slot is in the past
      if (new Date(slot.start) <= now) {
        continue;
      }
      availableSlots.push(slot);
    }

    // Move to next day
    currentDate.setDate(currentDate.getDate() + 1);
    currentDate.setHours(startHour, 0, 0, 0);
  }

  // Rank and return slots
  return rankSlots(availableSlots);
}

/**
 * Generate potential slots for a given day
 * Focus on preferred times: morning and early afternoon
 * @param {Date} date - The day to generate slots for
 * @param {number} startHour - Office hours start
 * @param {number} endHour - Office hours end
 * @param {number} duration - Slot duration in minutes
 * @returns {Array} Array of potential slots
 */
function generateDaySlots(date, startHour, endHour, duration) {
  const slots = [];

  // Preferred start times (in order of preference)
  const preferredTimes = [
    { hour: 9, minute: 0 },   // 9:00 AM
    { hour: 10, minute: 0 },  // 10:00 AM
    { hour: 14, minute: 0 },  // 2:00 PM
    { hour: 15, minute: 0 },  // 3:00 PM
    { hour: 11, minute: 0 },  // 11:00 AM
    { hour: 13, minute: 0 },  // 1:00 PM
    { hour: 16, minute: 0 },  // 4:00 PM
  ];

  for (const time of preferredTimes) {
    // Skip if outside office hours
    if (time.hour < startHour || time.hour >= endHour) {
      continue;
    }

    const slotStart = new Date(date);
    slotStart.setHours(time.hour, time.minute, 0, 0);

    const slotEnd = new Date(slotStart);
    slotEnd.setMinutes(slotEnd.getMinutes() + duration);

    // Check if slot ends within office hours
    const endHourCheck = slotEnd.getHours() + (slotEnd.getMinutes() > 0 ? 1 : 0);
    if (endHourCheck <= endHour) {
      slots.push({
        start: slotStart.toISOString(),
        end: slotEnd.toISOString()
      });
    }
  }

  return slots;
}

/**
 * Score and sort slots by preference
 * Distributes across different days for variety
 * @param {Array} slots - Available slots
 * @returns {Array} Sorted slots
 */
function rankSlots(slots) {
  // Group slots by date
  const slotsByDate = new Map();

  for (const slot of slots) {
    const date = new Date(slot.start).toDateString();
    if (!slotsByDate.has(date)) {
      slotsByDate.set(date, []);
    }
    slotsByDate.get(date).push(slot);
  }

  // Score each slot
  const scoredSlots = slots.map(slot => {
    const startDate = new Date(slot.start);
    const hour = startDate.getHours();

    // Prefer mid-morning (9-11 AM) and early afternoon (2-4 PM)
    let score = 0;

    if (hour >= 9 && hour <= 11) {
      score += 10; // Morning preference
    } else if (hour >= 14 && hour <= 16) {
      score += 8;  // Early afternoon
    } else if (hour >= 12 && hour <= 13) {
      score += 5;  // Around lunch
    }

    return { ...slot, score };
  });

  // Take best slot from each day first, then additional slots
  const result = [];
  const usedDates = new Set();
  const dateOrder = [...slotsByDate.keys()].sort((a, b) => new Date(a) - new Date(b));

  // First pass: best slot per day
  for (const date of dateOrder) {
    const daySlots = scoredSlots
      .filter(s => new Date(s.start).toDateString() === date)
      .sort((a, b) => b.score - a.score);

    if (daySlots.length > 0) {
      result.push(daySlots[0]);
      usedDates.add(date);
    }
  }

  // Second pass: second-best slot per day
  for (const date of dateOrder) {
    const daySlots = scoredSlots
      .filter(s => new Date(s.start).toDateString() === date)
      .sort((a, b) => b.score - a.score);

    if (daySlots.length > 1) {
      result.push(daySlots[1]);
    }
  }

  // Third pass: remaining slots
  for (const slot of scoredSlots) {
    if (!result.some(r => r.start === slot.start)) {
      result.push(slot);
    }
  }

  // Remove score before returning
  return result.map(({ score, ...slot }) => slot);
}

// Legacy export for OAuth-based approach (kept for future use)
export function findAvailableSlots(existingEvents, settings) {
  return generateAvailableSlots(settings);
}

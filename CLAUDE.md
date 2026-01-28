# FocusBlock Extension

## Project Overview
A cross-browser extension (Chrome, Firefox, Safari) that helps users quickly book Focus Time blocks on Google Calendar with private descriptions.

## Current Approach: URL-Based (No OAuth)
The extension currently uses Google Calendar URLs to create events. This avoids OAuth complexity and works immediately without security review. The user's existing Google session handles authentication.

**Flow:**
1. User configures duration, office hours, etc.
2. Extension generates available time slots
3. User selects desired slots
4. Clicking "Book" opens Google Calendar tabs with pre-filled event data
5. User confirms each booking in Google Calendar

**Future:** Once security team approves, can switch to OAuth-based approach for automatic conflict detection and direct booking.

## Build Commands
- `npm run build` - Production build for all browsers
- `npm run build:chrome` - Chrome-specific build
- `npm run build:firefox` - Firefox-specific build
- `npm run build:safari` - Safari-specific build
- `npm run watch` - Development mode with watch
- `npm run clean` - Clean dist folder

## Project Structure
- `src/manifest/` - Browser-specific manifest files
- `src/popup/` - Popup UI (HTML, CSS, JS)
- `src/background/` - Service worker for settings and slot generation
- `src/lib/` - Reusable libraries (auth, calendar API, storage)
- `src/utils/` - Utility functions (slot finder)
- `assets/icons/` - Extension icons
- `dist/` - Build output per browser

## Key Files
- `src/popup/popup.js` - Main UI logic, generates Google Calendar URLs
- `src/utils/slot-finder.js` - Slot generation algorithm
- `src/lib/storage.js` - Settings persistence via chrome.storage
- `src/lib/auth.js` - OAuth 2.0 handling (preserved for future use)
- `src/lib/google-calendar.js` - Calendar API wrapper (preserved for future use)

## Testing
1. Run `npm run build:chrome`
2. Load unpacked extension from `dist/chrome` in `chrome://extensions`
3. Click extension icon to open popup
4. Configure settings and find slots
5. Select slots and click "Book"
6. Confirm events in the opened Google Calendar tabs

## Switching to OAuth (Future)
When security approval is obtained:
1. Create Google Cloud project with Calendar API enabled
2. Get OAuth client ID for Chrome Extension
3. Update `src/manifest/chrome.json` with client_id and oauth2 config
4. Update `src/background/service-worker.js` to use auth.js and google-calendar.js
5. Update `src/popup/popup.js` to show auth UI and use API-based booking

The OAuth code is preserved in `src/lib/auth.js` and `src/lib/google-calendar.js`.

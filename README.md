# FocusBlock

A browser extension that helps you quickly book Focus Time blocks on Google Calendar.

## Features

- Configure duration (30min, 1hr, 1.5hr, 2hr)
- Set number of blocks to book (1-10)
- Define office hours (start/end time)
- Add private descriptions to your Focus Time events
- Generates smart slot suggestions (prefers mornings and early afternoons)
- Skips weekends automatically

## Installation

### Chrome
1. Run `npm install && npm run build:chrome`
2. Open `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the `dist/chrome` folder

### Firefox
1. Run `npm install && npm run build:firefox`
2. Open `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Select `dist/firefox/manifest.json`

## Usage

1. Click the extension icon in your browser toolbar
2. Configure your preferences:
   - **Duration**: How long each Focus Time block should be
   - **Blocks**: How many blocks you want to book
   - **Weeks Ahead**: How far into the future to look for slots
   - **Office Hours**: Your working hours (slots are only generated within these times)
3. Add an optional private description (only you can see this)
4. Click "Find Available Slots"
5. Select the time slots you want to book
6. Click "Book Selected"

## Why Does It Open Google Calendar?

**Short answer:** No OAuth = No direct API access.

The extension currently uses a **URL-based approach** that opens Google Calendar with pre-filled event details. You need to click "Save" in Google Calendar to confirm each booking.

### Why not save automatically?

To create events directly without user confirmation, the extension would need:
- OAuth 2.0 authentication with Google
- Access to the Google Calendar API
- Security review/approval in corporate environments

Many organizations restrict OAuth apps for security reasons. The URL-based approach works immediately without any approvals or API setup.

### Trade-offs

| Feature | URL-Based (Current) | OAuth (Future) |
|---------|---------------------|----------------|
| Setup required | None | Google Cloud project + security approval |
| Booking flow | Opens Calendar tabs, manual save | One-click, automatic |
| Conflict detection | Manual (you see conflicts in Calendar) | Automatic |
| Corporate friendly | Yes | Requires approval |

## Switching to OAuth (For Developers)

If your organization approves OAuth access, the extension can be upgraded for direct booking:

1. Create a Google Cloud project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable the Google Calendar API
3. Configure OAuth consent screen
4. Create OAuth client ID (Chrome Extension type)
5. Update `src/manifest/chrome.json`:
   ```json
   {
     "permissions": ["identity", "storage"],
     "host_permissions": ["https://www.googleapis.com/*"],
     "oauth2": {
       "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
       "scopes": ["https://www.googleapis.com/auth/calendar.events"]
     }
   }
   ```
6. The OAuth code is preserved in `src/lib/auth.js` and `src/lib/google-calendar.js`

## Development

```bash
# Install dependencies
npm install

# Build for specific browser
npm run build:chrome
npm run build:firefox
npm run build:safari

# Watch mode (development)
npm run watch

# Clean build output
npm run clean
```

## Project Structure

```
calendar_book/
├── src/
│   ├── manifest/          # Browser-specific manifests
│   ├── popup/             # Extension popup UI
│   ├── background/        # Service worker
│   ├── lib/               # Auth & Calendar API (for future OAuth)
│   └── utils/             # Slot generation logic
├── assets/icons/          # Extension icons
├── dist/                  # Build output
└── package.json
```

## Privacy

- No data is sent to external servers
- Settings are stored locally in your browser
- Private descriptions are only visible to you in Google Calendar
- No analytics or tracking

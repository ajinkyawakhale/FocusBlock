/**
 * OAuth 2.0 Authentication Handler for Google Calendar API
 */

const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

/**
 * Get the current auth token using Chrome Identity API
 * @param {boolean} interactive - Whether to show interactive sign-in prompt
 * @returns {Promise<string|null>} Access token or null
 */
export async function getAuthToken(interactive = false) {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError) {
        if (interactive) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(null);
        }
      } else {
        resolve(token);
      }
    });
  });
}

/**
 * Sign in the user
 * @returns {Promise<{token: string, email: string}>}
 */
export async function signIn() {
  const token = await getAuthToken(true);
  if (!token) {
    throw new Error('Failed to obtain access token');
  }

  const email = await getUserEmail(token);
  return { token, email };
}

/**
 * Sign out the user
 * @returns {Promise<void>}
 */
export async function signOut() {
  const token = await getAuthToken(false);
  if (token) {
    // Revoke the token
    await revokeToken(token);

    // Remove cached token
    return new Promise((resolve, reject) => {
      chrome.identity.removeCachedAuthToken({ token }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }
}

/**
 * Revoke an access token
 * @param {string} token - The token to revoke
 */
async function revokeToken(token) {
  try {
    await fetch(`https://accounts.google.com/o/oauth2/revoke?token=${token}`);
  } catch (error) {
    console.error('Failed to revoke token:', error);
  }
}

/**
 * Get the user's email address
 * @param {string} token - Access token
 * @returns {Promise<string>}
 */
export async function getUserEmail(token) {
  const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to get user info');
  }

  const data = await response.json();
  return data.email;
}

/**
 * Check if user is currently authenticated
 * @returns {Promise<{isAuthenticated: boolean, email?: string}>}
 */
export async function checkAuthStatus() {
  try {
    const token = await getAuthToken(false);
    if (!token) {
      return { isAuthenticated: false };
    }

    const email = await getUserEmail(token);
    return { isAuthenticated: true, email };
  } catch (error) {
    return { isAuthenticated: false };
  }
}

/**
 * Ensure we have a valid token, refreshing if necessary
 * @returns {Promise<string>}
 */
export async function ensureValidToken() {
  let token = await getAuthToken(false);

  if (!token) {
    throw new Error('Not authenticated');
  }

  // Test if token is valid by making a simple API call
  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=1',
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );

  if (response.status === 401) {
    // Token expired, remove and get new one
    await new Promise((resolve) => {
      chrome.identity.removeCachedAuthToken({ token }, resolve);
    });
    token = await getAuthToken(true);
  }

  if (!token) {
    throw new Error('Failed to refresh authentication');
  }

  return token;
}

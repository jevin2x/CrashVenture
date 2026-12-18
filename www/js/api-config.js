// Local Live Server usually uses port 5500 while the API runs on port 3000.
// On a deployed site, the website and API share an origin. Cordova needs the
// public HTTPS URL of the deployed API instead of the local development URL.
const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
window.GAME_API_BASE = window.location.protocol === 'file:'
  ? 'https://YOUR_API_HOST'
  : localHost && window.location.port !== '3000'
    ? 'http://localhost:3000'
    : window.location.origin;

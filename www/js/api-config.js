
const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

window.GAME_API_BASE = localHost
  ? 'http://localhost:3000'
  : 'https://crashventure.onrender.com';

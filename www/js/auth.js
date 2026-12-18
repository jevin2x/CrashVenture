(() => {
  const API_BASE = String(window.GAME_API_BASE || '').replace(/\/$/, '');
  const TOKEN_KEY = 'cordova-platformer-session-v1';
  const LEGACY_SAVE_KEY = 'cordova-platformer-save-v1';
  const screen = document.getElementById('authScreen');
  const form = document.getElementById('authForm');
  const status = document.getElementById('authStatus');
  const usernameInput = document.getElementById('authUsername');
  const emailInput = document.getElementById('authEmail');
  const identifierInput = document.getElementById('authIdentifier');
  const passwordInput = document.getElementById('authPassword');
  const playerClassInput = document.getElementById('authPlayerClass');
  const submitButton = document.getElementById('authSubmit');
  const modeToggle = document.getElementById('authModeToggle');
  let authMode = 'login';
  const logoutButton = document.getElementById('authLogout');
  let sessionToken = localStorage.getItem(TOKEN_KEY) || '';
  let saveInFlight = false;
  let pendingSave = null;

  function apiUrl(path) { return `${API_BASE}${path}`; }
  async function ensureApiVersion() {
    const health = await request('/api/health');
    if (health.apiVersion !== 3) throw new Error('The game server is outdated. In its Command Prompt, press Ctrl+C, run npm install, run npm start again, then refresh this page.');
  }
  async function request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    let response;
    try { response = await fetch(apiUrl(path), { ...options, headers }); }
    catch (_) { throw new Error(`Could not reach ${API_BASE}. Check that the game API is running at this address.`); }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `API ${path} returned HTTP ${response.status} from ${API_BASE}.`);
    return result;
  }

  async function flushSaves() {
    if (saveInFlight || !pendingSave) return;
    saveInFlight = true;
    const next = pendingSave;
    pendingSave = null;
    try {
      await request('/api/progress', { method: 'PUT', body: JSON.stringify(next.data), keepalive: !!next.keepalive });
      const saveStatus = document.getElementById('saveStatus');
      if (saveStatus) saveStatus.textContent = 'Cloud save complete';
    } catch (error) {
      const saveStatus = document.getElementById('saveStatus');
      if (saveStatus) saveStatus.textContent = error.message;
      pendingSave = next;
    } finally {
      saveInFlight = false;
      if (pendingSave && (!document.hidden || pendingSave.keepalive)) window.setTimeout(flushSaves, pendingSave.keepalive ? 0 : 1500);
    }
  }

  window.saveCloudProgress = (snapshot, keepalive = false) => {
    pendingSave = { data: snapshot, keepalive };
    flushSaves();
  };

  function setAuthMode(mode) {
    authMode = mode;
    const registering = mode === 'register';
    document.querySelectorAll('[data-register-only]').forEach(field => { field.hidden = !registering; });
    document.querySelectorAll('[data-login-only]').forEach(field => { field.hidden = registering; });
    usernameInput.required = registering;
    emailInput.required = registering;
    identifierInput.required = !registering;
    document.getElementById('authTitle').textContent = registering ? 'Create your account' : 'Welcome back';
    document.getElementById('authDescription').textContent = registering ? 'Choose a username, Gmail, and your fighting style.' : 'Log in to continue your adventure.';
    submitButton.textContent = registering ? 'Create account' : 'Log in';
    document.getElementById('authSwitchPrompt').textContent = registering ? 'Already have an account?' : 'Don’t have an account?';
    modeToggle.textContent = registering ? 'Log in' : 'Register';
    document.getElementById('authScreen').setAttribute('aria-label', registering ? 'Create account' : 'Log in');
    status.textContent = '';
  }

  async function enterGame(accountClass = 'gunner', accountUsername = 'Player', serverChecked = false) {
    status.textContent = 'Loading cloud save…';
    if (!serverChecked) await ensureApiVersion();
    const definitions = await request('/api/game-data');
    window.GAME_ENEMIES = definitions.enemies;
    window.GAME_MAPS = definitions.worlds;
    window.GAME_SHOP_ITEMS = definitions.shopItems;
    window.GAME_CHARACTER_STATS = definitions.characters;
    window.GAME_GUN_DAMAGE = Object.fromEntries(Object.entries(definitions.guns).map(([key, value]) => [key, value.damage]));
    window.GAME_MELEE_DAMAGE = Object.fromEntries(Object.entries(definitions.meleeWeapons).map(([key, value]) => [key, value.damage]));
    window.GAME_MAP_LENGTH = definitions.config.mapLength;
    const result = await request('/api/progress');
    window.PLAYER_CLASS = result.playerClass || accountClass || 'gunner';
    window.PLAYER_USERNAME = result.username || accountUsername || 'Player';
    let save = result.progress;
    if (!save) {
      try {
        const oldSave = JSON.parse(localStorage.getItem(LEGACY_SAVE_KEY) || 'null');
        if (oldSave && [1, 2, 3, 4, 5].includes(oldSave.version)) {
          save = oldSave;
          await request('/api/progress', { method: 'PUT', body: JSON.stringify(save) });
        }
      } catch (_) { /* A missing or invalid old local save starts a new game. */ }
    }
    window.CLOUD_SAVE = save;
    screen.hidden = true;
    logoutButton.hidden = false;
    window.startGame();
    window.connectMultiplayer?.(sessionToken);
  }

  async function authenticate(action) {
    const registering = action === 'register';
    const email = emailInput.value.trim().toLowerCase();
    const username = usernameInput.value.trim().toLowerCase();
    const identifier = identifierInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (registering && !/^[a-z0-9_]{3,24}$/.test(username)) { status.textContent = 'Username must be 3–24 letters, numbers, or underscores.'; return; }
    const loginIsEmail = identifier.includes('@');
    if (registering && !/^[^\s@]+@gmail\.com$/.test(email) || !registering && loginIsEmail && !/^[^\s@]+@gmail\.com$/.test(identifier)) { status.textContent = 'Use a valid @gmail.com address.'; return; }
    status.textContent = registering ? 'Creating account…' : 'Signing in…';
    try {
      await ensureApiVersion();
      const body = registering
        ? { username, email, password, playerClass:playerClassInput.value }
        : { identifier, password };
      const result = await request(`/api/${action}`, { method: 'POST', body: JSON.stringify(body) });
      sessionToken = result.token;
      localStorage.setItem(TOKEN_KEY, sessionToken);
      await enterGame(result.playerClass, result.username, true);
    } catch (error) {
      sessionToken = '';
      localStorage.removeItem(TOKEN_KEY);
      status.textContent = error.message;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    authenticate(authMode);
  });
  modeToggle.addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));
  logoutButton.addEventListener('click', async () => {
    window.disconnectMultiplayer?.();
    try { await request('/api/logout', { method: 'POST', body: '{}' }); } catch (_) {}
    localStorage.removeItem(TOKEN_KEY);
    window.location.reload();
  });

  if (!API_BASE || API_BASE.includes('YOUR_API_HOST')) {
    status.textContent = 'The game API URL is not configured yet.';
  } else if (sessionToken) {
    enterGame().catch(error => {
      sessionToken = '';
      localStorage.removeItem(TOKEN_KEY);
      status.textContent = error.message;
    });
  }
  setAuthMode('login');
})();

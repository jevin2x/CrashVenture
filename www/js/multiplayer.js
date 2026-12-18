(() => {
  const peers = new Map();
  let socket = null;
  let sessionToken = '';
  let reconnectTimer = 0;
  let shouldReconnect = false;
  let authFailures = 0;
  window.remotePlayers = peers;

  function setStatus(text) {
    const element = document.getElementById('multiplayerStatus');
    if (element) element.textContent = text;
  }
  function setPeer(player) {
    if (player && player.id) peers.set(String(player.id), player);
    setStatus(`Multiplayer online · ${peers.size} other player${peers.size === 1 ? '' : 's'}`);
  }
  function clearReconnect() {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = 0;
  }
  function scheduleReconnect(delay = 2500) {
    if (!shouldReconnect) return;
    clearReconnect();
    reconnectTimer = window.setTimeout(connect, delay);
  }
  async function sessionStillValid() {
    const base = String(window.GAME_API_BASE || '').replace(/\/$/, '');
    if (!base || !sessionToken) return false;
    try {
      const response = await fetch(`${base}/api/progress`, { headers: { Authorization: `Bearer ${sessionToken}` } });
      return response.ok;
    } catch (_) {
      return null;
    }
  }
  function closeSocket() {
    if (!socket) return;
    const current = socket;
    socket = null;
    current.onopen = current.onmessage = current.onclose = current.onerror = null;
    try { current.close(); } catch (_) {}
  }
  function connect() {
    if (!shouldReconnect || !sessionToken) return;
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
    const base = String(window.GAME_API_BASE || '').replace(/\/$/, '');
    const wsBase = base.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
    let current;
    try { current = new WebSocket(`${wsBase}/multiplayer`); }
    catch (_) { setStatus('Multiplayer unavailable'); scheduleReconnect(4000); return; }
    socket = current;
    current.addEventListener('open', () => {
      if (socket !== current || current.readyState !== WebSocket.OPEN) return;
      current.send(JSON.stringify({ type:'auth', token:sessionToken }));
    });
    current.addEventListener('message', event => {
      if (socket !== current) return;
      let message;
      try { message = JSON.parse(event.data); } catch (_) { return; }
      if (message.type === 'welcome') {
        authFailures = 0;
        peers.clear();
        (message.peers || []).forEach(setPeer);
        setStatus(`Multiplayer online · ${peers.size} other player${peers.size === 1 ? '' : 's'}`);
      } else if (message.type === 'join' || message.type === 'state') setPeer(message.player);
      else if (message.type === 'leave') {
        peers.delete(String(message.id));
        setStatus(`Multiplayer online · ${peers.size} other player${peers.size === 1 ? '' : 's'}`);
      }
    });
    current.addEventListener('close', async event => {
      if (socket !== current) return;
      socket = null;
      peers.clear();
      if (!shouldReconnect) { setStatus('Multiplayer offline'); return; }
      if (event.code === 4401) {
        authFailures += 1;
        const valid = await sessionStillValid();
        if (!shouldReconnect || socket) return;
        if (valid === false) {
          shouldReconnect = false;
          setStatus('Multiplayer session expired');
          return;
        }
        setStatus(valid === null ? 'Reconnecting multiplayer…' : 'Refreshing multiplayer session…');
        scheduleReconnect(Math.min(10000, 1500 * authFailures));
        return;
      }
      authFailures = 0;
      setStatus('Reconnecting multiplayer…');
      scheduleReconnect(2500);
    });
    current.addEventListener('error', () => {
      if (socket === current) setStatus('Multiplayer connection interrupted');
    });
  }

  window.connectMultiplayer = token => {
    sessionToken = token || '';
    shouldReconnect = !!sessionToken;
    authFailures = 0;
    peers.clear();
    clearReconnect();
    closeSocket();
    if (!shouldReconnect) { setStatus('Multiplayer offline'); return; }
    setStatus('Connecting multiplayer…');
    connect();
  };
  window.disconnectMultiplayer = () => {
    shouldReconnect = false;
    authFailures = 0;
    peers.clear();
    clearReconnect();
    closeSocket();
    setStatus('Multiplayer offline');
  };
  window.sendMultiplayerState = state => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type:'state', ...state }));
  };
})();

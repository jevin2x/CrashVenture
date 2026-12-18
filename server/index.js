require('dotenv').config();

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const express = require('express');
const { Pool } = require('pg');
const { WebSocket, WebSocketServer } = require('ws');

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env and set the Neon connection string.');

const app = express();
const httpServer = http.createServer(app);
const multiplayer = new WebSocketServer({ noServer:true, maxPayload:4096 });
const connectedPlayers = new Map();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const catalog = require('./catalog.json');

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '1mb', strict: true }));

const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
function validGmail(email) { return /^[^\s@]+@gmail\.com$/.test(email) && email.length <= 254; }
function validateRegistration(req, res, next) {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const playerClass = req.body?.playerClass;
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: 'Username must be 3 to 24 letters, numbers, or underscores.' });
  if (!validGmail(email)) return res.status(400).json({ error: 'Enter a valid @gmail.com address.' });
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ error: 'Password must be 8 to 72 bytes long.' });
  if (!['gunner','fighter','summoner'].includes(playerClass)) return res.status(400).json({ error: 'Choose Gunner, Fighter, or Summoner.' });
  req.credentials = { username, email, password, playerClass };
  next();
}
function validateLogin(req, res, next) {
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const isEmail = identifier.includes('@');
  if (isEmail ? !validGmail(identifier) : !/^[a-z0-9_]{3,24}$/.test(identifier)) return res.status(400).json({ error: 'Enter your username or a valid @gmail.com address.' });
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ error: 'Password must be 8 to 72 bytes long.' });
  req.credentials = { identifier, isEmail, password };
  next();
}

async function issueSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await pool.query('INSERT INTO game_sessions(token_hash,user_id,expires_at) VALUES($1,$2,NULL)', [hashToken(token), userId]);
  return token;
}

async function requireSession(req, res, next) {
  try {
    const match = /^Bearer\s+([A-Za-z0-9_-]{30,})$/i.exec(req.get('authorization') || '');
    if (!match) return res.status(401).json({ error: 'Please log in again.' });
    const result = await pool.query('SELECT user_id FROM game_sessions WHERE token_hash=$1 AND (expires_at IS NULL OR expires_at>NOW())', [hashToken(match[1])]);
    if (!result.rowCount) return res.status(401).json({ error: 'Your session expired. Please log in again.' });
    req.userId = result.rows[0].user_id;
    req.sessionHash = hashToken(match[1]);
    next();
  } catch (error) { next(error); }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, apiVersion: 3 }));

function sendSocket(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}
function broadcastPlayer(payload, exceptSocket = null) {
  for (const [socket] of connectedPlayers) if (socket !== exceptSocket) sendSocket(socket, payload);
}

multiplayer.on('connection', socket => {
  let player = null;
  let lastStateAt = 0;
  let authenticating = false;
  const authTimeout = setTimeout(() => {
    if (!player && !authenticating && socket.readyState === WebSocket.OPEN) socket.close(4401, 'Authentication required');
  }, 15000);
  socket.on('message', async raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch (_) { return; }
    if (!player) {
      if (authenticating) return;
      if (message.type !== 'auth' || typeof message.token !== 'string' || !/^[A-Za-z0-9_-]{30,256}$/.test(message.token)) {
        clearTimeout(authTimeout);
        return socket.close(4401, 'Invalid session');
      }
      authenticating = true;
      try {
        const tokenHash = hashToken(message.token);
        const result = await pool.query('SELECT u.id,u.username,u.player_class FROM game_sessions s JOIN game_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND (s.expires_at IS NULL OR s.expires_at>NOW())', [tokenHash]);
        if (socket.readyState !== WebSocket.OPEN) return;
        if (!result.rowCount) { clearTimeout(authTimeout); return socket.close(4401, 'Session expired'); }
        clearTimeout(authTimeout);
        const playerClass = result.rows[0].player_class || 'gunner';
        player = { id:String(result.rows[0].id), username:result.rows[0].username || 'Player', playerClass, world:0, x:80, y:-54, facing:1, character:'runner', weapon:playerClass === 'fighter' ? 'wood-sword' : playerClass === 'summoner' ? 'soldier' : 'starter' };
        const existing = [...connectedPlayers.values()];
        connectedPlayers.set(socket, player);
        sendSocket(socket, { type:'welcome', peers:existing });
        broadcastPlayer({ type:'join', player }, socket);
      } catch (error) {
        console.error('Multiplayer session lookup failed:', error.message);
        clearTimeout(authTimeout);
        if (socket.readyState === WebSocket.OPEN) socket.close(1011, 'Could not authenticate');
      } finally {
        authenticating = false;
      }
      return;
    }
    if (message.type !== 'state' || Date.now() - lastStateAt < 70) return;
    if (!Number.isInteger(message.world) || message.world < 0 || message.world >= 10 || !Number.isFinite(message.x) || !Number.isFinite(message.y)) return;
    lastStateAt = Date.now();
    player.world = message.world;
    player.x = Math.max(0, Math.min(50000, message.x));
    player.y = Math.max(-2000, Math.min(500, message.y));
    player.facing = message.facing === -1 ? -1 : 1;
    if (typeof message.character === 'string' && /^[a-z-]{1,24}$/.test(message.character)) player.character = message.character;
    if (typeof message.weapon === 'string' && /^[a-z-]{1,24}$/.test(message.weapon)) player.weapon = message.weapon;
    broadcastPlayer({ type:'state', player }, socket);
  });
  socket.on('close', () => {
    clearTimeout(authTimeout);
    if (player) { connectedPlayers.delete(socket); broadcastPlayer({ type:'leave', id:player.id }, socket); }
  });
  socket.on('error', () => {});
});

httpServer.on('upgrade', (request, socket, head) => {
  if (request.url !== '/multiplayer') { socket.destroy(); return; }
  multiplayer.handleUpgrade(request, socket, head, client => multiplayer.emit('connection', client, request));
});

app.get('/api/game-data', async (_req, res, next) => {
  try {
    const result = await pool.query('SELECT category,definition_key,data FROM game_definitions ORDER BY category,definition_key');
    const definitions = { enemies:{}, worlds:[], shopItems:{}, characters:{}, guns:{}, meleeWeapons:{}, config:{} };
    for (const row of result.rows) {
      if (row.category === 'worlds') definitions.worlds.push(row.data);
      else if (definitions[row.category]) definitions[row.category][row.definition_key] = row.data;
    }
    definitions.worlds.sort((a,b) => a.order-b.order);
    res.json(definitions);
  } catch (error) { next(error); }
});

app.post('/api/register', validateRegistration, async (req, res, next) => {
  try {
    const passwordHash = await bcrypt.hash(req.credentials.password, 12);
    const result = await pool.query('INSERT INTO game_users(username,email,player_class,password_hash) VALUES($1,$2,$3,$4) RETURNING id', [req.credentials.username, req.credentials.email, req.credentials.playerClass, passwordHash]);
    const token = await issueSession(result.rows[0].id);
    res.status(201).json({ token, playerClass:req.credentials.playerClass, username:req.credentials.username });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'That username or Gmail already has an account. Log in instead.' });
    next(error);
  }
});

app.post('/api/login', validateLogin, async (req, res, next) => {
  try {
    const result = await pool.query(`SELECT id,password_hash,player_class,username FROM game_users WHERE ${req.credentials.isEmail ? 'email' : 'username'}=$1`, [req.credentials.identifier]);
    if (!result.rowCount || !(await bcrypt.compare(req.credentials.password, result.rows[0].password_hash))) return res.status(401).json({ error: 'Username/Gmail or password is incorrect.' });
    res.json({ token: await issueSession(result.rows[0].id), playerClass:result.rows[0].player_class, username:result.rows[0].username });
  } catch (error) { next(error); }
});

app.post('/api/logout', requireSession, async (req, res, next) => {
  try { await pool.query('DELETE FROM game_sessions WHERE token_hash=$1', [req.sessionHash]); res.sendStatus(204); }
  catch (error) { next(error); }
});

app.get('/api/progress', requireSession, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT s.progress,s.updated_at,u.player_class,u.username FROM game_users u LEFT JOIN game_saves s ON s.user_id=u.id WHERE u.id=$1', [req.userId]);
    res.json({ progress: result.rows[0]?.progress ?? null, updatedAt: result.rows[0]?.updated_at ?? null, playerClass:result.rows[0]?.player_class || 'gunner', username:result.rows[0]?.username || 'Player' });
  } catch (error) { next(error); }
});

app.put('/api/progress', requireSession, async (req, res, next) => {
  try {
    const progress = req.body;
    if (!progress || typeof progress !== 'object' || Array.isArray(progress) || ![1, 2, 3, 4, 5].includes(progress.version)) return res.status(400).json({ error: 'Invalid progress data.' });
    const encoded = JSON.stringify(progress);
    if (Buffer.byteLength(encoded, 'utf8') > 950_000) return res.status(413).json({ error: 'Progress data is too large.' });
    await pool.query(
      'INSERT INTO game_saves(user_id,progress,updated_at) VALUES($1,$2::jsonb,NOW()) ON CONFLICT(user_id) DO UPDATE SET progress=EXCLUDED.progress,updated_at=NOW()',
      [req.userId, encoded]
    );
    res.json({ ok: true });
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  console.error('API request failed:', error.message);
  res.status(500).json({ error: 'The server could not complete that request.' });
});

async function start() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  for (const [category, values] of Object.entries(catalog)) {
    const entries = Array.isArray(values) ? values.map(value => [String(value.order).padStart(3,'0'), value]) : Object.entries(values);
    for (const [key, data] of entries) {
      await pool.query(
        'INSERT INTO game_definitions(category,definition_key,data) VALUES($1,$2,$3::jsonb) ON CONFLICT(category,definition_key) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()',
        [category, key, JSON.stringify(data)]
      );
    }
    await pool.query('DELETE FROM game_definitions WHERE category=$1 AND NOT (definition_key=ANY($2::text[]))', [category, entries.map(([key]) => key)]);
  }
  const port = Number(process.env.PORT) || 3000;
  app.use(express.static(path.join(__dirname, '..', 'www')));
  httpServer.listen(port, '0.0.0.0', () => console.log(`Game API listening on port ${port}`));
}

start().catch(error => { console.error('Could not start game API:', error.message); process.exit(1); });

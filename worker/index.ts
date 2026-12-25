import { BUILDS, SEXES, USERNAME_RE, isDay, parseEntry, type Entry, type User, type Weight } from '../src/shared';
import { KEY_RE, SESSION_DAYS, hashKey, randomHex, readToken, sameHash, sessionCookie, sha256 } from './auth';
import { findVariations, lookAtPhoto } from './scan';

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  GEMINI_MODELS: string;
}

const SCANS_PER_DAY = 60;
const MAX_ENTRIES_PER_DAY = 100;
const DAY_MS = 86_400_000;

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
}

async function readBody(req: Request, maxBytes = 20_000): Promise<any> {
  if (Number(req.headers.get('content-length') || 0) > maxBytes) throw new ApiError(413, 'That is too large.');
  const raw = await req.text();
  if (raw.length > maxBytes) throw new ApiError(413, 'That is too large.');
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === 'object') return v;
  } catch {}
  throw new ApiError(400, 'The request was not valid.');
}

/** Counts one use of `key` and returns the total in the current window. */
async function count(env: Env, key: string, windowMs: number): Promise<number> {
  const now = Date.now();
  const row = await env.DB.prepare(
    `INSERT INTO limits (key, count, resets_at) VALUES (?1, 1, ?2)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN resets_at <= ?3 THEN 1 ELSE count + 1 END,
       resets_at = CASE WHEN resets_at <= ?3 THEN ?2 ELSE resets_at END
     RETURNING count`,
  )
    .bind(key, now + windowMs, now)
    .first<{ count: number }>();
  return row!.count;
}

const toUser = (r: any): User => ({
  id: r.id,
  username: r.username,
  name: r.name,
  weeklyGoal: r.weekly_goal,
  sex: r.sex,
  build: r.build,
  createdAt: r.created_at,
});

const toEntry = (r: any): Entry => ({
  id: r.id,
  day: r.day,
  exercise: r.exercise,
  muscle: r.muscle,
  secondary: JSON.parse(r.secondary),
  metric: r.metric,
  sets: JSON.parse(r.sets),
  createdAt: r.created_at,
});

async function startSession(env: Env, userId: string, secure: boolean) {
  const token = randomHex(32);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), userId, now + SESSION_DAYS * DAY_MS),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM limits WHERE resets_at < ?').bind(now),
  ]);
  return { 'set-cookie': sessionCookie(token, secure) };
}

function readName(v: unknown) {
  const name = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 40) throw new ApiError(400, 'Enter a name of up to 40 characters.');
  return name;
}

function readGoal(v: unknown) {
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > 7) throw new ApiError(400, 'Pick a goal from 1 to 7 days, or no goal.');
  return v as number;
}

/** Older copies of the app don't send these, so they may be missing. */
function readChoice<T extends string>(v: unknown, options: readonly T[], before: T | null = null): T | null {
  if (v === undefined || v === null) return before;
  if (!options.includes(v as T)) throw new ApiError(400, 'The request was not valid.');
  return v as T;
}

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  const route = `${req.method} ${url.pathname.slice(4)}`;
  const secure = url.protocol === 'https:';

  // Together with the SameSite cookie, this stops other websites from acting for a signed-in user.
  if (req.method !== 'GET' && req.headers.get('origin') !== url.origin) throw new ApiError(403, 'That request came from another site.');

  const ip = req.headers.get('cf-connecting-ip') || 'local';

  if (route === 'POST /signup') {
    const b = await readBody(req);
    const username = String(b.username || '').trim().toLowerCase();
    if (!USERNAME_RE.test(username)) throw new ApiError(400, 'Use 3 to 30 letters, numbers, dots, dashes or underscores for the username.');
    if (!KEY_RE.test(b.key)) throw new ApiError(400, 'The request was not valid.');
    const name = readName(b.name);
    if ((await count(env, `signup:${ip}`, DAY_MS)) > 20) throw new ApiError(429, 'Too many new accounts from this network today. Try again tomorrow.');
    const salt = randomHex(16);
    const user: User = { id: crypto.randomUUID(), username, name, weeklyGoal: 0, sex: readChoice(b.sex, SEXES), build: readChoice(b.build, BUILDS), createdAt: Date.now() };
    const added = await env.DB.prepare(
      'INSERT INTO users (id, username, name, pass_hash, pass_salt, weekly_goal, sex, build, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO NOTHING',
    )
      .bind(user.id, username, name, await hashKey(b.key, salt), salt, user.weeklyGoal, user.sex, user.build, user.createdAt)
      .run();
    if (!added.meta.changes) throw new ApiError(409, 'That username is taken. Try another one.');
    return json({ user }, 201, await startSession(env, user.id, secure));
  }

  if (route === 'POST /login') {
    const b = await readBody(req);
    const username = String(b.username || '').trim().toLowerCase().slice(0, 40);
    if (!KEY_RE.test(b.key)) throw new ApiError(400, 'The request was not valid.');
    const [byUser, byIp] = [await count(env, `login:${username}:${ip}`, 900_000), await count(env, `login-ip:${ip}`, 900_000)];
    if (byUser > 10 || byIp > 60) throw new ApiError(429, 'Too many tries. Wait 15 minutes and try again.');
    const row: any = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
    const hash = await hashKey(b.key, row?.pass_salt ?? '00'.repeat(16));
    if (!row || !sameHash(hash, row.pass_hash)) throw new ApiError(401, 'That username and password do not match.');
    await env.DB.prepare('DELETE FROM limits WHERE key = ?').bind(`login:${username}:${ip}`).run();
    return json({ user: toUser(row) }, 200, await startSession(env, row.id, secure));
  }

  const token = readToken(req);
  const tokenHash = token ? await sha256(token) : '';

  if (route === 'POST /logout') {
    if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', secure) });
  }

  // Everything below needs a signed-in user, and only ever touches that user's rows.
  const me: any =
    token &&
    (await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(tokenHash, Date.now()).first());
  if (!me) throw new ApiError(401, 'Please sign in again.');

  if (route === 'GET /me') return json({ user: toUser(me) });

  if (route === 'PATCH /me') {
    const b = await readBody(req);
    const name = b.name === undefined ? me.name : readName(b.name);
    const goal = b.weeklyGoal === undefined ? me.weekly_goal : readGoal(b.weeklyGoal);
    const sex = readChoice(b.sex, SEXES, me.sex);
    const build = readChoice(b.build, BUILDS, me.build);
    await env.DB.prepare('UPDATE users SET name = ?, weekly_goal = ?, sex = ?, build = ? WHERE id = ?').bind(name, goal, sex, build, me.id).run();
    return json({ user: toUser({ ...me, name, weekly_goal: goal, sex, build }) });
  }

  if (route === 'POST /password') {
    const b = await readBody(req);
    if (!KEY_RE.test(b.key) || !KEY_RE.test(b.newKey)) throw new ApiError(400, 'The request was not valid.');
    if ((await count(env, `password:${me.id}`, 900_000)) > 10) throw new ApiError(429, 'Too many tries. Wait 15 minutes and try again.');
    if (!sameHash(await hashKey(b.key, me.pass_salt), me.pass_hash)) throw new ApiError(403, 'Your current password is not right.');
    const salt = randomHex(16);
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?').bind(await hashKey(b.newKey, salt), salt, me.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').bind(me.id, tokenHash),
    ]);
    return json({ ok: true });
  }

  if (route === 'GET /entries') {
    const from = url.searchParams.get('from');
    if (!isDay(from)) throw new ApiError(400, 'The request was not valid.');
    const { results } = await env.DB.prepare('SELECT * FROM entries WHERE user_id = ? AND day >= ? ORDER BY day, created_at').bind(me.id, from).all();
    return json({ entries: results.map(toEntry) });
  }

  const entryId = url.pathname.match(/^\/api\/entries\/([^/]+)$/)?.[1];
  if (entryId && req.method === 'PUT') {
    const e = parseEntry(entryId, await readBody(req));
    if (!e) throw new ApiError(400, 'That log entry is not valid.');
    const used = await env.DB.prepare('SELECT COUNT(*) AS n FROM entries WHERE user_id = ? AND day = ? AND id <> ?').bind(me.id, e.day, e.id).first<{ n: number }>();
    if (used!.n >= MAX_ENTRIES_PER_DAY) throw new ApiError(400, 'That day is full.');
    await env.DB.prepare(
      `INSERT INTO entries (user_id, id, day, exercise, muscle, secondary, metric, sets, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, id) DO UPDATE SET day = excluded.day, exercise = excluded.exercise, muscle = excluded.muscle,
         secondary = excluded.secondary, metric = excluded.metric, sets = excluded.sets`,
    )
      .bind(me.id, e.id, e.day, e.exercise, e.muscle, JSON.stringify(e.secondary), e.metric, JSON.stringify(e.sets), e.createdAt)
      .run();
    return json({ entry: e });
  }
  if (entryId && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM entries WHERE user_id = ? AND id = ?').bind(me.id, entryId).run();
    return json({ ok: true });
  }

  if (route === 'GET /weights') {
    const from = url.searchParams.get('from');
    if (!isDay(from)) throw new ApiError(400, 'The request was not valid.');
    const { results } = await env.DB.prepare('SELECT day, kg FROM weights WHERE user_id = ? AND day >= ? ORDER BY day').bind(me.id, from).all<Weight>();
    return json({ weights: results });
  }

  const weightDay = url.pathname.match(/^\/api\/weights\/([^/]+)$/)?.[1];
  if (weightDay && req.method === 'PUT') {
    const kg = Math.round(Number((await readBody(req)).kg) * 10) / 10;
    if (!isDay(weightDay) || !(kg >= 20 && kg <= 400)) throw new ApiError(400, 'Enter a weight from 20 to 400 kg.');
    await env.DB.prepare('INSERT INTO weights (user_id, day, kg) VALUES (?, ?, ?) ON CONFLICT(user_id, day) DO UPDATE SET kg = excluded.kg').bind(me.id, weightDay, kg).run();
    return json({ weight: { day: weightDay, kg } });
  }
  if (weightDay && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM weights WHERE user_id = ? AND day = ?').bind(me.id, weightDay).run();
    return json({ ok: true });
  }

  if (route === 'POST /scan' || route === 'POST /variations') {
    const b = await readBody(req, 3_000_000);
    if (!env.GEMINI_API_KEY) throw new ApiError(503, 'The scanner is not set up yet. You can still find the equipment in the list.');
    const allow = async () => {
      if ((await count(env, `scan:${me.id}`, DAY_MS)) > SCANS_PER_DAY) throw new ApiError(429, 'You have used all your scans for today. You can still find the equipment in the list.');
    };
    const models = env.GEMINI_MODELS.split(',');
    const busy = new ApiError(503, 'The scanner is busy right now. Try again in a minute, or find the equipment in the list.');

    if (route === 'POST /scan') {
      const m = typeof b.image === 'string' && b.image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!m) throw new ApiError(400, 'That photo could not be read.');
      await allow();
      const look = await lookAtPhoto(env.GEMINI_API_KEY, models, m[1], m[2]);
      if (!look) throw busy;
      return json(look);
    }

    const name = typeof b.name === 'string' ? b.name.trim().slice(0, 80) : '';
    if (!name) throw new ApiError(400, 'The request was not valid.');
    const known = Array.isArray(b.known) ? b.known.filter((k: unknown) => typeof k === 'string').map((k: string) => k.slice(0, 80)).slice(0, 40) : [];
    await allow();
    const more = await findVariations(env.GEMINI_API_KEY, models, name, known);
    if (!more) throw busy;
    return json(more);
  }

  throw new ApiError(404, 'Not found.');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await api(req, env, url);
    } catch (err) {
      if (err instanceof ApiError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'Something went wrong. Try again.' }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

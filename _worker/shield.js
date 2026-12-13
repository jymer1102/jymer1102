/**
 * shield.js : jymer1102's own human check (no third-party service).
 * Runs on your Cloudflare Worker (the same one as contact-form-handler.jymer1102.com).
 * Jekyll ignores this folder (it starts with "_"), so it is never published on the site.
 *
 * What it does
 *   POST /shield/challenge  hands out a signed puzzle (8 small proof-of-work puzzles)
 *   POST /shield/verify     checks the solved puzzles + the page's behaviour signals, returns a 15 min token
 *   POST /shield/reveal     swaps a valid token for the contact details (kept in a Worker secret, never in the site's files)
 *   requireHuman()          the contact form handler calls this before sending anything
 *
 * Setup (once)
 *   1. Secrets:   npx wrangler secret put SHIELD_SECRET     (any long random string, 32+ characters)
 *                 npx wrangler secret put SHIELD_CONTACTS   (JSON, e.g. {"email":"…","studio":"…","dev":"…","phone":"+1…"})
 *   2. Optional:  vars  SHIELD_ORIGINS = "https://jymer1102.com,https://www.jymer1102.com"
 *                 KV    binding named SHIELD_KV  (makes each token work for ONE form submission, and each puzzle for one verify)
 *   3. In your existing Worker's fetch():
 *
 *        import { handleShield, requireHuman } from './shield.js';
 *
 *        const url = new URL(request.url);
 *        if (url.pathname.startsWith('/shield/')) return handleShield(request, env);   // also answers CORS preflight
 *
 *        // …then, in the code that handles the contact form POST, before anything is sent:
 *        const form = await request.formData();
 *        const human = await requireHuman(request, env, form.get('shield_token'));
 *        if (!human.ok) return new Response('Human check failed', { status: 401, headers: corsFor(request, env) });
 *
 *      (If your handler already builds its own CORS headers, use those instead of corsFor.)
 */

const enc = new TextEncoder();

const BITS = 12;             // leading zero bits each puzzle needs (≈4,096 hashes on average)
const PUZZLES = 8;           // several small puzzles keeps the solve time steady
const MIN_AGE = 900;         // ms a challenge must "age" before it can be verified (the hold takes ~1.2 s)
const MAX_AGE = 120_000;     // ms a challenge stays valid
const TOKEN_TTL = 15 * 60_000;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function leadingZeroBits(bytes) {
  let n = 0;
  for (const b of bytes) {
    if (b === 0) { n += 8; continue; }
    n += Math.clz32(b) - 24;
    break;
  }
  return n;
}

const ipOf = (request) => request.headers.get('CF-Connecting-IP') || '';

export function corsFor(request, env) {
  const allowed = (env.SHIELD_ORIGINS || 'https://jymer1102.com').split(',').map((s) => s.trim());
  const origin = request.headers.get('Origin');
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

const reply = (request, env, body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...corsFor(request, env) },
  });

// ---------- tokens ----------
async function makeToken(env, request) {
  const exp = Date.now() + TOKEN_TTL;
  const id = hex(crypto.getRandomValues(new Uint8Array(8)));
  const body = `${exp}.${id}`;
  return `${body}.${await hmac(env.SHIELD_SECRET, `tok|${body}|${ipOf(request)}`)}`;
}

async function readToken(env, request, token) {
  if (typeof token !== 'string' || token.length > 120) return null;
  const [exp, id, sig] = token.split('.');
  if (!exp || !id || !sig || Number(exp) < Date.now()) return null;
  const want = await hmac(env.SHIELD_SECRET, `tok|${exp}.${id}|${ipOf(request)}`);
  return same(want, sig) ? { id, exp: Number(exp) } : null;
}

/** Call from the contact form handler. Returns { ok: true } or { ok: false, reason }. */
export async function requireHuman(request, env, token) {
  if (!env.SHIELD_SECRET) return { ok: false, reason: 'not-configured' };
  const t = await readToken(env, request, token);
  if (!t) return { ok: false, reason: 'invalid-or-expired' };
  if (env.SHIELD_KV) {                       // optional: one form submission per token
    const key = `used:${t.id}`;
    if (await env.SHIELD_KV.get(key)) return { ok: false, reason: 'used' };
    await env.SHIELD_KV.put(key, '1', { expirationTtl: 1200 });
  }
  return { ok: true };
}

// ---------- routes ----------
export async function handleShield(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsFor(request, env) });
  if (request.method !== 'POST') return reply(request, env, { error: 'method' }, 405);
  if (!env.SHIELD_SECRET) return reply(request, env, { error: 'not-configured' }, 500);

  const origin = request.headers.get('Origin');
  if (origin && !corsFor(request, env)['Access-Control-Allow-Origin']) return reply(request, env, { error: 'origin' }, 403);

  const route = new URL(request.url).pathname.replace(/\/+$/, '').split('/').pop();
  let body = {};
  try { body = await request.json(); } catch { /* empty body is fine for /challenge */ }

  if (route === 'challenge') {
    const c = { t: Date.now(), n: hex(crypto.getRandomValues(new Uint8Array(12))), b: BITS, k: PUZZLES };
    c.sig = await hmac(env.SHIELD_SECRET, `chal|${c.t}|${c.n}|${c.b}|${c.k}|${ipOf(request)}`);
    return reply(request, env, c);
  }

  if (route === 'verify') {
    const fail = () => reply(request, env, { error: 'failed' }, 403);
    const { c, s, g } = body || {};
    if (!c || !Array.isArray(s) || !g) return fail();

    // 1. the challenge is ours, for this visitor, and the right age
    const want = await hmac(env.SHIELD_SECRET, `chal|${c.t}|${c.n}|${c.b}|${c.k}|${ipOf(request)}`);
    if (!same(want, c.sig)) return fail();
    const age = Date.now() - Number(c.t);
    if (!(age >= MIN_AGE && age <= MAX_AGE)) return fail();

    // 2. every puzzle is solved (difficulty comes from the signed challenge, not from the browser)
    if (s.length !== c.k) return fail();
    for (let i = 0; i < c.k; i++) {
      const v = s[i];
      if (typeof v !== 'string' || !/^[0-9a-z]{1,20}$/.test(v)) return fail();
      const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${c.n}:${i}:${v}`));
      if (leadingZeroBits(new Uint8Array(digest)) < c.b) return fail();
    }

    // 3. the page reported a real person's press (loose on purpose; a determined script can fake these)
    const ua = request.headers.get('User-Agent') || '';
    if (g.wd === true || g.tr !== true) return fail();
    if (!(g.h >= 1000 && g.h <= 60_000) || !(g.d >= 1500) || !(g.i >= 1)) return fail();
    if (!ua || /HeadlessChrome|PhantomJS|Selenium|puppeteer|playwright/i.test(ua)) return fail();

    // 4. optional: each solved challenge works once
    if (env.SHIELD_KV) {
      const key = `chal:${c.sig}`;
      if (await env.SHIELD_KV.get(key)) return fail();
      await env.SHIELD_KV.put(key, '1', { expirationTtl: 300 });
    }

    const token = await makeToken(env, request);
    return reply(request, env, { token, exp: Number(token.split('.')[0]) });
  }

  if (route === 'reveal') {
    const t = await readToken(env, request, body && body.token);
    if (!t) return reply(request, env, { error: 'expired' }, 401);
    let contacts = {};
    try { contacts = JSON.parse(env.SHIELD_CONTACTS || '{}'); } catch { /* leave empty */ }
    return reply(request, env, { contacts });
  }

  return reply(request, env, { error: 'not-found' }, 404);
}

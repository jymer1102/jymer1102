/* shield.js : the site's own human check (no third-party service).
   Used by the Connect page. Press and hold the button for about a second; while you
   hold, your browser solves a small puzzle from the Worker (see _worker/shield.js),
   and the Worker hands back a short-lived token. connect.js uses that token to
   unlock the contact details and the message form. */
(function () {
  const root = document.querySelector('[data-shield]');
  if (!root) return;

  const API = (root.dataset.api || '').replace(/\/$/, '');
  const HOLD_MS = 1200;
  const STORE = 'shield:v1';

  const btn = root.querySelector('.shield-btn');
  const btnLabel = root.querySelector('.shield-btn-label');
  const title = root.querySelector('.shield-title');
  const sub = root.querySelector('.shield-sub');
  const status = root.querySelector('.shield-status');
  const icon = root.querySelector('.shield-icon re-icon');
  const enc = new TextEncoder();

  const TEXT = {
    idle: ['Quick human check', 'Press and hold the button to unlock my contact details and the message form.', 'Hold to verify'],
    holding: ['Quick human check', 'Keep holding…', 'Keep holding…'],
    checking: ['Quick human check', 'Checking…', 'Checking…'],
    done: ['Verified', 'Contact details and the message form are unlocked.', 'Verified'],
    expired: ['Check again', 'Your verification ran out. Hold the button to send your message.', 'Hold to verify']
  };

  let state = 'idle';
  let token = null;
  let expTimer = 0;
  let run = null;
  let holdTimer = 0;
  let holdStart = 0;
  let pressTrusted = false;
  let interactions = 0;
  const loadedAt = performance.now();
  const listeners = [];

  // Real input seen on the page (scripts that just call fetch() never produce any)
  ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach((type) => {
    window.addEventListener(type, (e) => { if (e.isTrusted) interactions++; }, { passive: true, capture: true });
  });

  const setState = (next, variant) => {
    state = next;
    root.dataset.state = next;
    const [t, s, b] = TEXT[variant || next];
    title.textContent = t;
    sub.textContent = s;
    btnLabel.textContent = b;
    btn.disabled = false;
    btn.setAttribute('aria-busy', String(next === 'checking'));
    if (icon) icon.setAttribute('icon', next === 'done' ? 'lock-open' : 'shield');
    if (next !== 'error') showStatus('');
  };

  const showStatus = (message) => {
    status.classList.toggle('is-visible', !!message);
    status.innerHTML = message
      ? '<re-icon icon="alert-circle" weight="outline" decorative></re-icon><span></span>'
      : '';
    if (message) status.querySelector('span').textContent = message;
  };

  const notify = (ok) => listeners.slice().forEach((cb) => cb(ok));

  // ---------- talking to the Worker ----------
  const post = async (path, body) => {
    const res = await fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      cache: 'no-store',
      credentials: 'omit'
    });
    if (!res.ok) {
      const err = new Error('HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return res.json();
  };

  // ---------- the puzzle ----------
  const zeroBits = (bytes) => {
    let n = 0;
    for (const b of bytes) {
      if (b === 0) { n += 8; continue; }
      n += Math.clz32(b) - 24;
      break;
    }
    return n;
  };

  const findNonce = async (n, i, bits, job) => {
    const BATCH = 48;
    for (let x = 0; ; x += BATCH) {
      if (job.cancelled) throw new Error('cancelled');
      const tries = [];
      for (let j = 0; j < BATCH; j++) tries.push((x + j).toString(36));
      const hashes = await Promise.all(
        tries.map((v) => crypto.subtle.digest('SHA-256', enc.encode(`${n}:${i}:${v}`)))
      );
      for (let j = 0; j < BATCH; j++) {
        if (zeroBits(new Uint8Array(hashes[j])) >= bits) return tries[j];
      }
    }
  };

  const solve = async (job) => {
    if (!window.crypto || !crypto.subtle) throw new Error('no-crypto');
    const c = await post('/challenge');
    const s = [];
    for (let i = 0; i < c.k; i++) s.push(await findNonce(c.n, i, c.b, job));
    return { c, s };
  };

  // ---------- press and hold ----------
  const startHold = (e) => {
    if (state !== 'idle' && state !== 'error') return;
    if (e.type === 'pointerdown' && e.button !== 0) return;
    if (e.type === 'keydown' && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return;
    if (e.type === 'keydown') e.preventDefault();

    pressTrusted = e.isTrusted;
    if (e.pointerId !== undefined && btn.setPointerCapture) {
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* not important */ }
    }

    setState('holding');
    holdStart = performance.now();
    run = { cancelled: false };
    const job = run;
    const puzzle = solve(job);
    puzzle.catch(() => {});
    holdTimer = setTimeout(() => finish(job, puzzle), HOLD_MS);
  };

  const endHold = () => {
    if (state !== 'holding') return;
    clearTimeout(holdTimer);
    run.cancelled = true;
    setState('idle');
  };

  const fail = (err) => {
    setState('error', 'idle');
    let message = "That didn't look right. Press and hold for a full second, then let go once it says Verified.";
    if (err && err.message === 'no-crypto') message = "This browser can't run the check. Try a recent version of Safari, Chrome, Firefox or Edge.";
    else if (!err || !err.status) message = "Couldn't reach the verification server. Check your connection and try again.";
    else if (err.status >= 500) message = 'The verification server is having trouble. Please try again in a moment.';
    showStatus(message);
  };

  const finish = async (job, puzzle) => {
    if (state !== 'holding') return;
    const held = performance.now() - holdStart;
    setState('checking');
    try {
      const { c, s } = await puzzle;
      const signals = {
        h: Math.round(held),
        d: Math.round(performance.now() - loadedAt),
        i: interactions,
        tr: pressTrusted,
        wd: navigator.webdriver === true
      };
      const res = await post('/verify', { c, s, g: signals });
      accept(res.token, res.exp);
    } catch (err) {
      if (err && err.message === 'cancelled') return;
      fail(err);
    }
  };

  // ---------- result ----------
  const accept = (t, exp) => {
    token = t;
    try { sessionStorage.setItem(STORE, JSON.stringify({ token: t, exp })); } catch (e) { /* private mode */ }
    clearTimeout(expTimer);
    expTimer = setTimeout(() => api.lock('expired'), Math.max(1000, exp - Date.now() - 5000));
    setState('done');
    notify(true);
  };

  const api = {
    api: API,
    get token() { return token; },
    verified: () => !!token,
    // cb(true) when unlocked (called straight away if it already is), cb(false) when it locks again
    on(cb) { listeners.push(cb); if (token) cb(true); },
    lock(reason) {
      token = null;
      clearTimeout(expTimer);
      try { sessionStorage.removeItem(STORE); } catch (e) { /* ignore */ }
      setState('idle', reason === 'expired' ? 'expired' : 'idle');
      notify(false);
    },
    // Send the visitor to the check (used by the locked rows and the locked form)
    focus() {
      root.scrollIntoView({ behavior: 'smooth', block: 'center' });
      root.classList.remove('is-nudged');
      void root.offsetWidth;
      root.classList.add('is-nudged');
      setTimeout(() => btn.focus({ preventScroll: true }), 350);
    }
  };
  window.Shield = api;

  // ---------- wiring ----------
  btn.addEventListener('pointerdown', startHold);
  btn.addEventListener('pointerup', endHold);
  btn.addEventListener('pointercancel', endHold);
  btn.addEventListener('keydown', startHold);
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  btn.addEventListener('blur', endHold);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', (e) => e.preventDefault());

  root.style.setProperty('--hold', HOLD_MS + 'ms');
  setState('idle');

  // Already verified earlier in this tab? Pick up where it left off.
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE));
    if (saved && saved.token && saved.exp - Date.now() > 20000) accept(saved.token, saved.exp);
  } catch (e) { /* nothing saved */ }
})();

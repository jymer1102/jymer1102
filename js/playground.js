/* playground.js : Playground page only */
(function () {
// Theme color comes from --accent at the top of style.css (single source of truth).
const ACCENT = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4faafe';
const ACCENT_GLOW = `color-mix(in srgb, ${ACCENT} 35%, transparent)`;

const DEFAULT_HTML = `<h1><re-icon icon="handshake"></re-icon> Hello, user<span class="cursor"></span></h1>
<p>Edit the HTML, CSS, and JS boxes above and watch the preview update.</p>
<button id="demo-btn"><span><re-icon icon="cursor" weight="outline" decorative></re-icon> Click me!</span></button>
`;

const DEFAULT_CSS = `
:root {
  --bg-color: #0a0a0c;
  --card-bg: #111116;
  --text-main: #f7f7f7;
  --text-muted: #a3a3ac;
  --accent-color: ${ACCENT};
  --accent-bright: ${ACCENT};
  --accent-glow: ${ACCENT_GLOW};
  --border-color: rgba(255, 255, 255, 0.08);
  --radius: 12px;
  --font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

:root[data-theme="light"] {
  --bg-color: #f4f5f8;
  --card-bg: #ffffff;
  --text-main: #15151a;
  --text-muted: #46464f;
  --accent-bright: ${ACCENT};
  --border-color: rgba(10, 10, 12, 0.09);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  background-color: var(--bg-color);
  color: var(--text-main);
  font-family: var(--font-family);
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 2rem;
  text-align: center;
  cursor: url("https://jymer1102.com/images/cursor/arrow.cur") 4 4, default;
}

a, button, select, input[type="submit"] {
  cursor: url("https://jymer1102.com/images/cursor/pointer.cur") 13 2, url("https://jymer1102.com/images/cursor/arrow.cur") 4 4, pointer !important;
}

h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 1rem;
  background: linear-gradient(120deg, #ffffff 0%, #ffffff 45%, var(--accent-bright) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

:root[data-theme="light"] h1 {
  background: linear-gradient(120deg, #0a0a0c 0%, #0a0a0c 45%, var(--accent-bright) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

p {
  color: var(--text-muted);
  font-size: 1rem;
  line-height: 1.6;
  max-width: 480px;
  margin-bottom: 1.75rem;
}

#demo-btn {
  font-family: var(--font-family);
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-main);
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  padding: 12px 24px;
  border-radius: var(--radius);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  
  will-change: transform;
  transform-style: preserve-3d;
  --tilt-rx: 0;
  --tilt-ry: 0;

  transition: transform 0.12s ease-out, 
              border-color 0.3s cubic-bezier(0.22, 0.8, 0.28, 1), 
              box-shadow 0.3s cubic-bezier(0.22, 0.8, 0.28, 1),
              color 0.3s cubic-bezier(0.22, 0.8, 0.28, 1);
}

#demo-btn > * {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transform-style: preserve-3d;
  transform: translateZ(12px) rotateX(calc(var(--tilt-rx) * -1deg)) rotateY(calc(var(--tilt-ry) * -1deg));
  transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.28, 1);
}

#demo-btn:hover {
  border-color: var(--accent-color);
  color: var(--accent-bright);
  box-shadow: 0 0 20px var(--accent-glow);
}

#demo-btn:hover > * {
  transform: translateZ(24px) scale(1.04) rotateX(calc(var(--tilt-rx) * -1deg)) rotateY(calc(var(--tilt-ry) * -1deg));
}

#demo-btn:active {
  transform: translateY(-1px);

}
body {
  cursor: url("https://jymer1102.com/images/cursor/arrow.cur") 4 4, auto;
}
a, a *, 
button, button *, 
input[type="submit"], 
input[type="button"], 
[role="button"] {
  cursor: url("https://jymer1102.com/images/cursor/pointer.cur") 13 2, url("https://jymer1102.com/images/cursor/arrow.cur") 4 4, pointer !important;
}

.cursor {
  display: inline-block;
  width: 0.45em;
  height: 0.9em;
  background-color: var(--accent-bright);
  box-shadow: 0 0 12px var(--accent-glow);
  border-radius: 2px;
  animation: blink 1s step-end infinite;
}


@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
`;

const DEFAULT_JS = `document.getElementById('demo-btn').addEventListener('click', () => {
  alert('Hello from your code!');
});`;

const htmlBox = document.getElementById('html-code');
const cssBox = document.getElementById('css-code');
const jsBox = document.getElementById('js-code');
const frame = document.getElementById('preview-frame');
const runBtn = document.getElementById('run-btn');
const clearBtn = document.getElementById('clear-btn');
const resetBtn = document.getElementById('reset-btn');
const downloadBtn = document.getElementById('download-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const exitFullscreenBtn = document.getElementById('exit-fullscreen-btn');
const previewWrap = document.querySelector('.playground-preview-wrap');

/* Placeholder to preserve DOM location on restoration */
const previewPlaceholder = document.createElement('div');
previewPlaceholder.style.display = 'none';
previewWrap.parentNode.insertBefore(previewPlaceholder, previewWrap);

function loadDefaults() {
htmlBox.value = DEFAULT_HTML;
cssBox.value = DEFAULT_CSS;
jsBox.value = DEFAULT_JS;
}

function clearCode() {
htmlBox.value = '';
cssBox.value = '';
jsBox.value = '';
refreshAllFinds();
runCode();
}

function runCode() {
const siteTheme = document.documentElement.getAttribute('data-theme') || 'dark';
const doc = `<!DOCTYPE html>
<html data-theme="${siteTheme}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.1.0/css/all.min.css">
<script src="https://cdn.jsdelivr.net/npm/reicon@1.2.5/cdn/reicon.js" defer><\/script>
<style>${cssBox.value}</style>
</head>
<body>
${htmlBox.value}
<script>
try {
${jsBox.value}
} catch (err) {
document.body.insertAdjacentHTML('beforeend', '<pre style="color:#c0392b;white-space:pre-wrap;font-family:monospace;margin-top:16px;">' + err + '</pre>');
}

(function() {
  const btn = document.getElementById('demo-btn');
  if (!btn) return;

  const handlePointerMove = (e) => {
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;
    
    target.style.setProperty('--tilt-rx', rotateX);
    target.style.setProperty('--tilt-ry', rotateY);
    target.style.transform = \`perspective(1000px) rotateX(\${rotateX}deg) rotateY(\${rotateY}deg)\`;
  };

  const handlePointerLeave = (e) => {
    const target = e.currentTarget;
    target.style.setProperty('--tilt-rx', '0');
    target.style.setProperty('--tilt-ry', '0');
    target.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
  };

  btn.addEventListener('mousemove', handlePointerMove);
  btn.addEventListener('touchmove', handlePointerMove, { passive: true });
  btn.addEventListener('mouseleave', handlePointerLeave);
  btn.addEventListener('touchend', handlePointerLeave);
})();
<\/script>
</body>
</html>`;
frame.srcdoc = doc;
}

let debounceTimer;
function scheduleRun() {
clearTimeout(debounceTimer);
debounceTimer = setTimeout(runCode, 400);
}

/* Find in editor: Ctrl/Cmd+F searches the code box that is focused instead of the page */
const finds = new Map();
const COPIED_STYLES = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize', 'wordSpacing'];

function escapeHtml(str) {
return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeRegex(str) {
return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function setupFind(box) {
const wrap = document.createElement('div');
wrap.className = 'playground-editor-wrap';
const paneLabel = box.closest('.playground-pane') && box.closest('.playground-pane').querySelector('.playground-pane-label');
box.parentNode.insertBefore(wrap, box);

const backdrop = document.createElement('div');
backdrop.className = 'playground-find-backdrop';
backdrop.setAttribute('aria-hidden', 'true');
const backdropInner = document.createElement('div');
backdrop.appendChild(backdropInner);

const bar = document.createElement('div');
bar.className = 'playground-find';
bar.hidden = true;
bar.setAttribute('role', 'search');
bar.innerHTML =
'<input type="text" class="playground-find-input" placeholder="Find" spellcheck="false" autocomplete="off" aria-label="Find in code">' +
'<span class="playground-find-count" aria-live="polite"></span>' +
'<button type="button" class="playground-find-btn" data-find="prev" aria-label="Previous match" title="Previous match">&uarr;</button>' +
'<button type="button" class="playground-find-btn" data-find="next" aria-label="Next match" title="Next match">&darr;</button>' +
'<button type="button" class="playground-find-btn" data-find="close" aria-label="Close find" title="Close">&times;</button>';

wrap.appendChild(backdrop);
wrap.appendChild(box);
/* The find bar lives in the HTML / CSS / JS title bar, on the right */
(paneLabel || wrap).appendChild(bar);

/* Search button in the title bar: phones and tablets have no Ctrl/Cmd+F, so this opens the same find bar */
const openBtn = document.createElement('button');
openBtn.type = 'button';
openBtn.className = 'playground-find-open';
openBtn.setAttribute('aria-label', 'Search in code');
openBtn.title = 'Search in code';
openBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line></svg>';
(paneLabel || wrap).appendChild(openBtn);
openBtn.addEventListener('click', () => openFind(box));

const state = {
box: box,
bar: bar,
input: bar.querySelector('.playground-find-input'),
count: bar.querySelector('.playground-find-count'),
backdrop: backdrop,
openBtn: openBtn,
inner: backdropInner,
matches: [],
index: -1,
anchor: 0,
open: false
};
finds.set(box, state);

state.input.addEventListener('input', () => {
state.anchor = box.selectionStart || 0;
runFind(state, true);
});

state.input.addEventListener('keydown', (e) => {
if (e.key === 'Enter') {
e.preventDefault();
stepFind(state, e.shiftKey ? -1 : 1);
} else if (e.key === 'Escape') {
e.preventDefault();
e.stopPropagation();
closeFind(state);
}
});

bar.addEventListener('click', (e) => {
const btn = e.target.closest('[data-find]');
if (!btn) return;
const action = btn.getAttribute('data-find');
if (action === 'close') closeFind(state);
else stepFind(state, action === 'prev' ? -1 : 1);
});

box.addEventListener('scroll', () => syncBackdrop(state));
box.addEventListener('input', () => {
if (!state.open) return;
state.anchor = box.selectionStart || 0;
runFind(state, false);
});

if (window.ResizeObserver) {
new ResizeObserver(() => { if (state.open) syncBackdrop(state); }).observe(box);
}
}

function syncBackdrop(state) {
const box = state.box;
const cs = getComputedStyle(box);
const b = state.backdrop;
COPIED_STYLES.forEach((prop) => { b.style[prop] = cs[prop]; });
const scrollbarW = box.offsetWidth - box.clientWidth;
b.style.padding = cs.paddingTop + ' ' + (parseFloat(cs.paddingRight) + scrollbarW) + 'px ' + cs.paddingBottom + ' ' + cs.paddingLeft;
state.inner.style.transform = 'translateY(' + (-box.scrollTop) + 'px)';
}

function renderBackdrop(state) {
const text = state.box.value;
let html = '';
let last = 0;
state.matches.forEach((m, i) => {
html += escapeHtml(text.slice(last, m.start));
html += '<mark' + (i === state.index ? ' class="is-current"' : '') + '>' + escapeHtml(text.slice(m.start, m.end)) + '</mark>';
last = m.end;
});
html += escapeHtml(text.slice(last));
state.inner.innerHTML = html + '\n';
syncBackdrop(state);
}

function updateCount(state) {
const hasQuery = state.input.value.length > 0;
const total = state.matches.length;
state.input.setAttribute('aria-invalid', hasQuery && total === 0 ? 'true' : 'false');
if (!hasQuery) state.count.textContent = '';
else if (!total) state.count.textContent = 'No results';
else state.count.textContent = (state.index + 1) + '/' + total;
}

function revealCurrent(state) {
const mark = state.inner.querySelector('mark.is-current');
if (!mark) return;
const box = state.box;
const top = mark.offsetTop;
const bottom = top + mark.offsetHeight;
if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
box.scrollTop = Math.max(0, top - box.clientHeight / 2);
}
syncBackdrop(state);
}

/* pickFromAnchor: choose the first match at/after the caret; otherwise stay near the previous match */
function runFind(state, pickFromAnchor) {
const query = state.input.value;
const text = state.box.value;
const previous = state.matches[state.index];
state.matches = [];
if (query) {
const re = new RegExp(escapeRegex(query), 'gi');
let m;
while ((m = re.exec(text)) !== null) {
state.matches.push({ start: m.index, end: m.index + m[0].length });
if (m[0].length === 0) re.lastIndex++;
}
}
if (!state.matches.length) {
state.index = -1;
} else {
const target = pickFromAnchor || !previous ? state.anchor : previous.start;
let idx = state.matches.findIndex((mt) => mt.start >= target);
if (idx === -1) idx = 0;
state.index = idx;
}
renderBackdrop(state);
updateCount(state);
revealCurrent(state);
}

function stepFind(state, dir) {
if (!state.matches.length) {
runFind(state, true);
return;
}
const total = state.matches.length;
state.index = (state.index + dir + total) % total;
state.anchor = state.matches[state.index].start;
renderBackdrop(state);
updateCount(state);
revealCurrent(state);
}

function openFind(box) {
const state = finds.get(box);
if (!state) return;
finds.forEach((other) => { if (other !== state && other.open) closeFind(other, true); });

const sel = box.value.slice(box.selectionStart, box.selectionEnd);
if (sel && sel.indexOf('\n') === -1 && sel.length <= 200) {
state.input.value = sel;
}
state.anchor = box.selectionStart || 0;
state.open = true;
state.bar.hidden = false;
state.openBtn.hidden = true;
state.input.focus();
state.input.select();
runFind(state, true);
}

function closeFind(state, skipFocus) {
const current = state.matches[state.index];
state.open = false;
state.bar.hidden = true;
state.openBtn.hidden = false;
state.inner.innerHTML = '';
state.matches = [];
state.index = -1;
if (!skipFocus) {
state.box.focus({ preventScroll: true });
if (current) state.box.setSelectionRange(current.start, current.end);
}
}

function refreshAllFinds() {
finds.forEach((state) => {
if (state.open) {
state.anchor = 0;
runFind(state, true);
}
});
}

[htmlBox, cssBox, jsBox].forEach(setupFind);

document.addEventListener('keydown', (e) => {
const active = document.activeElement;
let state = finds.get(active);
if (!state && active && active.classList && active.classList.contains('playground-find-input')) {
finds.forEach((s) => { if (s.input === active) state = s; });
}
if (!state) return;

const mod = e.ctrlKey || e.metaKey;
if (mod && !e.altKey && !e.shiftKey && e.key && e.key.toLowerCase() === 'f') {
e.preventDefault();
if (state.open) {
state.input.focus();
state.input.select();
} else {
openFind(state.box);
}
return;
}

/* Cmd/Ctrl+G and F3 jump between matches while the find bar is open */
const isNext = (mod && !e.altKey && e.key && e.key.toLowerCase() === 'g') || e.key === 'F3';
if (isNext && state.open) {
e.preventDefault();
stepFind(state, e.shiftKey ? -1 : 1);
}
}, true);

loadDefaults();
runCode();

[htmlBox, cssBox, jsBox].forEach((box) => {
box.addEventListener('input', scheduleRun);
box.addEventListener('keydown', (e) => {
if (e.key === 'Tab') {
e.preventDefault();
const start = box.selectionStart;
const end = box.selectionEnd;
box.value = box.value.substring(0, start) + '  ' + box.value.substring(end);
box.selectionStart = box.selectionEnd = start + 2;
scheduleRun();
}
});
});

runBtn.addEventListener('click', runCode);
clearBtn.addEventListener('click', clearCode);
resetBtn.addEventListener('click', () => {
loadDefaults();
refreshAllFinds();
runCode();
});

/* Fullscreen Handler */
function enterFullscreen() {
  document.documentElement.classList.add('preview-fullscreen-active');
  document.body.classList.add('preview-fullscreen-active');
  
  // Move preview element directly under <body> so all other <body> children can be hidden cleanly
  document.body.appendChild(previewWrap);
  previewWrap.classList.add('is-fullscreen');
  fullscreenBtn.querySelector('re-icon').setAttribute('icon', 'minimize');

  // Request native browser fullscreen if supported
  if (previewWrap.requestFullscreen) {
    previewWrap.requestFullscreen().catch(() => {});
  } else if (previewWrap.webkitRequestFullscreen) {
    previewWrap.webkitRequestFullscreen();
  }
}

function exitFullscreen() {
  document.documentElement.classList.remove('preview-fullscreen-active');
  document.body.classList.remove('preview-fullscreen-active');
  
  // Restore preview back to its original slot in the layout
  if (previewPlaceholder.parentNode) {
    previewPlaceholder.parentNode.insertBefore(previewWrap, previewPlaceholder);
  }
  previewWrap.classList.remove('is-fullscreen');
  fullscreenBtn.querySelector('re-icon').setAttribute('icon', 'maximize');

  if (document.fullscreenElement || document.webkitFullscreenElement) {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }
}

function toggleFullscreen() {
  const isFS = previewWrap.classList.contains('is-fullscreen') || !!document.fullscreenElement || !!document.webkitFullscreenElement;
  if (isFS) {
    exitFullscreen();
  } else {
    enterFullscreen();
  }
}

function handleFullscreenChange() {
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    exitFullscreen();
  }
}

fullscreenBtn.addEventListener('click', toggleFullscreen);
exitFullscreenBtn.addEventListener('click', exitFullscreen);

document.addEventListener('fullscreenchange', handleFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    exitFullscreen();
  }
});

new MutationObserver(runCode).observe(document.documentElement, {
attributes: true,
attributeFilter: ['data-theme']
});

async function downloadZip() {
const originalLabel = downloadBtn.innerHTML;
try {
downloadBtn.disabled = true;
downloadBtn.textContent = 'Zipping…';
const zip = new JSZip();
const fullHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>My Code</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.1.0/css/all.min.css">
<script src="https://cdn.jsdelivr.net/npm/reicon@1.2.5/cdn/reicon.js" defer><\/script>
<link rel="stylesheet" href="style.css">
</head>
<body>
${htmlBox.value}
<script src="script.js"><\/script>
</body>
</html>`;

zip.file('index.html', fullHtml);
zip.file('style.css', cssBox.value);
zip.file('script.js', jsBox.value);

const blob = await zip.generateAsync({ type: 'blob' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'my-jymer1102-code.zip';
document.body.appendChild(a);
a.click();
a.remove();
URL.revokeObjectURL(url);
} catch (err) {
console.error('Download failed:', err);
alert('Something went wrong creating your zip. Please try again.');
} finally {
downloadBtn.disabled = false;
downloadBtn.innerHTML = originalLabel;
}
}

downloadBtn.addEventListener('click', downloadZip);
})();

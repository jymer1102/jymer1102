/* main.js : behaviour shared by every page (loaded from _includes/scripts.html) */

// Scroll animations (AOS is only loaded on pages that use it)
if (window.AOS) {
  AOS.init({
    once: false,
    mirror: true,
    duration: 800,
    easing: 'ease-out-cubic'
  });
}

// Cursor-following glow on every .js-interactive-container
(function () {
  function attachGlow(container) {
    if (container.__glowAttached) return;
    container.__glowAttached = true;

    const updateGlowPosition = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      container.style.setProperty('--mx', `${x}px`);
      container.style.setProperty('--my', `${y}px`);
    };

    container.addEventListener('mousemove', (e) => updateGlowPosition(e.clientX, e.clientY));
    container.addEventListener('pointerdown', (e) => updateGlowPosition(e.clientX, e.clientY));
    container.addEventListener('touchmove', (e) => {
      const touch = e.touches[0];
      if (touch) updateGlowPosition(touch.clientX, touch.clientY);
    });
  }

  document.querySelectorAll('.js-interactive-container').forEach(attachGlow);

  // Lets scripts that build cards later (like the cookie banner) opt in to the glow
  window.jymerAttachGlow = attachGlow;
})();

// Footer year
(function () {
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

// Link cards (.project-card is an <a>): let people drag to highlight the text
// inside them. Anchors are draggable by default, which starts a link drag
// instead of a selection, and releasing a drag-selection would also follow the
// link, so the drag is turned off and that click is swallowed. A plain click
// (no drag) still opens the link as normal.
(function () {
  document.querySelectorAll('a.project-card').forEach(function (card) {
    card.setAttribute('draggable', 'false');
  });

  var downAt = null;
  document.addEventListener('mousedown', function (e) {
    downAt = { x: e.clientX, y: e.clientY };
  }, true);

  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('a.project-card');
    if (!card || !downAt) return;
    var dragged = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4;
    if (!dragged) return;
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
    if (card.contains(sel.anchorNode) || card.contains(sel.focusNode)) e.preventDefault();
  }, true);
})();

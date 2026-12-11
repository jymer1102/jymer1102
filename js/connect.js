/* connect.js : Connect page only (phone/email pop-ups, glowing inputs, contact form) */

// --- Phone and email pop-ups ---
(function () {
  const phoneLink = document.getElementById('phone-link');
  if (phoneLink && !phoneLink.dataset.modalTarget) {
    phoneLink.dataset.modalTarget = 'phone-modal';
  }

  // The card makes room for the modal. The row that was clicked gets extra
  // space underneath it (animated in CSS), so its divider opens up, the rows
  // below slide down and the card grows to match. That expansion uncovers the
  // modal's contents, then the modal's own card grows out from around them
  // while the page behind it blurs and dims.
  // Closing runs all of it backwards: the modal card shrinks back around the
  // contents, then the gap closes and covers them again.
  //
  // The modal itself is a fixed overlay, so this file only (1) tells CSS how
  // tall the gap has to be and (2) keeps the modal lined up with the gap, every
  // frame while it is open, which also keeps it attached to the card if the
  // page scrolls. The animation itself is plain CSS transitions (see "Phone &
  // Email Action Modals" in style.css).
  const GAP = 16;          // space above and below the modal inside the card
  const MAX_W = 400;       // widest the modal gets (it never gets wider than the card)
  const EDGE = 16;         // keep the finished modal this far from the bottom of the screen
  const CLOSE_MS = 1900;   // a little longer than the whole closing animation in CSS
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Size the modal to fit inside the card and open a gap of the same height
  const measure = (modal) => {
    const row = modal._row;
    const content = modal.querySelector('.phone-modal-content');
    if (!row || !content) return 0;
    content.style.width = `${Math.min(row.getBoundingClientRect().width, MAX_W)}px`;
    const h = content.offsetHeight;
    row.style.setProperty('--modal-h', `${h}px`);
    return h;
  };

  // Line the modal up with the gap under its row
  const follow = (modal) => {
    const row = modal._row;
    const content = modal.querySelector('.phone-modal-content');
    if (!row || !content) return;
    const r = row.getBoundingClientRect();
    content.style.setProperty('--x', `${r.left + (r.width - content.offsetWidth) / 2}px`);
    content.style.setProperty('--y', `${r.bottom + GAP}px`);
  };

  const startFollowing = (modal) => {
    cancelAnimationFrame(modal._raf);
    const tick = () => {
      follow(modal);
      modal._raf = requestAnimationFrame(tick);
    };
    tick();
  };

  const openModal = (modal, trigger) => {
    const row = trigger.closest('li');
    if (!row) return;
    clearTimeout(modal._stopTimer);
    modal._row = row;

    const h = measure(modal);
    startFollowing(modal);

    // If the finished modal would hang off the bottom of the screen, scroll it into view
    const overflow = row.getBoundingClientRect().bottom + GAP + h + EDGE - window.innerHeight;
    if (overflow > 0) {
      window.scrollBy({ top: overflow, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }

    row.classList.add('has-modal');
    modal.classList.add('is-visible');
  };

  const closeModal = (modal) => {
    if (modal._row) modal._row.classList.remove('has-modal');
    modal.classList.remove('is-visible');

    // Keep the modal lined up until its closing animation has finished
    clearTimeout(modal._stopTimer);
    modal._stopTimer = setTimeout(() => cancelAnimationFrame(modal._raf), CLOSE_MS);
  };

  // Re-fit an open modal if the window is resized
  window.addEventListener('resize', () => {
    document.querySelectorAll('.phone-modal.is-visible').forEach((modal) => measure(modal));
  });

  // Open target modal from phone or any email link
  document.querySelectorAll('[data-modal-target]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      const modal = document.getElementById(trigger.dataset.modalTarget);
      if (!modal) return;
      e.preventDefault();
      openModal(modal, trigger);
    });
  });

  // Close via Cancel button or backdrop click
  const modals = document.querySelectorAll('.phone-modal');
  modals.forEach((modal) => {
    modal.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(modal));
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(modal);
      }
    });
  });

  // Close active modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      modals.forEach((modal) => {
        if (modal.classList.contains('is-visible')) {
          closeModal(modal);
        }
      });
    }
  });

  // Copy buttons: email modals use data-copy-email, the phone modal uses data-copy-phone
  document.querySelectorAll('[data-copy-email], [data-copy-phone]').forEach((copyBtn) => {
    const defaultHTML = copyBtn.innerHTML;
    let resetTimer;

    copyBtn.addEventListener('click', async () => {
      clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyEmail || copyBtn.dataset.copyPhone);
        copyBtn.innerHTML = '<re-icon icon="check-circle" weight="outline" decorative></re-icon> Copied!';
      } catch (err) {
        console.error('Copy failed:', err);
        copyBtn.innerHTML = '<re-icon icon="x-circle" weight="outline" decorative></re-icon> Copy failed';
      }
      resetTimer = setTimeout(() => {
        copyBtn.innerHTML = defaultHTML;
      }, 1600);
    });
  });
})();

// --- Glowing form fields ---
(function () {
  document.querySelectorAll('.glow-input-wrapper').forEach(wrapper => {
    const hiddenInput = wrapper.querySelector('.glow-input-hidden');
    const displayText = wrapper.querySelector('.display-text');
    const displayBox = wrapper.querySelector('.glow-input-display');
    const caret = wrapper.querySelector('.custom-caret');

    hiddenInput.addEventListener('input', () => {
      displayText.textContent = hiddenInput.value;
      displayBox.scrollTop = hiddenInput.scrollTop;
    });

    hiddenInput.addEventListener('scroll', () => {
      displayBox.scrollTop = hiddenInput.scrollTop;
    });

    hiddenInput.addEventListener('focus', () => {
      caret.style.display = 'inline-block';
    });

    hiddenInput.addEventListener('blur', () => {
      caret.style.display = 'none';
    });
  });
})();

// --- Contact form submit ---
(function () {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');
  const statusBox = document.getElementById('form-status');
  const submitBtnDefaultHTML = submitBtn.innerHTML;

  const showStatus = (type, message) => {
    statusBox.classList.remove('status-success', 'status-error');
    statusBox.classList.add(type === 'success' ? 'status-success' : 'status-error');
    const icon = type === 'success' ? 'check-circle' : 'alert-circle';
    statusBox.innerHTML = `<re-icon icon="${icon}" weight="outline" decorative></re-icon><span>${message}</span>`;
    statusBox.classList.add('is-visible');
  };

  const hideStatus = () => {
    statusBox.classList.remove('is-visible');
  };

  // --- Spam protection (no third-party service) ---
  // 1) Honeypot field (_gotcha) that only bots fill in.
  // 2) The browser must have seen real typing/autofill (scripts that set field
  //    values directly don't fire trusted input events).
  // 3) Messages sent within a few seconds of page load are refused.
  const MIN_SECONDS_ON_PAGE = 4;
  const loadedAt = Date.now();
  let sawHumanInput = false;

  const markHuman = (e) => { if (e.isTrusted) sawHumanInput = true; };
  form.addEventListener('input', markHuman);
  form.addEventListener('change', markHuman);

  // Bots get the normal-looking success screen so they don't learn what tripped them.
  const fakeSuccess = () => {
    form.reset();
    form.querySelectorAll('.display-text').forEach(span => span.textContent = '');
    showStatus('success', "Thanks — your message is on its way. I'll get back to you soon.");
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();

    const honeypot = form.querySelector('[name="_gotcha"]');
    if ((honeypot && honeypot.value) || !sawHumanInput) {
      fakeSuccess();
      return;
    }
    if (Date.now() - loadedAt < MIN_SECONDS_ON_PAGE * 1000) {
      showStatus('error', 'That was quick! Give it a second and try sending again.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<re-icon icon="loader" weight="outline" decorative></re-icon> Sending…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form)
      });

      if (response.ok) {
        form.reset();
        // The custom glow-input fields mirror their hidden inputs in a
        // separate display span — clear those out too since form.reset()
        // only clears the real <input>/<textarea> elements.
        form.querySelectorAll('.display-text').forEach(span => span.textContent = '');
        showStatus('success', "Thanks — your message is on its way. I'll get back to you soon.");
      } else {
        const errorText = await response.text().catch(() => '');
        console.error('Worker rejected the submission:', response.status, errorText);
        showStatus('error', `Error ${response.status}: ${errorText}`);
      }
    } catch (err) {
      console.error('Form submission failed:', err);
      showStatus('error', "Couldn't reach the server. Try again, or email me directly at j@jymer1102.com.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitBtnDefaultHTML;
    }
  });
})();

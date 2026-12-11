/* connect.js : Connect page only (phone/email pop-ups, glowing inputs, contact form) */

// --- Phone and email pop-ups ---
(function () {
  const phoneLink = document.getElementById('phone-link');
  if (phoneLink && !phoneLink.dataset.modalTarget) {
    phoneLink.dataset.modalTarget = 'phone-modal';
  }

  // The modal drops down out of the divider line under the row that was
  // clicked: it starts as a 1px line sitting exactly on that divider, then its
  // bottom edge falls away until it is the full box. Closing runs it backwards,
  // pulling the box back up into the line. This file only measures positions
  // and hands them to CSS as variables; the animation itself is plain CSS
  // transitions (see "Phone & Email Action Modals" in style.css).
  const EDGE = 16;   // keep the modal this far from the screen edge

  const fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // The divider is the bottom border of the row (<li>) that holds the link
  const dividerOf = (trigger) => {
    const row = trigger.closest('li') || trigger;
    const r = row.getBoundingClientRect();
    return { left: r.left, right: r.right, y: r.bottom - 1 };
  };

  const place = (modal, trigger, anchor) => {
    const content = modal.querySelector('.phone-modal-content');
    if (!content) return;
    const line = dividerOf(trigger);

    if (anchor) {
      // Put the modal's top edge on the divider, as far as the screen allows
      content.style.setProperty('--ax', '0px');
      content.style.setProperty('--ay', '0px');
      const base = content.getBoundingClientRect();
      const view = modal.getBoundingClientRect();
      const lineCx = (line.left + line.right) / 2;
      const left = fit(lineCx - base.width / 2, EDGE, view.width - base.width - EDGE);
      const top  = fit(line.y,                  EDGE, view.height - base.height - EDGE);
      content.style.setProperty('--ax', `${left - base.left}px`);
      content.style.setProperty('--ay', `${top - base.top}px`);
    }

    const cr = content.getBoundingClientRect();

    // The 1px line the box grows from / collapses back to, measured inside the box
    const y = fit(line.y, cr.top, cr.bottom - 1);
    content.style.setProperty('--from-top',    `${y - cr.top}px`);
    content.style.setProperty('--from-bottom', `${cr.bottom - (y + 1)}px`);
    content.style.setProperty('--from-left',   `${line.left - cr.left}px`);
    content.style.setProperty('--from-right',  `${cr.right - line.right}px`);
  };

  const openModal = (modal, trigger) => {
    const content = modal.querySelector('.phone-modal-content');
    modal._activeTrigger = trigger;

    if (content) {
      // Measure and position with transitions off, commit it, then let it animate
      modal.classList.add('is-positioning');
      place(modal, trigger, true);
      void content.offsetWidth;
      modal.classList.remove('is-positioning');
      void content.offsetWidth;
    }

    modal.classList.add('is-visible');
  };

  const closeModal = (modal) => {
    const trigger = modal._activeTrigger;
    // The page may have moved since opening, so re-aim at the divider's current spot
    if (trigger) place(modal, trigger, false);
    modal.classList.remove('is-visible');
  };

  // Keep an open modal anchored correctly if the window is resized
  window.addEventListener('resize', () => {
    document.querySelectorAll('.phone-modal.is-visible').forEach((modal) => {
      if (!modal._activeTrigger) return;
      modal.classList.add('is-positioning');
      place(modal, modal._activeTrigger, true);
      void modal.offsetWidth;
      modal.classList.remove('is-positioning');
    });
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

  // Copy email buttons (reads data-copy-email on each modal button)
  document.querySelectorAll('[data-copy-email]').forEach((copyBtn) => {
    const defaultHTML = copyBtn.innerHTML;
    let resetTimer;

    copyBtn.addEventListener('click', async () => {
      clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.copyEmail);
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

/* connect.js : Connect page only (phone/email pop-ups, glowing inputs, contact form) */

// --- Phone and email pop-ups ---
(function () {
  const phoneLink = document.getElementById('phone-link');
  if (phoneLink && !phoneLink.dataset.modalTarget) {
    phoneLink.dataset.modalTarget = 'phone-modal';
  }

  const openModal = (modal, trigger) => {
    const content = modal.querySelector('.phone-modal-content');
    modal._activeTrigger = trigger;

    if (content && trigger) {
      const triggerRect = trigger.getBoundingClientRect();
      const triggerCenterX = triggerRect.left + triggerRect.width / 2;
      const triggerCenterY = triggerRect.top + triggerRect.height / 2;

      // Measure the modal card's true resting center without transforms
      content.style.transition = 'none';
      content.style.transform = 'none';

      const overlayRect = modal.getBoundingClientRect();
      const overlayCenterX = overlayRect.width
        ? overlayRect.left + overlayRect.width / 2
        : window.innerWidth / 2;
      const overlayCenterY = overlayRect.height
        ? overlayRect.top + overlayRect.height / 2
        : window.innerHeight / 2;

      const modalRect = content.getBoundingClientRect();
      const modalCenterX = modalRect.width
        ? modalRect.left + modalRect.width / 2
        : overlayCenterX;
      const modalCenterY = modalRect.height
        ? modalRect.top + modalRect.height / 2
        : overlayCenterY;

      modal._centerOffset = {
        x: modalCenterX - overlayCenterX,
        y: modalCenterY - overlayCenterY
      };

      content.style.setProperty('--origin-x', `${triggerCenterX - modalCenterX}px`);
      content.style.setProperty('--origin-y', `${triggerCenterY - modalCenterY}px`);
      content.style.transform = '';

      // Commit starting position at the clicked link before animating open
      void content.offsetWidth;
      content.style.transition = '';
    }

    modal.classList.add('is-visible');
  };

  const closeModal = (modal) => {
    const content = modal.querySelector('.phone-modal-content');
    const trigger = modal._activeTrigger;

    if (content && trigger) {
      const triggerRect = trigger.getBoundingClientRect();
      const triggerCenterX = triggerRect.left + triggerRect.width / 2;
      const triggerCenterY = triggerRect.top + triggerRect.height / 2;

      const overlayRect = modal.getBoundingClientRect();
      const restingX =
        (overlayRect.width ? overlayRect.left + overlayRect.width / 2 : window.innerWidth / 2) +
        (modal._centerOffset ? modal._centerOffset.x : 0);
      const restingY =
        (overlayRect.height ? overlayRect.top + overlayRect.height / 2 : window.innerHeight / 2) +
        (modal._centerOffset ? modal._centerOffset.y : 0);

      content.style.setProperty('--origin-x', `${triggerCenterX - restingX}px`);
      content.style.setProperty('--origin-y', `${triggerCenterY - restingY}px`);
    }

    modal.classList.remove('is-visible');
  };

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

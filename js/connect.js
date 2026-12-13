/* connect.js : Connect page only (human-check unlock, phone/email reveals, glowing inputs, contact form) */

// --- Phone and email reveals ---
// Clicking the email / phone value drops that row open inside the Contact card
// (the card grows and the options are revealed as it does). Only one row is
// open at a time. The animation itself is plain CSS (see "Phone & Email Reveal"
// in style.css); this only flips .is-open and keeps aria/inert in sync.
(function () {
  const items = Array.from(document.querySelectorAll('.connect-item'));

  const parts = (item) => ({
    trigger: item.querySelector('[data-reveal]'),
    reveal: item.querySelector('.connect-reveal')
  });

  const setOpen = (item, open) => {
    const { trigger, reveal } = parts(item);
    if (!trigger || !reveal) return;
    item.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    reveal.inert = !open;
  };

  const closeAll = (except) => {
    items.forEach((item) => {
      if (item !== except && item.classList.contains('is-open')) setOpen(item, false);
    });
  };

  const open = (item) => {
    closeAll(item);
    setOpen(item, true);
    // If the opened options run off the bottom of the screen, bring them into view
    setTimeout(() => {
      const { reveal } = parts(item);
      if (!item.classList.contains('is-open') || !reveal) return;
      const r = reveal.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 16) {
        window.scrollBy({ top: r.bottom - window.innerHeight + 32, behavior: 'smooth' });
      }
    }, 380);
  };

  // --- Human check (see shield.js) ---
  // The page ships with no email addresses or phone number in it. They stay masked
  // until the visitor passes the check, then the Worker hands them over.
  const fmtPhone = (p) => {
    const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(p);
    return m ? `+1 (${m[1]}) ${m[2]}-${m[3]}` : p;
  };

  const fill = (contacts) => {
    items.forEach((item) => {
      const key = item.dataset.contact;
      const value = contacts && contacts[key];
      if (!value) return;
      const isPhone = key === 'phone';
      const shown = isPhone ? fmtPhone(value) : value;
      const { trigger, reveal } = parts(item);
      item.dataset.value = value;
      trigger.textContent = shown;
      trigger.href = (isPhone ? 'tel:' : 'mailto:') + value;
      trigger.removeAttribute('aria-disabled');
      reveal.setAttribute('aria-label', 'Contact options for ' + shown);
      const hrefs = {
        gmail: 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(value),
        mailto: 'mailto:' + value,
        tel: 'tel:' + value,
        sms: 'sms:' + value
      };
      item.querySelectorAll('[data-contact-link]').forEach((a) => {
        a.href = hrefs[a.dataset.contactLink];
      });
      item.classList.remove('is-locked');
      item.classList.add('is-unmasked');
    });
  };

  let revealing = false;
  const unlock = async () => {
    if (revealing || !window.Shield || !Shield.token) return;
    revealing = true;
    try {
      const res = await fetch(Shield.api + '/reveal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: Shield.token }),
        cache: 'no-store',
        credentials: 'omit'
      });
      if (res.status === 401) { Shield.lock('expired'); return; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      fill((await res.json()).contacts);
    } catch (err) {
      console.error('Could not unlock the contact details:', err);
    } finally {
      revealing = false;
    }
  };

  const formBox = document.getElementById('form-container');
  const formEl = document.getElementById('contact-form');
  const tokenField = document.getElementById('shield-token');

  const setFormLocked = (locked) => {
    if (!formBox || !formEl) return;
    formBox.classList.toggle('is-locked', locked);
    formEl.inert = locked;
    if (tokenField) tokenField.value = locked ? '' : Shield.token || '';
  };

  if (window.Shield) {
    Shield.on((ok) => {
      setFormLocked(!ok);
      if (ok) unlock();
    });
  }

  const lockBtn = document.getElementById('form-lock-btn');
  if (lockBtn) lockBtn.addEventListener('click', () => window.Shield && Shield.focus());

  // The values are links, so by default a drag on them drags the link instead of
  // highlighting its text, and letting go after a drag-highlight would also
  // "click" the link (opening the row or leaving the page). Turn the link drag
  // off and swallow that click; a plain click (no drag) still opens as normal.
  const valueLinks = document.querySelectorAll('.connect-value');
  valueLinks.forEach((link) => link.setAttribute('draggable', 'false'));

  let downAt = null;
  document.addEventListener('mousedown', (e) => {
    downAt = { x: e.clientX, y: e.clientY };
  }, true);

  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('.connect-value');
    if (!link || !downAt) return;
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) <= 4) return;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
    if (link.contains(sel.anchorNode) || link.contains(sel.focusNode)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  items.forEach((item) => {
    const { trigger } = parts(item);
    if (!trigger) return;

    // Click the value to open the row, click it again to close it
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      if (item.classList.contains('is-locked')) {
        if (window.Shield) Shield.focus();
        return;
      }
      if (item.classList.contains('is-open')) setOpen(item, false);
      else open(item);
    });

    // Cancel closes the row and hands focus back to the value
    item.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setOpen(item, false);
        trigger.focus({ preventScroll: true });
      });
    });
  });

  // Clicking anywhere outside the open row closes it
  document.addEventListener('click', (e) => {
    items.forEach((item) => {
      if (item.classList.contains('is-open') && !item.contains(e.target)) setOpen(item, false);
    });
  });

  // Escape closes the open row
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    items.forEach((item) => {
      if (!item.classList.contains('is-open')) return;
      setOpen(item, false);
      const { trigger } = parts(item);
      if (trigger) trigger.focus({ preventScroll: true });
    });
  });

  // Copy email buttons (copy the address that was revealed for their row)
  document.querySelectorAll('[data-copy-email]').forEach((copyBtn) => {
    const defaultHTML = copyBtn.innerHTML;
    let resetTimer;

    copyBtn.addEventListener('click', async () => {
      clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(copyBtn.closest('.connect-item').dataset.value || '');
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
// The real <input>/<textarea> is invisible and sits on top; what you see is a
// mirror of its text. The mirror also draws the caret where the real caret is
// and the highlight over whatever is selected, using the same colors as the
// site-wide ::selection (and so the same look as the Playground).
(function () {
  document.querySelectorAll('.glow-input-wrapper').forEach(wrapper => {
    const hiddenInput = wrapper.querySelector('.glow-input-hidden');
    const displayText = wrapper.querySelector('.display-text');
    const displayBox = wrapper.querySelector('.glow-input-display');
    const caret = wrapper.querySelector('.custom-caret');
    caret.remove();
    caret.style.display = 'inline-block';
    // Stray whitespace from the HTML would show up as a blank line in the mirror
    Array.from(displayBox.childNodes).forEach(n => {
      if (n.nodeType === 3 && !n.textContent.trim()) n.remove();
    });

    let lastKey = '';
    let queued = false;

    const render = (force) => {
      queued = false;
      const value = hiddenInput.value;
      const focused = document.activeElement === hiddenInput;
      const start = focused ? (hiddenInput.selectionStart ?? value.length) : -1;
      const end = focused ? (hiddenInput.selectionEnd ?? start) : -1;
      const key = `${focused}|${start}|${end}|${value}`;
      if (!force && key === lastKey) return;
      lastKey = key;

      displayText.textContent = '';
      if (!focused) {
        displayText.textContent = value;
      } else if (start === end) {
        displayText.append(value.slice(0, start), caret, value.slice(start));
      } else {
        const mark = document.createElement('mark');
        mark.className = 'glow-selection';
        mark.textContent = value.slice(start, end);
        displayText.append(value.slice(0, start), mark, value.slice(end));
      }
      displayBox.scrollTop = hiddenInput.scrollTop;
    };

    // Selection changes arrive from many places (keys, mouse drags, select-all,
    // touch handles), so just re-check on a frame after any of them.
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => render(false));
    };

    // Dragging the iPhone selection handles (and some desktop selection gestures)
    // changes the selection without firing any event on the field, and Safari
    // doesn't send document-level selectionchange for form fields either. So while
    // the field is focused, check the selection once per frame; render() does
    // nothing unless the selection or text actually changed.
    let watching = false;
    const watch = () => {
      if (document.activeElement !== hiddenInput) { watching = false; return; }
      render(false);
      requestAnimationFrame(watch);
    };
    const startWatching = () => {
      if (watching) return;
      watching = true;
      requestAnimationFrame(watch);
    };

    ['input', 'keydown', 'keyup', 'select', 'pointerdown', 'pointermove', 'pointerup', 'click', 'dblclick', 'touchend']
      .forEach(type => hiddenInput.addEventListener(type, queue));
    document.addEventListener('selectionchange', () => {
      if (document.activeElement === hiddenInput) queue();
    });

    hiddenInput.addEventListener('scroll', () => {
      displayBox.scrollTop = hiddenInput.scrollTop;
    });
    hiddenInput.addEventListener('focus', () => { render(true); startWatching(); });
    hiddenInput.addEventListener('blur', () => render(true));
    if (document.activeElement === hiddenInput) startWatching();

    // form.reset() and the script clearing the field both go through here
    wrapper.closest('form')?.addEventListener('reset', () => setTimeout(() => render(true), 0));
    render(true);
  });

  // The email box is a text box (browsers hide the caret/selection position of
  // type="email" boxes, which the highlight needs), so check the address here.
  const email = document.getElementById('email');
  if (email) {
    const check = () => {
      const v = email.value.trim();
      const ok = !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      email.setCustomValidity(ok ? '' : 'Please enter a valid email address.');
    };
    email.addEventListener('input', check);
    check();
  }
})();

// --- Subject dropdown (replaces the browser's own select menu) ---
// The real <select> stays in the form (hidden) so the submitted value and
// form.reset() keep working; this just draws and drives a custom one.
(function () {
  const select = document.getElementById('subject');
  if (!select) return;

  const group = select.closest('.form-group');
  const label = group.querySelector('label');
  const form = select.form;

  const wrap = document.createElement('div');
  wrap.className = 'fancy-select';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'subject-trigger';
  trigger.className = 'form-control fancy-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'subject-listbox');
  trigger.innerHTML =
    '<span class="fancy-select-value"></span>' +
    '<span class="fancy-select-arrow" aria-hidden="true"><i></i><i></i></span>';
  const valueEl = trigger.querySelector('.fancy-select-value');

  label.id = label.id || 'subject-label';
  label.setAttribute('for', trigger.id);

  const list = document.createElement('ul');
  list.id = 'subject-listbox';
  list.className = 'fancy-select-menu';
  list.setAttribute('role', 'listbox');
  list.setAttribute('tabindex', '-1');
  list.setAttribute('aria-labelledby', label.id);

  const items = Array.from(select.options).map((opt, i) => {
    const li = document.createElement('li');
    li.className = 'fancy-select-option';
    li.id = `subject-option-${i}`;
    li.setAttribute('role', 'option');
    li.dataset.value = opt.value;
    li.textContent = opt.textContent;
    list.appendChild(li);
    return li;
  });

  select.classList.add('select-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  select.insertAdjacentElement('afterend', wrap);
  wrap.append(trigger, list, select);

  let active = 0;

  const setActive = (i, scroll = true) => {
    active = (i + items.length) % items.length;
    items.forEach((li, n) => li.classList.toggle('is-active', n === active));
    list.setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
  };

  const syncFromSelect = () => {
    const idx = Math.max(0, select.selectedIndex);
    valueEl.textContent = select.options[idx].textContent;
    items.forEach((li, n) => li.setAttribute('aria-selected', String(n === idx)));
    active = idx;
  };

  const isOpen = () => wrap.classList.contains('is-open');

  const open = () => {
    if (isOpen()) return;
    wrap.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    setActive(select.selectedIndex < 0 ? 0 : select.selectedIndex);
    list.focus({ preventScroll: true });
  };

  const close = (refocus = true) => {
    if (!isOpen()) return;
    wrap.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    if (refocus) trigger.focus({ preventScroll: true });
  };

  const choose = (i) => {
    if (select.selectedIndex !== i) {
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    syncFromSelect();
    close();
  };

  trigger.addEventListener('click', () => (isOpen() ? close(false) : open()));
  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      open();
    }
  });

  items.forEach((li, i) => {
    li.addEventListener('mousemove', () => { if (active !== i) setActive(i, false); });
    li.addEventListener('click', () => choose(i));
  });

  let typed = '';
  let typedTimer;
  list.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive(active + 1); break;
      case 'ArrowUp':   e.preventDefault(); setActive(active - 1); break;
      case 'Home':      e.preventDefault(); setActive(0); break;
      case 'End':       e.preventDefault(); setActive(items.length - 1); break;
      case 'Enter':
      case ' ':         e.preventDefault(); choose(active); break;
      case 'Escape':    e.preventDefault(); e.stopPropagation(); close(); break;
      case 'Tab':       close(false); break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          clearTimeout(typedTimer);
          typed += e.key.toLowerCase();
          typedTimer = setTimeout(() => { typed = ''; }, 600);
          const from = typed.length === 1 ? active + 1 : active;
          for (let n = 0; n < items.length; n++) {
            const idx = (from + n) % items.length;
            if (items[idx].textContent.toLowerCase().startsWith(typed)) { setActive(idx); break; }
          }
        }
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && !wrap.contains(e.target)) close(false);
  });
  wrap.addEventListener('focusout', (e) => {
    if (isOpen() && !wrap.contains(e.relatedTarget) && e.relatedTarget) close(false);
  });

  if (form) form.addEventListener('reset', () => setTimeout(syncFromSelect, 0));
  syncFromSelect();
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
  // 0) The human check (shield.js): the Worker refuses any message that doesn't carry
  //    a valid shield_token, so bots can't skip this page and POST straight to it.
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
    if (!window.Shield || !Shield.token) {
      showStatus('error', 'Please finish the human check above first.');
      if (window.Shield) Shield.focus();
      return;
    }
    const tokenField = document.getElementById('shield-token');
    if (tokenField) tokenField.value = Shield.token;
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
      } else if (response.status === 401) {
        // The human check ran out (or was already used for a message): ask for it again
        Shield.lock('expired');
        showStatus('error', 'Your human check ran out. Hold the button above to verify again, then press Send.');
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

// ─────────────────────────────────────────────────────────
//  Finance Pulse – custom dropdowns and date pickers
//  The real <select> and <input type="date"> stay in the page and keep
//  their values, so the app code works with them exactly as before.
// ─────────────────────────────────────────────────────────
(() => {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const calendar = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  let open = null;

  function close() {
    if (!open) return;
    open.wrap.classList.remove('is-open');
    open.button.setAttribute('aria-expanded', 'false');
    open = null;
  }
  function show(entry) {
    if (open && open !== entry) close();
    entry.wrap.classList.add('is-open');
    entry.button.setAttribute('aria-expanded', 'true');
    open = entry;
    // Opens upwards when there is no room below
    const r = entry.button.getBoundingClientRect();
    entry.wrap.classList.toggle('drop-up', window.innerHeight - r.bottom < 300 && r.top > 300);
  }
  document.addEventListener('pointerdown', e => {
    if (open && !open.wrap.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) {
      const b = open.button;
      close();
      b.focus();
    }
  });

  // Calls back whenever the app sets .value from code
  function watchValue(el, onSet) {
    const proto = Object.getPrototypeOf(el);
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    Object.defineProperty(el, 'value', {
      get() { return desc.get.call(this); },
      set(v) { desc.set.call(this, v); onSet(); },
      configurable: true
    });
    el.form?.addEventListener('reset', () => setTimeout(onSet));
  }

  // ─── Dropdown ───────────────────────────────────────────
  function enhanceSelect(select) {
    const wrap = document.createElement('div');
    wrap.className = 'dd';
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.classList.add('dd-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dd-button';
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');
    const label = select.closest('label')?.querySelector('span')?.textContent;
    if (label) button.setAttribute('aria-label', label);
    button.innerHTML = `<span class="dd-value"></span>${chevron}`;

    const list = document.createElement('div');
    list.className = 'dd-menu';
    list.setAttribute('role', 'listbox');
    wrap.append(button, list);

    const entry = { wrap, button };
    let active = -1;
    const options = () => [...select.options].filter(o => !o.disabled);

    function render() {
      const sel = select.options[select.selectedIndex];
      const placeholder = !sel || sel.disabled || sel.value === '';
      button.querySelector('.dd-value').textContent = sel ? sel.textContent : '';
      button.classList.toggle('is-placeholder', placeholder && !!sel?.disabled);
      list.innerHTML = '';
      options().forEach((o, i) => {
        const item = document.createElement('div');
        item.className = 'dd-option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(o.selected));
        item.dataset.i = i;
        item.innerHTML = `<span>${o.textContent}</span>${check}`;
        item.addEventListener('click', () => choose(i));
        item.addEventListener('pointermove', () => highlight(i));
        list.appendChild(item);
      });
    }
    function highlight(i) {
      active = i;
      list.querySelectorAll('.dd-option').forEach((el, k) => el.classList.toggle('is-active', k === i));
      list.children[i]?.scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
      const o = options()[i];
      if (!o) return;
      select.value = o.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.dispatchEvent(new Event('input', { bubbles: true }));
      close();
      button.focus();
    }

    button.addEventListener('click', () => {
      if (wrap.classList.contains('is-open')) return close();
      render();
      show(entry);
      highlight(Math.max(0, options().findIndex(o => o.selected)));
    });
    button.addEventListener('keydown', e => {
      const isOpen = wrap.classList.contains('is-open');
      const n = options().length;
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        if (!isOpen) { button.click(); return; }
        highlight((active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
      } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
        e.preventDefault();
        choose(active);
      } else if (e.key === 'Tab' && isOpen) {
        close();
      }
    });

    watchValue(select, render);
    select.addEventListener('change', render);
    render();
  }

  // ─── Date picker ────────────────────────────────────────
  const pad = n => String(n).padStart(2, '0');
  const toIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  const pretty = d => d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });

  function enhanceDate(input) {
    const wrap = document.createElement('div');
    wrap.className = 'dd dp';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.classList.add('dd-native');
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dd-button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = `${calendar}<span class="dd-value"></span>`;

    const pop = document.createElement('div');
    pop.className = 'dd-menu dp-menu';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Choose a date');
    wrap.append(button, pop);

    const entry = { wrap, button };
    let view = new Date();

    function label() {
      const d = fromIso(input.value);
      button.querySelector('.dd-value').textContent = d ? pretty(d) : 'Pick a date';
      button.classList.toggle('is-placeholder', !d);
    }
    function render() {
      const sel = fromIso(input.value);
      const today = new Date();
      const y = view.getFullYear();
      const m = view.getMonth();
      const first = (new Date(y, m, 1).getDay() + 6) % 7;
      const count = new Date(y, m + 1, 0).getDate();
      let cells = '';
      for (let i = 0; i < first; i++) cells += '<span></span>';
      for (let d = 1; d <= count; d++) {
        const date = new Date(y, m, d);
        const cls = [
          sel && toIso(sel) === toIso(date) ? 'is-selected' : '',
          toIso(today) === toIso(date) ? 'is-today' : ''
        ].join(' ');
        cells += `<button type="button" class="dp-day ${cls}" data-d="${d}" aria-label="${pretty(date)}">${d}</button>`;
      }
      pop.innerHTML = `
        <div class="dp-head">
          <button type="button" class="dp-nav" data-step="-1" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
          <span>${MONTHS[m]} ${y}</span>
          <button type="button" class="dp-nav" data-step="1" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
        </div>
        <div class="dp-grid dp-week">${DAYS.map(d => `<span>${d}</span>`).join('')}</div>
        <div class="dp-grid">${cells}</div>
        <div class="dp-foot">
          <button type="button" class="dp-link" data-today>Today</button>
        </div>`;
    }
    function set(date) {
      input.value = toIso(date);
      input.dispatchEvent(new Event('change', { bubbles: true }));
      close();
      button.focus();
    }

    pop.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.step) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(t.dataset.step), 1);
        render();
      } else if (t.dataset.d) {
        set(new Date(view.getFullYear(), view.getMonth(), Number(t.dataset.d)));
      } else if ('today' in t.dataset) {
        set(new Date());
      }
    });
    button.addEventListener('click', () => {
      if (wrap.classList.contains('is-open')) return close();
      const d = fromIso(input.value) || new Date();
      view = new Date(d.getFullYear(), d.getMonth(), 1);
      render();
      show(entry);
    });

    watchValue(input, label);
    input.addEventListener('change', label);
    label();
  }

  document.querySelectorAll('select').forEach(enhanceSelect);
  document.querySelectorAll('input[type="date"]').forEach(enhanceDate);
})();

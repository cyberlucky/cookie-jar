(function () {
  const KEY = 'cookie-jar-v1';
  const CKEY = 'cookie-jar-tagcolors-v1';
  let jar = load();
  let tagColors = loadTagColors();
  let activeTag = null;
  let addSel = [];   // выбранные теги в форме добавления
  let editSel = [];  // выбранные теги при перепекании

  const $ = id => document.getElementById(id);
  const overlay = $('overlay'), card = $('card');

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function loadTagColors() {
    try { return JSON.parse(localStorage.getItem(CKEY)) || {}; }
    catch (e) { return {}; }
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(jar));
    localStorage.setItem(CKEY, JSON.stringify(tagColors));
    renderAll();
  }

  function cookieWord(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'печенька';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'печеньки';
    return 'печенек';
  }

  // ===== ТЕГИ =====
  function parseTags(str) {
    const seen = [];
    (str || '').split(',').forEach(t => {
      t = t.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 24);
      if (t && seen.indexOf(t) === -1 && seen.length < 6) seen.push(t);
    });
    return seen;
  }
  function tagsOf(c) { return Array.isArray(c.tags) ? c.tags : []; }

  // цвет тега рождается один раз: яркая часть спектра, белый текст читается всегда
  function pickColor(tag) {
    if (tagColors[tag]) return tagColors[tag];
    const h = Math.floor(Math.random() * 360);
    const s = 80 + Math.floor(Math.random() * 15);
    const l = 40 + Math.floor(Math.random() * 8);
    tagColors[tag] = 'hsl(' + h + ',' + s + '%,' + l + '%)';
    return tagColors[tag];
  }
  function tagColor(tag) { return tagColors[tag] || '#d99a4e'; }

  function counts() {
    const m = {};
    for (const c of jar) for (const t of tagsOf(c)) m[t] = (m[t] || 0) + 1;
    return m;
  }
  function filteredJar() {
    return activeTag ? jar.filter(c => tagsOf(c).indexOf(activeTag) !== -1) : jar;
  }

  function renderAll() {
    renderCookies();
    renderTagList();
    renderIngredients();
    renderTagInputs();
  }

  const uniq = a => a.filter((x, i) => a.indexOf(x) === i);

  // ===== ПИКЕР ТЕГОВ И ЧИПЫ =====
  function tagEntries() {
    return Object.keys(counts()).sort((a, b) => a.localeCompare(b, 'ru'));
  }

  // все существующие теги — цветными бейджами над полем
  function renderPicker(boxId, sel) {
    const box = $(boxId);
    box.innerHTML = '';
    const list = tagEntries();
    if (!list.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    const label = document.createElement('span');
    label.className = 'pick-label';
    label.textContent = 'теги:';
    box.appendChild(label);
    list.forEach(t => {
      const b = document.createElement('span');
      const picked = sel.indexOf(t) !== -1;
      b.className = 'pick-chip' + (picked ? ' picked' : '');
      b.style.background = tagColor(t);
      b.textContent = t;
      b.title = picked ? 'уже выбран' : 'добавить тег';
      if (!picked) b.addEventListener('click', () => { sel.push(t); renderTagInputs(); });
      box.appendChild(b);
    });
  }

  // выбранные теги — бейджами с крестиком внутри поля
  function renderSelChips(boxId, sel) {
    const box = $(boxId);
    box.querySelectorAll('.sel-chip').forEach(el => el.remove());
    sel.forEach(t => {
      const c = document.createElement('span');
      c.className = 'sel-chip';
      c.style.background = tagColor(t);
      c.textContent = t;
      const x = document.createElement('span');
      x.className = 'sel-x';
      x.textContent = '\u00D7';
      x.title = 'убрать тег';
      x.addEventListener('click', () => {
        const i = sel.indexOf(t);
        if (i > -1) sel.splice(i, 1);
        renderTagInputs();
      });
      c.appendChild(x);
      box.insertBefore(c, box.querySelector('input'));
    });
  }

  function renderTagInputs() {
    renderPicker('addPicker', addSel);
    renderSelChips('addBox', addSel);
    renderPicker('editPicker', editSel);
    renderSelChips('editBox', editSel);
  }

  // набранный текст по Enter или запятой падает в поле чипами
  function commitTyped(boxId, sel) {
    const input = $(boxId).querySelector('input');
    const parts = input.value.split(',');
    const tail = parts.pop().trim();
    parts.map(s => s.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean).forEach(t => {
      if (sel.indexOf(t) === -1) sel.push(t);
    });
    input.value = tail;
    renderTagInputs();
  }

  // Печеньки визуально
  function renderCookies() {
    const box = $('cookies');
    const shown = filteredJar();
    const n = Math.min(shown.length, 40);
    box.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'cookie';
      c.textContent = '\u{1F36A}';
      c.style.left = (8 + Math.random() * 78) + '%';
      c.style.bottom = (2 + Math.random() * 82) + '%';
      c.style.transform = 'rotate(' + (Math.random() * 360) + 'deg)';
      box.appendChild(c);
    }
    const word = cookieWord(shown.length);
    $('count').textContent = jar.length
      ? (activeTag
          ? 'С тегом \u00AB' + activeTag + '\u00BB: ' + shown.length + ' ' + word
          : 'В банке: ' + shown.length + ' ' + word)
      : 'Банка пуста';
    $('emptyNote').style.display = jar.length ? 'none' : 'block';
  }

  // Автоподсказка при наборе
  function renderTagList() {
    const dl = $('tagList');
    dl.innerHTML = '';
    tagEntries().forEach(t => {
      const o = document.createElement('option');
      o.value = t;
      dl.appendChild(o);
    });
  }

  // ===== СОСТАВ =====
  function renderIngredients() {
    const body = $('ingrBody');
    body.innerHTML = '';
    const m = counts();
    const total = jar.length;
    const entries = Object.keys(m).sort((a, b) => m[b] - m[a] || a.localeCompare(b, 'ru'));
    if (!entries.length) {
      const d = document.createElement('div');
      d.className = 'ingr-empty';
      d.textContent = 'ингредиенты ещё не добавлены';
      body.appendChild(d);
      return;
    }
    const foot = $('ingrFoot');
    if (foot) foot.style.display = (activeTag && entries.length) ? 'block' : 'none';
    entries.forEach(t => {
      const el = document.createElement('div');
      el.className = 'ingr-item' + (t === activeTag ? ' active' : '');
      el.dataset.tag = t;
      el.title = m[t] + ' ' + cookieWord(m[t]);
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = tagColor(t);
      const name = document.createElement('span');
      name.className = 'ingr-name';
      name.textContent = t;
      const pct = document.createElement('span');
      pct.className = 'ingr-pct';
      pct.textContent = Math.round(m[t] / total * 100) + ' %';
      el.appendChild(dot);
      el.appendChild(name);
      el.appendChild(pct);
      body.appendChild(el);
    });
  }

  // клик по ингредиенту = фильтр применён и окно закрылось
  $('ingrBody').addEventListener('click', e => {
    const item = e.target.closest('.ingr-item');
    if (!item) return;
    const t = item.dataset.tag;
    activeTag = (activeTag === t) ? null : t;
    renderAll();
    closeIngr();
    if (activeTag && !filteredJar().length) {
      shake();
      note('С тегом \u00AB' + t + '\u00BB печенек нет');
    }
  });

  // ===== СОСТАВ: модальное окно =====
  function openIngr() {
    renderIngredients();
    $('ingrOverlay').classList.add('open');
  }
  function closeIngr() {
    $('ingrOverlay').classList.remove('open');
  }
  $('ingrToggle').addEventListener('click', openIngr);
  $('ingrClose').addEventListener('click', closeIngr);
  $('ingrOverlay').addEventListener('click', e => {
    if (e.target === $('ingrOverlay')) closeIngr();
  });
  $('ingrReset').addEventListener('click', () => {
    activeTag = null;
    renderAll();
  });

  // ===== Добавление =====
  $('addBtn').addEventListener('click', () => {
    const text = $('newText').value.trim();
    if (!text) return;
    const tags = uniq([...addSel, ...parseTags($('newTags').value)]);
    tags.forEach(pickColor);
    jar.push({ id: Date.now() + Math.random(), text: text, date: Date.now(), tags: tags });
    $('newText').value = '';
    $('newTags').value = '';
    addSel.length = 0;
    save();
  });

  // Enter или запятая в полях тегов превращают набранное в чипы
  [['newTags', 'addBox', addSel], ['cardTagsEdit', 'editBox', editSel]].forEach(pair => {
    const input = $(pair[0]);
    const sel = pair[2];
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        commitTyped(pair[1], sel);
      }
    });
    input.addEventListener('blur', () => {
      const parts = input.value.split(',').map(s => s.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean);
      input.value = '';
      let changed = false;
      parts.forEach(t => { if (sel.indexOf(t) === -1) { sel.push(t); changed = true; } });
      if (changed) renderTagInputs();
    });
  });

  function shake() {
    $('jar').classList.remove('shake');
    void $('jar').offsetWidth;
    $('jar').classList.add('shake');
  }

  // Достать печенье
  $('jar').addEventListener('click', () => {
    const shown = filteredJar();
    if (!shown.length) {
      if (jar.length) {
        shake();
        note('С тегом \u00AB' + activeTag + '\u00BB печенек нет');
      }
      return;
    }
    shake();
    showCard(shown[Math.floor(Math.random() * shown.length)]);
  });

  let currentId = null;

  function showCard(item) {
    currentId = item.id;
    card.classList.remove('editing');
    editSel.length = 0;
    renderTagInputs();
    $('cardText').textContent = item.text;
    $('cardEdit').value = item.text;
    $('cardTagsEdit').value = tagsOf(item).join(', ');
    renderCardTags(item);
    $('cardDate').textContent = formatDate(item.date);
    $('editBtn').style.display = '';
    $('saveBtn').style.display = 'none';
    $('delBtn').style.display = '';
    $('closeBtn').style.display = 'none';
    $('savedNote').classList.remove('show');
    overlay.classList.add('open');
  }

  // чипы в карточке кликабельны: включают фильтр и закрывают карточку
  function renderCardTags(item) {
    const box = $('cardTags');
    box.innerHTML = '';
    const tags = tagsOf(item);
    if (!tags.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    tags.forEach(t => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip' + (t === activeTag ? ' active' : '');
      chip.style.background = tagColor(t);
      chip.textContent = t;
      chip.addEventListener('click', () => {
        activeTag = (activeTag === t) ? null : t;
        renderAll();
        closeCard();
      });
      box.appendChild(chip);
    });
  }

  function formatDate(ts) {
    const d = new Date(ts);
    const pad = x => String(x).padStart(2, '0');
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() +
      ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // Редактирование
  $('editBtn').addEventListener('click', () => {
    card.classList.add('editing');
    const item = jar.find(x => String(x.id) === String(currentId));
    editSel.length = 0;
    (item ? tagsOf(item) : []).forEach(t => editSel.push(t));
    renderTagInputs();
    $('editBtn').style.display = 'none';
    $('saveBtn').style.display = '';
    $('cardEdit').focus();
  });

  $('saveBtn').addEventListener('click', () => {
    const text = $('cardEdit').value.trim();
    if (!text) return;
    const item = jar.find(x => String(x.id) === String(currentId));
    if (item) {
      item.text = text;
      item.tags = uniq([...editSel, ...parseTags($('cardTagsEdit').value)]);
      item.tags.forEach(pickColor);
      save();
      $('cardText').textContent = text;
      $('cardEdit').value = text;
      renderCardTags(item);
    }
    card.classList.remove('editing');
    $('editBtn').style.display = '';
    $('saveBtn').style.display = 'none';
    $('closeBtn').style.display = '';
    $('savedNote').classList.add('show');
  });

  // Удаление
  $('delBtn').addEventListener('click', () => {
    jar = jar.filter(x => String(x.id) !== String(currentId));
    save();
    closeCard();
  });

  function closeCard() {
    overlay.classList.remove('open');
  }
  $('closeBtn').addEventListener('click', closeCard);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeCard();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('ingrOverlay').classList.contains('open')) closeIngr();
    else if (overlay.classList.contains('open')) closeCard();
  });

  // ===== ИМПОРТ / ЭКСПОРТ =====
  const ioNote = $('ioNote');
  let ioTimer = null;
  function note(text, isErr) {
    ioNote.textContent = text;
    ioNote.classList.toggle('err', !!isErr);
    ioNote.classList.add('show');
    clearTimeout(ioTimer);
    ioTimer = setTimeout(() => ioNote.classList.remove('show'), 3500);
  }

  $('exportBtn').addEventListener('click', () => {
    if (!jar.length) { note('Банка пуста — нечего экспортировать', true); return; }
    const data = { app: 'cookie-jar', version: 2, exported: new Date().toISOString(), cookies: jar };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    const pad = x => String(x).padStart(2, '0');
    a.href = URL.createObjectURL(blob);
    a.download = 'cookie-jar-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    note('Скачано печений: ' + jar.length);
  });

  $('importBtn').addEventListener('click', () => $('importFile').click());

  $('importFile').addEventListener('change', () => {
    const file = $('importFile').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let data = JSON.parse(reader.result);
        if (Array.isArray(data)) data = { cookies: data };
        const items = data && Array.isArray(data.cookies) ? data.cookies : null;
        if (!items) throw new Error('format');
        let added = 0, skipped = 0;
        const have = new Set(jar.map(x => String(x.id)));
        for (const it of items) {
          if (!it || typeof it.text !== 'string' || !it.text.trim()) continue;
          let id = (it.id != null) ? String(it.id) : null;
          if (id && have.has(id)) { skipped++; continue; }
          if (!id) id = 'gen-' + Date.now() + '-' + Math.random();
          have.add(id);
          const tags = Array.isArray(it.tags)
            ? it.tags.filter(x => typeof x === 'string').map(x => x.trim().toLowerCase())
                .filter(Boolean).filter((t, i, a) => a.indexOf(t) === i).slice(0, 6)
            : [];
          tags.forEach(pickColor);
          jar.push({
            id: id,
            text: it.text.trim(),
            date: typeof it.date === 'number' ? it.date
                : (it.date ? (Date.parse(it.date) || Date.now()) : Date.now()),
            tags: tags
          });
          added++;
        }
        save();
        if (added) {
          note('Добавлено печений: ' + added + (skipped ? ', дублей пропущено: ' + skipped : ''));
        } else {
          note('Новых печений нет — всё уже в банке' + (skipped ? ' (дублей: ' + skipped + ')' : ''));
        }
      } catch (e) {
        note('Не понял файл: это не экспорт Cookie Jar', true);
      }
    };
    reader.onerror = () => note('Файл не прочитался', true);
    reader.readAsText(file);
    $('importFile').value = '';
  });

  renderAll();
})();

(function () {
  const KEY = 'cookie-jar-v1';
  let jar = load();

  const $ = id => document.getElementById(id);
  const overlay = $('overlay'), card = $('card');

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(jar));
    renderCookies();
  }

  function cookieWord(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'печенька';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'печеньки';
    return 'печенек';
  }

  // Печеньки визуально
  function renderCookies() {
    const box = $('cookies');
    const n = Math.min(jar.length, 40);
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
    
    $('count').textContent = jar.length
    ? 'В банке: ' + jar.length + ' ' + cookieWord(jar.length)
    : 'Банка пуста';

    $('emptyNote').style.display = jar.length ? 'none' : 'block';
  }

  // Добавление
  $('addBtn').addEventListener('click', () => {
    const text = $('newText').value.trim();
    if (!text) return;
    jar.push({ id: Date.now() + Math.random(), text: text, date: Date.now() });
    $('newText').value = '';
    save();
  });

  // Достать печенье
  $('jar').addEventListener('click', () => {
    if (!jar.length) return;
    $('jar').classList.remove('shake');
    void $('jar').offsetWidth;
    $('jar').classList.add('shake');
    const item = jar[Math.floor(Math.random() * jar.length)];
    showCard(item);
  });

  let currentId = null;

  function showCard(item) {
    currentId = item.id;
    card.classList.remove('editing');
    $('cardText').textContent = item.text;
    $('cardEdit').value = item.text;
    $('cardDate').textContent = formatDate(item.date);
    $('editBtn').style.display = '';
    $('saveBtn').style.display = 'none';
    $('delBtn').style.display = '';
    $('closeBtn').style.display = 'none';
    $('savedNote').classList.remove('show');
    overlay.classList.add('open');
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
    $('editBtn').style.display = 'none';
    $('saveBtn').style.display = '';
    $('cardEdit').focus();
  });

  $('saveBtn').addEventListener('click', () => {
    const text = $('cardEdit').value.trim();
    if (!text) return;
    const item = jar.find(x => x.id === currentId);
    if (item) {
      item.text = text;
      save();
      $('cardText').textContent = text;
      $('cardEdit').value = text;
    }
    card.classList.remove('editing');
    $('editBtn').style.display = '';
    $('saveBtn').style.display = 'none';
    $('closeBtn').style.display = '';
    $('savedNote').classList.add('show');
  });

  // Удаление
  $('delBtn').addEventListener('click', () => {
    jar = jar.filter(x => x.id !== currentId);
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
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeCard();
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
    const data = { app: 'cookie-jar', version: 1, exported: new Date().toISOString(), cookies: jar };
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
          jar.push({
            id: id,
            text: it.text.trim(),
            date: typeof it.date === 'number' ? it.date
                : (it.date ? (Date.parse(it.date) || Date.now()) : Date.now())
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

  renderCookies();
})();
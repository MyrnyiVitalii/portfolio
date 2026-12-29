(function () {
  'use strict';

  var videos = (window.VIDEOS || []).map(function (v, i) { v._i = i; return v; });
  var grid = document.getElementById('grid');
  var sortBtn = document.getElementById('sort');
  var viewer = document.getElementById('viewer');
  var player = document.getElementById('v-video');
  var narrow = window.matchMedia('(max-width: 720px)');
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var order = 'new';
  var list = [];
  var current = -1;
  var heroWatch = null;

  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); }
  function month(d) { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }

  function sorted() {
    return videos.slice().sort(function (a, b) {
      if (a.date !== b.date) return order === 'new' ? (a.date < b.date ? 1 : -1) : (a.date < b.date ? -1 : 1);
      return order === 'new' ? a._i - b._i : b._i - a._i;
    });
  }

  // Файл ролика: обычный лежит в media, у закрытого – расшифрованная копия в памяти браузера.
  function file(v, end) { return v._files ? v._files[end] : 'media/' + v.id + end; }

  function tile(v, index) {
    var a = el('article', 'tile');
    a.style.setProperty('--ar', v.ratio[0] + ' / ' + v.ratio[1]);
    a.style.setProperty('--d', Math.min(index, 8) * 80 + 'ms');

    var link = el('a', 'tile__media');
    link.href = '#' + v.id;
    link.setAttribute('aria-label', 'Play ' + v.title + ', ' + v.format + ', ' + clock(v.seconds));
    var img = el('img');
    img.src = file(v, '.jpg'); img.alt = ''; img.decoding = 'async';
    if (index > 4) img.loading = 'lazy';
    var vid = el('video');
    vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'none';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
    vid.dataset.src = file(v, '-preview.mp4');
    link.append(img, vid);
    link.addEventListener('click', function (e) { e.preventDefault(); open(index, true); });

    // Значок звука: появляется при наведении, включает звук ролика прямо в плитке.
    var snd = el('button', 'tile__sound');
    snd.type = 'button';
    snd.innerHTML = SOUND_ICON;
    snd.setAttribute('aria-pressed', 'false');
    snd.setAttribute('aria-label', 'Sound on: ' + v.title);
    snd.addEventListener('click', function () { toggleSound(a); });

    var box = el('div', 'tile__box');
    box.append(link, snd);
    if (canHover) {
      box.addEventListener('pointerenter', function () { play(vid); });
      box.addEventListener('pointerleave', function () { if (!a.classList.contains('auto') && !a.classList.contains('loud')) stop(vid); });
    }

    var cap = el('p', 'tile__cap');
    cap.innerHTML = '<span class="n">' + pad(index + 1) + '</span><span class="t"></span><span class="f"></span><span class="d">' + clock(v.seconds) + '</span><span class="c"></span>';
    cap.querySelector('.t').textContent = v.title;
    cap.querySelector('.f').textContent = v.format;
    cap.querySelector('.c').textContent = 'AI cost ' + money(v.cost);
    a.dataset.title = v.title;
    a.append(box, cap);
    return a;
  }

  var SOUND_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.5 9.5h3.2l4.8-4.2v13.4l-4.8-4.2H3.5z" fill="currentColor" stroke="none"/>' +
    '<g class="off"><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></g>' +
    '<g class="on"><path d="M15 9a4.3 4.3 0 0 1 0 6"/><path d="M17.7 6.3a8.1 8.1 0 0 1 0 11.4"/></g></svg>';

  function play(vid) {
    if (viewer.open) return;
    if (!vid.src) {
      vid.src = vid.dataset.src;
      // Обложка остаётся видна, пока у ролика не появится первый кадр.
      vid.addEventListener('playing', function () { if (!vid.paused) vid.classList.add('on'); });
    }
    var p = vid.play();
    if (p && p.then) p.then(function () { if (vid.readyState > 2) vid.classList.add('on'); }).catch(function () {});
    return p;
  }
  function stop(vid) { vid.pause(); vid.classList.remove('on'); try { vid.currentTime = 0; } catch (e) {} }

  // Звук играет только у одного ролика. Со звуком ролик не останавливается, когда мышь уходит.
  function silence(t) {
    if (!t.classList.contains('loud')) return;
    var vid = t.querySelector('video'), btn = t.querySelector('.tile__sound');
    t.classList.remove('loud');
    vid.muted = true;
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Sound on: ' + t.dataset.title);
    if (!t.classList.contains('auto') && !(canHover && t.querySelector('.tile__box').matches(':hover'))) stop(vid);
  }
  function silenceAll() { grid.querySelectorAll('.tile.loud').forEach(silence); }
  function toggleSound(t) {
    if (t.classList.contains('loud')) { silence(t); return; }
    silenceAll();
    var vid = t.querySelector('video'), btn = t.querySelector('.tile__sound');
    t.classList.add('loud');
    vid.muted = false;
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', 'Sound off: ' + t.dataset.title);
    var p = play(vid);
    if (p && p.catch) p.catch(function () { silence(t); });
    tellOthers();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) silenceAll(); });

  // Звук играет только в одном месте: если сайт открыт в двух вкладках или окнах,
  // включение звука в одной заглушает другую.
  var chan = ('BroadcastChannel' in window) ? new BroadcastChannel('portfolio-sound') : null;
  function tellOthers() { if (chan) chan.postMessage('sound'); }
  if (chan) chan.onmessage = function () { silenceAll(); if (viewer.open && !player.paused) player.pause(); };
  player.addEventListener('play', function () { silenceAll(); tellOthers(); });

  // Раскладка «лента» (выбор Виталика 12.12.2026): ролики стоят рядами одной высоты на всю ширину.
  // Высота ряда подбирается под высоту экрана, чтобы вертикальные ролики были видны целиком.
  var pattern = '';

  function aspect(v) { return v.ratio[0] / v.ratio[1]; }
  // Не больше 5 роликов в ряду (просьба Виталика 16.12.2026); лишние переходят на следующий ряд.
  // На компьютере всегда 5 (на 25" мониторе прежний расчёт давал 4 – исправлено 16.12.2026); на телефоне – по 2. Все ряды одной высоты: неполный ряд не растягивается.
  var MAX_IN_ROW = 5;
  function plan(items) {
    var width = grid.clientWidth || window.innerWidth;
    var target = narrow.matches ? 340 : Math.max(320, Math.min(800, window.innerHeight - 215));
    var total = items.reduce(function (s, v) { return s + aspect(v); }, 0);
    var rows = Math.max(1, Math.min(items.length, Math.round(total * target / width)));
    var per;
    if (narrow.matches) per = Math.max(1, Math.min(MAX_IN_ROW, Math.ceil(items.length / rows)));
    else {
      // Компьютер: всегда 5 в ряд; меньше – только если плитки стали бы ниже 300 px (очень узкое окно).
      per = Math.min(MAX_IN_ROW, items.length);
      while (per > 1 && width / items.slice(0, per).reduce(function (s, v) { return s + aspect(v); }, 0) < 300) per--;
    }
    var out = [];
    for (var i = 0; i < items.length; i += per) out.push(items.slice(i, i + per));
    return out;
  }

  // Если первый ряд выше экрана, сужаем всю страницу, чтобы ролики и подписи были видны без прокрутки.
  var root = document.documentElement;
  function fitScreen(firstRow) {
    if (narrow.matches || !firstRow || !firstRow.length) return;
    var sum = firstRow.reduce(function (s, v) { return s + aspect(v); }, 0);
    var top = grid.getBoundingClientRect().top + window.scrollY;
    var room = window.innerHeight - top - 76;
    if (room < 300) return;
    var gaps = (firstRow.length - 1) * (parseFloat(getComputedStyle(root).getPropertyValue('--gap')) || 8);
    var width = Math.round(sum * room + gaps);
    if (width < grid.clientWidth) root.style.setProperty('--maxw', Math.max(width, 720) + 'px');
  }

  function render() {
    list = sorted();
    grid.textContent = '';
    if (heroWatch) { heroWatch.disconnect(); heroWatch = null; }
    if (!list.length) return;
    root.style.removeProperty('--maxw');
    var rows = plan(list);
    fitScreen(rows[0]);
    pattern = rows.map(function (r) { return r.length; }).join('-');
    var index = 0, first = null;
    var per = rows[0].length;
    var ref = rows[0].reduce(function (s, v) { return s + aspect(v); }, 0);
    rows.forEach(function (r) {
      var line = el('div', 'row');
      // Неполный ряд: плитки того же размера, что в первом ряду, стоят слева.
      if (r.length < per) { line.classList.add('row--short'); line.style.setProperty('--ref', ref.toFixed(4)); line.style.setProperty('--per', per); }
      r.forEach(function (v) {
        var t = tile(v, index++);
        t.style.setProperty('--a', aspect(v).toFixed(4));
        if (!first) first = t;
        line.append(t);
      });
      grid.append(line);
    });
    first.classList.add('tile--hero');
    reveal();
    autoplayHero(first);
    watchLoud();
  }

  function reveal() {
    var tiles = grid.querySelectorAll('.tile');
    if (calm || !('IntersectionObserver' in window)) { tiles.forEach(function (t) { t.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    tiles.forEach(function (t) { io.observe(t); });
  }

  // Самый новый ролик играет сам, без звука, пока он на экране.
  function autoplayHero(hero) {
    if (calm || saveData || !('IntersectionObserver' in window)) return;
    var vid = hero.querySelector('video');
    hero.classList.add('auto');
    heroWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && !viewer.open) play(vid); else { silence(hero); vid.pause(); } });
    }, { threshold: 0.35 });
    heroWatch.observe(hero);
  }

  // Ролик со звуком замолкает, когда его прокрутили за край экрана.
  var quietWatch = null;
  function watchLoud() {
    if (quietWatch) quietWatch.disconnect();
    if (!('IntersectionObserver' in window)) return;
    quietWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (!e.isIntersecting) silence(e.target); });
    }, { threshold: 0.2 });
    grid.querySelectorAll('.tile').forEach(function (t) { quietWatch.observe(t); });
  }

  function money(c) { c = Number(c) || 0; return c === 0 ? '$0' : '$' + c.toFixed(2); }
  function setText(id, text) { document.getElementById(id).textContent = text; }

  function open(index, withSound) {
    var v = list[index];
    if (!v) return;
    current = index;
    silenceAll();
    grid.querySelectorAll('video').forEach(function (x) { x.pause(); });
    setText('v-count', pad(index + 1) + ' / ' + pad(list.length));
    setText('v-title', v.title);
    setText('v-about', v.about);
    setText('v-format', v.format);
    setText('v-length', clock(v.seconds));
    setText('v-date', month(v.date));
    setText('v-client', v.client);
    setText('v-role', v.role);
    setText('v-cost', money(v.cost) + (Number(v.cost) ? ' in AI generation' : ', no paid AI generation'));
    viewer.style.setProperty('--ar', v.ratio[0] + ' / ' + v.ratio[1]);
    player.poster = file(v, '.jpg');
    player.src = file(v, '.mp4');
    player.muted = false;
    if (!viewer.open) viewer.showModal();
    viewer.scrollTop = 0;
    if (withSound) { var p = player.play(); if (p && p.catch) p.catch(function () {}); }
    history.replaceState(null, '', '#' + v.id);
  }

  function close() { if (viewer.open) viewer.close(); }

  viewer.addEventListener('close', function () {
    player.pause(); player.removeAttribute('src'); player.load();
    history.replaceState(null, '', location.pathname + location.search);
    var hero = grid.querySelector('.tile--hero.auto video');
    if (hero && hero.getBoundingClientRect().bottom > 0) play(hero);
    var back = grid.querySelectorAll('.tile__media')[current];
    if (back) back.focus({ preventScroll: true });
  });
  viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.classList.contains('viewer__in') || e.target.classList.contains('viewer__stage')) close(); });
  document.getElementById('v-close').addEventListener('click', close);
  function step(d) { open((current + d + list.length) % list.length, true); }
  document.getElementById('v-prev').addEventListener('click', function () { step(-1); });
  document.getElementById('v-next').addEventListener('click', function () { step(1); });
  document.addEventListener('keydown', function (e) {
    if (!viewer.open || document.activeElement === player) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  sortBtn.addEventListener('click', function () {
    order = order === 'new' ? 'old' : 'new';
    sortBtn.innerHTML = (order === 'new' ? 'Newest first <span aria-hidden="true">↓</span>' : 'Oldest first <span aria-hidden="true">↑</span>');
    if (calm) { render(); return; }
    grid.classList.add('swap');
    setTimeout(function () { render(); grid.classList.remove('swap'); }, 250);
  });

  (narrow.addEventListener ? narrow.addEventListener.bind(narrow, 'change') : narrow.addListener.bind(narrow))(function () { render(); });

  // При смене размера окна ряды пересобираются, только если ролики легли бы по-другому.
  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    if (viewer.open) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      root.style.removeProperty('--maxw');
      var rows = plan(list);
      if (rows.map(function (r) { return r.length; }).join('-') !== pattern) render();
      else fitScreen(rows[0]);
    }, 160);
  });

  // Почта собирается здесь, чтобы её не подбирали программы-сборщики адресов.
  var mail = document.getElementById('mail');
  if (mail) {
    var address = ['mirniy', 'vital'].join('.') + String.fromCharCode(64) + ['gmail', 'com'].join('.');
    mail.addEventListener('click', function (e) {
      if (mail.dataset.ready) return;
      e.preventDefault();
      mail.dataset.ready = '1';
      mail.href = 'mailto:' + address + '?subject=' + encodeURIComponent('Video ad');
      mail.querySelector('.val').textContent = address;
    });
  }

  render();

  // Ссылка вида …/#dinner-in-coats сразу открывает этот ролик.
  function openById(id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) { open(i, false); return true; } }
  var id = decodeURIComponent(location.hash.slice(1));
  if (id) openById(id);

  // Закрытые ролики: файлы в media/p зашифрованы, ключ есть только в личной ссылке …/#k=<ключ>. После первого открытия браузер его помнит.
  function unlock() {
    var m = /^#k=([\w-]{22})$/.exec(location.hash), key = m && m[1], saved = null;
    try { saved = localStorage.getItem('pf-key'); } catch (e) {}
    key = key || saved;
    if (!key || !window.crypto || !crypto.subtle) return;
    var raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '=='), function (c) { return c.charCodeAt(0); });
    crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']).then(function (k) {
      function get(name) {
        return fetch('media/p/' + name + '.bin').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then(function (b) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); });
      }
      function url(name, type) { return get(name).then(function (b) { return URL.createObjectURL(new Blob([b], { type: type })); }); }
      return get('list').then(function (b) {
        try { localStorage.setItem('pf-key', key); } catch (e) {}
        return Promise.all(JSON.parse(new TextDecoder().decode(b)).map(function (v) {
          return Promise.all([url(v.private + 'c', 'image/jpeg'), url(v.private + 'b', 'video/mp4'), url(v.private + 'a', 'video/mp4')]).then(function (u) {
            v._files = { '.jpg': u[0], '-preview.mp4': u[1], '.mp4': u[2] };
            v._i = -1;
            videos.push(v);
            return v;
          });
        }));
      }).then(function (added) {
        if (viewer.open || !added.length) { if (viewer.open) viewer.addEventListener('close', render, { once: true }); return; }
        render();
        if (m) openById(added[0].id);
      });
    }).catch(function () {});
  }
  unlock();
  window.addEventListener('hashchange', function () { if (/^#k=/.test(location.hash)) location.reload(); });
})();

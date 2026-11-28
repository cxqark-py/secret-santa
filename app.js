/* ============================================================
   Тайный Санта — логика приложения (без сервера, данные в localStorage)
   ============================================================ */

(function () {
  'use strict';

  var STORAGE_KEY = 'secretSanta.state.v1';
  var ADMIN_SESSION_KEY = 'secretSanta.admin';
  var ADMIN_PASSWORD = 'admin';
  var COLORS = ['#e23b4e', '#ffd166', '#8ce0c2', '#5b8def', '#b47bea', '#ff9f68', '#f7f4ec', '#2f3c78'];
  var EMOJIS = ['🎀', '🎄', '🎁', '⭐', '🦌', '❄️', '🎿', '🕯️', '🍬', '🧣', '🌟', '🎈'];

  var state = loadState();
  var ui = { view: 'offers', filter: 'all', editingUserId: null, isAdmin: readAdminFlag() };

  /* ---------- Утилиты ---------- */

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(value) {
    return new Intl.NumberFormat('ru-RU').format(Number(value) || 0) + ' ₽';
  }

  function plural(n, one, few, many) {
    var d10 = n % 10;
    var d100 = n % 100;
    if (d10 === 1 && d100 !== 11) return one;
    if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return few;
    return many;
  }

  function toast(message) {
    var el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }

  function readAdminFlag() {
    try { return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1'; }
    catch (err) { return false; }
  }

  function writeAdminFlag(on) {
    try {
      if (on) sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      else sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch (err) { /* ignore */ }
  }

  /* ---------- Данные ---------- */

  function seedState() {
    var t = Date.now();
    return {
      version: 1,
      users: [
        {
          id: 'u_anna', name: 'Аня', contact: '@anya_frost', emoji: '🎀',
          colors: ['#e23b4e', '#ffd166'], hobby: 'вязание, новогодние открытки',
          activity: 'дизайнер', character: 'добрая, весёлая',
          about: 'Обожаю чай с корицей и уютные вечера. Мечтаю про ароматическую свечу и хорошую книгу.'
        },
        {
          id: 'u_max', name: 'Максим', contact: '@max_snow', emoji: '🎿',
          colors: ['#5b8def', '#f7f4ec'], hobby: 'фотография, зимние прогулки',
          activity: 'программист', character: 'спокойный, внимательный',
          about: 'Люблю кофе с корицей и тихую музыку. Буду рад настольной игре.'
        },
        {
          id: 'u_liza', name: 'Лиза', contact: '@liza_star', emoji: '🌟',
          colors: ['#8ce0c2', '#ffd166'], hobby: 'рисование, scrapbooking',
          activity: 'учитель', character: 'энергичная, оптимистичная',
          about: 'Влюблена в новогодние открытки и конфеты. Хочу что-то ручной работы.'
        },
        {
          id: 'u_dima', name: 'Дима', contact: '+7 999 123-45-67', emoji: '🎁',
          colors: ['#b47bea', '#ffd166'], hobby: 'кулинария, настолки',
          activity: 'инженер', character: 'общительный, доброжелательный',
          about: 'Люблю готовить и дарить вкусное. Подойдёт всё, что связано с чаем.'
        }
      ],
      offers: [
        {
          id: 'o_1', authorId: 'u_anna', title: 'Три уютных подарка',
          giftCount: 3, price: 1000, status: 'open', createdAt: t - 7200000,
          note: 'Сделаю своими руками: ароматическую свечу, новогоднюю открытку и варенье. Всем по 1000 ₽.'
        },
        {
          id: 'o_2', authorId: 'u_max', title: 'Два подарка для друзей',
          giftCount: 2, price: 1500, status: 'open', createdAt: t - 3600000,
          note: 'Могу подарить книгу или настольную игру. Обсудим вкусы после выбора.'
        }
      ],
      responses: [
        { id: 'r_1', offerId: 'o_1', userId: 'u_max', status: 'pending', createdAt: t - 5400000 },
        { id: 'r_2', offerId: 'o_1', userId: 'u_liza', status: 'pending', createdAt: t - 1800000 }
      ],
      matches: [],
      currentUserId: 'u_dima'
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Не удалось сохранить состояние', err);
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.offers) &&
            Array.isArray(parsed.responses) && Array.isArray(parsed.matches)) {
          if (!parsed.users.some(function (u) { return u.id === parsed.currentUserId; })) {
            parsed.currentUserId = parsed.users.length ? parsed.users[0].id : null;
          }
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Не удалось прочитать состояние', err);
    }
    var fresh = seedState();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (err) { /* ignore */ }
    return fresh;
  }

  function getUser(id) {
    return state.users.find(function (u) { return u.id === id; }) || null;
  }

  function currentUser() {
    return getUser(state.currentUserId);
  }

  function getOffer(id) {
    return state.offers.find(function (o) { return o.id === id; }) || null;
  }

  function responsesFor(offerId) {
    return state.responses.filter(function (r) { return r.offerId === offerId; });
  }

  function matchesFor(offerId) {
    return state.matches.filter(function (m) { return m.offerId === offerId; });
  }

  function canRespond(offer, user) {
    if (!offer || !user || offer.status !== 'open') return false;
    if (offer.authorId === user.id) return false;
    if (responsesFor(offer.id).length >= offer.giftCount) return false;
    return !state.responses.some(function (r) { return r.offerId === offer.id && r.userId === user.id; });
  }

  function avatarHtml(user, big) {
    var u = user || { emoji: '🎁', name: 'Участник' };
    return '<div class="avatar' + (big ? ' lg' : '') + '">' + esc(u.emoji || '🎁') + '</div>';
  }

  function swatchesHtml(colors) {
    if (!colors || !colors.length) return '<span class="card-sub">не указана</span>';
    return '<div class="swatches">' + colors.map(function (c) {
      return '<span class="swatch" style="background:' + esc(c) + '" title="' + esc(c) + '"></span>';
    }).join('') + '</div>';
  }

  function contactHtml(contact, matchId, field) {
    var safe = esc(contact);
    var link = '';
    if (contact && contact.indexOf('@') === 0) {
      link = '<a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://t.me/' +
        esc(contact.slice(1)) + '">Написать ↗</a>';
    } else if (contact && /^\+?[\d\s()\-]+$/.test(contact)) {
      link = '<a class="btn btn-sm btn-ghost" href="tel:' + esc(contact.replace(/[^\d+]/g, '')) + '">Позвонить ↗</a>';
    }
    return '<div class="contact"><span>Контакт: <b>' + safe + '</b></span><span style="display:flex;gap:6px">' +
      '<button class="btn btn-sm" data-action="copy-contact" data-id="' + esc(matchId) + '" data-field="' +
      esc(field) + '">Копировать</button>' + link + '</span></div>';
  }

  /* ---------- Виды ---------- */

  function viewHome() {
    var offersCount = state.offers.length;
    var peopleCount = state.users.length;
    var matchesCount = state.matches.length;

    return '' +
      '<section class="view">' +
        '<div class="hero">' +
          '<span class="eyebrow">🎄 волшебный обмен подарками</span>' +
          '<h1>Тайный Санта</h1>' +
          '<p>Создайте объявление, предложите подарки и найдите тех, кто ответит тем же. ' +
          'Когда откликов станет столько, сколько подарков, и автор их примет — на экране случится магия, ' +
          'а участники обменяются контактами.</p>' +
          '<div class="hero-actions">' +
            '<button class="btn btn-primary" data-action="create-offer">🎁 Создать объявление</button>' +
            '<button class="btn" data-action="navigate" data-view="offers">Смотреть объявления</button>' +
            '<button class="btn btn-ghost" data-action="go-register">＋ Зарегистрироваться</button>' +
          '</div>' +
          '<div class="hero-stats">' +
            '<div class="stat"><b>' + peopleCount + '</b><span>участников</span></div>' +
            '<div class="stat"><b>' + offersCount + '</b><span>объявлений</span></div>' +
            '<div class="stat"><b>' + matchesCount + '</b><span>волшебных пар</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="steps">' +
          '<div class="card step-card"><div class="step-num">01</div><h3>Расскажите о себе</h3>' +
          '<p>При регистрации укажите цветовую гамму, хобби, деятельность, характер и пожелания.</p></div>' +
          '<div class="card step-card"><div class="step-num">02</div><h3>Сделайте предложение</h3>' +
          '<p>Например: «готов(а) сделать три подарка по 1000 рублей». Столько же откликов нужно собрать.</p></div>' +
          '<div class="card step-card"><div class="step-num">03</div><h3>Выберите друг друга</h3>' +
          '<p>Участники откликаются, автор принимает отклики — и начинается магия с обменом контактами.</p></div>' +
        '</div>' +
      '</section>';
  }

  function viewOffers() {
    var filter = ui.filter;
    var offers = state.offers.filter(function (o) {
      if (filter === 'mine') return o.authorId === state.currentUserId;
      if (filter === 'available') {
        return o.status === 'open' && o.authorId !== state.currentUserId &&
          responsesFor(o.id).length < o.giftCount;
      }
      if (filter === 'matched') return o.status === 'matched';
      return true;
    }).sort(function (a, b) {
      if (a.status === 'matched' && b.status !== 'matched') return 1;
      if (b.status === 'matched' && a.status !== 'matched') return -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    var chips = [
      ['all', 'Все'],
      ['available', 'Можно откликнуться'],
      ['mine', 'Мои'],
      ['matched', 'С магией ✨']
    ].map(function (f) {
      return '<button class="chip' + (filter === f[0] ? ' active' : '') + '" data-action="filter" data-filter="' +
        f[0] + '">' + f[1] + '</button>';
    }).join('');

    var cards = offers.length
      ? '<div class="grid">' + offers.map(offerCardHtml).join('') + '</div>'
      : '<div class="empty"><span class="empty-icon">🎁</span><h3>Здесь пока пусто</h3>' +
        '<p>Создайте первое объявление или посмотрите все предложения.</p>' +
        '<button class="btn btn-primary" data-action="create-offer">Создать объявление</button></div>';

    return '<section class="view">' +
      '<div class="section-head"><div><span class="eyebrow">доска предложений</span>' +
      '<h1>Объявления</h1><p>Откликов должно быть ровно столько, сколько подарков в предложении.</p></div>' +
      '<button class="btn btn-primary" data-action="create-offer">＋ Новое объявление</button></div>' +
      '<div class="filters">' + chips + '</div>' + cards + '</section>';
  }

  function offerCardHtml(o) {
    var author = getUser(o.authorId) || { name: 'Участник', emoji: '🎁' };
    var rs = responsesFor(o.id);
    var mine = o.authorId === state.currentUserId;
    var responded = rs.some(function (r) { return r.userId === state.currentUserId; });
    var full = rs.length >= o.giftCount;
    var pct = Math.min(100, Math.round((rs.length / Math.max(1, o.giftCount)) * 100));
    var statusBadge = o.status === 'matched'
      ? '<span class="badge">✨ Магия случилась</span>'
      : '<span class="badge red">🎁 Принимает отклики</span>';

    var badges = statusBadge + (mine ? '<span class="badge mint">Ваше</span>' : '') +
      (responded ? '<span class="badge gray">Вы откликнулись</span>' : '');

    var actions = '<button class="btn btn-sm" data-action="open-offer" data-id="' + o.id + '">Подробнее →</button>';
    if (canRespond(o, currentUser())) {
      actions += '<button class="btn btn-sm btn-primary" data-action="respond" data-id="' + o.id +
        '">Откликнуться</button>';
    }
    if (mine && o.status === 'open' && rs.some(function (r) { return r.status === 'pending'; })) {
      actions += '<button class="btn btn-sm btn-red" data-action="open-offer" data-id="' + o.id +
        '">Принять отклики</button>';
    }

    return '<article class="card offer-card' + (mine ? ' is-mine' : '') + (o.status === 'matched' ? ' is-matched' : '') + '">' +
      '<div class="card-top">' + avatarHtml(author) +
        '<div style="min-width:0"><h3 class="card-title">' + esc(o.title) + '</h3>' +
        '<p class="card-sub">от ' + esc(author.name) + '</p></div></div>' +
      '<div class="badges">' + badges + '</div>' +
      '<p class="offer-note">' + esc(o.note || 'Описание не добавлено.') + '</p>' +
      '<div class="offer-meta"><span>🎁 <b>' + o.giftCount + '</b> ' +
        plural(o.giftCount, 'подарок', 'подарка', 'подарков') + '</span>' +
        '<span>💰 <b>' + money(o.price) + '</b> за один</span>' +
        '<span>🧾 итого <b>' + money(o.price * o.giftCount) + '</b></span></div>' +
      '<div><div class="progress-label"><span>Отклики</span><span>' + rs.length + ' из ' + o.giftCount +
        (full ? ' · слоты заняты' : '') + '</span></div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="card-actions">' + actions + '</div>' +
      '</article>';
  }

  function viewPeople() {
    var cards = state.users.map(function (u) {
      var isMe = u.id === state.currentUserId;
      return '<article class="card person-card">' +
        '<div class="card-top">' + avatarHtml(u, true) +
          '<div style="min-width:0"><h3 class="person-name">' + esc(u.name) + '</h3>' +
          '<p class="card-sub">' + esc(u.activity || 'участник') + (isMe ? ' · это вы' : '') + '</p></div></div>' +
        '<div><span class="card-sub">Цветовая гамма</span>' + swatchesHtml(u.colors) + '</div>' +
        '<div class="tags">' +
          '<span class="tag">🎯 ' + esc(u.hobby || 'хобби не указано') + '</span>' +
          '<span class="tag">💼 ' + esc(u.activity || 'деятельность не указана') + '</span>' +
          '<span class="tag">💫 ' + esc(u.character || 'характер не указан') + '</span>' +
        '</div>' +
        '<p class="person-about">' + esc(u.about || 'Пока ничего не рассказал(а).') + '</p>' +
        '<div class="card-actions"><button class="btn btn-sm" data-action="open-person" data-id="' +
          u.id + '">Посмотреть профиль →</button></div>' +
        '</article>';
    }).join('');

    return '<section class="view">' +
      '<div class="section-head"><div><span class="eyebrow">знакомимся</span><h1>Участники</h1>' +
      '<p>Предпочтения, хобби и характер — чтобы подарок попал в сердце.</p></div>' +
      '<button class="btn" data-action="go-register">＋ Добавить участника</button></div>' +
      '<div class="grid">' + cards + '</div></section>';
  }

  function viewMatches() {
    if (!state.matches.length) {
      return '<section class="view"><div class="section-head"><div>' +
        '<span class="eyebrow">волшебные пары</span><h1>Пары</h1></div></div>' +
        '<div class="empty"><span class="empty-icon">💞</span><h3>Магия ещё впереди</h3>' +
        '<p>Когда откликов станет столько, сколько подарков, и автор примет их все — ' +
        'здесь появятся пары и контакты для связи.</p>' +
        '<button class="btn btn-primary" data-action="navigate" data-view="offers">К объявлениям</button></div></section>';
    }

    var cards = state.matches.slice().reverse().map(function (m) {
      var giver = getUser(m.giverId) || { name: 'Участник', contact: '—', emoji: '🎁' };
      var receiver = getUser(m.receiverId) || { name: 'Участник', contact: '—', emoji: '🎁' };
      var offer = getOffer(m.offerId);
      return '<article class="card match-card">' +
        '<div class="card-top"><span class="badge">✨ Пара создана</span>' +
        (offer ? '<span class="card-sub">' + esc(offer.title) + ' · ' + money(m.price) + '</span>' : '') + '</div>' +
        '<div class="pair">' +
          '<div class="pair-person">' + avatarHtml(giver) + '<h4 style="margin:8px 0 0">' + esc(giver.name) +
            '</h4><div class="card-sub">дарит</div>' + contactHtml(giver.contact, m.id, 'giverContact') + '</div>' +
          '<div class="pair-heart">💞</div>' +
          '<div class="pair-person">' + avatarHtml(receiver) + '<h4 style="margin:8px 0 0">' + esc(receiver.name) +
            '</h4><div class="card-sub">получает</div>' + contactHtml(receiver.contact, m.id, 'receiverContact') + '</div>' +
        '</div></article>';
    }).join('');

    return '<section class="view"><div class="section-head"><div>' +
      '<span class="eyebrow">волшебные пары</span><h1>Пары и контакты</h1>' +
      '<p>Контакты открываются только после взаимного выбора.</p></div></div>' +
      '<div class="grid">' + cards + '</div></section>';
  }

  function viewProfile() {
    var u = currentUser();
    if (!u) {
      return '<section class="view"><div class="empty"><span class="empty-icon">✨</span>' +
        '<h3>У вас ещё нет профиля</h3>' +
        '<p>Создайте свой профиль, чтобы участвовать в обмене.</p>' +
        '<button class="btn btn-primary" data-action="go-register">＋ Создать профиль</button></div></section>';
    }

    var myOffers = state.offers.filter(function (o) { return o.authorId === u.id; });
    var myResponses = state.responses.filter(function (r) { return r.userId === u.id; });
    var myMatches = state.matches.filter(function (m) { return m.giverId === u.id || m.receiverId === u.id; });

    return '<section class="view">' +
      '<div class="section-head"><div><span class="eyebrow">мой профиль</span><h1>Мой профиль</h1>' +
      '<p>' + esc(u.emoji + ' ' + u.name) + ' · ' + esc(u.contact) + '</p></div>' +
      '<button class="btn btn-primary" data-action="edit-profile">✏️ Редактировать</button></div>' +
      '<div class="grid">' +
        '<article class="card person-card">' +
          '<div class="card-top">' + avatarHtml(u, true) +
            '<div><h3 class="person-name">' + esc(u.name) + '</h3><p class="card-sub">' + esc(u.activity) + '</p></div></div>' +
          '<div><span class="card-sub">Цветовая гамма</span>' + swatchesHtml(u.colors) + '</div>' +
          '<div class="info-row"><span>Хобби</span><span>' + esc(u.hobby) + '</span></div>' +
          '<div class="info-row"><span>Деятельность</span><span>' + esc(u.activity) + '</span></div>' +
          '<div class="info-row"><span>Характер</span><span>' + esc(u.character) + '</span></div>' +
          '<p class="person-about">' + esc(u.about) + '</p>' +
        '</article>' +
        '<article class="card">' +
          '<h3 class="card-title">Моя активность</h3>' +
          '<div class="hero-stats" style="justify-content:flex-start;margin-top:14px">' +
            '<div class="stat"><b>' + myOffers.length + '</b><span>объявлений</span></div>' +
            '<div class="stat"><b>' + myResponses.length + '</b><span>откликов</span></div>' +
            '<div class="stat"><b>' + myMatches.length + '</b><span>пар</span></div>' +
          '</div>' +
          '<div class="form-actions">' +
            '<button class="btn" data-action="create-offer">🎁 Создать объявление</button>' +
            '<button class="btn" data-action="navigate" data-view="matches">💞 Мои пары</button>' +
          '</div>' +
          '<hr style="border:0;border-top:1px solid var(--border);margin:20px 0">' +
          '<p class="card-sub">Этот профиль закреплён за этим браузером. Каждый участник регистрируется ' +
          'у себя и принимает отклики только от лица своего профиля.</p>' +
          '<button class="btn btn-sm btn-ghost" data-action="reset-data">↺ Сбросить демо-данные</button>' +
        '</article>' +
      '</div></section>';
  }

  /* Форма регистрации — всегда открывается отдельным окном */
  function openRegisterModal(editingId) {
    var editing = editingId ? getUser(editingId) : null;
    var colors = editing && editing.colors && editing.colors.length ? editing.colors.slice() : ['#e23b4e'];
    var emoji = editing && editing.emoji ? editing.emoji : '🎁';

    var colorOptions = COLORS.map(function (c) {
      return '<button type="button" class="color-option' + (colors.indexOf(c) >= 0 ? ' selected' : '') +
        '" style="background:' + c + '" data-action="toggle-color" data-color="' + c +
        '" aria-label="Цвет ' + c + '" title="' + c + '"></button>';
    }).join('');

    var emojiOptions = EMOJIS.map(function (e) {
      return '<button type="button" class="emoji-option' + (emoji === e ? ' selected' : '') +
        '" data-action="toggle-emoji" data-emoji="' + esc(e) + '">' + esc(e) + '</button>';
    }).join('');

    var form =
      '<form id="registerForm" class="register-form" novalidate>' +
        '<input type="hidden" name="editingId" value="' + esc(editing ? editing.id : '') + '">' +
        '<input type="hidden" name="colors" id="selectedColors" value="' + esc(colors.join(',')) + '">' +
        '<input type="hidden" name="emoji" id="selectedEmoji" value="' + esc(emoji) + '">' +
        '<p class="form-lead">Расскажите о себе — это поможет другим участникам выбрать подарок.</p>' +
        '<div id="formError" class="form-error" hidden></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="regName">Имя *</label>' +
            '<input id="regName" name="name" required maxlength="40" autocomplete="name" placeholder="Как к вам обращаться" value="' +
            esc(editing ? editing.name : '') + '"></div>' +
          '<div class="field"><label for="regContact">Контакт *</label>' +
            '<input id="regContact" name="contact" required maxlength="80" autocomplete="email" placeholder="@telegram или +7..." value="' +
            esc(editing ? editing.contact : '') + '"><small>Контакт увидят только после взаимного выбора</small></div>' +
          '<div class="field"><label>Аватар</label><div class="emoji-picker">' + emojiOptions + '</div></div>' +
          '<div class="field"><label>Цветовая гамма *</label><div class="color-picker">' + colorOptions +
            '</div><small>Можно выбрать один или несколько цветов</small></div>' +
          '<div class="field"><label for="regHobby">Хобби *</label>' +
            '<input id="regHobby" name="hobby" required maxlength="120" placeholder="вязание, фотография..." value="' +
            esc(editing ? editing.hobby : '') + '"></div>' +
          '<div class="field"><label for="regActivity">Деятельность *</label>' +
            '<input id="regActivity" name="activity" required maxlength="120" placeholder="чем занимаетесь" value="' +
            esc(editing ? editing.activity : '') + '"></div>' +
          '<div class="field full"><label for="regCharacter">Характер *</label>' +
            '<input id="regCharacter" name="character" required maxlength="120" placeholder="добрый, весёлый, спокойный..." value="' +
            esc(editing ? editing.character : '') + '"></div>' +
          '<div class="field full"><label for="regAbout">О себе и пожелания *</label>' +
            '<textarea id="regAbout" name="about" required maxlength="600" placeholder="Расскажите о себе и о том, что хотели бы получить">' +
            esc(editing ? editing.about : '') + '</textarea></div>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button type="submit" class="btn btn-primary">' + (editing ? '💾 Сохранить' : '🎄 Зарегистрироваться') + '</button>' +
          '<button type="button" class="btn btn-ghost" data-action="close-modal">Отмена</button>' +
        '</div>' +
      '</form>';

    showModal(editing ? 'Редактирование профиля' : 'Регистрация участника', form);
    requestAnimationFrame(function () {
      var first = document.getElementById('regName');
      if (first) first.focus();
    });
  }

  var views = {
    home: viewHome,
    offers: viewOffers,
    people: viewPeople,
    matches: viewMatches,
    profile: viewProfile
  };

  /* ---------- Модальные окна ---------- */

  function showModal(title, body) {
    document.getElementById('modalRoot').innerHTML =
      '<div class="modal-backdrop">' +
        '<div class="modal' + (body.indexOf('id="registerForm"') >= 0 ? ' modal-register' : '') +
          '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
          '<div class="modal-head"><h2>' + esc(title) + '</h2>' +
          '<button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">✕</button></div>' +
          body +
        '</div></div>';
  }

  function closeModal() {
    document.getElementById('modalRoot').innerHTML = '';
  }

  function openCreateOffer() {
    if (!currentUser()) {
      toast('Сначала создайте профиль');
      ui.editingUserId = null;
      openRegisterModal(null);
      return;
    }
    showModal('Новое объявление',
      '<form id="offerForm" class="form-grid">' +
        '<div class="field full"><label for="offerTitle">Название *</label>' +
          '<input id="offerTitle" name="title" required maxlength="80" placeholder="Например: три уютных подарка"></div>' +
        '<div class="field"><label for="giftCount">Количество подарков *</label>' +
          '<input id="giftCount" name="giftCount" type="number" min="1" max="10" value="3" required></div>' +
        '<div class="field"><label for="price">Цена одного подарка, ₽ *</label>' +
          '<input id="price" name="price" type="number" min="1" max="1000000" value="1000" required></div>' +
        '<div class="field full"><label for="offerNote">Описание</label>' +
          '<textarea id="offerNote" name="note" maxlength="500" placeholder="Что именно вы сделаете и для кого"></textarea></div>' +
        '<div class="field full"><small>Нужно ровно <b id="slotHint">3</b> ' +
          plural(3, 'отклик', 'отклика', 'откликов') + ', по одному на каждый подарок. ' +
          'Пока все отклики не будут приняты автором, магия не случится.</small></div>' +
        '<div class="form-actions full">' +
          '<button type="submit" class="btn btn-primary">Опубликовать 🎄</button>' +
          '<button type="button" class="btn btn-ghost" data-action="close-modal">Отмена</button>' +
        '</div>' +
      '</form>');
  }

  function openOfferDetail(id) {
    var o = getOffer(id);
    if (!o) return;
    var author = getUser(o.authorId) || { name: 'Участник', emoji: '🎁' };
    var rs = responsesFor(o.id);
    var isOwner = o.authorId === state.currentUserId || ui.isAdmin;
    var pendingCount = rs.filter(function (r) { return r.status === 'pending'; }).length;

    var rows = rs.length ? rs.map(function (r, i) {
      var responder = getUser(r.userId) || { name: 'Участник', emoji: '🎁' };
      var accepted = r.status === 'accepted';
      var row = '<div class="response-row">' + avatarHtml(responder) +
        '<div class="who"><b>' + esc(responder.name) + '</b>' +
        '<div class="card-sub">отклик ' + (i + 1) + ' · ' + (accepted ? 'принят' : 'ожидает выбора') +
        (accepted ? ' · контакт откроется после магии' : '') + '</div></div>';
      if (isOwner && o.status === 'open' && !accepted) {
        row += '<button class="btn btn-sm btn-red" data-action="accept" data-id="' + r.id + '">Принять ❤️</button>';
      }
      if (r.userId === state.currentUserId && !accepted && o.status === 'open') {
        row += '<button class="btn btn-sm btn-ghost" data-action="cancel-response" data-id="' + r.id + '">Отозвать</button>';
      }
      if (accepted) row += '<span class="badge mint">✓ Выбран(а)</span>';
      return row + '</div>';
    }).join('') : '<p class="offer-note">Пока никто не откликнулся. Станьте первым! 🎅</p>';

    var actions = '';
    if (canRespond(o, currentUser())) {
      actions += '<button class="btn btn-primary btn-block" data-action="respond" data-id="' + o.id +
        '">Откликнуться на предложение</button>';
    }
    if (isOwner && o.status === 'open' && pendingCount) {
      actions += '<p class="card-sub" style="margin-top:12px">' + pendingCount + ' ' +
        plural(pendingCount, 'отклик ожидает', 'отклика ожидают', 'откликов ожидают') +
        ' вашего выбора. Примите все ' + o.giftCount + ' — и случится магия ✨</p>';
    }
    if (o.status === 'matched') {
      actions += '<p class="badge" style="margin-top:12px">✨ Все отклики приняты, пары созданы</p>';
    }

    showModal(o.title,
      '<div class="card-top">' + avatarHtml(author, true) +
        '<div><h3 class="person-name">' + esc(author.name) + '</h3>' +
        '<p class="card-sub">' + esc(author.activity || 'участник') + '</p></div></div>' +
      '<div class="offer-meta" style="margin:18px 0">' +
        '<span>🎁 ' + o.giftCount + ' ' + plural(o.giftCount, 'подарок', 'подарка', 'подарков') + '</span>' +
        '<span>💰 ' + money(o.price) + ' за один</span>' +
        '<span>🧾 ' + money(o.price * o.giftCount) + ' итого</span></div>' +
      '<p class="offer-note">' + esc(o.note || 'Описание не добавлено.') + '</p>' +
      '<div style="margin:18px 0 8px"><div class="progress-label"><span>Отклики</span><span>' +
        rs.length + ' из ' + o.giftCount + '</span></div>' +
        '<div class="progress"><i style="width:' + Math.min(100, Math.round(rs.length / Math.max(1, o.giftCount) * 100)) +
        '%"></i></div></div>' +
      '<h3 style="font-size:15px;margin:20px 0 10px">Отклики</h3>' + rows +
      '<div style="margin-top:18px">' + actions + '</div>');
  }

  function openPersonDetail(id) {
    var u = getUser(id);
    if (!u) return;
    showModal(u.name,
      '<div class="card-top">' + avatarHtml(u, true) +
        '<div><h3 class="person-name">' + esc(u.name) + '</h3>' +
        '<p class="card-sub">' + esc(u.activity || 'участник') + '</p></div></div>' +
      '<div style="margin:18px 0"><span class="card-sub">Цветовая гамма</span>' + swatchesHtml(u.colors) + '</div>' +
      '<div class="info-row"><span>Хобби</span><span>' + esc(u.hobby || '—') + '</span></div>' +
      '<div class="info-row"><span>Деятельность</span><span>' + esc(u.activity || '—') + '</span></div>' +
      '<div class="info-row"><span>Характер</span><span>' + esc(u.character || '—') + '</span></div>' +
      '<div class="info-row"><span>О себе</span><span>' + esc(u.about || '—') + '</span></div>' +
      '<p class="card-sub" style="margin-top:16px">Контакт откроется, когда вы выберете друг друга 💫</p>');
  }

  /* ---------- Администрация ---------- */

  function openAdminLogin() {
    showModal('Вход в админку',
      '<form id="adminLoginForm" class="register-form" novalidate>' +
        '<p class="form-lead">Введите пароль администратора, чтобы управлять данными.</p>' +
        '<div id="adminError" class="form-error" hidden></div>' +
        '<div class="field"><label for="adminPassword">Пароль</label>' +
          '<input id="adminPassword" name="password" type="password" required autocomplete="current-password" placeholder="Пароль администратора"></div>' +
        '<div class="form-actions">' +
          '<button type="submit" class="btn btn-primary">Войти 👑</button>' +
          '<button type="button" class="btn btn-ghost" data-action="close-modal">Отмена</button>' +
        '</div>' +
      '</form>');
    requestAnimationFrame(function () {
      var input = document.getElementById('adminPassword');
      if (input) input.focus();
    });
  }

  function openAdminPanel() {
    var userRows = state.users.map(function (u) {
      var offerCount = state.offers.filter(function (o) { return o.authorId === u.id; }).length;
      return '<div class="admin-row">' + avatarHtml(u) +
        '<div class="admin-info"><b>' + esc(u.name) + '</b><div class="card-sub">' +
        esc(u.contact) + ' · ' + plural(offerCount, 'объявление', 'объявления', 'объявлений') + '</div></div>' +
        '<button class="btn btn-sm btn-ghost" data-action="admin-delete-user" data-id="' +
        esc(u.id) + '">Удалить</button></div>';
    }).join('') || '<p class="offer-note">Участников пока нет.</p>';

    var offerRows = state.offers.map(function (o) {
      var author = getUser(o.authorId) || { name: 'Участник' };
      return '<div class="admin-row"><div class="admin-info"><b>' + esc(o.title) + '</b>' +
        '<div class="card-sub">от ' + esc(author.name) + ' · ' + o.giftCount + ' ' +
        plural(o.giftCount, 'подарок', 'подарка', 'подарков') + ' · ' + money(o.price) + '</div></div>' +
        '<button class="btn btn-sm btn-ghost" data-action="admin-delete-offer" data-id="' +
        esc(o.id) + '">Удалить</button></div>';
    }).join('') || '<p class="offer-note">Объявлений пока нет.</p>';

    var pending = state.responses.filter(function (r) { return r.status === 'pending'; });
    var responseRows = pending.map(function (r) {
      var u = getUser(r.userId) || { name: 'Участник' };
      var o = getOffer(r.offerId) || { title: 'объявление' };
      return '<div class="admin-row"><div class="admin-info"><b>' + esc(u.name) + '</b>' +
        '<div class="card-sub">отклик на «' + esc(o.title) + '»</div></div>' +
        '<button class="btn btn-sm btn-ghost" data-action="admin-delete-response" data-id="' +
        esc(r.id) + '">Удалить</button></div>';
    }).join('') || '<p class="offer-note">Ожидающих откликов нет.</p>';

    showModal('Админ-панель',
      '<div class="admin-stats">' +
        '<div class="admin-stat"><b>' + state.users.length + '</b><span>участников</span></div>' +
        '<div class="admin-stat"><b>' + state.offers.length + '</b><span>объявлений</span></div>' +
        '<div class="admin-stat"><b>' + state.responses.length + '</b><span>откликов</span></div>' +
        '<div class="admin-stat"><b>' + state.matches.length + '</b><span>пар</span></div>' +
      '</div>' +
      '<div class="admin-section"><h3>Участники</h3>' + userRows + '</div>' +
      '<div class="admin-section"><h3>Объявления</h3>' + offerRows + '</div>' +
      '<div class="admin-section"><h3>Ожидающие отклики</h3>' + responseRows + '</div>' +
      '<p class="card-sub" style="margin-top:16px">Админ может принимать отклики в любом объявлении и удалять данные.</p>' +
      '<div class="form-actions">' +
        '<button class="btn btn-red" data-action="admin-reset">↺ Сбросить демо-данные</button>' +
        '<button class="btn" data-action="admin-logout">Выйти из админки</button>' +
        '<button class="btn btn-ghost" data-action="close-modal">Закрыть</button>' +
      '</div>');
  }

  function adminDeleteUser(id) {
    if (!getUser(id)) return;
    if (!window.confirm('Удалить участника вместе с его объявлениями и откликами?')) return;
    state.users = state.users.filter(function (u) { return u.id !== id; });
    state.offers = state.offers.filter(function (o) { return o.authorId !== id; });
    state.responses = state.responses.filter(function (r) { return r.userId !== id && getOffer(r.offerId); });
    state.matches = state.matches.filter(function (m) {
      return m.giverId !== id && m.receiverId !== id && getOffer(m.offerId);
    });
    if (state.currentUserId === id) state.currentUserId = state.users.length ? state.users[0].id : null;
    saveState();
    render();
    openAdminPanel();
    toast('Участник удалён');
  }

  function adminDeleteOffer(id) {
    if (!getOffer(id)) return;
    if (!window.confirm('Удалить объявление вместе с откликами и парами?')) return;
    state.offers = state.offers.filter(function (o) { return o.id !== id; });
    state.responses = state.responses.filter(function (r) { return r.offerId !== id; });
    state.matches = state.matches.filter(function (m) { return m.offerId !== id; });
    saveState();
    render();
    openAdminPanel();
    toast('Объявление удалено');
  }

  function adminDeleteResponse(id) {
    var index = state.responses.findIndex(function (r) { return r.id === id && r.status === 'pending'; });
    if (index < 0) return;
    if (!window.confirm('Удалить этот отклик?')) return;
    state.responses.splice(index, 1);
    saveState();
    render();
    openAdminPanel();
    toast('Отклик удалён');
  }

  function resetData(reopenAdmin) {
    if (!window.confirm('Сбросить все данные и вернуть демо-участников?')) return;
    var keepAdmin = ui.isAdmin;
    state = seedState();
    ui = { view: 'home', filter: 'all', editingUserId: null, isAdmin: keepAdmin };
    saveState();
    closeModal();
    render();
    if (reopenAdmin && keepAdmin) openAdminPanel();
    toast('Демо-данные восстановлены 🎄');
  }

  /* ---------- Магия ---------- */

  function showMagic(matches) {
    var root = document.getElementById('magicRoot');
    var pairs = matches.map(function (m, i) {
      var giver = getUser(m.giverId) || { name: 'Участник', emoji: '🎁' };
      var receiver = getUser(m.receiverId) || { name: 'Участник', emoji: '🎁' };
      return '<div class="magic-pair" style="animation-delay:' + (i * 0.18).toFixed(2) + 's">' +
        '<b>' + esc(giver.name) + '</b> ' + esc(giver.emoji) + ' дарит → ' +
        esc(receiver.emoji) + ' <b>' + esc(receiver.name) + '</b>' +
        '<div class="card-sub">Контакты: ' + esc(giver.contact) + ' ⇄ ' + esc(receiver.contact) +
        ' · ' + money(m.price) + '</div></div>';
    }).join('');

    root.innerHTML = '<div class="magic" id="magicOverlay">' +
      '<div class="magic-glow"></div>' +
      '<div class="magic-inner">' +
        '<div class="magic-gifts"><span>🎁</span><span>✨</span><span>🎁</span></div>' +
        '<h2 class="magic-title">Магия случилась!</h2>' +
        '<p class="magic-sub">ВЫ ВЫБРАЛИ ДРУГ ДРУГА · КОНТАКТЫ ОТКРЫТЫ</p>' +
        '<div class="magic-pairs">' + pairs + '</div>' +
        '<button class="btn btn-primary" data-action="close-magic">Забрать контакты →</button>' +
      '</div></div>';

    var overlay = root.querySelector('.magic');
    for (var i = 0; i < 26; i++) {
      var spark = document.createElement('span');
      spark.className = 'spark';
      spark.textContent = i % 2 ? '✨' : '❄️';
      spark.style.left = (10 + Math.random() * 80).toFixed(1) + '%';
      spark.style.top = (25 + Math.random() * 65).toFixed(1) + '%';
      spark.style.setProperty('--x', Math.round((Math.random() - 0.5) * 260) + 'px');
      spark.style.setProperty('--y', (-100 - Math.random() * 180).toFixed(0) + 'px');
      spark.style.setProperty('--duration', (1.8 + Math.random() * 2.2).toFixed(1) + 's');
      spark.style.setProperty('--delay', (Math.random() * 2).toFixed(1) + 's');
      overlay.appendChild(spark);
    }
  }

  function closeMagic() {
    document.getElementById('magicRoot').innerHTML = '';
    ui.view = 'matches';
    render();
  }

  /* ---------- Действия ---------- */

  function respond(offerId) {
    var offer = getOffer(offerId);
    var user = currentUser();
    if (!canRespond(offer, user)) {
      toast('Нельзя откликнуться: слоты заняты, это ваше объявление или вы уже откликнулись');
      return;
    }
    state.responses.push({
      id: uid('r'), offerId: offerId, userId: user.id, status: 'pending', createdAt: Date.now()
    });
    saveState();
    render();
    if (document.querySelector('.modal-backdrop')) openOfferDetail(offerId);
    toast('Отклик отправлен! Автор объявления его увидит 🎅');
  }

  function acceptResponse(responseId) {
    var response = state.responses.find(function (r) { return r.id === responseId; });
    if (!response || response.status !== 'pending') return;
    var offer = getOffer(response.offerId);
    if (!offer || offer.status !== 'open' ||
        (!ui.isAdmin && offer.authorId !== state.currentUserId)) {
      toast(ui.isAdmin ? 'Нельзя принять отклик: объявление закрыто' : 'Принимать отклики может только автор объявления');
      return;
    }
    response.status = 'accepted';

    var all = responsesFor(offer.id);
    var accepted = all.filter(function (r) { return r.status === 'accepted'; });
    var completed = all.length === offer.giftCount && accepted.length === offer.giftCount &&
      matchesFor(offer.id).length === 0;

    var newMatches = [];
    if (completed) {
      newMatches = accepted.map(function (r) {
        return {
          id: uid('m'), offerId: offer.id, giverId: offer.authorId, receiverId: r.userId,
          price: offer.price, createdAt: Date.now()
        };
      });
      state.matches.push.apply(state.matches, newMatches);
      offer.status = 'matched';
    }

    saveState();
    render();
    if (document.querySelector('.modal-backdrop')) openOfferDetail(offer.id);
    if (completed) showMagic(newMatches);
    else toast('Отклик принят ❤️ Осталось принять ' + (offer.giftCount - accepted.length) + ' — и случится магия');
  }

  function cancelResponse(responseId) {
    var index = state.responses.findIndex(function (r) { return r.id === responseId && r.userId === state.currentUserId && r.status === 'pending'; });
    if (index < 0) return;
    var offerId = state.responses[index].offerId;
    state.responses.splice(index, 1);
    saveState();
    render();
    if (document.querySelector('.modal-backdrop')) openOfferDetail(offerId);
    toast('Отклик отозван');
  }

  function copyContact(matchId, field) {
    var match = state.matches.find(function (m) { return m.id === matchId; });
    if (!match) return;
    var user = getUser(field === 'giverContact' ? match.giverId : match.receiverId);
    if (!user) return;
    var text = user.contact || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Контакт скопирован: ' + text); })
        .catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var input = document.createElement('textarea');
    input.value = text;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try { document.execCommand('copy'); toast('Контакт скопирован: ' + text); }
    catch (err) { toast('Не удалось скопировать: ' + text); }
    document.body.removeChild(input);
  }

  /* ---------- Рендер ---------- */

  function render() {
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.nav === ui.view);
    });

    var adminBtn = document.getElementById('adminButton');
    if (adminBtn) {
      adminBtn.textContent = ui.isAdmin ? '👑 Админ' : '🔒 Админ';
      adminBtn.classList.toggle('btn-primary', ui.isAdmin);
      adminBtn.classList.toggle('btn-ghost', !ui.isAdmin);
    }

    var viewFn = views[ui.view] || views.home;
    var app = document.getElementById('app');
    app.innerHTML = viewFn();
  }

  function navigate(view) {
    ui.view = view;
    ui.editingUserId = null;
    closeModal();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- События ---------- */

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) {
      if (e.target.classList && e.target.classList.contains('modal-backdrop')) closeModal();
      return;
    }
    var action = el.dataset.action;
    var id = el.dataset.id;

    if (action === 'navigate') navigate(el.dataset.view);
    else if (action === 'create-offer') openCreateOffer();
    else if (action === 'open-offer') openOfferDetail(id);
    else if (action === 'open-person') openPersonDetail(id);
    else if (action === 'respond') respond(id);
    else if (action === 'accept') acceptResponse(id);
    else if (action === 'cancel-response') cancelResponse(id);
    else if (action === 'copy-contact') copyContact(id, el.dataset.field);
    else if (action === 'filter') { ui.filter = el.dataset.filter; render(); }
    else if (action === 'close-modal') closeModal();
    else if (action === 'close-magic') closeMagic();
    else if (action === 'go-register') { ui.editingUserId = null; openRegisterModal(null); }
    else if (action === 'edit-profile') { ui.editingUserId = state.currentUserId; openRegisterModal(state.currentUserId); }
    else if (action === 'admin') { if (ui.isAdmin) openAdminPanel(); else openAdminLogin(); }
    else if (action === 'admin-logout') {
      ui.isAdmin = false;
      writeAdminFlag(false);
      closeModal();
      render();
      toast('Вы вышли из админки');
    }
    else if (action === 'admin-delete-user') adminDeleteUser(id);
    else if (action === 'admin-delete-offer') adminDeleteOffer(id);
    else if (action === 'admin-delete-response') adminDeleteResponse(id);
    else if (action === 'admin-reset') resetData(true);
    else if (action === 'toggle-color') {
      var colorInput = document.getElementById('selectedColors');
      var colors = colorInput.value.split(',').filter(Boolean);
      var color = el.dataset.color;
      var idx = colors.indexOf(color);
      if (idx >= 0) colors.splice(idx, 1); else colors.push(color);
      colorInput.value = colors.join(',');
      el.classList.toggle('selected');
    } else if (action === 'toggle-emoji') {
      document.querySelectorAll('.emoji-option').forEach(function (b) { b.classList.remove('selected'); });
      el.classList.add('selected');
      document.getElementById('selectedEmoji').value = el.dataset.emoji;
    } else if (action === 'reset-data') resetData(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (document.getElementById('magicOverlay')) closeMagic();
    else closeModal();
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'giftCount') {
      var n = Math.max(1, Math.min(10, Number(e.target.value) || 1));
      var hint = document.getElementById('slotHint');
      if (hint) hint.textContent = n;
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;

    if (form.id === 'adminLoginForm') {
      e.preventDefault();
      var password = String(new FormData(form).get('password') || '');
      var errorBox = document.getElementById('adminError');
      if (password !== ADMIN_PASSWORD) {
        if (errorBox) { errorBox.textContent = 'Неверный пароль'; errorBox.hidden = false; }
        var input = form.elements.password;
        input.classList.add('invalid');
        input.focus();
        input.select();
        toast('Неверный пароль');
        return;
      }
      ui.isAdmin = true;
      writeAdminFlag(true);
      render();
      openAdminPanel();
      toast('Админ-доступ открыт 👑');
      return;
    }

    if (form.id === 'offerForm') {
      e.preventDefault();
      var fd = new FormData(form);
      var giftCount = Math.max(1, Math.min(10, Number(fd.get('giftCount')) || 1));
      var price = Number(fd.get('price'));
      var title = String(fd.get('title') || '').trim();
      if (!title || !price || price <= 0) {
        toast('Заполните название и стоимость подарка');
        return;
      }
      state.offers.push({
        id: uid('o'), authorId: state.currentUserId, title: title,
        giftCount: giftCount, price: price, status: 'open',
        note: String(fd.get('note') || '').trim(), createdAt: Date.now()
      });
      saveState();
      closeModal();
      ui.filter = 'all';
      navigate('offers');
      toast('Объявление опубликовано! Нужно ' + giftCount + ' ' +
        plural(giftCount, 'отклик', 'отклика', 'откликов') + ' 🎁');
      return;
    }

    if (form.id === 'registerForm') {
      e.preventDefault();
      var fd = new FormData(form);
      var errorBox = document.getElementById('formError');
      var fields = [
        ['name', 'Имя'], ['contact', 'Контакт'], ['hobby', 'Хобби'],
        ['activity', 'Деятельность'], ['character', 'Характер'], ['about', 'О себе']
      ];
      function fail(message, fieldName) {
        if (errorBox) { errorBox.textContent = message; errorBox.hidden = false; }
        toast(message);
        if (fieldName && form.elements[fieldName]) form.elements[fieldName].focus();
      }
      if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }

      var invalid = null;
      fields.forEach(function (pair) {
        var el = form.elements[pair[0]];
        if (!el) return;
        var value = String(el.value || '').trim();
        el.classList.toggle('invalid', !value);
        if (!value && !invalid) invalid = { name: pair[1], field: pair[0] };
      });
      if (invalid) return fail('Заполните поле: ' + invalid.name, invalid.field);

      var colors = String(fd.get('colors') || '').split(',').filter(Boolean);
      if (!colors.length) return fail('Выберите хотя бы один цвет в цветовой гамме');

      var data = {
        name: String(fd.get('name') || '').trim(),
        contact: String(fd.get('contact') || '').trim(),
        emoji: String(fd.get('emoji') || '🎁'),
        colors: colors,
        hobby: String(fd.get('hobby') || '').trim(),
        activity: String(fd.get('activity') || '').trim(),
        character: String(fd.get('character') || '').trim(),
        about: String(fd.get('about') || '').trim()
      };
      var editingId = String(fd.get('editingId') || '');
      if (editingId && getUser(editingId)) {
        var user = getUser(editingId);
        Object.keys(data).forEach(function (key) { user[key] = data[key]; });
        toast('Профиль обновлён ✨');
      } else {
        data.id = uid('u');
        state.users.push(data);
        state.currentUserId = data.id;
        toast('Добро пожаловать, ' + data.name + '! 🎄');
      }
      saveState();
      ui.editingUserId = null;
      closeModal();
      ui.view = 'profile';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  /* ---------- Старт ---------- */

  function initSnow() {
    var snow = document.getElementById('snow');
    var symbols = ['❄', '❅', '❆', '•'];
    var html = '';
    for (var i = 0; i < 46; i++) {
      var size = 8 + Math.random() * 16;
      html += '<span class="snowflake" style="left:' + (Math.random() * 100).toFixed(2) +
        '%;--size:' + size.toFixed(1) + 'px;--duration:' + (8 + Math.random() * 12).toFixed(1) +
        's;--delay:' + (-Math.random() * 16).toFixed(1) + 's;--drift:' +
        Math.round((Math.random() - 0.5) * 140) + 'px">' + symbols[i % symbols.length] + '</span>';
    }
    snow.innerHTML = html;
  }

  initSnow();
  render();
})();

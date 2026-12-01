// Due lati · seduti al tavolo dal browser.
// Si collega al ripetitore (config.js) con il codice del QR, riceve la carta di chi conduce e
// manda nome e voti con gli stessi messaggi dell'app (TableUplink: {"hello":…}, {"vote":…}).
(function () {
  'use strict';

  const lang = (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
  document.documentElement.lang = lang;

  const T = {
    it: {
      seatTitle: 'Siediti al tavolo', seatText: 'Vedrai ogni carta sul tuo telefono e potrai votare. Non serve scaricare niente.',
      codeLabel: 'Codice del tavolo', nameLabel: 'Come ti chiami?', seatButton: 'Siediti',
      waiting: 'Seduto. Aspetta che chi conduce peschi una carta.', connecting: 'Mi collego al tavolo…',
      promo: 'Ti piace? Con Due lati le carte che salvi restano tue, gratis.', promoLink: 'Scarica',
      levels: ['Leggero', 'Personale', 'Profondo'], backText: 'Aspetta che giri la carta',
      of: (a, b) => `${a} / ${b}`, voteWho: 'Il tuo voto', voteTruth: 'Vero o inventato?',
      voted: (n, m) => `Hanno votato ${n} su ${m}. Il risultato lo svela chi conduce.`,
      revealed: 'Risultato', answer: (a) => `Risposta: ${a}`,
      closedTitle: 'Bella serata', closedText: 'Chi conduceva ha chiuso il tavolo.',
      missingTitle: 'Tavolo non trovato', missingText: 'Controlla il codice o chiedi a chi conduce di riaprire il tavolo.',
      fullTitle: 'Tavolo pieno', fullText: 'Ci sono già tutti i posti occupati.',
      offlineTitle: 'Non ancora disponibile', offlineText: 'Il gioco dal browser non è ancora attivo. Apri Due lati sullo stesso Wi‑Fi di chi conduce.',
      lost: 'Collegamento perso, riprovo…', tableOf: (n) => n || 'Tavolo',
    },
    en: {
      seatTitle: 'Join the table', seatText: 'You will see every card on your phone and vote from it. Nothing to download.',
      codeLabel: 'Table code', nameLabel: 'What is your name?', seatButton: 'Join',
      waiting: 'You are in. Wait for the host to draw a card.', connecting: 'Connecting to the table…',
      promo: 'Enjoying it? With Two Sides the cards you save stay yours, for free.', promoLink: 'Get it',
      levels: ['Light', 'Personal', 'Deep'], backText: 'Wait for the card to be turned',
      of: (a, b) => `${a} / ${b}`, voteWho: 'Your vote', voteTruth: 'True or made up?',
      voted: (n, m) => `${n} of ${m} have voted. The host reveals the result.`,
      revealed: 'Result', answer: (a) => `Answer: ${a}`,
      closedTitle: 'Great evening', closedText: 'The host closed the table.',
      missingTitle: 'Table not found', missingText: 'Check the code or ask the host to open the table again.',
      fullTitle: 'Table full', fullText: 'All seats are taken.',
      offlineTitle: 'Not available yet', offlineText: 'Playing in the browser is not active yet. Open Two Sides on the same Wi‑Fi as the host.',
      lost: 'Connection lost, retrying…', tableOf: (n) => n || 'Table',
    },
  }[lang];

  const DECK_COLORS = {
    'primo-appuntamento': '#c63c30', coppie: '#7a1e3a', amici: '#22704e', viaggio: '#2753a3',
    mie: '#4e4a7e', feste: '#9a6512', chi: '#16707a',
  };

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Solo in prova sul proprio computer si può puntare a un altro ripetitore (?relay=…).
  const relay = ((local && params.get('relay')) || window.DUELATI_RELAY || '').replace(/\/$/, '');
  let code = (params.get('t') || '').toUpperCase();
  const tableName = params.get('n') || '';
  const CODE = /^[A-HJ-NP-Z2-9]{6}$/;

  let socket = null;
  let myName = '';
  let attempts = 0;
  let finished = false;
  let current = null;
  const myVotes = {};

  document.querySelectorAll('[data-i18n]').forEach((el) => { if (typeof T[el.dataset.i18n] === 'string') el.textContent = T[el.dataset.i18n]; });
  $('tableName').textContent = T.tableOf(tableName);

  function show(id) {
    ['seat', 'waiting', 'play', 'end'].forEach((s) => { $(s).hidden = s !== id; });
  }

  function end(title, text) {
    finished = true;
    $('endTitle').textContent = title;
    $('endText').textContent = text;
    show('end');
  }

  function storedName() {
    try { return localStorage.getItem('duelati.nome') || ''; } catch { return ''; }
  }

  function storeName(name) {
    try { localStorage.setItem('duelati.nome', name); } catch {}
  }

  // MARK: Sedersi

  function askSeat() {
    $('name').value = storedName();
    const needsCode = !CODE.test(code);
    $('code').hidden = !needsCode;
    $('codeLabel').hidden = !needsCode;
    $('code').required = needsCode;
    show('seat');
    (needsCode ? $('code') : $('name')).focus();
  }

  $('seatForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!CODE.test(code)) {
      const typed = $('code').value.trim().toUpperCase();
      if (!CODE.test(typed)) { $('code').focus(); return; }
      code = typed;
    }
    myName = $('name').value.trim().slice(0, 24);
    storeName(myName);
    $('me').textContent = myName;
    connect();
  });

  // MARK: Collegamento

  function connect() {
    if (!relay) { end(T.offlineTitle, T.offlineText); return; }
    $('waitingText').textContent = attempts ? T.lost : T.connecting;
    if (!current) show('waiting');
    const url = relay.replace(/^http/, 'ws') + '/t/' + code + '?role=guest';
    let opened = false;
    socket = new WebSocket(url);
    socket.addEventListener('open', () => {
      opened = true;
      attempts = 0;
      socket.send(JSON.stringify({ hello: { name: myName } }));
      if (!current) $('waitingText').textContent = T.waiting;
    });
    socket.addEventListener('message', (event) => {
      try { render(JSON.parse(event.data)); } catch {}
    });
    socket.addEventListener('close', (event) => {
      if (finished) return;
      if (event.code === 4001) { end(T.closedTitle, T.closedText); return; }
      // Rifiutato prima di aprirsi: il tavolo non c'è (o è pieno, ma da qui non si distingue).
      if (!opened && attempts === 0 && !current) { end(T.missingTitle, T.missingText); return; }
      attempts += 1;
      if (current) $('voteStatus').textContent = T.lost;
      setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(attempts, 5)));
    });
  }

  // MARK: La carta

  function render(message) {
    if (!message || !message.question) return;
    current = message;
    const color = DECK_COLORS[message.deckID] || '#c63c30';
    document.documentElement.style.setProperty('--deck', color);
    const q = message.question;
    const level = Math.max(1, Math.min(3, q.level || 1));
    const title = (message.deckTitle && (message.deckTitle[lang] || message.deckTitle.it)) || '';
    $('deckLine').textContent = `${title} · ${T.of(message.position, message.total)}`;
    $('pips').innerHTML = '';
    for (let i = 1; i <= 3; i += 1) {
      const pip = document.createElement('i');
      if (i <= level) pip.className = 'on';
      $('pips').appendChild(pip);
    }
    $('back').hidden = message.flipped;
    $('face').hidden = !message.flipped;
    $('backText').textContent = `${T.levels[level - 1]} · ${T.backText}`;
    $('cardCode').textContent = q.id.toUpperCase().replace('-', '·');
    $('question').textContent = (q.text && (q.text[lang] || q.text.it)) || '';
    $('levelName').textContent = T.levels[level - 1];
    renderVote(message);
    show('play');
  }

  function renderVote(message) {
    const vote = message.vote;
    const box = $('vote');
    if (!vote || !message.flipped) { box.hidden = true; return; }
    box.hidden = false;
    const choices = vote.options || vote.players || [];
    const ballots = vote.ballots || {};
    const counts = {};
    Object.values(ballots).forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
    const top = Math.max(0, ...Object.values(counts));
    const mine = myVotes[message.question.id];
    $('voteTitle').textContent = vote.revealed ? T.revealed : (vote.options ? T.voteTruth : T.voteWho);
    const list = $('choices');
    list.innerHTML = '';
    choices.forEach((choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      const name = document.createElement('span');
      name.textContent = choice;
      button.appendChild(name);
      if (vote.revealed) {
        const count = document.createElement('span');
        count.className = 'count';
        count.textContent = String(counts[choice] || 0);
        button.appendChild(count);
        if ((vote.answer && choice === vote.answer) || (!vote.answer && top > 0 && counts[choice] === top)) button.classList.add('win');
        button.disabled = true;
      } else {
        button.addEventListener('click', () => {
          myVotes[message.question.id] = choice;
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ vote: { questionID: message.question.id, choice } }));
          }
          renderVote(current);
        });
      }
      button.setAttribute('aria-pressed', String(choice === mine));
      list.appendChild(button);
    });
    const voters = vote.players ? vote.players.length : 0;
    $('voteStatus').textContent = vote.revealed
      ? (vote.answer ? T.answer(vote.answer) : '')
      : T.voted(Object.keys(ballots).length, voters);
  }

  askSeat();
})();

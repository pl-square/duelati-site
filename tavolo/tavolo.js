// Due lati · seduti al tavolo dal browser.
// Si collega al ripetitore (config.js) con il codice del QR, riceve la carta di chi conduce e
// manda nome e voti con gli stessi messaggi dell'app (TableUplink: {"hello":…}, {"vote":…}).
// Tutto il testo entra con textContent: niente HTML da chi conduce o dagli altri ospiti.
(function () {
  'use strict';

  const lang = (navigator.language || 'it').toLowerCase().startsWith('it') ? 'it' : 'en';
  document.documentElement.lang = lang;

  const T = {
    it: {
      seatText: 'Vedrai ogni carta sul tuo telefono e voterai da qui. Niente da scaricare.',
      codeLabel: 'Codice del tavolo', nameLabel: 'Come ti chiami?', nameHint: 'Serve per i voti. Resta su questo telefono.',
      seatButton: 'Siediti', waitingTitle: 'Sei al tavolo',
      invitedBy: (h) => `${h} ti ha invitato a`, invited: 'Sei invitato a', table: 'Tavolo',
      waiting: (h) => `${h || 'Chi conduce'} sta per pescare la prima carta. Appoggia il telefono e goditi la serata.`,
      connecting: 'Mi collego al tavolo…', lost: 'Collegamento perso, riprovo…',
      levels: ['Leggero', 'Personale', 'Profondo'],
      backText: (l, h) => `${l} · ${h || 'chi conduce'} la sta per girare`,
      voteWho: 'Il tuo voto', voteTruth: 'Vero o inventato?', result: 'Risultato', top: 'Più votato',
      voted: (n, m) => `${n} di ${m} hanno votato`, votes: (n) => (n === 1 ? '1 voto' : `${n} voti`),
      answer: (a) => `Risposta: ${a}`,
      yourTurn: 'Tocca a te', yourTurnText: 'Quando la giri, la vedono tutti al tavolo. Leggila ad alta voce e rispondi tu.',
      flipButton: 'Gira la carta', othersTurn: (n) => `Tocca a ${n}`, othersTurnText: 'La carta si gira dal suo telefono.',
      backMine: (l) => `${l} · tocca a te girarla`, backOther: (l, n) => `${l} · tocca a ${n}`,
      secretHold: 'Tieni premuto per il segreto', secretTrue: 'Racconta la verità', secretInvent: 'Inventa la risposta',
      closedTitle: 'Bella serata', closedText: (h) => `${h || 'Chi conduceva'} ha chiuso il tavolo.`,
      missingTitle: 'Tavolo non trovato', missingText: 'Il tavolo è già chiuso, o il codice non è giusto. Chiedi a chi conduce di mostrarti di nuovo il QR.',
      offlineTitle: 'Non ancora disponibile', offlineText: 'Il gioco dal browser non è ancora attivo.',
      statCards: 'carte', statDeep: 'profonde', statTime: 'insieme',
      inviteTitle: 'Portati il tavolo a casa', inviteSub: 'Due lati è gratis su iPhone',
      inviteText: 'Salva le carte che ti sono piaciute e conduci tu la prossima serata.', inviteButton: 'Scarica su App Store',
      minutes: (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`),
    },
    en: {
      seatText: 'You will see every card on your phone and vote from here. Nothing to download.',
      codeLabel: 'Table code', nameLabel: 'What is your name?', nameHint: 'Used for votes. It stays on this phone.',
      seatButton: 'Join', waitingTitle: 'You are at the table',
      invitedBy: (h) => `${h} invited you to`, invited: 'You are invited to', table: 'Table',
      waiting: (h) => `${h || 'The host'} is about to draw the first card. Put the phone down and enjoy the evening.`,
      connecting: 'Connecting to the table…', lost: 'Connection lost, retrying…',
      levels: ['Light', 'Personal', 'Deep'],
      backText: (l, h) => `${l} · ${h || 'the host'} is about to turn it`,
      voteWho: 'Your vote', voteTruth: 'True or made up?', result: 'Result', top: 'Most votes',
      voted: (n, m) => `${n} of ${m} have voted`, votes: (n) => (n === 1 ? '1 vote' : `${n} votes`),
      answer: (a) => `Answer: ${a}`,
      yourTurn: 'Your turn', yourTurnText: 'When you turn it, everyone at the table sees it. Read it aloud and answer.',
      flipButton: 'Turn the card', othersTurn: (n) => `${n}'s turn`, othersTurnText: 'The card is turned from their phone.',
      backMine: (l) => `${l} · your turn to turn it`, backOther: (l, n) => `${l} · ${n}'s turn`,
      secretHold: 'Hold for the secret', secretTrue: 'Tell the truth', secretInvent: 'Make up the answer',
      closedTitle: 'Great evening', closedText: (h) => `${h || 'The host'} closed the table.`,
      missingTitle: 'Table not found', missingText: 'The table is already closed, or the code is wrong. Ask the host to show the QR code again.',
      offlineTitle: 'Not available yet', offlineText: 'Playing in the browser is not active yet.',
      statCards: 'cards', statDeep: 'deep', statTime: 'together',
      inviteTitle: 'Take the table home', inviteSub: 'Two Sides is free on iPhone',
      inviteText: 'Save the cards you liked and host the next evening yourself.', inviteButton: 'Download on the App Store',
      minutes: (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`),
    },
  }[lang];

  const DECKS = {
    'primo-appuntamento': '--deck-primo', coppie: '--deck-coppie', amici: '--deck-amici', viaggio: '--deck-viaggio',
    mie: '--deck-mie', feste: '--deck-feste', chi: '--deck-chi',
  };

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Solo in prova sul proprio computer si può puntare a un altro ripetitore (?relay=…).
  const relay = ((local && params.get('relay')) || window.DUELATI_RELAY || '').replace(/\/$/, '');
  const CODE = /^[A-HJ-NP-Z2-9]{6}$/;
  let code = (params.get('t') || '').toUpperCase();
  const tableName = (params.get('n') || '').slice(0, 30) || T.table;
  const host = (params.get('h') || '').slice(0, 24);

  let socket = null;
  let myName = '';
  let attempts = 0;
  let finished = false;
  let current = null;
  let seatedAt = null;
  const myVotes = {};
  const played = new Set();
  let deep = 0;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (typeof T[el.dataset.i18n] === 'string') el.textContent = T[el.dataset.i18n];
  });
  $('barTitle').textContent = tableName;
  $('tableName').textContent = tableName;
  $('invitedBy').textContent = host ? T.invitedBy(host) : T.invited;

  function show(id) {
    ['seat', 'waiting', 'play', 'end'].forEach((s) => { $(s).hidden = s !== id; });
  }

  function end(title, text, withStats) {
    finished = true;
    $('endTitle').textContent = title;
    $('endText').textContent = text;
    $('stats').hidden = !withStats || played.size === 0;
    if (withStats) {
      $('statCards').textContent = String(played.size);
      $('statDeep').textContent = String(deep);
      $('statTime').textContent = T.minutes(Math.max(1, Math.round((Date.now() - (seatedAt || Date.now())) / 60000)));
    }
    show('end');
  }

  function stored(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } }
  function store(key, value) { try { localStorage.setItem(key, value); } catch {} }

  // MARK: Sedersi

  function askSeat() {
    $('name').value = stored('duelati.nome');
    const needsCode = !CODE.test(code);
    $('code').hidden = !needsCode;
    $('codeLabel').hidden = !needsCode;
    $('code').required = needsCode;
    show('seat');
  }

  $('seatForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!CODE.test(code)) {
      const typed = $('code').value.trim().toUpperCase();
      if (!CODE.test(typed)) { $('code').focus(); return; }
      code = typed;
    }
    myName = $('name').value.trim().slice(0, 24);
    store('duelati.nome', myName);
    $('me').textContent = myName;
    $('me').hidden = !myName;
    $('waitingText').textContent = T.connecting;
    show('waiting');
    connect();
  });

  // MARK: Collegamento

  function connect() {
    if (!relay) { end(T.offlineTitle, T.offlineText, false); return; }
    let opened = false;
    socket = new WebSocket(relay.replace(/^http/, 'ws') + '/t/' + code + '?role=guest');
    socket.addEventListener('open', () => {
      opened = true;
      attempts = 0;
      if (!seatedAt) seatedAt = Date.now();
      $('connection').hidden = true;
      socket.send(JSON.stringify({ hello: { name: myName } }));
      if (!current) $('waitingText').textContent = T.waiting(host);
    });
    socket.addEventListener('message', (event) => {
      try { render(JSON.parse(event.data)); } catch {}
    });
    socket.addEventListener('close', (event) => {
      if (finished) return;
      if (event.code === 4001) { end(T.closedTitle, T.closedText(host), true); return; }
      // Rifiutato prima di aprirsi, al primo tentativo: il tavolo non c'è.
      if (!opened && attempts === 0 && !current) { end(T.missingTitle, T.missingText, false); return; }
      attempts += 1;
      $('connection').textContent = T.lost;
      $('connection').hidden = !current;
      if (!current) $('waitingText').textContent = T.lost;
      setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(attempts, 5)));
    });
  }

  // MARK: La carta

  function render(message) {
    if (!message || !message.question || typeof message.question.id !== 'string') return;
    const q = message.question;
    const isNew = !current || current.question.id !== q.id;
    const wasTurned = current && !isNew && current.flipped;
    current = message;

    document.documentElement.style.setProperty('--deck', `var(${DECKS[message.deckID] || '--deck-primo'})`);
    const level = Math.max(1, Math.min(3, Number(q.level) || 1));
    const title = (message.deckTitle && (message.deckTitle[lang] || message.deckTitle.it)) || '';
    $('deckLine').textContent = `${title} · ${message.position} / ${message.total}`;
    [$('pips'), $('backPips')].forEach((pips) => {
      Array.from(pips.children).forEach((pip, i) => pip.classList.toggle('on', i < level));
    });
    const turn = typeof message.turn === 'string' ? message.turn.slice(0, 40) : '';
    const mine = !!turn && !!myName && turn.trim().toLowerCase() === myName.trim().toLowerCase();
    $('backText').textContent = !turn ? T.backText(T.levels[level - 1], host)
      : mine ? T.backMine(T.levels[level - 1]) : T.backOther(T.levels[level - 1], turn);
    $('cardCode').textContent = q.id.toUpperCase().replace('-', '·');
    $('question').textContent = (q.text && (q.text[lang] || q.text.it)) || '';
    $('levelName').textContent = T.levels[level - 1];

    // Una carta nuova arriva coperta senza animazione; girarla davanti agli ospiti la fa ruotare.
    const flip = $('flip');
    if (isNew) {
      flip.classList.add('instant');
      flip.classList.toggle('turned', !!message.flipped);
      void flip.offsetWidth;
      flip.classList.remove('instant');
    } else if (message.flipped !== wasTurned) {
      flip.classList.toggle('turned', !!message.flipped);
    }
    if (message.flipped && !played.has(q.id)) {
      played.add(q.id);
      if (level === 3) deep += 1;
    }
    // Coperta: lo schermo letto vede solo il dorso; girata: solo la domanda (aria-live).
    $('cardFace').setAttribute('aria-hidden', message.flipped ? 'false' : 'true');
    $('cardBack').setAttribute('aria-hidden', message.flipped ? 'true' : 'false');
    $('cardBack').setAttribute('aria-label', $('backText').textContent);
    renderTurn(message, turn, mine);
    renderVote(message);
    show('play');
  }

  // Chi è di turno gira la carta da qui (anche toccandola); gli altri vedono a chi tocca.
  function renderTurn(message, turn, mine) {
    const box = $('turn');
    box.hidden = !turn || !!message.flipped;
    if (!box.hidden) {
      $('turnTitle').textContent = mine ? T.yourTurn : T.othersTurn(turn);
      $('turnText').textContent = mine ? T.yourTurnText : T.othersTurnText;
      $('flipButton').textContent = T.flipButton;
      $('flipButton').hidden = !mine;
    }
    const secret = $('secret');
    secret.hidden = !(mine && message.flipped && typeof message.invent === 'boolean');
    secret.classList.remove('peek');
    secret.textContent = T.secretHold;
  }

  function sendFlip() {
    if (!current || current.flipped || !socket || socket.readyState !== 1) return;
    const turn = typeof current.turn === 'string' ? current.turn.trim().toLowerCase() : '';
    if (!turn || turn !== myName.trim().toLowerCase()) return;
    socket.send(JSON.stringify({ flip: { questionID: current.question.id } }));
  }
  $('flipButton').addEventListener('click', sendFlip);
  $('flip').addEventListener('click', sendFlip);

  // Il segreto si vede solo finché si tiene premuto.
  const secretButton = $('secret');
  const peek = (on) => {
    if (!current) return;
    secretButton.classList.toggle('peek', on);
    secretButton.textContent = on ? (current.invent ? T.secretInvent : T.secretTrue) : T.secretHold;
  };
  secretButton.addEventListener('pointerdown', (e) => { e.preventDefault(); peek(true); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => secretButton.addEventListener(type, () => peek(false)));
  secretButton.addEventListener('contextmenu', (e) => e.preventDefault());

  function renderVote(message) {
    const vote = message.vote;
    const box = $('vote');
    const voting = !!vote && !!message.flipped;
    $('play').classList.toggle('voting', voting);
    if (!voting) { box.hidden = true; return; }
    box.hidden = false;
    const choices = (vote.options || vote.players || []).slice(0, 20);
    const ballots = vote.ballots || {};
    const counts = {};
    Object.values(ballots).forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
    const total = Object.keys(ballots).length;
    const top = Math.max(0, ...Object.values(counts));
    const mine = myVotes[message.question.id];
    $('voteTitle').textContent = vote.revealed ? T.result : (vote.options ? T.voteTruth : T.voteWho);
    $('voteStatus').textContent = vote.revealed
      ? (vote.answer ? T.answer(vote.answer) : T.votes(total))
      : T.voted(total, (vote.players || []).length);

    const list = $('choices');
    list.textContent = '';
    choices.forEach((choice) => {
      const n = counts[choice] || 0;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'row';
      const fill = document.createElement('span');
      fill.className = 'fill';
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.textContent = String(choice).trim().charAt(0).toUpperCase();
      const who = document.createElement('span');
      who.className = 'who';
      const right = document.createElement('span');
      right.className = 'right';
      const winner = vote.revealed && ((vote.answer && choice === vote.answer) || (!vote.answer && top > 0 && n === top));
      who.textContent = String(choice);
      if (winner && !vote.answer) {
        const tag = document.createElement('span');
        tag.className = 'top';
        tag.textContent = ` · ${T.top}`;
        who.appendChild(tag);
      }
      if (vote.revealed) {
        right.textContent = String(n);
        fill.style.width = `${total ? Math.round((n / total) * 100) : 0}%`;
        row.disabled = true;
        if (winner) row.classList.add('win');
        row.setAttribute('aria-pressed', 'false');
      } else {
        right.textContent = choice === mine ? '✓' : '';
        row.setAttribute('aria-pressed', String(choice === mine));
        row.addEventListener('click', () => {
          myVotes[message.question.id] = choice;
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ vote: { questionID: message.question.id, choice } }));
          }
          if (navigator.vibrate) navigator.vibrate(10);
          renderVote(current);
        });
      }
      row.append(fill, avatar, who, right);
      list.appendChild(row);
    });
  }

  askSeat();
})();

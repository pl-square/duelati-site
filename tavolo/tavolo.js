// Due lati · seduti al tavolo dal browser.
// Si collega al ripetitore (config.js) con il codice del QR, riceve la carta di chi conduce e
// manda nome, voti e le azioni del turno con gli stessi messaggi dell'app (TableUplink: {"hello":…}, {"vote":…},
// {"flip"|"pass"|"next"|"echo"|"modifier"|"reveal":{"questionID":…}}).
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
      shareButton: 'Mandala a chi ha un iPhone', shareText: 'Due lati: carte-domande per parlare dal vivo. Gratis su iPhone.',
      footLink: 'Hai un iPhone? Scarica Due lati',
      minutes: (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`),
      pass: (n) => `Passo · ${n}`, echoButton: 'Anche tu', ruleButton: 'Regola', next: 'Prossima', nextTo: (n) => `A ${n}`,
      reveal: 'Mostra il risultato', votesTitle: 'Voti',
      echoBanner: "Anche tu: ora risponde chi l'ha chiesta", rule: (r) => `Regola: ${r}`,
      fullTitle: 'Tavolo pieno', fullText: 'Al tavolo non c\'è più posto. Chiedi a chi conduce di liberarne uno.',
      busy: 'Troppi tentativi di fila. Riprovo tra poco…', cantConnect: 'Non riesco a collegarmi. Controlla la connessione, riprovo…',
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
      shareButton: 'Send it to someone with an iPhone', shareText: 'Two Sides: question cards for real conversations. Free on iPhone.',
      footLink: 'Got an iPhone? Get Two Sides',
      minutes: (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`),
      pass: (n) => `Pass · ${n}`, echoButton: 'You too', ruleButton: 'Rule', next: 'Next', nextTo: (n) => `To ${n}`,
      reveal: 'Show the result', votesTitle: 'Votes',
      echoBanner: 'You too: now the person who asked it answers', rule: (r) => `Rule: ${r}`,
      fullTitle: 'Table full', fullText: 'There is no room left at the table. Ask the host to free a seat.',
      busy: 'Too many attempts in a row. Trying again shortly…', cantConnect: 'Cannot connect. Check your connection, retrying…',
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
    $('foot').hidden = id === 'play' || id === 'end';
  }

  // «Mandala a chi ha un iPhone»: foglio di condivisione del sistema, dove c'è (il link è quello dell'App Store).
  const SHARE_URL = 'https://apps.apple.com/app/apple-store/id6840751661?pt=129895001&ct=tavolo-invia&mt=8';
  if (typeof navigator.share === 'function') {
    $('shareButton').hidden = false;
    $('shareButton').addEventListener('click', () => {
      Promise.resolve(navigator.share({ title: 'Due lati', text: T.shareText, url: SHARE_URL })).catch(() => {});
    });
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

  // Un numero a caso, solo su questo telefono: chi si ricollega ritrova il suo posto invece di sedersi due volte.
  const CLIENT_ID = (() => {
    let id = stored('duelati.id');
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      store('duelati.id', id);
    }
    return id;
  })();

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
    joined = true;
    connect();
  });

  // MARK: Collegamento

  const HEARTBEAT_MS = 20000;
  const STALE_MS = 55000;
  let retryTimer = null;
  let pingTimer = null;
  let lastHeard = 0;
  let gotPong = false;
  let joined = false;
  let pendingVote = null;
  let myAssigned = '';

  function showStatus(text) {
    $('connection').textContent = text;
    $('connection').hidden = !current;
    if (!current) $('waitingText').textContent = text;
  }

  function sendJson(obj) {
    if (!socket || socket.readyState !== 1) return false;
    try { socket.send(JSON.stringify(obj)); return true; } catch { return false; }
  }

  function stopHeartbeat() { clearInterval(pingTimer); pingTimer = null; }

  // Un colpetto ogni 20 secondi: il ripetitore risponde "pong", e se tace a lungo il collegamento è morto.
  function startHeartbeat() {
    stopHeartbeat();
    pingTimer = setInterval(() => {
      const ws = socket;
      if (!ws || ws.readyState !== 1) return;
      if (gotPong && Date.now() - lastHeard > STALE_MS) { dropSocket(); showStatus(T.lost); connect(); return; }
      try { ws.send('ping'); } catch {}
    }, HEARTBEAT_MS);
  }

  // Chiude il collegamento senza che il suo "close" faccia ripartire altro.
  function dropSocket() {
    const ws = socket;
    socket = null;
    stopHeartbeat();
    if (ws) { try { ws.close(); } catch {} }
  }

  function scheduleRetry(ms) {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, ms);
  }

  function connect() {
    if (finished) return;
    if (!relay) { end(T.offlineTitle, T.offlineText, false); return; }
    clearTimeout(retryTimer);
    retryTimer = null;
    if (socket && socket.readyState <= 1) return;
    let opened = false;
    let ws;
    try { ws = new WebSocket(relay.replace(/^http/, 'ws') + '/t/' + code + '?role=guest'); } catch { handleClose(1006, false); return; }
    socket = ws;
    ws.addEventListener('open', () => {
      if (ws !== socket) return;
      opened = true;
      attempts = 0;
      lastHeard = Date.now();
      if (!seatedAt) seatedAt = Date.now();
      $('connection').hidden = true;
      // Il numero (solo su questo telefono) fa riconoscere chi si ricollega: niente "Anna 2" fantasma.
      sendJson({ hello: { name: myName, id: CLIENT_ID } });
      if (pendingVote && current && current.question.id === pendingVote.questionID) sendJson({ vote: pendingVote });
      pendingVote = null;
      if (!current) $('waitingText').textContent = T.waiting(host);
      startHeartbeat();
    });
    ws.addEventListener('message', (event) => {
      if (ws !== socket) return;
      lastHeard = Date.now();
      if (event.data === 'pong') { gotPong = true; return; }
      try { render(JSON.parse(event.data)); } catch {}
    });
    ws.addEventListener('close', (event) => {
      if (ws !== socket) return;
      socket = null;
      stopHeartbeat();
      handleClose(event.code, opened);
    });
  }

  // Il ripetitore accetta il collegamento e poi lo chiude con un codice che dice perché:
  // 4001 tavolo chiuso, 4004 tavolo che non c'è, 4029 troppi tentativi, 4030 tavolo pieno.
  function handleClose(code, opened) {
    if (finished) return;
    if (code === 4001) { end(T.closedTitle, T.closedText(host), true); return; }
    if (code === 4004) {
      if (current) end(T.closedTitle, T.closedText(host), true); else end(T.missingTitle, T.missingText, false);
      return;
    }
    if (code === 4030) { end(T.fullTitle, T.fullText, false); return; }
    attempts += 1;
    if (code === 4029) {
      showStatus(T.busy);
      scheduleRetry(15000);
      return;
    }
    showStatus(opened || current ? T.lost : T.cantConnect);
    scheduleRetry(Math.min(30000, 1000 * 2 ** Math.min(attempts, 5)));
  }

  // Tornando sulla pagina (telefono sbloccato, scheda riaperta) si riparte subito, senza aspettare il tentativo.
  function wake() {
    if (finished || !joined) return;
    if (!socket || socket.readyState > 1) { attempts = 0; connect(); return; }
    if (socket.readyState === 1 && gotPong && Date.now() - lastHeard > STALE_MS) { dropSocket(); showStatus(T.lost); connect(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
  window.addEventListener('online', wake);

  // MARK: La carta

  const clean = (s) => String(s || '').trim().toLowerCase();
  const myTableName = () => myAssigned || myName;
  const iAm = (name) => !!clean(name) && clean(name) === clean(myTableName());

  function render(message) {
    if (!message || !message.question || typeof message.question.id !== 'string') return;
    const q = message.question;
    const isNew = !current || current.question.id !== q.id;
    const wasTurned = current && !isNew && current.flipped;
    current = message;
    // Il nome con cui chi conduce mi conosce (può avere un numero se c'erano due omonimi).
    const assigned = message.seats && typeof message.seats === 'object' ? message.seats[CLIENT_ID] : '';
    myAssigned = typeof assigned === 'string' ? assigned.slice(0, 40) : '';
    // In alto il nome con cui chi conduce mi conosce (può avere un numero se c'erano due omonimi).
    $('me').textContent = myTableName();
    $('me').hidden = !myTableName();

    document.documentElement.style.setProperty('--deck', `var(${DECKS[message.deckID] || '--deck-primo'})`);
    const level = Math.max(1, Math.min(3, Number(q.level) || 1));
    const title = (message.deckTitle && (message.deckTitle[lang] || message.deckTitle.it)) || '';
    $('deckLine').textContent = `${title} · ${message.position} / ${message.total}`;
    [$('pips'), $('backPips')].forEach((pips) => {
      Array.from(pips.children).forEach((pip, i) => pip.classList.toggle('on', i < level));
    });
    const turn = typeof message.turn === 'string' ? message.turn.slice(0, 40) : '';
    const mine = iAm(turn);
    $('backText').textContent = !turn ? T.backText(T.levels[level - 1], host)
      : mine ? T.backMine(T.levels[level - 1]) : T.backOther(T.levels[level - 1], turn);
    // Come nell'app: le carte personali hanno un UUID lungo, se ne mostrano le prime quattro cifre.
    const personal = /^mie-([0-9a-f-]{9,})$/i.exec(q.id);
    $('cardCode').textContent = personal ? `MIE·${personal[1].replace(/-/g, '').slice(0, 4).toUpperCase()}` : q.id.toUpperCase().replace('-', '·');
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
    renderBanners(message);
    renderTurn(message, turn, mine);
    renderVote(message);
    renderActions(message, mine);
    show('play');
  }

  // L'avviso "Anche tu" e la regola pescata li vedono tutti.
  function renderBanners(message) {
    const echo = message.echo === true;
    $('echo').hidden = !echo;
    if (echo) $('echo').textContent = T.echoBanner;
    const rule = message.flipped && message.rule && typeof message.rule === 'object'
      ? String(message.rule[lang] || message.rule.it || '').slice(0, 300) : '';
    $('rule').hidden = !rule;
    if (rule) $('rule').textContent = T.rule(rule);
  }

  // Chi è di turno gira la carta da qui (anche toccandola); gli altri vedono a chi tocca.
  let secretKey = '';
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
    const showSecret = mine && message.flipped && typeof message.invent === 'boolean';
    secret.hidden = !showSecret;
    // Si rimette a posto solo se cambia carta o turno: un messaggio qualunque non interrompe chi tiene premuto.
    const key = `${message.question.id}|${showSecret}|${message.invent}`;
    if (key !== secretKey) {
      secretKey = key;
      secret.classList.remove('peek');
      secret.textContent = T.secretHold;
    }
  }

  const canPass = (m) => m.flipped && m.isLast !== true && (m.passesLeft || 0) > 0 && !m.vote;
  const canNext = (m) => m.flipped && m.isLast !== true && (!m.vote || !!m.vote.revealed);

  // Gli stessi comandi di chi conduce, per chi è di turno a carta girata.
  function renderActions(message, mine) {
    const box = $('actions');
    box.hidden = !(mine && message.flipped);
    if (box.hidden) return;
    const voting = !!message.vote;
    $('actionsRow').hidden = voting;
    $('passButton').textContent = T.pass(message.passesLeft || 0);
    $('passButton').disabled = !canPass(message);
    const rules = message.modifiers === true;
    $('altButton').textContent = rules ? T.ruleButton : T.echoButton;
    $('altButton').disabled = rules ? !!message.rule : message.echo === true;
    $('nextButton').hidden = !canNext(message);
    $('nextButton').textContent = typeof message.nextPlayer === 'string' && message.nextPlayer
      ? T.nextTo(message.nextPlayer.slice(0, 40)) : T.next;
  }

  // Azioni del turno: stesse regole dell'app (e chi conduce le ricontrolla). Doppi tocchi ignorati.
  const lastAction = { key: '', at: 0 };
  function sendAction(kind) {
    const m = current;
    if (!m || !socket || socket.readyState !== 1 || !iAm(m.turn)) return;
    const v = m.vote;
    const allowed = {
      flip: !m.flipped,
      pass: canPass(m),
      next: canNext(m),
      echo: m.flipped && !v && m.modifiers !== true && m.echo !== true,
      modifier: m.flipped && !v && m.modifiers === true && !m.rule,
      reveal: m.flipped && !!v && !v.revealed && Object.keys(v.ballots || {}).length > 0,
    }[kind];
    if (!allowed) return;
    const key = `${kind}:${m.question.id}`;
    const now = Date.now();
    if (lastAction.key === key && now - lastAction.at < 1500) return;
    lastAction.key = key;
    lastAction.at = now;
    sendJson({ [kind]: { questionID: m.question.id } });
  }
  $('flipButton').addEventListener('click', () => sendAction('flip'));
  $('flip').addEventListener('click', () => sendAction('flip'));
  $('passButton').addEventListener('click', () => sendAction('pass'));
  $('altButton').addEventListener('click', () => sendAction(current && current.modifiers === true ? 'modifier' : 'echo'));
  $('nextButton').addEventListener('click', () => sendAction('next'));
  $('revealButton').addEventListener('click', () => sendAction('reveal'));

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
    // Vota solo chi è tra i votanti: chi risponde in "Vero o inventato" vede il conteggio e basta.
    const canVote = (vote.players || []).some((p) => clean(p) === clean(myTableName()));
    $('voteTitle').textContent = vote.revealed ? T.result
      : !canVote ? T.votesTitle : (vote.options ? T.voteTruth : T.voteWho);
    $('voteStatus').textContent = vote.revealed
      ? (vote.answer ? T.answer(vote.answer) : T.votes(total))
      : T.voted(total, (vote.players || []).length);

    // "Mostra il risultato": lo può chiedere anche chi è di turno, come chi conduce.
    const reveal = $('revealButton');
    reveal.hidden = !(iAm(message.turn) && !vote.revealed);
    reveal.textContent = T.reveal;
    reveal.disabled = total === 0;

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
      } else if (!canVote) {
        right.textContent = n ? String(n) : '';
        row.disabled = true;
        row.setAttribute('aria-pressed', 'false');
      } else {
        right.textContent = choice === mine ? '✓' : '';
        row.setAttribute('aria-pressed', String(choice === mine));
        row.addEventListener('click', () => {
          const questionID = message.question.id;
          myVotes[questionID] = choice;
          // Se in quel momento il collegamento è caduto, il voto riparte appena si ricollega.
          pendingVote = sendJson({ vote: { questionID, choice } }) ? null : { questionID, choice };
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

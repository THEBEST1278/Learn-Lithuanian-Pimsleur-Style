// Learn Lithuanian by Ear — audio-first spaced-repetition trainer (the engine of Learn Thai by Ear).
//
// Session flow (Pimsleur-style):
//   intro:  narrator names the meaning → Thai played → back-chained parts → learner repeats
//   recall: narrator asks "How do you say …?" → learner answers out loud in the pause →
//           Thai played twice (second time to repeat) → learner grades (Again / Good / Easy)
// Within a session, missed items come back at growing gaps (Good/Easy retires them); across days, a
// simplified SM-2 schedule decides when it comes back.
(() => {
  'use strict';
  // The language being taught (app/lang.js). Internal names (th, speakThai, thaiRate) are kept from the
  // Thai course this engine comes from; they mean "the language being taught".
  const LANG = window.LANG;
  // The version this copy is (the ?v= the page loaded it with); version.json on the server says the newest.
  const APP_V = +(new URL(document.currentScript?.src || location.href).searchParams.get('v') || 0);

  const ALL = window.COURSE.units.flatMap((u, unit) => u.items.map(it => ({ ...it, unit })));
  // A phrase with listener forms ({>…|…}) says who it is said to, so the prompt matches the answer.
  for (const it of ALL) if (/\{>/.test(it.th)) {
    const base = it.en;
    Object.defineProperty(it, 'en', { enumerable: true, get: () => `${enFill(base)} (to a ${S.partner === 'female' ? 'woman' : 'man'})` });
  }
  // A meaning can have the marks too ("my name is {Kumar|Priya}", "soy {vegetariano|vegetariana}"): show and
  // say one form, the learner's own unless a line has another speaker.
  const enFill = (s, f = S.gender === 'female', lf = S.partner === 'female') => (s || '')
    .replace(/\{>([^|{}]*)\|([^|{}]*)\}/g, (m, a, b) => (lf ? b : a))
    .replace(/\{([^|{}>]*)\|([^|{}]*)\}/g, (m, a, b) => (f ? b : a));
  const hasForms = s => /\{[^{}]*\|/.test(s || '');
  for (const it of ALL) if (!/\{>/.test(it.th) && hasForms(it.en)) {
    const raw = it.en;
    Object.defineProperty(it, 'en', { enumerable: true, get: () => enFill(raw) });
  }
  const BY_ID = Object.fromEntries(ALL.map(i => [i.id, i]));
  // The script (app/letters.js): the Letters tab's own cards, scheduled like phrases but studied separately.
  const LETTER_GROUPS = (window.LETTERS || { groups: [] }).groups;
  const LETTERS_ALL = LETTER_GROUPS.flatMap((g, group) => g.items.map(it => ({ ...it, group, letter: true })));
  for (const it of LETTERS_ALL) BY_ID[it.id] = it;
  // Learner profiles (no passwords): the chosen name is remembered in this browser.
  const BASE_KEY = 'lithuanian-ear-audio.v1';
  const PROFILE_KEY = 'lithuanian-ear-profile';
  const PROFILES_KEY = 'lithuanian-ear-profiles';
  let profile = null, profiles = [];
  const urlUser = (new URLSearchParams(location.search).get('u') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  const titleCase = w => w ? w[0].toUpperCase() + w.slice(1) : w;
  if (urlUser) {
    try {
      const list = JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
      if (!list.some(p => p.slug === urlUser)) list.push({ slug: urlUser, name: titleCase(urlUser) });
      localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
      localStorage.setItem(PROFILE_KEY, urlUser);
    } catch {}
  }
  try { profile = localStorage.getItem(PROFILE_KEY); profiles = JSON.parse(localStorage.getItem(PROFILES_KEY)) || []; } catch {}
  const KEY = profile ? `${BASE_KEY}:${profile}` : BASE_KEY;
  const LADDER = [8, 30, 90, 240]; // seconds between in-session recalls
  const DEFAULTS = { name: '', gender: null, partner: 'male', native: true, voice: 'both', thaiRate: 0.8, pause: 4, mic: false, handsFree: false, peek: false, follow: true };

  // ---------- storage ----------
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  store.settings = { ...DEFAULTS, ...(store.settings || {}) };
  store.items = store.items || {};
  store.log = store.log || {};   // day -> cards reviewed
  store.secs = store.secs || {};  // day -> seconds studied
  store.lessons = store.lessons || {}; // unit key -> time the Talk lesson was finished
  store.songs = store.songs || {};     // song id -> time the song was learned
  const UNITS = window.COURSE.units;
  const unitKey = u => UNITS[u].key;
  const unitIndex = key => UNITS.findIndex(x => x.key === key);
  const A1_KEYS = new Set(['greetings','getting-by','numbers','money','food-shopping','want-have-can','question-words','verbs','airport','transport','getting-around','places','hotel','ordering-food','street-food','clothes','about-you','family','friends','small-talk','reactions','time-feelings','days-times','telling-time','weather','health','massage','beaches','temples','phone','comparing']);
  const levelOf = unit => unit.level || (unit.song ? 'Songs' : A1_KEYS.has(unit.key) ? 'A1' : 'A2');
  const LEVEL_NAMES = { A1: 'A1 · Beginner', A2: 'A2 · Elementary', Songs: 'Songs' };
  // v3: lessons used to be keyed by unit number; units now carry a stable key so they can be reordered.
  if (!(store.lessonsV >= 3)) {
    const OLD = ['greetings','getting-by','food-shopping','numbers','money','want-have-can','getting-around','transport','hotel','ordering-food','about-you','time-feelings','health','small-talk','question-words','verbs','days-times','places','street-food','clothes','massage','beaches','temples','phone','friends','reactions','family','telling-time','airport','comparing'];
    const moved = {};
    for (const [k, v] of Object.entries(store.lessons)) moved[/^\d+$/.test(k) ? (OLD[+k] || k) : k] = v;
    store.lessons = moved;
    delete store.settings.focusUnit; delete store.settings.talkUnit;
    store.lessonsV = 3;
  }
  const S = store.settings;
  // The unit picked to go on with, by its key (it was a number, which moves when a unit is added).
  for (const k of ['focusUnit', 'talkUnit']) if (typeof S[k] === 'number') S[k] = UNITS[S[k]]?.key;
  // Writes this device's copy; by default also queues a push to the sync server (see live sync below).
  const save = (push = true) => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} if (push) queuePush(); };
  const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const daysFromNow = k => { const d = new Date(startOfToday()); d.setDate(d.getDate() + k); return d.getTime(); }; // some days have 23 or 25 hours
  const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // A card id is a phrase id (speaking card, EN→TH) or phrase id + "~r" (meaning card, TH→EN).
  const cardOf = cid => { const i = cid.indexOf('~'); const id = i < 0 ? cid : cid.slice(0, i); return { id, it: BY_ID[id], dir: i < 0 ? 'p' : 'r' }; };
  // v2: phrases learned before meaning cards existed get one, on the same schedule.
  if (!(store.v >= 2)) {
    for (const [id, st] of Object.entries(store.items)) {
      if (!id.includes('~') && BY_ID[id] && !store.items[id + '~r']) store.items[id + '~r'] = { ...st, updated: Date.now() };
    }
    store.v = 2; save();
  }

  if (urlUser) {
    try {
      const list = JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
      // Same person under another name: "clem-k3f9", "Clem", "Clem C", "clem_c" all count.
      const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const same = p => p.slug !== urlUser && (norm(p.slug.replace(/-[a-z0-9]{4}$/, '')) === norm(urlUser) || [norm(p.name), norm(String(p.name).trim().split(/[\s_.-]+/)[0])].includes(norm(urlUser)));
      const dupes = list.filter(same);
      for (const d of dupes) absorb(d.slug);
      if (dupes.length) localStorage.setItem(PROFILES_KEY, JSON.stringify(list.filter(p => !dupes.includes(p))));
      // Progress made before learners had names lives under the bare key; the first personal link takes it.
      const legacy = JSON.parse(localStorage.getItem(BASE_KEY) || 'null');
      if (legacy && Object.keys(legacy.items || {}).length && !store.legacyV) {
        merge({ ...legacy, reset: store.reset });
        if (!S.gender && legacy.settings?.gender) Object.assign(S, legacy.settings);
        store.legacyV = 1;
      }
      if (!S.name) S.name = titleCase(urlUser);
      save();
    } catch {}
  }
  // Moves another learner on this device into the current one (newest change wins) and removes the old copy.
  function absorb(slug) {
    const other = JSON.parse(localStorage.getItem(`${BASE_KEY}:${slug}`) || 'null');
    if (!other) return false;
    merge({ ...other, reset: store.reset });
    if (!S.gender && other.settings?.gender) Object.assign(S, other.settings);
    localStorage.removeItem(`${BASE_KEY}:${slug}`);
    return true;
  }

  // ---------- gendered text ----------
  // Hebrew words change with who is speaking and who is being spoken to. In the course text:
  //   {רוֹצֶה|רוֹצָה}   the speaker's form: male | female
  //   {>אַתָּה|אַתְּ}   the listener's form: talking to a man | to a woman
  // The romanization uses the same marks: {rotzé|rotzá}, {>atá|at}. See LANG.fillForms (app/lang.js).
  // The speaker is the voice saying it (the learner's own gender on screen); the listener is the
  // learner's "talking to" setting, or in a Talk lesson the other person in the conversation.
  const partnerFemale = () => S.partner === 'female';
  function fill(s, roman) { return fillAs(s, roman, S.gender === 'female'); }
  function fillAs(s, roman, f, lf = partnerFemale()) { return LANG.fillForms(s || '', f, lf); }
  const hasListenerForms = s => /\{>/.test(s || '');
  const thOf = it => fill(it.th, false);
  const romOf = it => fill(it.rom, true);

  // ---------- speech ----------
  const synth = window.speechSynthesis;
  const voices = { th: null, en: null };
  function pickVoices() {
    const vs = synth ? synth.getVoices() : [];
    const score = v => (/natural|online|neural/i.test(v.name) ? 2 : 0) + (/google|avri|hila|asaf|carmit/i.test(v.name) ? 1 : 0);
    const best = pre => vs.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(pre)).sort((a, b) => score(b) - score(a))[0] || null;
    voices.th = best(LANG.code);
    voices.en = best('en-us') || best('en');
    renderVoiceInfo();
  }
  if (synth) { synth.onvoiceschanged = pickVoices; pickVoices(); setTimeout(pickVoices, 800); }

  function rawSpeak(text, lang, rate) {
    return new Promise(res => {
      if (!synth) return res();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'th' ? LANG.bcp47 : 'en-US';
      if (voices[lang]) u.voice = voices[lang];
      u.rate = rate;
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(t); res(); } };
      // Some browsers never fire onend; don't hang forever.
      const t = setTimeout(fin, 2500 + (text.length * 220) / rate);
      u.onend = fin; u.onerror = fin;
      synth.speak(u);
    });
  }

  // ---------- recorded Thai voices ----------
  // Neural-voice recordings (tools/generate_audio.py); browser TTS is the fallback for anything missing.
  const AUDIO = window.AUDIO || {};
  const THAI_BASE_RATE = 0.85; // recordings are generated at -15% speed
  const VOICE_ORDER = ['male', 'female', 'both'];
  const VOICE_NAMES = { male: `${LANG.speakers.male} (male forms)`, female: `${LANG.speakers.female} (female forms)`, both: 'Both: hear each form' };
  const player = new Audio();
  player.preload = 'auto';
  let alt = 0, hush = 0;
  let endPlayback = null; // finishes the recording in progress, so something else can use the player
  const voiceFolder = () => (S.voice === 'both' ? (alt++ % 2 ? 'female' : 'male') : S.voice === 'female' ? 'female' : 'male');
  const playRate = (rate, base = THAI_BASE_RATE) => Math.min(2, Math.max(0.5, (rate || S.thaiRate) / base));
  // Native speaker recordings (app/native-audio.js, audio/native/<male|female>/<id>.mp3) are played in
  // place of the computer voice when the learner keeps them on (More › Settings). They are recorded at
  // natural speed, and have no word timings, so the follow-along text is shown but not lit word by word.
  const NATIVE = window.NATIVE_AUDIO || {};
  const nativeOf = (text, folder) => {
    const id = AUDIO[text];
    return id && S.native !== false && NATIVE[id]?.[(folder || 'male') === 'female' ? 'f' : 'm'] ? id : null;
  };
  function playRecorded(text, folder, rate, follow = true) {
    const id = AUDIO[text];
    if (!id) return Promise.resolve(false);
    folder = folder || voiceFolder();
    endPlayback?.(); // one player: whatever was playing is over, so nothing waits for it
    const native = !!nativeOf(text, folder);
    const h = hush;
    return new Promise(res => {
      let done = false;
      const fin = ok => {
        if (done) return; done = true; clearTimeout(t);
        player.onended = player.onpause = player.onerror = player.onplaying = null;
        endPlayback = null;
        if (follow) endLyric();
        res(ok || hush !== h); // interrupted on purpose: don't fall back to TTS
      };
      // Never started (no connection) or stuck: stop it, so it can't come in late over the next thing.
      const t = setTimeout(() => { fin(player.currentTime > 0); player.pause(); }, 20000);
      player.onended = () => fin(true);
      player.onpause = () => fin(true);
      player.onerror = () => fin(false);
      player.onplaying = follow ? followLyric : null;
      endPlayback = () => fin(true);
      player.src = native ? `audio/native/${folder}/${id}.mp3` : `audio/${folder}/${id}.mp3`;
      player.preservesPitch = true;
      player.defaultPlaybackRate = player.playbackRate = playRate(rate, native ? 1 : THAI_BASE_RATE);
      player.play().catch(() => fin(false));
    });
  }
  // `target` (optional): where to show the follow-along text outside a lesson, e.g. a word-list row.
  async function speakThai(text, folder, rate, target) {
    folder = folder || voiceFolder();
    endPlayback?.();
    showLyric(text, folder, target);
    if (!(await playRecorded(text, folder, rate))) { endLyric(); await rawSpeak(text, 'th', rate || S.thaiRate); }
  }
  // Speak a phrase template ({P} {I} …) in a voice, filled with that voice's own gender forms.
  const otherVoice = f => (f === 'male' ? 'female' : 'male');
  async function sayRaw(raw, folder, rate, target) {
    const text = fillAs(raw, false, folder === 'female');
    currentText = text; currentFolder = folder;
    // Outside a lesson (the word list, "Test voice") there is no run to check against.
    if (run && !target) checkpoint();
    await speakThai(text, folder, rate, target);
    if (run && !target) checkpoint();
  }
  const romFor = (it, folder) => fillAs(it.rom, true, folder === 'female');
  // Syllables in a romanization (split at spaces and hyphens). Reverse building is only worth it from 3 syllables up.
  const syllables = rom => fillAs(rom, true, false).replace(/[,.?!]/g, '').split(/[\s-]+/).filter(Boolean).length;
  const needsBuilding = rom => syllables(rom) >= 3;
  function silence() { hush++; wordRun++; synth?.cancel(); player.pause(); }

  // ---------- follow-along text ----------
  // While Thai plays, the Thai and its romanization are shown with the word being spoken lit up,
  // using word timings saved with the recordings (app/audio-timing.js). stage() decides when the
  // text may show: never while it would give away the answer.
  const TIMING = window.TIMING || {};
  // Romanization of a "from the end" piece: Thai lines are split at spaces, their romanization at
  // the matching punctuation (สบายดี ขอบคุณ = sa-baai dii, khɔ̀ɔp-khun).
  function suffixRom(th, rom, piece) {
    const ths = th.split(' ').filter(Boolean), n = piece.split(' ').filter(Boolean).length;
    // Hebrew: one romanized word per word, so split both at spaces; Thai-style: at punctuation.
    for (const roms of [rom.split(/\s+/).filter(Boolean), rom.split(/(?<=[,.…!?])\s+/)]) {
      if (ths.length === roms.length && n <= ths.length) return roms.slice(-n).join(' ');
    }
    return '';
  }
  // Romanization of everything the app speaks, by the exact Thai text (both polite forms).
  const ROM_OF = new Map();
  const addRom = (th, rom) => { if (th && rom && !ROM_OF.has(th)) ROM_OF.set(th, rom); };
  const addLine = (th, rom) => {
    addRom(th, rom);
    const ps = th.split(' ').filter(Boolean);
    for (let i = 1; i < ps.length; i++) { const p = ps.slice(i).join(' '); addRom(p, suffixRom(th, rom, p)); }
  };
  for (const f of [false, true]) {
    for (const it of ALL) for (const lf of [false, true]) {
      addLine(fillAs(it.th, false, f, lf), fillAs(it.rom || '', true, f, lf));
      for (const p of it.parts || []) addRom(fillAs(p.th, false, f, lf), fillAs(p.rom || '', true, f, lf));
    }
    for (const d of Object.values(window.DIALOGUES || {})) for (const l of d.lines) addLine(fillAs(l.th, false, f, !f), fillAs(l.rom, true, f, !f));
  }
  // The English for each Thai word, so the meaning lights up with it (songs: each line's `gloss`).
  // By Thai text, which can be a line or a "from the end" piece of one; a line can share it with a word.
  const GLOSS_OF = new Map();
  const glossOf = x => ({ th: x.th, en: x.en, gloss: x.gloss || [[x.en, x.th]] }); // no gloss: the meaning lights whole
  const addGloss = (th, g) => (GLOSS_OF.get(th) || GLOSS_OF.set(th, []).get(th)).push(g);
  for (const song of window.SONGS || []) {
    for (const sec of song.sections || []) for (const l of sec.lines) {
      addLine(l.th, l.rom);
      const ps = l.th.split(' ').filter(Boolean);
      for (let i = 0; i < ps.length; i++) addGloss(ps.slice(i).join(' '), glossOf(l));
    }
    for (const w of [...song.words, ...(song.more || [])]) { addRom(w.th, w.rom); addGloss(w.th, glossOf(w)); }
  }
  for (const it of LETTERS_ALL) { addRom(it.name, it.rom); if (it.example) addRom(it.example.th, it.example.rom); }

  let lyric = null, reveal = false, stagePrompt = '';
  const lyricShown = () => !!lyric && !lyric.box; // up on the lesson screen
  function hideLyric() {
    if (lyric) { cancelAnimationFrame(lyric.raf); if (lyric.box) lyric.box.hidden = true; lyric.glyphEl?.classList.remove('now'); }
    lyric = null;
    if (ui.lyric) ui.lyric.hidden = true;
  }
  // Thai that is already on screen is lit in place rather than shown again: a target with the row's own
  // Thai and romanization elements. A letter's `glyph` (the big letter) is lit whole while its name plays,
  // and the name's Thai spelling is not shown, only its romanization.
  const unshown = () => document.createElement('span');
  const letterTarget = (glyph, rom) => ({ box: null, th: unshown(), rom, glyph });
  // A word-list row's own follow-along lines, made the first time the row is played.
  function rowTarget(row) {
    let box = row.querySelector('.vocab-follow');
    if (!box) {
      box = document.createElement('span');
      box.className = 'vocab-follow follow';
      box.hidden = true;
      const th = document.createElement('span'); th.className = 'lyric-th'; th.lang = LANG.code;
      const rom = document.createElement('span'); rom.className = 'lyric-rom';
      box.append(th, rom);
      (row.querySelector('.vocab-text') || row).appendChild(box);
    }
    return { box, th: box.firstChild, rom: box.lastChild, en: row.querySelector('.vocab-text > .en') || undefined };
  }
  function addSpan(box, str) {
    const lead = str.match(/^\s*/)[0];
    if (lead) box.append(lead);
    const sp = document.createElement('span');
    sp.textContent = str.slice(lead.length);
    box.append(sp);
    return sp;
  }
  function showLyric(text, folder, target) {
    if (!S.follow) return hideLyric();
    const inStage = !target;
    if (inStage) {
      if (!reveal || !run) return hideLyric();
      // With a letter up, the spoken name is not shown again in the language's script, except where the
      // name is a key word worth reading (German: chat for a).
      target = glyphOn ? { box: ui.lyric, th: (LANG.letters?.spoken === false ? ui.lyricTh : unshown()), rom: ui.lyricRom, glyph: ui.glyphText } : { box: ui.lyric, th: ui.lyricTh, rom: ui.lyricRom, en: ui.prompt };
      ui.lyricTh.textContent = '';
    }
    hideLyric();
    target.glyph?.classList.add('now');
    const rom = ROM_OF.get(text) || '';
    const t = (!nativeOf(text, folder) && TIMING[AUDIO[text]]?.[folder === 'female' ? 'f' : 'm']) || [];
    const words = [];
    for (let i = 0; i + 3 < t.length; i += 4) words.push({ start: t[i], end: t[i + 1], at: t[i + 2], syl: t[i + 3], th: null, rom: [], en: [] });
    if (words.length && !(words[words.length - 1].at > 0)) words[words.length - 1].at = text.length; // the last word always ends with the line
    const thEl = target.th, romEl = target.rom;
    thEl.textContent = ''; romEl.textContent = '';
    lyric = { words: [], cur: -2, raf: 0, prompt: stagePrompt, box: inStage ? null : target.box, glyph: inStage && glyphOn ? ui.glyphText.textContent : null, glyphEl: target.glyph || null };
    if (words.length && words.every((w, i) => w.at > 0 && (!i || w.at > words[i - 1].at))) {
      let from = 0;
      words.forEach((w, i) => {
        const to = i === words.length - 1 ? text.length : w.at;
        w.th = addSpan(thEl, text.slice(from, to));
        w.word = LANG.wordKey ? LANG.wordKey(text, from, to) : text.slice(from, to).replace(LANG.notLetters, ''); // its own recording (tools/generate_audio.py: spoken_words)
        w.from = from; w.to = to;
        from = to;
      });
      const syl = [...rom.matchAll(LANG.romUnit || /[^\s-]+/g)];
      const dur = words.map((w, i) => (i < words.length - 1 ? words[i + 1].start - w.start : (w.end - w.start) * 0.6)); // the last word is drawn out
      const cnt = shareSyllables(words.map(w => w.syl), dur, syl.map((m, j) => (j ? rom.slice(syl[j - 1].index + syl[j - 1][0].length, m.index) : '')));
      // One romanization span per spoken word (its syllables and the hyphens between them).
      let pos = 0, last = 0;
      words.forEach((w, i) => {
        if (!cnt[i]) return;
        const first = syl[pos], end = syl[pos + cnt[i] - 1];
        pos += cnt[i];
        if (first.index > last) romEl.append(rom.slice(last, first.index));
        last = end.index + end[0].length;
        const sp = document.createElement('span');
        sp.textContent = rom.slice(first.index, last);
        romEl.append(sp);
        w.rom.push(sp);
      });
      if (last < rom.length) romEl.append(rom.slice(last));
      // The meaning, if it is on screen: the English that goes with each Thai word lights with it.
      joinFragments(words);
      const g = target.en && (target.gloss || (GLOSS_OF.get(text) || []).find(c => target.en.textContent.includes(c.en)) || autoGloss(text, target.en.textContent, words));
      if (g) lightMeaning(target.en, g, text, words, folder);
      lyric.words = words;
      paintLyric(-1);
      // Tap a word (Thai or romanization) to hear it on its own and see what it means. Words with a
      // story behind them (app/etymology.js) are marked with a dotted underline.
      words.forEach(w => { if (ETYMOLOGY[w.word] || ROOT_OF.has(w.word)) w.th.classList.add('ety'); });
      words.forEach((w, i) => [w.th, ...w.rom].forEach(sp => {
        sp.classList.add('tap');
        sp.setAttribute('role', 'button');
        sp.title = 'Tap to hear this word';
        sp.onclick = e => { e.stopPropagation(); playWord(words, i, folder); };
      }));
    } else { thEl.textContent = text; romEl.textContent = rom; } // no timings: show it, unlit
    if (target.box) target.box.hidden = false;
    // On the lesson screen it replaces the romanization line (a letter's name, with a letter up).
    if (inStage) glyphOn ? (ui.prompt.textContent = '') : (ui.peek.textContent = '');
  }
  // Split the English meaning in `el` into spans, one per gloss pair, each tied to the spoken Thai words
  // it overlaps. `text` is the line itself or a "from the end" piece of it (its gloss covers the whole line).
  const findWord = (s, sub, from) => {
    for (let i = s.indexOf(sub, from); i >= 0; i = s.indexOf(sub, i + 1)) if (!/\w/.test(s[i - 1] || '') && !/\w/.test(s[i + sub.length] || '')) return i;
    return -1;
  };
  function lightMeaning(el, g, text, words, folder) {
    const off = g.th.length - text.length;
    const full = el.textContent, base = full.indexOf(g.en);
    if (off < 0 || g.th.slice(off) !== text || base < 0) return;
    const used = [], parts = [];
    let epos = 0;
    for (const [en, th] of g.gloss) {
      const at = findWord(g.en, en, epos);
      if (at < 0) continue;
      epos = at + en.length;
      const ranges = [];
      for (const t of [].concat(th)) {
        if (typeof t === 'object') { used.push([t.at, t.at + t.len]); ranges.push([t.at - off, t.at - off + t.len]); continue; }
        let i = -1;
        do i = g.th.indexOf(t, i + 1); while (i >= 0 && used.some(([a, b]) => i < b && a < i + t.length));
        if (i < 0) continue;
        used.push([i, i + t.length]);
        ranges.push([i - off, i - off + t.length]);
      }
      const ws = words.filter(w => ranges.some(([a, b]) => w.from < b && a < w.to));
      if (ws.length) parts.push({ at, len: en.length, ws });
    }
    if (!parts.length) return;
    el.textContent = full.slice(0, base);
    let last = 0;
    for (const p of parts) {
      if (p.at > last) el.append(g.en.slice(last, p.at));
      last = p.at + p.len;
      const sp = document.createElement('span');
      sp.textContent = g.en.slice(p.at, last);
      el.append(sp);
      const m = { sp, ws: p.ws };
      p.ws.forEach(w => w.en.push(m));
      // Tapping the English plays its Thai word.
      sp.classList.add('tap');
      sp.setAttribute('role', 'button');
      sp.title = `Tap to hear this word in ${LANG.name}`;
      sp.onclick = e => { e.stopPropagation(); playWord(words, words.indexOf(p.ws[0]), folder); };
    }
    el.append(g.en.slice(last) + full.slice(base + g.en.length));
  }
  // Without a hand-written gloss, find each Thai word's English in the meaning shown, from the words its
  // dictionary entry lists as translations in the course (app/lexicon.js `match`). Only whole-word
  // matches count, so nothing is lit when unsure.
  // The voice sometimes splits one word in two (พรุ่ง + นี้ = พรุ่งนี้, tomorrow). Such pieces are marked
  // "(part of …)" in the dictionary; they are joined back so a tap plays, shows and lights the whole word.
  const knownWord = x => !!(ETYMOLOGY[x] || (LEXICON[x] && !/^\(part of /.test(LEXICON[x].en)) || MEANING.has(x));
  function joinFragments(words) {
    const isPart = w => /^\(part of /.test(LEXICON[w.word]?.en || '');
    for (let i = 0; i < words.length; i++) {
      if (!isPart(words[i]) || words[i].group) continue;
      for (const [a, b] of [[i, i + 1], [i - 1, i], [i, i + 2], [i - 1, i + 1], [i - 2, i]]) {
        if (a < 0 || b >= words.length || words.slice(a, b + 1).some(w => w.group)) continue;
        const x = words.slice(a, b + 1).map(w => w.word).join('');
        if (!knownWord(x)) continue;
        const g = { a, b, word: x, ws: words.slice(a, b + 1) };
        g.ws.forEach(w => { w.group = g; });
        break;
      }
    }
  }
  // English words to look for: the dictionary's list, or for a joined word, its meaning in the course.
  const matchesOf = w => {
    if (w.group) {
      const x = w.group.word, m = LEXICON[x]?.match;
      if (m?.length) return m;
      const en = ETYMOLOGY[x]?.en || MEANING.get(x) || '';
      return en.split(/[;,]/).map(t => t.replace(/\(.*?\)/g, '').replace(/^\s*to /, '').trim()).filter(t => t && t.split(' ').length <= 3);
    }
    return LEXICON[w.word]?.match;
  };
  function autoGloss(text, en, words) {
    const low = en.toLowerCase(), pairs = [];
    for (const w of words) {
      const ms = matchesOf(w);
      if (!ms?.length) continue;
      const lead = text.slice(w.from, w.to).match(/^\s*/)[0].length;
      const th = { at: w.from + lead, len: w.to - w.from - lead };
      let best = null;
      for (const m of ms) {
        const mm = m.toLowerCase().trim();
        if (!mm) continue;
        for (let i = low.indexOf(mm); i >= 0; i = low.indexOf(mm, i + 1)) {
          if (/\w/.test(low[i - 1] || '') || /\w/.test(low[i + mm.length] || '')) continue;
          const hit = pairs.find(p => i < p.i + p.len && p.i < i + mm.length);
          // A word the voice split in two (ข้อ + เท้า = ankle) may share the same English word.
          if (hit && !(hit.i === i && hit.len === mm.length && hit.last === words.indexOf(w) - 1)) continue;
          if (!best || i < best.i || (i === best.i && mm.length > best.len)) best = { i, len: mm.length, hit };
          break;
        }
      }
      if (!best) continue;
      if (best.hit) { best.hit.th.push(th); best.hit.last = words.indexOf(w); continue; }
      pairs.push({ i: best.i, len: best.len, en: en.slice(best.i, best.i + best.len), th: [th], last: words.indexOf(w) });
    }
    pairs.sort((a, b) => a.i - b.i);
    return pairs.length ? { th: text, en, gloss: pairs.map(p => [p.en, p.th]) } : null;
  }
  // Which romanization syllables go with which spoken Thai word. `want` is each word's syllable count
  // (an estimate), `dur` how long each takes to say, `sep` the separator before each syllable ('-' inside
  // a word, a space between words). The best split matches the counts and the timing, and keeps
  // hyphenated syllables (sa-wàt-dii) with one word where it can.
  function shareSyllables(want, dur, sep) {
    const n = want.length, R = sep.length;
    const total = dur.reduce((a, b) => a + b, 0) || 1;
    const cost = (i, a, b) => {
      let c = Math.abs(b - a - want[i]) * 2 + Math.abs(b - a - (R * dur[i]) / total) + (b === a ? 5 : 0);
      if (a > 0 && a < R && sep[a] === '-') c += 3;        // splits a hyphenated word
      for (let j = a + 1; j < b; j++) if (sep[j] !== '-') c += 1; // spans a space
      return c;
    };
    const f = Array.from({ length: n + 1 }, () => new Array(R + 1).fill(Infinity));
    const from = Array.from({ length: n + 1 }, () => new Array(R + 1).fill(0));
    f[0][0] = 0;
    for (let i = 0; i < n; i++) for (let a = 0; a <= R; a++) {
      if (f[i][a] === Infinity) continue;
      for (let b = a; b <= R; b++) {
        const v = f[i][a] + cost(i, a, b);
        if (v < f[i + 1][b]) { f[i + 1][b] = v; from[i + 1][b] = a; }
      }
    }
    const cnt = new Array(n);
    for (let i = n, b = R; i > 0; i--) { const a = from[i][b]; cnt[i - 1] = b - a; b = a; }
    return cnt;
  }
  // Light up the word being spoken at `ms` into the recording (Infinity: all spoken).
  function paintLyric(ms) {
    if (!lyric?.words.length) return;
    let cur = -1;
    if (ms === Infinity) cur = lyric.words.length;
    else lyric.words.forEach((w, i) => { if (w.start <= ms) cur = i; });
    if (cur === lyric.cur) return;
    lyric.cur = cur;
    lyric.words.forEach((w, i) => {
      const c = i < cur ? 'said' : i === cur ? 'now' : 'todo';
      setWordClass(w, c);
    });
  }
  function setWordClass(w, c) {
    for (const sp of [w.th, ...w.rom]) {
      sp.classList.remove('said', 'now', 'todo');
      sp.classList.add(c);
    }
    // An English word can stand for several Thai words: lit while any of them is.
    for (const m of w.en || []) {
      const cs = m.ws.map(x => x.th.classList);
      m.sp.classList.remove('said', 'now', 'todo');
      m.sp.classList.add(cs.some(l => l.contains('now')) ? 'now' : cs.some(l => l.contains('todo')) ? 'todo' : 'said');
    }
  }
  // One word on its own, from its own recording (made separately, so nothing is clipped).
  // In a lesson this pauses it first, so you can tap around and then press ▶ to carry on.
  // Tapping the same word again plays it slower, like the word list.
  let wordRun = 0, lastWord = null;
  async function playWord(words, i, folder) {
    const w0 = words[i];
    if (!w0?.word) return;
    // A piece of a split word stands for the whole word.
    const ws = w0.group ? w0.group.ws : [w0];
    const w = w0.group ? { word: w0.group.word, rom: ws.flatMap(x => x.rom), en: ws.flatMap(x => x.en || []) } : w0;
    if (run && !run.paused && !reading) togglePause();
    silence();
    endPlayback?.();
    const mine = ++wordRun;
    words.forEach(x => setWordClass(x, ws.includes(x) ? 'now' : 'said'));
    showWordCard(w.word, w.rom.map(sp => sp.textContent).join(' '), folder, (w.en || []).map(m => m.sp.textContent.trim()).filter(Boolean));
    const slow = lastWord === ws[0];
    lastWord = slow ? null : ws[0];
    const rate = slow ? slowRate() : undefined;
    if (!(await playRecorded(w.word, folder, rate, false)) && mine === wordRun) await rawSpeak(w.word, 'th', rate || S.thaiRate);
    if (mine === wordRun) ws.forEach(x => setWordClass(x, 'said'));
  }
  // ---------- word card: meaning and origin of a tapped word ----------
  const ETYMOLOGY = window.ETYMOLOGY || {};
  // Roots (app/etymology.js): each word of a family points to its root.
  const ROOTS = window.ROOTS || [];
  const ROOT_OF = new Map();
  for (const r of ROOTS) for (const [th] of r.words) if (!ROOT_OF.has(th)) ROOT_OF.set(th, r);
  const LEXICON = window.LEXICON || {}; // every spoken word: { en, match, note } (app/lexicon.js)
  // Meanings of single words, from the course (both polite forms) and the songs.
  const MEANING = new Map();
  for (const f of [false, true]) for (const lf of [false, true]) for (const it of ALL) {
    const th = fillAs(it.th, false, f, lf);
    if (!/\s/.test(th) && !MEANING.has(th)) MEANING.set(th, it.en);
  }
  function hideWordCard() { const c = $('wordCard'); if (c) c.hidden = true; }
  function showWordCard(word, rom, folder, here = []) {
    const info = ETYMOLOGY[word], lex = LEXICON[word];
    const meaning = info?.en || lex?.en || MEANING.get(word);
    if (!info && !meaning) return hideWordCard();
    const body = $('wordCardBody');
    body.textContent = '';
    const el = (tag, cls, text, lang) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      if (lang) { e.lang = lang === 'th' ? LANG.code : lang; if (lang === 'th') e.dir = LANG.dir; }
      return e;
    };
    const say = (th, btn) => {
      silence(); endPlayback?.();
      const mine = ++wordRun;
      btn?.classList.add('now');
      playRecorded(th, folder || voiceFolder(), undefined, false)
        .then(ok => ok || mine !== wordRun ? 0 : rawSpeak(th, 'th', S.thaiRate))
        .finally(() => btn?.classList.remove('now'));
    };
    const head = el('p', 'wc-head');
    const thBtn = el('button', 'wc-th', word, 'th');
    thBtn.title = 'Play';
    thBtn.onclick = () => say(word, thBtn);
    head.append(thBtn);
    if (LANG.kana?.(word)) head.append(el('span', 'wc-kana', LANG.kana(word), 'th')); // the reading of the kanji
    head.append(el('span', 'wc-rom', rom || ''));
    body.append(head);
    if (meaning) body.append(el('p', 'wc-en', meaning));
    // What it stands for in the sentence on screen, when that differs from the dictionary meaning.
    const hereText = [...new Set(here)].join(' … ');
    if (hereText && hereText.toLowerCase() !== meaning.toLowerCase() && !meaning.toLowerCase().split(/[;,]\s*/).includes(hereText.toLowerCase())) {
      const h = el('p', 'wc-here');
      h.append(el('span', 'wc-label-inline', 'Here: '), el('span', null, `“${hereText}”`));
      body.append(h);
    }
    if (lex?.note) body.append(el('p', 'wc-note wc-usage', lex.note));
    // Its stress, syllable by syllable (words of two syllables or more).
    const ta = rom && TONES.check(word, rom);
    if (ta && ta.morae > 1) {
      const box = el('div', 'wc-tone');
      box.append(el('p', 'wc-label', 'Its stress'), toneWord(ta, 'tw-lg'), toneChips(ta), toneLetters(ta));
      body.append(box);
    }
    if (info?.parts?.length) {
      body.append(el('p', 'wc-label', 'Built from'));
      const row = el('div', 'wc-parts');
      info.parts.forEach(([th, r, en], k) => {
        if (k) row.append(el('span', 'wc-plus', '+'));
        const b = el('button', 'wc-part');
        b.append(el('span', 'wc-part-th', th, 'th'), el('span', 'wc-part-rom', r), el('span', 'wc-part-en', en));
        b.title = 'Play';
        b.onclick = () => say(th, b);
        row.append(b);
      });
      body.append(row);
    }
    if (info?.note) body.append(el('p', 'wc-note', info.note));
    // The word's root and the rest of its family, each one tappable.
    const root = ROOT_OF.get(word);
    if (root) {
      const lab = el('p', 'wc-label');
      lab.append('Root ', el('span', 'wc-root', root.root, 'th'), ` · ${root.en}`);
      body.append(lab);
      const fam = el('div', 'wc-parts wc-family');
      for (const [th, r, en] of root.words) {
        if (th === word) continue;
        const b = el('button', 'wc-part');
        b.append(el('span', 'wc-part-th', th, 'th'), el('span', 'wc-part-rom', r), el('span', 'wc-part-en', en));
        b.title = 'Play';
        b.onclick = () => say(th, b);
        fam.append(b);
      }
      body.append(fam);
    }
    $('wordCard').hidden = false;
  }
  function followLyric() {
    if (!lyric?.words.length) return;
    cancelAnimationFrame(lyric.raf);
    const tick = () => {
      if (!lyric || player.paused || player.ended) return;
      paintLyric(player.currentTime * 1000 + 60); // a hair early reads as in time
      lyric.raf = requestAnimationFrame(tick);
    };
    tick();
  }
  function endLyric() {
    if (!lyric) return;
    cancelAnimationFrame(lyric.raf);
    paintLyric(Infinity);
    lyric.glyphEl?.classList.remove('now');
  }

  // ---------- run control (pause / stop) ----------
  const STOP = Symbol('stop'), PAUSE = Symbol('pause'), SKIP = Symbol('skip'), GRADE = Symbol('grade'), NEXT = Symbol('next');
  let run = null;
  let recognizer = null;
  const tick = ms => new Promise(r => setTimeout(r, ms));
  function checkpoint() {
    if (!run || run.stopped) throw STOP;
    if (run.paused) throw PAUSE;
    if (run.next) throw NEXT;               // "Next" pressed: skip ahead
    if (run.skip) throw SKIP;               // "I know this" pressed
    if (run.grade && run.canGrade) throw GRADE; // graded early, no need to wait
  }
  async function wait(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) { checkpoint(); await tick(Math.min(100, end - Date.now())); }
    await replayDone();
    checkpoint();
  }
  // Replay pressed in the middle of a lesson: the lesson goes on once it has been heard.
  let replaying = null;
  async function replayDone() { while (replaying) { checkpoint(); await tick(50); } }
  async function en(text) { checkpoint(); await replayDone(); await rawSpeak(text, 'en', 1); checkpoint(); }
  async function th(text) { checkpoint(); await speakThai(text); checkpoint(); }
  // Time for the learner to repeat a Thai phrase out loud.
  const repeatGap = text => (1600 + text.length * 140) / Math.min(1, S.thaiRate);
  // The word list alternates speeds: tap once for the set speed, again for slow, so the sounds can be picked apart.
  const slowRate = () => Math.max(0.5, S.thaiRate * 0.75);
  // A phrase's note: spoken, and shown on screen while it is spoken (Thai examples filled in).
  async function note(segments, folder) {
    const f = folder || voiceFolder();
    ui.feedback.textContent = segments.map(seg => seg.en || fillAs(seg.th, false, f === 'female')).join(' ')
      .replace(/\s+/g, ' ').replace(/ (?=[.,;:!?)])/g, '');
    ui.feedback.classList.add('note-text');
    try {
      for (const seg of segments) seg.en ? (/\p{L}|\d/u.test(seg.en) && await en(seg.en.replace(/^[\s.,;:!?)]+/, ''))) : (await sayRaw(seg.th, f), await wait(500));
    } finally {
      ui.feedback.textContent = '';
      ui.feedback.classList.remove('note-text');
    }
  }

  // ---------- speech recognition (optional) ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Whose servers hear it: every browser on iPhone and iPad (and Safari) uses Apple's, Edge Microsoft's, Chrome Google's.
  const speechService = () => {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua))) return 'Apple’s servers';
    if (/Edg\//.test(ua)) return 'Microsoft’s servers';
    if (/Chrome/.test(ua)) return 'Google’s servers';
    return 'your browser’s speech service';
  };
  function listen(ms) {
    return new Promise(res => {
      if (!SR) return res(null);
      const r = new SR();
      recognizer = r;
      r.lang = LANG.bcp47; r.interimResults = false; r.maxAlternatives = 5;
      let out = null, done = false;
      const fin = () => {
        if (done) return; done = true; clearTimeout(t); recognizer = null;
        try { r.abort(); } catch {}
        res(out);
      };
      r.onresult = e => { out = Array.from(e.results[0]).map(a => a.transcript); fin(); };
      r.onerror = fin; r.onend = fin;
      const t = setTimeout(fin, ms);
      try { r.start(); } catch { fin(); }
    });
  }
  // Compare letters only: speech recognition gives Hebrew without vowel points (niqqud) or punctuation.
  const norm = s => (LANG.speechNorm ? LANG.speechNorm(s) : s.replace(/[\s.,!?…'"]/g, ''));
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return d[b.length];
  }
  function matches(heard, target) {
    const t = norm(target);
    if (!t) return null; // e.g. the particle alone — nothing left to compare
    return heard.some(h => {
      const n = norm(h);
      return n.includes(t) || 1 - lev(n, t) / Math.max(n.length, t.length) >= 0.6;
    });
  }

  // ---------- scheduling ----------
  function dueIds(letters = false) {
    const now = Date.now();
    return Object.entries(store.items)
      .filter(([id, s]) => { const it = cardOf(id).it; return it && !!it.letter === letters && s.due <= now; })
      .sort((a, b) => a[1].due - b[1].due)
      .map(([id]) => id);
  }
  const SESSION_REVIEWS = 30; // a session takes the 30 most overdue; the rest wait for the next one
  // Under the Start button: how many reviews are on their way, and why a session is shorter than the number due.
  function comingUp(due, letters = false) {
    const now = Date.now(), day2 = daysFromNow(2), day8 = daysFromNow(8);
    let tomorrow = 0, week = 0;
    for (const [id, s] of Object.entries(store.items)) {
      const it = cardOf(id).it;
      if (!it || !!it.letter !== letters || s.due <= now) continue;
      if (s.due < day2) tomorrow++;
      if (s.due < day8) week++;
    }
    return [due > SESSION_REVIEWS && `This session takes the ${SESSION_REVIEWS} that have waited longest.`, week && `Reviews coming up: ${tomorrow} by tomorrow night · ${week} within a week.`].filter(Boolean).join(' ');
  }
  const unseen = () => ALL.filter(i => !store.items[i.id]);
  function commit(id, first, wasReview) {
    const prev = store.items[id] || { ease: 2.5, interval: 0, reps: 0, lapses: 0 };
    let { ease, interval, lapses } = prev;
    if (!wasReview) interval = first === 'easy' ? 3 : 1;
    else if (first === 'again') { interval = 1; ease = Math.max(1.3, ease - 0.2); lapses++; }
    else if (first === 'easy') { interval = Math.ceil(Math.max(interval, 1) * ease * 1.3); ease += 0.15; }
    else if (first === 'ok') interval = Math.max(interval + 1, Math.ceil(interval * 1.2)); // auto mode: a little further, less than Good
    else interval = interval <= 1 ? 3 : Math.ceil(interval * ease);
    store.items[id] = { ease, interval, lapses, reps: prev.reps + 1, due: daysFromNow(interval), updated: Date.now() };
  }

  // "I already know this": skip both cards and bring them back in a week.
  function markKnown(id) {
    for (const cid of [id, id + '~r']) {
      const prev = store.items[cid] || { ease: 2.5, interval: 0, reps: 0, lapses: 0 };
      const interval = Math.max(7, prev.interval);
      store.items[cid] = { ...prev, interval, reps: prev.reps + 1, due: daysFromNow(interval), updated: Date.now() };
    }
  }

  function pick(s) {
    const now = Date.now();
    const learning = new Set(s.active.filter(a => !a.review).map(a => cardOf(a.id).id)).size;
    const due = s.active.filter(a => a.nextAt <= now && a.id !== s.last).sort((a, b) => a.nextAt - b.nextAt);
    const canIntro = s.newQ.length > 0 && learning < 4;
    if (canIntro && (due.length === 0 || s.sinceIntro >= 4)) return { kind: 'intro', id: s.newQ[0] };
    if (due.length) return { kind: 'recall', a: due[0] };
    if (canIntro) return { kind: 'intro', id: s.newQ[0] };
    const rest = s.active.filter(a => a.id !== s.last).sort((a, b) => a.nextAt - b.nextAt);
    if (rest.length) return { kind: 'recall', a: rest[0] };
    if (s.active.length) return { kind: 'recall', a: s.active[0] };
    return null;
  }

  // ---------- cards ----------
  async function intro(s, id) {
    const it = BY_ID[id];
    if (it.letter) return introLetter(s, it);
    if (it.unit !== s.unit) {
      s.unit = it.unit;
      ui.unit.textContent = window.COURSE.units[it.unit].title;
      await en(window.COURSE.units[it.unit].title.replace('·', '.'));
    }
    const v1 = voiceFolder();
    const v2 = S.voice === 'both' ? otherVoice(v1) : v1; // Both: hear the phrase in each speaker's own form
    stage('listen', 'Listen', it.en, romFor(it, v1));
    await en(`Here's how to say: ${it.en}.`);
    await sayRaw(it.th, v1); await wait(700);
    if (it.parts?.length && needsBuilding(it.rom)) {
      await en('Repeat each part after me.');
      for (const p of it.parts) {
        const prom = fillAs(p.rom, true, v1 === 'female');
        stage('listen', 'Listen', it.en, prom);
        await sayRaw(p.th, v1);
        stage('speak', 'Repeat', it.en, prom);
        await wait(repeatGap(fillAs(p.th, false, v1 === 'female')) * 0.6); // pieces get a shorter pause than the whole phrase
      }
      await en('Now the whole thing.');
    }
    for (const v of [v1, v2]) {
      stage('listen', 'Listen', it.en, romFor(it, v));
      await sayRaw(it.th, v);
      stage('speak', 'Repeat', it.en, romOf(it));
      await wait(repeatGap(thOf(it)));
    }
    if (it.note) { stage('listen', 'Listen', it.en, romFor(it, v1)); await note(it.note, v1); }
    introduced(s, id);
  }
  // A new phrase has been taught (or skipped with Next): it joins the quiz rotation.
  function introduced(s, id) {
    const qi = s.newQ.indexOf(id);
    if (qi >= 0) s.newQ.splice(qi, 1);
    // Meaning first (easier), then speaking.
    [id + '~r', id].forEach((cid, k) => {
      if (!s.active.some(a => a.id === cid)) s.active.push({ id: cid, nextAt: Date.now() + LADDER[0] * 1000 * (k + 1), review: false });
      commit(cid, 'again', false); // provisional: due tomorrow unless answered this session
    });
    save();
    s.sinceIntro = 0;
    s.last = id;
  }

  async function recall(s, a) {
    const { it, dir } = cardOf(a.id);
    if (it.letter) return recallLetter(s, a);
    const text = thOf(it);
    if (a.nextAt > Date.now() && s.active.length === 1) await wait(Math.min(a.nextAt - Date.now(), 4000));
    const v1 = voiceFolder();
    const v2 = S.voice === 'both' ? otherVoice(v1) : v1;
    currentText = fillAs(it.th, false, v1 === 'female'); currentFolder = v1;
    run.canGrade = true;
    setBar('grade');
    ui.feedback.textContent = '';
    if (dir === 'r') {
      // Meaning card: hear Thai, say the meaning, then hear the answer and repeat the Thai.
      stage('listen', 'Listen', '');
      await en('What does this mean?');
      await sayRaw(it.th, v1);
      stage('speak', 'Say the meaning', '', romFor(it, v1));
      await wait(S.pause * 1000);
      stage('listen', 'Listen', it.en, romFor(it, v2));
      await en(it.en);
      await sayRaw(it.th, v2);
      stage('speak', 'Repeat', it.en, romOf(it));
      await wait(repeatGap(text));
      grade(s, a, S.handsFree ? 'ok' : await awaitGrade());
      return;
    }
    stage('listen', 'Listen', it.en);
    await en(`How do you say: ${it.en}?`);
    stage('speak', 'Your turn — say it', it.en);
    let heard = null;
    if (S.mic && SR) { ui.orb.classList.add('mic'); heard = await listen(S.pause * 1000 + 3000); ui.orb.classList.remove('mic'); checkpoint(); }
    else await wait(S.pause * 1000);
    const ok = heard ? matches(heard, text) : null;
    if (ok === true) ui.feedback.textContent = '✓ Sounded right';
    else if (ok === false) ui.feedback.textContent = '✗ Sounded different — listen';
    else if (S.mic && SR) ui.feedback.textContent = '… Didn’t catch that';
    stage('listen', 'Listen', it.en, romFor(it, v1));
    await sayRaw(it.th, v1); await wait(400);
    stage('speak', 'Repeat', it.en, romFor(it, v2));
    await sayRaw(it.th, v2); await wait(repeatGap(text));
    const g = S.handsFree ? (ok === false ? 'again' : 'ok') : await awaitGrade();
    grade(s, a, g);
  }

  function grade(s, a, g) {
    if (!(a.id in s.first)) s.first[a.id] = g;
    s.cards++;
    s.last = a.id;
    s.sinceIntro++;
    const now = Date.now();
    store.log[dayKey()] = (store.log[dayKey()] || 0) + 1;
    store.secs[dayKey()] = (store.secs[dayKey()] || 0) + Math.round(Math.min(now - s.tick, 120000) / 1000);
    s.tick = now;
    if (g === 'again') {
      // Missed: keep it in rotation, coming back at growing gaps until it's answered.
      if (a.review && !a.lapsed && !a.practice) { a.lapsed = true; commit(a.id, 'again', true); } // forgot: due tomorrow
      a.nextAt = now + LADDER[Math.min(a.misses = (a.misses || 0) + 1, LADDER.length) - 1] * 1000;
      save();
      return;
    }
    // Good / Easy: done for this session; the long-term schedule decides when it returns.
    // Practice cards (a unit replayed from the list) leave the schedule alone.
    s.active.splice(s.active.indexOf(a), 1);
    s.done++;
    if (!a.practice && !a.lapsed) commit(a.id, s.first[a.id], a.review);
    save();
    progress(s);
  }

  // Waits until a grade button is pressed; checkpoint() throws GRADE when it is.
  async function awaitGrade() {
    stage('grade', 'How did you do?');
    for (;;) { checkpoint(); await tick(80); }
  }

  function skipItem(s, id) {
    markKnown(id);
    const qi = s.newQ.indexOf(id);
    if (qi >= 0) { s.newQ.splice(qi, 1); s.done += 2; }
    for (const cid of [id, id + '~r']) {
      const ai = s.active.findIndex(a => a.id === cid);
      if (ai >= 0) { s.active.splice(ai, 1); s.done++; }
    }
    s.last = id;
    save();
    progress(s);
  }

  // ---------- session: Review (Anki) + Lesson (Pimsleur) ----------
  let sess = null;        // the current round of cards
  let inSession = false;
  let currentText = null, currentFolder = null; // what Replay plays

  // The rating buttons stay on screen for the whole session unless Auto mode is on.
  // Outside a quiz they just move ahead (Easy while a phrase is taught = I know this).
  let barMode = 'none';
  let talkMode = false; // Talk lessons have no self-rating
  function setBar(mode) {
    barMode = mode;
    ui.grades.hidden = !inSession || !!S.handsFree || mode === 'none' || talkMode;
    $('nextLink').hidden = mode === 'none';
    $('knowLink').hidden = !(mode === 'intro' || mode === 'grade');
  }

  // Runs one step; handles pause (the step restarts), Next, I know this and early ratings.
  async function step(fn, on = {}) {
    for (;;) {
      Object.assign(run, { skip: false, grade: null, canGrade: false, next: false });
      let err = null;
      try { await fn(); } catch (e) { err = e; }
      if (err === null) return 'done';
      if (err === NEXT) { silence(); return 'next'; }
      if (err === SKIP) { silence(); on.skip?.(); return 'skip'; }
      if (err === GRADE) { silence(); on.grade?.(run.grade); return 'grade'; }
      if (err !== PAUSE) throw err;
      stage('paused', 'Paused');
      while (run && !run.stopped && run.paused) await tick(150);
      if (!run || run.stopped) throw STOP;
    }
  }
  const narrate = text => step(() => { stage('listen', 'Listen', ''); showGlyph(null); return en(text); });

  function newRound(active, newQ, unit = -1) {
    return {
      active, newQ, total: active.length + newQ.length * 2, done: 0, cards: 0,
      first: {}, last: null, sinceIntro: 0, unit, tick: Date.now(),
    };
  }
  async function runCards(s) {
    sess = s;
    progress(s);
    for (;;) {
      const c = pick(s);
      if (!c) break;
      if (c.kind === 'intro') {
        setBar('intro');
        const r = await step(() => intro(s, c.id), {
          skip: () => { skipItem(s, c.id); ui.feedback.textContent = 'Marked as known. It comes back in a week.'; },
        });
        if (r === 'next') introduced(s, c.id);
      } else {
        setBar('grade');
        const r = await step(() => recall(s, c.a), {
          grade: g => grade(s, c.a, g),
          skip: () => { skipItem(s, cardOf(c.a.id).id); ui.feedback.textContent = 'Marked as known. It comes back in a week.'; },
        });
        if (r === 'next') { c.a.nextAt = Date.now() + LADDER[1] * 1000; s.last = c.a.id; } // skipped: ask again a little later
      }
    }
    sess = null;
  }

  // ----- Words: which unit's vocabulary comes next -----
  const hasNewWords = u => ALL.some(i => i.unit === u && !store.items[i.id]);
  // One unit, chosen from the list: its new words are taught (and it becomes the unit the daily Start
  // continues with); words already learned are drilled as practice, which leaves their schedule alone.
  async function startUnit(u) {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    const mine = ALL.filter(i => i.unit === u);
    const fresh = mine.filter(i => !store.items[i.id]).map(i => i.id);
    const practice = mine.filter(i => store.items[i.id]).flatMap(i => [i.id + '~r', i.id]);
    if (fresh.length) { S.focusUnit = unitKey(u); save(); }
    beginSession();
    talkMode = false;
    document.body.dataset.level = levelOf(UNITS[u]);
    try {
      ui.unit.textContent = UNITS[u].title;
      setBar('line');
      await narrate(`${UNITS[u].title.replace('·', '.')}. ${fresh.length && practice.length ? 'New words, and the ones you know for practice.' : fresh.length ? 'New words.' : 'All of it again, for practice.'}`);
      await runCards(newRound(practice.map(id => ({ id, nextAt: 0, review: true, practice: true })), fresh, u));
      if (S.focusUnit === unitKey(u) && !hasNewWords(u)) delete S.focusUnit;
      stage('listen', 'Done!', '');
      setBar('none');
      await narrate(`Great work. That's the end of this unit.`);
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }
  function nextWordsUnit() {
    const picked = unitIndex(S.focusUnit);
    if (picked >= 0 && hasNewWords(picked)) return picked;
    for (let u = 0; u < window.COURSE.units.length; u++) if (hasNewWords(u)) return u;
    return null;
  }

  // ----- Letters: the script as flashcards (app/letters.js) -----
  // Each letter has two cards, like a phrase: see it and say its name (reading), hear its name and
  // picture it (writing). The letter itself is shown big in place of the orb.
  const CLASS_NAMES = { mid: 'middle', high: 'high', low: 'low' };
  // How the English narrator describes each initial sound.
  const SOUND_SAY = {
    k: 'k, like in sky', kh: 'k with a puff of air, like in king', ng: 'ng, like the end of sing', j: 'j, like in jar',
    ch: 'ch, like in chair', s: 's', d: 'd', t: 't, like in stop', th: 't with a puff of air, like in top', n: 'n',
    b: 'b', p: 'p, like in spin', ph: 'p with a puff of air, like in pin', f: 'f', m: 'm', y: 'y, like in yes',
    r: 'r', l: 'l', w: 'w', h: 'h', silent: 'silent: it carries a vowel',
  };
  // Hebrew (app/letters.js): kind is 'letter', 'final' (the form at the end of a word) or 'vowel'.
  const LT = LANG.letters || {};
  const letterKind = it => LT.kinds?.[it.kind] || (it.kind === 'vowel' ? 'vowel' : it.kind === 'final' ? 'final letter' : 'letter');
  const letterRom = th => LETTERS_ALL.find(x => x.th === th)?.rom || th;
  // Put text that mixes English and Hebrew into el, each Hebrew run in its own right-to-left span,
  // so "sounds like ע · אִמָּא íma" keeps its order.
  function setMixed(el, str) {
    el.textContent = '';
    if (LANG.dir !== 'rtl') { el.textContent = str; return; } // same direction as English: nothing to do
    for (const part of str.split(/([\u0591-\u05F4\uFB1D-\uFB4F◌]+(?:[\s\u0591-\u05F4\uFB1D-\uFB4F◌]*[\u0591-\u05F4\uFB1D-\uFB4F◌])?)/)) {
      if (!part) continue;
      if (/[\u05D0-\u05EA◌]/.test(part)) { const sp = document.createElement('span'); sp.lang = LANG.code; sp.dir = LANG.dir; sp.textContent = part; el.append(sp); }
      else el.append(part);
    }
  }
  // Shown under the letter: "k · chicken · middle class · rare"
  const letterDesc = it => [it.sound, it.kind === 'final' && it.base ? `${it.base} at the end of a word` : it.final && `at the end of a word: ${it.final}`,
    it.same && `sounds like ${it.same}`, it.note].filter(Boolean).join(' · ');
  // What the narrator says about it.
  const sameName = th => (LT.spoken === false ? th : letterRom(th));
  // Under the big letter: its name (Hebrew), or its key word and how to say it (German: chat · sha).
  const letterShown = it => (LT.spoken === false ? `${it.name} · ${it.rom}` : it.rom);
  const letterSay = it => `${it.say}.` + (it.same ? ` It sounds the same as ${sameName(it.same)}.` : '')
    + (it.final ? ` At the end of a word it is written differently: ${sameName(it.final)}.` : '') + (it.note ? ` ${it.note[0].toUpperCase() + it.note.slice(1)}.` : '');
  let glyphOn = false;
  // The letter itself, big, in place of the orb ('?' while it is hidden; null puts the orb back).
  function showGlyph(text) {
    glyphOn = text != null;
    ui.stageBox.classList.toggle('has-glyph', glyphOn);
    ui.glyph.hidden = !glyphOn;
    ui.glyphText.textContent = text ?? '';
    ui.glyphText.classList.toggle('hidden-letter', text === '?');
    ui.glyphText.classList.toggle('long', (text || '').length > 5);
  }
  // The letter on the lesson screen, so tapping it can say its name.
  let stageLetterItem = null;
  function stageLetter(kind, label, glyph, name, desc) {
    stageLetterItem = LETTERS_ALL.find(i => i.th === glyph) || null;
    ui.glyph.classList.toggle('tap', !!name && !!stageLetterItem);
    stage(kind, label);
    // Follow-along text only once the name is given away, and only for the letter on screen.
    reveal = !!name;
    if (!name || (lyric && !lyric.box && lyric.glyph !== glyph)) hideLyric();
    showGlyph(glyph);
    ui.prompt.textContent = lyricShown() ? '' : name || '';
    setMixed(ui.peek, desc || '');
  }
  async function sayLetter(it, folder) {
    currentText = it.name; currentFolder = folder;
    checkpoint(); await speakThai(it.name, folder); checkpoint();
  }
  async function sayExample(it, folder) {
    if (!it.example) return;
    await en('For example:');
    await sayText(it.example.th, folder);
    await wait(300);
    await en(it.example.en);
  }
  async function introLetter(s, it) {
    if (it.group !== s.unit) {
      s.unit = it.group;
      ui.unit.textContent = LETTER_GROUPS[it.group].title;
      await en(LETTER_GROUPS[it.group].title.replace('·', '.'));
    }
    const v = voiceFolder();
    stageLetter('listen', 'Listen', it.th, letterShown(it), letterDesc(it));
    await en(LT.intro ? LT.intro(letterKind(it)) : `This ${letterKind(it)} is called:`);
    await sayLetter(it, v); await wait(500);
    await en(letterSay(it));
    await sayExample(it, v);
    stageLetter('listen', 'Listen', it.th, letterShown(it), letterDesc(it));
    await sayLetter(it, v);
    stageLetter('speak', 'Repeat', it.th, letterShown(it), letterDesc(it));
    await wait(repeatGap(it.name));
    introduced(s, it.id);
  }
  async function recallLetter(s, a) {
    const { it, dir } = cardOf(a.id);
    if (a.nextAt > Date.now() && s.active.length === 1) await wait(Math.min(a.nextAt - Date.now(), 4000));
    const v = voiceFolder();
    currentText = it.name; currentFolder = v;
    run.canGrade = true;
    setBar('grade');
    ui.feedback.textContent = '';
    const kind = letterKind(it);
    if (dir === 'r') {
      // Reading card: see it, say its name.
      stageLetter('listen', 'Listen', it.th, '', '');
      await en(LT.ask ? LT.ask(kind) : `What is this ${kind} called?`);
      stageLetter('speak', 'Say its name', it.th, '', '');
      await wait(S.pause * 1000);
      stageLetter('listen', 'Listen', it.th, letterShown(it), letterDesc(it));
      await sayLetter(it, v);
      await en(letterSay(it));
      stageLetter('speak', 'Repeat', it.th, letterShown(it), letterDesc(it));
      await sayLetter(it, v);
      await wait(repeatGap(it.name));
    } else {
      // Writing card: hear the name, picture the shape, then see it.
      stageLetter('listen', 'Listen', '?', '', '');
      await en(LT.which ? LT.which(kind) : `Which ${kind} is this? Picture it, or trace it in the air.`);
      await sayLetter(it, v);
      stageLetter('speak', 'Picture it', '?', it.rom, '');
      await wait(S.pause * 1000);
      stageLetter('listen', 'Listen', it.th, letterShown(it), letterDesc(it));
      await sayLetter(it, v);
      await en(letterSay(it));
      await wait(500);
    }
    grade(s, a, S.handsFree ? 'ok' : await awaitGrade());
  }
  const hasNewLetters = g => LETTERS_ALL.some(i => i.group === g && !store.items[i.id]);
  // One group of letters from the list, like startUnit for words.
  async function startLetterGroup(g) {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    const mine = LETTERS_ALL.filter(i => i.group === g);
    const fresh = mine.filter(i => !store.items[i.id]).map(i => i.id);
    const practice = mine.filter(i => store.items[i.id]).flatMap(i => [i.id + '~r', i.id]);
    if (fresh.length) { S.letterFocus = g; save(); }
    beginSession(true);
    talkMode = false;
    try {
      ui.unit.textContent = LETTER_GROUPS[g].title;
      setBar('line');
      await narrate(`${LETTER_GROUPS[g].title.replace('·', '.')}. ${fresh.length && practice.length ? 'New sounds, and the ones you know for practice.' : fresh.length ? 'New sounds.' : 'All of them again, for practice.'}`);
      await runCards(newRound(practice.map(id => ({ id, nextAt: 0, review: true, practice: true })), fresh, g));
      if (S.letterFocus === g && !hasNewLetters(g)) delete S.letterFocus;
      stage('listen', 'Done!', '');
      showGlyph(null);
      setBar('none');
      await narrate(`Great work. That's the end of this group.`);
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }
  function nextLetterGroup() {
    if (S.letterFocus != null && hasNewLetters(S.letterFocus)) return S.letterFocus;
    for (let g = 0; g < LETTER_GROUPS.length; g++) if (hasNewLetters(g)) return g;
    return null;
  }
  // Letters: due cards (both directions), then the next group's new letters.
  async function startLetters(mode = 'both') {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    const due = dueIds(true).slice(0, SESSION_REVIEWS);
    const group = nextLetterGroup();
    const doReview = mode !== 'new' && due.length > 0;
    const doNew = mode !== 'review' && group != null;
    if (!doReview && !doNew) return alert(mode === 'review' ? 'No sounds are due for review right now.' : mode === 'new' ? 'Every sound has been learned. Keep reviewing!' : 'Nothing to study right now. Come back tomorrow!');
    beginSession(true);
    talkMode = false;
    try {
      if (doReview) {
        ui.unit.textContent = 'Review';
        setBar('line');
        await narrate(`Let's start with a review.`);
        await runCards(newRound(due.map(id => ({ id, nextAt: 0, review: true })), []));
      }
      if (doNew) {
        const fresh = LETTERS_ALL.filter(i => i.group === group && !store.items[i.id]).map(i => i.id);
        setBar('line');
        await narrate('Now some new sounds.');
        await runCards(newRound([], fresh));
        if (S.letterFocus === group && !hasNewLetters(group)) delete S.letterFocus;
      }
      stage('listen', 'Done!', '');
      showGlyph(null);
      setBar('none');
      await narrate(`Great work. That's the end of this session.`);
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }
  // Which groups of a list are open: the current one, unless a group was opened or closed by hand.
  const keepOpen = (map, id, det, head) => head.addEventListener('click', e => { if (!e.defaultPrevented) map.set(id, !det.open); });
  const letterOpen = new Map();
  function renderLetters() {
    const list = $('letterList');
    list.innerHTML = '';
    const current = nextLetterGroup() ?? 0;
    LETTER_GROUPS.forEach((g, gi) => {
      const items = LETTERS_ALL.filter(i => i.group === gi);
      const det = document.createElement('details');
      det.open = letterOpen.get(gi) ?? gi === current;
      const sum = document.createElement('summary');
      keepOpen(letterOpen, gi, det, sum);
      const name = document.createElement('span');
      name.className = 'unit-name';
      const learned = items.filter(i => store.items[i.id]).length;
      name.textContent = `${g.title} (${learned ? `${learned} of ` : ''}${items.length})`;
      sum.appendChild(name);
      if (!inSession) {
        const fresh = hasNewLetters(gi);
        const b = document.createElement('button');
        b.className = 'study-next' + (fresh && S.letterFocus === gi ? ' on' : '');
        b.textContent = fresh ? 'Learn' : 'Replay';
        b.title = fresh ? 'Learn these sounds now; the daily Start continues with them' : 'Practise these sounds again (their review schedule is not changed)';
        b.onclick = e => { e.preventDefault(); startLetterGroup(gi); };
        sum.appendChild(b);
      }
      det.appendChild(sum);
      for (const it of items) {
        const row = document.createElement('div');
        row.className = 'vocab-row';
        const play = document.createElement('button');
        play.className = 'play';
        play.textContent = '▶';
        play.setAttribute('aria-label', `Play: ${it.rom}`);
        play.onclick = e => { e.stopPropagation(); playLetter(it, letterTarget(glyph, name)); };
        row.onclick = () => openLetterCard(it);
        row.tabIndex = 0;
        row.setAttribute('role', 'button');
        row.onkeydown = e => { if (e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLetterCard(it); } };
        const glyph = document.createElement('span');
        glyph.className = `letter-glyph kind-${it.kind}`;
        glyph.lang = LANG.code;
        glyph.textContent = it.th;
        const text = document.createElement('span');
        text.className = 'vocab-text';
        const name = document.createElement('span');
        name.textContent = it.rom;
        const r = document.createElement('span');
        r.className = 'muted small vocab-rom';
        setMixed(r, letterDesc(it) + (it.example ? ` · ${it.example.th} ${it.example.rom}, ${it.example.en}` : ''));
        text.append(name, r);
        const dot = document.createElement('span');
        dot.className = `dot ${strength(it.id)}`;
        dot.title = strength(it.id);
        row.append(play, glyph, text, dot);
        det.appendChild(row);
      }
      list.appendChild(det);
    });
  }
  function playLetter(it, target) {
    if (run && !run.paused) togglePause(); // listening to the list pauses the session
    silence();
    endPlayback?.();
    speakThai(it.name, voiceFolder(), undefined, target).catch(() => {});
  }
  const cardTarget = () => letterTarget($('cardGlyph'), $('cardName'));
  // The letter card: tap a letter in the list to see it big with its details; ‹ › walk through the list.
  let cardLetter = null;
  function openLetterCard(it) {
    cardLetter = it;
    $('cardGlyph').textContent = it.th;
    $('cardGlyph').className = `card-glyph kind-${it.kind}${it.th.length > 5 ? ' long' : ''}`;
    $('cardName').textContent = it.rom;
    setMixed($('cardDesc'), letterDesc(it));
    const ex = $('cardExample');
    ex.innerHTML = '';
    ex.hidden = !it.example;
    if (it.example) {
      const th = document.createElement('span');
      th.className = 'thai'; th.lang = LANG.code;
      th.textContent = it.example.th;
      const r = document.createElement('span');
      r.textContent = it.example.rom;
      const m = document.createElement('span');
      m.className = 'muted';
      m.textContent = ` · ${it.example.en}`;
      const play = document.createElement('button');
      play.className = 'play';
      play.textContent = '▶';
      play.setAttribute('aria-label', `Play: ${it.example.en}`);
      play.onclick = () => { silence(); speakThai(it.example.th, voiceFolder(), undefined, { box: null, th, rom: r }).catch(() => {}); };
      ex.append(th, r, m, play);
    }
    renderCardTones(it);
    const i = LETTERS_ALL.indexOf(it);
    $('cardPrev').disabled = i <= 0;
    $('cardNext').disabled = i >= LETTERS_ALL.length - 1;
    $('letterCard').hidden = false;
    $('cardPlay').focus();
    playLetter(it, cardTarget());
  }
  function closeLetterCard() { $('letterCard').hidden = true; cardLetter = null; silence(); }

  // ----- Talk: Pimsleur-style lessons -----
  const DIALOGUES = window.DIALOGUES || {};
  for (const d of Object.values(DIALOGUES)) for (const line of d.lines) if (hasForms(line.en)) {
    const raw = line.en;
    Object.defineProperty(line, 'en', { enumerable: true, get: () => { const f = voiceOf(line.who) === 'female'; return enFill(raw, f, !f); } });
  }
  const NATIVE_RATE = 1.0; // the opening and closing conversations play at natural speed
  const TALK_LADDER = [8, 30, 90, 240]; // seconds: graduated interval recall within a lesson
  function nextTalk() {
    if (unitIndex(S.talkUnit) >= 0 && DIALOGUES[S.talkUnit] && !store.lessons[S.talkUnit]) return unitIndex(S.talkUnit);
    for (let u = 0; u < UNITS.length; u++) if (DIALOGUES[unitKey(u)] && !store.lessons[unitKey(u)]) return u;
    return null;
  }
  const lessonName = u => `Lesson ${u + 1} · ${window.COURSE.units[u].title.replace(/^Unit \d+ · /, '')}`;
  const voiceOf = who => ((who === 'A') === (S.gender === 'female') ? 'female' : 'male');
  const speakerName = who => LANG.speakers[voiceOf(who)];
  // A line of a conversation, filled for its speaker (that voice's gender) talking to the other person.
  const lineFill = (line, s) => { const f = voiceOf(line.who) === 'female'; return fillAs(s, false, f, !f); };
  const lineTh = line => lineFill(line, line.th);
  const lineRom = line => lineFill(line, line.rom);
  const lineLabel = line => (line.who === 'A' ? `You · ${speakerName('A')}` : speakerName('B'));
  function phase(label, pct) {
    ui.bar.style.width = pct + '%';
    ui.count.textContent = label;
  }
  async function sayLine(line, rate) {
    currentText = lineTh(line); currentFolder = voiceOf(line.who);
    checkpoint();
    await speakThai(currentText, currentFolder, rate);
    checkpoint();
  }
  async function playDialogue(d, showMeaning, rate) {
    for (const line of d.lines) {
      setBar('line');
      await step(async () => {
        stage('listen', lineLabel(line), showMeaning ? line.en : '', lineRom(line));
        await sayLine(line, rate);
        await wait(rate ? 450 : 700);
      });
    }
  }
  async function rolePlay(d) {
    for (const line of d.lines) {
      setBar('line');
      await step(async () => {
        if (line.who === 'B') {
          stage('listen', speakerName('B'), line.en, lineRom(line));
          await sayLine(line);
          await wait(600);
        } else {
          stage('speak', 'Your line', line.en);
          await wait(S.pause * 1000 + lineTh(line).length * 60);
          stage('listen', lineLabel(line), line.en, lineRom(line));
          await sayLine(line);
          await wait(repeatGap(lineTh(line)) * 0.6);
        }
      });
    }
  }
  // Reverse building: the pieces of a line from the end backwards, ending with the whole line.
  // Lines are split at spaces; if the last piece is a course phrase with parts, those come first.
  function buildSteps(line) {
    const text = lineTh(line);
    const chunks = text.split(' ').filter(Boolean);
    const steps = [];
    const strip = t => t.replace(/(ครับ|ค่ะ|คะ)$/, ''); // match a course phrase whichever polite particle it ends with
    const lastIt = ALL.find(i => strip(thOf(i)) === strip(chunks[chunks.length - 1]));
    if (lastIt?.parts?.length) for (const p of lastIt.parts) steps.push({ th: fill(p.th), rom: fill(p.rom, true) });
    for (let i = chunks.length - 1; i >= 0; i--) {
      const th = chunks.slice(i).join(' ');
      steps.push({ th, rom: i === 0 ? lineRom(line) : suffixRom(text, lineRom(line), th) });
    }
    return steps.filter((st, k) => !k || st.th !== steps[k - 1].th);
  }
  // Breakdown of one line: meaning, the line, then reverse building with the learner repeating each piece.
  async function teachLine(line) {
    setBar('line');
    await step(async () => {
      const text = lineTh(line);
      const folder = voiceOf(line.who);
      stage('listen', lineLabel(line), line.en, lineRom(line));
      await en(line.who === 'A' ? `You say: ${line.en}` : `${speakerName('B')} says: ${line.en}`);
      await sayLine(line);
      await wait(500);
      const steps = needsBuilding(line.rom) ? buildSteps(line) : [{ th: text, rom: lineRom(line) }];
      if (steps.length > 1) await en('Repeat after me, starting from the end.');
      else await en('Repeat after me.');
      for (const st of steps) {
        stage('listen', 'Listen', line.en, st.rom);
        currentText = st.th; currentFolder = folder;
        checkpoint(); await speakThai(st.th, folder); checkpoint();
        stage('speak', 'Repeat', line.en, st.rom);
        await wait(repeatGap(st.th) * (st.th === text ? 1 : 0.6));
      }
      stage('listen', 'Listen', line.en, lineRom(line));
      await sayLine(line);
      stage('speak', 'Once more', line.en, lineRom(line));
      await wait(repeatGap(text));
    });
  }
  // Anticipation: say the line (yours) or its meaning (theirs) before hearing the answer.
  async function promptLine(line) {
    setBar('line');
    await step(async () => {
      const text = lineTh(line), rom = lineRom(line);
      if (line.who === 'A') {
        stage('listen', 'Listen', line.en);
        await en(`How do you say: ${line.en}?`);
        stage('speak', 'Your turn — say it', line.en);
        await wait(S.pause * 1000 + text.length * 40);
        stage('listen', 'Listen', line.en, rom);
        await sayLine(line);
      } else {
        stage('listen', 'Listen', '');
        await en(`${speakerName('B')} says:`);
        await sayLine(line);
        stage('speak', 'What does it mean?', '');
        await wait(S.pause * 1000);
        stage('listen', 'Listen', line.en, rom);
        await en(line.en);
        await sayLine(line);
      }
      stage('speak', 'Repeat', line.en, rom);
      await wait(repeatGap(text));
    });
  }
  // Graduated interval recall: each taught line is re-prompted at growing gaps.
  async function recallDue(q, max) {
    const now = Date.now();
    const due = q.filter(e => e.nextAt <= now).sort((a, b) => a.nextAt - b.nextAt).slice(0, max);
    for (const e of due) {
      await promptLine(e.line);
      e.step++;
      e.nextAt = Date.now() + (TALK_LADDER[e.step] || TALK_LADDER[TALK_LADDER.length - 1]) * 1000;
    }
  }
  async function runTalk(u) {
    document.body.dataset.level = levelOf(UNITS[u]);
    const d = DIALOGUES[unitKey(u)];
    const label = lessonName(u);
    const t0 = Date.now();
    talkMode = true;
    ui.unit.textContent = label;
    setBar('line');
    phase('Opening conversation', 2);
    await narrate(`${label.replace('·', '.')}. ${d.scene} Listen to the conversation at natural speed. Don't worry about understanding everything yet.`);
    await playDialogue(d, false, NATIVE_RATE);
    // A few lines from the most recent lesson, so they carry across lessons.
    const prev = Object.keys(store.lessons).filter(k => k !== unitKey(u) && DIALOGUES[k]).sort((a, b) => store.lessons[b] - store.lessons[a])[0];
    if (prev != null) {
      phase('From last time', 8);
      await narrate('First, a few lines from last time.');
      const lines = DIALOGUES[prev].lines.filter(l => l.who === 'A').sort(() => Math.random() - 0.5).slice(0, 3);
      for (const line of lines) await promptLine(line);
    }
    const q = [];
    const n = d.lines.length;
    for (let i = 0; i < n; i++) {
      phase(`Line ${i + 1} of ${n}`, 10 + Math.round((70 * i) / n));
      await teachLine(d.lines[i]);
      q.push({ line: d.lines[i], step: 0, nextAt: Date.now() + TALK_LADDER[0] * 1000 });
      await recallDue(q, 2);
    }
    phase('Putting it together', 80);
    await narrate(`Now let's practise all of it.`);
    // Everyone gets recalled at least twice more; wait for the next due line if nothing is ready.
    while (q.some(e => e.step < 3)) {
      const next = q.filter(e => e.step < 3).sort((a, b) => a.nextAt - b.nextAt)[0];
      if (next.nextAt > Date.now()) await step(() => wait(Math.min(next.nextAt - Date.now(), 12000))); // pause/next-safe
      next.nextAt = 0;
      await recallDue(q, 1);
    }
    phase('Your turn', 90);
    await narrate(`Now you are ${d.you}. Say your lines in the pause, then listen.`);
    await rolePlay(d);
    phase('Closing conversation', 96);
    await narrate(`Here's the conversation again at natural speed. Notice how much more you understand now.`);
    await playDialogue(d, true, NATIVE_RATE);
    store.lessons[unitKey(u)] = Date.now();
    if (S.talkUnit === unitKey(u)) delete S.talkUnit;
    store.log[dayKey()] = (store.log[dayKey()] || 0) + n;
    store.secs[dayKey()] = (store.secs[dayKey()] || 0) + Math.round((Date.now() - t0 - run.pausedMs) / 1000);
    save();
    phase('Lesson complete', 100);
  }

  function beginSession(letters = false, drill = false) {
    silence(); endPlayback?.(); soundSay++; // a list still playing stops here
    inSession = true;
    run = { stopped: false, paused: false, pausedMs: 0 };
    $('sessionSummary')?.remove(); $('updateBanner')?.remove();
    sessionStart = drill ? null : { t: Date.now(), done: cardsDone(), learned: learnedCount(letters), letters };
    ui.peek.textContent = ''; // nothing left over from the lesson before
    hideLyric(); reveal = false;
    // Unlock audio playback on phones while we're still inside the tap.
    const firstId = Object.values(AUDIO)[0];
    if (firstId) {
      player.muted = true;
      player.src = `audio/male/${firstId}.mp3`;
      player.play().then(() => { player.pause(); player.muted = false; }, () => { player.muted = false; });
    }
    show('session');
    $('sessionWordsBox').hidden = drill; // a drill has no list to look things up in
    if (!drill) $('sessionWords').appendChild($(letters ? 'letterPanel' : 'vocabPanel'));
    $('sessionWordsTitle').textContent = letters ? 'Sound list' : 'Word list';
    showGlyph(null);
    ui.feedback.textContent = '';
    synth.cancel();
  }

  // Words: due cards (both directions), then the next unit's new words.
  async function startWords(mode = 'both') {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    const due = dueIds().slice(0, SESSION_REVIEWS);
    const unit = nextWordsUnit();
    const doReview = mode !== 'new' && due.length > 0;
    const doNew = mode !== 'review' && unit != null;
    if (!doReview && !doNew) return alert(mode === 'review' ? 'No reviews are due right now.' : mode === 'new' ? 'Every word has been learned. Keep reviewing!' : 'Nothing to study right now. Come back tomorrow!');
    beginSession();
    talkMode = false;
    try {
      if (doReview) {
        ui.unit.textContent = 'Review';
        setBar('line');
        await narrate(`Let's start with a review.`);
        await runCards(newRound(due.map(id => ({ id, nextAt: 0, review: true })), []));
      }
      if (doNew) {
        const fresh = ALL.filter(i => i.unit === unit && !store.items[i.id]).map(i => i.id);
        document.body.dataset.level = levelOf(UNITS[unit]);
        setBar('line');
        await narrate('Now some new words.');
        await runCards(newRound([], fresh));
        if (S.focusUnit === unitKey(unit) && !hasNewWords(unit)) delete S.focusUnit;
      }
      stage('listen', 'Done!', '');
      setBar('none');
      await narrate(`Great work. That's the end of this session.`);
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }

  async function startTalk(u) {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    if (u == null) u = nextTalk();
    if (u == null || !DIALOGUES[unitKey(u)]) return alert('Every lesson is done. Replay any of them from the list.');
    beginSession();
    try {
      await runTalk(u);
      stage('listen', 'Done!', '');
      setBar('none');
      await narrate(`Great work. That's the end of the lesson.`);
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }

  function finish() {
    hideWordCard();
    if (!inSession) return;
    inSession = false;
    talkMode = false;
    drillMode = false;
    ui.stageBox.classList.remove('drill');
    $('autoBtn').hidden = false;
    $('sessionWordsBox').hidden = false;
    $('replay').hidden = false;
    clearDrill();
    hideLyric();
    delete document.body.dataset.level;
    save();
    const pausedMs = run ? run.pausedMs + (run.paused ? Date.now() - run.pausedAt : 0) : 0;
    sess = null; run = null; currentText = null;
    synth.cancel();
    setBar('none');
    $('wordsHome').appendChild($('vocabPanel'));
    $('lettersHome').appendChild($('letterPanel'));
    $('sessionWordsBox').open = false;
    showGlyph(null);
    show('home');
    pushNow();
    showSummary(pausedMs);
  }

  // After Words, Letters, Talk or Song: what the session did and what comes next. Drills show their own score.
  let sessionStart = null;
  const cardsDone = () => Object.values(store.log).reduce((a, b) => a + b, 0);
  const learnedCount = letters => Object.keys(store.items).filter(id => !id.includes('~') && BY_ID[id] && !!BY_ID[id].letter === letters).length;
  function showSummary(pausedMs) {
    const st = sessionStart; sessionStart = null;
    if (!st) return;
    const done = cardsDone() - st.done, fresh = Math.max(0, learnedCount(st.letters) - st.learned);
    if (done <= 0) return;
    keepProgress();
    const min = Math.max(1, Math.round((Date.now() - st.t - pausedMs) / 60000)), due = dueIds(st.letters).length, days = streak();
    const next = $(st.letters ? 'lettersNext' : 'nextUp').textContent;
    const box = h('div', 'summary card'), facts = h('div', 'stats'), ok = h('button', 'primary', 'OK');
    box.id = 'sessionSummary';
    box.setAttribute('role', 'status');
    for (const [v, k] of [[min, min === 1 ? 'minute' : 'minutes'], [done, done === 1 ? 'card' : 'cards'], [fresh, fresh === 1 ? 'new' : 'new'], [days, days === 1 ? 'day streak' : 'day streak']]) {
      const d = h('div'); d.append(h('b', null, String(v)), h('span', null, k)); facts.append(d);
    }
    box.append(h('h2', 'card-title', 'Session done'), facts, h('p', 'muted small', [due ? `Reviews due now: ${due}.` : 'No reviews due now.', next && `Next up: ${next}.`, comingUp(0, st.letters)].filter(Boolean).join(' ')), ok);
    ok.onclick = () => box.remove();
    document.querySelector('.view:not([hidden])')?.prepend(box);
    window.scrollTo(0, 0);
    ok.focus({ preventScroll: true });
  }
  // There is progress worth keeping now: ask the browser, once, not to clear this site's storage when space is short.
  function keepProgress() {
    try { if (localStorage.getItem('asked-to-keep')) return; localStorage.setItem('asked-to-keep', '1'); } catch { return; }
    navigator.storage?.persisted?.().then(p => p || navigator.storage.persist()).catch(() => {});
  }

  function stopSession() { if (run) { run.stopped = true; silence(); try { recognizer?.abort(); } catch {} } }
  function togglePause() {
    if (!run) return;
    run.paused = !run.paused;
    if (run.paused) { run.pausedAt = Date.now(); silence(); try { recognizer?.abort(); } catch {} }
    else { run.pausedMs += Date.now() - run.pausedAt; silence(); endPlayback?.(); hideWordCard(); }
    ui.pause.textContent = run.paused ? '▶' : '⏸';
    ui.pause.setAttribute('aria-label', run.paused ? 'Resume' : 'Pause');
  }

  // ---------- UI ----------
  const $ = id => document.getElementById(id);
  const ui = {
    session: $('session'), setup: $('setup'),
    orb: $('orb'), orbLabel: $('orbLabel'), prompt: $('prompt'), peek: $('peek'), feedback: $('feedback'),
    lyric: $('lyric'), lyricTh: $('lyricTh'), lyricRom: $('lyricRom'),
    grades: $('grades'), unit: $('unit'), bar: $('bar'), count: $('count'), pause: $('pause'),
    glyph: $('glyph'), glyphText: $('glyphText'), glyphLabel: $('glyphLabel'), stageBox: document.querySelector('#session .stage'),
    choices: $('choices'), reveal: $('reveal'), readText: $('readText'),
  };

  const TABS = ['words', 'talk', 'ear', 'song', 'letters', 'more'];
  let tab = 'words';
  // Tabs inside a screen (Learn / Progress, Settings / Offline & sync / Help). Each screen opens on its
  // first one when the app starts; the last one chosen is kept while the app is open.
  const panes = {}, picked = {};
  function setPane(view, pane) {
    const sec = $(view);
    const btns = [...sec.querySelectorAll(':scope > .seg [data-pane]')];
    if (!btns.length) return;
    if (!btns.some(b => b.dataset.pane === pane)) pane = btns[0].dataset.pane;
    panes[view] = pane;
    btns.forEach(b => { const on = b.dataset.pane === pane; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    sec.querySelectorAll(':scope > .pane').forEach(el => { el.hidden = el.dataset.pane !== pane; });
  }
  document.querySelectorAll('.seg').forEach(nav => {
    const view = nav.closest('section').id;
    const btns = [...nav.querySelectorAll('[data-pane]')];
    btns.forEach((b, k) => {
      b.onclick = () => { picked[view] = true; setPane(view, b.dataset.pane); toHash(); window.scrollTo(0, 0); };
      b.onkeydown = e => { // arrow keys move between tabs
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const nb = btns[(k + d + btns.length) % btns.length];
        nb.click(); nb.focus();
      };
    });
    setPane(view);
  });
  // The tab, and the tab inside it once one is chosen, is kept in the address (#song, #more/sync),
  // so a screen can be linked to or bookmarked.
  function fromHash() {
    const [view, p] = decodeURIComponent(location.hash.slice(1)).toLowerCase().split('/');
    if (!TABS.includes(view)) return null;
    const pane = p && [...$(view).querySelectorAll(':scope > .seg [data-pane]')].map(b => b.dataset.pane).find(x => x.toLowerCase() === p);
    return { view, pane };
  }
  function toHash() {
    if ($(tab).hidden) return; // a lesson or setup is up
    const first = $(tab).querySelector(':scope > .seg [data-pane]')?.dataset.pane;
    const h = `#${tab}${picked[tab] && panes[tab] !== first ? `/${panes[tab]}` : ''}`;
    if (location.hash !== h) history.replaceState(null, '', h);
  }
  window.addEventListener('hashchange', () => {
    const h = fromHash();
    if (h && ui.session.hidden && ui.setup.hidden) show(h.view, h.pane);
  });
  let offlineReady = null; // set by the offline section
  function show(view, pane) {
    hideWordCard();
    if (view === 'home') view = tab;
    if (view === 'words' && S.gender && !S.guideSeen && !inSession) setTimeout(() => { if (!S.guideSeen && !inSession) openGuide(); }, 400);
    // A tab whose button is hidden has no content for this language yet (index.html): open Words.
    if (document.querySelector(`#tabbar [data-tab="${view}"]`)?.hidden) { view = 'words'; pane = undefined; }
    if (TABS.includes(view)) tab = view;
    if (pane) { setPane(view, pane); if (pane !== 'first') picked[view] = true; }
    for (const v of ['setup', 'session', ...TABS]) $(v).hidden = v !== view;
    $('tabbar').hidden = !TABS.includes(view);
    document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === view ? 'page' : 'false'));
    if (TABS.includes(view)) renderHome();
    ui.pause.textContent = '⏸';
    ui.pause.setAttribute('aria-label', 'Pause');
    toHash();
    window.scrollTo(0, 0);
  }
  // Tapping the tab you're already on goes back to its first pane (e.g. Words › Progress → Learn).
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.onclick = () => {
    const again = !$(b.dataset.tab).hidden;
    show(b.dataset.tab, again ? 'first' : undefined);
  });
  // One-line status on Today; tap it to open More.
  function renderChip() {
    const el = $('statusChip');
    if (!el) return;
    try { void sync; } catch { return; } // sync section not initialised yet
    const parts = [];
    if (!profile || !SYNC_URL) parts.push('Saved on this device');
    else if (sync.error) parts.push('Saved here · sync will retry');
    else parts.push(sync.last ? '✓ Synced' : 'Syncing…');
    if (offlineReady === true) parts.push('offline ready');
    el.textContent = parts.join(' · ');
  }
  $('statusChip').onclick = () => show('more', 'sync');
  // The word card closes with ✕, Escape, or a tap anywhere else (a tapped word opens its own card).
  $('wordCardClose').onclick = hideWordCard;
  document.addEventListener('click', e => { if (!$('wordCard').hidden && !e.target.closest('#wordCard, .tap')) hideWordCard(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('wordCard').hidden) { hideWordCard(); e.stopImmediatePropagation(); } }, true);
  function stage(kind, label, prompt, rom) {
    ui.orb.dataset.stage = kind; ui.glyph.dataset.stage = kind;
    ui.orbLabel.textContent = label; ui.glyphLabel.textContent = label;
    if (prompt !== undefined) ui.prompt.textContent = prompt ? `“${prompt}”` : '';
    // Follow-along text: allowed while the meaning or the romanization is on screen (never in a
    // "what does it mean / how do you say" moment). It stays up for the same phrase, e.g. while repeating.
    if (prompt !== undefined || rom !== undefined) {
      reveal = !!(prompt || rom);
      if (!reveal || rom === undefined || (prompt !== undefined && lyric && prompt !== lyric.prompt)) hideLyric();
      if (prompt !== undefined) stagePrompt = prompt;
    }
    if (rom !== undefined || !glyphOn) ui.peek.textContent = S.peek && rom && !lyricShown() ? rom : ''; // a letter's description stays while it is up
  }
  function progress(s) {
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    ui.bar.style.width = pct + '%';
    ui.count.textContent = `${s.done} of ${s.total} done`;
  }
  function streak() {
    let n = 0, back = 0;
    if (!store.log[dayKey()]) back = 1; // today not done yet doesn't break the streak
    while (store.log[dayKey(daysFromNow(-back))]) { n++; back++; }
    return n;
  }
  function renderHome() {
    const nUnits = window.COURSE.units.length;
    // Words
    $('statLearned').textContent = Object.keys(store.items).filter(k => !k.includes('~') && BY_ID[k] && !BY_ID[k].letter).length;
    const allDue = dueIds().length, due = Math.min(allDue, SESSION_REVIEWS);
    $('statDue').textContent = allDue;
    $('forecast').textContent = comingUp(allDue);
    $('statStreak').textContent = streak();
    const unit = nextWordsUnit();
    const fresh = unit != null ? ALL.filter(i => i.unit === unit && !store.items[i.id]).length : 0;
    $('statNew').textContent = fresh;
    $('nextUp').textContent = unit != null ? `${levelOf(UNITS[unit])} · ${UNITS[unit].title}` : 'All words learned';
    const reviewMin = Math.round(due * 0.4), newMin = Math.round(fresh * 1.1);
    $('start').textContent = due && fresh ? '▶  Start: review + new words' : due ? '▶  Start review' : fresh ? '▶  Learn new words' : '▶  Start';
    $('startReview').textContent = due ? `Review only · ${due} cards` : 'No reviews due';
    $('startNew').textContent = fresh ? `New words only · ${fresh}` : 'No new words';
    $('estimate').textContent = due || fresh
      ? `About ${Math.max(1, reviewMin + newMin)} min` + (due ? ` · review ${reviewMin} min` : '') + (fresh ? ` · new words ${newMin} min` : '')
      : 'All done for today. Come back tomorrow.';
    // Talk
    const t = nextTalk();
    const doneTalk = Object.keys(store.lessons).filter(k => DIALOGUES[k]).length;
    $('statTalk').textContent = `${doneTalk} of ${UNITS.filter(x => DIALOGUES[x.key]).length}`;
    $('talkNext').textContent = t != null ? lessonName(t) : 'All lessons done';
    $('talkScene').textContent = t != null ? DIALOGUES[unitKey(t)].scene : 'Replay any lesson from the list below.';
    $('startTalk').hidden = t == null;
    $('talkEstimate').textContent = t != null ? `About ${8 + DIALOGUES[unitKey(t)].lines.length * 2} min · no buttons needed, just listen and speak` : '';
    // Letters
    const lAllDue = dueIds(true).length, lDue = Math.min(lAllDue, SESSION_REVIEWS);
    const lGroup = nextLetterGroup();
    const lFresh = lGroup != null ? LETTERS_ALL.filter(i => i.group === lGroup && !store.items[i.id]).length : 0;
    $('statLettersDue').textContent = lAllDue;
    $('lettersForecast').textContent = comingUp(lAllDue, true);
    $('statLettersNew').textContent = lFresh;
    $('statLettersLearned').textContent = LETTERS_ALL.filter(i => store.items[i.id]).length;
    $('lettersNext').textContent = lGroup != null ? LETTER_GROUPS[lGroup].title : 'Every sound learned';
    $('startLetters').textContent = lDue && lFresh ? '▶  Start: review + new sounds' : lDue ? '▶  Start review' : lFresh ? '▶  Learn new sounds' : '▶  Start';
    $('startLettersReview').textContent = lDue ? `Review only · ${lDue} cards` : 'No reviews due';
    $('startLettersNew').textContent = lFresh ? `New sounds only · ${lFresh}` : 'No new sounds';
    $('lettersEstimate').textContent = lDue || lFresh ? `About ${Math.max(1, Math.round(lDue * 0.3 + lFresh * 0.7))} min` : 'All done for today. Come back tomorrow.';
    renderToday();
    renderLessons();
    renderSongs();
    renderProgress();
    renderVocab();
    renderLetters();
    renderDrills();
    renderChip();
    syncSettings();
  }
  // Words › Today: what to do next, in order. One main thing (Words), then the Talk lesson for a unit
  // whose words are learned, then the optional extras once they are worth doing.
  function renderToday() {
    const box = $('todaySteps');
    if (!box) return;
    box.textContent = '';
    const today = store.log[dayKey()] || 0;
    const due = dueIds().length, unit = nextWordsUnit();
    const steps = [];
    const wordsDone = !due && today >= 10;
    steps.push({
      done: wordsDone,
      what: wordsDone ? 'Words: done for today' : 'Words: press Start',
      why: wordsDone ? `${today} cards today. More new words are there if you want them.` : `About ${Math.max(5, Math.min(20, Math.round(Math.min(due, 30) * 0.4 + 10)))} minutes, every day.`,
      go: wordsDone ? null : ['Start', () => $('start').click()],
    });
    // The Talk lesson for the first unit whose words are learned and whose lesson is not done.
    const ready = UNITS.findIndex(u => DIALOGUES[u.key] && !store.lessons[u.key] && unitLearned(u.key));
    if (ready >= 0) steps.push({ what: `Talk: ${lessonName(ready)}`, why: `You know its words now. About ${8 + DIALOGUES[UNITS[ready].key].lines.length * 2} minutes, hands free.`, go: ['Go', () => { S.talkUnit = UNITS[ready].key; save(); show('talk'); }] });
    else if (unit != null) steps.push({ later: true, what: 'Talk: after this unit', why: `Its lesson opens when you've learned the words of ${UNITS[unit].title.replace(/^Unit \d+ · /, '')}.` });
    // Letters from the second unit on, and Listen once there is something to practise.
    const learnedUnits = UNITS.filter(u => unitLearned(u.key)).length;
    if (learnedUnits >= 1 && nextLetterGroup() != null || dueIds(true).length) steps.push({ optional: true, what: 'Sounds', why: LT.today || 'Five minutes to learn to read.', go: ['Go', () => show('letters', 'learn')] });
    if (openSentences().length >= 4) steps.push({ optional: true, what: 'Listen', why: 'Quick practice the app marks for you.', go: ['Go', () => show('ear')] });
    const toRead = nextText();
    if (toRead) steps.push({ optional: true, what: `Read: ${toRead.title}`, why: 'A short text with words you know.', go: ['Go', () => show('letters', 'read')] });
    const first = steps.findIndex(x => !x.done && !x.later);
    steps.forEach((x, k) => {
      const li = h('li', x.done ? 'done' : k === first ? 'now' : '');
      li.append(h('span', 'num', x.done ? '✓' : String(k + 1)));
      const what = h('span', 'what');
      const b = h('b', null, x.what);
      if (x.optional) b.append(h('span', 'opt', 'optional'));
      what.append(b, h('span', null, x.why));
      li.append(what);
      if (x.go) { const btn = h('button', k === first ? 'primary' : '', x.go[0]); btn.onclick = x.go[1]; li.append(btn); } else li.append(h('span'));
      box.append(li);
    });
  }
  // The short guide: once after setup, and whenever asked for.
  function openGuide() { $('guide').hidden = false; $('guideDone').focus(); }
  function closeGuide() { $('guide').hidden = true; if (!S.guideSeen) { S.guideSeen = true; save(); } }
  $('openGuide').onclick = openGuide;
  $('openGuide2').onclick = openGuide;
  $('guideDone').onclick = closeGuide;
  $('guideClose').onclick = closeGuide;
  $('guide').onclick = e => { if (e.target === $('guide')) closeGuide(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('guide').hidden) { closeGuide(); e.stopImmediatePropagation(); } }, true);

  // Talk lessons in two tabs, A1 and A2; the tab shows the level, so no headings in the lists.
  function renderLessons() {
    const lists = { A1: $('lessonListA1'), A2: $('lessonListA2') };
    // A level with no lessons yet has no tab.
    for (const lv of ['A1', 'A2']) { const b = document.querySelector(`#talk .seg [data-pane="${lv}"]`); if (b) b.hidden = !UNITS.some(u => levelOf(u) === lv && DIALOGUES[u.key]); }
    Object.values(lists).forEach(l => { l.innerHTML = ''; });
    // Open on the level of the next lesson until a tab is picked by hand.
    const t = nextTalk();
    if (!picked.talk && t != null && lists[levelOf(UNITS[t])]) setPane('talk', levelOf(UNITS[t]));
    UNITS.forEach((unit, u) => {
      const d = DIALOGUES[unit.key];
      const list = lists[levelOf(unit)];
      if (!d || !list) return;
      const done = store.lessons[unit.key];
      const row = document.createElement('div');
      row.className = 'lesson-row level-' + levelOf(unit) + (done ? ' done' : '');
      const text = document.createElement('div');
      text.className = 'lesson-text';
      const title = document.createElement('b');
      title.textContent = (done ? '✓ ' : '') + lessonName(u);
      const scene = document.createElement('span');
      scene.className = 'muted small';
      scene.textContent = d.scene;
      text.append(title, scene);
      const b = document.createElement('button');
      b.className = 'study-next';
      b.textContent = done ? 'Replay' : 'Play';
      b.onclick = () => startTalk(u);
      row.append(text, b);
      list.appendChild(row);
    });
    for (const l of Object.values(lists)) if (!l.children.length) l.innerHTML = '<p class="muted small">No lessons here yet.</p>';
  }

  // ---------- Song: learn lyrics line by line ----------
  const SONGS = window.SONGS || [];
  async function sayText(text, folder, rate) {
    currentText = text; currentFolder = folder;
    checkpoint(); await speakThai(text, folder, rate); checkpoint();
  }
  async function runSong(song) {
    const folder = voiceOf('A');
    const t0 = Date.now();
    talkMode = true;
    ui.unit.textContent = song.title;
    setBar('line');
    const lines = song.sections.flatMap(sec => sec.lines.map(l => ({ ...l, section: sec.name })));
    phase('Key words', 2);
    await narrate(`${song.titleEn}. First, the key words.`);
    for (const w of song.words) {
      await step(async () => {
        stage('listen', 'Listen', w.en, w.rom);
        await en(w.en);
        await sayText(w.th, folder);
        stage('speak', 'Repeat', w.en, w.rom);
        await wait(repeatGap(w.th));
      });
    }
    if (song.more.length) {
      phase('Other words', 6);
      await narrate('Now the other words in the song, including the small words that hold the lines together.');
      for (const w of song.more) {
        await step(async () => {
          stage('listen', 'Listen', w.en, w.rom);
          await en(w.en);
          await sayText(w.th, folder);
          stage('speak', 'Repeat', w.en, w.rom);
          await wait(repeatGap(w.th));
        });
      }
    }
    if (lines.length) await narrate('Now the lines, one at a time. Spoken, not sung, so you hear every word.');
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
      phase(`${L.section} · line ${i + 1} of ${lines.length}`, 10 + Math.round((75 * i) / lines.length));
      await step(async () => {
        stage('listen', L.section, L.en, L.rom);
        await en(L.en);
        await sayText(L.th, folder);
        await wait(400);
        const chunks = needsBuilding(L.rom) ? L.th.split(' ').filter(Boolean) : [L.th];
        const steps = [];
        for (let k = chunks.length - 1; k >= 0; k--) steps.push(chunks.slice(k).join(' '));
        if (steps.length > 1) await en('From the end.');
        for (const st of steps) {
          const rom = st === L.th ? L.rom : suffixRom(L.th, L.rom, st);
          stage('listen', 'Listen', L.en, rom);
          await sayText(st, folder);
          stage('speak', 'Repeat', L.en, rom);
          await wait(repeatGap(st) * (st === L.th ? 1 : 0.6));
        }
      });
      if (i > 0) {
        // Chaining: songs are remembered in order, so hear the previous line and say this one.
        await step(async () => {
          stage('listen', 'Listen', '');
          await en('What comes next?');
          await sayText(lines[i - 1].th, folder);
          stage('speak', 'Say the next line', lines[i - 1].en);
          await wait(S.pause * 1000 + L.th.length * 50);
          stage('listen', 'Listen', L.en, L.rom);
          await sayText(L.th, folder);
          stage('speak', 'Repeat', L.en, L.rom);
          await wait(repeatGap(L.th));
        });
      }
      if ((i + 1) % 3 === 0 || i === lines.length - 1) {
        await narrate('From the top.');
        for (let k = 0; k <= i; k++) {
          await step(async () => {
            stage('speak', 'Say it', lines[k].en);
            await wait(S.pause * 750 + lines[k].th.length * 40);
            stage('listen', 'Listen', lines[k].en, lines[k].rom);
            await sayText(lines[k].th, folder);
            await wait(300);
          });
        }
      }
    }
    if (lines.length) {
      phase('All together', 92);
      await narrate('The whole song, spoken. Then sing it with the recording.');
    }
    for (const L of lines) await step(async () => { stage('listen', L.section, L.en, L.rom); await sayText(L.th, folder); await wait(500); });
    store.songs[song.id] = Date.now();
    store.log[dayKey()] = (store.log[dayKey()] || 0) + (lines.length || song.words.length + song.more.length);
    store.secs[dayKey()] = (store.secs[dayKey()] || 0) + Math.round((Date.now() - t0 - run.pausedMs) / 1000);
    save();
    phase('Done', 100);
  }
  async function startSong(id) {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    const song = SONGS.find(x => x.id === id);
    if (!song) return;
    beginSession();
    try {
      await runSong(song);
      stage('listen', 'Done!', '');
      setBar('none');
      await narrate(song.sections.length ? 'Now open the recording and sing along.' : 'Now open the recording and listen for these words as you sing along.');
    } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }
  function renderSongs() {
    const box = $('songList');
    const showRom = $('songRom').checked;
    // Nothing new to show: leave it alone, so a video that is playing and an open word list stay.
    const now = JSON.stringify([showRom, SONGS.map(s => !!store.songs[s.id])]);
    if (box.dataset.shown === now) return;
    box.dataset.shown = now;
    box.innerHTML = '';
    for (const song of SONGS) {
      const card = document.createElement('div');
      card.className = 'card song';
      const h = document.createElement('h2');
      h.className = 'card-title';
      h.textContent = `${store.songs[song.id] ? '✓ ' : ''}${song.title} · ${song.titleEn}`;
      const artist = document.createElement('p');
      artist.className = 'muted small';
      artist.textContent = song.artist;
      const about = document.createElement('p');
      about.className = 'small';
      about.textContent = song.about || '';
      const row = document.createElement('div');
      row.className = 'row';
      const learn = document.createElement('button');
      learn.className = 'primary';
      const wordsOnly = !song.sections.length; // no lyrics here: the lesson teaches the words, the lyrics are read at the source
      learn.textContent = store.songs[song.id] ? 'Learn it again' : wordsOnly ? 'Learn the words' : 'Learn the song';
      learn.onclick = () => startSong(song.id);
      row.appendChild(learn);
      if (song.video) {
        const sing = document.createElement('button');
        sing.textContent = 'Sing along';
        sing.onclick = () => {
          const old = card.querySelector('.video');
          if (old) { old.remove(); return; }
          const wrap = document.createElement('div');
          wrap.className = 'video';
          wrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(song.video)}" title="${song.titleEn}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
          card.insertBefore(wrap, lyrics);
        };
        row.appendChild(sing);
      }
      if (song.source) {
        const a = document.createElement('a');
        a.href = song.source; a.target = '_blank'; a.rel = 'noopener';
        a.className = 'link-btn';
        a.textContent = song.sourceLabel || (song.video ? 'MP3 and chords' : 'Recording, MP3 and chords');
        row.appendChild(a);
      }
      const lyrics = document.createElement('div');
      lyrics.className = 'lyrics follow';
      for (const sec of song.sections) {
        const sh = document.createElement('p');
        sh.className = 'muted small section-name';
        sh.textContent = sec.name;
        lyrics.appendChild(sh);
        for (const L of sec.lines) {
          const line = document.createElement('div');
          line.className = 'lyric-row';
          const play = document.createElement('button');
          play.className = 'play';
          play.textContent = '▶';
          play.setAttribute('aria-label', `Play: ${L.en}`);
          const txt = document.createElement('div');
          txt.className = 'lyric-text';
          const th = document.createElement('span');
          th.className = 'thai'; th.lang = LANG.code;
          th.textContent = L.th;
          txt.appendChild(th);
          const r = document.createElement('span');
          if (showRom) {
            const line2 = document.createElement('span');
            line2.className = 'muted small vocab-rom';
            r.textContent = L.rom;
            const en = document.createElement('span');
            en.className = 'en';
            en.textContent = ` · ${L.en}`;
            line2.append(r, en);
            txt.appendChild(line2);
          }
          play.onclick = () => { if (run && !run.paused) togglePause(); silence(); endPlayback?.(); speakThai(L.th, voiceOf('A'), undefined, { box: null, th, rom: r, en: txt.querySelector('.en'), gloss: glossOf(L) }).catch(() => {}); };
          line.append(play, txt);
          lyrics.appendChild(line);
        }
      }
      const words = document.createElement('details');
      words.className = 'follow';
      words.open = wordsOnly;
      const ws = document.createElement('summary');
      ws.textContent = `Words in this song (${song.words.length + song.more.length}) · also in Words as "Song · ${song.titleEn}"`;
      words.appendChild(ws);
      const wordGroup = (title, list) => {
        if (!list.length) return;
        const gh = document.createElement('p');
        gh.className = 'level-head';
        gh.textContent = title;
        words.appendChild(gh);
        for (const w of list) {
          const wr = document.createElement('div');
          wr.className = 'vocab-row';
          const play = document.createElement('button');
          play.className = 'play'; play.textContent = '▶';
          play.setAttribute('aria-label', `Play: ${w.en}`);
          const t = document.createElement('span');
          t.className = 'vocab-text';
          const th = document.createElement('span');
          th.className = 'thai'; th.lang = LANG.code;
          th.textContent = w.th;
          const line2 = document.createElement('span');
          line2.className = 'muted small vocab-rom';
          const r = document.createElement('span');
          r.textContent = w.rom;
          const en = document.createElement('span');
          en.className = 'en';
          en.textContent = ` · ${w.en}`;
          line2.append(r, en);
          t.append(th, line2);
          play.onclick = () => { if (run && !run.paused) togglePause(); silence(); endPlayback?.(); speakThai(w.th, voiceOf('A'), undefined, { box: null, th, rom: r, en, gloss: glossOf(w) }).catch(() => {}); };
          wr.append(play, t);
          words.appendChild(wr);
        }
      };
      wordGroup('Key words', song.words);
      wordGroup('Other words and particles', song.more);
      card.append(h, artist, about, row, lyrics, words);
      box.appendChild(card);
    }
    $('songIntro').hidden = SONGS.length > 0;
  }
  $('songRom').onchange = renderSongs;

  // ---------- vocabulary list ----------
  const vocabOpen = new Map();
  // Rows are only made for units that are open (the rest when opened), and a search opens units only
  // until about this many matches show: rebuilding all ~1000 rows on every key froze slower phones.
  const SEARCH_OPEN_ROWS = 80;
  let vocabTimer = 0; // a search waiting for typing to pause
  function renderVocab() {
    clearTimeout(vocabTimer);
    // Looks in the meaning, the pronunciation and the word itself; accents and marks may be left out.
    const plain = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const q = plain($('vocabSearch').value.trim());
    const learnedOnly = $('vocabLearned').checked;
    const showRom = $('vocabRom').checked;
    const list = $('vocabList');
    list.innerHTML = '';
    const current = nextWordsUnit() ?? 0;
    let lastLevel = null, shown = 0;
    window.COURSE.units.forEach((u, ui_) => {
      const items = ALL.filter(i => i.unit === ui_)
        .filter(i => !learnedOnly || store.items[i.id])
        .filter(i => !q || [i.en, romOf(i), thOf(i)].some(t => plain(t).includes(q)));
      if (!items.length) return;
      if (levelOf(u) !== lastLevel) {
        lastLevel = levelOf(u);
        const h = document.createElement('p');
        h.className = 'level-head';
        h.textContent = LEVEL_NAMES[lastLevel] || lastLevel;
        list.appendChild(h);
      }
      const det = document.createElement('details');
      det.className = 'level-' + levelOf(u);
      det.open = q ? shown < SEARCH_OPEN_ROWS : vocabOpen.get(ui_) ?? ui_ === current;
      if (det.open) shown += items.length;
      det.ontoggle = () => { if (det.open) fillRows(); };
      const sum = document.createElement('summary');
      if (!q) keepOpen(vocabOpen, ui_, det, sum); // units a search opened aren't remembered
      const name = document.createElement('span');
      name.className = 'unit-name';
      name.textContent = `${u.title} (${items.length})`;
      sum.appendChild(name);
      if (!inSession) {
        const fresh = hasNewWords(ui_);
        const b = document.createElement('button');
        b.className = 'study-next' + (fresh && S.focusUnit === u.key ? ' on' : '');
        b.textContent = fresh ? 'Learn' : 'Replay';
        b.title = fresh ? 'Learn this unit now; the daily Start continues with it' : 'Practise this unit again (its review schedule is not changed)';
        b.onclick = e => { e.preventDefault(); startUnit(ui_); };
        sum.appendChild(b);
      }
      det.appendChild(sum);
      let filled = false;
      const fillRows = () => { if (filled) return; filled = true; for (const it of items) {
        const row = document.createElement('div');
        row.className = 'vocab-row';
        const play = document.createElement('button');
        play.className = 'play';
        play.textContent = '▶';
        play.setAttribute('aria-label', `Play: ${it.en}`);
        play.onclick = () => playVocab(it, play);
        const text = document.createElement('span');
        text.className = 'vocab-text';
        const enEl = document.createElement('span');
        enEl.className = 'en follow';
        enEl.textContent = it.en;
        text.appendChild(enEl);
        if (showRom) {
          const r = document.createElement('span');
          r.className = 'muted small vocab-rom';
          r.textContent = romOf(it);
          text.appendChild(r);
        }
        const dot = document.createElement('span');
        dot.className = `dot ${strength(it.id)}`;
        dot.title = strength(it.id);
        row.append(play, text, dot);
        det.appendChild(row);
      } };
      if (det.open) fillRows();
      list.appendChild(det);
    });
    if (!list.children.length) list.innerHTML = '<p class="muted small">Nothing here yet. Phrases appear as you learn them.</p>';
  }
  let lastVocab = null; // id of the phrase last played from the list, so a second tap plays it slow
  function playVocab(it, btn) {
    if (run && !run.paused) togglePause(); // listening to the list pauses the lesson
    silence();
    const slow = lastVocab === it.id;
    lastVocab = slow ? null : it.id;
    if (btn) { btn.textContent = slow ? '🐢' : '▶'; btn.title = slow ? 'Slow. Tap again for normal speed' : 'Tap again for slow'; }
    sayRaw(it.th, voiceFolder(), slow ? slowRate() : undefined, btn ? rowTarget(btn.closest('.vocab-row')) : undefined).catch(() => {});
  }

  // Strength of a phrase, from its review interval.
  function strength(id) {
    const cards = [store.items[id], store.items[id + '~r']].filter(Boolean);
    if (!cards.length) return 'new';
    const iv = Math.min(...cards.map(c => c.interval));
    return iv >= 21 ? 'mastered' : iv >= 7 ? 'known' : 'learning';
  }
  // Progress lives with what it measures: phrases under Words › Progress, letters under Letters › Progress.
  function renderProgress() {
    const units = $('units'), letterUnits = $('letterUnits');
    units.innerHTML = '';
    letterUnits.innerHTML = '';
    const addRow = (title, shown, items, what, box = units) => {
      const c = { learning: 0, known: 0, mastered: 0, new: 0 };
      items.forEach(i => c[strength(i.id)]++);
      const pct = k => (c[k] / items.length) * 100 + '%';
      const row = document.createElement('div');
      row.className = 'unit-row';
      row.innerHTML = `<div class="unit-head"><span></span><span class="muted small">${items.length - c.new} / ${items.length}</span></div>
        <div class="stack" role="img" aria-label="${c.mastered} mastered, ${c.known} known, ${c.learning} learning, ${c.new} new">
          <i class="mastered" style="width:${pct('mastered')}"></i><i class="known" style="width:${pct('known')}"></i><i class="learning" style="width:${pct('learning')}"></i></div>`;
      row.querySelector('.unit-head span').textContent = shown;
      const weak = items.filter(i => ['new', 'learning'].includes(strength(i.id)));
      if (weak.length) {
        const b = document.createElement('button');
        b.className = 'link small';
        b.textContent = what === 'phrases' ? 'I know this unit' : 'I know these';
        b.onclick = () => {
          if (!confirm(`Mark the ${weak.length} new or learning ${what} in "${title}" as known? They'll come back for review in a week.`)) return;
          weak.forEach(i => markKnown(i.id));
          save(); renderHome();
        };
        row.querySelector('.unit-head').appendChild(b);
      }
      box.appendChild(row);
    };
    window.COURSE.units.forEach((u, ui_) => addRow(u.title, u.title + (store.lessons[u.key] ? '  ✓' : ''), ALL.filter(i => i.unit === ui_), 'phrases'));
    LETTER_GROUPS.forEach((g, gi) => addRow(g.title, g.title, LETTERS_ALL.filter(i => i.group === gi), 'letters', letterUnits));

    const days = [];
    for (let k = 13; k >= 0; k--) { const t = daysFromNow(-k); days.push({ t, n: store.log[dayKey(t)] || 0 }); }
    const max = Math.max(1, ...days.map(d => d.n));
    const act = $('activity');
    act.innerHTML = '';
    days.forEach(d => {
      const b = document.createElement('div');
      b.className = 'day' + (d.n ? '' : ' empty');
      b.style.height = Math.max(4, (d.n / max) * 60) + 'px';
      b.title = `${new Date(d.t).toLocaleDateString()}: ${d.n} cards`;
      act.appendChild(b);
    });

    const totalCards = Object.values(store.log).reduce((a, b) => a + b, 0);
    const totalMin = Math.round(Object.values(store.secs).reduce((a, b) => a + b, 0) / 60);
    const mastered = ALL.filter(i => strength(i.id) === 'mastered').length;
    const lettersKnown = LETTERS_ALL.filter(i => ['known', 'mastered'].includes(strength(i.id))).length;
    const lettersSeen = LETTERS_ALL.filter(i => store.items[i.id]).length;
    $('totals').textContent = `${totalCards} cards reviewed · ${totalMin} min studied · ${mastered} phrases mastered · ${Object.keys(store.log).length} days practised · ${streak()}-day streak`;
    $('letterTotals').textContent = `${lettersSeen} of ${LETTERS_ALL.length} sounds started · ${lettersKnown} known or mastered`;
  }
  function renderVoiceInfo() {
    const el = document.getElementById('voiceInfo');
    if (!el) return;
    if (Object.keys(window.AUDIO || {}).length) { el.textContent = ''; el.className = ''; return; } // recordings cover the course
    if (!synth) { el.textContent = 'Your browser can’t speak. Use Chrome, Edge or Safari.'; el.className = 'warn'; return; }
    if (!voices.th) {
      el.innerHTML = `No ${LANG.name} voice found on this device. For the best voices open this page in <b>Microsoft Edge</b>, or install ${LANG.name} speech: Windows Settings → Time & language → Speech; Android/iOS: add ${LANG.name} text-to-speech.`;
      el.className = 'warn';
    } else {
      el.textContent = `${LANG.name} voice: ${voices.th.name}`;
      el.className = 'muted';
    }
  }
  function syncSettings() {
    $('setGender').value = S.gender || 'male';
    $('setPartner').value = S.partner || 'male';
    $('setNative').checked = S.native !== false;
    $('nativeCount').textContent = nativeCount();
    $('setRate').value = S.thaiRate; $('rateVal').textContent = S.thaiRate.toFixed(2) + '×';
    $('setPause').value = S.pause; $('pauseVal').textContent = S.pause + ' s';
    $('setMic').checked = S.mic && !!SR; $('setMic').disabled = !SR;
    $('micNote').textContent = SR ? `(needs internet: your voice goes to ${speechService()})` : '(not supported in this browser — try Chrome)';
    $('setHands').checked = S.handsFree;
    if (inSession) setBar(barMode);
    renderAuto();
    $('setPeek').checked = S.peek;
    $('setFollow').checked = S.follow;
  }

  $('setGender').onchange = e => { S.gender = e.target.value; save(); };
  $('setPartner').onchange = e => { S.partner = e.target.value; save(); };
  $('setNative').onchange = e => { S.native = e.target.checked; save(); };
  function nativeCount() {
    const n = Object.keys(NATIVE).length;
    return n ? `(${n} phrase${n === 1 ? '' : 's'} recorded by a native speaker so far)` : '(none yet)';
  }
  $('setRate').oninput = e => { S.thaiRate = +e.target.value; $('rateVal').textContent = S.thaiRate.toFixed(2) + '×'; save(); };
  $('setPause').oninput = e => { S.pause = +e.target.value; $('pauseVal').textContent = S.pause + ' s'; save(); };
  $('setMic').onchange = e => { S.mic = e.target.checked; save(); };
  $('setHands').onchange = e => { S.handsFree = e.target.checked; save(); renderAuto(); };
  // Auto: mark every phrase OK and keep going, for listening without using your hands.
  function renderAuto() {
    const b = $('autoBtn');
    b.textContent = S.handsFree ? '✓ Auto' : 'Auto';
    b.classList.toggle('on', !!S.handsFree);
    b.setAttribute('aria-pressed', String(!!S.handsFree));
  }
  $('autoBtn').onclick = () => {
    S.handsFree = !S.handsFree;
    save();
    renderAuto();
    $('setHands').checked = S.handsFree;
    ui.feedback.textContent = S.handsFree ? 'Auto on: phrases are marked OK and the session keeps going.' : 'Auto off: rate each phrase yourself.';
    if (inSession) setBar(barMode);
    if (S.handsFree && run?.canGrade && !run.paused && ui.orb.dataset.stage === 'grade') { run.grade = 'ok'; } // waiting on a rating right now: move on
  };
  $('setPeek').onchange = e => { S.peek = e.target.checked; save(); };
  $('setFollow').onchange = e => { S.follow = e.target.checked; save(); if (!S.follow) hideLyric(); };
  $('testVoice').onclick = () => { silence(); sayRaw(LANG.testPhrase, voiceFolder()).catch(() => {}); };
  // Search once typing pauses, not on every key.
  $('vocabSearch').oninput = () => { clearTimeout(vocabTimer); vocabTimer = setTimeout(renderVocab, 250); };
  $('vocabLearned').onchange = renderVocab;
  $('vocabRom').onchange = renderVocab;
  $('reset').onclick = () => {
    if (!confirm(`Erase all your progress${syncOn() ? ', on every device where you use this name' : ''}? This can’t be undone.`)) return;
    store.items = {}; store.log = {}; store.secs = {}; store.lessons = {}; store.songs = {};
    delete S.focusUnit; delete S.talkUnit; delete S.letterFocus;
    store.reset = Date.now(); // the other devices and the server drop what is older than this
    save(); renderHome();
  };
  // Back up: with a key it saves straight to the folder; without, it downloads <name>.json to upload there.
  $('exportBtn').onclick = () => {
    downloadBackup();
    $('backupHelp').hidden = false;
  };
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.items || typeof data.items !== 'object') throw new Error('not a progress file');
      if (!confirm('Replace the progress on this device with the backup?')) return;
      store.items = data.items; store.log = data.log || {}; store.secs = data.secs || {};
      store.lessons = data.lessons || store.lessons; store.songs = data.songs || store.songs;
      Object.assign(S, data.settings || {});
      save(); renderHome();
    } catch (err) { alert('Could not read that file: ' + err.message); }
  };

  // ---------- the learner's folder: users/<name>.json ----------
  const myLink = () => new URL(`${profile}`, new URL('./', location.href)).href;
  async function pullFolder() {
    if (!profile) return;
    try {
      const r = await fetch(`users/${profile}.json`, { cache: 'no-store' });
      if (!r.ok) return;
      const data = await r.json();
      merge(data);
      if (!S.gender && data.settings?.gender) Object.assign(S, data.settings);
      save();
      if (!inSession && !ui.setup.hidden && S.gender) show('home');
      else if (!inSession && ui.session.hidden && ui.setup.hidden) renderHome();
    } catch {}
  }
  function downloadBackup() {
    const blob = new Blob([JSON.stringify({ ...store, profile, name: S.name }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${profile || 'learner'}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- live sync (Cloudflare Worker, see worker/) ----------
  // Every learner is synced by the name in their link: nothing to connect. Each save is pushed a
  // moment later; a WebSocket to the learner's object says when another device saved, and we pull.
  // Off ('') until this project's own worker is deployed (see worker/); then put its URL here.
  // Local testing: `npx wrangler dev` in worker/ serves http://localhost:8787.
  const SYNC_URL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : (window.LANG?.syncUrl || '');
  const SYNC_KEY = 'lithuanian-ear-sync';
  const DEVICE = Math.random().toString(36).slice(2, 8);
  let sync;
  try { sync = JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch { sync = {}; }
  if (sync.token) sync = {}; // the old GitHub-key backup is gone
  const saveSync = () => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(sync)); } catch {} };
  let syncing = false, pushTimer = null, pushAgain = false, pullAgain = false, ws = null, wsTimer = null, pollTimer = null;
  const syncOn = () => !!SYNC_URL && !!profile && navigator.onLine !== false;

  // Newest change wins per phrase; daily activity keeps the larger count.
  // After a reset, only what came later counts, wherever it was saved.
  function since(d, t) {
    const later = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v > t));
    const days = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => { const [y, m, n] = k.split('-').map(Number); return Date.UTC(y, m - 1, n) > t + 14 * 3600000; }));
    return { ...d, items: Object.fromEntries(Object.entries(d.items || {}).filter(([, v]) => (v.updated || 0) > t)), log: days(d.log), secs: days(d.secs), lessons: later(d.lessons), songs: later(d.songs) };
  }
  function merge(remote) {
    const here = store.reset || 0, there = remote.reset || 0;
    if (there > here) { Object.assign(store, since(store, there)); store.reset = there; }
    else if (here > there) remote = since(remote, here);
    for (const [id, r] of Object.entries(remote.items || {})) {
      const l = store.items[id];
      if (!l || (r.updated || 0) > (l.updated || 0) || ((r.updated || 0) === (l.updated || 0) && r.reps > l.reps)) store.items[id] = r;
    }
    for (const k of ['log', 'secs']) {
      for (const [d, v] of Object.entries(remote[k] || {})) store[k][d] = Math.max(store[k][d] || 0, v);
    }
    for (const k of ['lessons', 'songs']) {
      for (const [id, v] of Object.entries(remote[k] || {})) if (!/^\d+$/.test(id)) store[k][id] = Math.max(store[k][id] || 0, v);
    }
  }
  function renderSync(msg) {
    if (msg !== undefined) $('syncStatus').textContent = msg;
    else if (!profile) $('syncStatus').textContent = '';
    else if (!SYNC_URL) $('syncStatus').textContent = 'Saved on this device. Syncing between devices is not set up yet; use the backup file to move your progress.';
    else if (sync.error) $('syncStatus').textContent = `Could not sync: ${sync.error}. Saved on this device; it will retry.`;
    else if (sync.last) $('syncStatus').textContent = `Synced as ${profile} · last ${new Date(sync.last).toLocaleTimeString()}`;
    else $('syncStatus').textContent = `Syncing as ${profile}…`;
    renderChip();
  }
  // A device that is not set up yet (no gender chosen) sends no settings, so it never wipes the
  // learner's real settings from the server; it takes them from there instead.
  const snapshot = () => JSON.stringify({ name: S.name, items: store.items, log: store.log, secs: store.secs, lessons: store.lessons, songs: store.songs, reset: store.reset, ...(S.gender ? { settings: S } : {}) });
  async function api(method, body) {
    const r = await fetch(`${SYNC_URL}/u/${encodeURIComponent(profile)}`, {
      method, cache: 'no-store',
      headers: { 'X-Device': DEVICE, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body,
    });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`sync server said ${r.status}`);
    return r.json();
  }
  const progressNow = () => JSON.stringify([store.items, store.log, store.secs, store.lessons, store.songs]);
  function applyRemote(data) {
    if (!data) return;
    const before = progressNow();
    merge(data);
    if (!S.gender && data.settings?.gender) Object.assign(S, data.settings);
    sync.last = Date.now(); delete sync.error;
    saveSync(); save(false);
    if (!inSession && !ui.setup.hidden && S.gender) show('home');
    else if (!inSession && ui.session.hidden && ui.setup.hidden && progressNow() !== before) renderHome();
  }
  // Push: this device's progress, merged on the server; what comes back is the union of all devices.
  async function pushNow() {
    if (!syncOn()) return;
    if (syncing) { pushAgain = true; return; }
    syncing = true;
    try { applyRemote(await api('PUT', snapshot())); renderSync(); }
    catch (e) { sync.error = e.message; saveSync(); renderSync(); }
    finally {
      syncing = false;
      if (pushAgain) { pushAgain = false; pushNow(); }
      else if (pullAgain) { pullAgain = false; pullNow(); }
    }
  }
  async function pullNow() {
    if (!syncOn()) return;
    if (syncing) { pullAgain = true; return; }
    syncing = true;
    try { applyRemote(await api('GET')); renderSync(); }
    catch (e) { sync.error = e.message; saveSync(); renderSync(); }
    finally { syncing = false; if (pushAgain) { pushAgain = false; pushNow(); } }
  }
  // Called from save(): a burst of grades becomes one push.
  function queuePush() {
    try { if (!syncOn()) return; } catch { return; } // save() runs during start-up, before this section
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, 1500);
  }
  // Live: the learner's object tells us when any other device saved.
  function connectLive() {
    if (!SYNC_URL || !profile || ws) return;
    try {
      ws = new WebSocket(`${SYNC_URL.replace(/^http/, 'ws')}/u/${encodeURIComponent(profile)}/ws`);
      ws.onmessage = e => {
        if (e.data === 'pong') return;
        try { const d = JSON.parse(e.data); if (d.from !== DEVICE && !run) pullNow(); } catch {}
      };
      ws.onclose = ws.onerror = () => { ws = null; clearTimeout(wsTimer); wsTimer = setTimeout(connectLive, 5000); };
    } catch { ws = null; }
  }
  // Fallback while the socket is down: a slow poll.
  pollTimer = setInterval(() => { if (!ws && !run && document.visibilityState === 'visible') pullNow(); }, 30000);
  setInterval(() => { try { ws?.send('ping'); } catch {} }, 50000);
  // The personal link: copy it, or show it as a QR code for another device to scan.
  function loadQrLib() {
    if (window.qrcode) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'app/vendor/qrcode.min.js';
      s.onload = res; s.onerror = () => rej(new Error('could not load the QR code maker'));
      document.head.appendChild(s);
    });
  }
  function renderMyLink() {
    if (!profile) return;
    $('myLink').textContent = myLink().replace(/^https?:\/\//, '');
    $('myLink').href = myLink();
    $('backupFile').textContent = `${profile}.json`;
  }
  $('copyLink').onclick = async () => {
    try { await navigator.clipboard.writeText(myLink()); $('copyLink').textContent = 'Copied'; setTimeout(() => ($('copyLink').textContent = 'Copy'), 1500); }
    catch { prompt('Copy your link:', myLink()); }
  };
  $('qrLink').onclick = async () => {
    const box = $('myQR');
    if (!box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
    await loadQrLib();
    const qr = window.qrcode(0, 'M');
    qr.addData(myLink());
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 3, scalable: true });
    box.hidden = false;
  };
  $('syncBtn').onclick = () => { renderSync('Syncing…'); pushNow(); };
  window.addEventListener('online', () => { delete sync.error; pushNow(); connectLive(); });

  renderMyLink();
  pullFolder();
  renderSync();
  // A new device for this learner pulls first; one already in use pushes what it has (and gets the rest back).
  if (S.gender) pushNow(); else pullNow();
  connectLive();
  // Coming back to the app (e.g. after practising on the other device): pull the latest.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || run) return;
    pullNow(); connectLive(); pullFolder();
  });
  // A unique id behind the visible name (e.g. wonil-k3f9), saved automatically; nobody needs to know it.
  function newSlug(name) {
    const base = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'learner';
    return `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  function useProfile(slug) {
    try { localStorage.setItem(PROFILE_KEY, slug); } catch {}
    location.reload();
  }
  document.querySelectorAll('[data-gender]').forEach(b => b.onclick = () => {
    const name = $('nameInput').value.trim();
    if (!name) { $('nameInput').focus(); $('nameInput').placeholder = 'Type your name first'; return; }
    const slug = urlUser || newSlug(name);
    try {
      const key = `${BASE_KEY}:${slug}`;
      let data = JSON.parse(localStorage.getItem(key) || 'null');
      // The first learner inherits any progress made before profiles existed.
      if (!data) data = profiles.length ? {} : JSON.parse(localStorage.getItem(BASE_KEY) || '{}');
      const partner = document.querySelector('input[name="partner"]:checked')?.value || 'male';
      data.settings = { ...(data.settings || {}), name, gender: b.dataset.gender, partner };
      localStorage.setItem(key, JSON.stringify(data));
      if (!profiles.some(p => p.slug === slug)) profiles.push({ slug, name });
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch {}
    useProfile(slug);
  });
  // Someone who is already a learner on another device becomes that learner here by the name in their
  // personal link; their progress then arrives from the sync server.
  $('openLink').onclick = () => {
    // The name alone, or the whole link pasted in (…/dana-k3f9 or …?u=dana-k3f9).
    const raw = $('linkName').value.trim(), m = raw.match(/[?&]u=([^&#]+)/);
    const name = (m ? m[1] : raw.replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/^.*\//, '')).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
    if (!name) return $('linkName').focus();
    location.href = new URL(`?u=${encodeURIComponent(name)}`, location.href).href;
  };
  $('linkName').onkeydown = e => { if (e.key === 'Enter') $('openLink').click(); };
  if (urlUser) $('haveLink').hidden = true;
  // Opened by personal link: other learners on this device can be folded into this one by hand.
  const others = urlUser ? profiles.filter(p => p.slug !== urlUser) : profiles;
  for (const p of others) {
    const b = document.createElement('button');
    b.className = 'big';
    b.textContent = urlUser ? `Use ${p.name}'s progress` : `I'm ${p.name}`;
    b.onclick = () => {
      if (!urlUser) return useProfile(p.slug);
      if (absorb(p.slug)) { profiles = profiles.filter(x => x.slug !== p.slug); localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); }
      save(); location.reload();
    };
    $('profileList').appendChild(b);
  }
  $('existing').hidden = !others.length;
  if (urlUser && others.length) $('existing').querySelector('h2').textContent = 'Already studied on this device?';
  if (urlUser) $('nameInput').value = S.name || titleCase(urlUser);
  $('whoName').textContent = S.name || profile || '';
  $('whoName').onclick = () => $('switchUser').click(); // tap your name to switch learner
  $('switchUser').onclick = () => {
    try { localStorage.removeItem(PROFILE_KEY); } catch {}
    location.reload();
  };
  $('start').onclick = () => startWords('both');
  $('startReview').onclick = () => startWords('review');
  $('startNew').onclick = () => startWords('new');
  $('startLetters').onclick = () => startLetters('both');
  $('startLettersReview').onclick = () => startLetters('review');
  $('startLettersNew').onclick = () => startLetters('new');
  $('cardClose').onclick = closeLetterCard;
  $('letterCard').onclick = e => { if (e.target === $('letterCard')) closeLetterCard(); };
  $('cardPlay').onclick = () => cardLetter && playLetter(cardLetter, cardTarget());
  // Tap the big letter to hear its name: on the card any time, in a lesson once the name has been given
  // (not while it is the question). In a lesson this pauses it, like tapping a word.
  $('cardGlyph').onclick = () => cardLetter && playLetter(cardLetter, cardTarget());
  ui.glyph.onclick = () => {
    if (soundFront) { if (run && !run.paused) choiceBtns[0]?.click(); return; } // a sound flashcard: turn it over
    if (soundTap) { soundTap(); return; } // its back: the part lights up and the sound is said again
    if (!ui.glyph.classList.contains('tap') || !stageLetterItem) return;
    if (run && !run.paused) togglePause();
    silence();
    endPlayback?.();
    speakThai(stageLetterItem.name, voiceFolder()).catch(() => {});
  };
  for (const el of [$('cardGlyph'), ui.glyph]) {
    el.title = 'Tap to hear it';
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.onclick(); } };
  }
  $('cardGlyph').tabIndex = 0;
  $('cardGlyph').setAttribute('role', 'button');
  $('cardPrev').onclick = () => { const i = LETTERS_ALL.indexOf(cardLetter); if (i > 0) openLetterCard(LETTERS_ALL[i - 1]); };
  $('cardNext').onclick = () => { const i = LETTERS_ALL.indexOf(cardLetter); if (i < LETTERS_ALL.length - 1) openLetterCard(LETTERS_ALL[i + 1]); };
  $('startTalk').onclick = () => startTalk();
  $('stop').onclick = stopSession;
  ui.pause.onclick = togglePause;
  function interrupt() { silence(); try { recognizer?.abort(); } catch {} }
  function pressGrade(g) {
    if (!run || run.paused) return;
    if (run.canGrade) { run.grade = g; interrupt(); }
    else if (g === 'easy' && barMode === 'intro') pressKnow();
    else pressNext();
  }
  function pressKnow() { if (run && !run.paused) { run.skip = true; interrupt(); } }
  document.querySelectorAll('[data-grade]').forEach(b => b.onclick = () => pressGrade(b.dataset.grade));
  $('knowLink').onclick = pressKnow;
  function pressNext() { if (run && !run.paused) { run.next = true; interrupt(); } }
  $('nextLink').onclick = pressNext;
  // The slow replay is there whenever Replay is, and the Pause link says what the ⏸ at the top says.
  new MutationObserver(() => { $('replaySlow').hidden = $('replay').hidden; }).observe($('replay'), { attributes: true, attributeFilter: ['hidden'] });
  $('pauseLink').onclick = togglePause;
  new MutationObserver(() => { $('pauseLink').textContent = ui.pause.textContent === '▶' ? '▶ ' + 'Resume' : '⏸ ' + 'Pause'; }).observe(ui.pause, { childList: true });
  // A button pressed with the mouse or a finger lets go of the focus, so Space pauses the lesson instead of
  // pressing that button again. One reached with Tab keeps it.
  document.addEventListener('click', e => { if (e.detail && !ui.session.hidden) e.target.closest('button')?.blur(); });
  const replay = rate => {
    if (!currentText) return;
    silence();
    const mine = replaying = speakThai(currentText, currentFolder, rate).catch(() => {}).finally(() => { if (replaying === mine) replaying = null; });
  };
  $('replay').onclick = () => replay();
  $('replaySlow').onclick = () => replay(slowRate());
  function setVoice(v) {
    S.voice = v; save();
    const label = VOICE_NAMES[v];
    $('voiceBtn').textContent = { male: `♂ ${LANG.speakers.male}`, female: `♀ ${LANG.speakers.female}`, both: '♂♀ Both' }[v];
    $('voiceBtn').setAttribute('aria-label', `Voice: ${label}`);
    $('setVoice').value = v;
  }
  $('voiceBtn').onclick = () => setVoice(VOICE_ORDER[(VOICE_ORDER.indexOf(S.voice) + 1) % VOICE_ORDER.length]);
  $('setVoice').onchange = e => setVoice(e.target.value);
  setVoice(VOICE_ORDER.includes(S.voice) ? S.voice : 'both');

  document.addEventListener('keydown', e => {
    if (!$('letterCard').hidden) {
      if (e.key === 'Escape') closeLetterCard();
      else if (e.key === 'ArrowLeft') $('cardPrev').click();
      else if (e.key === 'ArrowRight') $('cardNext').click();
      return;
    }
    if (ui.session.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button,summary,a,[role=button]')) return; // it presses that button
    if (drillMode && /^[123ak]$/i.test(e.key)) return; // no ratings and no Auto there
    if (e.key === ' ') { e.preventDefault(); togglePause(); }
    else if (e.key === 'Escape') stopSession();
    else if (['1', '2', '3'].includes(e.key)) pressGrade(['again', 'good', 'easy'][+e.key - 1]);
    else if (e.key === 'n' || e.key === 'ArrowRight') pressNext();
    else if (e.key.toLowerCase() === 'k') pressKnow();
    else if (e.key.toLowerCase() === 'v') $('voiceBtn').click();
    else if (e.key.toLowerCase() === 'a') $('autoBtn').click();
    else if (e.key.toLowerCase() === 'r' && !$('replay').hidden) $(e.shiftKey ? 'replaySlow' : 'replay').click();
  });

  // ---------- stress (app/tones.js) ----------
  // (Kept from the Turkish course, and switched off here.) A word has one stressed syllable, mostly the second from
  // the end. Wherever a word is shown with its stress, its syllables are drawn with the stressed one
  // raised and bold (.tw.stress in style.css), and each position has a colour and a little drawing.
  const TONES = window.TONES;
  const TONE_LIST = TONES.LIST;
  const TONE_LABEL = TONES.LABEL;
  const TONE_SHORT = TONES.SHORT;
  const CONTOUR = TONES.CONTOUR;
  const PC = { 1: '1', 2: '2', 3: '3', 4: '4' }; // stressed syllable -> colour (.tc-1 … in style.css)
  const h = (tag, cls, text, lang) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (lang) { e.lang = lang === 'th' ? LANG.code : lang; if (lang === 'th') e.dir = LANG.dir; }
    return e;
  };
  function toneIcon(tone) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 16');
    s.setAttribute('aria-hidden', 'true');
    s.classList.add('tc-' + PC[tone]);
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', CONTOUR[tone]);
    s.append(p);
    return s;
  }
  // A pattern: its drawing and its name. For a word, the word's own pattern.
  function toneTag(tone, a) {
    const t = h('span', 'tone-tag');
    const p = a ? a.pattern : tone;
    t.append(toneIcon(p), TONE_LABEL[p]);
    return t;
  }
  // A word, syllable by syllable, the stressed one raised ('plain': flat, until the answer is shown).
  function toneWord(a, cls = '') {
    const w = h('span', 'tw stress ' + cls, null, 'th');
    a.syls.forEach((s, k) => {
      if (k) w.append(h('span', 'm-dot', '·'));
      w.append(h('span', `m m-${s.tone}`, s.ch));
    });
    w.classList.add('tc-' + PC[a.pattern]);
    return w;
  }
  // Under a word: each syllable, as written and in the guide, the stressed one marked.
  function toneChips(a) {
    const row = h('div', 'tone-chips');
    a.syls.forEach((s, k) => {
      if (k) row.append(h('span', 'tone-op', '·'));
      const c = h('span', 'tone-chip c-tone');
      c.append(h('span', 'tone-ch', s.ch, 'th'), h('b', null, s.text), h('small', null, s.stressed ? 'stressed' : ''));
      row.append(c);
    });
    return row;
  }
  // What the pattern does, in words.
  function toneLetters(a) {
    const box = h('div', 'letters-box');
    box.append(h('p', 'letter-tip', a.why));
    return box;
  }
  const toneEntry = ([th, rom, en]) => ({ th, rom: rom || LANG.romanize(th), en, a: TONES.check(th, rom) });
  for (const set of [...TONES.CONTRASTS, ...TONES.SOUNDS, ...TONES.CHANGES]) for (const [th, rom] of set.words) addRom(th, rom || LANG.romanize(th));
  for (const row of Object.values(TONES.CHART.rows)) for (const cell of Object.values(row)) for (const [th, rom] of cell) addRom(th, rom || LANG.romanize(th));
  // One word of the chart or of a set: tap to hear it and see its stress.
  function playEntry(e, btn, rate) {
    if (run && !run.paused) togglePause();
    silence(); endPlayback?.();
    const mine = ++wordRun;
    document.querySelectorAll('.tone-item.now').forEach(x => x.classList.remove('now'));
    btn?.classList.add('now');
    const folder = voiceFolder();
    return playRecorded(e.th, folder, rate, false)
      .then(ok => (ok || mine !== wordRun ? 0 : rawSpeak(e.th, 'th', rate || S.thaiRate)))
      .finally(() => { if (mine === wordRun) btn?.classList.remove('now'); });
  }
  // (The Japanese course showed kanji above kana here; Lithuanian has one script.)
  const kanjiOf = () => null;
  function showToneDetail(box, e) {
    box.textContent = '';
    if (e.a) box.append(...[kanjiOf(e), toneWord(e.a, 'tw-xl')].filter(Boolean), h('p', 'rom', `${e.rom} · ${e.en}`), toneChips(e.a), toneLetters(e.a));
    else box.append(h('span', 'tw tw-xl', e.th, 'th'), h('p', 'rom', `${e.rom} · ${e.en}`));
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function toneItem(e, detail, size = 'tw-lg') {
    const b = h('button', 'tone-item');
    if (e.a) b.append(...[kanjiOf(e), toneWord(e.a, size)].filter(Boolean), h('span', 'rom', e.rom), h('span', 'en', e.en), toneTag(null, e.a));
    else b.append(h('span', 'tw ' + size, e.th, 'th'), h('span', 'rom', e.rom), h('span', 'en', e.en));
    b.setAttribute('aria-label', `${e.rom}, ${e.en}${e.a ? ': ' + TONE_LABEL[e.a.pattern] : ''}. Play`);
    b.onclick = () => { if (detail) showToneDetail(detail, e); playEntry(e, b); };
    return b;
  }
  // A card of words: tap one, or hear them all one after another.
  function toneSetCard(set) {
    const words = set.words.map(toneEntry);
    const card = h('div', 'card tone-set');
    const row = h('div', 'tone-row'), box = h('div', 'tone-detail');
    box.hidden = true;
    const btns = words.map(e => toneItem(e, box));
    row.append(...btns);
    const all = h('button', 'link play-all', '▶ Hear them one after another');
    all.onclick = async () => {
      let at = 0;
      for (let k = 0; k < words.length; k++) {
        if (k && wordRun !== at) return; // something else was tapped
        showToneDetail(box, words[k]);
        const said = playEntry(words[k], btns[k]);
        at = wordRun;
        await said;
        await tick(350);
      }
    };
    card.append(h('h3', 'card-title', set.title), h('p', 'muted small', set.note), row, all, box);
    return card;
  }
  let tonesDrawn = false;
  function renderTones() {
    if (tonesDrawn) return;
    tonesDrawn = true;
    const chart = $('toneChart'), detail = $('toneDetail');
    chart.style.gridTemplateColumns = `minmax(64px, .8fr) repeat(${TONES.CHART.heads.length}, 1fr)`;
    chart.append(h('span'));
    for (const head of TONES.CHART.heads) chart.append(h('span', 'th', head));
    for (const col of TONES.CHART.cols) {
      const rh = h('span', 'rh tc-' + PC[col.key]);
      rh.append(toneIcon(col.key), h('b', null, col.label), col.sub);
      chart.append(rh);
      for (const head of TONES.CHART.heads) {
        const words = (TONES.CHART.rows[head][col.key] || []).map(toneEntry).filter(e => e.a);
        const cell = h('div', 'tone-cell' + (words.length ? '' : ' none'));
        if (!words.length) cell.textContent = '–';
        for (const e of words) cell.append(toneItem(e, detail, 'tw-md'));
        chart.append(cell);
      }
    }
    const sets = $('toneSets');
    for (const set of TONES.CONTRASTS) sets.append(toneSetCard(set));
    const changes = $('toneChanges');
    for (const set of TONES.CHANGES) changes.append(toneSetCard(set));
  }
  // Letter cards have no stress of their own.
  function renderCardTones() { $('cardTones').hidden = true; }

  // ---------- drills: questions with an answer the app can check ----------
  // Three kinds, all on the lesson screen with buttons to answer: tones and sounds by ear (Listen),
  // new sentences (Listen), and reading (Letters › Tones and Letters › Read). Scores are kept with the
  // rest of the progress as items named "D:…" (reps = answers, lapses = wrong ones) so they sync like
  // everything else; reading cards are items named "T:<phrase id>" on the usual review schedule.
  const SENTENCE_SETS = window.SENTENCES || [];
  for (const f of [false, true]) for (const set of SENTENCE_SETS) for (const [th, rom] of set.items) addLine(fillAs(th, false, f), fillAs(rom, true, f));
  const tallyOf = key => { const p = store.items['D:' + key]; return p ? { n: p.reps, ok: p.reps - p.lapses } : { n: 0, ok: 0 }; };
  function tally(key, ok) {
    const p = store.items['D:' + key] || { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 0 };
    store.items['D:' + key] = { ...p, reps: p.reps + 1, lapses: p.lapses + (ok ? 0 : 1), updated: Date.now() };
  }
  // How much a thing needs practice: 1 when untried or always missed, down to 0.15 when always right.
  const need = key => { const t = tallyOf(key); return t.n ? Math.max(0.15, 1 - t.ok / t.n) + 0.6 / (t.n + 1) : 1; };
  const rand = list => list[Math.floor(Math.random() * list.length)];
  function weighted(list, weight) {
    const ws = list.map(weight);
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let k = 0; k < list.length; k++) { r -= ws[k]; if (r <= 0) return list[k]; }
    return list[list.length - 1];
  }
  const shuffle = list => { const a = [...list]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

  // Every recorded word with its stress marked, of two to four syllables: the pool for the stress questions.
  const TONE_POOL = (() => {
    const seen = new Map();
    const add = (th, rom, en) => {
      if (!th || seen.has(th) || !AUDIO[th] || th.replace(LANG.notLetters, '') !== th) return;
      const a = TONES.check(th, rom);
      if (a && a.morae >= 2 && a.morae <= 4) seen.set(th, { th, rom: rom || LANG.romanize(th), en: en || LEXICON[th]?.en || MEANING.get(th) || '', a });
    };
    for (const set of TONES.CONTRASTS) for (const w of set.words) add(...w);
    for (const row of Object.values(TONES.CHART.rows)) for (const cell of Object.values(row)) for (const w of cell) add(...w);
    for (const it of ALL) { add(it.th, it.rom, it.en); for (const p of it.parts || []) add(p.th, p.rom); }
    for (const w of Object.keys(LEXICON)) add(w, null, LEXICON[w].en.split(';')[0]);
    return [...seen.values()];
  })();
  const SINGLE_POOL = TONE_POOL.filter(e => TONE_LIST.includes(e.a.tone));
  const PAIR_POOL = []; // (no two-word questions: each word has one stress)
  const toneCase = a => a.tone;

  let drillMode = false, choiceBtns = [];
  function clearDrill() {
    for (const el of [ui.choices, ui.reveal, ui.readText]) { el.hidden = true; el.textContent = ''; }
    choiceBtns = [];
    ui.feedback.textContent = '';
    ui.feedback.classList.remove('ok', 'bad');
  }
  function beginDrill(title) {
    beginSession(false, true);
    drillMode = true;
    talkMode = true; // no self-rating
    ui.stageBox.classList.add('drill');
    ui.unit.textContent = title;
    $('autoBtn').hidden = true;
    setBar('none');
    clearDrill();
  }
  // Buttons to answer with (keys 1 to 9 work too); gives back which one was pressed.
  async function pickChoice(options, layout = 'list') {
    ui.choices.textContent = '';
    ui.choices.className = 'choices ' + layout;
    // two words side by side: keep each half the width, also when the wide Next button joins them
    ui.choices.style.gridTemplateColumns = layout === 'words' && options.length === 2 ? '1fr 1fr' : '';
    ui.choices.hidden = false;
    $('replay').hidden = !currentText; // nothing to play again in a reading question
    let got = null;
    choiceBtns = options.map((o, k) => {
      const b = h('button', 'choice');
      typeof o === 'string' ? (b.textContent = o) : b.append(...[].concat(o));
      b.onclick = () => { if (got == null) got = k; };
      ui.choices.append(b);
      return b;
    });
    for (;;) { checkpoint(); if (got != null) return got; await tick(50); }
  }
  function markChoices(correct, picked) {
    choiceBtns.forEach((b, k) => {
      b.disabled = true;
      if (k === correct) b.classList.add('right'); else if (k === picked) b.classList.add('wrong');
      else if (ui.choices.classList.contains('list')) b.hidden = true; // a list of meanings: keep the answer and the pick
    });
  }
  function verdict(ok, text) {
    ui.feedback.textContent = (ok ? '✓ ' : '✗ ') + text;
    ui.feedback.classList.toggle('ok', ok);
    ui.feedback.classList.toggle('bad', !ok);
  }
  // The button that moves on. It is there as soon as the answer shows, so nobody has to sit through
  // the audio: pressing it while something plays cuts that short (the same as the N key).
  function nextButton(label = 'Next ▸') {
    let b = ui.choices.querySelector('.next-btn');
    if (!b) {
      b = h('button', 'primary next-btn');
      b.onclick = pressNext;
      ui.choices.hidden = false;
      ui.choices.append(b);
    }
    b.textContent = label;
    $('replay').hidden = !currentText;
    return b;
  }
  async function waitNext(label = 'Next ▸') {
    const b = nextButton(label);
    b.focus({ preventScroll: true });
    b.scrollIntoView({ block: 'nearest' });
    for (;;) {
      if (run?.next) { run.next = false; break; }
      checkpoint();
      await tick(50);
    }
    b.remove();
  }
  // Thai with nothing shown, for a question.
  async function sayHidden(text, folder, rate) {
    currentText = text; currentFolder = folder;
    checkpoint();
    hideLyric();
    if (!(await playRecorded(text, folder, rate, false))) await rawSpeak(text, 'th', rate || S.thaiRate);
    checkpoint();
  }
  const ask = text => { ui.prompt.textContent = text; };
  // One round: each question is asked (and may be paused, which asks it again), scored, then shown
  // with its answer until Next is pressed.
  async function drillRound(trials, question, answer) {
    let right = 0, t0 = Date.now();
    for (let k = 0; k < trials.length; k++) {
      ui.bar.style.width = (k / trials.length) * 100 + '%';
      ui.count.textContent = `${k + 1} of ${trials.length}` + (k ? ` · ${right} right` : '');
      let res = null;
      const r = await step(async () => { clearDrill(); res = await question(trials[k]); });
      if (r !== 'done' || !res) continue; // skipped
      if (res.ok && !res.again) right++;
      ui.count.textContent = `${k + 1} of ${trials.length} · ${right} right`;
      store.log[dayKey()] = (store.log[dayKey()] || 0) + 1;
      store.secs[dayKey()] = (store.secs[dayKey()] || 0) + Math.round(Math.min(Date.now() - t0, 60000) / 1000);
      t0 = Date.now();
      save();
      const last = k === trials.length - 1;
      await step(async () => { nextButton(last ? 'Finish ▸' : 'Next ▸'); await answer(trials[k], res); await waitNext(last ? 'Finish ▸' : 'Next ▸'); });
    }
    return right;
  }
  async function drillEnd(right, total, note) {
    clearDrill();
    showGlyph(null);
    ui.bar.style.width = '100%';
    ui.count.textContent = '';
    stage('listen', 'Done!', '');
    ask(`${right} of ${total} right`);
    ui.feedback.textContent = note || (right === total ? 'All of them. Well done.' : right >= total * 0.7 ? 'Good. What you missed will come up again.' : 'These are hard at first. A few minutes a day trains the ear.');
    await step(() => waitNext('Done'));
  }
  async function runDrill(title, body) {
    if (!synth) return alert('This browser has no speech support. Try Chrome or Edge.');
    beginDrill(title);
    try { await body(); } catch (e) { if (e !== STOP) console.error(e); }
    finish();
  }

  // What a tone button shows: its shape and its name. A pair of tones: both shapes.
  const toneOption = tone => [toneIcon(tone), document.createTextNode(TONE_LABEL[tone])];
  function pairOption(pat) {
    const [x, y] = pat.split('-');
    const icons = h('span', 'pair-icons');
    icons.append(toneIcon(x), toneIcon(y));
    return [icons, document.createTextNode(`${TONE_SHORT[x]} + ${TONE_SHORT[y]}`)];
  }
  // A word as an answer button: plain until the answer is shown, then in colour.
  function wordOption(e) {
    const top = e.a ? toneWord(e.a, 'tw-lg plain') : h('span', 'tw tw-lg', e.th, 'th');
    return [top, h('span', 'rom', e.rom), h('span', 'en', e.en)];
  }
  const colourChoices = () => ui.choices.querySelectorAll('.tw.plain').forEach(x => x.classList.remove('plain'));
  // Play the answer buttons' words one after another, each lit while it plays.
  async function playSideBySide(words, folder, from = 0) {
    for (let k = from; k < words.length; k++) {
      choiceBtns[k]?.classList.add('now');
      try { await sayHidden(words[k].th, folder); await wait(350); }
      finally { choiceBtns[k]?.classList.remove('now'); }
    }
  }
  function showWordReveal(e) {
    ui.reveal.textContent = '';
    ui.reveal.append(toneWord(e.a, 'tw-xl'), h('p', 'rom', [e.rom, e.en].filter(Boolean).join(' · ')), toneChips(e.a), toneLetters(e.a));
    ui.reveal.hidden = false;
  }
  // A word that sounds the same but has the tone that was picked by mistake, to hear the difference:
  // from a set of the chart or of a contrast first, else any one-syllable word with that tone.
  function sameSoundWithTone(e, tone) {
    const plain = e.a.syls.map(x => x.text).join('');
    for (const set of TONES.CONTRASTS) {
      const w = set.words.map(toneEntry).find(x => x.a && x.a.tone === tone && x.a.syls.map(y => y.text).join('') === plain && AUDIO[x.th]);
      if (w) return w;
    }
    return null;
  }

  // Listen › Hear the tone: name the tone of a word, name the two tones of a two-syllable word, or tell
  // words apart that differ only in tone.
  function startEarTone() {
    return runDrill('Hear the stress', async () => {
      const byTone = t => SINGLE_POOL.filter(e => e.a.tone === t);
      const sets = TONES.CONTRASTS.map(s => ({ ...s, entries: s.words.map(toneEntry).filter(e => e.a && AUDIO[e.th]) })).filter(s => s.entries.length > 1);
      const patterns = [...new Set(PAIR_POOL.map(e => e.a.pattern))];
      const trials = [], used = new Set();
      for (let k = 0; k < 20; k++) {
        const kind = k % 5;
        if ((kind === 2 || kind === 4) && sets.length) {
          const set = weighted(sets, s => need('ec:' + s.key));
          trials.push({ set, target: Math.floor(Math.random() * set.entries.length) });
        } else if (kind === 3 && patterns.length >= 4) {
          const pat = weighted(patterns, p => need('ep:' + p));
          const pool = PAIR_POOL.filter(e => e.a.pattern === pat && !used.has(e.th));
          const e = rand(pool.length ? pool : PAIR_POOL.filter(x => x.a.pattern === pat));
          used.add(e.th);
          // the wrong answers: patterns that share one tone with it first, as those are the hard ones
          const near = shuffle(patterns.filter(p => p !== pat)).sort((x, y) => (x.split('-').filter((t, i) => t === pat.split('-')[i]).length ? 0 : 1) - (y.split('-').filter((t, i) => t === pat.split('-')[i]).length ? 0 : 1));
          trials.push({ e, options: shuffle([pat, ...near.slice(0, 3)]) });
        } else {
          const tone = weighted(TONE_LIST.filter(t => byTone(t).length), t => need('et:' + t));
          const pool = byTone(tone).filter(e => !used.has(e.th));
          const e = rand(pool.length ? pool : byTone(tone));
          used.add(e.th);
          trials.push({ e });
        }
      }
      const right = await drillRound(trials, async t => {
        const folder = Math.random() < 0.5 ? 'male' : 'female';
        stage('listen', 'Listen', '');
        if (t.set) {
          ask('Which word is it?');
          await sayHidden(t.set.entries[t.target].th, folder);
          stage('speak', 'Tap to hear again');
          const got = await pickChoice(t.set.entries.map(wordOption), 'words');
          const ok = got === t.target;
          markChoices(t.target, got);
          tally('ec:' + t.set.key, ok);
          return { ok, got, folder };
        }
        if (t.options) {
          ask('Which two tones?');
          await sayHidden(t.e.th, folder);
          stage('speak', 'Tap to hear again');
          const got = await pickChoice(t.options.map(pairOption), 'pairs');
          const ok = t.options[got] === t.e.a.pattern;
          markChoices(t.options.indexOf(t.e.a.pattern), got);
          tally('ep:' + t.e.a.pattern, ok);
          return { ok, got, folder };
        }
        ask('Which syllable is stressed?');
        await sayHidden(t.e.th, folder);
        stage('speak', 'Tap to hear again');
        // one button per syllable of the word, written without its stress mark
        const got = await pickChoice(t.e.a.syls.map(x => x.ch.replace(/\u0301/g, '')), 'tones');
        const ok = got === t.e.a.stress;
        markChoices(t.e.a.stress, got);
        tally('et:' + t.e.a.tone, ok);
        return { ok, got, folder };
      }, async (t, res) => {
        stage('listen', 'Listen');
        if (t.set) {
          const e = t.set.entries[t.target];
          colourChoices();
          verdict(res.ok, res.ok ? `Right: ${e.rom}, ${e.en}` : `It was ${e.rom}, ${e.en}`);
          ask(t.set.note);
          await sayHidden(e.th, res.folder);
          await wait(500);
          await playSideBySide(t.set.entries, res.folder);
          return;
        }
        if (t.options) {
          const said = t.e.a.tones.map(x => TONE_SHORT[x]).join(' + ');
          showWordReveal(t.e);
          verdict(res.ok, res.ok ? said : `It was ${said}, not ${t.options[res.got].split('-').map(x => TONE_SHORT[x]).join(' + ')}`);
          ask('Listen again, and follow the pitch of each syllable.');
          await sayHidden(t.e.th, res.folder);
          return;
        }
        const picked = String(res.got + 1);
        const other = res.ok ? null : sameSoundWithTone(t.e, picked);
        const syl = k => t.e.a.syls[k].ch.replace(/\u0301/g, '');
        showWordReveal(t.e);
        verdict(res.ok, res.ok ? `Right: ${syl(t.e.a.stress)}` : `It was ${syl(t.e.a.stress)}, not ${syl(res.got)}`);
        ask(other ? `With the stress on ${syl(res.got)} it would be ${other.th} ${other.rom}, ${other.en}. Listen to both.` : `Listen again: ${t.e.a.sound}.`);
        await sayHidden(t.e.th, res.folder);
        if (other) { await wait(400); await sayHidden(other.th, res.folder); await wait(400); await sayHidden(t.e.th, res.folder); }
      });
      await drillEnd(right, trials.length);
    });
  }

  // Listen › Tricky sounds: which word of a pair that differs in one sound.
  function startEarSound() {
    return runDrill('Tricky sounds', async () => {
      const sets = TONES.SOUNDS.map(s => ({ ...s, entries: s.words.map(toneEntry).filter(e => AUDIO[e.th]) })).filter(s => s.entries.length > 1);
      const trials = [];
      let prev = null;
      for (let k = 0; k < 20; k++) {
        const set = weighted(sets.filter(s => s !== prev), s => need('es:' + s.key));
        prev = set;
        trials.push({ set, target: Math.floor(Math.random() * set.entries.length) });
      }
      const right = await drillRound(trials, async t => {
        const folder = Math.random() < 0.5 ? 'male' : 'female';
        stage('listen', 'Listen', '');
        ask(`Which word is it? (${t.set.title})`);
        await sayHidden(t.set.entries[t.target].th, folder);
        stage('speak', 'Tap to hear again');
        const got = await pickChoice(t.set.entries.map(wordOption), 'words');
        const ok = got === t.target;
        markChoices(t.target, got);
        tally('es:' + t.set.key, ok);
        return { ok, got, folder };
      }, async (t, res) => {
        const e = t.set.entries[t.target];
        stage('listen', 'Listen');
        colourChoices();
        verdict(res.ok, res.ok ? `Right: ${e.rom}, ${e.en}` : `It was ${e.rom}, ${e.en}`);
        ask('Listen to them side by side.');
        await sayHidden(e.th, res.folder);
        await wait(500);
        await playSideBySide(t.set.entries, res.folder);
      });
      await drillEnd(right, trials.length);
    });
  }

  // Letters › Stress › Practise (hidden: the stress drill is Listen › Hear the stress).
  function startReadTone() {
    return runDrill('Read the tone', async () => {
      const trials = [], used = new Set();
      for (let k = 0; k < 15; k++) {
        const c = weighted(TONE_LIST.filter(t => SINGLE_POOL.some(e => e.a.tone === t)), x => need('rt:' + x));
        const pool = SINGLE_POOL.filter(e => e.a.tone === c);
        const fresh = pool.filter(e => !used.has(e.th));
        const e = rand(fresh.length ? fresh : pool);
        used.add(e.th);
        trials.push({ e });
      }
      const right = await drillRound(trials, async t => {
        currentText = null;
        stage('speak', 'Read it', '');
        ask('Which tone does the mark show? Say the word, then pick.');
        ui.reveal.textContent = '';
        ui.reveal.append(toneWord(t.e.a, 'tw-xl plain'), h('p', 'read-pinyin no-tone', t.e.rom));
        ui.reveal.hidden = false;
        const got = await pickChoice(TONE_LIST.map(toneOption), 'tones');
        const ok = TONE_LIST[got] === t.e.a.tone;
        markChoices(TONE_LIST.indexOf(t.e.a.tone), got);
        tally('rt:' + toneCase(t.e.a), ok);
        return { ok, got };
      }, async (t, res) => {
        stage('listen', 'Listen');
        showWordReveal(t.e);
        verdict(res.ok, res.ok ? TONE_LABEL[t.e.a.tone] : `It is ${TONE_LABEL[t.e.a.tone]}, not ${TONE_LABEL[TONE_LIST[res.got]]}`);
        ask(t.e.a.why[0].toUpperCase() + t.e.a.why.slice(1) + '.');
        await sayHidden(t.e.th, voiceFolder());
      });
      await drillEnd(right, trials.length, right === trials.length ? 'All of them. Well done.' : 'The tones you missed will come up more often.');
    });
  }

  // Listen › New sentences: unheard sentences made of known words; the wrong answers are the meanings
  // of the other sentences in the same set.
  const unitLearned = key => {
    const u = unitIndex(key);
    if (u < 0) return false;
    const items = ALL.filter(i => i.unit === u);
    return items.filter(i => store.items[i.id]).length >= items.length * 0.8;
  };
  const sentenceKey = th => 's:' + AUDIO[fillAs(th, false, false)];
  const openSentences = () => SENTENCE_SETS.filter(set => unitLearned(set.unit))
    .flatMap(set => set.items.filter(([th]) => AUDIO[fillAs(th, false, false)]).map(([th, rom, en]) => ({ th, rom, en, set })));
  function startSentences() {
    const open = openSentences();
    if (open.length < 4) return alert('New sentences open up as you finish units in Words. Learn the first unit, then come back.');
    return runDrill('New sentences', async () => {
      // Unheard first, then the ones missed, then the ones heard longest ago.
      const rank = s => { const p = store.items['D:' + sentenceKey(s.th)]; return !p ? 0 : p.lapses * 2 > p.reps ? 1 : 2 + (p.updated || 0) / 1e13; };
      const trials = shuffle(open).sort((a, b) => rank(a) - rank(b)).slice(0, 10);
      const right = await drillRound(shuffle(trials), async s => {
        const folder = Math.random() < 0.5 ? 'male' : 'female';
        stage('listen', 'Listen', '');
        ask('What does it mean?');
        await sayRaw(s.th, folder);
        stage('speak', 'Tap to hear again');
        const mean = x => enFill(x, folder === 'female');
        const others = shuffle(s.set.items.filter(i => i[2] !== s.en)).slice(0, 3).map(i => mean(i[2]));
        const options = shuffle([mean(s.en), ...others]);
        const got = await pickChoice(options, 'list');
        const ok = options[got] === mean(s.en);
        markChoices(options.indexOf(mean(s.en)), got);
        tally(sentenceKey(s.th), ok);
        return { ok, folder };
      }, async (s, res) => {
        const f = res.folder === 'female', rom = fillAs(s.rom, true, f);
        verdict(res.ok, res.ok ? 'Right' : 'Not quite. Listen again');
        stage('listen', 'Listen', enFill(s.en, f), rom);
        if (!S.follow) { ui.readText.textContent = fillAs(s.th, false, f); ui.readText.hidden = false; ui.peek.textContent = rom; }
        await sayRaw(s.th, res.folder);
        stage('speak', 'Repeat', enFill(s.en, f), rom);
        if (!S.follow) ui.peek.textContent = rom;
      });
      await drillEnd(right, trials.length);
    });
  }

  // Listen › Build the sentence, Fill in the blank, Write what you hear: the New sentences again, but made by
  // the learner instead of understood. (The idea is from Learn Thai by Ear, by NewhopeLaw.) Scores are kept as
  // "D:b:…", "D:c:…" and "D:d:…".
  // A sentence is cut at its spaces; where a language writes without them (or, in Vietnamese, writes a word in
  // several pieces), where the voice goes from one word to the next (app/audio-timing.js).
  const WORD_EDGE = /^[^\p{L}\p{M}\p{N}'’ʼ]+|[^\p{L}\p{M}\p{N}'’ʼ]+$/gu;
  const lower = w => w.toLocaleLowerCase(LANG.code);
  function wordsIn(text) {
    const cut = [], t = /^(ja|zh|yue|th|vi)/.test(LANG.code) && TIMING[AUDIO[text]]?.m;
    if (t?.length) for (let i = 0, from = 0; i + 3 < t.length; i += 4) { const to = i + 7 < t.length ? t[i + 2] : text.length; cut.push([from, text.slice(from, to)]); from = to; }
    else for (const m of text.matchAll(/[^\s\u200b]+/g)) cut.push([m.index, m[0]]);
    return cut.map(([at, w]) => { const s = w.replace(WORD_EDGE, ''); return { w: s, at: at + w.indexOf(s) }; }).filter(x => /[\p{L}\p{N}]/u.test(x.w));
  }
  // Words written small in the middle of a sentence: the same word at the start of one is shown small too, so
  // that a capital letter doesn't give the first word away.
  let smallWords = null;
  function isSmall(w) {
    if (!smallWords) {
      smallWords = new Set();
      const add = th => wordsIn(fillAs(th, false, false)).forEach((x, k) => { if (k && x.w === lower(x.w)) smallWords.add(x.w); });
      for (const set of SENTENCE_SETS) for (const [th] of set.items) add(th);
      for (const it of ALL) if (!it.letter) add(it.th);
    }
    return smallWords.has(lower(w));
  }
  // The words of a sentence as tiles: how each is written and read, and the name of its own recording.
  function tilesOf(th, rom) {
    const words = wordsIn(th), roms = (rom || '').split(/\s+/).map(w => w.replace(WORD_EDGE, '')).filter(Boolean), fit = roms.length === words.length;
    return words.map((x, k) => {
      const w = !k && isSmall(x.w) ? lower(x.w) : x.w;
      return { ...x, w, len: x.w.length, rom: fit ? roms[k] : '', key: LANG.wordKey ? LANG.wordKey(th, x.at, x.at + x.w.length) : x.w.replace(LANG.notLetters, '') };
    });
  }
  function prepSentence(s) {
    const folder = Math.random() < 0.5 ? 'male' : 'female', f = folder === 'female';
    const th = fillAs(s.th, false, f), rom = fillAs(s.rom, true, f), tiles = tilesOf(th, rom), seen = new Set(tiles.map(t => lower(t.w)));
    // Words of the other sentences in the set, as tiles that don't belong.
    const strays = shuffle(s.set.items.flatMap(([t, r]) => tilesOf(fillAs(t, false, f), fillAs(r, true, f))))
      .filter(t => !seen.has(lower(t.w)) && seen.add(lower(t.w)));
    return { ...s, raw: s.th, th, rom, folder, tiles, strays };
  }
  const drillKey = (kind, s) => `${kind}:${AUDIO[fillAs(s.raw || s.th, false, false)]}`;
  // Up to n sentences that fit the drill: untried first, then the ones missed, then the ones done longest ago.
  function sentenceTrials(kind, n, fits) {
    const rank = s => { const p = store.items['D:' + drillKey(kind, s)]; return !p ? 0 : p.lapses * 2 > p.reps ? 1 : 2 + (p.updated || 0) / 1e13; };
    return shuffle(shuffle(openSentences().map(prepSentence).filter(fits)).sort((a, b) => rank(a) - rank(b)).slice(0, n));
  }
  const tileFits = s => s.tiles.length >= 2 && s.tiles.length <= 9;
  // The pronunciation guide goes under a word in another script, or everywhere when the learner has it on.
  const wordFace = t => [h('span', 'tile-w', t.w, LANG.code), ...(t.rom && (S.peek || !/\p{Script=Latin}/u.test(t.w)) ? [h('span', 'rom', t.rom)] : [])];
  function sayTile(t, folder) {
    silence(); endPlayback?.();
    playRecorded(t.key, folder, undefined, false).then(ok => ok || rawSpeak(t.w, 'th', S.thaiRate)).catch(() => {});
  }
  // Word tiles: tap one to add it to the answer, tap it there to take it back, then Check. Keys: 1 to 9 pick,
  // Backspace takes the last one back, Enter checks.
  async function arrangeTiles(tiles, folder) {
    const answer = h('div', 'tile-answer'), bank = h('div', 'tile-bank'), check = h('button', 'primary wide-btn', 'Check');
    const got = [];
    let done = false;
    const face = (t, onclick) => { const b = h('button', 'tile'); b.append(...wordFace(t)); b.onclick = onclick; return b; };
    const draw = () => {
      answer.textContent = '';
      got.forEach((t, k) => answer.append(face(t, () => { if (done) return; got.splice(k, 1); t.el.disabled = false; draw(); })));
      if (!got.length) answer.append(h('span', 'muted small', 'Tap the words in order'));
      check.disabled = !got.length;
    };
    tiles = tiles.map(t => ({ ...t }));
    for (const t of tiles) bank.append(t.el = face(t, () => { if (done) return; got.push(t); t.el.disabled = true; if (folder) sayTile(t, folder); draw(); }));
    answer.dir = bank.dir = LANG.dir || 'ltr';
    check.onclick = () => { done = true; };
    ui.choices.textContent = '';
    ui.choices.className = 'choices tiles';
    ui.choices.style.gridTemplateColumns = '';
    ui.choices.append(answer, bank, check);
    ui.choices.hidden = false;
    $('replay').hidden = !currentText;
    choiceBtns = tiles.map(t => t.el);
    draw();
    const keys = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || run?.paused || e.target.closest('input,select,textarea')) return;
      if (e.key === 'Backspace' && got.length) { e.preventDefault(); got.pop().el.disabled = false; draw(); }
      else if (e.key === 'Enter' && got.length && !e.target.closest('button')) { e.preventDefault(); done = true; }
    };
    document.addEventListener('keydown', keys);
    try { for (;;) { checkpoint(); if (done) break; await tick(50); } }
    finally { document.removeEventListener('keydown', keys); choiceBtns = []; }
    bank.remove(); check.remove();
    answer.querySelectorAll('button').forEach(b => { b.disabled = true; });
    return got.map(t => t.w);
  }
  function checkTiles(kind, s, got) {
    const want = s.tiles.map(t => t.w), same = (a, b) => a.join('\n').toLowerCase() === b.join('\n').toLowerCase(), ok = same(got, want);
    ui.choices.querySelector('.tile-answer').classList.add(ok ? 'right' : 'wrong');
    tally(drillKey(kind, s), ok);
    return { ok, order: !ok && same([...got].sort(), [...want].sort()) };
  }
  // The answer: the whole sentence, shown and said, to repeat.
  async function showSentence(s, res) {
    const mean = enFill(s.en, s.folder === 'female');
    verdict(res.ok, res.ok ? 'Right' : res.order ? 'The right words. The recording puts them in this order' : 'Not quite. This is how it goes');
    stage('listen', 'Listen', mean, s.rom);
    ui.readText.hidden = S.follow; // with the follow-along text on, that shows it as it is said
    if (!S.follow) { ui.readText.textContent = s.th; ui.peek.textContent = s.rom; }
    await sayRaw(s.raw, s.folder);
    stage('speak', 'Repeat', mean, s.rom);
    if (!S.follow) ui.peek.textContent = s.rom;
  }
  function sentenceDrill(title, trials, question) {
    if (trials.length < 2) return alert('These sentences open up as you finish units in Words. Learn the first unit, then come back.');
    return runDrill(title, async () => {
      const right = await drillRound(trials, question, showSentence);
      await drillEnd(right, trials.length, right === trials.length ? 'All of them. Well done.' : 'What you missed will come up again.');
    });
  }
  const startBuild = () => sentenceDrill('Build the sentence', sentenceTrials('b', 8, tileFits), async s => {
    currentText = null; // nothing to play again: that would give the answer away
    stage('speak', 'Say it first', enFill(s.en, s.folder === 'female'));
    return checkTiles('b', s, await arrangeTiles(shuffle([...s.tiles, ...s.strays.slice(0, 2)]), s.folder));
  });
  const startDictation = () => sentenceDrill('Write what you hear', sentenceTrials('d', 8, tileFits), async s => {
    stage('listen', 'Listen', '');
    ask('Write what you hear');
    await sayRaw(s.raw, s.folder);
    stage('speak', 'Tap to hear again');
    return checkTiles('d', s, await arrangeTiles(shuffle([...s.tiles, ...s.strays.slice(0, 3)])));
  });
  const startCloze = () => sentenceDrill('Fill in the blank', sentenceTrials('c', 10, s => s.tiles.length >= 2 && s.strays.length >= 3), async s => {
    // Leave out a longer word when there is one, and not the first: the short ones are mostly little helpers.
    const spots = s.tiles.map((t, k) => k), later = spots.filter(k => k), long = later.filter(k => s.tiles[k].w.length > 2);
    const word = s.tiles[rand(long.length ? long : later)];
    currentText = null;
    stage('speak', 'What fits?', enFill(s.en, s.folder === 'female'));
    ui.readText.textContent = '';
    ui.readText.append(s.th.slice(0, word.at), h('span', 'blank', '____'), s.th.slice(word.at + word.len));
    ui.readText.hidden = false;
    if (S.peek && word.rom) ui.peek.textContent = s.tiles.map(t => (t === word ? '____' : t.rom)).join(' ');
    const options = shuffle([word, ...s.strays.slice(0, 3)]);
    const got = await pickChoice(options.map(wordFace), 'words cloze'), ok = options[got] === word;
    markChoices(options.indexOf(word), got);
    tally(drillKey('c', s), ok);
    return { ok };
  });

  // Letters › Read › Short texts (app/texts.js): signs, a message or a story to read, then questions the
  // app checks. Nothing is locked; each one says which unit has its words. Scores are items named
  // "D:x:<text>:<question>".
  const TEXTS = window.TEXTS || [];
  let reading = false; // a text is on screen: tapping a word does not pause anything
  const textFolder = t => t.voice || (S.gender === 'female' ? 'female' : 'male');
  const textLine = (t, s, rom) => fillAs(s, rom, textFolder(t) === 'female', S.gender === 'female'); // written to the learner
  for (const f of [false, true]) for (const lf of [false, true]) for (const t of TEXTS) for (const [th, rom] of t.lines) addLine(fillAs(th, false, f, lf), fillAs(rom, true, f, lf));
  const textKey = (t, k) => `x:${t.key}:${k}`;
  const textDone = t => t.questions.every((q, k) => tallyOf(textKey(t, k)).ok > 0);
  const nextText = () => TEXTS.find(t => !textDone(t) && unitLearned(t.after)) || null;
  // The text, line by line: ▶ plays a line, a tapped word says what it means. `full` adds the guide and the meaning.
  function textBox(t, full) {
    const folder = textFolder(t), box = h('div', 'text-box follow' + (full ? ' full' : ''));
    const lines = t.lines.map(([raw, rawRom, en]) => {
      const text = textLine(t, raw, false), row = h('div', 'text-line'), body = h('div', 'text-body');
      const b = h('button', 'text-play', '▶');
      b.setAttribute('aria-label', `Play: ${text}`);
      const th = h('div', 'text-th', text, 'th'), rom = h('div', 'text-rom', textLine(t, rawRom, true)), mean = h('div', 'text-en', en);
      body.append(th);
      if (full) body.append(rom, mean);
      const target = { box: null, th, rom, en: full ? mean : undefined };
      const play = async () => {
        silence(); endPlayback?.();
        const mine = ++wordRun;
        box.querySelectorAll('.text-line.now').forEach(x => x.classList.remove('now'));
        row.classList.add('now');
        try { await speakThai(text, folder, undefined, target); } finally { if (mine === wordRun) row.classList.remove('now'); }
        return mine === wordRun;
      };
      b.onclick = () => play().catch(() => {});
      row.append(b, body);
      box.append(row);
      row.prepare = () => { showLyric(text, folder, target); hideLyric(); }; // makes the words tappable from the start
      return play;
    });
    for (const row of box.children) row.prepare();
    if (full) {
      const all = h('button', 'link play-all', '▶ Hear all of it');
      all.onclick = async () => { for (const line of lines) if (!all.isConnected || !(await line().catch(() => false))) return; };
      box.append(all);
    }
    return box;
  }
  function startText(t) {
    return runDrill(t.title, async () => {
      ui.stageBox.classList.add('reading');
      reading = true;
      try {
        const show = (full, question) => {
          ui.reveal.textContent = '';
          ui.reveal.append(textBox(t, full));
          if (question) ui.reveal.append(h('p', 'text-question', question));
          ui.reveal.hidden = false;
        };
        const right = await drillRound(t.questions.map((q, k) => ({ q, k })), async ({ q, k }) => {
          currentText = null;
          stage('speak', 'Read', '');
          ask('Read it, then answer. Tap a word to see what it means.');
          show(false, q[0]);
          const options = shuffle(q.slice(1));
          // A number stands for that line of the text, in the language itself.
          const got = await pickChoice(options.map(o => typeof o === 'number' ? h('span', 'text-option', textLine(t, t.lines[o][0], false), 'th') : o), 'list');
          const ok = options[got] === q[1];
          markChoices(options.indexOf(q[1]), got);
          tally(textKey(t, k), ok);
          return { ok };
        }, async (_, res) => verdict(res.ok, res.ok ? 'Right' : 'Not quite. Look for it in the text'));
        await step(async () => {
          clearDrill();
          silence(); hideWordCard();
          ui.bar.style.width = '100%';
          ui.count.textContent = '';
          stage('listen', 'Done', '');
          ask(`${right} of ${t.questions.length} right. Here it is with its meaning.`);
          show(true);
          await waitNext('Done');
        });
      } finally { reading = false; ui.stageBox.classList.remove('reading'); }
    });
  }
  function renderTexts() {
    const box = $('textList');
    $('textsBox').hidden = !TEXTS.length;
    box.textContent = '';
    const next = nextText();
    for (const level of ['A1', 'A2']) {
      const texts = TEXTS.filter(t => t.level === level);
      if (!texts.length) continue;
      box.append(h('p', 'level-head', LEVEL_NAMES[level]));
      for (const t of texts) {
        const done = textDone(t), row = h('div', `lesson-row level-${level}` + (done ? ' done' : '')), text = h('div', 'lesson-text');
        const unit = UNITS[unitIndex(t.after)];
        text.append(h('b', null, (done ? '✓ ' : '') + t.title), h('span', 'muted small', t.kind + (done || !unit || unitLearned(t.after) ? '' : ` · after ${unit.title.replace(/^Unit \d+ · /, '')}`)));
        const b = h('button', 'study-next' + (t === next ? ' on' : ''), done ? 'Read again' : 'Read');
        b.setAttribute('aria-label', `${b.textContent}: ${t.title}`);
        b.onclick = () => startText(t);
        row.append(text, b);
        box.append(row);
      }
    }
  }

  // Letters › Read: a phrase already known by ear, in Thai script; read it, then pick its meaning.
  const readId = id => 'T:' + id;
  const canRead = it => !it.letter && LANG.wordRe.test(thOf(it)) && thOf(it).replace(LANG.notLetters, '').length > 1;
  // Hebrew is read with vowel points first. Once a phrase has been read right for a week or more, it comes
  // back without them, the way Hebrew is really printed.
  const readPlain = it => LANG.plainReading !== false && (store.items[readId(it.id)]?.interval || 0) >= 7;
  const readText = it => (readPlain(it) ? LANG.stripPoints(thOf(it)) : thOf(it));
  const readDue = () => ALL.filter(it => store.items[readId(it.id)] && store.items[readId(it.id)].due <= Date.now())
    .sort((a, b) => store.items[readId(a.id)].due - store.items[readId(b.id)].due);
  const readFresh = () => ALL.filter(it => store.items[it.id] && !store.items[readId(it.id)] && canRead(it))
    .sort((a, b) => thOf(a).length - thOf(b).length || a.unit - b.unit);
  function startRead() {
    const due = readDue().slice(0, 20), fresh = readFresh().slice(0, 10);
    const known = ALL.filter(it => store.items[it.id] && canRead(it));
    if (known.length < 4) return alert('Reading uses phrases you have already learned by ear. Learn a few in Words first.');
    if (!due.length && !fresh.length) return alert('Nothing to read right now. Learn more words, or come back tomorrow.');
    return runDrill('Read', async () => {
      const mine = S.gender === 'female' ? 'female' : 'male'; // the text shows the learner's own polite forms
      const trials = [...due.map(it => ({ it, review: true })), ...fresh.map(it => ({ it, review: false }))];
      const total = trials.length;
      const right = await drillRound(trials, async t => {
        const text = readText(t.it), plain = readPlain(t.it);
        currentText = null;
        stage('speak', plain ? 'Read aloud · no vowel points' : 'Read aloud', '');
        ask(plain ? 'No vowel points this time, the way Hebrew is printed. Read it aloud, then pick what it means.' : 'Read it aloud, then pick what it means.');
        ui.readText.textContent = text;
        ui.readText.hidden = false;
        // Wrong answers: other phrases of about the same length.
        const others = shuffle(known.filter(o => o.en !== t.it.en)).sort((a, b) => Math.abs(thOf(a).length - text.length) - Math.abs(thOf(b).length - text.length));
        const picks = [];
        for (const o of others.slice(0, 12)) if (picks.length < 3 && !picks.includes(o.en)) picks.push(o.en);
        const options = shuffle([t.it.en, ...picks]);
        const got = await pickChoice(options, 'list');
        const ok = options[got] === t.it.en;
        markChoices(options.indexOf(t.it.en), got);
        if (!t.again) commit(readId(t.it.id), ok ? 'good' : 'again', t.review);
        if (!ok && !t.again) trials.push({ ...t, again: true }); // once more before the end
        return { ok, again: t.again };
      }, async (t, res) => {
        const rom = fillAs(t.it.rom, true, mine === 'female');
        verdict(res.ok, res.ok ? 'Right' : 'Not quite. Listen and read along');
        const a0 = TONES.check(thOf(t.it).replace(LANG.notLetters, ''), rom), a = a0 && a0.tone ? a0 : null;
        if (a) { ui.readText.hidden = true; showWordReveal({ a, rom, en: '' }); } // one syllable: show what gives its tone
        stage('listen', 'Listen', t.it.en, rom);
        if (!a && S.follow) ui.readText.hidden = true; // the follow-along text takes its place
        if (!S.follow) ui.peek.textContent = rom;
        if (a) await sayHidden(thOf(t.it), mine); else await sayRaw(t.it.th, mine);
        stage('speak', 'Repeat', t.it.en, rom);
        if (!S.follow) ui.peek.textContent = rom;
      });
      await drillEnd(right, total, 'What you read correctly comes back in a few days.');
    });
  }

  // Letters › Sounds: flashcards for the sound a letter makes (the Learn cards ask for its name).
  // Front: the letter. Back: its sound, said by the voice the way Thai children learn it (ก = กอ),
  // and for a consonant what it turns into at the end of a syllable. Self-rated: Again / Got it.
  // Scores are kept per letter as "D:ls:<letter>", so a missed one comes up more often.
  // Hebrew: the back of the card says the letter's name, then a word that starts with (or shows) it.
  const SOUND_CARDS = LETTERS_ALL.map(it => ({ it, key: 'ls:' + it.th, said: it.name, saidRom: it.rom, sound: it.sound }));
  const SOUND_ROUND = 15, SOUND_NEW = 6;
  const soundTried = c => tallyOf(c.key).n > 0;
  // A round: the next few new letters in the order they are taught, then the ones that need it most.
  function soundDeck(group) {
    if (group != null) return shuffle(SOUND_CARDS.filter(c => c.it.group === group));
    const deck = SOUND_CARDS.filter(c => !soundTried(c)).slice(0, SOUND_NEW);
    const pool = SOUND_CARDS.filter(soundTried);
    while (deck.length < SOUND_ROUND && pool.length) deck.push(pool.splice(pool.indexOf(weighted(pool, c => need(c.key))), 1)[0]);
    return shuffle(deck);
  }
  // A word with the part that makes the sound picked out (`on`: one true / false per character), e.g. a
  // letter inside its key word, a vowel point inside the example. Which part it is comes from the
  // language (LANG.part). Drawn in layers, because a mark cannot be coloured apart from the letter
  // under it: the whole text dim, then the letters plus the marks that are part of it in colour, then
  // each letter on its own, dim or in colour.
  const MARK = LANG.combining || /(?!)/;
  function partOf(it, text) {
    const on = LANG.part ? LANG.part(it, text) : [...text].map(() => true);
    return on.some(Boolean) ? on : on.map(() => true); // nothing found: show it all, rather than all dim
  }
  function partWord(text, on, cls = '') {
    const chars = [...text];
    const w = h('span', 'pw ' + cls, null, 'th');
    const base = h('span', 'pw-base');
    chars.forEach((ch, i) => { if (!MARK.test(ch)) base.append(h('span', on[i] ? 'on' : null, ch)); });
    const mid = h('span', 'pw-on', chars.map((ch, i) => (on[i] || !MARK.test(ch) ? ch : '')).join(''));
    mid.setAttribute('aria-hidden', 'true'); base.setAttribute('aria-hidden', 'true');
    // A layer that has no mark of its own to show is left unpainted, so the letters are not drawn thick.
    const off = h('span', 'pw-off' + (chars.some((ch, i) => !on[i] && MARK.test(ch)) ? '' : ' unseen'), text);
    if (!chars.some((ch, i) => on[i] && MARK.test(ch))) mid.classList.add('unseen');
    w.append(off, mid, base);
    return w;
  }
  const soundGlyph = (it, cls) => partWord(it.th, partOf(it, it.th), cls);
  // Says something with its parts lit; a tap does the same. A newer one takes over from an older one.
  let soundTap = null, soundSay = 0;
  async function sayPart(els, text, folder) {
    els.forEach(e => e.classList.add('lit'));
    try { await sayHidden(text, folder); } finally { els.forEach(e => e.classList.remove('lit')); }
  }
  function tapPart(el, els, text, folder) {
    el.classList.add('tap');
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.title = 'Tap to hear it';
    const go = () => { if (!run || run.paused) return; soundSay++; silence(); sayPart(els, text, folder).catch(() => {}); };
    el.onclick = go;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } };
    return go;
  }
  // The key word (a letter's name, or a word with the sound) and the example, each with the part lit.
  function soundWords(it, cls) {
    const name = partWord(it.name, partOf(it, it.name), cls);
    const ex = it.example ? partWord(it.example.th, partOf(it, it.example.th), cls) : null;
    return { name, ex };
  }
  // The back of the card. Returns what plays by itself: the key word (with the big letter lit), then the example.
  function showSoundBack(c, folder) {
    const it = c.it;
    const glyph = ui.glyphText.firstElementChild;
    ui.reveal.textContent = '';
    ui.reveal.append(h('p', 'sound-big', c.sound));
    const desc = it.say.split('. ')[0];
    if (desc.toLowerCase() !== it.sound) ui.reveal.append(h('p', null, desc.startsWith(it.sound + ', ') ? desc.slice(it.sound.length + 2) : desc));
    const more = it.kind === 'final' && it.base ? `The form of ${it.base} at the end of a word` : it.final ? `At the end of a word: ${it.final}` : it.same ? `Sounds the same as ${it.same}` : '';
    if (more) { const m = h('p', 'sound-end'); setMixed(m, more); ui.reveal.append(m); }
    const w = soundWords(it, 'pw-md');
    const queue = [[[glyph, w.name], c.said]];
    soundTap = tapPart(glyph, [glyph, w.name], c.said, folder);
    glyph.removeAttribute('role'); glyph.removeAttribute('tabindex'); glyph.onclick = glyph.onkeydown = null; // the box around it is the button
    tapPart(w.name, [glyph, w.name], c.said, folder);
    const name = h('p', 'rom sound-word');
    name.append(w.name, ` ${it.rom}`);
    ui.reveal.append(name);
    if (w.ex) {
      tapPart(w.ex, [w.ex], it.example.th, folder);
      queue.push([[w.ex], it.example.th]);
      const ex = h('p', 'rom sound-word');
      ex.append(w.ex, ` ${it.example.rom} · ${it.example.en}`);
      ui.reveal.append(ex);
    }
    ui.reveal.hidden = false;
    return queue;
  }
  let soundFront = false; // the front of a card is up: tapping the letter turns it over
  const soundAsk = LANG.letters?.soundAsk;
  function startSounds(group) {
    const deck = soundDeck(group);
    if (!deck.length) return;
    return runDrill(group != null ? LETTER_GROUPS[group].title : 'Sound cards', async () => {
      const total = deck.length;
      let right = 0, t0 = Date.now();
      try {
        for (let k = 0; k < deck.length; k++) {
          const c = deck[k], folder = voiceFolder();
          let flipped = false, got = null;
          ui.bar.style.width = (Math.min(k, total) / total) * 100 + '%';
          ui.count.textContent = (k < total ? `${k + 1} of ${total}` : 'Once more') + (right ? ` · ${right} got` : '');
          const r = await step(async () => {
            clearDrill();
            showGlyph(c.it.th);
            ui.glyphText.replaceChildren(soundGlyph(c.it));
            soundTap = null;
            ui.glyph.classList.add('tap');
            if (!flipped) {
              currentText = null;
              soundFront = true;
              stage('speak', 'Say its sound', '');
              ask(soundAsk ? soundAsk(c.it) : c.it.kind === 'vowel' ? 'What sound does this vowel make?' : 'What sound does this letter make?');
              await pickChoice(['Show the sound'], 'pair');
              flipped = true;
            }
            soundFront = false;
            clearDrill();
            stage('listen', 'Tap to hear it again', '');
            ask('');
            const queue = showSoundBack(c, folder);
            // The voice plays while the buttons are already there to press; a tap on a part takes over.
            const mine = ++soundSay;
            (async () => {
              for (const [els, text] of queue) {
                if (els !== queue[0][0]) await wait(350);
                if (soundSay !== mine) return;
                await sayPart(els, text, folder);
              }
              if (soundSay === mine) currentText = c.said;
            })().catch(() => {});
            got = await pickChoice(['Again', 'Got it'], 'pair');
            soundSay++;
            silence();
          });
          soundFront = false; soundTap = null;
          if (r !== 'done' || got == null) continue; // skipped with Next
          const ok = got === 1;
          if (!c.again) {
            tally(c.key, ok);
            if (ok) right++;
            store.log[dayKey()] = (store.log[dayKey()] || 0) + 1;
            store.secs[dayKey()] = (store.secs[dayKey()] || 0) + Math.round(Math.min(Date.now() - t0, 60000) / 1000);
            save();
          }
          t0 = Date.now();
          if (!ok) deck.push({ ...c, again: true }); // it comes back before the end, until it is got
        }
      } finally { soundFront = false; soundTap = null; soundSay++; ui.glyph.classList.remove('tap'); }
      await drillEnd(right, total, right === total ? 'All of them. Well done.' : 'The ones you missed will come up more often.');
    });
  }
  const soundSum = cards => cards.map(c => tallyOf(c.key)).reduce((a, b) => ({ n: a.n + b.n, ok: a.ok + b.ok }), { n: 0, ok: 0 });
  function renderSounds() {
    const tried = SOUND_CARDS.filter(soundTried);
    const all = soundSum(SOUND_CARDS);
    const fresh = Math.min(SOUND_NEW, SOUND_CARDS.length - tried.length);
    const n = Math.min(SOUND_ROUND, fresh + tried.length);
    $('startSounds').textContent = `▶  Start · ${n} cards`;
    $('soundStats').textContent = tried.length
      ? `${tried.length} of ${SOUND_CARDS.length} sounds started · ${Math.round((all.ok / all.n) * 100)}% got first time` + (fresh ? ` · ${fresh} new this round` : '')
      : (LANG.letters?.soundIntro ? LANG.letters.soundIntro(SOUND_CARDS.length) : `${SOUND_CARDS.length} cards: the letters, their final forms and the vowels, a few new ones each round`);
    // Every sound, group by group, like the letter list under Learn: tap a row to hear it.
    const list = $('soundList');
    list.textContent = '';
    const current = (SOUND_CARDS.find(c => !soundTried(c)) || SOUND_CARDS[0]).it.group;
    LETTER_GROUPS.forEach((g, gi) => {
      const cards = SOUND_CARDS.filter(c => c.it.group === gi);
      if (!cards.length) return;
      const t = soundSum(cards), started = cards.filter(soundTried).length;
      const det = h('details');
      det.open = soundOpen.get(gi) ?? gi === current;
      const head = h('summary');
      keepOpen(soundOpen, gi, det, head);
      head.append(h('span', 'unit-name', `${g.title} (${started ? `${started} of ` : ''}${cards.length})` + (t.n ? ` · ${Math.round((t.ok / t.n) * 100)}%` : '')));
      const b = h('button', 'study-next', 'Practise');
      b.title = `Go through all ${cards.length} of this group as flashcards`;
      b.onclick = e => { e.preventDefault(); startSounds(gi); };
      head.append(b);
      det.append(head);
      for (const c of cards) det.append(soundRow(c));
      list.append(det);
    });
  }
  const soundOpen = new Map();
  // Outside a lesson: says each piece with its parts lit, one after the other.
  async function playParts(parts) {
    const mine = ++soundSay, folder = voiceFolder();
    silence();
    endPlayback?.();
    for (const [els, text] of parts) {
      if (els !== parts[0][0]) await tick(350);
      if (soundSay !== mine) return;
      els.forEach(e => e.classList.add('lit'));
      try { if (!(await playRecorded(text, folder, undefined, false))) await rawSpeak(text, 'th', S.thaiRate); }
      finally { els.forEach(e => e.classList.remove('lit')); }
    }
  }
  function soundRow(c) {
    const it = c.it, t = tallyOf(c.key);
    const row = h('div', 'vocab-row');
    const glyph = soundGlyph(it);
    const cell = h('span', 'letter-glyph kind-' + it.kind);
    cell.append(glyph);
    const w = soundWords(it, 'pw-sm');
    const parts = [[[glyph, w.name], c.said]];
    const text = h('span', 'vocab-text');
    const desc = it.say.split('. ')[0];
    const top = h('span');
    top.append(h('b', null, c.sound), desc.toLowerCase() !== it.sound ? ` · ${desc.startsWith(it.sound + ', ') ? desc.slice(it.sound.length + 2) : desc}` : '');
    const sub = h('span', 'muted small vocab-rom');
    sub.append(w.name, ` ${it.rom}`);
    if (w.ex) { parts.push([[w.ex], it.example.th]); sub.append(' · ', w.ex, ` ${it.example.rom}, ${it.example.en}`); }
    text.append(top, sub);
    const play = h('button', 'play', '▶');
    play.setAttribute('aria-label', `Play: ${c.sound}`);
    const dot = h('span', 'dot ' + (!t.n ? '' : t.ok / t.n >= 0.8 ? 'known' : 'learning'));
    dot.title = t.n ? `${t.ok} of ${t.n} got` : 'Not tried yet';
    row.append(play, cell, text, dot);
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.onclick = () => playParts(parts).catch(() => {});
    row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.onclick(); } };
    return row;
  }

  // Words › Roots: every root with its family; tap a word to hear it.
  function renderRoots() {
    const box = $('rootList');
    if (!box || box.childElementCount) return;
    for (const r of ROOTS) {
      const card = h('div', 'card root-card');
      const head = h('p', 'root-head');
      head.append(h('span', 'root-letters', r.root, 'th'), h('span', 'root-en', r.en));
      card.append(head);
      if (r.note) card.append(h('p', 'muted small', r.note));
      const fam = h('div', 'wc-parts');
      for (const [th, rom, en] of r.words) {
        const b = h('button', 'wc-part');
        b.append(h('span', 'wc-part-th', th, 'th'), h('span', 'wc-part-rom', rom), h('span', 'wc-part-en', en));
        b.title = 'Play';
        b.onclick = () => {
          silence(); endPlayback?.();
          const mine = ++wordRun;
          b.classList.add('now');
          playRecorded(th, voiceFolder(), undefined, false)
            .then(ok => ok || mine !== wordRun ? 0 : rawSpeak(th, 'th', S.thaiRate))
            .finally(() => b.classList.remove('now'));
        };
        fam.append(b);
      }
      card.append(fam);
      box.append(card);
    }
  }

  // Listen › To him or to her?: a phrase with listener forms ({>…|…}) plays; was it said to a man or
  // to a woman? The voice is either one, since the voice is the speaker, not the listener. Only phrases
  // whose two forms sound different (their pronunciation guides differ): German fatigué and fatiguée are
  // spelled apart but said the same, so they can't be told apart by ear.
  const GENDER_POOL = ALL.filter(it => /\{>/.test(it.th) && LANG.fillForms(it.rom || '', false, false) !== LANG.fillForms(it.rom || '', false, true));
  const plainEn = it => it.en.replace(/ \(to a (man|woman)\)$/, '');
  function startEarGender() {
    return runDrill('To him or to her?', async () => {
      const trials = [];
      let prev = null;
      for (let k = 0; k < 15; k++) {
        const it = weighted(GENDER_POOL.filter(x => x !== prev), x => need('eg:' + x.id));
        prev = it;
        trials.push({ it, lf: Math.random() < 0.5 });
      }
      const right = await drillRound(trials, async t => {
        const folder = Math.random() < 0.5 ? 'male' : 'female';
        stage('listen', 'Listen', '');
        ask('Is this said to a man or to a woman?');
        await sayHidden(fillAs(t.it.th, false, folder === 'female', t.lf), folder);
        stage('speak', 'Tap to hear again');
        const got = await pickChoice(['To a man', 'To a woman'], 'pair');
        const ok = (got === 1) === t.lf;
        markChoices(t.lf ? 1 : 0, got);
        tally('eg:' + t.it.id, ok);
        tally('eg:' + (t.lf ? 'f' : 'm'), ok);
        return { ok, folder };
      }, async (t, res) => {
        const f = res.folder === 'female';
        const forms = [false, true].map(lf => ({ th: fillAs(t.it.th, false, f, lf), rom: fillAs(t.it.rom, true, f, lf) }));
        verdict(res.ok, `${res.ok ? 'Right' : 'Not quite'}: it was said to a ${t.lf ? 'woman' : 'man'}`);
        stage('listen', 'Listen', plainEn(t.it), forms[+t.lf].rom);
        ui.reveal.textContent = '';
        forms.forEach((x, k) => {
          const row = h('p', 'gender-form' + (k === +t.lf ? ' heard' : ''));
          row.append(h('b', null, k ? 'To a woman: ' : 'To a man: '), h('span', 'thai', x.th, 'th'), ` ${x.rom}`);
          ui.reveal.append(row);
        });
        ui.reveal.hidden = false;
        ask('Listen to both, side by side.');
        await playSideBySide(forms, res.folder);
      });
      await drillEnd(right, trials.length, right === trials.length ? 'All of them. Well done.' : 'The phrases you missed will come up more often.');
    });
  }

  // The drills' home screens: how each has gone so far.
  function statChip(label, key, icon) {
    const t = tallyOf(key);
    const c = h('span', 'drill-stat' + (t.n >= 4 && t.ok / t.n < 0.6 ? ' weak' : ''));
    if (icon) c.append(icon);
    c.append(label, h('b', null, t.n ? Math.round((t.ok / t.n) * 100) + '%' : '–'));
    c.title = t.n ? `${t.ok} of ${t.n} right` : 'Not tried yet';
    return c;
  }
  function renderDrills() {
    renderTexts();
    renderTones();
    renderSounds();
    renderRoots();
    const eg = $('earGenderStats');
    eg.textContent = '';
    eg.append(statChip('To a man', 'eg:m'), statChip('To a woman', 'eg:f'));
    const et = $('earToneStats');
    et.textContent = '';
    for (const t of TONE_LIST) et.append(statChip(TONE_LABEL[t], 'et:' + t, toneIcon(t)));
    const pairs = Object.keys(store.items).filter(k => k.startsWith('D:ec:')).map(k => store.items[k]).reduce((a, p) => ({ n: a.n + p.reps, ok: a.ok + p.reps - p.lapses }), { n: 0, ok: 0 });
    const pc = h('span', 'drill-stat' + (pairs.n >= 4 && pairs.ok / pairs.n < 0.6 ? ' weak' : ''));
    pc.append('Same sounds', h('b', null, pairs.n ? Math.round((pairs.ok / pairs.n) * 100) + '%' : '–'));
    et.append(pc);
    const es = $('earSoundStats');
    es.textContent = '';
    const kinds = TONES.KINDS || {};
    for (const [kind, label] of Object.entries(kinds)) {
      const tot = TONES.SOUNDS.filter(s => s.kind === kind).map(s => tallyOf('es:' + s.key)).reduce((a, b) => ({ n: a.n + b.n, ok: a.ok + b.ok }), { n: 0, ok: 0 });
      const c = h('span', 'drill-stat' + (tot.n >= 4 && tot.ok / tot.n < 0.6 ? ' weak' : ''));
      c.append(label, h('b', null, tot.n ? Math.round((tot.ok / tot.n) * 100) + '%' : '–'));
      es.append(c);
    }
    const open = openSentences(), all = SENTENCE_SETS.reduce((n, s) => n + s.items.length, 0);
    const heard = open.filter(s => store.items['D:' + sentenceKey(s.th)]);
    const got = heard.filter(s => store.items['D:' + sentenceKey(s.th)].lapses === 0).length;
    $('sentenceStats').textContent = open.length
      ? `${open.length} of ${all} sentences open from the units you have learned · ${heard.length} heard` + (heard.length ? `, ${got} understood first time` : '')
      : 'Sentences open up unit by unit as you learn the words. Finish a unit in Words to start.';
    for (const [kind, id] of [['b', 'sentenceBuildStats'], ['c', 'clozeStats'], ['d', 'dictationStats']]) {
      const t = Object.keys(store.items).filter(k => k.startsWith(`D:${kind}:`)).map(k => store.items[k]).reduce((a, p) => ({ n: a.n + p.reps, ok: a.ok + p.reps - p.lapses }), { n: 0, ok: 0 });
      $(id).textContent = !open.length ? 'Opens when you finish a unit in Words.' : t.n ? `${t.ok} of ${t.n} right so far` : 'Not tried yet';
    }
    const rt = Object.keys(store.items).filter(k => k.startsWith('D:rt:')).map(k => store.items[k]).reduce((a, p) => ({ n: a.n + p.reps, ok: a.ok + p.reps - p.lapses }), { n: 0, ok: 0 });
    $('readToneStats').textContent = rt.n ? `${rt.ok} of ${rt.n} right so far · 15 words a round` : '15 words a round · the app checks your answer';
    const due = readDue().length, fresh = readFresh().length, going = ALL.filter(it => store.items[readId(it.id)]).length;
    $('statReadDue').textContent = Math.min(due, 20);
    $('statReadNew').textContent = fresh;
    $('statReadDone').textContent = going;
    $('readNext').textContent = due || fresh ? 'Read what you can say' : going ? 'All read for today' : 'Learn some words first';
    $('startRead').textContent = due && fresh ? '▶  Start: review + new' : due ? '▶  Start review' : '▶  Start';
    const n = Math.min(due, 20) + Math.min(fresh, 10);
    $('readEstimate').textContent = n ? `${n} phrases · about ${Math.max(1, Math.round(n * 0.35))} min` : going ? 'Come back tomorrow, or learn more words.' : 'Reading starts from the phrases you have learned in Words.';
  }
  $('startEarTone').onclick = startEarTone;
  $('startEarGender').onclick = startEarGender;
  $('startEarSound').onclick = startEarSound;
  $('startSentences').onclick = startSentences;
  $('startSentenceBuild').onclick = startBuild;
  $('startCloze').onclick = startCloze;
  $('startDictation').onclick = startDictation;
  $('startSounds').onclick = () => startSounds();
  $('startReadTone').onclick = startReadTone;
  $('startRead').onclick = startRead;
  // In a drill the orb plays the question again; keys 1 to 9 answer.
  ui.orb.onclick = () => { if (drillMode && currentText && run && !run.paused) $('replay').click(); };
  document.addEventListener('keydown', e => {
    if (!drillMode || ui.session.hidden || !/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
    const b = choiceBtns[+e.key - 1];
    if (b && !b.disabled) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
  }, true);

  // ---------- install & offline ----------
  const AUDIO_CACHE = 'lithuanian-ear-audio-v1'; // must match sw.js
  let installEvt = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEvt = e;
    $('installBtn').hidden = false;
    $('installHint').hidden = true;
  });
  window.addEventListener('appinstalled', () => { installEvt = null; $('installBtn').hidden = true; });
  $('installBtn').onclick = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice;
    installEvt = null;
    $('installBtn').hidden = true;
  };
  // iPhone and iPad have no install prompt: only the browser's Share menu can add the app, so say where it is.
  // Opened from the Home Screen, the app keeps its own storage, which iOS doesn't clear after a week away.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) $('installHint').innerHTML = 'To install, tap <b>Share</b> (□↑; in Chrome it is in the address bar), then <b>Add to Home Screen</b>. '
    + 'Open the app from there and download the audio in it: the Home Screen app keeps its own copy, and iPhone won’t clear it if you are away for a week.';
  if (!standalone()) setTimeout(() => { if (!installEvt) $('installHint').hidden = false; }, 3000);

  const audioUrls = () => [...new Set(Object.values(AUDIO))]
    .flatMap(id => ['male', 'female'].map(v => new URL(`audio/${v}/${id}.mp3`, location.href).href))
    .concat(Object.entries(NATIVE).flatMap(([id, by]) => [['m', 'male'], ['f', 'female']]
      .filter(([k]) => by[k]).map(([, v]) => new URL(`audio/native/${v}/${id}.mp3`, location.href).href)));
  // Recordings that were corrected keep their file name (app/audio-fixed.js: id -> version that fixed it).
  // A copy saved on this device before that is dropped, so the corrected one is used.
  const FIXED_KEY = AUDIO_CACHE + '-fixed';
  async function dropOldAudio(c) {
    const fixed = Object.entries(window.AUDIO_FIXED || {}), newest = Math.max(0, ...fixed.map(([, v]) => v));
    let seen = 0;
    try { seen = +localStorage.getItem(FIXED_KEY) || 0; } catch { return; }
    if (newest <= seen) return;
    for (const [id, v] of fixed) if (v > seen) await Promise.all(['male', 'female'].map(f => c.delete(new URL(`audio/${f}/${id}.mp3`, location.href).href)));
    localStorage.setItem(FIXED_KEY, String(newest));
  }
  async function offlineState() {
    if (!('caches' in window)) return null;
    const c = await caches.open(AUDIO_CACHE);
    await dropOldAudio(c);
    const have = new Set((await c.keys()).map(r => r.url));
    const urls = audioUrls();
    const missing = urls.filter(u => !have.has(u));
    return { total: urls.length, have: urls.length - missing.length, missing };
  }
  const fmtMB = b => (b >= 10 * 1048576 ? Math.round(b / 1048576) : Math.round(b / 104857.6) / 10) + ' MB';
  // The same state, in two places: the status line in More and the nudge on Words.
  function setOfflineStatus(more, nudge) {
    $('offlineStatus').textContent = more;
    $('offlineNudgeText').textContent = nudge ?? more;
  }
  async function renderOffline() {
    const st = await offlineState();
    if (!st || !st.total) return;
    const size = window.AUDIO_BYTES || 0;          // written by tools/generate_audio.py
    const left = size ? fmtMB(size * st.missing.length / st.total) : '';
    const all = size ? ` (${fmtMB(size)})` : '';
    if (!st.missing.length) {
      setOfflineStatus(`✓ Ready offline: all ${st.total} audio files are saved on this device.`);
      $('offlineBtn').hidden = $('offlineNudge').hidden = true;
      offlineReady = true; renderChip();
    } else {
      setOfflineStatus(
        st.have ? `${st.have} of ${st.total} audio files saved. Download the rest, about ${left}, to use lessons without internet.`
                : `Save all the audio${all} so lessons work without internet.`,
        st.have ? `${st.have} of ${st.total} audio files saved — about ${left} to go.`
                : `No signal where you are going? Save every phrase${all} to this device.`);
      $('offlineBtn').hidden = $('offlineNudge').hidden = false;
      offlineReady = false; renderChip();
    }
  }
  let downloading = false;
  async function downloadAudio() {
    if (downloading) return;
    downloading = true;
    $('offlineBtn').disabled = $('offlineNudgeBtn').disabled = true;
    try {
      try { await navigator.storage?.persist?.(); } catch {} // ask the browser not to evict it
      const st = await offlineState();
      const c = await caches.open(AUDIO_CACHE);
      const queue = [...st.missing];
      let done = st.have, failed = 0;
      const worker = async () => {
        while (queue.length) {
          const u = queue.shift();
          try { const r = await fetch(u, { cache: 'no-store' }); if (r.status === 200) await c.put(u, r); else failed++; }
          catch { failed++; }
          done++;
          setOfflineStatus(`Downloading… ${done} / ${st.total}`);
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
      if (failed) setOfflineStatus(`${failed} files didn't download. Check your connection and press the button again.`);
      else await renderOffline();
    } finally {
      downloading = false;
      $('offlineBtn').disabled = $('offlineNudgeBtn').disabled = false;
    }
  }
  $('offlineBtn').onclick = downloadAudio;
  $('offlineNudgeBtn').onclick = downloadAudio;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  // Updates: ask the server which version is newest. If it is newer than this copy (a saved offline copy
  // can get stuck on a slow connection), reload onto it once: at once when the app has just opened
  // or the learner asked, otherwise when they tap the banner. Never in the middle of a lesson.
  async function checkForUpdate(manual, launch = false) {
    const say = t => { const el = $('updateStatus'); if (el) el.textContent = t; };
    if (inSession) return;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      const { v } = await r.json();
      if (!(v > APP_V)) { if (manual) say(`Up to date (version ${APP_V}).`); return; }
      let done = null;
      try { done = sessionStorage.getItem('lithuanian-ear-updated-to'); } catch {}
      if (done === String(v) && !manual) return; // reloaded for it already: don't loop
      if (!manual && !launch) { updateBanner(v); return; }
      say('Updating…');
      const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
      await reg?.update().catch(() => {});
      if (inSession) return; // a lesson was started meanwhile: next time
      try { sessionStorage.setItem('lithuanian-ear-updated-to', String(v)); } catch {}
      location.reload();
    } catch { if (manual) say('Could not check: no connection?'); }
  }
  // A newer version while the app is open: offered, not forced.
  let updateLater = 0;
  function updateBanner(v) {
    if ($('updateBanner') || updateLater === v) return;
    const bar = h('div', 'update-banner'), go = h('button', 'primary', 'Update now'), later = h('button', 'link', 'Later');
    bar.id = 'updateBanner';
    bar.setAttribute('role', 'status');
    go.onclick = () => { bar.remove(); checkForUpdate(true); };
    later.onclick = () => { updateLater = v; bar.remove(); };
    bar.append(h('span', null, 'A new version is ready.'), go, later);
    document.body.append(bar);
  }
  checkForUpdate(false, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
  if ($('checkUpdate')) {
    $('appVersion').textContent = `Version ${APP_V}`;
    $('checkUpdate').onclick = () => checkForUpdate(true);
  }
  renderOffline();

  renderVoiceInfo();
  const start = fromHash(); // opened from a link like …/#song: that tab, now or once setup is done
  if (start) { tab = start.view; if (start.pane) { picked[tab] = true; setPane(tab, start.pane); } }
  show(profile && S.gender ? 'home' : 'setup');
})();

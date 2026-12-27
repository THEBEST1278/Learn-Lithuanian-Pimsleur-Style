// The Anki deck's notes, as JSON, read from the course files the app uses (tools/make_anki.py packs them).
//   node tools/anki-data.js
// Every note: { guid, deck, kind, en, forms: [{ who, th, rom, audio: [[voice, text]] }], note }
//   forms: one per speaker form that differs (a man's and a woman's), each heard in that speaker's voice;
//          a phrase the same for everyone has one form, heard in both voices.
// A phrase with listener forms ({>…|…}) becomes two notes, "(to a man)" and "(to a woman)", as in the app.
// Songs are left out.
global.window = {};
const fs = require('fs');
const path = require('path');
const APP = path.join(__dirname, '..', 'app');
const has = f => fs.existsSync(path.join(APP, f));
const LANG = require(path.join(APP, 'lang.js'));
window.LANG = window.LANG || LANG;
for (const f of ['course', 'dialogues', 'drills', 'etymology', 'letters', 'audio-manifest', 'native-audio']) if (has(f + '.js')) require(path.join(APP, f + '.js'));
const L = window.LANG;
const AUDIO = window.AUDIO || {};
const fill = (s, f, lf) => (s ? L.fillForms(s, f, lf) : s);
const romOf = (th, rom, f, lf) => (rom ? fill(rom, f, lf) : L.romanize ? L.romanize(fill(th, f, lf)) : '');
const hasListener = s => /\{>/.test(s || '');
const hasSpeaker = s => /\{(?!>)/.test(s || '');
const noteText = n => (Array.isArray(n) ? n.map(x => x.en || '').filter(Boolean).join(' ') : typeof n === 'string' ? n.replace(/\[([^\]]*)\]/g, '$1') : '');

const notes = [];
const voiced = text => (AUDIO[text] ? text : null);
// One item (phrase, sentence, conversation line) as one or two notes.
function addItem({ guid, deck, kind, en, th, rom, note, speaker }) {
  // In a conversation the listener is the other person, so a line is never split by listener.
  const listeners = hasListener(th) && speaker == null ? [false, true] : [null];
  for (const lf of listeners) {
    const forms = [];
    if (speaker != null) {
      // A conversation line: its own speaker only.
      const t = fill(th, speaker, lf ?? !speaker);
      forms.push({ who: '', th: t, rom: romOf(th, rom, speaker, lf ?? !speaker), audio: [[speaker ? 'female' : 'male', voiced(t)]] });
    } else if (hasSpeaker(th)) {
      for (const f of [false, true]) {
        const t = fill(th, f, !!lf);
        forms.push({ who: f ? 'a woman says' : 'a man says', th: t, rom: romOf(th, rom, f, !!lf), audio: [[f ? 'female' : 'male', voiced(t)]] });
      }
    } else {
      const t = fill(th, false, !!lf);
      forms.push({ who: '', th: t, rom: romOf(th, rom, false, !!lf), audio: [['male', voiced(t)], ['female', voiced(t)]] });
    }
    const to = lf == null ? '' : ` (to a ${lf ? 'woman' : 'man'})`;
    // Marks in the meaning: a line has one speaker; a phrase has both forms on one card.
    const slash = (m, a, b) => `${a} / ${b}`;
    const mean = speaker != null ? fill(en, speaker, lf ?? !speaker)
      : (lf == null ? en : en.replace(/\{>([^|{}]*)\|([^|{}]*)\}/g, (m, a, b) => (lf ? b : a))).replace(/\{>?([^|{}]*)\|([^|{}]*)\}/g, slash);
    notes.push({ guid: guid + (lf == null ? '' : lf ? ':f' : ':m'), deck, kind, en: mean + to, forms, note: noteText(note) });
  }
}

const UNITS = (window.COURSE?.units || []).filter(u => !u.song);
const titleOf = {};
UNITS.forEach((u, i) => {
  titleOf[u.key] = u.title;
  for (const it of u.items) addItem({ guid: 'p:' + it.id, deck: ['Units', u.level || 'Units', u.title], kind: 'phrase', en: it.en, th: it.th, rom: it.rom, note: it.note });
});
for (const set of window.SENTENCES || []) {
  set.items.forEach(([th, rom, en], i) => addItem({ guid: `s:${set.unit}:${i}`, deck: ['New sentences', titleOf[set.unit] || set.unit], kind: 'sentence', en, th, rom }));
}
for (const [key, d] of Object.entries(window.DIALOGUES || {})) {
  d.lines.forEach((l, i) => addItem({ guid: `d:${key}:${i}`, deck: ['Conversations', titleOf[key] || key], kind: 'line', en: l.en, th: l.th, rom: l.rom, speaker: l.who === 'B' }));
}
for (const r of window.ROOTS || []) {
  const name = r.root ? `${r.root} · ${r.en}` : r.en || r.title;
  for (const [th, rom, en] of r.words) addItem({ guid: `r:${r.root || r.en}:${th}`, deck: ['Word families', name], kind: 'word', en, th, rom });
}
for (const g of window.LETTERS?.groups || []) {
  for (const it of g.items) {
    const ex = it.example;
    notes.push({
      guid: it.id, deck: ['Letters', g.title], kind: 'letter', glyph: it.th, name: it.name, nameRom: it.rom || '',
      sound: it.sound || '', say: it.say || '', extra: noteText(it.note),
      example: ex ? { th: ex.th, rom: ex.rom || '', en: ex.en || '' } : null,
      audio: [['male', voiced(it.name)], ['female', voiced(it.name)], ...(ex ? [['male', voiced(ex.th)]] : [])],
    });
  }
}
process.stdout.write(JSON.stringify({
  code: L.code, name: L.name, dir: L.dir || 'ltr', narrator: L.narrator || 'en-US',
  audio: AUDIO, native: window.NATIVE_AUDIO || {}, notes,
}));

// Prints every Lithuanian string the app can speak, as a JSON array, in every gender form it can take.
//   node tools/list-texts.js            the JSON array (used by tools/generate_audio.py)
global.window = {};
const LANG = require('../app/lang.js');
require('../app/course.js');
require('../app/dialogues.js');
require('../app/songs.js');
require('../app/letters.js');
require('../app/drills.js');
require('../app/texts.js');
require('../app/etymology.js'); // roots: each root's family of words
const TONES = require('../app/tones.js'); // the sound pairs for Listen › Tricky sounds

const texts = new Set();
// Every "from the end" piece used by reverse building (suffixes at spaces).
const addWithSuffixes = text => {
  const chunks = text.split(' ').filter(Boolean);
  for (let i = 0; i < chunks.length; i++) texts.add(chunks.slice(i).join(' '));
};
const BOTH = [false, true];

// Phrases: either voice (speaker), talking to a man or a woman (listener).
for (const unit of window.COURSE.units) {
  for (const it of unit.items) {
    const raw = [it.th, ...(it.parts || []).map(p => p.th), ...(it.note || []).filter(n => n.th).map(n => n.th)];
    for (const f of BOTH) for (const lf of BOTH) for (const t of raw) texts.add(LANG.fillForms(t, f, lf));
  }
}
// Conversations: each line's speaker talks to the other person, who is the other gender.
for (const d of Object.values(window.DIALOGUES)) {
  for (const line of d.lines) for (const f of BOTH) addWithSuffixes(LANG.fillForms(line.th, f, !f));
}
for (const song of window.SONGS) {
  for (const sec of song.sections || []) for (const line of sec.lines) addWithSuffixes(line.th);
}
for (const g of window.LETTERS.groups) for (const it of g.items) { texts.add(it.name); if (it.example) texts.add(it.example.th); }
for (const set of window.SENTENCES) for (const [th] of set.items) for (const f of BOTH) for (const lf of BOTH) texts.add(LANG.fillForms(th, f, lf));
for (const t of window.TEXTS || []) for (const [th] of t.lines) for (const f of BOTH) for (const lf of BOTH) texts.add(LANG.fillForms(th, f, lf));
for (const r of window.ROOTS || []) for (const [th] of r.words) texts.add(th);
for (const set of [...TONES.SOUNDS, ...TONES.CONTRASTS, ...TONES.CHANGES]) for (const [th] of set.words) texts.add(th);
for (const row of Object.values(TONES.CHART.rows)) for (const cell of Object.values(row)) for (const [th] of cell) texts.add(th);
for (const e of Object.values(window.ETYMOLOGY || {})) for (const [th] of e.parts) texts.add(th);
texts.add(LANG.testPhrase);
process.stdout.write(JSON.stringify([...texts]));

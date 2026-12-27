// Writes the lists of phrases for native speaker volunteers to record:
//   docs/recording-male.md    for a man (male forms)
//   docs/recording-female.md  for a woman (female forms)
// Each phrase has a file name. The volunteer saves each recording under that name (any audio format),
// then tools/add_native.py puts them in the app.
//   node tools/recording_list.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
global.window = {};
global.window = global.window || {};
const LANG = require('../app/lang.js');
require('../app/course.js');
require('../app/dialogues.js');
require('../app/letters.js');
require('../app/texts.js');

const ROOT = path.join(__dirname, '..');
// The same id as tools/generate_audio.py: the first 10 hex characters of the sha1 of the text.
const key = text => crypto.createHash('sha1').update(text, 'utf8').digest('hex').slice(0, 10);
let manifest = {};
try { global.window.AUDIO = {}; require('../app/audio-manifest.js'); manifest = window.AUDIO; } catch {}
let native = {};
try { require('../app/native-audio.js'); native = window.NATIVE_AUDIO || {}; } catch {}

function list(female) {
  const tag = female ? 'f' : 'm';
  const seen = new Set();
  const sections = [];
  const add = (rows, th, rom, en, listenerFemale) => {
    const text = LANG.fillForms(th, female, listenerFemale);
    if (seen.has(text)) return;
    seen.add(text);
    if (!manifest[text]) console.warn(`not in app/audio-manifest.js (run tools/generate_audio.py): ${text}`);
    rows.push({ id: key(text), text, rom: LANG.fillForms(rom || (LANG.romanize ? LANG.romanize(th) : ''), female, listenerFemale), en: LANG.fillForms(en, female, listenerFemale), done: !!native[key(text)]?.[tag] });
  };
  for (const unit of window.COURSE.units) {
    const rows = [];
    for (const it of unit.items) {
      for (const lf of [false, true]) {
        const to = /\{>/.test(it.th) ? (lf ? ' (to a woman)' : ' (to a man)') : '';
        add(rows, it.th, it.rom, it.en + to, lf);
        for (const p of it.parts || []) add(rows, p.th, p.rom, `part of: ${it.en}`, lf);
        for (const n of it.note || []) if (n.th) add(rows, n.th, '', `example in the note for: ${it.en}`, lf);
      }
    }
    const d = window.DIALOGUES[unit.key];
    // In a conversation the speaker talks to the other person, who is the other gender.
    if (d) for (const line of d.lines) add(rows, line.th, line.rom, `conversation: ${line.en}`, !female);
    sections.push({ title: unit.title, rows });
  }
  // The alphabet: each letter's or vowel's name, and its example word.
  const rows = [];
  for (const g of window.LETTERS.groups) for (const it of g.items) {
    add(rows, it.name, it.rom, `name of ${it.th} (${it.kind === 'vowel' ? 'vowel' : 'letter'})`, false);
    if (it.example) add(rows, it.example.th, it.example.rom, `example for ${it.th}: ${it.example.en}`, false);
  }
  sections.push({ title: 'The alphabet', rows });
  // Short texts: some are always read by a woman or by a man.
  const lines = [];
  for (const x of window.TEXTS || []) if (!x.voice || (x.voice === 'female') === female) for (const [th, rom, en] of x.lines) for (const lf of [false, true]) add(lines, th, rom, `${x.title}: ${en}`, lf);
  sections.push({ title: 'Short texts', rows: lines });
  return sections;
}

function write(female) {
  const who = female ? 'a woman' : 'a man';
  const sections = list(female);
  const total = sections.reduce((n, s) => n + s.rows.length, 0);
  const done = sections.reduce((n, s) => n + s.rows.filter(r => r.done).length, 0);
  let md = `# Phrases to record: ${female ? 'female' : 'male'} voice\n\n`;
  md += `For ${who}: these are the forms ${who} says. ${done} of ${total} recorded so far.\n\n`;
  md += 'How to record: a quiet room, phone about a hand\'s width from your mouth, normal everyday speed. ';
  md += 'Say each phrase once, the way you would in real life. Leave about half a second of silence before and after.\n\n';
  md += 'Save each recording with the **file name** shown (for example `1a2b3c4d5e.m4a`; any audio format is fine), ';
  md += 'and send them all together. Thank you!\n';
  for (const s of sections) {
    md += `\n## ${s.title}\n\n| File name | Lithuanian | Pronunciation | Meaning | Recorded |\n|---|---|---|---|---|\n`;
    for (const r of s.rows) md += `| \`${r.id}\` | ${r.text} | ${r.rom} | ${r.en.replace(/\|/g, '/')} | ${r.done ? 'yes' : ''} |\n`;
  }
  const out = path.join(ROOT, 'docs', `recording-${female ? 'female' : 'male'}.md`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, md);
  console.log(`${path.relative(ROOT, out)}: ${total} phrases, ${done} recorded`);
}
write(false);
write(true);

// The same lists for the recording page (record.html), so it names every recording correctly.
const data = {};
for (const [voice, female] of [['male', false], ['female', true]])
  data[voice] = list(female).map(s => ({ title: s.title, rows: s.rows.map(({ id, text, rom, en }) => [id, text, rom, en]) }));
fs.writeFileSync(path.join(ROOT, 'app', 'recording-list.js'),
  '// What to record, for record.html. Generated by tools/recording_list.js: do not edit by hand.\n' +
  '// voice -> sections of [file name, Lithuanian, pronunciation guide, meaning].\n' +
  'window.RECORDING_LIST = ' + JSON.stringify(data) + ';\n');
console.log('app/recording-list.js: written');

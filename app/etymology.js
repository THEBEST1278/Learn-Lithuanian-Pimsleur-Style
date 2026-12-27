// Where words come from, shown when a word is tapped in the follow-along text (dotted underline).
//   en:    what the whole word means (the meaning to learn)
//   parts: the pieces it is built from: [Lithuanian, guide, meaning of the piece on its own]
//          (guide: null, from app/lang.js at the end of this file)
//   note:  optional; the story behind it, or other words built the same way
// The keys are the words as they appear in the course, in small letters.
// Every entry should be checked by a native speaker (docs/REVIEW.md).
window.ETYMOLOGY = {
  "atsiprašau": { en: "excuse me", parts: [["at", null, "back"], ["si", null, "oneself"], ["prašau", null, "I ask"]], note: "I ask myself off: I beg to be excused." },
  "pasimatymo": { en: "the seeing each other", parts: [["pa", null, "(once)"], ["si", null, "each other"], ["matyti", null, "to see"]], note: "Until we see each other." },
  "labanakt": { en: "good night", parts: [["laba", null, "good"], ["naktis", null, "a night"]] },
  "žinoma": { en: "of course", parts: [["žinoti", null, "to know"]], note: "Known." },
  "vienuolika": { en: "eleven", parts: [["vienas", null, "one"], ["lika", null, "left over"]], note: "Ten, and one left over." },
  "dvylika": { en: "twelve", parts: [["du", null, "two"], ["lika", null, "left over"]], note: "Ten, and two left over. English twelve hides the very same words: two left." },
  "dvidešimt": { en: "twenty", parts: [["dvi", null, "two"], ["dešimt", null, "ten"]], note: "Two tens." },
  "penkiasdešimt": { en: "fifty", parts: [["penkias", null, "five"], ["dešimt", null, "ten"]], note: "Five tens." },
  "bankomatas": { en: "a cash machine", parts: [["bankas", null, "a bank"], ["automatas", null, "a machine"]] },
  "žemėlapyje": { en: "on the map", parts: [["žemė", null, "the earth"], ["lapas", null, "a leaf"]], note: "An earth-leaf." },
  "stotelė": { en: "a stop", parts: [["stotis", null, "a station"], ["elė", null, "little"]], note: "A little station." },
  "išėjimas": { en: "an exit", parts: [["iš", null, "out"], ["ėjimas", null, "a going"]] },
  "įėjimas": { en: "an entrance", parts: [["į", null, "in"], ["ėjimas", null, "a going"]] },
  "daržovės": { en: "vegetables", parts: [["daržas", null, "a garden"]], note: "What the garden gives." },
  "slaptažodis": { en: "a password", parts: [["slaptas", null, "secret"], ["žodis", null, "a word"]], note: "A secret word." },
  "rankšluosčio": { en: "a towel", parts: [["ranka", null, "a hand"], ["šluostyti", null, "to wipe"]], note: "A hand-wiper." },
  "savaitgalį": { en: "at the weekend", parts: [["savaitė", null, "a week"], ["galas", null, "an end"]], note: "A week's end." },
  "krepšinį": { en: "basketball", parts: [["krepšys", null, "a basket"]], note: "The basket game." },
  "pirmadienis": { en: "Monday", parts: [["pirmas", null, "first"], ["diena", null, "a day"]] },
  "antradienis": { en: "Tuesday", parts: [["antras", null, "second"], ["diena", null, "a day"]] },
  "trečiadienis": { en: "Wednesday", parts: [["trečias", null, "third"], ["diena", null, "a day"]] },
  "penktadienis": { en: "Friday", parts: [["penktas", null, "fifth"], ["diena", null, "a day"]] },
  "šeštadienis": { en: "Saturday", parts: [["šeštas", null, "sixth"], ["diena", null, "a day"]] },
  "sekmadienis": { en: "Sunday", parts: [["sekmas", null, "seventh (an old word)"], ["diena", null, "a day"]] },
  "šiandien": { en: "today", parts: [["ši", null, "this"], ["diena", null, "a day"]], note: "This day." },
  "senamiestyje": { en: "in the old town", parts: [["senas", null, "old"], ["miestas", null, "a town"]] },
  "geležinkelis": { en: "a railway", parts: [["geležinis", null, "of iron"], ["kelias", null, "a road"]], note: "An iron road." },
  "gydytojo": { en: "a doctor", parts: [["gydyti", null, "to heal"], ["tojas", null, "(the one who does it)"]] },
  "mokytojas": { en: "a teacher", parts: [["mokyti", null, "to teach"], ["tojas", null, "(the one who does it)"]] },
  "ligoninė": { en: "a hospital", parts: [["ligonis", null, "a sick person"], ["inė", null, "a place for"]] },
  "vaistinė": { en: "a pharmacy", parts: [["vaistai", null, "medicine"], ["inė", null, "a place for"]] },
  "virtuvėje": { en: "in the kitchen", parts: [["virti", null, "to boil, to cook"], ["tuvė", null, "a place for"]] },
  "nuotrauka": { en: "a photo", parts: [["nu", null, "off"], ["traukti", null, "to pull"]], note: "Something pulled off." },
  "pavasaris": { en: "spring", parts: [["pa", null, "before"], ["vasara", null, "summer"]], note: "What comes before summer." },
  "geriausias": { en: "best", parts: [["geras", null, "good"], ["iausias", null, "most"]] },
  "netiesa": { en: "not true", parts: [["ne", null, "not"], ["tiesa", null, "the truth"]] },
};

// Word families: one piece, many words. Shown on the Words page.
window.ROOTS = [
  { root: "dien", en: "a day", words: [["diena", null, "a day"], ["šiandien", null, "today"], ["pirmadienis", null, "Monday"], ["kasdien", null, "every day"], ["dienoraštis", null, "a diary: day-writing"]] },
  { root: "mok", en: "teaching and knowing", words: [["moku", null, "I know how to"], ["mokytojas", null, "a teacher"], ["mokykla", null, "a school"], ["mokslas", null, "science"], ["mokausi", null, "I'm learning"]] },
  { root: "darb", en: "work", words: [["darbas", null, "work"], ["dirbu", null, "I work"], ["darbininkas", null, "a worker"], ["darbdavys", null, "an employer: a work-giver"]] },
  { root: "kalb", en: "language, speaking", words: [["kalba", null, "a language"], ["kalbu", null, "I speak"], ["pasikalbėkim", null, "let's chat"], ["tarmė ir kalba", null, "a dialect and a language"]] },
  { root: "raš", en: "writing", words: [["rašyti", null, "to write"], ["raštas", null, "a piece of writing"], ["rašytojas", null, "a writer"], ["parašas", null, "a signature"]] },
  { root: "ei", en: "going on foot", words: [["eiti", null, "to go"], ["einu", null, "I'm going"], ["išeiti", null, "to go out"], ["įeiti", null, "to go in"], ["užeik", null, "come in!"]] },
  { root: "-inė", en: "a place for", words: [["ligoninė", null, "a hospital"], ["vaistinė", null, "a pharmacy"], ["kavinė", null, "a café"], ["arbatinė", null, "a tea house"]] },
  { root: "-tojas", en: "the one who does it", words: [["mokytojas", null, "a teacher"], ["gydytojas", null, "a doctor"], ["rašytojas", null, "a writer"], ["ganytojas", null, "a shepherd"]] },
  { root: "English cousins", en: "the same old words", words: [["sūnus", null, "a son"], ["dukra", null, "a daughter"], ["sesuo", null, "a sister"], ["brolis", null, "a brother"], ["naktis", null, "a night"], ["nosis", null, "a nose"], ["du", null, "two"], ["trys", null, "three"], ["alus", null, "ale, beer"], ["medus", null, "honey, like mead"]] },
  { root: "Older than Latin", en: "words that hardly moved", words: [["ugnis", null, "fire (Latin ignis)"], ["vyras", null, "a man (Latin vir)"], ["avis", null, "a sheep (Latin ovis)"], ["dantis", null, "a tooth (Latin dentis)"], ["sapnas", null, "a dream (Sanskrit svapna)"], ["dievas", null, "God (Latin deus)"]] },
];

// The pronunciation guide comes from app/lang.js (romanize).
for (const e of Object.values(window.ETYMOLOGY)) for (const p of e.parts) if (!p[1]) p[1] = window.LANG.romanize(p[0]);
for (const r of window.ROOTS) for (const w of r.words) if (!w[1]) w[1] = window.LANG.romanize(w[0]);

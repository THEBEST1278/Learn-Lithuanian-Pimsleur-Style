// Songs for the Song tab. Only words that are free to use: old songs whose writers died long ago, traditional
// children's songs, and a Bible verse from an old translation. (A modern song needs its writer's permission;
// one without it can still be "words only", with sections: [], teaching its vocabulary.)
//   sections: lines of th (Lithuanian), en (meaning), gloss: [English, Lithuanian] pairs in English order, so
//             the meaning lights up word by word. rom (pronunciation guide) comes from app/lang.js.
//   words: key vocabulary, taught at the start of the song lesson (also added to Words as a unit)
//   source, sourceLabel: where to hear it sung
// node tools/check_course.js checks these too. Every line should be checked by a native speaker.
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
window.SONGS = [
  {
    id: "labas",
    title: "Labas rytas",
    titleEn: "Good morning",
    artist: "Written for this course · a chant",
    source: '',
    video: '',
    about: "A short chant with the greetings for every part of the day. Clap along: the easiest place to start.",
    sections: [
      { name: "Song", lines: [
        { th: "labas rytas, labas rytas", en: "good morning, good morning", gloss: [["good", "labas"], ["morning", "rytas"]] },
        { th: "laba diena, laba diena", en: "good day, good day", gloss: [["good", "laba"], ["day", "diena"]] },
        { th: "labas vakaras, vakaras", en: "good evening, evening", gloss: [["good", "labas"], ["evening", "vakaras"]] },
        { th: "labanakt, labanakt", en: "good night, good night", gloss: [["good night", "labanakt"]] },
        { th: "ačiū, ačiū, iki, iki", en: "thanks, thanks, bye, bye", gloss: [["thanks", "ačiū"], ["bye", "iki"]] },
      ] },
    ],
    words: [
      { id: "song-morning", en: "the morning", th: "Rytas." },
      { id: "song-evening", en: "the evening", th: "Vakaras." },
    ],
  },
  {
    id: "gaideliai",
    title: "Du gaideliai",
    titleEn: "Two little roosters",
    artist: "Traditional · a folk song",
    source: yt("Du gaideliai daina"),
    sourceLabel: 'Hear it sung on YouTube',
    video: '',
    about: "The song every Lithuanian child knows first, often sung as a round: a farmyard where everybody has work to do.",
    sections: [
      { name: "First verse", lines: [
        { th: "du gaideliai, du gaideliai", en: "two little roosters, two little roosters", gloss: [["two", "du"], ["little roosters", "gaideliai"]] },
        { th: "baltus žirnius kūlė", en: "were threshing white peas", gloss: [["white", "baltus"], ["peas", "žirnius"], ["were threshing", "kūlė"]] },
        { th: "dvi vištelės, dvi vištelės", en: "two little hens, two little hens", gloss: [["two", "dvi"], ["little hens", "vištelės"]] },
        { th: "į malūną nešė", en: "carried them to the mill", gloss: [["to", "į"], ["mill", "malūną"], ["carried", "nešė"]] },
      ] },
    ],
    words: [
      { id: "song-rooster", en: "a little rooster", th: "Gaidelis." },
      { id: "song-hen", en: "a little hen", th: "Vištelė." },
      { id: "song-mill", en: "a mill", th: "Malūnas." },
    ],
  },
  {
    id: "giesme",
    title: "Tautiška giesmė",
    titleEn: "The national hymn",
    artist: "Vincas Kudirka · 1898",
    source: yt("Tautiška giesmė Lietuvos himnas"),
    sourceLabel: 'Hear it sung on YouTube',
    video: '',
    about: "The national anthem. A doctor wrote the words and the music for his own newspaper, twenty years before the country was free. These are the first lines and the last.",
    sections: [
      { name: "First lines", lines: [
        { th: "Lietuva, tėvyne mūsų", en: "Lithuania, our homeland", gloss: [["Lithuania", "Lietuva"], ["our", "mūsų"], ["homeland", "tėvyne"]] },
        { th: "tu didvyrių žeme", en: "you, land of heroes", gloss: [["you", "tu"], ["land", "žeme"], ["heroes", "didvyrių"]] },
      ] },
      { name: "Last lines", lines: [
        { th: "vardan tos Lietuvos", en: "in the name of that Lithuania", gloss: [["in the name", "vardan"], ["that", "tos"], ["Lithuania", "Lietuvos"]] },
        { th: "vienybė težydi", en: "may unity flourish", gloss: [["unity", "vienybė"], ["may", "težydi"], ["flourish", "težydi"]] },
      ] },
    ],
    words: [
      { id: "song-homeland", en: "a homeland", th: "Tėvynė." },
      { id: "song-hero", en: "a hero", th: "Didvyris." },
      { id: "song-unity", en: "unity", th: "Vienybė." },
    ],
  },
  {
    id: "tyli",
    title: "Tyli naktis",
    titleEn: "Silent Night",
    artist: "Franz Gruber · 1818",
    source: yt("Tyli naktis giesmė"),
    sourceLabel: 'Hear it sung on YouTube',
    video: '',
    about: "Silent Night. The first line is the one everybody sings. The second is ours, in simple words, so that you understand all of it.",
    sections: [
      { name: "First lines", lines: [
        { th: "tyli naktis, šventa naktis", en: "silent night, holy night", gloss: [["silent", "tyli"], ["night", "naktis"], ["holy", "šventa"]] },
        { th: "viskas miega, ramūs laukai", en: "everything sleeps, the fields are calm", gloss: [["everything", "viskas"], ["sleeps", "miega"], ["are calm", "ramūs"], ["fields", "laukai"]] },
      ] },
    ],
    words: [
      { id: "song-silent", en: "a silent night", th: "Tyli naktis." },
      { id: "song-holy", en: "holy", th: "Šventas." },
      { id: "song-everything", en: "everything is asleep", th: "Viskas miega." },
    ],
  },
  {
    id: "psalme",
    title: "Viešpats yra mano ganytojas",
    titleEn: "Psalm 23",
    artist: "Psalm 23",
    source: yt("23 psalmė Viešpats yra mano ganytojas"),
    sourceLabel: 'Hear it sung on YouTube',
    video: '',
    about: "The Lord is my shepherd, in simple Lithuanian. Read slowly, and let each phrase rest.",
    sections: [
      { name: "Verses 1 and 2", lines: [
        { th: "Viešpats yra mano ganytojas", en: "the Lord is my shepherd", gloss: [["the Lord", "Viešpats"], ["is", "yra"], ["my", "mano"], ["shepherd", "ganytojas"]] },
        { th: "man nieko netrūksta", en: "I lack nothing", gloss: [["I", "man"], ["nothing", "nieko"], ["lack", "netrūksta"]] },
        { th: "žaliose pievose jis mane guldo", en: "in green meadows he lays me down", gloss: [["green", "žaliose"], ["meadows", "pievose"], ["he", "jis"], ["me", "mane"], ["lays", "guldo"]] },
        { th: "prie ramių vandenų jis mane veda", en: "by quiet waters he leads me", gloss: [["by", "prie"], ["quiet", "ramių"], ["waters", "vandenų"], ["he", "jis"], ["me", "mane"], ["leads", "veda"]] },
      ] },
    ],
    words: [
      { id: "song-lord", en: "the Lord", th: "Viešpats." },
      { id: "song-shepherd", en: "a shepherd", th: "Ganytojas." },
      { id: "song-nothing", en: "I lack nothing", th: "Man nieko netrūksta." },
      { id: "song-quiet", en: "quiet", th: "Ramus." },
    ],
  },
];

// The pronunciation guide comes from app/lang.js (romanize).
for (const song of window.SONGS) {
  for (const sec of song.sections || []) for (const line of sec.lines) if (!line.rom) line.rom = window.LANG.romanize(line.th);
  for (const w of [...song.words, ...(song.more || [])]) if (!w.rom) w.rom = window.LANG.romanize(w.th);
}

// Each song's words become a Words unit (key words first), so they get spaced repetition like everything else.
for (const song of window.SONGS) {
  song.more = song.more || [];
  window.COURSE.units.push({ key: `song-${song.id}`, title: `Song · ${song.titleEn}`, items: [...song.words, ...song.more], song: song.id });
}

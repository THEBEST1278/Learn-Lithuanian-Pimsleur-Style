// Lithuanian's part of the engine's tone tools (from the Thai course), which stay switched off: check() never
// finds a tone. What is used here:
//   CHANGES – Sounds › Word building: how Lithuanian builds its words, one card for each pattern.
//   SOUNDS  – the pairs for Listen › Tricky sounds: words one sound apart; KINDS, their labels.
//   { key, title, note, words: [[Lithuanian, pronunciation, meaning], ...] }   (pronunciation from app/lang.js)
// Every word should be checked by a native speaker (docs/REVIEW.md).
(function () {
  const R = th => (typeof window !== 'undefined' && window.LANG ? window.LANG.romanize(th) : require('./lang.js').romanize(th));
  const W = (th, en) => [th, R(th), en];
  const CHANGES = [
    { key: 'gender', title: 'He words and she words', note: 'Every thing is a he or a she, and the ending tells you which: a he ends in s, a she in a or ė. The describing word follows.',
      words: [W('naujas namas', 'a new house'), W('nauja knyga', 'a new book'), W('didelis miestas', 'a big town'), W('didelė šeima', 'a big family'), W('geras alus', 'good beer'), W('gera kava', 'good coffee')] },
    { key: 'object', title: 'The thing you want', note: 'When it is what you want, see or have, the ending turns long: a tail under the vowel, or į.',
      words: [W('kava', 'coffee'), W('kavą', '(I want) coffee'), W('arbata', 'tea'), W('arbatą', '(I want) tea'), W('brolis', 'a brother'), W('brolį', '(I have) a brother'), W('miestas', 'a town'), W('miestą', '(I see) a town')] },
    { key: 'some', title: 'Some of it, or none of it', note: 'Some water, a kilo of water, no water: all three take the ending of of.',
      words: [W('vanduo', 'water'), W('vandens', '(some) water'), W('laikas', 'time'), W('laiko', '(some) time'), W('kava', 'coffee'), W('kavos', '(some) coffee'), W('nėra laiko', 'there’s no time'), W('nėra kavos', 'there’s no coffee')] },
    { key: 'in', title: 'In', note: 'No little word: the ending says in. It always has a j and an e, or just an e.',
      words: [W('Vilnius', 'Vilnius'), W('Vilniuje', 'in Vilnius'), W('Kaunas', 'Kaunas'), W('Kaune', 'in Kaunas'), W('Lietuva', 'Lithuania'), W('Lietuvoje', 'in Lithuania'), W('viešbutis', 'a hotel'), W('viešbutyje', 'in the hotel')] },
    { key: 'to', title: 'To, and from', note: 'Į takes you there, iš brings you back.',
      words: [W('į Vilnių', 'to Vilnius'), W('iš Vilniaus', 'from Vilnius'), W('į Kauną', 'to Kaunas'), W('iš Kauno', 'from Kaunas'), W('į Lietuvą', 'to Lithuania'), W('iš Lietuvos', 'from Lithuania')] },
    { key: 'with', title: 'With, and by', note: 'Su is with. For a tool or a vehicle the ending is enough.',
      words: [W('su pienu', 'with milk'), W('su draugu', 'with a friend'), W('su Egle', 'with Eglė'), W('autobusu', 'by bus'), W('traukiniu', 'by train'), W('kortele', 'by card')] },
    { key: 'verb', title: 'Who is doing it', note: 'The ending says who, so I and you are left out. He, she and they share one form.',
      words: [W('dirbu', 'I work'), W('dirbi', 'you work (to a friend)'), W('dirba', 'he works, she works, they work'), W('dirbame', 'we work'), W('dirbate', 'you work (politely)')] },
    { key: 'not', title: 'No and not', note: 'Put ne on the front, and it is one word.',
      words: [W('žinau', 'I know'), W('nežinau', 'I don’t know'), W('turiu', 'I have'), W('neturiu', 'I don’t have'), W('esu', 'I am'), W('nesu', 'I am not'), W('yra', 'there is'), W('nėra', 'there isn’t')] },
    { key: 'ask', title: 'Asking', note: 'Ar in front makes a question out of anything.',
      words: [W('turite', 'you have'), W('ar turite?', 'do you have?'), W('galiu', 'I can'), W('ar galiu?', 'can I?'), W('toli', 'far'), W('ar toli?', 'is it far?')] },
    { key: 'past', title: 'Yesterday', note: 'Au on the end is I, in the past. A man and a woman say the same.',
      words: [W('dirbu', 'I work'), W('dirbau', 'I worked'), W('esu', 'I am'), W('buvau', 'I was'), W('valgau', 'I eat'), W('valgiau', 'I ate'), W('matau', 'I see'), W('mačiau', 'I saw')] },
    { key: 'future', title: 'Tomorrow', note: 'Put an s before the ending, and it is still to come.',
      words: [W('dirbu', 'I work'), W('dirbsiu', 'I will work'), W('esu', 'I am'), W('būsiu', 'I will be'), W('ateinu', 'I’m coming'), W('ateisiu', 'I will come'), W('dirba', 'he works'), W('dirbs', 'he will work')] },
    { key: 'feet', title: 'On foot or on wheels', note: 'Two verbs for to go. Small words on the front say which way.',
      words: [W('einu', 'I’m going (on foot)'), W('važiuoju', 'I’m going (by car, by bus)'), W('ateinu', 'I’m coming'), W('išeinu', 'I’m leaving'), W('užeinu', 'I’m dropping in')] },
    { key: 'woman', title: 'A man who, a woman who', note: 'As ends a man, a or ė a woman.',
      words: [W('mokytojas', 'a teacher'), W('mokytoja', 'a teacher (a woman)'), W('draugas', 'a friend'), W('draugė', 'a friend (a woman)'), W('lietuvis', 'a Lithuanian'), W('lietuvė', 'a Lithuanian (a woman)')] },
    { key: 'small', title: 'Little and dear', note: 'Lithuanians make things small out of love: elis for a he, elė for a she.',
      words: [W('brolis', 'a brother'), W('brolelis', 'a dear little brother'), W('namas', 'a house'), W('namelis', 'a little house'), W('minutė', 'a minute'), W('minutėlė', 'just a little minute')] },
    { key: 'more', title: 'More and most', note: 'Esnis on the end is more, and iausias is the most.',
      words: [W('geras', 'good'), W('geresnis', 'better'), W('geriausias', 'best'), W('pigus', 'cheap'), W('pigesnis', 'cheaper'), W('pigiausias', 'cheapest')] },
    { key: 'polite', title: 'To a friend, or politely', note: 'With friends the verb ends in i, with everyone else in te.',
      words: [W('turi', 'you have (to a friend)'), W('turite', 'you have (politely)'), W('eini', 'you’re going (to a friend)'), W('einate', 'you’re going (politely)'), W('kalbėk', 'speak! (to a friend)'), W('kalbėkite', 'speak! (politely)')] },
  ];
  // Words one sound apart, for Listen › Tricky sounds.
  const SOUNDS = [
    { key: 'sh-1', kind: 'sh', title: 'sauja or šauja', words: [W('sauja', 'a handful'), W('šauja', 'he shoots')] },
    { key: 'sh-2', kind: 'sh', title: 'musė or mušė', words: [W('musė', 'a fly'), W('mušė', 'he hit')] },
    { key: 'sh-3', kind: 'sh', title: 'sakė or šakė', words: [W('sakė', 'he said'), W('šakė', 'a pitchfork')] },
    { key: 'len-1', kind: 'len', title: 'liga or lyga', words: [W('liga', 'an illness'), W('lyga', 'a league')] },
    { key: 'len-2', kind: 'len', title: 'tris or trys', words: [W('tris', '(I want) three'), W('trys', 'three')] },
    { key: 'len-3', kind: 'len', title: 'linas or lynas', words: [W('linas', 'flax'), W('lynas', 'a tench (a fish)')] },
    { key: 'len-4', kind: 'len', title: 'butų or būtų', words: [W('butų', 'of the flats'), W('būtų', 'it would be')] },
    { key: 'dot-1', kind: 'dot', title: 'meta or mėta', words: [W('meta', 'he throws'), W('mėta', 'mint')] },
    { key: 'dot-2', kind: 'dot', title: 'tavas or tėvas', words: [W('tavas', 'yours'), W('tėvas', 'a father')] },
    { key: 'ie-1', kind: 'ie', title: 'sena or siena', words: [W('sena', 'an old one'), W('siena', 'a wall')] },
    { key: 'ie-2', kind: 'ie', title: 'penas or pienas', words: [W('penas', 'fodder'), W('pienas', 'milk')] },
    { key: 'uo-1', kind: 'uo', title: 'kopa or kuopa', words: [W('kopa', 'a dune'), W('kuopa', 'a company of soldiers')] },
    { key: 'uo-2', kind: 'uo', title: 'jodas or juodas', words: [W('jodas', 'iodine'), W('juodas', 'black')] },
  ];
  const KINDS = { sh: 's or š', len: 'short or long', dot: 'e or ė', ie: 'e or ie', uo: 'o or uo' };

  const api = {
    check: () => null,
    tagFor: () => '',
    CONTRASTS: [], CHANGES, SOUNDS, KINDS,
    CHART: { heads: [], cols: [], rows: {} },
    LIST: [], LABEL: {}, SHORT: {}, CONTOUR: {}, TONE_NAMES: {}, TONE_HOW: {}, TONE_SHORT: {}, BY_SYLLABLE: true,
    SIGN_NAMES: {}, CLASS_NAMES: {}, MARK_NAMES: {},
  };
  if (typeof window !== 'undefined') window.TONES = api;
  if (typeof module !== 'undefined') module.exports = api;
})();

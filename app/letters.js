// Lithuanian sounds and spelling, for the Sounds tab. Lithuanian is written almost exactly as it is said: tails and
// lines make vowels long (ą, ę, į, ų, ū), hooks make consonants softer (č, š, ž), and ie and uo are one sound each.
//
// Each item is one sound.
//   th      – how it is written (shown big)
//   name    – a key word with it, said by the Lithuanian voice
//   rom     – the key word in the pronunciation guide (from app/lang.js)
//   kind    – 'vowel', 'cons', 'end' or 'spell'
//   sound   – the sound in the guide, short: shown big on the card
//   say     – what the English narrator says about it
//   example – a phrase with it {th, en}
//   spell   – the letters that spell it, to light them up in the example
// Every example should be checked by a native speaker (docs/REVIEW.md).

(() => {
  const S = (key, kind, th, name, sound, say, example, spell) => ({ id: 'L:' + key, th, name, kind, sound, say, example, spell: spell || [window.LANG.lower(th)] });
  const ex = (th, en) => ({ th, en });

  window.LETTERS = {
    groups: [
      {
        key: "vowels", title: "Sounds 1 · The short vowels",
        items: [
          S("a", "vowel", "a", "mama", "a", "A is open, as in father but short. When it carries the strength it gets longer", ex("Labas!", "Hi!")),
          S("e", "vowel", "e", "medus", "e", "E is wide open, between the e of bed and the a of bad", ex("Penki.", "Five.")),
          S("i", "vowel", "i", "kitas", "i", "I is short, as in bit", ex("Tik.", "Only.")),
          S("o", "vowel", "o", "oras", "oh", "O is long and round, as in more, and never turns into ow", ex("Oho!", "Wow!")),
          S("u", "vowel", "u", "kur", "u", "U is short, as in put", ex("Kur?", "Where?")),
        ],
      },
      {
        key: "long", title: "Sounds 2 · The long vowels",
        items: [
          S("y", "vowel", "y", "vyras", "ee", "Y is the long i: ee, as in see. It is always a vowel", ex("Rytoj.", "Tomorrow.")),
          S("i-tail", "vowel", "į", "įėjimas", "ee", "I with a tail is the same long ee. On its own, į means to or into", ex("Į kairę.", "To the left.")),
          S("e-dot", "vowel", "ė", "gėlė", "ay", "E with a dot is long and nearly closed: the a of late, without the y sound at the end", ex("Bažnyčia.", "A church.")),
          S("e-tail", "vowel", "ę", "kairę", "eh", "E with a tail is the open e, held long", ex("Į dešinę.", "To the right.")),
          S("a-tail", "vowel", "ą", "kavą", "ah", "A with a tail is a long ah. The tail marks the thing you want: kava, kavą", ex("Ką?", "What?")),
          S("u-line", "vowel", "ū", "sūnus", "oo", "U with a line is a long oo, as in food", ex("Ačiū!", "Thank you!")),
          S("u-tail", "vowel", "ų", "metų", "oo", "U with a tail sounds exactly like ū. It stands at the end of words, and usually means of", ex("Dešimt eurų.", "Ten euros.")),
        ],
      },
      {
        key: "pairs", title: "Sounds 3 · Vowels in pairs",
        items: [
          S("ai", "vowel", "ai", "vaikas", "igh", "Ai is the sound of eye", ex("Gerai.", "OK.")),
          S("au", "vowel", "au", "draugas", "ow", "Au is the ow of now", ex("Labai skanu!", "It's delicious!")),
          S("ei", "vowel", "ei", "šeima", "ey", "Ei is like the ey of they, but it starts more open", ex("Einam!", "Let's go!")),
          S("ie", "vowel", "ie", "pienas", "ye", "Ie slides from i to e in one beat: nearly ye", ex("Šiandien.", "Today.")),
          S("uo", "vowel", "uo", "duona", "wo", "Uo slides from u to o in one beat: nearly wo", ex("Sesuo.", "A sister.")),
        ],
      },
      {
        key: "hooks", title: "Sounds 4 · The letters with a hook",
        items: [
          S("c-hook", "cons", "č", "čia", "ch", "A hook makes a softer brother of the letter: č is ch, as in chair", ex("Čia.", "Here.")),
          S("s-hook", "cons", "š", "šuo", "sh", "Š is sh, as in ship", ex("Šaltas vanduo.", "Cold water.")),
          S("z-hook", "cons", "ž", "žodis", "zh", "Ž is the s of measure", ex("Nežinau.", "I don't know.")),
          S("dz-hook", "cons", "dž", "džiazas", "j", "D and ž together are the j of jam", ex("Džiaugiuosi.", "I'm glad.")),
        ],
      },
      {
        key: "cons", title: "Sounds 5 · Consonants that surprise",
        items: [
          S("c", "cons", "c", "cukrus", "ts", "C is ts, as in cats, in every place", ex("Be cukraus.", "Without sugar.")),
          S("j", "cons", "j", "jis", "y", "J is y, as in yes", ex("Jau einu!", "I'm coming!")),
          S("ch", "cons", "ch", "choras", "kh", "The ch of Scottish loch, in words from other languages", ex("Choras dainuoja.", "The choir is singing.")),
          S("r", "cons", "r", "ryte", "r", "R is rolled with the tip of the tongue, always", ex("Trys.", "Three.")),
          S("soft", "spell", "čia, šia, kia", "kiaušinis", "y", "An i between a consonant and a, o or u is not a vowel. It only makes the consonant soft: kiaušinis is kyow-, and čia simply cha", ex("Labai ačiū!", "Thank you very much!"), ["kia"]),
        ],
      },
      {
        key: "change", title: "Sounds 6 · What the spelling doesn't say",
        items: [
          S("stress", "spell", "1-2-3", "namas", "1-2-3", "The strong syllable can stand anywhere, and it moves when the word changes: NA-mas is a house, na-MAI is houses. The guide shows it in capitals. Learn each word with its music", ex("Labas rytas!", "Good morning!")),
          S("final", "spell", "-b, -d, -g, -ž", "daug", "p, t, k, sh", "At the end of a word these letters lose their voice: daug, a lot, is dowk", ex("Tai per daug.", "That's too much."), ["g"]),
        ],
      },
    ],
  };

  // The pronunciation guide comes from app/lang.js.
  for (const g of window.LETTERS.groups) for (const it of g.items) {
    it.rom = window.LANG.romanize(it.name);
    it.example.rom = window.LANG.romanize(it.example.th);
  }
})();

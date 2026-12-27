# Learn Lithuanian by Ear

*Lietuvių kalba iš klausos*

A free, audio-first course in **spoken Lithuanian**, learned **by listening and speaking, with no reading required
at the start**. **Every phrase comes with a pronunciation guide in English letters**, the strong syllable in
capitals: *Atsiprašau* is *at-si-pra-SHOW*.

It is built from [Learn Thai by Ear](https://github.com/newhopelaw/learn-thai) by NewhopeLaw: the same method and
the same engine, made for Lithuanian.

## How to use it

1. **Every day: Words.** Press Start. About 15 minutes.
2. **After each unit: Talk.** Its lesson puts the words in a conversation. Hands free, 20 to 30 minutes.
3. **From the second week: Sounds.** What the letters say, and how words change, a few minutes a day.
4. **A few minutes, when you can: Listen › Tricky sounds.**

The **Today** card on the Words tab always says what's next. See [docs/FIRST-MONTH.md](docs/FIRST-MONTH.md).

## Pronunciation

- **The pronunciation guide** is made from the spelling by `app/lang.js`, so there is nothing to keep in step by
  hand. Lithuanian is written almost exactly as it is said. Only the strong syllable can't be seen, and it moves when
  a word changes (*namas*, *namai*), so every word is listed in `STRESS`, with its strong vowel as a capital. The list
  was made with [phonology_engine](https://github.com/aleksas/phonology_engine) and corrected by hand. The few
  foreign words said another way are in `SAID`.
- **Sounds** ([app/letters.js](app/letters.js)): 28 cards: short and long vowels, the pairs *ie* and *uo*, the hooks,
  and what the spelling doesn't say. **Read** shows phrases you know by ear in Lithuanian spelling, and short texts.
- **Sounds › Word building** ([app/tones.js](app/tones.js)): 16 cards that show how the ends of words change
  (*Vilnius*, *Vilniuje*, *į Vilnių*).
- **Listen › Tricky sounds:** 13 pairs one sound apart: short or long (*liga* / *lyga*), *s* or *š* (*musė* / *mušė*),
  *e* or *ė* (*meta* / *mėta*), *e* or *ie* (*sena* / *siena*), *o* or *uo* (*kopa* / *kuopa*).

## The method

- **Words** is audio flashcards with spaced repetition. Every phrase has two cards: *What does this
  mean?* (Lithuanian → English) and *How do you say…?* (English → Lithuanian).
- **Polite and friendly.** With people you don't know, *jūs* (*Kaip laikotės?*); with friends and children, *tu* (*Kaip
  laikaisi?*). Each meaning says which one a phrase is.
- **A man and a woman** describe themselves differently (*aš pavargęs*, *aš pavargusi*). You learn the forms of the
  voice you pick, and hear both.
- **Talk** is a Pimsleur-style lesson for each unit, built around a conversation
  ([app/dialogues.js](app/dialogues.js)).
- **Word stories and families** (Words › Families): *diena*, a day, in *šiandien*, today, and *pirmadienis*, Monday;
  *eiti*, to go, in *išėjimas*, an exit.
- **Songs:** *Labas rytas*, a chant of greetings written for this course, the folk song *Du gaideliai*, the national
  anthem *Tautiška giesmė*, *Tyli naktis* (Silent Night), and Psalm 23 in plain Lithuanian.

### The voices

Microsoft's Lithuanian neural voices, Leonas (called Jonas here) and Ona (Rūta), made with
[edge-tts](https://github.com/rany2/edge-tts) (`tools/generate_audio.py`). Recordings by native speakers
replace them phrase by phrase: record on [record.html](record.html), steps in
[docs/RECORDING-GUIDE.md](docs/RECORDING-GUIDE.md).

## Status

- **A1, Units 1 to 30** and **A2, Units 31 to 36**: 520 phrases, 36 conversations, 144 new sentences for
  listening, 7 short texts, 5 songs, 28 sound cards, 16 word-building cards, 13 sound pairs and 47 word stories and families.
  No native speaker has read it yet.
- Every phrase should be checked by a native speaker: [docs/REVIEW.md](docs/REVIEW.md) lists the ones
  we are least sure of.

## Project layout

```
index.html              the app (the home page)
app/lang.js             everything about Lithuanian the engine needs: voices, sound rules, pronunciation guide
app/course.js           course content: units and phrases  ← add material here
app/dialogues.js        a conversation for each unit's Talk lesson
app/lexicon.js          the meaning of each word, for the word card
app/letters.js          the Sounds tab
app/tones.js            word building, and the pairs for Tricky sounds
app/drills.js           new sentences for Listen › New sentences
app/etymology.js        word stories and word families
app/songs.js            the songs
app/app.js              player, scheduling, speech, sessions (from the Thai course)
audio/male, audio/female    computer voice recordings (tools/generate_audio.py)
audio/native            native speaker recordings (tools/add_native.py)
tools/lt.py             the word rules the tools share with app/lang.js
worker/                 sync between devices (a Cloudflare Worker)
```

### Adding phrases

```js
I('hungry', "I'm hungry", 'Aš {alkanas|alkana}.', 'A man says [alkanas], a woman [alkana].'),
I('my-name', 'my name is {Jonas|Rūta}', 'Mano vardas {Jonas|Rūta}.'),   // the man's voice | the woman's voice
```

Then:

```sh
pip install edge-tts
node tools/check_course.js          # catch mistakes: duplicates, word meanings
python tools/generate_audio.py      # computer voices for every new phrase
node tools/recording_list.js        # update the recording lists
sh tools/bump.sh                    # new version, so installed apps update themselves
```

## Anki deck

The whole course (not the songs) is also an Anki deck, with subdecks for the units, the sounds, the
conversations, the new sentences and the word families, and the same recordings (a native speaker's
where there is one). `.github/workflows/anki.yml` rebuilds it whenever the course or its audio changes
and attaches it to the [anki release](../../releases/tag/anki); the Words and Help tabs link to it. To
build it yourself: `pip install genanki && python tools/make_anki.py`.

## Publishing

Plain static files: nothing to build. **Settings › Pages**, branch `main`, folder `/ (root)`. Sync
between devices runs on a small Cloudflare Worker (`worker/`, `syncUrl` in `app/lang.js`); to redeploy:
`cd worker && npm install && npx wrangler deploy`.

## License

CC BY-SA 4.0, as the Thai course it is built from. See [LICENSE](LICENSE).

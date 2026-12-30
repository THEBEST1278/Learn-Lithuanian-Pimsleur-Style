# Checking the Lithuanian: a guide for native speakers

The course was written by Claude, not by a native speaker, so every phrase needs a native speaker's eye before
learners rely on it. The phrases are in [app/course.js](../app/course.js), and the conversations for the
Talk lessons are in [app/dialogues.js](../app/dialogues.js).

## What to look for

For each phrase, please check:

1. **Would people actually say it this way?** The course teaches everyday spoken Lithuanian: *jūs* with strangers, *tu* with friends. If people would say it differently, change it.
2. **The pronunciation guide** under each phrase (*Ačiū* → *A-choo*). It is made by rules in [app/lang.js](../app/lang.js): if the strong syllable of a word is wrong, correct it in the `STRESS` table there.
3. **The English meaning** and the short notes the narrator reads.
4. **The computer voice.** Listen to the phrase in the app: if the voice says a word wrong, note it. A
   recording of yours (see [RECORDING-GUIDE.md](RECORDING-GUIDE.md)) replaces it.

Edit the file on GitHub (the pencil icon) or open an issue with the phrase id (like `hello`) and the
correction. After changing a phrase, run `node tools/check_course.js` and `python tools/generate_audio.py`.

Also worth a look:

- **The Sounds tab** in [app/letters.js](../app/letters.js) and [app/tones.js](../app/tones.js): the key words, how
  each sound is described for an English speaker, and the pairs for Tricky sounds.
- **New sentences** in [app/drills.js](../app/drills.js).
- **Word stories and families** in [app/etymology.js](../app/etymology.js). Please flag any that are wrong.
- **Songs** in [app/songs.js](../app/songs.js).
- **Word meanings** in [app/lexicon.js](../app/lexicon.js).

## Please check these first

These are the phrases the author is least sure of:

| Phrase id | Question |
|---|---|
| the strong syllables | The capitals in the guide follow the standard dictionary. Is any word said another way today? |
| `how-are-you`, `how-are-you-friend` | *Kaip laikotės?* and *Kaip laikaisi?*: or *Kaip sekasi?* first? |
| `i-want-water` | *Prašyčiau vandens*: natural in a café? |
| `beer` | *Vieną alaus, prašau* |
| `keep-change` | *Grąžos nereikia* |
| `table` | *Staliuką dviem, prašau* |
| `is-open` | *Ar jūs dirbate?* |
| `just-looking` | *Aš tik dairausi* |
| `quarter-past`, `quarter-to`, `half-past` | *Penkiolika po dviejų*, *be penkiolikos keturios*, *pusė keturių*: as you would say them? |
| `older-brother` | *Mano vyresnysis brolis*, or *vyresnis*? |
| `love-you` | *Aš tave myliu*, or *myliu tave*? |
| `get-well` | *Greičiau pasveik!* |
| `prefer-tea` | *Man geriau arbatos* |
| `god-willing`, `god-bless`, `believe` | The faith unit: *Jei Dievas duos*, *Telaimina jus Dievas*, *Tikiu Dievą*. Is it what believers say today? |
| `christmas`, `easter`, `nameday` | The customs in the notes: still done where you live? |
| `story-over` | *Ir aš ten buvau, midų gėriau*: the usual end of a fairy tale? |
| *ė* in the guide | *ay*: right for a learner? |
| `labas` (song) | The chant is our own: does it sound natural? |
| `tyli` (song) | The first line is the one people sing; the second is our own simple words. |
| *Joninės* in the guide | *yoh-NI-nays*: both computer voices stress the first syllable. Which one is right? |
| *Užupyje* in the guide | *U-zhu-pee-yeh*: or is the second syllable the strong one? |
| the computer voices: strong syllable | These words may be stressed on another syllable than the guide says (measured from the sound, so some are false alarms). Listen and compare: *kambaryje, eini, juoda, Rūta, biure, nusiauti, alkanas, Neringa, sriuba, puiku, ateinu, išeinu, audra, tiesa, didvyris, devyni, Kaune, baltus, netiesa, ilga, kavai, nauja, Bibliją, teisi* |
| `psalme` | Psalm 23 is in our own simple words, not from one printed Bible. |

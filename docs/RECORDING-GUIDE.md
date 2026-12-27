# Recording your voice: step by step

Your recordings replace the computer's **man's voice** (Jonas). Wherever a phrase has your recording,
learners hear you; everywhere else they still hear the computer, so you can record a little at a time.

You need: a phone (or a computer with a microphone), a quiet room, and your GitHub login.

## 1. Open the recording page

On your phone, open:

**https://thebest1278.github.io/Learn-Lithuanian-Pimsleur-Style/record.html**

- Leave **Voice** on **Man**.
- The first time you tap Record, the browser asks for the microphone: tap **Allow**.
- Use the same phone and the same browser every time: your recordings wait on that device until you send them.
- Tip: add the page to your home screen so it's one tap away.

## 2. Record

For each phrase you see the Lithuanian, the pronunciation guide and the meaning.

1. Tap **● Record**, wait a moment, say the phrase, wait a moment, tap **■ Stop**.
2. Tap **▶ Play mine** to check it. Not happy? Tap **● Record again**.
3. Tap **✓ Keep and next**.

**▶ Computer voice** plays the current computer version, if you want to compare. **Skip** leaves a
phrase for later; **Go to** jumps to any unit.

How to sound best:

- A quiet room with soft things around (a bedroom or a closet full of clothes is better than a kitchen
  or a bathroom). Turn off fans and the TV.
- Phone about a hand's width from your mouth, a little to the side so you don't puff into it.
- **Say it the way you would in real life**, at normal everyday speed. Don't slow down or
  over-pronounce: learners have a slow-speed setting already.
- **Pronunciation:** say it as you naturally would; the guide under each phrase is only for learners.
  Where the guide is wrong, say the word the right way and make a note (see step 5).
- **The name:** the learner's name is Jonas in the man's recordings and Rūta in the woman's.
- If a phrase sounds unnatural to you, record it the natural way anyway and make a note (see step 5).
- Some short lines are pieces of longer phrases (meaning says "part of: …"). Say them as they would
  sound at the end of the full phrase.
- 20 to 30 minutes at a time is plenty. Your voice should sound the same from day to day, so drink
  water and take breaks.

The **progress bar** at the top counts everything you've kept or that is already in the app.

## 3. Download

When you finish a session, scroll down and tap **Download all as a .zip**. Your phone saves a file
like `recordings-male-2026-12-14.zip`. (It contains every recording you've kept and not yet deleted,
each already named correctly.)

## 4. Upload it to GitHub

1. Open **https://github.com/THEBEST1278/Learn-Lithuanian-Pimsleur-Style/tree/main/recordings/male**
   and sign in.
2. Tap **Add file › Upload files** (on a phone, if you don't see it, switch the browser to
   *Desktop site*).
3. Choose the .zip you downloaded and tap **Commit changes**.

That's it. Within about five minutes the **Add recordings** job (repository › **Actions** tab) cleans up
the sound (trims silence, evens out the volume), adds the recordings to the app, updates the recording
lists and publishes a new version. Open the site and your voice is there.

When it shows up in the app, go back to the recording page and tap **Delete downloaded ones from this
device** to free space. Re-recording a phrase later and uploading it again replaces the old one.

### How you're credited

Each recording is credited to the name in [recordings/credit.txt](../recordings/credit.txt) (it now says
*native speaker*). Edit that file on GitHub if you'd like your name there instead.

## 5. Fixing phrases

You're also the best person to check the Lithuanian itself. If something isn't how a Lithuanian speaker would say it:

- open [app/course.js](../app/course.js) (phrases) or [app/dialogues.js](../app/dialogues.js)
  (conversations) on GitHub, tap the pencil, fix it, and commit; or
- write it down and ask Claude to make the change.

[REVIEW.md](REVIEW.md) lists the phrases the author is least sure of. When a phrase changes, its file
name changes too, so the new wording shows up on the recording page as not recorded yet.

## Without the recording page

The page is the easy way, but any recording works if it's named after the phrase's **file name**.
The full lists, with file names, are [recording-male.md](recording-male.md) (for a man) and
[recording-female.md](recording-female.md) (for a woman). Record with any app, rename each file to its
file name (for example `1a2b3c4d5e.m4a`) and upload the files (or a .zip of them) to `recordings/male`.

On a computer with ffmpeg you can also add them yourself:

```sh
python tools/add_native.py --voice male --by "native speaker" path/to/folder
node tools/recording_list.js
sh tools/bump.sh
```

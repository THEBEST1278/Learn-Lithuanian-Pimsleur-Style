"""Generate Lithuanian audio for every phrase the app speaks, in a male and a female neural voice.

Run after changing the course:   pip install edge-tts
                                 python tools/generate_audio.py
Behind a proxy, set HTTPS_PROXY (and SSL_CERT_FILE if the proxy has its own certificate).
Existing files are kept, so only new phrases are generated. Writes:
  audio/male/<id>.mp3, audio/female/<id>.mp3   (id = first 10 hex chars of sha1 of the text)
  app/audio-manifest.js                        (text -> id, and the total bytes the
                                                offline download fetches, for the app)
  app/audio-timing.js                          (when each word is spoken, so the app can
                                                highlight the words and the transliteration in time)
Native speaker recordings are separate: see tools/add_native.py.
"""
import asyncio
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys

import edge_tts

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import lt as ru  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICES = {'male': 'lt-LT-LeonasNeural', 'female': 'lt-LT-OnaNeural'}
RATE = '-10%'  # the app compensates with playbackRate, see THAI_BASE_RATE in app.js
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None
LETTERS = ru.LETTERS  # Lithuanian letters, vowel marks and the hyphen (app/lang.js: notLetters)
# Words and short phrases that one voice says unclearly on their own, and the punctuation that makes that voice say them well
# (picked by comparing several takes with a speech recognizer): {"female": {"nori": "nori,"}}.
TAKES = json.loads((ROOT / 'tools' / 'takes.json').read_text(encoding='utf-8'))


TIMING_FILE = ROOT / 'app' / 'audio-timing.js'
PROGRESS = {'n': 0, 'texts': []}


def key(text):
    return hashlib.sha1(text.encode('utf-8')).hexdigest()[:10]


def syllables(word):
    # One transliteration unit per word.
    return ru.count_words(word)


def word_timing(text, bounds):
    """Flat list, 4 numbers per spoken word: start ms, end ms, where the word ends in
    the text (character index, -1 if not found), and its number of transliteration units.
    Pieces of the voice that stop inside a word are merged into whole words, so each word is
    one unit everywhere: lit up, tapped, recorded, explained."""
    pieces, cursor = [], 0
    for b in bounds:
        word = b['text']
        at = text.find(word, cursor)
        end = -1
        if at >= 0:
            end = at + len(word)
            cursor = end
        start = round(b['offset'] / 10000)  # edge-tts times are in 100 ns ticks
        pieces.append([start, start + (round(b['duration'] / 10000) if b['duration'] < 3e8 else 350), end])
    ends = ru.word_ends(text)
    out, cur, prev_end = [], None, 0
    for k, (start, stop, end) in enumerate(pieces):
        if cur is None:
            cur = [start, stop, end]
        else:
            cur[1], cur[2] = stop, end
        if k == len(pieces) - 1 or (end > 0 and end in ends):
            piece = text[prev_end:cur[2]] if cur[2] > 0 else ''
            out += [cur[0], cur[1], cur[2], syllables(piece) if piece else 1]
            if cur[2] > 0:
                prev_end = cur[2]
            cur = None
    return split_words(text, out)


def split_words(text, flat):
    """A voice piece can run across the end of a course word (のど|がかわき|ました): split such a
    stretch at each word end inside it, sharing its time by the number of characters."""
    ends = sorted(ru.word_ends(text))
    # first join pieces that stop inside a word (timings made before a word was regrouped)
    joined = []
    for i in range(0, len(flat), 4):
        start, stop, end, units = flat[i:i + 4]
        if joined and joined[-1][2] > 0 and joined[-1][2] not in ends:
            joined[-1][1], joined[-1][2] = stop, end
        else:
            joined.append([start, stop, end, units])
    flat = [x for j in joined for x in j]
    out, prev = [], 0
    for i in range(0, len(flat), 4):
        start, stop, end, units = flat[i:i + 4]
        inside = [e for e in ends if prev < e < end] if end > 0 else []
        if not inside:
            out += [start, stop, end, syllables(text[prev:end]) if end > 0 else units]
        else:
            cuts = [prev] + inside + [end]
            span = max(1, end - prev)
            for a, z in zip(cuts, cuts[1:]):
                s0 = start + round((stop - start) * (a - prev) / span)
                s1 = start + round((stop - start) * (z - prev) / span)
                out += [s0, s1, z, syllables(text[a:z])]
        if end > 0:
            prev = end
    return out


def spoken_words(text, flat):
    """The single words the voice said in `text`, as the app cuts them (app.js: wordsOf):
    from the end of one word to the end of the next: its letters and stress mark, with the
    capital lowered at the start of a sentence (app/lang.js: wordKey)."""
    out, prev = [], 0
    ends = flat[2::4]
    if not ends or any(e <= 0 for e in ends):
        return out
    for i, end in enumerate(ends):
        stop = len(text) if i == len(ends) - 1 else end
        word = ru.word_key(text, prev, stop)
        prev = end
        if word:
            out.append(word)
    return out


def save_timing(timing, texts):
    keep = {key(t) for t in texts}
    data = {k: v for k, v in sorted(timing.items()) if k in keep and v}
    TIMING_FILE.write_text(
        '// Generated by tools/generate_audio.py: audio file id -> word timings per voice (m / f),\n'
        '// 4 numbers per word: start ms, end ms, end of the word in the text, syllables.\n'
        'window.TIMING = ' + json.dumps(data, separators=(',', ':')).replace('},"', '},\n"') + ';\n',
        encoding='utf-8')


def load_timing():
    if not TIMING_FILE.exists():
        return {}
    src = TIMING_FILE.read_text(encoding='utf-8')
    return json.loads(src[src.index('{'):src.rindex('}') + 1])


async def generate(sem, voice, folder, text, failures, timing):
    out = ROOT / 'audio' / folder / f'{key(text)}.mp3'
    have_audio = out.exists() and out.stat().st_size > 0
    slot = timing.setdefault(key(text), {})
    tag = folder[0]  # 'm' / 'f'
    if have_audio and tag in slot:
        return
    out.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for attempt in range(12):
            try:
                # Word timings come with the speech. For a file that already exists the speech
                # is synthesized again only to read them (same voice, text and rate, so they match).
                audio, bounds = bytearray(), []
                # A few single words come back silent from one voice; a full stop after them fixes it.
                say = text + '.' if attempt >= 2 else text
                spoken = ru.tts(TAKES.get(folder, {}).get(say, say))
                async for chunk in edge_tts.Communicate(spoken, voice, rate=RATE, boundary='WordBoundary', proxy=PROXY).stream():
                    if chunk['type'] == 'audio':
                        audio += chunk['data']
                    elif chunk['type'] == 'WordBoundary':
                        bounds.append(chunk)
                if not have_audio:
                    out.write_bytes(bytes(audio))
                slot[tag] = ru.on_screen(text, word_timing(spoken if spoken != say else text, bounds))
                print(f'{folder:6} {"timing " if have_audio else ""}{text}')
                PROGRESS['n'] += 1
                if PROGRESS['n'] % 200 == 0:  # save as it goes, so a stopped run loses little
                    save_timing(timing, PROGRESS['texts'])
                return
            except Exception as e:  # network hiccups: retry with backoff
                print(f'retry {folder} {attempt} {type(e).__name__}: {text[:20]}', file=sys.stderr)
                if attempt == 11:
                    failures.append((folder, text, repr(e)))
                await asyncio.sleep(0.5 * (attempt + 1))


async def main():
    texts = json.loads(subprocess.check_output(['node', str(ROOT / 'tools' / 'list-texts.js')], encoding='utf-8'))
    PROGRESS['texts'] = texts
    sem = asyncio.Semaphore(int(os.environ.get("TTS_CONCURRENCY", "10")))
    failures = []
    timing = load_timing()
    try:
        await asyncio.gather(*(generate(sem, v, f, t, failures, timing) for t in texts for f, v in VOICES.items()))
        # Every word on its own, recorded separately, for tapping a word in the follow-along text
        # (cutting it out of the phrase clips it or catches a bit of the next word).
        have = set(texts)
        words = sorted({w for t in texts for flat in timing.get(key(t), {}).values() for w in spoken_words(t, flat)} - have)
        texts = texts + words
        PROGRESS['texts'] = texts
        await asyncio.gather(*(generate(sem, v, f, t, failures, timing) for t in words for f, v in VOICES.items()))
    finally:  # keep what was fetched even if the run is interrupted
        save_timing(timing, texts)

    manifest = {t: key(t) for t in sorted(texts)}
    # What "Download for offline" actually costs: every id, in both voices.
    files = [ROOT / 'audio' / f / f'{i}.mp3' for i in sorted(set(manifest.values())) for f in VOICES]
    total_bytes = sum(f.stat().st_size for f in files if f.exists())
    (ROOT / 'app' / 'audio-manifest.js').write_text(
        '// Generated by tools/generate_audio.py: Lithuanian text -> audio file id.\n'
        'window.AUDIO = ' + json.dumps(manifest, ensure_ascii=False, indent=1) + ';\n'
        '// Every file the offline download fetches, both voices, in bytes.\n'
        f'window.AUDIO_BYTES = {total_bytes};\n',
        encoding='utf-8')
    print(f'{len(texts)} phrases x {len(VOICES)} voices; {len(failures)} failed')
    for f in failures:
        print('FAILED', *f)
    sys.exit(1 if failures else 0)


asyncio.run(main())

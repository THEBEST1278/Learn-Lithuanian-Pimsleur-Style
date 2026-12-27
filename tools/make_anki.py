"""Build the course's Anki deck (.apkg) from the course files and the audio the app plays.

    pip install genanki
    python tools/make_anki.py [out.apkg]

The deck has subdecks for the units (by level), the letters, the conversations, the new sentences and
the word families (not the songs). A phrase makes two cards: English → the language, and the language
→ English. A letter makes one card. Every card plays the phrase: a native speaker's recording where
there is one (audio/native), the computer voice everywhere else. Notes keep the same ids from one build
to the next, so importing a newer deck updates the cards without losing anyone's progress.
The GitHub workflow .github/workflows/anki.yml builds it and attaches it to the "anki" release.
"""
import hashlib
import html
import json
import pathlib
import re
import subprocess
import sys
import unicodedata

import genanki

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads(subprocess.check_output(['node', str(ROOT / 'tools' / 'anki-data.js')], encoding='utf-8'))
CODE, NAME, DIR = data['code'], data['name'], data['dir']
AUDIO, NATIVE = data['audio'], data['native']
# The deck is named like the site (its <title>); the file name is the same with hyphens.
_t = re.search(r'<title>([^<]+)</title>', (ROOT / 'index.html').read_text(encoding='utf-8'))
TITLE = html.unescape(_t.group(1)).strip() if _t else f'Learn {NAME} by Ear'
_file = ''.join(c for c in unicodedata.normalize('NFKD', TITLE) if not unicodedata.combining(c))  # a plain-letter file name
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / (re.sub(r'\s+', '-', _file) + '.apkg')
# Words on the cards, in the learner's own language (the narrator's).
SPANISH = data['narrator'].startswith('es')
TARGET = NAME[:1].upper() + NAME[1:]
MINE = 'Español' if SPANISH else 'English'
WHO = {'a man says': 'dice un hombre', 'a woman says': 'dice una mujer'} if SPANISH else {}
SECTION_NAMES = (['Unidades', 'Letras y sonidos', 'Conversaciones', 'Frases nuevas', 'Familias de palabras'] if SPANISH
                 else ['Units', 'Letters', 'Conversations', 'New sentences', 'Word families'])


def num(s, bits=62):
    """A stable id from a name (Anki ids are 64-bit; keep them positive)."""
    return int(hashlib.sha1(s.encode('utf-8')).hexdigest()[:15], 16) % (1 << bits) + (1 << 30)


esc = html.escape
media = {}


def sound(voice, text):
    """[sound:…] for a text in a voice: the native recording if there is one. Adds the file to the deck."""
    if not text or text not in AUDIO:
        return ''
    i = AUDIO[text]
    native = NATIVE.get(i, {}).get('f' if voice == 'female' else 'm')
    src = ROOT / 'audio' / ('native/' + voice if native else voice) / f'{i}.mp3'
    if not src.exists():
        return ''
    name = f'{CODE}-{"native-" if native else ""}{voice}-{i}.mp3'  # unique across everyone's decks
    media[name] = src
    return f'[sound:{name}]'


CSS = f'''
.card {{ font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 20px; text-align: center;
  color: #1f1f1f; background: #fbfaf7; line-height: 1.4; padding: 12px; }}
.nightMode .card, .card.nightMode {{ color: #ececec; background: #1d1d1d; }}
.en {{ font-size: 24px; }}
.target {{ font-size: 34px; margin: 6px 0 2px; }}
.target[dir="rtl"] {{ font-size: 40px; }}
.glyph {{ font-size: 96px; line-height: 1.2; }}
.rom {{ font-size: 19px; color: #6a6a6a; font-style: italic; }}
.nightMode .rom {{ color: #b0b0b0; }}
.who {{ font-size: 14px; color: #8a8a8a; text-transform: uppercase; letter-spacing: .04em; margin-top: 14px; }}
.note, .say {{ font-size: 16px; color: #555; max-width: 34em; margin: 14px auto 0; }}
.nightMode .note, .nightMode .say {{ color: #bbb; }}
.sound {{ font-size: 22px; font-weight: 600; margin-top: 8px; }}
.ex {{ margin-top: 16px; }}
.ex .target {{ font-size: 28px; }}
hr#answer {{ margin: 16px 0; opacity: .3; }}
'''

PHRASE = genanki.Model(
    num(f'{CODE} phrase model'), f'{TITLE} · phrase',
    fields=[{'name': n} for n in ('English', 'Target', 'Audio', 'Note', 'Id')],
    templates=[
        {'name': f'{MINE} → {TARGET}',
         'qfmt': '<div class="en">{{English}}</div>',
         'afmt': '{{FrontSide}}<hr id="answer">{{Target}}{{Audio}}{{#Note}}<div class="note">{{Note}}</div>{{/Note}}'},
        {'name': f'{TARGET} → {MINE}',
         'qfmt': '{{Target}}{{Audio}}',
         'afmt': '{{FrontSide}}<hr id="answer"><div class="en">{{English}}</div>{{#Note}}<div class="note">{{Note}}</div>{{/Note}}'},
    ],
    css=CSS, sort_field_index=4)

LETTER = genanki.Model(
    num(f'{CODE} letter model'), f'{TITLE} · letter',
    fields=[{'name': n} for n in ('Glyph', 'Name', 'Sound', 'Example', 'Audio', 'Id')],
    templates=[{'name': 'Letra → sonido' if SPANISH else 'Letter → sound',
                'qfmt': f'<div class="glyph" dir="{DIR}">{{{{Glyph}}}}</div>',
                'afmt': '{{FrontSide}}<hr id="answer">{{Name}}{{Sound}}{{Example}}{{Audio}}'}],
    css=CSS, sort_field_index=5)


def target(th, rom):
    return f'<div class="target" dir="{DIR}">{esc(th)}</div>' + (f'<div class="rom">{esc(rom)}</div>' if rom else '')


decks, order = {}, []


# Anki sorts subdecks by name: number the sections, and pad unit numbers (Unit 02 before Unit 10).
SECTIONS = {k: f'{i} · {v}' for i, (k, v) in enumerate(zip(['Units', 'Letters', 'Conversations', 'New sentences', 'Word families'], SECTION_NAMES), 1)}


def deck_for(parts):
    parts = [SECTIONS.get(parts[0], parts[0])] + [re.sub(r'^(\D+ )(\d)(?!\d)', r'\g<1>0\2', p) for p in parts[1:]]
    name = '::'.join([TITLE] + parts)
    if name not in decks:
        decks[name] = genanki.Deck(num('deck ' + name), name)
        order.append(name)
    return decks[name]


for n in data['notes']:
    deck = deck_for(n['deck'])
    if n['kind'] == 'letter':
        ex = n['example']
        name = target(n['name'], n['nameRom'])
        snd = f'<div class="sound">{esc(n["sound"])}</div>' + (f'<div class="say">{esc(n["say"])}</div>' if n['say'] else '') \
            + (f'<div class="say">{esc(n["extra"])}</div>' if n['extra'] else '')
        exh = f'<div class="ex">{target(ex["th"], ex["rom"])}<div class="note">{esc(ex["en"])}</div></div>' if ex else ''
        audio = ''.join(sound(v, t) for v, t in n['audio'])
        deck.add_note(genanki.Note(model=LETTER, fields=[esc(n['glyph']), name, snd, exh, audio, n['guid']],
                                   guid=genanki.guid_for(CODE, n['guid'])))
        continue
    tgt, audio = '', ''
    for f in n['forms']:
        if f['who']:
            tgt += f'<div class="who">{esc(WHO.get(f["who"], f["who"]))}</div>'
        tgt += target(f['th'], f['rom'])
        audio += ''.join(sound(v, t) for v, t in f['audio'])
    deck.add_note(genanki.Note(model=PHRASE, fields=[esc(n['en']), tgt, audio, esc(n['note'] or ''), n['guid']],
                               guid=genanki.guid_for(CODE, n['guid'])))

pkg = genanki.Package([decks[k] for k in order])
pkg.media_files = [str(p) for p in media.values()]
# genanki stores media under their file names: copy each to its deck name first.
tmp = ROOT / '.anki-media'
tmp.mkdir(exist_ok=True)
files = []
for name, src in media.items():
    dst = tmp / name
    if not dst.exists():
        dst.write_bytes(src.read_bytes())
    files.append(str(dst))
pkg.media_files = files
pkg.write_to_file(str(OUT))
for f in files:
    pathlib.Path(f).unlink()
tmp.rmdir()
cards = sum(len(d.notes) for d in decks.values())
print(f'{OUT.name}: {cards} notes in {len(decks)} decks, {len(files)} sound files, {OUT.stat().st_size / 1e6:.1f} MB')

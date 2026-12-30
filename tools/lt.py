"""Lithuanian text helpers for the tools: words and their keys (the same rules as app/lang.js)."""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
_L = 'A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž'
LETTERS = _L + "'’\\-"  # letters, the apostrophe and the hyphen (app/lang.js: notLetters)
WORD_RE = re.compile(f"[{_L}]+(?:['’][{_L}]+)?(?:-[{_L}]+)*")
UNIT_RE = re.compile('[^\\s—–]+')
_names = re.search(r"const NAMES = \[([^\]]*)\]", (ROOT / 'app' / 'lang.js').read_text(encoding='utf-8'))
NAMES = set(re.findall(r"'([^']+)'", _names.group(1))) if _names else set()


def lower(s):
    return s.lower()


# Lithuanian is read as written, except these: the voices read the capitals letter by letter (WC in English),
# and wifi as "vifi". Accent marks don't help with the strong syllable: the voices take them for foreign letters.
SPOKEN = {'WC': 'vėcė', 'SIM': 'sim', 'wifi': 'vaifai'}


def tts(text):
    """The text as the voice is given it."""
    return WORD_RE.sub(lambda m: SPOKEN.get(m[0], m[0]), text)


def on_screen(text, timing):
    """Timing of a text said with SPOKEN words, with the word ends (every third of four numbers) of the text on screen."""
    ends = sorted(word_ends(text))
    if len(timing) == 4 * len(ends) + 4:  # a comma of tools/takes.json timed as a word of its own
        timing = timing[:-4]
    if tts(text) != text and len(timing) == 4 * len(ends):
        for i, end in enumerate(ends):
            timing[4 * i + 2] = end
    return timing


def word_ends(text):
    """Where each word ends in the text (character index after its last letter)."""
    return {m.end() for m in WORD_RE.finditer(text)}


def count_words(piece):
    """How many pronunciation-guide units a piece of text has (app/lang.js: romUnit)."""
    return max(1, len([u for u in UNIT_RE.findall(piece) if WORD_RE.search(u)]))


def word_key(text, start, end):
    """The key of a word's own recording and meaning, as app/lang.js: wordKey makes it."""
    w = re.sub(f'[^{LETTERS}]', '', text[start:end]).strip("-'’")
    first = re.search(f'[{_L}]', text[start:end])
    before = re.sub(r'[\s"“”\'()—–-]+$', '', text[:start + (first.start() if first else 0)])
    starts = not before or before[-1] in '.!?…:'
    bare = re.sub("['’].*$", '', lower(w))
    if starts and w[:1] and w[:1] in 'ABCDEFGHIJKLMNOPQRSTUVWXYZĄČĘĖĮŠŲŪŽ' and bare not in NAMES and not re.fullmatch('[A-ZĄČĘĖĮŠŲŪŽ]{2,}', w):
        return lower(w[:1]) + w[1:]
    return w

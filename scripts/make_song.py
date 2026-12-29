"""Performs the firework song with sampled instruments and writes public/audio/finale.mp3.

Our own rock-orchestra version of the end of Tchaikovsky's 1812 Overture (1880, public domain).
Needs: pip install numpy tinysoundfont, ffmpeg, and MuseScore_General.sf3 (MIT license) from
https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/
Run: python scripts/make_song.py path/to/MuseScore_General.sf3
"""
import subprocess
import sys
from multiprocessing import get_context
from pathlib import Path

import numpy as np
import tinysoundfont

RATE = 44100
BEAT = 60 / 98
OUT = Path(__file__).parent.parent / 'public/audio/finale.mp3'
rng = np.random.default_rng(1812)

EB, FM, AB, BB, CM = (3, 7, 10), (5, 8, 0), (8, 0, 3), (10, 2, 5), (0, 3, 7)
ROOT = {EB: 39, FM: 41, AB: 44, BB: 46, CM: 36}

def run(*keys): return [(k, .25) for k in keys]
def gallop(k): return [(0, .25), (k, .125), (k, .125)]
CALL = [*gallop(70), *run(75, 77, 79, 77, 75, 77), (79, .5), (75, .5), (75, 1)]
ANSWER = [*gallop(72), *run(77, 79, 77, 72, 68, 72, 77, 72, 68, 72), (77, 1)]
REPLY = [*gallop(70), *run(75, 77, 75, 70, 67, 70, 75, 70, 67, 70), (75, 1)]
CLIMB = run(72, 74, 75, 77, 75, 74, 72, 75, 74, 75, 77, 79, 80, 79, 77, 74)
END = [(75, 1), (75, .5), (79, .5), (87, 2)]
THEME = [([EB], CALL), ([EB], CALL), ([FM], ANSWER), ([EB], REPLY)]
# chords, fast tune, slow hymn, cannon beats
FINALE = [
    ([EB], CALL, [(58, 2), (60, 1), (60, 1)], (0, 2)),
    ([EB], CALL, [(58, 1.5), (55, .5), (51, 2)], (0, 2)),
    ([FM, BB], ANSWER, [(65, 2), (62, 1), (60, 1)], (0, 3)),
    ([EB, CM], REPLY, [(58, 2), (60, 2)], (0, 2)),
    ([AB, BB], CLIMB, [(56, 2), (58, 1), (58, 1)], (0, 2)),
    ([EB], END, [(55, 4)], (0, 1, 2)),
]

# name: (bank, preset, pan -1..1, loudness, reverb)
PARTS = {
    'trumpet': (0, 56, -.25, 1.15, .3), 'brass': (0, 61, .25, .75, .3), 'horn': (0, 60, -.4, 1.0, .4), 'trombone': (0, 57, .4, 1.0, .35),
    'strings': (0, 48, -.3, .75, .4), 'violins': (0, 48, .35, .7, .4), 'piccolo': (0, 72, .5, .4, .4), 'choir': (0, 52, 0, .7, .5),
    'timpani': (0, 47, 0, 1.0, .4), 'bells': (0, 14, .3, .85, .5), 'glock': (0, 9, -.5, .35, .4),
    'guitar': (0, 30, -.55, .42, .12), 'guitar2': (0, 29, .55, .42, .12), 'lead': (0, 30, .1, .4, .3), 'bass': (0, 34, 0, .9, .05),
    'kit': (128, 16, 0, .85, .15), 'march': (128, 48, .1, .8, .35),
}
notes = {name: [] for name in PARTS}
booms = []

def play(part, key, beat, beats, loud=100):
    if key: notes[part].append((beat * BEAT + rng.uniform(0, .006), beats * BEAT, key, int(np.clip(loud + rng.integers(-5, 6), 1, 127))))

def tune(part, line, at, shift=0, loud=100, below=None):
    t = at
    for key, beats in line:
        if key:
            k = key
            if below:  # the nearest chord note under the tune
                k -= 3
                while k % 12 not in below[min(len(below) - 1, int((t - at) / (4 / len(below))))]: k -= 1
            play(part, k + shift, t, beats * (.85 if beats >= .5 else .95), loud + (16 if beats >= .5 else 0))
        t += beats

def chord_at(chords, beat): return chords[min(len(chords) - 1, int(beat / (4 / len(chords))))]

def march(at, loud=80):
    for b in range(4):
        play('march', 38, at + b, .2, loud)
        for d, v in ((.5, -14), (.75, -22), (.875, -26)): play('march', 38, at + b + d, .1, loud + v)

def rock(at, chords, shift, fill=False, double=False):
    for b in range(4):
        play('kit', 36, at + b, .3, 118)
        if double: play('kit', 36, at + b + .5, .3, 104)
        if b % 2: play('kit', 40, at + b, .3, 122); play('kit', 39, at + b, .3, 84)
        for h in (0, .25, .5, .75): play('kit', 42 if h != .5 else 46, at + b + h, .1, 78 if h in (0, .5) else 56)
    if fill:
        for i, k in enumerate((50, 50, 48, 48, 45, 45, 41, 41)): play('kit', k, at + 3 + i / 8, .2, 104 + i * 2)
    for i in range(8):
        root = ROOT[chord_at(chords, i / 2)] + shift
        play('bass', root - 12 if root > 42 else root, at + i / 2, .45, 112)
    for i in range(16):  # chugging power chords, open on the strong beats
        c = chord_at(chords, i / 4); root = ROOT[c] + shift
        if root > 45: root -= 12
        strong = i % 8 in (0, 3, 6)
        for part in ('guitar', 'guitar2'):
            for k in (root, root + 7, root + 12): play(part, k, at + i / 4, .7 if strong else .13, 112 if strong else 84)

def pad(at, chords, shift, loud=80, part='strings', octave=60):
    each = 4 / len(chords)
    for i, c in enumerate(chords):
        for p in c: play(part, octave + p + shift, at + i * each, each * .98, loud)

def crash(at, loud=112): play('kit', 49, at, 3, loud); play('march', 57, at, 3, loud - 14)

def theme(at, shift, level):
    for i, (chords, line) in enumerate(THEME):
        b = at + i * 4
        tune('trumpet', line, b, shift, 104); tune('brass', line, b, shift, 88, below=chords); tune('violins', line, b, shift + 12, 84)
        tune('horn', line, b, shift - 12, 90)
        march(b, 84 if level == 0 else 66)
        for q in range(4): play('timpani', ROOT[chords[0]] + shift + (0 if q % 2 == 0 else 7) - (0 if q % 2 == 0 else 12), b + q, .8, 92)
        if level:
            rock(b, chords, shift, fill=i == 3, double=level > 1)
            pad(b, chords, shift)
        if level > 1: tune('lead', line, b, shift - 12, 108); tune('piccolo', line, b, shift + 12, 86)
        if i % 2 == 0: crash(b, 96 if level == 0 else 116)

def finale(at, shift, last):
    for i, (chords, line, hymn, shots) in enumerate(FINALE):
        b = at + i * 4; end = last and i == len(FINALE) - 1
        tune('trumpet', line, b, shift, 102); tune('violins', line, b, shift + 12, 92); tune('brass', line, b, shift, 88, below=chords)
        tune('piccolo', line, b, shift + 12, 84)
        for part, o, v in (('trombone', 0, 118), ('horn', 0, 118), ('trombone', -12, 110), ('choir', 12, 100), ('choir', 0, 96)): tune(part, hymn, b, shift + o, v)
        pad(b, chords, shift, 88)
        for k, q in zip((87, 86, 84, 82, 80, 79, 77, 75), range(8)):
            if not end: play('bells', k - 12 + shift, b + q / 2, 2, 108); play('glock', k + shift, b + q / 2, 1, 90)
        booms.extend(b + s for s in shots)
        crash(b)
        if end:
            for s, h in ((0, 1), (1, .5), (1.5, .5), (2, 5)):
                for k in (36, 40): play('kit', k, b + s, .5, 124)
                crash(b + s, 122)
                for part in ('guitar', 'guitar2'):
                    for k in (39, 46, 51): play(part, k + shift, b + s, h * .9, 120)
                play('bass', 39 + shift, b + s, h * .9, 120); play('timpani', 39 + shift, b + s, h, 120)
                for k in (51, 58, 63, 67, 70, 75): play('strings', k + shift, b + s, h * .9, 116); play('brass', k + shift, b + s, h * .9, 104)
            for k in (63, 67, 70, 75): play('bells', k + shift, b + 2, 5, 118); play('choir', k + shift, b + 2, 4, 112)
            for r in range(32): play('timpani', 39 + shift, b + 2 + r / 12, .2, 70 + r)
        else:
            rock(b, chords, shift, fill=i == 4, double=last)

# --- the song: 26 bars, so the last chord lands just after the minute is up ---
for i, k in enumerate((58, 60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77, 79, 80, 82)):
    for part, o in (('violins', 0), ('strings', -12), ('piccolo', 12)): play(part, k + o, i / 4, .3, 78 + i * 3)
for r in range(32): play('timpani', 46, r / 8, .2, 50 + r * 2); play('march', 38, r / 8, .1, 36 + r * 2)
play('march', 49, 0, 3, 70)
theme(4, 0, 0)
theme(20, 0, 1)
finale(36, 0, False)
# One bar of drums alone, then everything comes back a step higher.
for q in range(4): play('kit', 36, 60 + q, .3, 120); play('kit', 39, 60 + q + .5, .3, 116)
for i in range(16): play('kit', 38, 60 + i / 4 if i < 8 else 62 + (i - 8) / 4, .2, 62 + i * 4)
for i in range(16): play('violins', 77 + (i % 2) * 7, 60 + i / 4, .24, 66 + i * 3)
booms.append(60)
theme(64, 2, 2)
finale(80, 2, True)

length = int((104 * BEAT + 3.2) * RATE)

def render(part):
    bank, preset, *_ = PARTS[part]
    synth = tinysoundfont.Synth(samplerate=RATE, gain=-6)
    synth.program_select(0, synth.sfload(sys.argv[1]), bank, preset)
    events = sorted([(int(t * RATE), 1, k, v) for t, _, k, v in notes[part]] + [(int((t + d) * RATE), 0, k, 0) for t, d, k, _ in notes[part]])
    out = np.zeros((length, 2), 'f4'); at = 0
    def advance(to):
        nonlocal at
        to = min(to, length)
        if to > at: out[at:to] = np.frombuffer(bytes(synth.generate(to - at)), 'f4').reshape(-1, 2); at = to
    for when, on, key, loud in events:
        advance(when)
        synth.noteon(0, key, loud) if on else synth.noteoff(0, key)
    advance(length)
    return out

def cannon():
    n = int(2.2 * RATE); t = np.arange(n) / RATE
    noise = rng.standard_normal((n, 2))
    spectrum = np.fft.rfft(noise, axis=0); f = np.fft.rfftfreq(n, 1 / RATE)[:, None]
    low = np.fft.irfft(spectrum / (1 + (f / 260) ** 2), n, axis=0); crack = np.fft.irfft(spectrum * (f > 900) / (1 + (f / 4000) ** 2), n, axis=0)
    low /= np.abs(low).max(); crack /= np.abs(crack).max()
    thump = np.sin(2 * np.pi * (42 * t + 14 * (1 - np.exp(-t * 9))))[:, None]
    return low * np.exp(-t * 3.2)[:, None] * 1.0 + thump * np.exp(-t * 4)[:, None] * .8 + crack * np.exp(-t * 28)[:, None] * .5

def convolve(x, ir):
    n = len(x) + len(ir); return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(x)]

t = np.arange(int(2.4 * RATE)) / RATE
hall = rng.standard_normal((len(t), 2)) * np.exp(-t * 2.9)[:, None]
spec = np.fft.rfft(hall, axis=0); fr = np.fft.rfftfreq(len(t), 1 / RATE)[:, None]
hall = np.fft.irfft(spec * (fr > 180) / (1 + (fr / 4500) ** 2), len(t), axis=0); hall[:int(.018 * RATE)] = 0
hall /= np.sqrt((hall ** 2).sum(0))

dry = np.zeros((length, 2)); wet = np.zeros((length, 2))
with get_context("fork").Pool(4) as pool: stems = dict(zip(PARTS, pool.map(render, PARTS)))
for part, (_, _, pan, level, room) in PARTS.items():
    x = stems[part].astype(float)
    loud = np.sqrt((x[np.abs(x).max(1) > .003] ** 2).mean()) if np.abs(x).max() > .003 else 1
    x *= level * .1 / loud * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
    dry += x; wet += x * room
shot = cannon()
for b in booms:
    i = int(b * BEAT * RATE); n = min(len(shot), length - i)
    dry[i:i + n] += shot[:n] * .62; wet[i:i + n] += shot[:n] * .25
mix = dry + convolve(wet, hall)
fade = int(1.6 * RATE); mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
# Grow from section to section, so the finale is the loudest part.
steps = [(0, .5), (3.9, .62), (4, .66), (20, .8), (36, .9), (59.9, .92), (60, .72), (63.9, .8), (64, .95), (80, 1), (104, 1), (120, 1)]
mix *= np.interp(np.arange(length) / RATE / BEAT, *zip(*steps))[:, None]
mix /= np.abs(mix).max()
OUT.parent.mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af',
                'highpass=f=32,acompressor=threshold=-9dB:ratio=2:attack=12:release=180,equalizer=f=3200:t=q:w=1:g=1.5,volume=5dB,alimiter=limit=0.84:attack=4:release=90:level=false',
                '-b:a', '128k', str(OUT)], input=mix.astype('<f4').tobytes(), check=True)
print(f'{length / RATE:.1f} seconds, last chord at {(100 + 2) * BEAT:.1f}s, {OUT.stat().st_size // 1024} KB')

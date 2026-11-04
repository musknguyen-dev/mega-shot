"""mega-shot · `xp score`: synthesised music + sound effects for a video, from video.yaml (numpy/scipy, no samples, no licences).

  xp score            (in the video folder, after `xp timeline`)  → build/score_music.wav + build/score_sfx.wav
  `xp mix` then uses them automatically: music composed to the picture (no loop, no trim), ducked under the voice, SFX stem on top.

video.yaml:
  score: { music: jig, bed: sea, music_level: 0.3, sfx_level: 0.55, sting: true }
  scenes:
    - id: hook
      mood: full                                   # full | storm | comic | sad | pause | curious | calm | sleepy | cold | final | none
      moods: [{ from: storms, mood: storm }, { from: combined, mood: full }]   # optional changes inside the scene, at spoken words
      bed: sea                                     # ambience: sea | wind | none (default score.bed)
      fx:                                          # effects on spoken words (at) or seconds into the scene (t)
        - { sfx: pop, at: fruit }
        - { sfx: thump, at: million, n: 3, every: 0.12, gain: 0.7 }
        - { sfx: rain, at: storms, until: combined }
        - { sfx: steps, t: 0.2, until: test }
SFX names: pop whoosh thump oof whoa thunder boom rain creak hurrah clink tink snap rip rattle steps bubbles breeze flutter crack splash
  (params: at | t, offset (s after the word), k = k-th time the word is spoken, gain, pan -1..1, dur, n + every = repeats, until = word or seconds for beds/steps).
Words come from build/timeline.json (word timestamps of the narration); scenes without narration spread `txt:` over the scene.
Music: an original jig in D dorian (6/8, ~105 bpm) — accordion, tin whistle, plucked bass, bodhran; bells for `cold`.
"""
import json, os, re, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dsp, sfx_gen as G
from dsp import SR
try: import yaml
except ImportError: yaml = None

TL = json.load(open('build/timeline.json', encoding='utf-8')); D = TL['dur']; N = int(D * SR) + SR
SPEC = yaml.safe_load(open('video.yaml', encoding='utf-8')) if yaml else {}
CFG = SPEC.get('score') or {}
YSC = {s['id']: s for s in (SPEC.get('scenes') or SPEC.get('canh') or [])}
SC = {s['id']: s for s in TL['scenes']}
norm = lambda w: re.sub(r"[^a-z0-9']", '', str(w).lower())
WD = {s['id']: [] for s in TL['scenes']}
for sub in TL.get('subs', []):
    for w in sub.get('w') or []:
        s = next((s for s in TL['scenes'] if s['t0'] - .02 <= w[1] < s['t1']), None)
        if s: WD[s['id']].append((norm(w[0]), w[1]))
for s in TL['scenes']:   # scenes without narration: spread data.txt over the scene (same as direct3d.js)
    if not WD[s['id']] and (s.get('data') or {}).get('txt'):
        ws = s['data']['txt'].split(); tot = sum(len(w) + 1 for w in ws); acc = 0; v0 = s['t0'] + .15; vd = s['t1'] - s['t0'] - .4
        for w in ws: WD[s['id']].append((norm(w), v0 + acc / tot * vd)); acc += len(w) + 1
def W(sid, word, k=0):
    n = 0; w0 = norm(word)
    for w, t in WD[sid]:
        if w == w0 or w.startswith(w0):
            if n == k: return t - .05
            n += 1
    print(f'[score] word not found: {sid} "{word}"', flush=True); return SC[sid].get('voice', {}).get('t0', SC[sid]['t0'])
def when(sid, e, key='at'):
    v = e.get(key)
    if v is None: return SC[sid]['t0'] + float(e.get('t', 0))
    return (SC[sid]['t0'] + float(v) if isinstance(v, (int, float)) else W(sid, v, int(e.get('k', 0)))) + float(e.get('offset', 0))
def S(x): x = x[0] if isinstance(x, tuple) else x; return dsp.st(np.asarray(x, np.float64))
def put(buf, x, t, g=1.0, p=0.0):
    x = S(x) * g
    if p: x = x * np.array([[np.sqrt((1 - p) / 2) * 1.414], [np.sqrt((1 + p) / 2) * 1.414]])
    i = int(max(0, t) * SR); j = min(buf.shape[1], i + x.shape[1])
    if j > i: buf[:, i:j] += x[:, :j - i]
def env(n, a=.01, r=.08, sus=1.0):
    e = np.ones(n) * sus; na, nr = min(n, int(a * SR)), min(n, int(r * SR)); e[:na] = np.linspace(0, sus, na); e[n - nr:] *= np.linspace(1, 0, nr); return e
def faded(x, a, b): x = S(x); return x * env(x.shape[1], a, b)[None, :]
def addx(a, b): a, b = S(a), S(b); n = max(a.shape[1], b.shape[1]); o = np.zeros((2, n)); o[:, :a.shape[1]] += a; o[:, :b.shape[1]] += b; return o
r = dsp.rng(11)

# ===================================================================== music (jig, D dorian, 6/8)
E8 = .19; BAR = 6 * E8
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
DOR = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81]
deg = lambda d: DOR[d] if d >= 0 else DOR[d + 7] - 12
CH = {'Dm': [50, 57, 62, 65], 'C': [48, 55, 60, 64], 'G': [43, 55, 59, 62], 'Am': [45, 57, 60, 64], 'F': [41, 53, 57, 60]}
PROG = [('Dm', 'Dm'), ('C', 'C'), ('Dm', 'G'), ('C', 'Am'), ('Dm', 'Dm'), ('C', 'C'), ('Dm', 'F'), ('C', 'Dm')]
MEL = [[(4, 2), (4, 1), (3, 2), (2, 1)], [(1, 2), (2, 1), (3, 3)], [(4, 2), (4, 1), (5, 2), (4, 1)], [(3, 3), (1, 3)],
       [(0, 2), (2, 1), (4, 2), (2, 1)], [(3, 2), (1, 1), (-1, 3)], [(0, 2), (2, 1), (4, 2), (7, 1)], [(5, 3), (4, 3)]]
def acc(notes, dur, vel=.12):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for m in notes:
        for det in (-.004, 0, .005): ph = (t * mtof(m) * (1 + det)) % 1; y += (2 * ph - 1) * .33
    return dsp.lp(y, 2400) * (1 + .12 * np.sin(2 * np.pi * 5.2 * t)) * env(n, .025, .09) * vel / max(1, len(notes))
def pluck(m, dur=.6, vel=.3, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m); y = np.zeros(n)
    for h in range(1, 9): y += np.sin(2 * np.pi * f * h * t) / h ** (1.3 / bright) * np.exp(-t * (3 + h * 2.2))
    return y * vel * env(n, .002, .05)
def whistle(m, dur, vel=.16):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m + 12); vib = 1 + .006 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .15) * 4, 0, 1)
    ph = np.cumsum(f * vib) / SR; y = np.sin(2 * np.pi * ph) + .12 * np.sin(4 * np.pi * ph) + .04 * np.sin(6 * np.pi * ph)
    return (y + dsp.bp(r.standard_normal(n), f * .9, f * 1.4) * .05) * env(n, .03, .07) * vel
def bodhran(vel=.5):
    n = int(.22 * SR); t = np.arange(n) / SR; f = 55 + 70 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16) + dsp.bp(r.standard_normal(n), 300, 1800) * np.exp(-t * 60) * .3) * vel
def tap(vel=.12): n = int(.06 * SR); t = np.arange(n) / SR; return dsp.bp(r.standard_normal(n), 2500, 7000) * np.exp(-t * 70) * vel
def bell(m, vel=.12):
    n = int(2.2 * SR); t = np.arange(n) / SR; f = mtof(m + 12)
    return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in ((1, 1, 1.8), (2.76, .5, 3), (5.4, .25, 5), (8.9, .1, 8))) * vel * env(n, .002, .3)

def mood_at(t):
    s = next((s for s in TL['scenes'] if s['t0'] <= t < s['t1']), TL['scenes'][-1]); y = YSC.get(s['id'], {}); m = y.get('mood', 'full')
    for ch in y.get('moods') or []:
        if t >= when(s['id'], {'at': ch.get('from')}): m = ch.get('mood', m)
    return m
mus = np.zeros((2, N))
if CFG.get('music', 'jig') not in (None, 'none', False):
    prev = None
    for b in range(int(D / BAR) + 1):
        t0 = b * BAR; md = mood_at(t0 + .01); ph = b % 8; c1, c2 = PROG[ph]; mel = MEL[ph]
        if md == 'none': prev = md; continue
        if md == 'pause':
            if prev != 'pause': put(mus, acc(CH['Am'], BAR * 1.6, .1), t0, 1, -.2)
            prev = md; continue
        prev = md; sad = md == 'sad'
        for half, cn in enumerate((c1, c2)):
            th = t0 + half * 3 * E8
            if md in ('full', 'final', 'storm', 'sad', 'calm', 'curious'): put(mus, acc([n - (2 if sad else 0) for n in CH[cn][1:]], 3 * E8 * (1.9 if sad else .95), .06 if md == 'calm' else .09), th, 1, -.25)
            if md in ('full', 'final', 'comic', 'curious', 'storm', 'sleepy'): put(mus, pluck(CH[cn][0] - 12 + (7 if half and md == 'full' else 0), .5, .38), th, 1, .1)
            if md in ('comic', 'curious'): put(mus, pluck(CH[cn][2], .25, .14, 1.4), th + 2 * E8, 1, .3)
            if md == 'sleepy': put(mus, tap(.05), th + 1.5 * E8, 1, .2)
        if md in ('full', 'final', 'storm'):
            put(mus, bodhran(.42 if md != 'storm' else .55), t0); put(mus, bodhran(.25), t0 + 3 * E8)
            for k in (2, 5): put(mus, tap(.09), t0 + k * E8, 1, .3)
            if md == 'storm': put(mus, bodhran(.3), t0 + 4 * E8)
        if md == 'curious': put(mus, tap(.07), t0 + 3 * E8, 1, -.3)
        if md in ('full', 'final', 'comic', 'curious', 'sad', 'calm'):
            tt = t0
            for d_, ln in mel:
                if md == 'comic': put(mus, whistle(deg(d_), ln * E8 * .5, .1), tt, 1, .15)
                elif md == 'curious': put(mus, pluck(deg(d_) + 12, .3, .13, 1.6), tt, 1, .2)
                elif md == 'calm':
                    if ln >= 2: put(mus, pluck(deg(d_), .9, .09, .8), tt, 1, .2)
                elif md == 'sad':
                    if ph % 2 == 0: put(mus, whistle(deg(d_) - 2, ln * E8 * 1.9, .08), tt, 1, .1)
                else: put(mus, whistle(deg(d_), ln * E8 * .92, .14), tt, 1, .15)
                tt += ln * E8 * (2 if sad else 1)
        if md == 'cold':
            for k, m in enumerate((74, 69, 77, 72)): put(mus, bell(m - (k % 2) * 5, .09), t0 + k * 1.5 * E8, 1, -.5 + k * .33)
            put(mus, acc([57, 62, 65], BAR, .05), t0, 1, 0)
    if CFG.get('sting', True):   # final chord on the last spoken word
        last = TL['scenes'][-1]; ws = WD[last['id']]; tf = (ws[-1][1] if ws else last['t1'] - 1.5) + .45; i0 = int(tf * SR)
        mus[:, max(0, i0 - int(.25 * SR)):i0] *= np.linspace(1, .15, i0 - max(0, i0 - int(.25 * SR)))[None, :]
        put(mus, acc(CH['Dm'], 2.2, .2), tf); put(mus, bodhran(.7), tf); put(mus, pluck(38, 1.5, .5), tf)
    wet = dsp.convolve_st(mus, dsp.make_ir(1.1, 3))[:, :N]; mus = mus * .85 + wet * .25
mus = mus[:, :int(D * SR)]; mus = mus / max(1e-6, np.max(np.abs(mus))) * .7
os.makedirs('build', exist_ok=True); dsp.write_wav('build/score_music.wav', mus, bits=16)

# ===================================================================== sfx
fx = np.zeros((2, N))
def thunder(): n = int(2.4 * SR); t = np.arange(n) / SR; return (dsp.lp(r.standard_normal(n), 260) * np.exp(-t * 1.6) * (1 + .6 * np.sin(t * 13)) + dsp.bp(r.standard_normal(n), 800, 3000) * np.exp(-t * 18) * .4) * .9
def boom(): n = int(1.3 * SR); t = np.arange(n) / SR; f = 38 + 60 * np.exp(-t * 9); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) + dsp.lp(r.standard_normal(n), 900) * np.exp(-t * 6) * .8
def noise_bed(d, lo): n = int(max(.2, d) * SR); return dsp.hp(r.standard_normal(n), lo) * .05 * env(n, .4, .5)
def pop(): return addx(S(G.clink(r, 1400, .1, 1.4)) * .5, S(G.whoosh(.18, r, .12, 800, 3000)) * .6)
LIB = {
    'pop': lambda e, d: pop(), 'whoosh': lambda e, d: G.whoosh(float(e.get('dur', .4)), r, .2, 400, 2600), 'thump': lambda e, d: G.push_thump(r),
    'oof': lambda e, d: G.oof(r, 'oof'), 'whoa': lambda e, d: G.oof(r, 'whoa'), 'thunder': lambda e, d: thunder(), 'boom': lambda e, d: boom(),
    'rain': lambda e, d: noise_bed(d or 3, 1800), 'creak': lambda e, d: G.creak(float(e.get('dur', 1.0)), r, 80, 140), 'hurrah': lambda e, d: G.hurrah(r, 140, 1.0),
    'clink': lambda e, d: G.clink(r, 1600, .12), 'tink': lambda e, d: G.clink(r, 2600, .08, 1.5), 'snap': lambda e, d: G.bolt_snap(r), 'rip': lambda e, d: G.flag_flutter(.25, r),
    'rattle': lambda e, d: G.rattle(float(e.get('dur', 1.5)), r, 18, heavy=True), 'bubbles': lambda e, d: G.bubbles(float(e.get('dur', .6)), r, 30),
    'breeze': lambda e, d: faded(G.breeze(d or 3, r, 1.4), .3, .4), 'flutter': lambda e, d: G.flag_flutter(float(e.get('dur', .12)), r),
    'crack': lambda e, d: G.wood_crack(r), 'splash': lambda e, d: G.splash_big(r), 'step': lambda e, d: G.stroll_step(r),
}
BEDS = {'sea': lambda d: faded(G.water_bed(d, r, .5), .3, .4), 'wind': lambda d: faded(G.breeze(d, r, .8), .4, .5)}
for s in TL['scenes']:
    y = YSC.get(s['id'], {}); bed = y.get('bed', CFG.get('bed', 'sea'))
    if bed in BEDS: put(fx, BEDS[bed](s['t1'] - s['t0'] + .5), s['t0'], .22)
    for e in y.get('fx') or []:
        name = e.get('sfx'); t = when(s['id'], e); g = float(e.get('gain', .6)); p = float(e.get('pan', 0))
        until = e.get('until'); t1 = (when(s['id'], {'at': until}) if until is not None else None)
        if name == 'steps':
            tt = t
            while tt < (t1 if t1 else s['t1']): put(fx, G.stroll_step(r), tt, g, p); tt += float(e.get('every', .42))
            continue
        if name not in LIB: print(f'[score] unknown sfx "{name}" in {s["id"]} (known: {", ".join(sorted(LIB))}, steps)'); continue
        for i in range(int(e.get('n', 1))): put(fx, LIB[name](e, (t1 - t) if t1 else None), t + i * float(e.get('every', .1)), g, max(-1, min(1, p + (i - (int(e.get('n', 1)) - 1) / 2) * .3 * (e.get('n', 1) > 1))))
fx = fx[:, :int(D * SR)]; fx = fx / max(1e-6, np.max(np.abs(fx))) * .8
dsp.write_wav('build/score_sfx.wav', fx, bits=16)
print(f'[score] build/score_music.wav + build/score_sfx.wav · {D:.1f}s')

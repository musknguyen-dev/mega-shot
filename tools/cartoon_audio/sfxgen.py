"""mega-shot · procedural cartoon sound effects (numpy + scipy, nothing to download, no licence issues).

  xp sfxgen list                                   every effect with its parameters
  xp sfxgen render <name> [k=v ...] [--seed 7] [--out build/sfx/<name>.wav]
  xp sfxgen render creak dur=1.2 rate0=90         e.g. a wood creak 1.2 s long

The effects come from claude-animated-shorts (MIT, mromidev): stick-slip creaks, boots/steps, metal snaps and
rattles, timber tearing, splashes and bubbles, formant "crowd" voices (oof, whoa, babble, hurrah, applause),
birds, crickets, breeze, whooshes, hammer hits. Add the result to a video with `xp sfx add <wav> --name … --license
"own synthesis"` and place it with `am:` in video.yaml.
"""
import argparse, inspect, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dsp, sfx_gen as G

def effects():
    out = {}
    for n, f in inspect.getmembers(G, inspect.isfunction):
        if n.startswith('_') or f.__module__ != G.__name__: continue
        ps = list(inspect.signature(f).parameters.values())
        if any(p.name == 'r' for p in ps): out[n] = (f, ps)
    return out

def parse(v):
    for t in (int, float):
        try: return t(v)
        except ValueError: pass
    return {'true': True, 'false': False}.get(v.lower(), v)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('action', choices=['list', 'render']); ap.add_argument('name', nargs='?'); ap.add_argument('kv', nargs='*')
    ap.add_argument('--seed', type=int, default=7); ap.add_argument('--out'); a = ap.parse_args(); E = effects()
    if a.action == 'list':
        for n, (f, ps) in sorted(E.items()): print(f"{n}({', '.join(str(p) for p in ps if p.name != 'r')})")
        return
    if a.name not in E: sys.exit(f"unknown effect '{a.name}'. `xp sfxgen list` shows them")
    f, ps = E[a.name]; kw = {k: parse(v) for k, v in (s.split('=', 1) for s in a.kv)}
    need = [p.name for p in ps if p.name != 'r' and p.default is inspect.Parameter.empty and p.name not in kw]
    if need: sys.exit(f"{a.name} needs: {', '.join(need)}   (pass as name=value)")
    x = np.asarray(f(r=dsp.rng(a.seed), **kw), dtype=np.float64)
    x = dsp.st(x)                                                         # (channels, samples), mono is duplicated to stereo
    pk = float(np.max(np.abs(x))) or 1.0
    if pk > .95: x = x * (.95 / pk)                                       # never clip the file
    out = a.out or os.path.join('build', 'sfx', f'{a.name}.wav'); os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    dsp.write_wav(out, x, bits=16)
    print(f'{out}  {x.shape[1] / dsp.SR:.2f} s  peak {20 * np.log10(pk):.1f} dBFS (before limiting)')

if __name__ == '__main__': main()

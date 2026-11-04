# Cartoon-in-3D story shorts (style `cartoon3d`)

~55–70 s vertical stories: **flat 2D cartoon characters standing in a painted 3D world**, thin ink outlines on the 3D
geometry, saturated colour, soft depth of field, gliding camera, one steady narrator, synthesized SFX and a light score.
Adapted from [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT, mromidev). That project
renders with Remotion; mega-shot keeps its own three.js backend (`engine/backends/three/`) and takes only the
parts that transfer: the **style bible and script formula** (below), the **look numbers**, the **post chain**
(`toon3d.js`: ink, lens blur, grade), the **procedural SFX** (`xp sfxgen`) and the **frame QA** (`xp frameqa`).

Rules that come with it:
- The look was measured from a reference channel studied privately. **Never copy its scripts, characters or shots and
  never name it in a voice-over or description.** Story, characters and voice are always the owner's own.
- Jokes are researched real facts. Every number on screen has a source (mega-shot rule 4).
- No captions unless the owner asks (the reference uses one-word captions; that is a choice, not part of the look).

## Script formula (all 20 studied shorts follow it)
Speaking rate ~3.7 words/s, sentences ~13 words, plain spoken English with contractions, voice starts at frame 1–4.
1. **Hook = a paradox stated as fact, sentence 1, no setup**, 10–16 words ("Seventy-four soldiers knocked down an iron
   bridge just by walking across it.").
2. **Setting** in 1–2 present-tense lines with concrete details: time, place, a named everyman, numbers.
3. **Escalation, 3–6 beats**: others laugh / doubt / mock (short in-character lines), stakes climb a little each beat.
   One or two exaggeration jokes (claim vs reality).
4. **Mystery beat**: one question or "Wait, …?".
5. **Pivot "You see,"** → the real mechanism, through an everyday analogy ("Ever been on a swing?").
6. **Ironic payoff** in the last 1–2 sentences; the video ends on the last word. Optional deadpan "Luckily … / Unluckily …".
Never describe on screen what the viewer already sees; illustrate every sentence literally and let props carry the joke.
Two modes: story mode (third person, named everyman, present tense) and "Imagine you're …" second person.
Fits `xp check script`; for the beat scorer treat the hook, pivot and payoff as mandatory beats.

## Picture
- Characters: bean head (h/w ≈ .93, narrower chin, pointier crown), ~3.5 head-heights tall, stick limbs (≈ .055 of head
  width), ink-dot hands, plum outline `#241726` thicker on the shadow side, no blush, no eye highlights, blinks every
  0.5–2.3 s lasting 4 frames, walk bob 3–7 %, lean 1–7°, feet planted. Characters are **lit by the scene** (not pure
  emission) and cast ground shadows; they are camera-facing billboards.
- World: hand-painted textures, saturated but not neon (muted brick / cream / ochre houses, ochre wood with near-black
  seams, desaturated iron; never lemon yellow, never lavender faces). Thin near-black ink on silhouettes, depth jumps and
  normal creases only; **no line on wall/floor joins or the horizon**.
- Light: day = warm key + cool shade tint only in the shadow; golden = backlit low sun, peach horizon `#ffd08a`,
  violet-blue shadows (never brown). Lighting follows the story: noon → sunset → night-blue for the explanation.
- Colour stats (measure with `xp frameqa`): luma mean .43–.54 (day median ≈ .57), luma std .21–.29, p2 .03–.11
  (no crushed blacks in non-ink pixels: ≈ .23), p98 .9–1.0, saturation .38–.65.
- Depth of field on about 1/3 of screen time (close-ups, mediums, inserts), 10–16 px at 1080 wide, focus on the eyes;
  establishing and wide shots stay sharp. Fog colour = horizon colour.
- Effects are flat 2D sprites inside the 3D scene: muzzle fire, glow bursts, sparkles, splashes, speed lines, dust puffs,
  stars, music notes, light shafts.

## Camera and edit
- Almost no hard cuts (0–1 per video). The camera **holds ~80 % of the time** and moves in **ease-out bursts**: peak speed
  on the first frame, decaying over 8–10 frames. Every hold creeps in (0.15–0.35 %/frame, 0.6 % on punch words) —
  a perfectly static hold reads as a freeze (`xp frameqa` reports frozen spans ≥ 12 frames).
- Transitions are continuous moves: follow an object (bullet, oil stream, ball) to the next subject, whip pans with
  motion blur, fly-through (window, porthole), or a 6–8 frame crossfade when the place changes.
- Low camera heights; dutch tilts (4–5°) for drama and falls; impact shakes flip sign every frame and decay over 7 frames.
- Every visual reaction lands **0–3 frames before its word**; time everything to the word timings (`build/timeline.json`).

## Post chain (`engine/backends/three/toon3d.js`)
Order matters: **ink → lens blur → bloom → neutral tone map → grade**. Ink must be its own pass *before* the blur or the
blur overwrites it. Every pixel-sized parameter scales with output height / 1920 (stills at half size must match the
final). Film grain exists but stays off: it quadruples the file size and turns to mush on YouTube.

## Sound
Standard mix: voice unchanged, music +3 dB relative to the old default, SFX −6 dB, loudness about −14…−15 LUFS, true peak
≤ −1 dBTP. Synthesized effects (no downloads, no licences): `xp sfxgen list`, `xp sfxgen render creak dur=1.2`.
Lock the picture's timing before making sound: any later timing change means re-placing the sound.

## Look-match loop (use for any "make it look like X" pass)
1. **Measure the reference first**, numbers not adjectives, one topic at a time: motion, depth, textures, characters,
   lighting, outlines, grade.
2. Change **one area at a time** (camera / world / materials / characters / post) so every fix has a single owner.
3. Verify with side-by-side stills against reference frames, ask an independent reviewer to score each area out of 10
   with numbered fixes and frame numbers, apply, repeat (the original needed four rounds).

## Readability traps (check every new prop and shot)
- A swing drawn as **one rope that vanishes behind the kid reads as a hanging**: two ropes to a wide plank.
- Props closer than ~2 m to the lens become huge cut-off blobs; a foreground bush cut by the frame edge reads as a
  green ball. A foreground prop must be recognisable or gone.
- Flags: use period-correct ones (red + yellow star reads as Vietnam's).
- Painted signs lit by a side sun go grey-blue: give the sign face an unlit material.
- Golden rim light as an offset outer copy turns every hat into a picture frame: inner rim only.
- Rails at chest height crossing characters: put the lens ~2.5 m up so they cross legs, not torsos.
- Cameras end up inside houses: cull anything blocking any camera ray.

## Rendering notes for mega-shot
- Start with `xp new <name> --template cartoon3d` (no downloads: a painted 3D world, `toonPost` ink, a bean-head card that walks and changes face). `toonPost` replaces `post()`; set `obj.layers.set(NOINK)` on sky, sprites and character cards.
- `toon3d.js` ships the ink pass and a *starter* bean figure (`beanCard`: 5 faces, walk, arms). The reference's full character kit (14 expressions, outfits, crowds) and its custom lens blur are not ported: DoF uses mega-shot's `BokehPass` (`toonPost(C, { dof: { focus: 6 } })`).
- Characters: bean figures drawn on a Canvas 2D texture (`toonCard`) as camera-facing planes, one pool of textures per pose.
- Check rendered frames with `xp preview`, then `xp frameqa out/<video>.mp4`: black/white/frozen/pop frames and colour
  stats per shot.

## 3D figures (shared kit, reused by every video)
One shape grammar for every character, measured from 2D-in-3D history shorts: white sphere head (a little wider than
tall, no nose / ears / neck) with a flat drawn face decal; body A = slim flared pawn robe with two black foot nubs (leads,
officers, scholars); body B = short tunic + thin black stick legs (crew, soldiers, crowds); sleeve-tube arms with white
ball hands; hats, hair and costume details are separate 3D parts on the same rig.
- Build: `blender -b --factory-startup -P engine/backends/blender/figure_kit.py -- engine/backends/three/figure.glb`
  (rig: root, hips, spine, head, upper_arm/forearm/hand .L/.R, thigh/shin .L/.R; parts rigidly skinned; materials named by
  role: skin, face, body, body2, sleeve, legs, shoes, hat, hat2, trim, belt, collar, hair).
- Use: `figure3d.js` → `await figure(C, SAILOR3D({ … }), { h: 1.7 })`, then every frame
  `fig.set({ pose, face, walk, idle: t, seed, yaw, hold, sick, fx }, camera)`. Presets: SAILOR3D, CAPTAIN3D, SURGEON3D,
  ADMIRAL3D, SOLDIER3D, OFFICIAL3D, GENERAL3D. Parts: hats knit / tricorn / bicorne / wig / official / helmet / conical /
  bun; hair short / bun / locks; extras belt, collar (East-Asian robes only), kerchief, epaulettes, buttons, cape.
- Face decal layout (512 px canvas = head width): brows 214 · eyes 258 (±64) · moustache 318 · mouth 350 · goatee 392;
  a full beard frames cheeks and chin and leaves the mouth visible. Never use a beard colour close to the skin colour.
- Poses: idle, walk, point, salute, armsUp, scratch, hold, cross, wave, shrug, sit, lie, talk (gesturing while speaking).
- Figures are world geometry: lit by the scene, cast shadows, outlined by the ink pass in their posed shape (the ink
  normal pass supports skinning). Face them 3/4 to the camera (`yaw` ≈ .3).
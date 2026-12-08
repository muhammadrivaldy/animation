---
name: house-construction-3d-explainer
description: Build 100% procedural 3D house-construction explainer videos with Remotion + React Three Fiber (@remotion/three) + @react-three/drei + three, in a clean cel-shaded, ink-outlined isometric cutaway style on a cream background, with all callouts and narration in conversational Indonesian (Bahasa Indonesia). Use whenever the user asks for an animated/3D video, Reel, TikTok, Short, or explainer about how a house or building is constructed, or about any construction element. That includes galian, lantai kerja, pondasi (cakar ayam, batu kali, footplat), besi beton/tulangan, sengkang, sloof, kolom (praktis/struktur), dinding bata merah/hebel, plester/acian, pipa air bersih/kotor, septic tank, instalasi listrik/MCB, ring balok, rangka atap baja ringan/kayu, and genteng. Also triggers on "video animasi konstruksi rumah", "animasi proses bangun rumah", "isometric cutaway house animation", "x-ray rebar animation", or extending an existing Remotion construction explainer. For caritukang.co masalah→solusi videos with VO and the caritukang.co outro, use the caritukang-video skill instead.
---

# House Construction 3D Explainer (Remotion + R3F, Indonesian)

Produces vertical **1080×1920** explainer videos that assemble a house layer by layer:
procedural geometry only, toon shading with hard ink edges, an isometric orthographic camera,
accent colour only on the step being explained, and **Indonesian** labels and narration.

Every template in `templates/` was type-checked and rendered to stills with
`remotion@4.0.x`, `@react-three/fiber@9`, `@react-three/drei@10`, `three@0.18x`, and `react@19`.
Use those versions, or newer versions with the same major numbers.

---

## 0. Non-negotiable rules (check every scene against these)

1. **Time comes only from `useCurrentFrame()`**, through `interpolate()`, `spring()`, and `Easing`.
   Never use `useFrame` for animation, `Date.now()`, `performance.now()`, `requestAnimationFrame`,
   `setTimeout`, `useState`/`useEffect` timers, `OrbitControls`, or `Math.random()` at render time.
   For variation, use `random('seed-string')` from `remotion`, or pure math inside `useMemo`.
2. **No external 3D assets.** Do not load GLTF, OBJ, FBX, HDRI, image textures, or 3D fonts
   (`<Text3D>`, troika `<Text>`). Build everything from `BoxGeometry`, `CylinderGeometry`,
   `ExtrudeGeometry(THREE.Shape)`, `TubeGeometry(CatmullRomCurve3)`, and `InstancedMesh`.
3. **No PBR.** Never use `MeshStandardMaterial` or `MeshPhysicalMaterial`. Every solid uses `<ToonMaterial>`
   (`MeshToonMaterial` with a stepped `DataTexture` gradient map and `NearestFilter`).
4. **Every mesh gets ink.** Hard-edged parts (slabs, walls, bricks, beams, columns) use
   `<Edges threshold={15} color="#1E1E1E" />`. Curved parts (pipes, rebar, conduits) use
   `<Outlines thickness={0.03} color="#1E1E1E" />`. `ConstructionPart` adds these automatically.
5. **80/20 colour discipline.** Resting parts use muted `PALETTE` colours. `ACCENT` colours appear
   only on the parts, flows, and callouts of the step currently being explained, and fade back afterward.
6. **Cumulative scene.** Earlier phases stay mounted and visible. Do not wrap phases in a
   `<Sequence>` that unmounts them. Each phase receives absolute frame numbers from a central `timeline.ts`.
7. **All on-screen text is natural Indonesian.** Write it the way a friendly *mandor* or
   architect would explain it to a homeowner: short, concrete, no stiff textbook language.
8. **1 world unit = 1 metre.** Use realistic dimensions (§5). Thin elements may be exaggerated
   up to 2× for legibility. Say so in a code comment when you do.

---

## 1. Tech stack and video spec

| Item | Value |
|---|---|
| Framework | `remotion`, `@remotion/cli`, `@remotion/three`, `@react-three/fiber`, `@react-three/drei`, `three`, `@types/three` |
| Size | **1080×1920** (9:16 Reels/TikTok/Shorts) |
| FPS | **60** for final renders, **30** for quick drafts. Durations live in seconds in `timeline.ts`, so switching fps is a one-line change. |
| Output | H.264 MP4 through Remotion's deterministic frame renderer |
| Length | 30–60 s (1800–3600 frames at 60 fps) |

**Set up a new project** if no Remotion project exists yet:

```bash
npx create-video@latest --blank
```

```bash
npm i @remotion/three @react-three/fiber @react-three/drei three && npm i -D @types/three
```

> Every `@remotion/*` package must be **exactly** the same version as `remotion`.
> Pin `@remotion/three` to the version in `package.json`.

**`remotion.config.ts`**:

```ts
import {Config} from '@remotion/cli/config';
Config.setChromiumOpenGlRenderer('angle'); // GPU WebGL in headless Chrome
```

**Render commands:**

```bash
npx remotion still src/index.ts HouseExplainer out/check.png --frame=600 --scale=0.5
```

```bash
npx remotion render src/index.ts HouseExplainer out/rumah.mp4 --codec=h264 --crf=18
```

If rendering fails with `Error creating WebGL context` (no GPU, CI, or a headless Linux box),
add `--gl=swangle` for software WebGL. It is slower but gives identical output.

---

## 2. Project structure

```
src/
  index.ts                     registerRoot(Root)
  Root.tsx                     <Composition id="HouseExplainer" width={1080} height={1920} fps={FPS} …/>
  timeline.ts                  FPS, s(), PHASES, CAMERA keys: the single source of timing
  script.ts                    Indonesian titles, callouts, narration per phase
  components/
    materials/
      ToonMaterial.tsx         ← templates/ToonMaterial.tsx (PALETTE, ACCENT, INK, useXRay, useSectionCut)
    construction/
      ConstructionPart.tsx     ← templates/ConstructionPart.tsx (+ InstancedConstructionParts, layouts)
      ProceduralRecipes.tsx    ← templates/ProceduralRecipes.tsx (sengkang, C-channel, CakarAyam)
      …                        your own parts: Sloof.tsx, KolomPraktis.tsx, RangkaAtap.tsx, PipaAir.tsx
    stage/
      IsometricStage.tsx       ← templates/IsometricStage.tsx (ThreeCanvas, camera, lights, useScreenPoint)
    overlays/
      Callout.tsx              ← templates/Callout.tsx (2D label tracking a 3D anchor)
      StepBadge.tsx            ← templates/StepBadge.tsx
      FlowLine.tsx             ← templates/FlowLine.tsx (3D dashed flow + beads)
  scenes/
    HouseExplainer.tsx         composes the stage, all phases, and the overlay
    phases/
      01_ExcavationAndFoundation.tsx
      02_RebarAndSloof.tsx
      03_ColumnsAndWalls.tsx
      04_MEP_PlumbingElectrical.tsx
      05_RingBeamAndRoof.tsx
```

Phase files may start with digits, but the components they export must not
(for example `export const ExcavationAndFoundation`).

Copy the templates first and fix nothing in them unless needed. They already import each other
using the paths shown above.

---

## 3. Visual system

### Stage and camera
- Background **`#F7F6F2`**, set on both the CSS `AbsoluteFill` and the scene `<color attach="background">`.
- `<IsometricStage camera={[…keyframes]}>` uses drei `<OrthographicCamera makeDefault>`.
  The default position is `[20, 20, 20]`, which is the true isometric diagonal. Keep `position − target`
  on that diagonal (`[d, d, d]`) for a true isometric view. Pan by moving `target` and `position` together.
- `zoom` is pixels per metre. A typical 6×9 m house at 1080 px wide needs a zoom of about **55–75**.
  Close-ups on a cakar ayam or a pipe joint need **200–400**.
- Camera keyframes ease with `Easing.inOut(Easing.cubic)` per segment. Hold for at least 1 s on
  every explanation; move between steps over 0.8–1.5 s.
- The canvas uses `flat` (NoToneMapping), so hex colours render exactly. `gl.localClippingEnabled` is on.

### Toon shading and ink
- `<ToonMaterial color=… />` has 3 hard bands. `StudioLights` places the key light at `[-10, 16, 6]`,
  so top faces are brightest, +Z faces are mid-tone, and +X faces are darkest. Every box reads as a crisp
  three-tone isometric block. Do not add point lights or spotlights.
- Shadows are cel-hard (`shadows="percentage"`). `<ShadowGround>` is a transparent shadow-catcher,
  so the cream stage stays clean. Raise `shadowExtent` when the footprint is larger than about 24 m.
- `<Edges>` line width is 2 px at 1080 px wide. `<Outlines>` thickness is 0.03 for pipes. Use
  0.005–0.012 for thin instanced items (rebar, bricks), because thickness is in world units.
- drei `<Edges>` **cannot instance**. `InstancedConstructionParts` therefore uses `<Outlines>`, which
  shares `instanceMatrix`. For fewer than about 40 repeats that need crisp hard edges, map plain
  `ConstructionPart`s instead.

### Palette

| Token | Hex | Use |
|---|---|---|
| `PALETTE.background` | `#F7F6F2` | stage |
| `PALETTE.concrete` | `#D6D5D0` | beton, lantai kerja, pondasi, sloof, kolom, ring balok |
| `PALETTE.brick` | `#C86D51` | bata merah |
| `PALETTE.hebel` | `#EAE6DF` | bata ringan / hebel |
| `PALETTE.timber` | `#D4A373` | kayu, bekisting, kusen |
| `PALETTE.plaster` | `#EFECE6` | plester & acian |
| `PALETTE.soil` | `#CFC3AE` | tanah galian (muted) |
| `PALETTE.steel` | `#9AA0A6` | besi / baja ringan at rest |
| `ACCENT.active` | `#FF6B00` | the part being explained, stress, load (*beban*) |
| `ACCENT.highlight` | `#FFD166` | callout dots, secondary emphasis |
| `ACCENT.water` | `#00B4D8` | air bersih, airflow (*sirkulasi udara*) |
| `ACCENT.waste` | `#EF476F` | air kotor, kabel listrik / MCB |
| `INK` | `#1E1E1E` | edges, outlines, leader lines, text |

Apply accents through `ConstructionPart highlight={{from, to, color}}`, which blends base → accent
→ base. Do not set an accent as the base `color` of a part that stays on screen.

---

## 4. Storytelling patterns

### Phased layer assembly
- Each phase component takes absolute frames from `PHASES.x` and lays its parts in **build order**
  with `appearAt`, `index`, and `stagger`, the order a real crew works.
- Entrances: `drop` for precast or placed items (bata, hebel, rangka, pipa); `grow` for anything
  poured or erected upward (lantai kerja, cor pondasi, kolom, dinding); `pop` for fittings, sengkang,
  and markers.
- Brick or hebel walls: use `brickWallLayout()` with `stagger={1}` so courses build bottom-up.

### X-ray and section cutaways (to reveal hidden structure)
- **X-ray:** `const shell = useXRay(from, to)` fades to `0.2` (`transparent`, `depthWrite:false`).
  Pass `opacity={shell}` to the concrete or wall shell, and highlight the inner steel or pipes in the
  same window. `ConstructionPart` also fades the ink to about 35%, so the ghost still reads as a drawing.
- **Section cut:** `const cut = useSectionCut({from, to, normal, start, end})`. Pass
  `clippingPlanes={[cut]}` to the parts being sliced, which become double-sided automatically.
  `normal` points toward the half that is **kept**.
- Use one cutaway technique per step. Always restore the shell (opacity back to 1, or the plane
  swept back) before the next phase, unless the next phase continues the reveal.

### Flow and load indicators (`<FlowLine>`, inside the 3D scene)
- Load path (*distribusi beban*): `ACCENT.active`, from atap → ring balok → kolom → sloof → pondasi
  → tanah, with `beads={3}`.
- Clean water (*air bersih*): `ACCENT.water`, from tandon/PDAM → kran.
- Wastewater (*air kotor*): `ACCENT.waste`, from kloset/floor drain → septic tank/resapan.
- Electrical (*jalur kabel*): `ACCENT.waste`, from MCB/panel → saklar → lampu/stopkontak, with no beads.
- Lines draw on over 30 frames, the dashes march with `dashOffset = -(frame - from) * speed`, and the
  line fades over the last 15 frames.

### Callout labels (`<Callout>` and `<StepBadge>` in the `overlay` prop)
- Use **2D overlays** projected from 3D anchors with `useScreenPoint()`. They are pixel-crisp and fully
  deterministic. Avoid drei `<Html>` for labels: it renders through a separate async React root and
  was verified to be missing from rendered frames.
- One `StepBadge` per phase, at the top. Keep at most **2 callouts** on screen at a time.
  Titles should be 2–4 words, and the subtitle one short fact (a dimension, material, or function).
- **Safe zones** at 1080×1920: keep text out of the top 220 px, the bottom 420 px (captions and UI),
  and the right 140 px (Reels buttons). `Callout side="auto"` points the card toward the centre.
- Narration subtitles, if used, go in a bottom band at y ≈ 1350–1480 px: white rounded card,
  36–40 px, maximum 2 lines.

---

## 5. Indonesian domain reference (typical 1-storey house)

| Phase component | Step badge (ID) | Key parts & typical size | Accent focus |
|---|---|---|---|
| `01_ExcavationAndFoundation` | **1. Galian & Lantai Kerja** | galian ±80–100 cm deep; urugan pasir 5–10 cm; lantai kerja (beton B0) 5 cm | `active` on lantai kerja |
| | **2. Pondasi Cakar Ayam** | telapak 60–100 cm square, 20–25 cm thick; anyaman besi D10–D13 @15 cm; kolom pedestal 20×20; alternative: pondasi batu kali menerus (trapesium 25/60 cm, 60–80 cm tall) | X-ray shell, `active` on besi |
| `02_RebarAndSloof` | **3. Balok Sloof** | 15×20 cm; 4D10–4D12; sengkang Ø8 @15 cm; ties all pondasi together | `active` on sloof, load `FlowLine` |
| `03_ColumnsAndWalls` | **4. Kolom Praktis & Dinding Hebel** | kolom praktis 11×11–13×13 cm every ±3 m / at wall junctions & openings; hebel 60×20×10 cm (or bata merah ±20×10×5 cm); kolom struktur 15×15–20×20 | `active` on kolom, `highlight` on wall courses |
| `04_MEP_PlumbingElectrical` | **5. Instalasi Pipa Air & Listrik** | PVC air bersih ½"–¾" (Ø ≈ 2.2–2.7 cm); air kotor 3"–4" (Ø ≈ 9–11 cm); conduit listrik Ø20 mm; MCB box; septic tank | X-ray walls; `water` / `waste` flows |
| `05_RingBeamAndRoof` | **6. Ring Balok & Rangka Atap Baja Ringan** | ring balok 15×20 cm; kuda-kuda baja ringan C75 (≈75×35 mm); reng 30–35 mm @ ±25–33 cm (per genteng) | `active` on ring balok, load path from roof |

Useful vocabulary for labels: *tulangan / besi beton, sengkang, stek kolom, bekisting, cor, adukan,
plesteran, acian, kusen, lintel/balok latei, rembesan, kemiringan pipa (±1–2%), bak kontrol,
resapan, MCB, grounding, kuda-kuda, gording, reng, nok, listplang*.

Treat dimensions as *typical* values and describe them that way in narration ("biasanya", "sekitar").
They are not engineering advice.

---

## 6. Workflow (follow in order every time this skill is used)

1. **Clarify scope briefly:** which phases, target length, house type (pondasi cakar ayam or batu kali,
   hebel or bata merah, roof type). If the user doesn't say, default to the six steps in §5, about 54 s.
2. **Write the timed scene breakdown first** (§7 format): frames at 60 fps, Indonesian step badge,
   callouts, narration line, camera move, accent and cutaway. Show it to the user, then save it as
   `src/timeline.ts` and `src/script.ts`.
3. **Scaffold** (§1–2). Copy every file from `templates/` to the paths given in each file's header.
4. **Build each phase procedurally** with `ConstructionPart` / `InstancedConstructionParts`, using
   real dimensions (§5) and build order. Compute layouts in `useMemo` from pure math.
5. **Add storytelling:** `highlight` windows, `useXRay` / `useSectionCut`, `FlowLine`s,
   camera keyframes, then the `StepBadge` and `Callout` overlays from `script.ts`.
6. **Verify visually.** Render `remotion still` at `--scale=0.5` for the middle of every phase plus
   each cutaway and flow peak. Read the PNGs and check: ink present, accent only on the active step,
   text inside safe zones, nothing clipped by the camera, callout dots on their anchors.
7. **Render** a 30 fps draft if asked, then the final 60 fps MP4. Report the output path and duration.

---

## 7. Scene breakdown format (example, 60 fps, 3240 frames ≈ 54 s)

| # | Frames | Badge / callouts (ID) | Narasi (ID) | Camera | Accent / cutaway |
|---|---|---|---|---|---|
| 0 | 0–180 | *(title)* "Bangun Rumah dari Nol" | "Pernah penasaran gimana rumah dibangun dari nol? Yuk, kita bedah lapis demi lapis!" | wide, zoom 55 | none |
| 1 | 180–600 | **1. Galian & Lantai Kerja** · "Lantai Kerja — beton tipis ±5 cm" | "Semua dimulai dari galian tanah. Dasarnya diratakan, lalu dicor tipis sekitar 5 cm. Namanya lantai kerja, biar pondasi nggak langsung kena tanah." | push in to a corner, zoom 120 | `active` on lantai kerja |
| 2 | 600–1080 | **2. Pondasi Cakar Ayam** · "Anyaman Besi — D13 jarak 15 cm" · "Stek Kolom" | "Di setiap titik kolom ada pondasi cakar ayam. Di dalam betonnya ada anyaman besi, inilah yang bikin pondasi kuat menahan beban." | close-up, zoom 320 | X-ray 0.2 on shell, `active` on besi |
| 3 | 1080–1500 | **3. Balok Sloof** · "Sloof 15×20 cm" | "Lalu semua pondasi diikat balok sloof, supaya beban rumah rata dan nggak turun sebelah." | pull back, zoom 70 | `active` on sloof, `FlowLine` load to pondasi |
| 4 | 1500–2040 | **4. Kolom Praktis & Dinding Hebel** · "Kolom Praktis tiap ±3 m" · "Hebel 60×20×10 cm" | "Kolom praktis berdiri di sudut dan tiap sekitar 3 meter. Dinding hebel dipasang di antaranya: ringan, rapi, dan cepat." | slow orbit via target pan | `active` on kolom, walls stagger in |
| 5 | 2040–2520 | **5. Instalasi Pipa Air & Listrik** · "Pipa Air Bersih" · "Pipa Air Kotor → Septic Tank" · "Jalur Kabel → MCB" | "Sebelum diplester, pipa air bersih, pipa air kotor, dan jalur kabel listrik ditanam dulu di dalam dinding." | zoom 140 on a wet wall | X-ray walls, `water` and `waste` flows |
| 6 | 2520–3000 | **6. Ring Balok & Rangka Atap Baja Ringan** · "Ring Balok mengunci dinding" · "Kuda-kuda C75" | "Ring balok mengunci bagian atas dinding, lalu rangka atap baja ringan dipasang di atasnya." | pull back, zoom 60 | `active` on ring balok → rangka; load path roof → tanah |
| 7 | 3000–3240 | *(outro)* "Kuat dari yang Nggak Kelihatan" | "Rumah yang kuat itu dimulai dari bagian yang nggak kelihatan. Simpan video ini buat referensi bangun rumahmu!" | slow wide hero | all accents off |

---

## 8. Code recipes

### `timeline.ts`: single source of timing

```ts
export const FPS = 60; // 30 for drafts: everything below scales automatically
export const s = (sec: number) => Math.round(sec * FPS);

export const PHASES = {
  intro:      {from: s(0),  to: s(3)},
  galian:     {from: s(3),  to: s(10)},
  cakarAyam:  {from: s(10), to: s(18)},
  sloof:      {from: s(18), to: s(25)},
  dinding:    {from: s(25), to: s(34)},
  mep:        {from: s(34), to: s(42)},
  atap:       {from: s(42), to: s(50)},
  outro:      {from: s(50), to: s(54)},
} as const;
export const DURATION = PHASES.outro.to;

export const CAMERA = [
  {frame: 0,                     position: [20, 20, 20] as [number, number, number], target: [0, 0, 0] as [number, number, number], zoom: 55},
  {frame: PHASES.galian.from + s(1),    zoom: 120, target: [2, 0, 2] as [number, number, number], position: [22, 20, 22] as [number, number, number]},
  {frame: PHASES.cakarAyam.from + s(1), zoom: 320, target: [3, 0.4, 3] as [number, number, number], position: [23, 20.4, 23] as [number, number, number]},
  {frame: PHASES.sloof.from + s(1),     zoom: 70,  target: [0, 0.3, 0] as [number, number, number], position: [20, 20.3, 20] as [number, number, number]},
  // …
];
```

### Composition

```tsx
// scenes/HouseExplainer.tsx
export const HouseExplainer: React.FC = () => (
  <IsometricStage
    camera={CAMERA}
    shadowExtent={14}
    overlay={
      <>
        <StepBadge step={1} title="Galian & Lantai Kerja" from={PHASES.galian.from} to={PHASES.galian.to} />
        <Callout at={[2, 0.05, 2]} title="Lantai Kerja" sub="Beton tipis ±5 cm" from={PHASES.galian.from + s(2)} to={PHASES.galian.to - s(0.5)} />
        {/* … one block per phase, text from script.ts … */}
      </>
    }
  >
    {/* All phases stay mounted: the house accumulates. */}
    <ExcavationAndFoundation p={PHASES} />
    <RebarAndSloof p={PHASES} />
    <ColumnsAndWalls p={PHASES} />
    <MEPPlumbingElectrical p={PHASES} />
    <RingBeamAndRoof p={PHASES} />
  </IsometricStage>
);

// Root.tsx
<Composition id="HouseExplainer" component={HouseExplainer} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
```

### Part patterns

```tsx
// Box part (poured → grow), highlighted while its step is explained
<ConstructionPart size={[6, 0.05, 9]} position={[0, 0.025, 0]} entrance="grow"
  appearAt={p.galian.from + s(1)} highlight={{from: p.galian.from + s(2), to: p.galian.to}} />

// Sloof segment run in build order
{sloofSegments.map((seg, i) => (
  <ConstructionPart key={i} size={seg.size} position={seg.pos} appearAt={p.sloof.from + s(0.5)} index={i} stagger={6}
    highlight={{from: p.sloof.from + s(1), to: p.sloof.to}} />
))}

// Curved pipe: TubeGeometry along CatmullRomCurve3, ink via Outlines
const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v)), false, 'catmullrom', 0.05), []);
<ConstructionPart outline="outlines" color={PALETTE.plaster} appearAt={p.mep.from + s(1)} entrance="pop"
  highlight={{from: p.mep.from + s(1.5), to: p.mep.to, color: ACCENT.water}}>
  <tubeGeometry args={[curve, 64, 0.03, 12, false]} />
</ConstructionPart>

// Hebel wall, course by course, X-rayed during MEP
const hebel = useMemo(() => brickWallLayout({length: 3, height: 2.8, brick: [0.6, 0.2, 0.1], origin: [-1.5, 0.2, 0]}), []);
const wallShell = useXRay(p.mep.from, p.mep.to);
<InstancedConstructionParts instances={hebel} size={[0.6, 0.2, 0.1]} color={PALETTE.hebel}
  appearAt={p.dinding.from + s(1.5)} stagger={2} opacity={wallShell} />

// Roof truss member: C-channel ExtrudeGeometry (see ProceduralRecipes.cChannelGeometry)
const c75 = useMemo(() => cChannelGeometry(4.2), []);
<ConstructionPart color={PALETTE.steel} rotation={[0, 0, Math.PI / 6]} position={[0, 3.6, 0]} appearAt={p.atap.from + s(1)}>
  <primitive object={c75} attach="geometry" />
</ConstructionPart>
```

`ProceduralRecipes.tsx` contains a complete, verified `<CakarAyam at appearAt xrayFrom xrayTo>`:
X-ray footing and pedestal, a 5×5 rebar mesh, 4 starter bars, and 6 stirrups,
all staggered and highlighted. Use it as the reference pattern for other composite parts.

---

## 9. QA checklist before delivering

- [ ] `grep -rn "useFrame\|Math.random\|Date.now\|MeshStandardMaterial\|useLoader\|GLTF" src/` returns nothing (except drei internals).
- [ ] `npx tsc --noEmit` passes.
- [ ] Stills at each phase midpoint show: cream background, 3-tone faces, dark ink on every part, accent only on the active step.
- [ ] Every cutaway restores the shell. No part disappears unintentionally between phases.
- [ ] All text is Indonesian, inside safe zones, and at most 2 callouts are on screen at once.
- [ ] Final render is 1080×1920 at 60 fps H.264, with duration matching `timeline.ts`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Error creating WebGL context` | `--gl=angle`; if there is no GPU, `--gl=swangle` |
| Colours look washed out or too contrasty | Make sure `flat` is still on `ThreeCanvas`. Don't add `toneMapping`. |
| Edges flicker or z-fight | `ToonMaterial` already uses `polygonOffset`. Avoid coplanar faces: offset by 0.001 m. |
| Instanced items have no edges | Expected. Use `<Outlines>` (the default) or individual `ConstructionPart`s. |
| Section cut shows nothing | Check the `normal` direction and the `start`/`end` range in world metres. Clipping is already enabled by the stage. |
| Callout dot not on anchor | Overlay must be inside `IsometricStage overlay` (it reads the camera keyframes from context). |
| Shadows cut off | Increase `shadowExtent` on `IsometricStage`. |
| Part visible before its entrance | Its `appearAt` is earlier than its parent's. The entrance hides parts only while `frame < appearAt + index*stagger`. |

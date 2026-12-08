/**
 * ProceduralRecipes.tsx — verified procedural geometry recipes: sengkang (stirrup) TubeGeometry loop, baja ringan C-channel ExtrudeGeometry, and a complete <CakarAyam> (telapak + kolom pedestal X-ray shell, anyaman besi, stek, sengkang) built from ConstructionPart.
 * Copy to: src/components/construction/ProceduralRecipes.tsx
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ConstructionPart, InstancedConstructionParts, linearArray, type Vec3} from './ConstructionPart';
import {ACCENT, PALETTE, useXRay} from '../materials/ToonMaterial';

/** Rounded-rectangle closed loop — a sengkang (stirrup) — as a TubeGeometry. */
export const stirrupGeometry = (w: number, d: number, bar = 0.008, r = 0.02) => {
  const hw = w / 2 - r, hd = d / 2 - r;
  const pts: THREE.Vector3[] = [];
  const corners: [number, number, number][] = [[hw, hd, 0], [-hw, hd, Math.PI / 2], [-hw, -hd, Math.PI], [hw, -hd, -Math.PI / 2]];
  for (const [cx, cz, a0] of corners)
    for (let i = 0; i <= 4; i++) {
      const a = a0 + (i / 4) * (Math.PI / 2);
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r));
    }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 48, bar, 6, true);
};

/** Pondasi cakar ayam: telapak + anyaman besi + stek kolom + sengkang. */
export const CakarAyam: React.FC<{at: Vec3; appearAt: number; xrayFrom: number; xrayTo: number}> = ({at, appearAt, xrayFrom, xrayTo}) => {
  const shell = useXRay(xrayFrom, xrayTo);
  const [x, y, z] = at;
  const mesh = useMemo(() => {
    const out: {position: Vec3; rotation: Vec3}[] = [];
    for (let i = 0; i < 5; i++) {
      const o = -0.3 + i * 0.15;
      out.push({position: [x + o, y + 0.06, z], rotation: [Math.PI / 2, 0, 0]});
      out.push({position: [x, y + 0.08, z + o], rotation: [0, 0, Math.PI / 2]});
    }
    return out;
  }, [x, y, z]);
  const stirrups = useMemo(() => linearArray([x, y + 0.35, z], [x, y + 1.0, z], 6), [x, y, z]);
  const stirrupGeo = useMemo(() => stirrupGeometry(0.16, 0.16), []);
  const barGeo = useMemo(() => new THREE.CylinderGeometry(0.008, 0.008, 0.7, 6), []);
  const starterGeo = useMemo(() => new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), []);
  const steel = {from: xrayFrom + 20, to: xrayTo - 20, color: ACCENT.active};
  return (
    <group>
      <ConstructionPart size={[0.8, 0.2, 0.8]} position={[x, y + 0.1, z]} appearAt={appearAt} entrance="grow" opacity={shell} />
      <ConstructionPart size={[0.2, 0.9, 0.2]} position={[x, y + 0.65, z]} appearAt={appearAt + 20} entrance="grow" opacity={shell} />
      <InstancedConstructionParts instances={mesh} geometry={barGeo} color={PALETTE.steel} appearAt={appearAt - 40} stagger={2} highlight={steel} outlineThickness={0.006} />
      <InstancedConstructionParts
        instances={[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({position: [x + sx * 0.065, y + 0.6, z + sz * 0.065] as Vec3})))}
        geometry={starterGeo} color={PALETTE.steel} appearAt={appearAt - 25} stagger={3} highlight={steel} outlineThickness={0.006} />
      <InstancedConstructionParts instances={stirrups} geometry={stirrupGeo} color={PALETTE.steel} appearAt={appearAt - 15} stagger={2} entrance="pop" highlight={steel} outlineThickness={0.005} />
    </group>
  );
};

/** C-channel (baja ringan C75) profile, extruded along Z. */
export const cChannelGeometry = (length: number, h = 0.075, w = 0.035, t = 0.004, lip = 0.01) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, lip); s.lineTo(w - t, lip); s.lineTo(w - t, t);
  s.lineTo(t, t); s.lineTo(t, h - t); s.lineTo(w - t, h - t); s.lineTo(w - t, h - lip); s.lineTo(w, h - lip);
  s.lineTo(w, h); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: length, bevelEnabled: false});
  g.translate(-w / 2, -h / 2, -length / 2);
  return g;
};


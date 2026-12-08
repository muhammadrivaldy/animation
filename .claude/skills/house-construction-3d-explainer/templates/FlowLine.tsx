/**
 * FlowLine.tsx — animated dashed flow indicator + optional flowing beads along a CatmullRomCurve3 (distribusi beban, aliran air bersih/kotor, jalur kabel). Lives INSIDE the 3D scene.
 * Copy to: src/components/overlays/FlowLine.tsx
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {interpolate, useCurrentFrame} from 'remotion';

type Vec3 = [number, number, number];

/**
 * Dashed flow indicator along a CatmullRom path: draws on, then the dashes
 * march (dashOffset driven by frame), then fades out. Water / load / cable.
 */
export const FlowLine: React.FC<{
  points: Vec3[];
  color: string;
  from: number;
  to: number;
  drawFrames?: number;
  speed?: number; // world units per frame the dashes travel
  lineWidth?: number;
  beads?: number; // flowing spheres along the path (0 = none)
}> = ({points, color, from, to, drawFrames = 30, speed = 0.02, lineWidth = 5, beads = 0}) => {
  const frame = useCurrentFrame();
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'),
    [points],
  );
  const samples = useMemo(() => curve.getSpacedPoints(96), [curve]);
  if (frame < from || frame > to) return null;

  const reveal = interpolate(frame, [from, from + drawFrames], [0, 1], {extrapolateRight: 'clamp'});
  const fade = interpolate(frame, [to - 15, to], [1, 0], {extrapolateLeft: 'clamp'});
  const shown = samples.slice(0, Math.max(2, Math.ceil(reveal * samples.length)));
  const length = curve.getLength();
  const travel = ((frame - from) * speed) / length;

  return (
    <group>
      <Line
        points={shown}
        color={color}
        lineWidth={lineWidth}
        dashed
        dashSize={0.18}
        gapSize={0.12}
        dashOffset={-(frame - from) * speed}
        transparent
        opacity={fade}
        depthTest={false}
        renderOrder={10}
      />
      {Array.from({length: beads}, (_, i) => {
        const t = (travel + i / beads) % 1;
        if (t > reveal) return null;
        const p = curve.getPointAt(t);
        return (
          <mesh key={i} position={p} renderOrder={11}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color={color} transparent opacity={fade} depthTest={false} />
          </mesh>
        );
      })}
    </group>
  );
};

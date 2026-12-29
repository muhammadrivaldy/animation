/** Sky over the desa: haze at eye level, blue higher up, a few soft clouds, Gunung Merapi and Merbabu far to the north-west,
 *  and the fields that run on beyond the modelled land. */
import React, {useMemo} from 'react';
import * as THREE from 'three';

export const HAZE = '#DFE6DE';
const DOME = /* glsl */ `
varying vec3 vDir;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * n(p); p = p * 2.03 + 17.3; a *= 0.5; } return s; }
void main() {
	vec3 d = normalize(vDir);
	float up = max(d.y, 0.0);
	vec3 c = mix(vec3(0.875, 0.902, 0.87), vec3(0.66, 0.815, 0.885), smoothstep(0.0, 0.2, up));
	c = mix(c, vec3(0.36, 0.62, 0.8), smoothstep(0.12, 0.75, up));
	vec2 q = d.xz / (d.y + 0.22) * 1.7;
	float cloud = smoothstep(0.52, 0.74, fbm(q + 3.0)) * smoothstep(0.03, 0.2, d.y);
	float lit = fbm(q * 1.02 + vec2(2.9, 3.06));
	c = mix(c, mix(vec3(0.97, 0.965, 0.94), vec3(0.8, 0.85, 0.88), smoothstep(0.45, 0.8, lit)), cloud * 0.8);
	gl_FragColor = vec4(c, 1.0);
}`;
/** Outline of a volcano: steep near the top, flattening to the foot. */
const gunung = (h: number, w: number, notch: number) => {
	const s = new THREE.Shape();
	s.moveTo(-w, -40);
	for (let i = 0; i <= 80; i++) {
		const x = -1 + i / 40;
		const y = Math.pow(1 - Math.abs(x), 2.1) * (1 - 0.05 * Math.exp(-(((x - notch) / 0.025) ** 2))) + 0.006 * Math.sin(x * 37) * (1 - Math.abs(x));
		s.lineTo(x * w, Math.min(y, 0.93 + 0.02 * Math.sin(x * 160)) * h);
	}
	s.lineTo(w, -40);
	return new THREE.ShapeGeometry(s);
};
/** Fields and hamlets to the horizon, only painted. */
const jauhSekali = () => {
	const m = new THREE.MeshBasicMaterial({color: '#FFFFFF'});
	m.onBeforeCompile = (s) => {
		s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xz;');
		s.fragmentShader = s.fragmentShader
			.replace('#include <common>', `#include <common>
varying vec2 vAt;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`)
			.replace('#include <color_fragment>', `
	vec2 q = vAt + vec2(0.0, 9.0 * sin(vAt.x / 71.0) + 4.0 * sin(vAt.x / 29.0));
	float row = floor(q.y / 10.5);
	vec2 c = vec2(q.x / (22.0 + 16.0 * h1(vec2(row, 3.0))) + h1(vec2(row, 7.0)) * 9.0, q.y / 10.5);
	vec2 id = floor(c), f = fract(c);
	float k = h1(id);
	vec3 col = k < 0.3 ? vec3(0.17, 0.22, 0.12) : k < 0.72 ? mix(vec3(0.14, 0.27, 0.05), vec3(0.24, 0.38, 0.075), h1(id + 5.0)) : k < 0.93 ? vec3(0.4, 0.33, 0.1) : vec3(0.36, 0.29, 0.16);
	float px = length(fwidth(c));
	vec2 e = min(f, 1.0 - f) * vec2(26.0, 10.5);
	col = mix(vec3(0.17, 0.2, 0.07), col, smoothstep(0.3, 0.7 + px * 10.0, min(e.x, e.y)));
	float grove = smoothstep(0.6, 0.66, n1(vAt / 150.0) * 0.75 + n1(vAt / 23.0) * 0.25);
	col = mix(col, vec3(0.055, 0.105, 0.03) * (0.7 + 0.8 * n1(vAt / 5.0)), grove);
	float roof = step(0.93, h1(floor(vAt / 11.0))) * step(0.4, grove);
	col = mix(col, vec3(0.3, 0.1, 0.05), roof);
	diffuseColor.rgb = col * 1.35;`);
	};
	return m;
};
export const Langit: React.FC = () => {
	const [dome, merapi, merbabu, biru] = useMemo(
		() => [
			new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DOME}),
			gunung(520, 1900, 0.012),
			gunung(400, 1500, -0.05),
			// the foot of a mountain drowns in the haze
			(c: string) => new THREE.ShaderMaterial({uniforms: {c: {value: new THREE.Color(c).convertLinearToSRGB()}}, transparent: true, vertexShader: 'varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; varying float vY; void main() { gl_FragColor = vec4(c, smoothstep(10.0, 330.0, vY) * 0.9); }'}),
		] as const,
		[],
	);
	const sawah = useMemo(jauhSekali, []);
	const [jauh, dekat] = useMemo(() => [biru('#A9C6D2'), biru('#8FB0C0')], [biru]);
	return (
		<>
			<mesh material={dome} renderOrder={-10}><sphereGeometry args={[4600, 48, 32]} /></mesh>
			<mesh geometry={merbabu} position={[-2500, -20, -3400]} rotation={[0, 0.6, 0]} material={jauh} />
			<mesh geometry={merapi} position={[-1300, -20, -3600]} rotation={[0, 0.35, 0]} material={dekat} />
			<mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[330, 4500, 128, 1]} /><primitive object={sawah} attach="material" /></mesh>
		</>
	);
};

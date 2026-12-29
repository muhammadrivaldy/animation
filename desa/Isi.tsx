/** Places every model of SUSUNAN: big things one by one, small repeated ones as instances near the camera. */
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {Aset, sejauh} from './Aset';
import {useBahan, type Warna} from './bahan';
import {hasModel, useModel} from './model';
import {SUSUNAN, type Taruh} from './susunan';

type V3 = [number, number, number];
const rad = Math.PI / 180;
const Y = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3();

const Banyak: React.FC<{nama: string; warna?: Warna; hanya?: string[]; buang?: string[]; list: Taruh[]; ink: boolean; tingkat: number}> = ({nama, warna, hanya, buang, list, ink, tingkat}) => {
	const model = useModel(nama);
	const mats = useBahan({warna});
	const key = list.map((t) => `${t.x.toFixed(2)},${t.z.toFixed(2)}`).join('|');
	const meshes = useMemo(() => {
		const [m, q, p, s] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
		return Object.entries(model).filter(([g]) => (!hanya || hanya.includes(g)) && !buang?.includes(g)).flatMap(([, geo]) =>
			(ink ? [mats.body, mats.ink] : [mats.body]).map((mat, k) => {
				const mesh = new THREE.InstancedMesh(sejauh(geo, tingkat), mat, list.length);
				list.forEach((t, i) => mesh.setMatrixAt(i, m.compose(p.set(t.x, t.y ?? 0, t.z), q.setFromAxisAngle(Y, t.rot * rad), s.setScalar(t.s ?? 1).multiply(V.set(t.sx ?? 1, t.sy ?? 1, 1)))));
				mesh.computeBoundingSphere();
				mesh.castShadow = mesh.receiveShadow = k === 0;
				mesh.customDepthMaterial = mats.shadow;
				return mesh;
			}),
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [model, mats, key, ink, buang, tingkat]);
	useEffect(() => () => meshes.forEach((m) => m.dispose()), [meshes]);
	return (
		<>
			{meshes.map((m) => (
				<primitive key={m.uuid} object={m} dispose={null} />
			))}
		</>
	);
};

const ATAP = ['atap', 'plafon', 'rangka'];
/** Ink fades out of sight long before the thing itself does. */
const INK_TO = 90;
/** `atap` false takes roofs and ceilings off; `hemat` is for slow computers: no ink, nothing indoors. */
export const Isi: React.FC<{eye: V3; atap?: boolean; hemat?: boolean}> = ({eye, atap = true, hemat = false}) => {
	const buang = atap ? undefined : ATAP;
	const near = SUSUNAN.filter((t) => hasModel(t.nama)).map((t) => ({t, d: Math.hypot(t.x - eye[0], (t.y ?? 0) - eye[1], t.z - eye[2])})).filter(({t, d}) => d < (t.jauh ?? Infinity));
	const groups = new Map<string, Taruh[]>();
	const alone: {t: Taruh; d: number; ink: boolean}[] = [];
	for (const {t, d} of near) {
		if ((t.jauh && t.jauh <= 200) || t.ringan) {
			const light = t.ringan !== undefined && (hemat || d > t.ringan);
			const nama = light ? `${t.nama}-jauh` : t.nama;
			// in blocks of 60 m, so what is behind the camera is skipped
			const key = `${nama}#${Math.floor(t.x / 60)}_${Math.floor(t.z / 60)}#${JSON.stringify(t.warna ?? {})}${t.hanya ?? ''}#${d < 30 ? 0 : d < 110 ? 1 : 2}#${!light && !hemat && d < Math.min(INK_TO, (t.jauh ?? 999) * 0.6)}`;
			groups.set(key, [...(groups.get(key) ?? []), light ? {...t, nama} : t]);
		} else alone.push({t, d, ink: !hemat && d < INK_TO + 40});
	}
	return (
		<>
			{alone.map(({t, d, ink}) => (
				<group key={`${t.nama}${t.x}${t.z}`} position={[t.x, t.y ?? 0, t.z]} rotation={[0, t.rot * rad, 0]} scale={[(t.s ?? 1) * (t.sx ?? 1), (t.s ?? 1) * (t.sy ?? 1), t.s ?? 1]}>
					<Aset nama={t.nama} warna={t.warna} hanya={t.hanya} ink={ink} buang={buang} tingkat={d < 70 ? 0 : d < 165 ? 1 : 2} dalam={!hemat && d < (atap ? 75 : 170)} />
				</group>
			))}
			{[...groups].map(([key, list]) => (
				<Banyak key={key} nama={list[0].nama} warna={list[0].warna} hanya={list[0].hanya} buang={buang} list={list} ink={key.endsWith('true')} tingkat={Number(key.slice(0, key.lastIndexOf('#')).slice(-1))} />
			))}
		</>
	);
};

/** Shows a model of the desa: whole by default, `potong` cuts it open, `buang` leaves groups out (e.g. the roof). */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {type Potong, useBahan, type Warna} from './bahan';
import {useModel} from './model';

export type AsetProps = {
	nama: string;
	warna?: Warna;
	/** groups to leave out, or the only ones to show */
	buang?: string[];
	hanya?: string[];
	/** section plane in the model's own space: everything with p·n > d goes away; the cut shows solid */
	potong?: {n: [number, number, number]; d: number};
	ink?: boolean;
	cast?: boolean;
	/** false leaves out what stands inside a building, for when it is too far away to see in */
	dalam?: boolean;
	/** 1 or 2: lighter shapes for far away, where the model has them */
	tingkat?: number;
};
export const sejauh = (geo: THREE.BufferGeometry, tingkat: number): THREE.BufferGeometry => (tingkat ? ((geo.userData.jauh as THREE.BufferGeometry[] | undefined)?.[tingkat - 1] ?? geo) : geo);
export const Aset: React.FC<AsetProps> = ({nama, warna, buang = [], hanya, potong, ink = true, cast = true, dalam = true, tingkat = 0}) => {
	const model = useModel(nama);
	const plane = useMemo<Potong | undefined>(() => (potong ? {value: new THREE.Vector4()} : undefined), [!potong]);
	if (plane && potong) plane.value.set(...potong.n, potong.d);
	const mats = useBahan({warna, potong: plane});
	return (
		<>
			{Object.entries(model)
				.filter(([k]) => !buang.includes(k) && (!hanya || hanya.includes(k)) && (dalam || !k.startsWith('isi')))
				.map(([k, near]) => [k, sejauh(near, tingkat)] as const)
				.map(([k, geo]) => (
					<React.Fragment key={k}>
						<mesh geometry={geo} material={mats.body} customDepthMaterial={mats.shadow} castShadow={cast} receiveShadow />
						{ink ? <mesh geometry={geo} material={mats.ink} /> : null}
					</React.Fragment>
				))}
		</>
	);
};

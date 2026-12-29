/**
 * Desa Sumber Asri: a whole Javanese lowland village, about 300 x 220 m with sawah to the horizon. World axes, metres:
 * x east, z south, ground at y = 0. Gapura, winding roads with drains and power lines, 74 houses with rooms inside, masjid,
 * SD, SMP, balai desa, kopdes, gedung serbaguna, taman, pemancingan, three animal farms, Beat and NMAX.
 * Written by animation/desa/bank/buat.mjs from the modules in animation/desa: change those, not this file.
 */
import {GedungAula} from '@bank/assets/gedung-aula/v2/asset';
import {KopdesMerahPutih} from '@bank/assets/kopdes-merah-putih/v1/asset';
import {PohonBambu} from '@bank/assets/pohon-bambu/v2/asset';
import {PohonBeringin} from '@bank/assets/pohon-beringin/v2/asset';
import {PohonMangga} from '@bank/assets/pohon-mangga/v2/asset';
import {PohonPisang} from '@bank/assets/pohon-pisang/v2/asset';
import {patch, softRamp, swap, type Uniforms} from '@bank/core/lib/plants';
import {INK} from '@bank/core/lib/ToonMaterial';
import {useFrame, useThree} from '@react-three/fiber';
import React, {startTransition, use, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {ZSTDDecoder} from 'three/examples/jsm/libs/zstddec.module.js';

const table = {"kulit":["cat","kayu","papan","beton","bata","batu","genteng","besi","seng","karat","kain","tanah","aspal","bambu","gedhek","keramik","jerami","casing","rumput","bulu","daun","polos","bata-tembok","pasir","air","noda"],"bahan":{"dinding":{"kulit":0,"warna":"#F8F1E1","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.02,"splash":1,"grid":0,"moss":0,"sway":0,"bening":0},"dinding2":{"kulit":0,"warna":"#7E9A86","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.02,"splash":1,"grid":0,"moss":0,"sway":0,"bening":0},"kusen":{"kulit":1,"warna":"#6B4128","tile":[1.2,0.3],"rough":0.6,"shine":0.1,"mirror":0.02,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"dalam":{"kulit":0,"warna":"#F6F1E6","tile":[1.2,1.2],"rough":0.5,"shine":0,"mirror":0,"vary":0.02,"splash":0.35,"grid":0,"moss":0,"sway":0,"bening":0},"putih":{"kulit":0,"warna":"#FAF8F2","tile":[1.2,1.2],"rough":0.6,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.6,"grid":0,"moss":0,"sway":0,"bening":0},"plester":{"kulit":0,"warna":"#A9A39A","tile":[1.2,1.2],"rough":1,"shine":0,"mirror":0,"vary":0.06,"splash":1,"grid":0,"moss":0,"sway":0,"bening":0},"hijau":{"kulit":0,"warna":"#4E8F62","tile":[1.2,1.2],"rough":0.7,"shine":0.03,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"hijau-muda":{"kulit":0,"warna":"#B9D3B4","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"biru":{"kulit":0,"warna":"#4B76A8","tile":[1.2,1.2],"rough":0.7,"shine":0.03,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"biru-muda":{"kulit":0,"warna":"#B7CEDD","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"merah":{"kulit":0,"warna":"#B23A2E","tile":[1.2,1.2],"rough":0.7,"shine":0.03,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"kuning":{"kulit":0,"warna":"#E7C65C","tile":[1.2,1.2],"rough":0.7,"shine":0.03,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"krem":{"kulit":0,"warna":"#E6D7B4","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"pink":{"kulit":0,"warna":"#E3A5B3","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"oranye":{"kulit":0,"warna":"#D98A45","tile":[1.2,1.2],"rough":0.7,"shine":0.02,"mirror":0,"vary":0.03,"splash":0.8,"grid":0,"moss":0,"sway":0,"bening":0},"hitam-cat":{"kulit":0,"warna":"#2C2C2E","tile":[1.2,1.2],"rough":0.6,"shine":0.06,"mirror":0.02,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"papan-tulis":{"kulit":0,"warna":"#F3F4F2","tile":[1.2,1.2],"rough":0.1,"shine":0.3,"mirror":0.1,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plafon":{"kulit":0,"warna":"#EFEDE5","tile":[1.2,1.2],"rough":0.4,"shine":0,"mirror":0,"vary":0.02,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"jati":{"kulit":1,"warna":"#8A5A34","tile":[1.2,0.3],"rough":0.8,"shine":0.08,"mirror":0.02,"vary":0.16,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"jati-tua":{"kulit":1,"warna":"#5A3A24","tile":[1.2,0.3],"rough":0.8,"shine":0.1,"mirror":0.03,"vary":0.16,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kayu-muda":{"kulit":1,"warna":"#C49A66","tile":[1.2,0.3],"rough":0.8,"shine":0.04,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kayu-cat":{"kulit":1,"warna":"#3F6E5A","tile":[1.2,0.3],"rough":0.5,"shine":0.1,"mirror":0.02,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kayu-biru":{"kulit":1,"warna":"#3E6C96","tile":[1.2,0.3],"rough":0.5,"shine":0.1,"mirror":0.02,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kayu-putih":{"kulit":1,"warna":"#E9E4D6","tile":[1.2,0.3],"rough":0.4,"shine":0.06,"mirror":0,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"papan-lapuk":{"kulit":2,"warna":"#8E8272","tile":[1.2,0.6],"rough":1.1,"shine":0,"mirror":0,"vary":0.22,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"bambu":{"kulit":13,"warna":"#C3A868","tile":[1,0.25],"rough":0.8,"shine":0.14,"mirror":0.03,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"bambu-hijau":{"kulit":13,"warna":"#7E9450","tile":[1,0.25],"rough":0.8,"shine":0.14,"mirror":0.03,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"bambu-tua":{"kulit":13,"warna":"#94805A","tile":[1,0.25],"rough":0.9,"shine":0.05,"mirror":0,"vary":0.22,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"gedhek":{"kulit":14,"warna":"#B99C68","tile":[0.6,0.6],"rough":1.2,"shine":0.04,"mirror":0,"vary":0.1,"splash":0.5,"grid":0,"moss":0,"sway":0,"bening":0},"beton":{"kulit":3,"warna":"#A5A198","tile":[1,1],"rough":0.8,"shine":0,"mirror":0,"vary":0.1,"splash":0.5,"grid":0,"moss":0,"sway":0,"bening":0},"beton-tua":{"kulit":3,"warna":"#8B877C","tile":[1,1],"rough":1,"shine":0,"mirror":0,"vary":0.12,"splash":0.8,"grid":0,"moss":0.5,"sway":0,"bening":0},"semen":{"kulit":3,"warna":"#B4AFA4","tile":[2,2],"rough":0.35,"shine":0.03,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"bata":{"kulit":4,"warna":"#B0623F","tile":[0.4,0.4],"rough":0.9,"shine":0,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"tembok-bata":{"kulit":22,"warna":"#A8674A","tile":[1.04,1.04],"rough":1.3,"shine":0,"mirror":0,"vary":0.06,"splash":0.6,"grid":0,"moss":0,"sway":0,"bening":0},"batu":{"kulit":5,"warna":"#7E7A73","tile":[0.6,0.6],"rough":1.1,"shine":0,"mirror":0,"vary":0.22,"splash":0.3,"grid":0,"moss":0.3,"sway":0,"bening":0},"batu-gelap":{"kulit":5,"warna":"#4E4D4C","tile":[0.6,0.6],"rough":1,"shine":0.02,"mirror":0,"vary":0.2,"splash":0.2,"grid":0,"moss":0.3,"sway":0,"bening":0},"genteng":{"kulit":6,"warna":"#A35A3E","tile":[0.5,0.5],"rough":0.9,"shine":0.02,"mirror":0,"vary":0.26,"splash":0,"grid":0,"moss":1,"sway":0,"bening":0},"genteng-tua":{"kulit":6,"warna":"#7A5243","tile":[0.5,0.5],"rough":1,"shine":0,"mirror":0,"vary":0.28,"splash":0,"grid":0,"moss":1.6,"sway":0,"bening":0},"genteng-hijau":{"kulit":6,"warna":"#3F7A58","tile":[0.5,0.5],"rough":0.6,"shine":0.18,"mirror":0.05,"vary":0.12,"splash":0,"grid":0,"moss":0.4,"sway":0,"bening":0},"asbes":{"kulit":3,"warna":"#A2A096","tile":[1,1],"rough":0.7,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":1.2,"sway":0,"bening":0},"keramik-putih":{"kulit":15,"warna":"#E9E5DA","tile":[0.8,0.8],"rough":0.2,"shine":0.22,"mirror":0.1,"vary":0.02,"splash":0,"grid":0.4,"moss":0,"sway":0,"bening":0},"keramik-merah":{"kulit":15,"warna":"#9E4A38","tile":[0.8,0.8],"rough":0.2,"shine":0.18,"mirror":0.07,"vary":0.04,"splash":0,"grid":0.3,"moss":0,"sway":0,"bening":0},"keramik-hijau":{"kulit":15,"warna":"#5E8F77","tile":[0.8,0.8],"rough":0.2,"shine":0.2,"mirror":0.08,"vary":0.04,"splash":0,"grid":0.2,"moss":0,"sway":0,"bening":0},"tegel":{"kulit":15,"warna":"#C9B98F","tile":[0.8,0.8],"rough":0.3,"shine":0.1,"mirror":0.04,"vary":0.05,"splash":0,"grid":0.2,"moss":0,"sway":0,"bening":0},"tegel-abu":{"kulit":15,"warna":"#8D8F8C","tile":[0.8,0.8],"rough":0.3,"shine":0.1,"mirror":0.04,"vary":0.05,"splash":0,"grid":0.2,"moss":0,"sway":0,"bening":0},"granit":{"kulit":15,"warna":"#D8CFC0","tile":[0.8,0.8],"rough":0.1,"shine":0.35,"mirror":0.18,"vary":0.02,"splash":0,"grid":0.6,"moss":0,"sway":0,"bening":0},"besi":{"kulit":7,"warna":"#3C3E42","tile":[0.8,0.8],"rough":0.8,"shine":0.16,"mirror":0.06,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"besi-putih":{"kulit":7,"warna":"#DFE0DC","tile":[0.8,0.8],"rough":0.5,"shine":0.16,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"besi-hijau":{"kulit":7,"warna":"#3F7F5C","tile":[0.8,0.8],"rough":0.6,"shine":0.16,"mirror":0.05,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"besi-biru":{"kulit":7,"warna":"#3B6FA3","tile":[0.8,0.8],"rough":0.6,"shine":0.16,"mirror":0.05,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"besi-merah":{"kulit":7,"warna":"#B7362C","tile":[0.8,0.8],"rough":0.6,"shine":0.16,"mirror":0.05,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"besi-kuning":{"kulit":7,"warna":"#E2B53B","tile":[0.8,0.8],"rough":0.6,"shine":0.16,"mirror":0.05,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"galvanis":{"kulit":8,"warna":"#AEB4B8","tile":[0.6,0.6],"rough":0.5,"shine":0.25,"mirror":0.16,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"alumunium":{"kulit":8,"warna":"#C9CDD0","tile":[0.6,0.6],"rough":0.15,"shine":0.3,"mirror":0.2,"vary":0.03,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"krom":{"kulit":21,"warna":"#C6CBD0","tile":[1.2,1.2],"rough":0,"shine":0.9,"mirror":0.6,"vary":0.02,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"seng":{"kulit":8,"warna":"#A9AFB2","tile":[0.6,0.6],"rough":0.5,"shine":0.2,"mirror":0.12,"vary":0.12,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"seng-karat":{"kulit":9,"warna":"#9A6A4C","tile":[0.5,0.5],"rough":0.8,"shine":0.03,"mirror":0.02,"vary":0.24,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"seng-biru":{"kulit":8,"warna":"#4F7F9E","tile":[0.6,0.6],"rough":0.4,"shine":0.16,"mirror":0.08,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"karat":{"kulit":9,"warna":"#8E5230","tile":[0.3,0.3],"rough":1,"shine":0,"mirror":0,"vary":0.15,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kuningan":{"kulit":21,"warna":"#B8913F","tile":[1.2,1.2],"rough":0,"shine":0.7,"mirror":0.35,"vary":0.04,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-merah":{"kulit":17,"warna":"#C4342B","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-biru":{"kulit":17,"warna":"#2F6DB0","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-hijau":{"kulit":17,"warna":"#3D9156","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-kuning":{"kulit":17,"warna":"#E8BE3A","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-putih":{"kulit":17,"warna":"#EDECE6","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.04,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-hitam":{"kulit":17,"warna":"#26272A","tile":[1.2,1.2],"rough":0.2,"shine":0.22,"mirror":0.04,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-oranye":{"kulit":17,"warna":"#E07A2C","tile":[1.2,1.2],"rough":0.2,"shine":0.25,"mirror":0.05,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"plastik-abu":{"kulit":17,"warna":"#8E9396","tile":[1.2,1.2],"rough":0.2,"shine":0.2,"mirror":0.04,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"cat-motor":{"kulit":21,"warna":"#B21F24","tile":[1.2,1.2],"rough":0,"shine":0.95,"mirror":0.3,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"cat-motor2":{"kulit":21,"warna":"#1D1F23","tile":[1.2,1.2],"rough":0,"shine":0.8,"mirror":0.24,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"karet":{"kulit":17,"warna":"#1C1C1E","tile":[1.2,1.2],"rough":0.3,"shine":0.05,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kaca":{"kulit":21,"warna":"#5C7A80","tile":[1.2,1.2],"rough":0,"shine":0.8,"mirror":0.55,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0.7},"kaca-buram":{"kulit":21,"warna":"#C9D6D4","tile":[1.2,1.2],"rough":0,"shine":0.3,"mirror":0.2,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0.45},"lampu":{"kulit":21,"warna":"#FFF6DA","tile":[1.2,1.2],"rough":0,"shine":0.4,"mirror":0.1,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"lampu-merah":{"kulit":21,"warna":"#C22018","tile":[1.2,1.2],"rough":0,"shine":0.9,"mirror":0.2,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"lampu-oranye":{"kulit":21,"warna":"#EE8A1E","tile":[1.2,1.2],"rough":0,"shine":0.9,"mirror":0.2,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kain-merah":{"kulit":10,"warna":"#B9322C","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"kain-putih":{"kulit":10,"warna":"#EFECE4","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"kain-biru":{"kulit":10,"warna":"#45699C","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"kain-hijau":{"kulit":10,"warna":"#5A8A60","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"kain-batik":{"kulit":10,"warna":"#7A4A2C","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"kain-kuning":{"kulit":10,"warna":"#D9AE48","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"sofa":{"kulit":10,"warna":"#8C4A3C","tile":[0.3,0.3],"rough":0.6,"shine":0,"mirror":0,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kasur":{"kulit":10,"warna":"#CBD5DC","tile":[0.3,0.3],"rough":0.5,"shine":0,"mirror":0,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"karung":{"kulit":10,"warna":"#D8D2BE","tile":[0.25,0.25],"rough":0.9,"shine":0.02,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"ikan":{"kulit":21,"warna":"#8C9196","tile":[1.2,1.2],"rough":0.4,"shine":0.5,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"terpal":{"kulit":17,"warna":"#2E6FA6","tile":[1.2,1.2],"rough":0.6,"shine":0.15,"mirror":0.03,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"terpal-oranye":{"kulit":17,"warna":"#D9772F","tile":[1.2,1.2],"rough":0.6,"shine":0.15,"mirror":0.03,"vary":0.08,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"jok":{"kulit":10,"warna":"#222326","tile":[0.2,0.2],"rough":0.4,"shine":0.1,"mirror":0.01,"vary":0.03,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"tanah":{"kulit":11,"warna":"#8B6A4A","tile":[1,1],"rough":1,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"tanah-gelap":{"kulit":11,"warna":"#5B4430","tile":[1,1],"rough":1.1,"shine":0,"mirror":0,"vary":0.12,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kompos":{"kulit":11,"warna":"#4A3A2A","tile":[0.8,0.8],"rough":1.3,"shine":0,"mirror":0,"vary":0.15,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"pasir":{"kulit":23,"warna":"#CDB685","tile":[0.8,0.8],"rough":0.8,"shine":0,"mirror":0,"vary":0.06,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"sekam":{"kulit":23,"warna":"#C9A765","tile":[0.4,0.4],"rough":1.2,"shine":0,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"jerami":{"kulit":16,"warna":"#C6A55E","tile":[0.8,0.8],"rough":1.3,"shine":0.03,"mirror":0,"vary":0.18,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"rumput-potong":{"kulit":16,"warna":"#7C9A46","tile":[0.8,0.8],"rough":1.3,"shine":0.03,"mirror":0,"vary":0.18,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"aspal":{"kulit":12,"warna":"#5B5A5C","tile":[1,1],"rough":1,"shine":0.02,"mirror":0.01,"vary":0.04,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"daun":{"kulit":20,"warna":"#4F8238","tile":[0.4,0.4],"rough":0.7,"shine":0.14,"mirror":0.02,"vary":0.3,"splash":0,"grid":0,"moss":0,"sway":0.6,"bening":0},"daun-muda":{"kulit":20,"warna":"#8AAE45","tile":[0.4,0.4],"rough":0.7,"shine":0.14,"mirror":0.02,"vary":0.28,"splash":0,"grid":0,"moss":0,"sway":0.6,"bening":0},"daun-kering":{"kulit":20,"warna":"#9A7A48","tile":[0.4,0.4],"rough":0.8,"shine":0,"mirror":0,"vary":0.25,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"bunga-merah":{"kulit":21,"warna":"#CF3A46","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0.6,"bening":0},"bunga-kuning":{"kulit":21,"warna":"#EFC13C","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.15,"splash":0,"grid":0,"moss":0,"sway":0.6,"bening":0},"bunga-ungu":{"kulit":21,"warna":"#B05AA6","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0.6,"bening":0},"batang":{"kulit":2,"warna":"#8A7862","tile":[0.6,0.6],"rough":1.3,"shine":0,"mirror":0,"vary":0.12,"splash":0,"grid":0,"moss":0.6,"sway":0,"bening":0},"sabut":{"kulit":16,"warna":"#7D5B39","tile":[0.5,0.5],"rough":1.4,"shine":0,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kelapa":{"kulit":21,"warna":"#7F9A3C","tile":[1.2,1.2],"rough":0,"shine":0.2,"mirror":0.03,"vary":0.25,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"air":{"kulit":24,"warna":"#4C4334","tile":[3,3],"rough":1.2,"shine":0.5,"mirror":0.34,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"helai":{"kulit":20,"warna":"#7FA345","tile":[0.4,0.4],"rough":0.3,"shine":0.1,"mirror":0,"vary":0.3,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"helai-tua":{"kulit":20,"warna":"#A3A35A","tile":[0.4,0.4],"rough":0.3,"shine":0.05,"mirror":0,"vary":0.3,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"padi-hijau":{"kulit":20,"warna":"#6FA53B","tile":[0.4,0.4],"rough":0.3,"shine":0.1,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"padi-muda":{"kulit":20,"warna":"#9CC455","tile":[0.4,0.4],"rough":0.3,"shine":0.1,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0.8,"bening":0},"padi-kuning":{"kulit":20,"warna":"#C2B04E","tile":[0.4,0.4],"rough":0.3,"shine":0.08,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"bulir":{"kulit":21,"warna":"#D6A93F","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":1,"bening":0},"bunga-putih":{"kulit":21,"warna":"#F4F1E6","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0.8,"bening":0},"sapi":{"kulit":19,"warna":"#B07A4C","tile":[0.5,0.5],"rough":0.8,"shine":0.06,"mirror":0,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"sapi-putih":{"kulit":19,"warna":"#DDD5C6","tile":[0.5,0.5],"rough":0.8,"shine":0.05,"mirror":0,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"sapi-gelap":{"kulit":19,"warna":"#4B352A","tile":[0.5,0.5],"rough":0.8,"shine":0.06,"mirror":0,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kambing":{"kulit":19,"warna":"#E6DFD0","tile":[0.3,0.3],"rough":1.1,"shine":0.03,"mirror":0,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kambing-coklat":{"kulit":19,"warna":"#7D5236","tile":[0.3,0.3],"rough":1.1,"shine":0.04,"mirror":0,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"ayam-putih":{"kulit":19,"warna":"#F0ECE2","tile":[0.2,0.2],"rough":0.9,"shine":0.03,"mirror":0,"vary":0.04,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"ayam-merah":{"kulit":19,"warna":"#A8532A","tile":[0.2,0.2],"rough":0.9,"shine":0.08,"mirror":0.01,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"ayam-hitam":{"kulit":19,"warna":"#23282A","tile":[0.2,0.2],"rough":0.8,"shine":0.2,"mirror":0.05,"vary":0.1,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"jengger":{"kulit":21,"warna":"#C5282A","tile":[1.2,1.2],"rough":0,"shine":0.1,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"paruh":{"kulit":21,"warna":"#D9A43C","tile":[1.2,1.2],"rough":0,"shine":0.2,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"tanduk":{"kulit":21,"warna":"#5A4C3E","tile":[1.2,1.2],"rough":0,"shine":0.3,"mirror":0.03,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"moncong":{"kulit":21,"warna":"#C99C8C","tile":[1.2,1.2],"rough":0,"shine":0.25,"mirror":0.02,"vary":0.03,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"mata":{"kulit":21,"warna":"#17130F","tile":[1.2,1.2],"rough":0,"shine":1,"mirror":0.25,"vary":0,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kertas":{"kulit":21,"warna":"#F1EEE4","tile":[1.2,1.2],"rough":0,"shine":0,"mirror":0,"vary":0.05,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"kardus":{"kulit":21,"warna":"#B98F5E","tile":[1.2,1.2],"rough":0,"shine":0,"mirror":0,"vary":0.12,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0},"roti":{"kulit":21,"warna":"#D7A65A","tile":[1.2,1.2],"rough":0,"shine":0.05,"mirror":0,"vary":0.2,"splash":0,"grid":0,"moss":0,"sway":0,"bening":0}}};

const box = {"x0":-226,"x1":254,"z0":-176,"z1":184};

/** Flat map maths for the desa: x = east, z = south, metres. No three.js, so the checker can run it in Node. */
type P = [number, number];
type Rect = {x: number; z: number; w: number; d: number; rot: number};

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Local (x right, z front) → world for something at (x, z) turned `rot` degrees. rot 0 faces south, 90 east, 180 north, -90 west. */
const toWorld = (o: {x: number; z: number; rot: number}, [lx, lz]: P): P => {
	const [s, c] = [Math.sin(rad(o.rot)), Math.cos(rad(o.rot))];
	return [o.x + lx * c + lz * s, o.z - lx * s + lz * c];
};
const toLocal = (o: {x: number; z: number; rot: number}, [x, z]: P): P => {
	const [s, c] = [Math.sin(rad(o.rot)), Math.cos(rad(o.rot))];
	const [dx, dz] = [x - o.x, z - o.z];
	return [dx * c - dz * s, dx * s + dz * c];
};

const corners = (r: Rect): P[] =>
	([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([a, b]) => toWorld(r, [(a * r.w) / 2, (b * r.d) / 2]));

/** Do two turned rectangles overlap by more than `slack` metres? */
const overlap = (a: Rect, b: Rect, slack = 0.05) => {
	const [ca, cb] = [corners(a), corners(b)];
	for (const r of [a.rot, b.rot, a.rot + 90, b.rot + 90]) {
		const [ax, az] = [Math.cos(rad(r)), -Math.sin(rad(r))];
		const span = (c: P[]) => c.map(([x, z]) => x * ax + z * az);
		const [pa, pb] = [span(ca), span(cb)];
		if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) <= slack) return false;
	}
	return true;
};

/** Distance from a point to a rectangle, 0 inside. */
const rectDistance = (r: Rect, p: P) => {
	const [x, z] = toLocal(r, p);
	return Math.hypot(Math.max(0, Math.abs(x) - r.w / 2), Math.max(0, Math.abs(z) - r.d / 2));
};

/** Smooth line through the given points, about one point per metre. */
const smooth = (pts: P[]): P[] => {
	const out: P[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
		const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])));
		for (let k = 0; k < n; k++) {
			const t = k / n;
			const f = (j: 0 | 1) =>
				0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
			out.push([f(0), f(1)]);
		}
	}
	out.push(pts[pts.length - 1]);
	return out;
};

/** Unit direction of a line at point i. */
const direction = (line: P[], i: number): P => {
	const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
	const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
	return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
const lineDistance = (line: P[], [x, z]: P) => {
	let best = Infinity;
	for (const q of line) best = Math.min(best, (q[0] - x) ** 2 + (q[1] - z) ** 2);
	return Math.sqrt(best);
};

const random = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Model = Record<string, THREE.BufferGeometry>;
type Arus = [name: string, size: number, out: 'f32' | 'u16' | 'i8' | 'u8', stride: number, bytes: number, lo?: number[], step?: number[]];
type Group = {v: number; i: number; n: number; s: Arus[]; l: [count: number, bytes: number][]};
type Entry = [at: number, bytes: number, raw: number, head: Record<string, Group>];
type Titik = {n: number; lo: number[]; st: number[]};

const PAK = [new URL('./files/desa-1.glb', import.meta.url).href, new URL('./files/desa-2.glb', import.meta.url).href];
const GAMBAR: Record<string, string> = {
	'air-relief': new URL('./files/air-relief.jpg', import.meta.url).href,
	'air': new URL('./files/air.jpg', import.meta.url).href,
	'aspal-relief': new URL('./files/aspal-relief.jpg', import.meta.url).href,
	'aspal': new URL('./files/aspal.jpg', import.meta.url).href,
	'bambu-relief': new URL('./files/bambu-relief.jpg', import.meta.url).href,
	'bambu': new URL('./files/bambu.jpg', import.meta.url).href,
	'bata-relief': new URL('./files/bata-relief.jpg', import.meta.url).href,
	'bata-tembok-relief': new URL('./files/bata-tembok-relief.jpg', import.meta.url).href,
	'bata-tembok': new URL('./files/bata-tembok.jpg', import.meta.url).href,
	'bata': new URL('./files/bata.jpg', import.meta.url).href,
	'batu-relief': new URL('./files/batu-relief.jpg', import.meta.url).href,
	'batu': new URL('./files/batu.jpg', import.meta.url).href,
	'besi-relief': new URL('./files/besi-relief.jpg', import.meta.url).href,
	'besi': new URL('./files/besi.jpg', import.meta.url).href,
	'beton-relief': new URL('./files/beton-relief.jpg', import.meta.url).href,
	'beton': new URL('./files/beton.jpg', import.meta.url).href,
	'bulu-relief': new URL('./files/bulu-relief.jpg', import.meta.url).href,
	'bulu': new URL('./files/bulu.jpg', import.meta.url).href,
	'casing-relief': new URL('./files/casing-relief.jpg', import.meta.url).href,
	'casing': new URL('./files/casing.jpg', import.meta.url).href,
	'cat-relief': new URL('./files/cat-relief.jpg', import.meta.url).href,
	'cat': new URL('./files/cat.jpg', import.meta.url).href,
	'daun-relief': new URL('./files/daun-relief.jpg', import.meta.url).href,
	'daun': new URL('./files/daun.jpg', import.meta.url).href,
	'gedhek-relief': new URL('./files/gedhek-relief.jpg', import.meta.url).href,
	'gedhek': new URL('./files/gedhek.jpg', import.meta.url).href,
	'genteng-relief': new URL('./files/genteng-relief.jpg', import.meta.url).href,
	'genteng': new URL('./files/genteng.jpg', import.meta.url).href,
	'jerami-relief': new URL('./files/jerami-relief.jpg', import.meta.url).href,
	'jerami': new URL('./files/jerami.jpg', import.meta.url).href,
	'kain-relief': new URL('./files/kain-relief.jpg', import.meta.url).href,
	'kain': new URL('./files/kain.jpg', import.meta.url).href,
	'karat-relief': new URL('./files/karat-relief.jpg', import.meta.url).href,
	'karat': new URL('./files/karat.jpg', import.meta.url).href,
	'kayu-relief': new URL('./files/kayu-relief.jpg', import.meta.url).href,
	'kayu': new URL('./files/kayu.jpg', import.meta.url).href,
	'keramik-relief': new URL('./files/keramik-relief.jpg', import.meta.url).href,
	'keramik': new URL('./files/keramik.jpg', import.meta.url).href,
	'lahan-a': new URL('./files/lahan-a.jpg', import.meta.url).href,
	'lahan-b': new URL('./files/lahan-b.jpg', import.meta.url).href,
	'noda-relief': new URL('./files/noda-relief.jpg', import.meta.url).href,
	'noda': new URL('./files/noda.jpg', import.meta.url).href,
	'papan-relief': new URL('./files/papan-relief.jpg', import.meta.url).href,
	'papan': new URL('./files/papan.jpg', import.meta.url).href,
	'pasir-relief': new URL('./files/pasir-relief.jpg', import.meta.url).href,
	'pasir': new URL('./files/pasir.jpg', import.meta.url).href,
	'polos-relief': new URL('./files/polos-relief.jpg', import.meta.url).href,
	'polos': new URL('./files/polos.jpg', import.meta.url).href,
	'rumput-relief': new URL('./files/rumput-relief.jpg', import.meta.url).href,
	'rumput': new URL('./files/rumput.jpg', import.meta.url).href,
	'seng-relief': new URL('./files/seng-relief.jpg', import.meta.url).href,
	'seng': new URL('./files/seng.jpg', import.meta.url).href,
	'tanah-relief': new URL('./files/tanah-relief.jpg', import.meta.url).href,
	'tanah': new URL('./files/tanah.jpg', import.meta.url).href,
};
const gambar = (name: string) => GAMBAR[name];

const susun = (raw: Uint8Array, head: Record<string, Group>): Model => {
	const model: Model = {};
	let at = 0;
	const next = (n: number) => raw.subarray(at, (at += n));
	for (const [key, g] of Object.entries(head)) {
		const geo = new THREE.BufferGeometry();
		for (const [name, size, out, stride, bytes, lo, step] of g.s) {
			const d = new Uint8Array(g.v * stride);
			MeshoptDecoder.decodeVertexBuffer(d, g.v, stride, next(bytes));
			if (!lo || !step) {
				geo.setAttribute(name, new THREE.BufferAttribute(out === 'i8' ? new Int8Array(d.buffer) : d, size, true));
				continue;
			}
			const q = new Uint16Array(d.buffer);
			const wide = stride / 2;
			const a = out === 'u16' ? new Uint16Array(g.v * size) : new Float32Array(g.v * size);
			for (let i = 0; i < g.v; i++) for (let k = 0; k < size; k++) a[i * size + k] = lo[k] + q[i * wide + k] * step[k];
			geo.setAttribute(name, new THREE.BufferAttribute(a, size));
		}
		const idx = new Uint32Array(g.i);
		MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), g.i, 4, next(g.n));
		geo.setIndex(new THREE.BufferAttribute(idx, 1));
		geo.computeBoundingBox();
		geo.computeBoundingSphere();
		geo.userData.jauh = g.l.map(([count, bytes]) => {
			const less = new Uint32Array(count);
			if (count) MeshoptDecoder.decodeIndexBuffer(new Uint8Array(less.buffer), count, 4, next(bytes));
			const far = new THREE.BufferGeometry();
			for (const [name, a] of Object.entries(geo.attributes)) far.setAttribute(name, a);
			far.setIndex(new THREE.BufferAttribute(less, 1));
			[far.boundingBox, far.boundingSphere] = [geo.boundingBox, geo.boundingSphere];
			return far;
		});
		model[key] = geo;
	}
	return model;
};

const siap = new Map<string, Model>();
let titik = new Float32Array(0);
const loadAll = async () => {
	const zstd = new ZSTDDecoder();
	const [files] = await Promise.all([Promise.all(PAK.map(async (u) => (await fetch(u)).arrayBuffer())), zstd.init(), MeshoptDecoder.ready]);
	for (const buf of files) {
		const n = new DataView(buf).getUint32(12, true);
		const {models} = (JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))) as {extras: {models: Record<string, Entry>}}).extras;
		for (const [name, [at, bytes, size, head]] of Object.entries(models)) {
			const raw = zstd.decode(new Uint8Array(buf, 28 + n + at, bytes), size);
			if (name !== '#titik') {
				siap.set(name, susun(raw, head));
				continue;
			}
			// six columns, low bytes then high bytes; places count on from the one before
			const {n: count, lo, st} = head as unknown as Titik;
			titik = new Float32Array(count * 6);
			for (let c = 0; c < 6; c++) {
				const from = c * count * 2;
				for (let i = 0, last = 0; i < count; i++) {
					const q = raw[from + i] | (raw[from + count + i] << 8);
					last = c === 0 || c === 2 ? (last + q) & 65535 : q;
					titik[i * 6 + c] = lo[c] + last * st[c];
				}
			}
		}
	}
	return true;
};
let all: Promise<boolean> | null = null;
/** Suspends until every model is there. */
const useSemua = () => use((all ??= loadAll()));
const useModel = (name: string): Model => (useSemua(), siap.get(name)!);
const hasModel = (name: string) => siap.has(name);
const loadTitik = async () => (await (all ??= loadAll()), titik);

/**
 * One material for everything built in the desa: a texture array with all painted surfaces and a table that says, per
 * vertex, which surface, colour and shine a piece has (bahan.json). Soft toon light, relief, baked shade and ink are the
 * same as animation-bank's lib/solid, so desa assets sit next to the approved ones.
 */

/** place of the soft stains in the texture array */
const NODA = table.kulit.indexOf('noda').toFixed(1);

type Bahan = {kulit: number; warna: string; tile: number[]; rough: number; shine: number; mirror: number; vary: number; splash: number; grid: number; moss: number; sway: number; bening: number};
type BahanName = keyof typeof table.bahan;
/** Other colours for some materials, e.g. {dinding: '#E3A5B3'}. */
type Warna = Partial<Record<BahanName, string>>;
const NAMES = Object.keys(table.bahan) as BahanName[];

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

const SIZE = 1024;
const pixels = async (name: string) => {
	const blob = await (await fetch(gambar(name))).blob();
	const bmp = await createImageBitmap(blob, {colorSpaceConversion: 'none', imageOrientation: 'flipY'});
	const c = new OffscreenCanvas(SIZE, SIZE);
	const x = c.getContext('2d', {willReadFrequently: true})!;
	x.drawImage(bmp, 0, 0, SIZE, SIZE);
	return x.getImageData(0, 0, SIZE, SIZE).data;
};
const stack = async (suffix: string, color: boolean) => {
	const all = await Promise.all(table.kulit.map((k) => pixels(k + suffix)));
	const data = new Uint8Array(SIZE * SIZE * 4 * all.length);
	all.forEach((d, i) => data.set(d, i * SIZE * SIZE * 4));
	const tex = new THREE.DataArrayTexture(data, SIZE, SIZE, all.length);
	tex.format = THREE.RGBAFormat;
	tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.minFilter = THREE.LinearMipmapLinearFilter;
	tex.magFilter = THREE.LinearFilter;
	tex.generateMipmaps = true;
	tex.anisotropy = 8;
	tex.needsUpdate = true;
	return tex;
};
let skins: Promise<{color: THREE.DataArrayTexture; relief: THREE.DataArrayTexture}> | null = null;
const useKulit = () => use((skins ??= Promise.all([stack('', true), stack('-relief', false)]).then(([color, relief]) => ({color, relief}))));

/** The material table as a texture, one column per material. */
const tableTexture = (warna: Warna) => {
	const w = NAMES.length;
	const data = new Float32Array(w * 4 * 4);
	NAMES.forEach((n, i) => {
		const b = table.bahan[n] as Bahan;
		const c = new THREE.Color(warna[n] ?? b.warna);
		data.set([c.r, c.g, c.b, b.kulit], i * 4);
		data.set([b.tile[0], b.tile[1], b.rough, b.vary], (w + i) * 4);
		data.set([b.shine, b.mirror, b.splash, b.grid], (2 * w + i) * 4);
		data.set([b.moss, b.sway, b.bening, 0], (3 * w + i) * 4);
	});
	const t = new THREE.DataTexture(data, w, 4, THREE.RGBAFormat, THREE.FloatType);
	t.needsUpdate = true;
	return t;
};

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

/** Shared by everything in a scene: seconds, and how strong the wind is. */
const ANGIN = {uT: {value: 0}, uAngin: {value: 0.6}};
type Potong = {value: THREE.Vector4};

const VERT = /* glsl */ `
attribute vec4 aState;
attribute vec4 aOut;
attribute float aKind;
uniform sampler2D uBahan;
uniform float uT;
uniform float uAngin;
varying vec3 vPos;
/** cloth and leaves move; the lower edge and what is far from its line moves most */
vec3 swing(vec3 p, float kind) {
	float s = texelFetch(uBahan, ivec2(int(kind + 0.5), 3), 0).g * uAngin;
	if (s <= 0.0) return p;
	float w = s * (aState.z > 0.0 ? aState.z : 0.35);
	vec3 q = p;
	#ifdef USE_INSTANCING
	q += instanceMatrix[3].xyz * 0.35;
	#endif
	return p + w * 0.05 * vec3(sin(uT * 2.1 + q.x * 3.1 + q.y * 2.0), 0.35 * sin(uT * 2.7 + q.x * 4.0), sin(uT * 2.6 + q.x * 2.3 + q.y * 3.4 + q.z));
}`;

const kindOf = 'aKind';

type BahanOpts = {warna?: Warna; potong?: Potong; key?: string};

/** GLSL that turns surface data into a lit colour; the land uses it too. */
const LIGHT = /* glsl */ `
vec3 leanBy(vec3 n, vec3 pos, vec2 metres, vec2 slope) {
	vec3 q0 = dFdx(pos);
	vec3 q1 = dFdy(pos);
	vec2 s0 = dFdx(metres);
	vec2 s1 = dFdy(metres);
	vec3 a = cross(q1, n);
	vec3 b = cross(n, q0);
	vec3 T = a * s0.x + b * s1.x;
	vec3 B = a * s0.y + b * s1.y;
	float d = max(dot(T, T), dot(B, B));
	return d == 0.0 ? n : normalize(n + (T * slope.x + B * slope.y) * inversesqrt(d));
}
vec3 surroundings(vec3 r) {
	vec3 sky = mix(vec3(0.86, 0.88, 0.84), vec3(0.34, 0.55, 0.72), smoothstep(0.02, 0.75, r.y));
	return mix(vec3(0.2, 0.19, 0.13), sky, smoothstep(-0.12, 0.06, r.y));
}`;
/** needs: tone, vAir, gShine, gMirror */
const LIT = /* glsl */ `
vec3 eye = normalize(vViewPosition);
vec3 sun = directionalLights[0].direction;
outgoingLight *= 0.62 + 0.62 * max(dot(normal, normalize(vec3(-0.5, 0.6, 0.62))), 0.0);
outgoingLight *= 1.0 + 0.5 * max(-inverseTransformDirection(normal, viewMatrix).y, 0.0);
float edge = pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
float mirror = gMirror * (0.55 + 0.45 * edge) * (0.35 + 0.65 * vAir);
vec3 seen = surroundings(inverseTransformDirection(reflect(-eye, normal), viewMatrix));
outgoingLight = mix(outgoingLight, seen * (0.35 + 0.65 * smoothstep(0.0, 0.6, dot(tone, vec3(0.5)))), clamp(mirror, 0.0, 1.0));
float shine = max(dot(normal, normalize(sun + eye)), 0.0);
outgoingLight += vec3(1.0, 0.98, 0.92) * gShine * vAir * smoothstep(0.9, 1.0, shine);
`;

/** Glass thins its colour out over the samples of a pixel; the picture itself stays solid, also on a see-through canvas. */
const TETAP = {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor} as const;

const bodyMaterial = (u: Uniforms, cut: boolean) =>
	patch(new THREE.MeshToonMaterial({alphaToCoverage: true, ...TETAP, shadowSide: THREE.DoubleSide, color: '#FFFFFF', gradientMap: softRamp(), side: cut ? THREE.DoubleSide : THREE.FrontSide}), `desa-${cut}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}\nvarying vec4 vState;\nvarying float vKind;\nvarying vec2 vMetres;`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `vKind = ${kindOf};\nvec3 transformed = swing(position, vKind);\nvState = aState; vPos = position;\nvMetres = uv;`);
		s.fragmentShader = swap(
			s.fragmentShader,
			'common',
			/* glsl */ `#include <common>
			precision highp sampler2DArray;
			uniform sampler2DArray uKulit;
			uniform sampler2DArray uRelief;
			uniform sampler2D uBahan;
			${cut ? 'uniform vec4 uPotong;' : ''}
			varying vec4 vState;
			varying float vKind;
			varying vec2 vMetres;
			varying vec3 vPos;
			vec3 bump;
			vec3 tone;
			float vAir;
			float gShine;
			float gMirror;
			vec4 b1;
			${LIGHT}`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			/* glsl */ `
			${cut ? 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;' : ''}
			ivec2 at = ivec2(int(vKind + 0.5), 0);
			vec4 b0 = texelFetch(uBahan, at, 0);
			b1 = texelFetch(uBahan, at + ivec2(0, 1), 0);
			vec4 b2 = texelFetch(uBahan, at + ivec2(0, 2), 0);
			vec4 b3 = texelFetch(uBahan, at + ivec2(0, 3), 0);
			vAir = vState.x;
			vec2 st = vMetres / b1.xy;
			vec3 mean = max(textureLod(uKulit, vec3(0.5, 0.5, b0.a), 12.0).rgb, vec3(0.02));
			vec3 skin = texture(uKulit, vec3(st, b0.a)).rgb / mean;
			bump = texture(uRelief, vec3(st, b0.a)).xyz;
			// soft stains and broad light and dark, so no tile shows
			vec3 cloud = texture(uRelief, vec3(vec2(vPos.x + vPos.y * 0.7, vPos.z - vPos.y * 0.7) * 0.13, ${NODA})).rgb;
			vec3 blot = texture(uRelief, vec3(vec2(vPos.x + vPos.y * 0.62, vPos.z + vPos.y * 0.78) * 0.43, ${NODA})).rgb;
			float patchy = blot.r;
			float fine = blot.b * 0.5 + cloud.g * 0.5;
			tone = b0.rgb * skin;
			float own = vState.y - 0.5;
			tone *= 1.0 + 2.0 * b1.w * own;
			tone = mix(tone, tone * vec3(1.12, 0.98, 0.84), b1.w * 2.5 * fract(vState.y * 7.3));
			gShine = b2.x;
			gMirror = b2.y;
			if (b2.w > 0.0) {
				// floor tiles: joints, and every tile a little different
				vec2 cell = vMetres / b2.w;
				vec2 off = abs(fract(cell) - 0.5) * b2.w;
				float px = length(fwidth(vMetres));
				float joint = b2.w * 0.5 - max(off.x, off.y);
				float each = fract(sin(dot(floor(cell), vec2(12.9, 78.2))) * 4375.5);
				tone *= 0.95 + 0.1 * each;
				float line = (1.0 - smoothstep(0.0015, 0.0035 + px, joint)) * min(1.0, 0.008 / px);
				tone = mix(tone, vec3(0.22, 0.2, 0.17), line * 0.7);
				gShine *= 1.0 - line; gMirror *= 1.0 - line;
			}
			vec3 earth = vec3(0.24, 0.17, 0.105);
			tone = mix(tone, earth * (0.7 + 0.6 * patchy), (b3.y > 0.0 ? 0.0 : vState.z) * (0.35 + 0.4 * fine));
			if (b2.z > 0.0) {
				// earth splashed up by the rain, a green tide line, thin runs down the wall
				float h = vPos.y;
				float splash = 1.0 - smoothstep(0.0, 0.22 + 0.55 * patchy, h);
				tone = mix(tone, earth * 1.15, splash * (0.25 + 0.5 * fine) * b2.z * 0.75);
				float algae = (1.0 - smoothstep(0.05, 0.5 + 0.4 * patchy, h)) * smoothstep(0.45, 0.75, fine);
				tone = mix(tone, vec3(0.13, 0.15, 0.07), algae * 0.4 * b2.z);
				float runs = texture(uRelief, vec3((vPos.x + vPos.z) * 0.8, h * 0.05, ${NODA})).g;
				tone *= 1.0 - 0.07 * b2.z * smoothstep(0.52, 0.8, runs);
				tone *= 1.0 - 0.05 * b2.z * smoothstep(0.45, 0.7, patchy);
			}
			if (b3.x > 0.0) {
				float m = smoothstep(0.5, 0.78, patchy * 0.6 + fine * 0.4) * b3.x;
				tone = mix(tone, vec3(0.1, 0.115, 0.055), min(m, 1.0) * 0.55 * (0.4 + 0.6 * bump.z));
				tone = mix(tone, vec3(0.055, 0.05, 0.045), min(1.0, b3.x) * 0.34 * smoothstep(0.45, 0.8, cloud.r));
			}
			tone *= 0.88 + 0.24 * cloud.r;
			tone *= mix(vec3(0.36, 0.36, 0.4), vec3(1.0), vAir);
			diffuseColor.rgb = tone;
			diffuseColor.a = 1.0 - b3.z;`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'normal_fragment_maps',
			`#include <normal_fragment_maps>
			normal = leanBy(normal, -vViewPosition, vMetres, (bump.xy * 2.0 - 1.0) * b1.z);`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			/* glsl */ `${LIT}
			${cut ? 'if (!gl_FrontFacing) outgoingLight = b0.rgb * 0.45 + vec3(0.09, 0.075, 0.06) + 0.1 * (bump.z - 0.5);' : ''}
			#include <opaque_fragment>`,
		);
	});

const inkMaterial = (u: Uniforms, cut: boolean, width: number) =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), `desa-ink-${cut}-${width}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}`);
		s.vertexShader = swap(
			s.vertexShader,
			'begin_vertex',
			/* glsl */ `vPos = position;
			vec3 transformed = swing(position, ${kindOf});
			vec4 seen = vec4(transformed, 1.0);
			#ifdef USE_INSTANCING
			seen = instanceMatrix * seen;
			#endif
			float far = -(modelViewMatrix * seen).z;
			transformed += aOut.xyz * 2.0 * min(aState.w * 0.02, far * ${width});`,
		);
		s.vertexShader = swap(s.vertexShader, 'project_vertex', `#include <project_vertex>
		// leaves: the dark copy lies behind its neighbours, so a line is left only around the crown and its gaps
		if (texelFetch(uBahan, ivec2(int(${kindOf} + 0.5), 3), 0).g > 0.0) {
			vec4 behind = projectionMatrix * vec4(mvPosition.xyz * (1.0 + 0.4 / length(mvPosition.xyz)), 1.0);
			gl_Position.z = behind.z / behind.w * gl_Position.w;
		}
		if (aState.w <= 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);`);
		if (cut)
			s.fragmentShader = swap(swap(s.fragmentShader, 'common', '#include <common>\nuniform vec4 uPotong;\nvarying vec3 vPos;'), 'clipping_planes_fragment', 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;\n#include <clipping_planes_fragment>');
	});

const shadowMaterial = (u: Uniforms, cut: boolean) =>
	patch(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}), `desa-shadow-${cut}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `vPos = position;\nvec3 transformed = swing(position, ${kindOf});`);
		// sunlight goes through glass
		s.vertexShader = swap(s.vertexShader, 'project_vertex', `#include <project_vertex>\nif (texelFetch(uBahan, ivec2(int(${kindOf} + 0.5), 3), 0).b > 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);`);
		if (cut)
			s.fragmentShader = swap(swap(s.fragmentShader, 'common', '#include <common>\nuniform vec4 uPotong;\nvarying vec3 vPos;'), 'clipping_planes_fragment', 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;\n#include <clipping_planes_fragment>');
	});

type Mats = {body: THREE.Material; ink: THREE.Material; shadow: THREE.Material};
const made = new Map<string, Mats>();
/** Materials for one set of colours; the same colours share one material, a section cut gets its own. */
const useBahan = ({warna = {}, potong}: BahanOpts = {}): Mats => {
	const k = useKulit();
	const key = JSON.stringify(warna);
	return useMemo(() => {
		const hit = !potong && made.get(key);
		if (hit) return hit;
		const u: Uniforms = {uKulit: {value: k.color}, uRelief: {value: k.relief}, uBahan: {value: tableTexture(JSON.parse(key) as Warna)}, ...ANGIN, ...(potong ? {uPotong: potong} : {})};
		const m = {body: bodyMaterial(u, !!potong), ink: inkMaterial(u, !!potong, 0.0011), shadow: shadowMaterial(u, !!potong)};
		if (!potong) made.set(key, m);
		return m;
	}, [k, key, potong]);
};

/**
 * The whole desa in one place: every road, river, lot, building and tree, at real sizes in metres.
 * x = east, z = south, ground y = 0. A lot's own frame has its front at +z.
 * It should look grown, not planned: roads wind, houses scatter, sawah fills what is left. Public places are set by hand
 * below; houses, footpaths, trees and sawah grow around them from fixed seeds, so the desa is the same every time.
 * To move something, change it here, then run desa/check.sh.
 */

// ---------------------------------------------------------------------------
// Roads and water
// ---------------------------------------------------------------------------

type Road = {id: string; name: string; w: number; surface: 'aspal' | 'beton' | 'paving' | 'tanah'; line: P[]};
const road = (id: string, name: string, w: number, surface: Road['surface'], pts: P[]): Road => ({id, name, w, surface, line: smooth(pts)});
/** Open drain (got) beside the asphalt and concrete roads; the small ones have none. */
const gotOf = (r: Road) => (r.surface === 'aspal' || r.surface === 'beton' ? 0.6 : 0);
/** The point of a road nearest to x (or z), for roads that branch off it. */
const on = (r: Road, at: number, axis: 0 | 1 = 0): P => r.line.reduce((b, p) => (Math.abs(p[axis] - at) < Math.abs(b[axis] - at) ? p : b));

const desa = road('desa', 'Jalan Desa', 5.2, 'aspal', [[-420, 66], [-300, 22], [-215, 44], [-165, 28], [-122, 37], [-85, 39], [-48, 33], [-8, 37], [38, 30], [72, 37], [104, 45], [140, 36], [190, 14], [280, 30], [420, 4]]);
const utara = road('utara', 'Jalan Kampung Utara', 3.2, 'beton', [on(desa, -122), [-127, 8], [-117, -22], [-90, -43], [-56, -51], [-22, -43], [10, -53], [40, -47], [74, -59], [107, -51], [129, -27], [135, 4], on(desa, 143)]);
const selatan = road('selatan', 'Jalan Kampung Selatan', 2.8, 'paving', [on(desa, -134), [-131, 62], [-121, 95], [-86, 106], [-48, 95], [-14, 109], [28, 98], [62, 108], [100, 117], [140, 115], [163, 92], [157, 58], on(desa, 152)]);
const jembatan = road('jembatan', 'Jalan Jembatan', 3.8, 'aspal', [on(desa, 24), [30, 6], [23, -22], on(utara, 33), [29, -76], [37, -106], [35, -130]]);
const ROADS = {
	desa, utara, selatan, jembatan,
	masjid: road('masjid', 'Jalan Masjid', 3.4, 'aspal', [on(desa, -52), [-57, 10], [-50, -18], on(utara, -58)]),
	timur: road('timur', 'Gang Timur', 2.2, 'paving', [on(utara, 111), [117, -22], [108, 6], on(desa, 113)]),
	kopdes: road('kopdes', 'Gang Kopdes', 2.2, 'paving', [on(desa, -34), [-27, 52], [-41, 72], on(selatan, -36)]),
	smp: road('smp', 'Jalan SMP', 2.8, 'paving', [on(desa, 66), [59, 62], [64, 86], on(selatan, 58)]),
	makam: road('makam', 'Jalan Makam', 2, 'tanah', [on(utara, 76), [84, -75], [101, -83]]),
	buntuSelatan: road('buntu-selatan', 'Gang Buntu', 2, 'tanah', [on(selatan, -14), [-20, 128], [-6, 146], [-10, 160]]),
	buntuBarat: road('buntu-barat', 'Gang Buntu', 2, 'tanah', [on(selatan, -90), [-96, 126], [-84, 141]]),
	buntuTimur: road('buntu-timur', 'Gang Buntu', 2, 'tanah', [on(utara, -6, 1), [156, -14], [172, -2], [190, -10]]),
	buntuTenggara: road('buntu-tenggara', 'Gang Buntu', 2, 'tanah', [on(selatan, 64), [71, 130], [92, 143]]),
	sawah: road('sawah', 'Jalan Usaha Tani', 2.6, 'tanah', [[35, -130], [22, -165], [44, -215], [28, -270], [40, -340]]),
};
const ROAD_LIST: Road[] = Object.values(ROADS);

type Stream = {id: string; name: string; w: number; bank: number; depth: number; line: P[]};
const KALI: Stream = {id: 'kali', name: 'Kali', w: 7, bank: 3, depth: 2.4, line: smooth([[-420, -152], [-310, -104], [-225, -130], [-150, -103], [-92, -116], [-36, -95], [36, -109], [84, -127], [142, -104], [205, -122], [300, -88], [420, -112]])};
const IRIGASI: Stream = {id: 'irigasi', name: 'Irigasi', w: 1.5, bank: 0.4, depth: 0.9, line: smooth([[-152, -103], [-141, -62], [-150, -18], [-143, 32], [-151, 78], [-139, 130], [-154, 210], [-140, 330]])};
const STREAMS = [KALI, IRIGASI];

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

/** kampung = gable, limasan = hip with a ridge, joglo = low skirt with a steep crown, tajug = stacked pyramids. */
type RoofKind = 'kampung' | 'limasan' | 'joglo' | 'tajug' | 'datar';
type Part = {name?: string; at: P; size: [w: number, h: number, d: number]; rot?: number; roof?: RoofKind; roofH?: number; over?: number; open?: boolean; y?: number};
type PatchKind = 'paving' | 'rumput' | 'kolam' | 'pasir' | 'lapangan' | 'tanah' | 'aspal';
/** `soft`: an uneven outline instead of a neat rectangle. */
type Patch = {at: P; size: P; kind: PatchKind; soft?: boolean};
type Kind = 'umum' | 'rumah' | 'usaha' | 'terbuka';
type Place = Rect & {id: string; name?: string; kind: Kind; parts: Part[]; patches?: Patch[]; fence?: number; gate?: number; labelY?: number; path?: P[]};

const flag = (at: P): Part => ({name: 'tiang bendera', at, size: [0.12, 8, 0.12], roof: 'datar'});

/** The masjid turns to the qibla (24.5° north of west in Central Java), whatever way its lot lies. */
const MASJID_LOT = 83;
const QIBLA = 65.5 - MASJID_LOT;
const shaf = (at: P): P => toWorld({x: 0, z: -1, rot: QIBLA}, at);

const PUBLIC: Place[] = [
	{
		id: 'masjid', name: 'Masjid', kind: 'umum', x: -80, z: -4, w: 38, d: 40, rot: MASJID_LOT, fence: 1.2, gate: 8, labelY: 15,
		parts: [
			{name: 'ruang sholat', at: shaf([0, -4]), size: [16, 5, 16], rot: QIBLA, roof: 'tajug', roofH: 9, over: 1.2},
			{name: 'mihrab', at: shaf([0, -12.9]), size: [3, 3.6, 1.8], rot: QIBLA, roof: 'datar'},
			{name: 'serambi', at: shaf([0, 7.2]), size: [16, 3.6, 6], rot: QIBLA, roof: 'limasan', roofH: 2, over: 0.6, open: true},
			{name: 'tempat wudhu', at: [16, -14], size: [6, 3, 10], roof: 'datar'},
			{name: 'menara TOA', at: [-15, 13], size: [3, 18, 3], roof: 'tajug', roofH: 2.5, over: 0.4},
		],
		patches: [{at: [2, 15], size: [28, 9], kind: 'paving'}],
	},
	{id: 'makam', name: 'Makam', kind: 'terbuka', x: 115.5, z: -84, w: 21, d: 25, rot: -78, fence: 0.7, gate: 3, labelY: 4, parts: [{name: 'cungkup', at: [0, -9], size: [5, 2.8, 5], roof: 'limasan', roofH: 1.8, open: true}], patches: [{at: [0, 3], size: [17, 17], kind: 'tanah', soft: true}]},
	{
		id: 'lapangan', name: 'Lapangan', kind: 'terbuka', x: -16, z: -12.5, w: 59, d: 37, rot: 5, labelY: 3,
		parts: [{name: 'gawang barat', at: [-27, 0], size: [1.2, 2.44, 7.3], open: true}, {name: 'gawang timur', at: [27, 0], size: [1.2, 2.44, 7.3], open: true}],
		patches: [{at: [0, 0], size: [54, 33], kind: 'lapangan'}],
	},
	{id: 'voli', name: 'Lapangan voli', kind: 'terbuka', x: 124.6, z: -4, w: 13, d: 22, rot: 9, labelY: 3, parts: [{name: 'net', at: [0, 0], size: [9.5, 2.4, 0.08], open: true}], patches: [{at: [0, 0], size: [9, 18], kind: 'pasir'}]},
	{
		id: 'taman', name: 'Taman desa', kind: 'terbuka', x: -19, z: 20.4, w: 56, d: 16, rot: 2, labelY: 13,
		parts: [
			{name: 'gazebo', at: [18, -2], size: [4.5, 2.6, 4.5], rot: 20, roof: 'tajug', roofH: 2.2, open: true},
			{name: 'ayunan', at: [-24, -3], size: [4, 2.2, 1.6], rot: 14, open: true},
			{name: 'perosotan', at: [-18, 0], size: [1, 2, 3.5], rot: -30, open: true},
			{name: 'gerobak bakso', at: [5, 7], size: [1.6, 2, 0.8], roof: 'kampung', roofH: 0.4},
			{name: 'gerobak es', at: [9.5, 6.6], size: [1.6, 2, 0.8], rot: 12, roof: 'kampung', roofH: 0.4},
		],
		patches: [{at: [-4, 0], size: [15, 14], kind: 'tanah', soft: true}, {at: [-21, -1], size: [13, 10], kind: 'pasir', soft: true}, {at: [8, 6.4], size: [18, 3], kind: 'paving'}],
	},
	{
		id: 'balai-desa', name: 'Balai desa', kind: 'umum', x: 53, z: 5.5, w: 34, d: 40, rot: -6, fence: 1.1, gate: 7, labelY: 11,
		parts: [
			{name: 'pendopo', at: [0, 1], size: [14, 3.4, 14], roof: 'joglo', roofH: 6, over: 1.2, open: true},
			{name: 'kantor desa', at: [0, -14.5], size: [28, 3.6, 8], roof: 'limasan', roofH: 3, over: 0.9},
			flag([9, 14]),
		],
		patches: [{at: [0, 13.5], size: [30, 11], kind: 'paving'}],
	},
	{id: 'gedung-serbaguna', name: 'Gedung serbaguna', kind: 'umum', x: 88, z: 17, w: 20, d: 36, rot: 7, fence: 1.1, gate: 6, labelY: 11, parts: [{name: 'aula', at: [0, -6], size: [12, 5.6, 14], roof: 'kampung', roofH: 2.4, over: 0.8}, {name: 'teras', at: [0, 2.4], size: [4.5, 3.6, 2.8], roof: 'datar'}], patches: [{at: [0, 11], size: [18, 14], kind: 'paving'}]},
	{
		id: 'sd', name: 'SD', kind: 'umum', x: -92, z: 66.5, w: 52, d: 44, rot: 183, fence: 1.5, gate: 5, labelY: 9,
		parts: [
			{name: '4 ruang kelas', at: [0, -16.5], size: [36, 3.5, 9], roof: 'limasan', roofH: 2.8, over: 1},
			{name: '2 ruang kelas', at: [-20.5, 0], size: [9, 3.5, 20], roof: 'limasan', roofH: 2.6, over: 0.9},
			{name: 'kantor guru', at: [20.5, 0], size: [9, 3.5, 18], roof: 'limasan', roofH: 2.6, over: 0.9},
			{name: 'toilet', at: [22, -17], size: [4, 2.8, 7], roof: 'datar'},
			{name: 'kantin', at: [20.5, 14], size: [8, 2.7, 5], roof: 'kampung', roofH: 1.2},
			flag([0, 8]),
		],
		patches: [{at: [0, 2], size: [28, 24], kind: 'paving'}],
	},
	{
		id: 'smp', name: 'SMP', kind: 'umum', x: 109, z: 79.5, w: 74, d: 56, rot: 176, fence: 1.7, gate: 7, labelY: 13,
		parts: [
			{name: 'kelas 2 lantai', at: [0, -21.5], size: [56, 7.4, 10], roof: 'limasan', roofH: 3, over: 1},
			{name: 'kelas dan lab 2 lantai', at: [-31, 0], size: [10, 7.4, 30], roof: 'limasan', roofH: 3, over: 1},
			{name: 'perpustakaan dan kantor', at: [29, -1], size: [12, 3.8, 24], roof: 'limasan', roofH: 3, over: 1},
			{name: 'parkir motor', at: [26, 21], size: [18, 2.4, 5], roof: 'datar', open: true},
			{name: 'pos satpam', at: [-7, 24.5], size: [2.5, 2.8, 2.5], roof: 'datar'},
			flag([0, 14]),
		],
		patches: [{at: [-1, 2], size: [44, 32], kind: 'paving'}, {at: [-2, -5], size: [28, 15], kind: 'lapangan'}],
	},
	{id: 'kopdes', name: 'Kopdes Merah Putih', kind: 'umum', x: 33, z: 56, w: 40, d: 36, rot: 185, labelY: 12, parts: [{name: 'toko dan gudang', at: [0, -6], size: [30, 5, 20], roof: 'kampung', roofH: 3.4, over: 1.1}, flag([17, 14])], patches: [{at: [0, 10.8], size: [38, 13], kind: 'paving'}]},
	{
		id: 'pemancingan', name: 'Pemancingan', kind: 'usaha', x: -92, z: -71.5, w: 60, d: 44, rot: 9, gate: 6, labelY: 6,
		parts: [
			{name: 'warung makan', at: [-22, 13], size: [12, 3, 8], roof: 'limasan', roofH: 2.2, open: true},
			...([[-24, -19.5], [-15, -19.5], [-6, -19.5], [3, -19.5]] as P[]).map((at): Part => ({name: 'saung', at, size: [3, 2.4, 3], roof: 'kampung', roofH: 1.4, open: true})),
			...([[28.5, -12], [28.5, -4], [28.5, 4]] as P[]).map((at): Part => ({name: 'saung', at, size: [3, 2.4, 3], roof: 'kampung', roofH: 1.4, open: true})),
			{name: 'loket dan toilet', at: [10, 17], size: [6, 2.8, 4], roof: 'datar'},
		],
		patches: [{at: [-10.5, -6], size: [35, 23], kind: 'kolam', soft: true}, {at: [18, -4], size: [16, 23], kind: 'kolam', soft: true}, {at: [21, 15], size: [16, 12], kind: 'tanah', soft: true}],
	},
	{id: 'posyandu', name: 'Posyandu', kind: 'umum', x: -2, z: 50, w: 15, d: 17, rot: 178, fence: 1, gate: 3.5, labelY: 7, parts: [{name: 'posyandu', at: [0, -2], size: [9, 3.2, 8], roof: 'limasan', roofH: 2.2}]},
	{id: 'penggilingan-padi', name: 'Penggilingan padi', kind: 'usaha', x: 143, z: -53, w: 28, d: 28, rot: -42, labelY: 9, parts: [{name: 'gilingan', at: [-6, -4], size: [12, 5, 16], roof: 'kampung', roofH: 2.6}], patches: [{at: [7, -1], size: [12, 22], kind: 'paving'}]},
	{id: 'peternakan-kambing', name: 'Peternakan kambing', kind: 'usaha', x: 46.8, z: -84, w: 18, d: 18, rot: -72, fence: 1.1, gate: 3, labelY: 6, parts: [{name: 'kandang panggung', at: [-0.5, -3], size: [14, 3.6, 5.2], roof: 'kampung', roofH: 1.4, over: 0.7, open: true}, {name: 'gudang pakan', at: [6.4, 4.6], size: [3, 2.5, 3.6], roof: 'datar'}], patches: [{at: [-1.5, 4.5], size: [12, 7], kind: 'tanah', soft: true}]},
	{
		id: 'peternakan-sapi', name: 'Peternakan sapi', kind: 'usaha', x: -190, z: 8.4, w: 38, d: 32, rot: -4, fence: 1.2, gate: 5, labelY: 7,
		parts: [
			{name: 'kandang sapi', at: [-3, -7], size: [26, 3.6, 9.5], roof: 'kampung', roofH: 2, over: 0.9, open: true},
			{name: 'gudang pakan', at: [14.5, -8.5], size: [6, 3.6, 9], roof: 'kampung', roofH: 1.4, over: 0.5},
			{name: 'rumah penjaga', at: [-14, 9], size: [6, 2.9, 5], roof: 'kampung', roofH: 1.5, over: 0.5},
			{name: 'tempat kompos', at: [14, 6], size: [6, 2.4, 5], roof: 'datar', open: true},
		],
		patches: [{at: [1, 6], size: [20, 14], kind: 'tanah', soft: true}],
	},
	{
		id: 'peternakan-ayam', name: 'Peternakan ayam', kind: 'usaha', x: 221, z: -12, w: 34, d: 54, rot: -92, fence: 1.5, gate: 4.5, labelY: 8,
		parts: [
			{name: 'kandang ayam 1', at: [-9, -4], size: [8, 4.4, 40], roof: 'kampung', roofH: 1.9, over: 0.8, open: true},
			{name: 'kandang ayam 2', at: [6, -4], size: [8, 4.4, 40], roof: 'kampung', roofH: 1.9, over: 0.8, open: true},
			{name: 'gudang pakan', at: [-10, 22], size: [7, 3, 5], roof: 'kampung', roofH: 1.3, over: 0.4},
			{name: 'mess penjaga', at: [10, 22], size: [6, 2.9, 5], roof: 'kampung', roofH: 1.4, over: 0.4},
		],
		patches: [{at: [0, 20], size: [10, 10], kind: 'tanah', soft: true}],
	},
	{id: 'bengkel', name: 'Bengkel motor', kind: 'usaha', x: -83, z: 29.6, w: 9, d: 8, rot: 2, labelY: 6, parts: [{name: 'bengkel', at: [0, -0.6], size: [7, 3.2, 6], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'warung-1', name: 'Warung', kind: 'usaha', x: -66, z: 27.1, w: 8, d: 7.5, rot: -9, labelY: 6, parts: [{name: 'warung', at: [0, -0.6], size: [6, 2.8, 5], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'warung-2', name: 'Warung kopi', kind: 'usaha', x: 45, z: -55.4, w: 8, d: 7.5, rot: 14, labelY: 6, parts: [{name: 'warung', at: [0, -0.4], size: [6, 2.8, 5], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'pos-ronda-1', name: 'Pos ronda', kind: 'umum', x: -114, z: 30, w: 4, d: 4, rot: 8, labelY: 5, parts: [{name: 'pos', at: [0, 0], size: [2.5, 2.4, 2.5], roof: 'limasan', roofH: 1.2, over: 0.4, open: true}]},
	{id: 'pos-ronda-2', name: 'Pos ronda', kind: 'umum', x: 52, z: 99, w: 4, d: 4, rot: 16, labelY: 5, parts: [{name: 'pos', at: [0, 0], size: [2.5, 2.4, 2.5], roof: 'limasan', roofH: 1.2, over: 0.4, open: true}]},
];

const facing = (r: Road, x: number) => {
	const i = r.line.indexOf(on(r, x));
	const [dx, dz] = direction(r.line, i);
	return (Math.atan2(dx, dz) * 180) / Math.PI;
};
/** Gapura over Jalan Desa where the village starts: two pillars and a beam across the road. */
const GAPURA = {x: on(desa, -166)[0], z: on(desa, -166)[1], rot: facing(desa, -166), span: 8.4, h: 6, name: 'Gapura desa'};
const crossing = jembatan.line.reduce((b, p) => (lineDistance(KALI.line, p) < lineDistance(KALI.line, b) ? p : b));
const JEMBATAN = {x: crossing[0], z: crossing[1], rot: facing(jembatan, crossing[0]), w: 4.8, length: 16, name: 'Jembatan'};

// ---------------------------------------------------------------------------
// Houses: scattered along the roads and behind them
// ---------------------------------------------------------------------------

/** Room one house takes at normal size: building, a little yard and its extra rooms. */
const LOT = {w: 12, d: 15.4};
const HOUSE_TYPES: {name: string; share: number; old: boolean; parts: Part[]}[] = [
	{name: 'rumah limasan', share: 0.29, old: true, parts: [{at: [0, -1.2], size: [9, 3, 9], roof: 'limasan', roofH: 2.8, over: 0.8}, {name: 'teras', at: [0, 4.4], size: [7, 2.6, 2.2], roof: 'datar', open: true}]},
	{name: 'rumah kampung', share: 0.33, old: true, parts: [{at: [-1, -0.8], size: [7.5, 3, 10], roof: 'kampung', roofH: 2.4, over: 0.7}, {name: 'dapur', at: [4.4, -4], size: [2.8, 2.5, 4], roof: 'datar'}]},
	{name: 'rumah joglo', share: 0.12, old: true, parts: [{at: [0, -0.6], size: [10, 2.8, 10], roof: 'joglo', roofH: 4.6, over: 0.7}]},
	{name: 'rumah modern', share: 0.18, old: false, parts: [{at: [-1.5, -1.2], size: [7, 3.2, 10], roof: 'limasan', roofH: 2.2, over: 0.6}, {name: 'carport', at: [4, 1.6], size: [3, 2.6, 5.5], roof: 'datar', open: true}]},
	{name: 'rumah 2 lantai', share: 0.08, old: false, parts: [{at: [-1.4, -1.2], size: [7.2, 6.4, 10.2], roof: 'limasan', roofH: 2.2, over: 0.7}, {name: 'kanopi', at: [4, 1.6], size: [3, 2.6, 5.5], roof: 'datar', open: true}]},
];

/** Is a lot clear of roads, water, other lots and footpaths? */
const fits = (r: Rect, taken: Place[], room: number) => {
	const wide = {...r, w: r.w + room * 2, d: r.d + room * 2};
	return (
		taken.every((p) => Math.hypot(p.x - r.x, p.z - r.z) > 70 || (!overlap(wide, p) && (p.path ?? []).every((q) => rectDistance(r, q) > 1))) &&
		ROAD_LIST.every((q) => q.line.every((p) => rectDistance(r, p) > q.w / 2 + gotOf(q) + 0.3)) &&
		STREAMS.every((q) => q.line.every((p) => rectDistance(r, p) > q.w / 2 + q.bank + 2))
	);
};

const houses = (): Place[] => {
	const out: Place[] = [];
	const rnd = random(29);
	const between = (a: number, b: number) => a + rnd() * (b - a);
	const make = (x: number, z: number, rot: number, type: (typeof HOUSE_TYPES)[number]): Place => {
		const s = between(0.86, 1.14);
		const flip = rnd() < 0.5 ? -1 : 1;
		return {
			id: `rumah-${out.length + 1}`, kind: 'rumah', name: type.name, x, z, w: LOT.w * s, d: LOT.d * s, rot,
			parts: type.parts.map((p) => ({...p, at: [p.at[0] * flip * s, p.at[1] * s], size: [p.size[0] * s, p.size[1] * (0.94 + s * 0.06), p.size[2] * s]})),
			fence: rnd() < 0.3 ? 0.9 : undefined, gate: 3.4,
		};
	};
	const pickType = () => {
		let pick = rnd();
		return HOUSE_TYPES.find((h) => (pick -= h.share) < 0) ?? HOUSE_TYPES[0];
	};
	const inside = ([x, z]: P) => x > -136 && x < 186 && z > -100 && z < 158;
	// along the roads: uneven gaps and setbacks; old houses often face south, as Javanese houses traditionally do
	for (const r of ROAD_LIST) {
		if (r.id === 'sawah') continue;
		for (const side of [-1, 1]) {
			for (let i = Math.floor(between(4, 14)); i < r.line.length; ) {
				const [tx, tz] = direction(r.line, i);
				const [nx, nz] = [-tz * side, tx * side];
				const type = pickType();
				const toRoad = (Math.atan2(-nx, -nz) * 180) / Math.PI;
				const south = type.old && rnd() < 0.45;
				const rot = south ? between(-9, 9) : toRoad + between(-11, 11);
				const off = r.w / 2 + gotOf(r) + between(1, 7) + LOT.d / 2;
				const h = make(r.line[i][0] + nx * off, r.line[i][1] + nz * off, rot, type);
				const ok = inside([h.x, h.z]) && fits(h, [...PUBLIC, ...out], 0.45);
				if (ok) out.push(h);
				// neighbours stand close together, then comes a wide gap
				i += Math.round(!ok ? between(1, 4) : rnd() < 0.72 ? between(12.5, 16) : between(26, 46));
			}
		}
	}
	// behind them: houses with no road of their own, reached by a footpath
	for (let k = 0, n = 0; k < 9000 && n < 18; k++) {
		const type = pickType();
		const h = make(between(-134, 184), between(-98, 156), between(-14, 14) + (rnd() < 0.7 ? 0 : 90), type);
		const taken = [...PUBLIC, ...out];
		if (!inside([h.x, h.z]) || taken.some((p) => overlap(h, p)) || !fits(h, taken, 1.2)) continue;
		const door = toWorld(h, [0, h.d / 2 + 0.4]);
		const near = ROAD_LIST.filter((r) => r.id !== 'sawah').flatMap((r) => r.line).reduce((b, p) => (Math.hypot(p[0] - door[0], p[1] - door[1]) < Math.hypot(b[0] - door[0], b[1] - door[1]) ? p : b));
		const far = Math.hypot(near[0] - door[0], near[1] - door[1]);
		if (far < 9 || far > 55) continue;
		const bend: P = [(door[0] + near[0]) / 2 + between(-3, 3), (door[1] + near[1]) / 2 + between(-3, 3)];
		const path = smooth([door, bend, near]);
		if (!path.every((p) => taken.every((q) => rectDistance(q, p) > 0.9)) || !path.every((p) => rectDistance(h, p) > 0.1)) continue;
		out.push({...h, path});
		n++;
	}
	return out;
};
const HOUSES = houses();
const PLACES: Place[] = [...PUBLIC, ...HOUSES];
const PATHS = HOUSES.flatMap((h) => (h.path ? [h.path] : []));
const partRect = (place: Place, part: Part, grow = 0): Rect => {
	const [x, z] = toWorld(place, part.at);
	return {x, z, w: part.size[0] + grow * 2, d: part.size[2] + grow * 2, rot: place.rot + (part.rot ?? 0)};
};

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

type TreeKind = 'beringin' | 'mangga' | 'pisang' | 'bambu' | 'kelapa' | 'peneduh';
/** Height and crown radius. */
const TREE_SIZE: Record<TreeKind, [number, number]> = {beringin: [13, 7], mangga: [6, 2.7], pisang: [3.4, 1.4], bambu: [9, 2.6], kelapa: [11, 2.6], peneduh: [7, 2.6]};
type Tree = {kind: TreeKind; x: number; z: number; size: number};

const patchRect = (p: Place, q: Patch): Rect => {
	const [x, z] = toWorld(p, q.at);
	return {x, z, w: q.size[0], d: q.size[1], rot: p.rot};
};
/** Is this spot free of roads, paths, water, buildings and pools? */
const free = ([x, z]: P, room: number) =>
	ROAD_LIST.every((r) => lineDistance(r.line, [x, z]) > r.w / 2 + gotOf(r) + room) &&
	PATHS.every((l) => lineDistance(l, [x, z]) > 0.8 + room) &&
	STREAMS.every((s) => lineDistance(s.line, [x, z]) > s.w / 2 + s.bank + room) &&
	PLACES.every((p) => {
		if (rectDistance(p, [x, z]) > 6) return true;
		const solid = (r: Rect) => rectDistance(r, [x, z]) > room;
		return p.parts.every((q) => solid(partRect(p, q))) && (p.patches ?? []).filter((q) => q.kind !== 'rumput' && q.kind !== 'tanah').every((q) => solid(patchRect(p, q)));
	});

const trees = (): Tree[] => {
	const rnd = random(5);
	const out: Tree[] = [];
	const add = (kind: TreeKind, x: number, z: number, room = 0.5) => {
		const size = 0.78 + rnd() * 0.44;
		if (free([x, z], room) && out.every((t) => Math.hypot(t.x - x, t.z - z) > (TREE_SIZE[kind][1] + TREE_SIZE[t.kind][1]) * 0.55)) out.push({kind, x, z, size});
	};
	const taman = PUBLIC.find((p) => p.id === 'taman')!;
	const [bx, bz] = toWorld(taman, [-4, 0]);
	out.push({kind: 'beringin', x: bx, z: bz, size: 1});
	// loose shade around the lapangan, the taman and the public yards
	for (const [id, n] of [['lapangan', 26], ['taman', 14], ['sd', 9], ['smp', 11], ['balai-desa', 8], ['masjid', 8], ['gedung-serbaguna', 6], ['posyandu', 3], ['kopdes', 4], ['pemancingan', 14], ['makam', 16], ['penggilingan-padi', 5], ['voli', 6]] as [string, number][]) {
		const p = PUBLIC.find((q) => q.id === id)!;
		for (let i = 0; i < n; i++) {
			const edge = rnd() * 4;
			const u = rnd() - 0.5;
			const v = 0.5 - rnd() * 0.06;
			const at: P = edge < 1 ? [u, -v] : edge < 2 ? [u, v] : edge < 3 ? [-v, u] : [v, u];
			add(id === 'pemancingan' ? (rnd() < 0.6 ? 'kelapa' : 'pisang') : rnd() < 0.8 ? 'peneduh' : 'kelapa', ...toWorld(p, [at[0] * p.w, at[1] * p.d]), 0.3);
		}
	}
	// pekarangan: every house has a few fruit trees of its own
	for (const h of HOUSES)
		for (let i = 0, n = 1 + Math.floor(rnd() * 4); i < n; i++) {
			const a = rnd() * Math.PI * 2;
			const k = rnd();
			add(k < 0.36 ? 'mangga' : k < 0.66 ? 'pisang' : k < 0.86 ? 'kelapa' : 'bambu', h.x + Math.cos(a) * (6 + rnd() * 5), h.z + Math.sin(a) * (7 + rnd() * 5), 0.4);
		}
	// kebun: clumps in the open ground between the houses
	for (let c = 0; c < 46; c++) {
		const [cx, cz] = [-134 + rnd() * 318, -96 + rnd() * 250];
		if (Math.min(...HOUSES.map((h) => Math.hypot(h.x - cx, h.z - cz))) > 34) continue;
		const main = (['pisang', 'kelapa', 'mangga', 'bambu'] as const)[Math.floor(rnd() * 4)];
		for (let i = 0; i < 9; i++) add(rnd() < 0.7 ? main : 'pisang', cx + (rnd() - 0.5) * 20, cz + (rnd() - 0.5) * 18, 0.8);
	}
	// bamboo and coconut on the banks, in clumps with gaps
	for (const s of STREAMS)
		s.line.forEach((p, i) => {
			if (Math.abs(p[0]) > 210 || p[1] > 190 || Math.sin(i * 0.11) + Math.sin(i * 0.043) < 0.35 || rnd() > 0.3) return;
			const [tx, tz] = direction(s.line, i);
			const off = (rnd() < 0.5 ? -1 : 1) * (s.w / 2 + s.bank + 0.8 + rnd() * 3);
			add(s === KALI ? 'bambu' : 'kelapa', p[0] - tz * off, p[1] + tx * off, 0.2);
		});
	return out;
};
const GROWN = trees();
/** Nobody lets a tree stand in a gateway. */
const TREES = GROWN.filter((t) => PUBLIC.every((p) => {
	if (!p.gate) return true;
	const [x, z] = toLocal(p, [t.x, t.z]);
	return Math.abs(x) > p.gate / 2 + 1.2 || z < p.d / 2 - 9 || z > p.d / 2 + 8;
}));

// ---------------------------------------------------------------------------
// Sawah
// ---------------------------------------------------------------------------

/** One field: its near edge and far edge, both running west to east. */
type Petak = {top: P[]; bottom: P[]; tone: number};
/** Terraces follow slow curves, every field has its own width, and they reach right up to the yards. */
const SAWAH: Petak[] = (() => {
	const out: Petak[] = [];
	const rnd = random(3);
	const rows: number[] = [-340];
	while (rows[rows.length - 1] < 340) rows.push(rows[rows.length - 1] + 7 + rnd() * 7);
	const bend = (z: number, x: number) => z + 9 * Math.sin(x / 71 + z / 190) + 4 * Math.sin(x / 29 + z / 47);
	const open = (pts: P[]) =>
		pts.every(
			(p) =>
				ROAD_LIST.every((r) => lineDistance(r.line, p) > r.w / 2 + gotOf(r) + 0.7) &&
				STREAMS.every((s) => lineDistance(s.line, p) > s.w / 2 + s.bank + 0.3) &&
				PATHS.every((l) => lineDistance(l, p) > 1.2) &&
				PLACES.every((q) => Math.abs(q.x - p[0]) > 60 || rectDistance(q, p) > 3.5) &&
				GROWN.every((t) => Math.abs(t.x - p[0]) > 6 || Math.hypot(t.x - p[0], t.z - p[1]) > 1.8),
		);
	const field = (z0: number, z1: number, a: number, b: number, lean: number) => {
		const n = Math.max(2, Math.ceil((b - a) / 4));
		const edge = (z: number, inset: number, slip: number): P[] =>
			Array.from({length: n + 1}, (_, i) => {
				const x = a + 0.35 + ((b - a - 0.7) * i) / n + slip;
				return [x, bend(z, x) + inset];
			});
		const [top, bottom] = [edge(z0, 0.35, 0), edge(z1, -0.35, lean)];
		const mid = top.map((p, i): P => [(p[0] + bottom[i][0]) / 2, (p[1] + bottom[i][1]) / 2]);
		if (open([...top, ...mid, ...bottom])) return void out.push({top, bottom, tone: rnd()});
		if (b - a > 11) {
			const cut = a + (b - a) * (0.4 + rnd() * 0.2);
			field(z0, z1, a, cut, lean);
			field(z0, z1, cut, b, lean);
		}
	};
	for (let k = 0; k < rows.length - 1; k++) {
		const lean = (rnd() - 0.5) * 5;
		for (let x = -350 - rnd() * 20; x < 350; ) {
			const w = 13 + rnd() * rnd() * 30;
			field(rows[k], rows[k + 1], x, x + w, lean);
			x += w;
		}
	}
	// a lone scrap of field between the houses looks wrong: a field needs neighbours
	const middle = (p: Petak): P => {
		const k = Math.floor(p.top.length / 2);
		return [(p.top[k][0] + p.bottom[k][0]) / 2, (p.top[k][1] + p.bottom[k][1]) / 2];
	};
	const centres = out.map(middle);
	return out.filter((_, i) => centres.filter((c) => Math.hypot(c[0] - centres[i][0], c[1] - centres[i][1]) < 24).length > 4);
})();

type Slab = Rect & {kind: 'paving' | 'beton' | 'lapangan'; y: number; along: boolean; seed: number};
const BETON = ['kopdes', 'penggilingan-padi'];
const HALAMAN: Slab[] = PLACES.filter((p) => p.kind !== 'rumah').flatMap((p, n) => {
	const out: Slab[] = [];
	const slab = (at: [number, number], w: number, d: number, kind: Slab['kind'], y: number) => {
		const [x, z] = toWorld(p, at);
		out.push({x, z, w, d, rot: p.rot, kind, y, along: d > w, seed: (n * 0.137) % 1});
	};
	for (const q of p.patches ?? []) {
		if (q.kind === 'paving') {
			slab(q.at, ...q.size, BETON.includes(p.id) ? 'beton' : 'paving', 0.035);
			const front = q.at[1] + q.size[1] / 2;
			if (p.gate && p.d / 2 - front > 0.3) slab([0, (front + p.d / 2) / 2 + 0.05], p.gate - 0.5, p.d / 2 - front + 0.1, BETON.includes(p.id) ? 'beton' : 'paving', 0.034);
		}
		if (q.kind === 'lapangan' && p.id === 'smp') slab(q.at, ...q.size, 'lapangan', 0.055);
	}
	if (p.id === 'posyandu') slab([0, p.d / 2 - 3.2], 3, 6.4, 'paving', 0.035);
	return out;
});

/** x, z on the map (y up from the ground), rot in degrees like the layout, s: scale */
type Taruh = {nama: string; x: number; z: number; y?: number; rot: number; s?: number; /** stretch along its own x and y; a negative x mirrors it */ sx?: number; sy?: number; warna?: Warna; hanya?: string[]; /** from this many metres on, the lighter model `nama`-jauh stands in */ ringan?: number; /** beyond this many metres from the camera it is left out */ jauh?: number; tag?: string};

const lot = (id: string) => PLACES.find((p) => p.id === id)!;
/** Puts a model at a spot of a lot. */
const di = (p: Place, nama: string, at: P, rot = 0, more: Partial<Taruh> = {}): Taruh => {
	const [x, z] = toWorld(p, at);
	return {nama, x, z, rot: p.rot + rot, ...more};
};
/** The same, inside a building that itself stands at `at`, turned by `rot`. */
const dalam = (p: Place, at: P, rot: number, nama: string, local: P, turn = 0, more: Partial<Taruh> = {}): Taruh => {
	const [lx, lz] = toWorld({x: at[0], z: at[1], rot}, local);
	return di(p, nama, [lx, lz], rot + turn, more);
};

const peternakan = (): Taruh[] => {
	const out: Taruh[] = [];
	const r = random(81);
	const b = (lo: number, hi: number) => lo + r() * (hi - lo);
	// cattle: heads to the feed alley, some lying down
	const s = lot('peternakan-sapi');
	const sapi: P = [-3, -7];
	out.push(di(s, 'kandang-sapi', sapi), di(s, 'gudang-sapi', [14.5, -8.5], 0, {jauh: 260}), di(s, 'tempat-kompos', [14, 6], 0, {jauh: 260}), di(s, 'rumah-jaga', [-14, 9], 0));
	for (const side of [-1, 1]) {
		for (let i = 0; i < 13; i++) {
			if (r() < 0.12) continue;
			const po = r() < 0.55;
			const pose = r() < 0.27 ? 'baring' : r() < 0.55 ? 'makan' : 'berdiri';
			out.push(dalam(s, sapi, 0, `sapi-${po ? 'po' : 'simmental'}-${pose}`, [-12 + i * 2 + b(-0.15, 0.15), side * (pose === 'makan' ? 2.72 : 2.95)], (side > 0 ? 180 : 0) + b(-5, 5), {y: 0.16, s: b(0.92, 1.04), jauh: 170}));
		}
	}
	// goats: two rows, heads to the manger
	const k = lot('peternakan-kambing');
	const kam: P = [-0.5, -3];
	out.push(di(k, 'kandang-kambing', kam), di(k, 'gudang-kambing', [6.4, 4.6], -90, {jauh: 220}));
	for (let i = 0; i < 24; i++) {
		if (r() < 0.12) continue;
		const front = i % 2 === 0;
		const w = r() < 0.55 ? 'putih' : 'coklat';
		const pose = front ? (r() < 0.6 ? 'makan' : 'berdiri') : r() < 0.4 ? 'baring' : 'berdiri';
		out.push(dalam(k, kam, 0, `kambing-${w}-${pose}`, [-6.4 + (i / 2) * 1.06 + b(-0.15, 0.15), front ? 1.45 : b(-1.4, -0.7)], front ? b(-10, 10) : b(0, 360), {y: 0.95 + 0.05, s: b(0.88, 1.06), jauh: 120}));
	}
	// broilers: thousands in real life, a few hundred here
	const a = lot('peternakan-ayam');
	for (const [n, at] of [[1, [-9, -4]], [2, [6, -4]]] as [number, P][]) {
		out.push(di(a, 'kandang-ayam', at));
		for (let i = 0; i < 520; i++) {
			const pose = r();
			out.push(dalam(a, at, 0, pose < 0.45 ? 'ayam-putih-duduk' : pose < 0.7 ? 'ayam-putih-makan' : 'ayam-putih', [b(-3.7, 3.7), b(-19.6, 19.4)], b(0, 360), {y: 1.57, s: b(0.82, 1.08), jauh: 75, tag: `ayam${n}`}));
		}
	}
	out.push(di(a, 'gudang-ayam', [-10, 22], 0, {jauh: 260}), di(a, 'rumah-jaga', [10, 22], 0));
	return out;
};

// ---------------------------------------------------------------------------
// Fences
// ---------------------------------------------------------------------------

/** Panels of two metres round a lot, with a gap of `gate` metres in the middle of the front and the gate leaves standing open. */
const pagar = (p: Place, panel: (i: number) => string, more: {gerbang?: string; lebar?: number; tinggi?: number; jauh?: number} = {}): Taruh[] => {
	const out: Taruh[] = [];
	const gate = p.gate ?? 3;
	const side = (at: P, rot: number, L: number) => {
		const n = Math.max(1, Math.round(L / 2));
		const [c, s] = [Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)];
		for (let i = 0; i < n; i++) {
			const u = -L / 2 + ((i + 0.5) * L) / n;
			out.push(di(p, panel(i), [at[0] + u * c, at[1] - u * s], rot, {sx: L / n / 2, jauh: more.jauh ?? 200, sy: more.tinggi}));
		}
	};
	const [w, d] = [p.w / 2 - 0.12, p.d / 2 - 0.12];
	const f = w - gate / 2;
	side([-gate / 2 - f / 2, d], 0, f);
	side([gate / 2 + f / 2, d], 0, f);
	side([0, -d], 180, w * 2);
	side([w, 0], 90, d * 2);
	side([-w, 0], -90, d * 2);
	if (more.gerbang) {
		const leaf = more.lebar ?? 2.4;
		for (const s of [-1, 1]) {
			out.push(di(p, 'pilar-gerbang', [(s * gate) / 2 + s * 0.1, d], 0, {jauh: 200, sy: more.gerbang === 'gerbang-kecil' ? 0.75 : 1}));
			out.push(di(p, more.gerbang, [(s * gate) / 2 - s * 0.14, d], s > 0 ? 100 : 80, {sx: (gate / 2 - 0.2) / leaf, jauh: 200}));
		}
	}
	return out;
};

// ---------------------------------------------------------------------------
// Houses
// ---------------------------------------------------------------------------

const DINDING = ['#F8F1E1', '#EFE3C4', '#DDEBD6', '#D3E4E8', '#F3DCC4', '#F6E9A9', '#FAF8F2', '#E9D3D0', '#CFE3D2', '#E6DCC8', '#BFD9DC', '#F2D9A8'];
const LIS = ['#5E8F77', '#4C7FA6', '#A8563C', '#7C6A54', '#C08A3E', '#8D8F8C'];
const KUSEN = ['#6B4426', '#3F6E54', '#355F86', '#F1EDE2', '#7E3A2A', '#54402C'];
const MODEL: Record<string, [string, number]> = {'rumah limasan': ['rumah-limasan', 3], 'rumah kampung': ['rumah-kampung', 3], 'rumah joglo': ['rumah-joglo', 2], 'rumah modern': ['rumah-modern', 2], 'rumah 2 lantai': ['rumah-tingkat', 0]};
const CAT_BEAT = [['#C8202B', '#2B2D31'], ['#1F6FC0', '#F2F2EE'], ['#24262A', '#C8202B'], ['#F4F4F0', '#D43A2E'], ['#3E9B4F', '#24262A'], ['#E27CA0', '#F4F4F0']];
const CAT_NMAX = [['#22252B', '#3A3D43'], ['#EDEEEA', '#2A2C30'], ['#1E3358', '#24262A'], ['#6E1F28', '#24262A'], ['#6D7276', '#2A2C30']];

const r = random(417);
const b = (lo: number, hi: number) => lo + r() * (hi - lo);
const salah = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
/** A parked scooter: mostly Beat, some NMAX, in the colours they are sold in. */
const motor = (at: P, rot: number): Taruh => {
	const beat = r() < 0.66;
	const [a, c] = salah(beat ? CAT_BEAT : CAT_NMAX);
	return {nama: beat ? 'motor-beat' : 'motor-nmax', x: at[0], z: at[1], rot, warna: {'cat-motor': a, 'cat-motor2': c}, jauh: 130};
};
const sepeda = (at: P, rot: number): Taruh => ({nama: salah(['sepeda-1', 'sepeda-2']), x: at[0], z: at[1], rot, jauh: 90});

/** Ground already taken by something put down here. */
const terisi: {x: number; z: number; r: number}[] = [];
const kosong = (at: P, room: number) => free(at, room) && terisi.every((t) => Math.hypot(t.x - at[0], t.z - at[1]) > t.r + room) && TREES.every((t) => Math.abs(t.x - at[0]) > 3 || Math.hypot(t.x - at[0], t.z - at[1]) > room + 0.35);
const isi = (at: P, room: number) => void terisi.push({x: at[0], z: at[1], r: room});

const rumah = (): Taruh[] => {
	const out: Taruh[] = [];
	for (const h of HOUSES) {
		const s = h.w / 12;
		const [base, n] = MODEL[h.name!];
		const first = h.parts[h.name === 'rumah modern' || h.name === 'rumah 2 lantai' ? 0 : h.parts.length - 1];
		// the generator mirrors x; read back which way it went
		const normal = {'rumah kampung': 1, 'rumah modern': -1, 'rumah 2 lantai': -1}[h.name!] ?? 0;
		const flip = normal ? Math.sign(first.at[0]) * normal : r() < 0.5 ? -1 : 1;
		const cat = salah(DINDING);
		out.push({nama: n ? `${base}-${1 + Math.floor(r() * n)}` : base, x: h.x, z: h.z, rot: h.rot, s, sx: flip, sy: (0.9 + 0.1 * s) / s, warna: {dinding: cat, dinding2: salah(LIS), kusen: salah(KUSEN)}});
		const modern = normal === -1;
		if (h.fence) {
			const jenis = modern ? 'tembok' : r() < 0.6 ? 'bambu' : r() < 0.6 ? 'hidup' : 'tembok';
			out.push(...pagar(h, (i) => (jenis === 'bambu' ? `pagar-bambu-${1 + (i % 2)}` : `pagar-${jenis}`), {gerbang: jenis === 'tembok' ? 'gerbang-kecil' : undefined, lebar: 1.5, jauh: 140}));
		}
		const front = h.d / 2;
		const rel = (x: number, z: number): P => toWorld(h, [x, z]);
		// a scooter or two before the door
		if (r() < 0.55) {
			const m = r() < 0.3 ? 2 : 1;
			for (let i = 0; i < m; i++) {
				const at = modern ? rel(-flip * -4 * s + (i ? 0.45 : -0.45), 1.6 * s + i * 0.3) : rel((i ? 1 : -1) * 2.6 + b(-0.4, 0.4), front + b(-0.6, 0.4));
				if (modern || kosong(at, 0.7)) out.push(motor(at, h.rot + (modern ? b(-4, 4) : b(-60, 60)))), isi(at, 0.9);
			}
		}
		// what a yard gathers over the years, round the sides and the back
		const barang: [string[], number, number, number][] = [
			[['jemuran-1', 'jemuran-2', 'jemuran-3'], 0.6, 1.7, 70],
			[['sumur'], modern ? 0 : 0.3, 1.4, 120],
			[['kandang-kecil'], modern ? 0 : 0.34, 1.2, 100],
			[['tumpukan-kayu'], modern ? 0.05 : 0.34, 1.1, 90],
			[['lincak'], modern ? 0.05 : 0.35, 1.1, 90],
			[['tumpukan-bata'], 0.14, 1.2, 100],
			[['tumpukan-pasir'], 0.1, 1.5, 100],
		];
		for (const [names, chance, room, jauh] of barang) {
			if (r() > chance) continue;
			for (let k = 0; k < 14; k++) {
				const a = b(0, Math.PI * 2);
				const local: P = [Math.cos(a) * (h.w / 2 + b(-0.6, 3)), Math.sin(a) * (h.d / 2 + b(-0.6, 2.4))];
				if (local[1] > h.d / 2 - 1 && Math.abs(local[0]) < 3 && names[0] !== 'lincak') continue;
				if (h.fence && (Math.abs(Math.abs(local[0]) - h.w / 2) < room || Math.abs(Math.abs(local[1]) - h.d / 2) < room)) continue;
				const at = rel(...local);
				if (!kosong(at, room)) continue;
				if (HOUSES.some((q) => q !== h && q.fence && rectDistance(q, at) < room)) continue;
				out.push({nama: salah(names), x: at[0], z: at[1], rot: h.rot + (Math.abs(local[0]) > h.w / 2 - 1 ? 90 : 0) + b(-14, 14), jauh});
				isi(at, room);
				break;
			}
		}
		// hens, a cock and sometimes ducks
		const flock = r() < 0.6 ? Math.floor(b(3, 9)) : 0;
		const home = rel(b(-6, 6), front + b(0, 3));
		for (let i = 0; i < flock; i++) {
			const at: P = [home[0] + b(-3.4, 3.4), home[1] + b(-3.4, 3.4)];
			if (kosong(at, 0.15)) out.push({nama: i === 0 ? 'ayam-jago' : salah(['ayam-babon', 'ayam-babon-makan', 'ayam-babon-makan', 'ayam-hitam']), x: at[0], z: at[1], rot: b(0, 360), s: b(0.85, 1.1), jauh: 60});
		}
	}
	return out;
};

// ---------------------------------------------------------------------------
// Public places
// ---------------------------------------------------------------------------

const papan = (id: string, nama: string, x: number, back = -0.24): Taruh => di(lot(id), nama, [x, lot(id).d / 2 - back], 0, {jauh: 190});
const umum = (): Taruh[] => {
	const out: Taruh[] = [];
	const at = (id: string, nama: string, [x, z]: P, rot = 0, more: Partial<Taruh> = {}) => void out.push(di(lot(id), nama, [x, z], rot, more));
	const tembok = () => 'pagar-tembok';
	// masjid: turned to the qibla inside its lot
	const masjid = lot('masjid');
	const hall = masjid.parts[0];
	at('masjid', 'masjid', toWorld({x: 0, z: -1, rot: hall.rot!}, [0, 0]), hall.rot);
	at('masjid', 'tempat-wudhu', [16, -14], -90);
	at('masjid', 'menara-toa', [-15, 13]);
	out.push(...pagar(masjid, tembok, {gerbang: 'gerbang-besi', tinggi: 1.15}));
	for (let i = 0; i < 9; i++) out.push(motor(toWorld(masjid, [7 + i * 0.95 + b(-0.1, 0.1), 16.6 + b(-0.2, 0.2)]), masjid.rot + 180 + b(-6, 6)));
	for (let i = 0; i < 3; i++) out.push(sepeda(toWorld(masjid, [-6.6 - i * 0.8, 17]), masjid.rot + 180 + b(-8, 8)));

	// graves lie north to south whatever way the ground is cut
	const makam = lot('makam');
	at('makam', 'cungkup', [0, -9]);
	out.push(...pagar(makam, () => 'pagar-makam'), papan('makam', 'papan-makam', 4.4));
	for (let i = -6; i <= 6; i++)
		for (let j = -4; j <= 4; j++) {
			if (r() < 0.2) continue;
			const p: P = [makam.x + i * 1.55 + b(-0.15, 0.15), makam.z + j * 2.9 + b(-0.25, 0.25) + (i % 2) * 0.4];
			const [lx, lz] = toLocal(makam, p);
			if (Math.abs(lx) > makam.w / 2 - 1.7 || lz > makam.d / 2 - 2.6 || lz < -makam.d / 2 + 1.6 || (Math.abs(lx) < 4 && lz < -5)) continue;
			if (TREES.some((t) => Math.hypot(t.x - p[0], t.z - p[1]) < 1.2)) continue;
			out.push({nama: 'nisan', hanya: [`nisan${1 + Math.floor(r() * 4)}`], x: p[0], z: p[1], rot: b(-5, 5), s: b(0.86, 1.04), jauh: 150});
		}

	for (const s of [-1, 1]) at('lapangan', 'gawang', [s * 27, 0], -s * 90);
	at('voli', 'net-voli', [0, 0]);
	at('taman', 'gazebo', [18, -2], 20);
	at('taman', 'ayunan', [-24, -3], 14);
	at('taman', 'perosotan', [-18, 0], -30);
	at('taman', 'gerobak-bakso', [5, 7], 0, {jauh: 260});
	at('taman', 'gerobak-es', [9.5, 6.6], 12, {jauh: 260});
	for (const [x, z, t] of [[-9.6, 3.4, -55], [-9.4, -4, -125], [1.6, -4.4, 135], [2, 3.2, 60], [13.4, 3.6, 0], [23.6, 2.4, -20], [-13.6, -5, 40]]) at('taman', 'bangku-taman', [x, z], t, {jauh: 150});
	at('taman', 'tong-sampah', [15.6, 5.6], 8, {jauh: 120});
	for (let i = 0; i < 4; i++) out.push(motor(toWorld(lot('taman'), [-1.2 + i * 0.95, 7]), lot('taman').rot + 180 + b(-9, 9)));

	const balai = lot('balai-desa');
	at('balai-desa', 'pendopo', [0, 1]);
	at('balai-desa', 'kantor-desa', [0, -14.5]);
	at('balai-desa', 'tiang-bendera', [9, 14]);
	out.push(...pagar(balai, tembok, {gerbang: 'gerbang-besi'}), papan('balai-desa', 'papan-balai', -7.4));
	for (let i = 0; i < 6; i++) out.push(motor(toWorld(balai, [-15 + b(-0.1, 0.1), 5.6 - i * 1.0]), balai.rot + 90 + b(-6, 6)));
	at('balai-desa', 'tong-sampah', [14.4, 9.5], -90, {jauh: 120});

	const aula = lot('gedung-serbaguna');
	out.push(...pagar(aula, tembok, {gerbang: 'gerbang-besi'}));
	for (let i = 0; i < 5; i++) out.push(motor(toWorld(aula, [-8.6, 13 - i * 0.95]), aula.rot + 90 + b(-6, 6)));

	const sd = lot('sd');
	at('sd', 'sd-kelas-4', [0, -16.5]);
	at('sd', 'sd-kelas-2', [-20.5, 0], 90);
	at('sd', 'sd-kantor', [20.5, 0], -90);
	at('sd', 'sekolah-toilet', [22, -17], -90);
	at('sd', 'sekolah-kantin', [20.5, 14], -90);
	at('sd', 'tiang-bendera', [0, 8]);
	out.push(...pagar(sd, () => 'pagar-sekolah', {gerbang: 'gerbang-besi'}), papan('sd', 'papan-sd', -6.2));
	for (let i = 0; i < 9; i++) out.push(sepeda(toWorld(sd, [-21 + i * 0.75, 19.4]), sd.rot + b(-6, 6)));
	for (let i = 0; i < 4; i++) out.push(motor(toWorld(sd, [9.5 + i * 0.95, 19.2]), sd.rot + 180 + b(-6, 6)));
	for (const x of [-9, 9]) at('sd', 'bangku-taman', [x, -8.4], 0, {jauh: 150});
	at('sd', 'tong-sampah', [13.4, -10.2], 0, {jauh: 120});

	const smp = lot('smp');
	at('smp', 'smp-kelas-7', [0, -21.5]);
	at('smp', 'smp-lab', [-31, 0], 90);
	at('smp', 'smp-pustaka', [29, -1], -90);
	at('smp', 'sekolah-parkir', [26, 21], 180);
	at('smp', 'pos-satpam', [-7, 24.5], 0, {jauh: 260});
	at('smp', 'tiang-bendera', [0, 14]);
	for (const s of [-1, 1]) at('smp', 'ring-basket', [-2 + s * 12.4, -5], -s * 90);
	out.push(...pagar(smp, () => 'pagar-sekolah', {gerbang: 'gerbang-besi', tinggi: 1.1}), papan('smp', 'papan-smp', 7.2));
	for (let i = 0; i < 15; i++) if (r() < 0.85) out.push(motor(toWorld(smp, [18.4 + i * 1.05, 21 + b(-0.2, 0.2)]), smp.rot + b(-5, 5)));
	for (let i = 0; i < 10; i++) out.push(sepeda(toWorld(smp, [-25 + i * 0.8, 24.6]), smp.rot + b(-6, 6)));
	for (const x of [-14, 0, 14]) at('smp', 'bangku-taman', [x, -14.6], 0, {jauh: 150});
	at('smp', 'tong-sampah', [20.4, -12.4], 0, {jauh: 120});

	at('kopdes', 'tiang-bendera', [17, 14]);
	for (let i = 0; i < 7; i++) if (r() < 0.85) out.push(motor(toWorld(lot('kopdes'), [-13 + i * 1.05, 14.6]), lot('kopdes').rot + 180 + b(-6, 6)));
	at('kopdes', 'tong-sampah', [13, 6.4], 0, {jauh: 120});

	at('pemancingan', 'warung-makan', [-22, 13]);
	for (const x of [-24, -15, -6, 3]) at('pemancingan', 'saung', [x, -19.5], b(-4, 4), {jauh: 260});
	for (const z of [-12, -4, 4]) at('pemancingan', 'saung', [28.5, z], -90 + b(-4, 4), {jauh: 260});
	at('pemancingan', 'loket', [10, 17], 0, {jauh: 260});
	out.push(papan('pemancingan', 'papan-pancing', 5, 1.6));
	for (let i = 0; i < 6; i++) out.push(motor(toWorld(lot('pemancingan'), [16 + i * 1.05, 18.2]), lot('pemancingan').rot + 180 + b(-9, 9)));

	at('posyandu', 'posyandu', [0, -2]);
	out.push(...pagar(lot('posyandu'), tembok, {gerbang: 'gerbang-kecil', lebar: 1.5}));
	at('penggilingan-padi', 'gilingan-padi', [-6, -4]);
	at('bengkel', 'bengkel', [0, -0.6]);
	at('warung-1', 'warung-1', [0, -0.6]);
	at('warung-2', 'warung-2', [0, -0.4]);
	for (const [id, n] of [['bengkel', 3], ['warung-1', 2], ['warung-2', 3]] as [string, number][])
		for (let i = 0; i < n; i++) {
			const p = toWorld(lot(id), [-2.8 + i * 1.3 + b(-0.2, 0.2), lot(id).d / 2 - 0.1]);
			out.push(motor(p, lot(id).rot + 180 + b(-25, 25)));
		}
	for (const id of ['pos-ronda-1', 'pos-ronda-2']) at(id, 'pos-ronda', [0, 0]);
	out.push({nama: 'gapura', x: GAPURA.x, z: GAPURA.z, rot: GAPURA.rot + 180});

	// farms: their fences and boards
	out.push(...pagar(lot('peternakan-sapi'), () => 'pagar-kawat', {gerbang: 'gerbang-besi'}), papan('peternakan-sapi', 'papan-sapi', 5));
	out.push(...pagar(lot('peternakan-ayam'), () => 'pagar-kawat', {gerbang: 'gerbang-besi'}), papan('peternakan-ayam', 'papan-ayam', -4.8));
	out.push(...pagar(lot('peternakan-kambing'), (i) => `pagar-bambu-${1 + (i % 2)}`, {tinggi: 1.15}), papan('peternakan-kambing', 'papan-kambing', 3.6));
	return out;
};

// ---------------------------------------------------------------------------
// Along the roads
// ---------------------------------------------------------------------------

const arah = ([x, z]: P) => (Math.atan2(x, z) * 180) / Math.PI;
const lots: Rect[] = PLACES.filter((p) => p.fence || p.kind !== 'rumah');
/** A spot beside a road, clear of lots, drains, side roads and trees; null if there is none. */
const tepi = (q: Road, i: number, side: number, off: number, room: number): P | null => {
	const p = q.line[i];
	if (!p) return null;
	const [tx, tz] = direction(q.line, i);
	const d = q.w / 2 + gotOf(q) + off;
	const at: P = [p[0] - tz * side * d, p[1] + tx * side * d];
	const clear = ROAD_LIST.every((o) => o === q || lineDistance(o.line, at) > o.w / 2 + gotOf(o) + room) && PATHS.every((l) => lineDistance(l, at) > 0.6 + room) && lots.every((l) => rectDistance(l, at) > room * 0.6) && HOUSES.every((h) => h.parts.every((x) => rectDistance(partRect(h, x), at) > room + 0.5)) && terisi.every((t) => Math.hypot(t.x - at[0], t.z - at[1]) > t.r + room);
	return clear ? at : null;
};

type Tiang = {x: number; z: number; /** direction of the road here */ dir: P};
/** One chain of poles per road; wires hang between neighbours. */
const TIANG: Tiang[][] = [];
const tiang = (): Taruh[] => {
	const out: Taruh[] = [];
	const step = 34;
	for (const [k, [q, side]] of ([[ROADS.desa, -1], [ROADS.utara, 1], [ROADS.selatan, -1], [ROADS.masjid, 1], [ROADS.kopdes, 1], [ROADS.smp, -1], [ROADS.jembatan, 1], [ROADS.timur, 1]] as [Road, number][]).entries()) {
		const chain: Tiang[] = [];
		for (let i = q === ROADS.desa ? 70 : 9; i < q.line.length - 6; i += step) {
			if (Math.abs(q.line[i][0]) > 330) continue;
			let spot: P | null = null;
			let j = i;
			for (const d of [0, 2, -2, 4, -4, 6, -6, 9, -9, 12]) if (!spot) (spot = tepi(q, (j = i + d), side, 0.55, 0.3));
			if (!spot || TREES.some((t) => Math.hypot(t.x - spot![0], t.z - spot![1]) < 0.9)) continue;
			const dir = direction(q.line, j);
			chain.push({x: spot[0], z: spot[1], dir});
			isi(spot, 0.4);
			// the model's wires leave along x and its lamp hangs over +z
			const turn = arah([-dir[1] * -side, dir[0] * -side]);
			const n = chain.length;
			out.push({nama: n % 6 === 3 ? 'tiang-trafo' : (k === 0 || n % 2) ? 'tiang-listrik' : 'tiang-listrik-2', x: spot[0], z: spot[1], rot: turn, jauh: 260});
		}
		TIANG.push(chain);
	}
	return out;
};

const jalan = (): Taruh[] => {
	const out: Taruh[] = [];
	const rambu = (q: Road, x: number, side: number, nama: string, towards: number) => {
		const i0 = q.line.indexOf(on(q, x));
		for (const d of [0, 3, -3, 6, -6, 9]) {
			const at = tepi(q, i0 + d, side, 0.45, 0.3);
			if (!at) continue;
			const t = direction(q.line, i0 + d);
			out.push({nama, x: at[0], z: at[1], rot: arah([t[0] * towards, t[1] * towards]), jauh: 160});
			return isi(at, 0.3);
		}
	};
	// signs face the traffic on their side: people ride on the left
	rambu(ROADS.desa, -128, -1, 'rambu-sekolah', -1);
	rambu(ROADS.desa, -56, 1, 'rambu-sekolah', 1);
	rambu(ROADS.desa, 74, -1, 'rambu-sekolah', -1);
	rambu(ROADS.desa, 150, 1, 'rambu-sekolah', 1);
	rambu(ROADS.jembatan, 27, -1, 'rambu-hati', 1);
	rambu(ROADS.desa, -178, -1, 'rambu-hati', -1);
	rambu(ROADS.desa, -47, 1, 'rambu-jalan', 1);
	rambu(ROADS.desa, 30, 1, 'rambu-jalan', 1);
	rambu(ROADS.utara, -52, 1, 'rambu-jalan', 1);
	// umbul-umbul towards the gapura and before the balai desa
	for (const x of [-196, -190, -184, -178, 36, 41, 60, 66]) for (const side of [-1, 1]) {
		const q = ROADS.desa;
		const i = q.line.indexOf(on(q, x));
		const at = tepi(q, i, side, 0.3, 0.25);
		if (at) out.push({nama: 'umbul-umbul', x: at[0], z: at[1], rot: arah(direction(q.line, i)) - 90 + b(-14, 14), s: b(0.94, 1.06), jauh: 180}), isi(at, 0.2);
	}
	// fields: huts and scarecrows
	const near = SAWAH.filter((q) => Math.abs(q.top[0][0]) < 260 && Math.abs(q.top[0][1]) < 230);
	near.forEach((q, i) => {
		const k = Math.floor(q.top.length / 2);
		const mid: P = [(q.top[k][0] + q.bottom[k][0]) / 2, (q.top[k][1] + q.bottom[k][1]) / 2];
		if (i % 23 === 7 && q.top.length > 3) out.push({nama: 'gubuk-sawah', x: q.top[1][0], z: q.top[1][1] + 1.6, rot: b(-30, 30), jauh: 260});
		else if (q.tone > 0.5 && q.tone < 0.93 && i % 5 === 2) out.push({nama: 'orang-orangan', x: mid[0], z: mid[1], rot: b(0, 360), jauh: 150});
	});
	// ducks in the irrigation canal's fields
	for (const g of [60, 120, 175, 230]) {
		const p = IRIGASI.line[g];
		if (!p) continue;
		for (let i = 0; i < 14; i++) out.push({nama: 'bebek', x: p[0] - 5 + b(-2.6, 2.6), z: p[1] + b(-4, 4), rot: 200 + b(-40, 40), y: 0.02, s: b(0.9, 1.08), jauh: 90});
	}
	return out;
};

// ---------------------------------------------------------------------------
// Trees made here (the approved ones are in Pohon.tsx)
// ---------------------------------------------------------------------------

const TINGGI: Record<string, number> = {'kelapa-1': 11, 'kelapa-2': 9.4, 'ketapang-1': 7.2, 'ketapang-2': 6.4, flamboyan: 6.6, mahoni: 7.6};
const pohon = (): Taruh[] =>
	TREES.filter((t) => t.kind === 'kelapa' || t.kind === 'peneduh').map((t, i) => {
		const nama = t.kind === 'kelapa' ? `kelapa-${1 + (i % 2)}` : salah(['ketapang-1', 'ketapang-2', 'flamboyan', 'mahoni', 'mahoni']);
		return {nama, x: t.x, z: t.z, rot: b(0, 360), s: ((t.kind === 'kelapa' ? 10.4 : 7.2) * t.size) / TINGGI[nama], ringan: 55, tag: 'pohon'};
	});

const SUSUNAN: Taruh[] = [...peternakan(), ...umum(), ...rumah(), ...tiang(), ...jalan(), ...pohon()];

type V3 = [number, number, number];
type Key = [p: V3, look: V3];
type Shot = {id: string; nama: string; seconds: number; keys: Key[]; fov?: number; reach?: number};

const at = (id: string, [x, z]: P, y: number): V3 => {
	const [wx, wz] = toWorld(PLACES.find((q) => q.id === id)!, [x, z]);
	return [wx, y, wz];
};
/** Along a road from one x (or z) to another, looking ahead. `aside`: metres to the right of the middle. */
const ride = (q: Road, from: number, to: number, y: number, o: {axis?: 0 | 1; ahead?: number; aside?: number; lookY?: number; turn?: number} = {}): Key[] => {
	const [a, b] = [q.line.indexOf(on(q, from, o.axis)), q.line.indexOf(on(q, to, o.axis))];
	const s = Math.sign(b - a);
	const n = Math.max(3, Math.round(Math.abs(b - a) / 4));
	const spot = (i: number, side: number, h: number): V3 => {
		const k = Math.max(0, Math.min(q.line.length - 1, Math.round(i)));
		const [tx, tz] = direction(q.line, k);
		return [q.line[k][0] - tz * s * side, h, q.line[k][1] + tx * s * side];
	};
	return Array.from({length: n + 1}, (_, j) => {
		const i = a + ((b - a) * j) / n;
		return [spot(i, o.aside ?? -0.9, y), spot(i + s * (o.ahead ?? 16), (o.aside ?? -0.9) + (o.turn ?? 0), o.lookY ?? y - 0.1)];
	});
};
/** Inside the masjid, which stands turned to the qibla in its lot. */
const shafOfKeliling = (p: P, y: number) => at('masjid', toWorld({x: 0, z: -1, rot: PLACES.find((q) => q.id === 'masjid')!.parts[0].rot!}, p), y);
const kopdes = (p: P, y: number) => at('kopdes', p, y);

const SHOTS: Shot[] = [
	{id: 'gapura', nama: 'Gapura desa', seconds: 9, keys: ride(ROADS.desa, GAPURA.x - 34, GAPURA.x + 22, 2.1, {lookY: 2.7})},
	{id: 'sd', nama: 'SD Negeri 1', seconds: 6, keys: [[at('sd', [1.6, 30], 2.4), at('sd', [0, 6], 2.8)], [at('sd', [-1.6, 20], 2.1), at('sd', [-1, -4], 2.6)], [at('sd', [-4.4, 8], 1.9), at('sd', [-2, -14], 2.2)]]},
	{id: 'kelas', nama: 'Ruang kelas', seconds: 4.5, keys: [[at('sd', [-1.0, -14.9], 1.9), at('sd', [-6.4, -20.5], 1.2)], [at('sd', [-2.4, -15.4], 1.75), at('sd', [-6.6, -21], 1.35)]], fov: 62, reach: 24},
	{id: 'masjid', nama: 'Masjid Al-Ikhlas', seconds: 7, keys: [[at('masjid', [0.6, 25], 2.8), at('masjid', [0, 0], 5.2)], [at('masjid', [1.4, 18], 2.3), at('masjid', [0, 0], 4.4)], [at('masjid', [0.6, 11.5], 2), at('masjid', [-1.5, -2], 2.7)]]},
	{id: 'masjid-dalam', nama: 'Ruang sholat', seconds: 4.5, keys: [[shafOfKeliling([0.5, 2.6], 2), shafOfKeliling([0, -10], 2)], [shafOfKeliling([0.2, 0.6], 1.9), shafOfKeliling([0, -11], 1.9)]], fov: 64, reach: 26},
	{id: 'kampung-utara', nama: 'Kampung utara', seconds: 7.5, keys: ride(ROADS.utara, -52, 4, 2, {lookY: 1.9, aside: -0.3, ahead: 13})},
	{id: 'pemancingan', nama: 'Pemancingan', seconds: 6, keys: [[at('pemancingan', [9, 6], 2.1), at('pemancingan', [-8, -18], 1)], [at('pemancingan', [3, -1.5], 1.5), at('pemancingan', [-10, -19.5], 1.1)], [at('pemancingan', [-3, -8], 1.35), at('pemancingan', [-15, -19.5], 1.1)]]},
	{id: 'jembatan', nama: 'Jembatan dan sawah', seconds: 7, keys: ride(ROADS.jembatan, -72, -122, 2.1, {axis: 1, lookY: 1.8, aside: 0, ahead: 12})},
	{id: 'kambing', nama: 'Peternakan kambing', seconds: 5, keys: [[at('peternakan-kambing', [-7, 6.5], 1.9), at('peternakan-kambing', [-1, -3], 1.5)], [at('peternakan-kambing', [-3.4, 4.2], 1.75), at('peternakan-kambing', [2, -3], 1.45)]], reach: 26},
	{id: 'taman', nama: 'Taman desa', seconds: 7, keys: [[at('taman', [23, 6.4], 2), at('taman', [6, 5], 1.9)], [at('taman', [13.6, 5.2], 1.8), at('taman', [1, 2], 2.6)], [at('taman', [7.4, 3.2], 1.7), at('taman', [-5, 0], 4)]]},
	{id: 'balai-desa', nama: 'Balai desa', seconds: 6.5, keys: [[at('balai-desa', [3, 24], 2.2), at('balai-desa', [0, 0], 4)], [at('balai-desa', [1, 14], 2), at('balai-desa', [0, 0], 3)], [at('balai-desa', [0.8, 6.4], 1.8), at('balai-desa', [-1.2, -6], 2.6)]]},
	{id: 'kopdes', nama: 'Kopdes Merah Putih', seconds: 5.5, keys: [[kopdes([13, 18.5], 2.2), kopdes([2, 3], 2.6)], [kopdes([3, 14.5], 1.9), kopdes([-3, 3], 2.1)], [kopdes([-3, 11.5], 1.75), kopdes([-6, 2], 1.7)]]},
	{id: 'smp', nama: 'SMP Negeri 2', seconds: 6, keys: [[at('smp', [1, 32], 2.4), at('smp', [0, 0], 4)], [at('smp', [4.6, 19], 2.1), at('smp', [-6, -12], 3.6)], [at('smp', [5, 10], 1.9), at('smp', [-7, -14], 3.2)]]},
	{id: 'kampung-selatan', nama: 'Kampung selatan', seconds: 8, keys: ride(ROADS.selatan, -46, 16, 1.9, {lookY: 1.8, aside: 0, ahead: 12})},
	{id: 'sapi', nama: 'Peternakan sapi', seconds: 5, keys: [[at('peternakan-sapi', [8.8, -6.7], 2.05), at('peternakan-sapi', [0, -9], 1.2)], [at('peternakan-sapi', [4.6, -7], 1.85), at('peternakan-sapi', [-4, -9.4], 1.1)]], fov: 62, reach: 30},
	{id: 'ayam', nama: 'Peternakan ayam', seconds: 5, keys: [[at('peternakan-ayam', [-10.4, 14.4], 2.9), at('peternakan-ayam', [-8.8, 2], 1.8)], [at('peternakan-ayam', [-10.4, 9], 2.7), at('peternakan-ayam', [-8.8, -5], 1.7)]], fov: 62, reach: 30},
	{id: 'udara', nama: 'Desa Sumber Asri', seconds: 11, keys: [[[37, 5, 34], [0, 3.4, 18]], [[42, 24, 62], [-8, 5, 8]], [[52, 58, 140], [-24, 9, -20]], [[62, 95, 235], [-45, 12, -60]]], fov: 48},
];
const DETIK = SHOTS.reduce((s, q) => s + q.seconds, 0);

/** The shot at a moment, and its camera: smooth through its keys, easing in and out only a little so the ride keeps moving. */
const kelilingAt = (t: number): {shot: Shot; u: number; p: V3; look: V3} => {
	let rest = Math.max(0, Math.min(DETIK - 1e-6, t));
	const shot = SHOTS.find((q) => (rest < q.seconds ? true : ((rest -= q.seconds), false)))!;
	const u = rest / shot.seconds;
	const eased = u * 0.7 + 0.3 * u * u * (3 - 2 * u);
	const n = shot.keys.length - 1;
	const x = eased * n;
	const i = Math.min(n - 1, Math.floor(x));
	const v = x - i;
	const mix = (k: 0 | 1): V3 =>
		[0, 1, 2].map((a) => {
			const g = (j: number) => (j < 0 ? 2 * shot.keys[0][k][a] - shot.keys[1][k][a] : j > n ? 2 * shot.keys[n][k][a] - shot.keys[n - 1][k][a] : shot.keys[j][k][a]);
			const [a0, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
			return 0.5 * (2 * b + (c - a0) * v + (2 * a0 - 5 * b + 4 * c - d) * v * v + (3 * b - 3 * c + d - a0) * v ** 3);
		}) as V3;
	return {shot, u, p: mix(0), look: mix(1)};
};

type AsetProps = {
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
const sejauh = (geo: THREE.BufferGeometry, tingkat: number): THREE.BufferGeometry => (tingkat ? ((geo.userData.jauh as THREE.BufferGeometry[] | undefined)?.[tingkat - 1] ?? geo) : geo);
const Aset: React.FC<AsetProps> = ({nama, warna, buang = [], hanya, potong, ink = true, cast = true, dalam = true, tingkat = 0}) => {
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

/**
 * The land of the desa: ground, roads, water, rice fields and everything that grows low. Shapes come from
 * source/lahan.py; grass and rice are planted around the camera, dense nearby and sparser further off.
 */

const layer = (n: string) => table.kulit.indexOf(n).toFixed(1);

// ---------------------------------------------------------------------------
// Ground maps
// ---------------------------------------------------------------------------

let maps: Promise<[THREE.Texture, THREE.Texture]> | null = null;
const loadMap = async (n: string) => {
	const t = await new THREE.TextureLoader().loadAsync(gambar(n));
	t.colorSpace = THREE.NoColorSpace;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	t.anisotropy = 8;
	return t;
};
const useMaps = () => use((maps ??= Promise.all([loadMap('lahan-a'), loadMap('lahan-b')])));

const HEAD = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uKulit;
uniform sampler2DArray uRelief;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uT;
varying vec4 vState;
varying float vKind;
varying vec2 vMetres;
varying vec3 vPos;
vec3 bump;
vec3 tone;
float vAir;
float gShine;
float gMirror;
float gRough;
${LIGHT}
vec3 skin(vec2 m, float k) { return texture(uKulit, vec3(m, k)).rgb; }
vec3 rel(vec2 m, float k) { return texture(uRelief, vec3(m, k)).xyz; }
vec3 stain(vec2 m) { return texture(uRelief, vec3(m, ${NODA})).rgb; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
const vec3 EARTH = vec3(0.24, 0.18, 0.12);

/** Grass on soil. mown: 0 wild, 1 short; soil: 0 grass, 1 bare. */
void ground(vec2 p, float soil, float damp, float mown, float shade) {
	vec3 c0 = stain(p * 0.021), c1 = stain(p.yx * 0.093 + 0.3), c2 = stain(p * 0.47);
	vec3 g = skin(p * 0.9, ${layer('rumput')}) * 0.6 + skin(p.yx * 0.37 + 0.2, ${layer('rumput')}) * 0.4;
	vec3 lush = mix(vec3(0.74, 0.95, 0.5), vec3(1.12, 1.08, 0.62), smoothstep(0.35, 0.7, c0.r * 0.5 + c1.g * 0.5));
	vec3 grass = g * lush * 1.42;
	grass = mix(grass, g * vec3(1.5, 1.2, 0.6), smoothstep(0.62, 0.85, c1.r) * 0.35);
	grass = mix(grass, g * vec3(0.95, 1.22, 0.55) * 1.35, mown * 0.6);
	vec3 s = skin(p * 0.8, ${layer('tanah')}) * 0.55 + skin(p.yx * 0.31, ${layer('tanah')}) * 0.45;
	vec3 dust = mix(s * vec3(1.5, 1.5, 1.5), vec3(0.38, 0.3, 0.205), 0.45);
	dust = mix(dust, dust * vec3(0.8, 0.84, 0.8), smoothstep(0.4, 0.7, c2.g));
	dust *= 0.8 + 0.4 * c1.r;
	vec3 h = rel(p * 0.8, ${layer('tanah')}), hg = rel(p * 0.9, ${layer('rumput')});
	float k = smoothstep(0.32, 0.68, soil + (h.z - hg.z) * 0.35 + (c2.b - 0.5) * 0.3);
	tone = mix(grass, dust, k);
	// fallen leaves and wear under the trees
	tone = mix(tone, vec3(0.22, 0.14, 0.07), shade * smoothstep(0.55, 0.7, c2.g) * 0.6);
	tone *= 1.0 - 0.45 * damp * (0.6 + 0.4 * c1.r);
	tone *= 0.86 + 0.28 * c0.r;
	bump = mix(hg, h, k);
	gRough = mix(0.8, 0.9, k);
	gShine = 0.05 * damp;
	gMirror = 0.1 * damp * smoothstep(0.55, 0.75, c1.b);
}`;

const TONE = /* glsl */ `
int kind = int(vKind + 0.5);
vec2 p = vPos.xz;
vAir = vState.x;
gShine = 0.0; gMirror = 0.0; gRough = 1.0;
bump = vec3(0.5);
if (kind == 0) {
	vec2 st = vec2((p.x - ${box.x0.toFixed(1)}) / ${(box.x1 - box.x0).toFixed(1)}, (p.y - ${box.z0.toFixed(1)}) / ${(box.z1 - box.z0).toFixed(1)});
	bool in_ = st.x > 0.001 && st.x < 0.999 && st.y > 0.001 && st.y < 0.999;
	vec3 a = in_ ? texture2D(uA, st).rgb : vec3(0.08, 1.0, 0.0);
	vec3 b = in_ ? texture2D(uB, st).rgb : vec3(0.0);
	if (a.g < 0.5) discard;
	float bank = smoothstep(-0.25, -1.3, vPos.y);
	ground(p, max(a.r, bank * 0.9), max(a.b, bank * 0.8), b.r, b.g);
} else if (kind == 1) {
	// a field: water over mud after planting, wet soil between the green, dry cracked soil when ripe
	float t = vState.y;
	vec3 c = stain(p * 0.07), c1 = stain(p * 0.61);
	vec3 mud = skin(p * 0.7, ${layer('tanah')}) * vec3(0.8, 0.78, 0.72);
	bump = rel(p * 0.7, ${layer('tanah')});
	float wet = t < 0.3 ? 1.0 : t < 0.72 ? 0.55 : 0.0;
	tone = mix(mud * (t > 0.72 ? 1.7 : 1.0), vec3(0.16, 0.17, 0.11), wet * 0.55);
	tone *= 0.8 + 0.4 * c.r;
	// from afar the crop itself gives the colour
	float far = smoothstep(60.0, 190.0, length(vViewPosition));
	vec3 crop = t < 0.3 ? mix(tone, vec3(0.2, 0.32, 0.08), 0.35) : t < 0.72 ? mix(vec3(0.13, 0.29, 0.045), vec3(0.24, 0.4, 0.07), c.g) : t < 0.93 ? vec3(0.45, 0.36, 0.09) : vec3(0.4, 0.31, 0.16);
	crop *= 0.75 + 0.5 * c1.b;
	tone = mix(tone, crop, (t < 0.3 ? 0.4 : 1.0) * max(far, 0.35));
	float open = smoothstep(0.38, 0.52, c.g + (c1.b - 0.5) * 0.2) * wet * (1.0 - 0.6 * far * step(0.3, t));
	gMirror = 0.55 * open; gShine = 0.3 * open;
	gRough = mix(0.8, 0.05, open);
} else if (kind == 2) {
	float side = smoothstep(0.2, 0.05, vPos.y);
	ground(p, 0.35 + 0.5 * side + 0.3 * (stain(p * 0.3).g - 0.5), 0.5 * side, 0.3, 0.0);
} else if (kind <= 4) {
	// worn asphalt. s: metres along, u: metres from the middle
	float s = vMetres.x, u = vMetres.y, w = vState.w * 10.0, seed = vState.y * 97.0;
	vec3 c0 = stain(vec2(s * 0.03, u * 0.08) + seed), c1 = stain(vec2(s, u) * 0.17 + seed), c2 = stain(vec2(s, u) * 0.73);
	bump = rel(vec2(s, u), ${layer('aspal')});
	vec3 base = skin(vec2(s, u), ${layer('aspal')}) * 0.7 + skin(vec2(u, s) * 0.41, ${layer('aspal')}) * 0.3;
	tone = mix(base, vec3(0.17, 0.165, 0.165), 0.25) * vec3(1.25, 1.22, 1.18) * (0.78 + 0.4 * c0.r);
	float lane = exp(-pow((abs(u) - w * 0.24) / (w * 0.11), 2.0));
	tone *= 1.0 + 0.1 * lane - 0.12 * exp(-u * u * 3.0) * c1.r;
	gRough = 1.0 - 0.4 * lane;
	// patches of newer asphalt, laid in rectangles with a tarred seam
	for (int k = 0; k < 2; k++) {
		float len = k == 0 ? 7.0 : 11.0;
		float cell = floor(s / len) + float(k) * 31.0;
		if (hash(vec2(cell, seed)) < 0.42) {
			vec2 mid = vec2((floor(s / len) + 0.3 + 0.4 * hash(vec2(cell, seed + 1.0))) * len, (hash(vec2(cell, seed + 2.0)) - 0.5) * w * 0.75);
			vec2 half_ = vec2(0.4 + 1.5 * hash(vec2(cell, seed + 3.0)), 0.3 + 0.65 * hash(vec2(cell, seed + 4.0)));
			vec2 q = abs(vec2(s, u) - mid + (c2.gb - 0.5) * 0.12) - half_;
			float d = max(q.x, q.y);
			float on = 1.0 - smoothstep(-0.02, 0.02, d);
			tone = mix(tone, base * vec3(0.62, 0.62, 0.64) * (0.8 + 0.3 * hash(vec2(cell, 9.0))), on * 0.85);
			tone *= 1.0 - 0.55 * exp(-pow(d / 0.03, 2.0));
			bump.z += 0.2 * on;
		}
	}
	// cracks: long wandering ones, and crazed areas
	float px = length(fwidth(vMetres));
	float ridge = abs(c1.g - 0.5);
	float fineR = abs(stain(vec2(s, u) * 0.55 + 7.0).g - 0.5);
	float crazed = smoothstep(0.6, 0.72, c0.g);
	float crack = max((1.0 - smoothstep(0.004, 0.012 + px * 0.2, ridge)) * smoothstep(0.4, 0.6, c0.b), (1.0 - smoothstep(0.012, 0.03 + px * 0.5, fineR)) * crazed);
	tone *= 1.0 - 0.6 * crack * min(1.0, 0.03 / px);
	// potholes down to the gravel, some with water
	float hole = floor(s / 9.0);
	if (hash(vec2(hole, seed + 5.0)) < 0.45 && vState.z <= 0.0) {
		vec2 mid = vec2((hole + 0.2 + 0.6 * hash(vec2(hole, seed + 6.0))) * 9.0, (hash(vec2(hole, seed + 7.0)) - 0.5) * w * 0.8);
		float R = 0.16 + 0.3 * hash(vec2(hole, seed + 8.0));
		vec2 q = (vec2(s, u) - mid) * vec2(0.75, 1.0);
		float d = length(q) + (c2.g - 0.5) * 0.22;
		float in_ = 1.0 - smoothstep(R - 0.05, R, d);
		vec3 gravel = skin(vec2(s, u) * 1.6, ${layer('tanah')}) * vec3(1.35, 1.3, 1.25);
		tone = mix(tone, gravel * 0.8, in_);
		tone *= 1.0 - 0.5 * exp(-pow((d - R) / 0.03, 2.0));
		bump.xy = mix(bump.xy, 0.5 - normalize(q + 1e-4) * 0.32 * smoothstep(R - 0.14, R - 0.03, d), in_);
		float pool = (1.0 - smoothstep(R - 0.16, R - 0.12, d)) * step(0.55, hash(vec2(hole, 3.3)));
		tone = mix(tone, vec3(0.13, 0.1, 0.07), pool); gMirror = 0.7 * pool; bump = mix(bump, vec3(0.5), pool);
	}
	// faded paint: a broken line down the middle of the main road, zebra on the speed bumps
	float worn = smoothstep(0.36, 0.62, c2.b * 0.5 + c1.g * 0.3 + bump.z * 0.35);
	if (kind == 3 && vState.z <= 0.0) {
		float dash = step(fract(s / 8.0), 0.38) * (1.0 - smoothstep(0.05, 0.06 + px, abs(u + 0.05 * (c1.r - 0.5))));
		tone = mix(tone, vec3(0.62, 0.61, 0.56), dash * worn * 0.8);
	}
	if (vState.z > 0.0) tone = mix(tone, fract((u + 9.0) / 0.8) < 0.5 ? vec3(0.62, 0.6, 0.54) : vec3(0.045), worn * 0.85 * smoothstep(0.02, 0.1, vState.z));
	// earth and gravel creeping in from the edges
	float in2 = w * 0.5 - abs(u);
	float dusty = (1.0 - smoothstep(0.05, 0.75, in2 + (c1.r - 0.5) * 0.9 + (c2.g - 0.5) * 0.3)) * 0.85 + 0.14 * smoothstep(0.5, 0.8, c0.r);
	tone = mix(tone, EARTH * vec3(0.95, 1.0, 1.05) * (0.85 + 0.6 * c2.r), clamp(dusty, 0.0, 0.8));
	gShine = 0.05 * lane;
} else if (kind == 5) {
	// cor beton: slabs four metres long, tar in the joints, the odd crack right across
	float s = vMetres.x, u = vMetres.y, w = vState.w * 10.0;
	vec3 c0 = stain(vec2(s, u) * 0.06), c1 = stain(vec2(s, u) * 0.21), c2 = stain(vec2(s, u) * 0.8);
	float slab = floor(s / 4.0), each = hash(vec2(slab, 4.0)), px = length(fwidth(vMetres));
	bump = rel(vec2(s, u) * 0.8, ${layer('beton')});
	tone = skin(vec2(s, u) * 0.8, ${layer('beton')}) * vec3(1.22, 1.18, 1.08) * (0.72 + 0.22 * each + 0.3 * (c0.r - 0.5));
	tone *= 0.97 + 0.03 * sin(s * 420.0) * step(px, 0.006);
	float joint = abs(fract(s / 4.0 + 0.5) - 0.5) * 4.0 + (c2.g - 0.5) * 0.012;
	tone = mix(tone, vec3(0.05, 0.045, 0.04), (1.0 - smoothstep(0.009, 0.016 + px, joint)) * min(1.0, 0.03 / px));
	float line = abs(fract(s / 4.0) - 0.5 + (c1.g - 0.5) * 0.35) * 4.0;
	tone *= 1.0 - 0.6 * (1.0 - smoothstep(0.004, 0.01 + px, line)) * step(0.62, each) * min(1.0, 0.02 / px);
	float in2 = w * 0.5 - abs(u);
	float dusty = 1.0 - smoothstep(0.0, 0.5, in2 + (c1.r - 0.5) * 0.7);
	tone = mix(tone, EARTH * (0.9 + 0.7 * c2.r), clamp(dusty * 0.8 + 0.25 * smoothstep(0.55, 0.8, c1.r), 0.0, 0.85));
	tone = mix(tone, vec3(0.13, 0.15, 0.07), (1.0 - smoothstep(0.1, 0.5, in2)) * smoothstep(0.5, 0.7, c2.g) * 0.5);
	gRough = 0.8;
} else if (kind == 6) {
	// paving blocks 21 x 10.5 cm, laid across, sunk and shifted, moss in the joints
	vec2 q = vec2(vMetres.x, vMetres.y) + (stain(vMetres * 0.12).rg - 0.5) * 0.09;
	float w = vState.w * 10.0, px = length(fwidth(vMetres));
	float row = floor(q.x / 0.105);
	vec2 cell = vec2(row, floor(q.y / 0.21 + 0.5 * mod(row, 2.0)));
	vec2 f = vec2(fract(q.x / 0.105) * 0.105, fract(q.y / 0.21 + 0.5 * mod(row, 2.0)) * 0.21);
	float edge = min(min(f.x, 0.105 - f.x), min(f.y, 0.21 - f.y));
	float each = hash(cell), blur = min(1.0, 0.03 / px);
	vec3 c1 = stain(vMetres * 0.16), c2 = stain(vMetres * 0.9);
	vec3 col = mix(vec3(0.36, 0.17, 0.12), vec3(0.34, 0.32, 0.29), step(abs(vMetres.y), w * 0.5 - 0.42) * 0.85);
	tone = skin(vMetres * 1.3, ${layer('beton')}) / 0.34 * col * (1.0 + (0.45 * each - 0.22) * blur) * (0.8 + 0.4 * c1.r);
	float joint = 1.0 - smoothstep(0.003, 0.007 + px, edge);
	tone = mix(tone, mix(vec3(0.11, 0.1, 0.06), vec3(0.1, 0.15, 0.04), step(0.5, c2.g)), joint * 0.8 * blur);
	bump = rel(vMetres * 1.3, ${layer('beton')});
	bump.xy += vec2(hash(cell + 3.0) - 0.5, hash(cell + 5.0) - 0.5) * 0.13 * blur;
	float in2 = w * 0.5 - abs(vMetres.y);
	tone = mix(tone, EARTH * (0.85 + 0.6 * c2.r), clamp((1.0 - smoothstep(-0.05, 0.4, in2 + (c1.g - 0.5) * 0.6)) * 0.8 + 0.3 * smoothstep(0.6, 0.8, c1.r), 0.0, 0.85));
	gRough = 0.8;
} else {
	// the kali and the ponds: brown-green water with drifting ripples
	vec2 m = vMetres;
	vec3 c = stain(m * 0.04 + vec2(-uT * 0.01, 0.0));
	// ripples melt together with distance
	float calm = smoothstep(4.0, 45.0, length(vViewPosition));
	// long low ripples from three sides, no two the same size, so no tile shows
	vec2 rp = vPos.xz + 0.35 * vec2(sin(vPos.z * 0.9 + uT * 0.4), sin(vPos.x * 0.7 - uT * 0.3));
	vec2 slope = 0.5 * vec2(cos(rp.x * 7.1 + rp.y * 2.3 + uT * 1.7), 0.32 * cos(rp.x * 7.1 + rp.y * 2.3 + uT * 1.7))
		+ 0.4 * vec2(0.25 * cos(rp.y * 9.7 - rp.x * 3.1 - uT * 2.1), cos(rp.y * 9.7 - rp.x * 3.1 - uT * 2.1))
		+ 0.3 * vec2(cos(rp.x * 17.0 - rp.y * 13.0 + uT * 2.9), -cos(rp.x * 17.0 - rp.y * 13.0 + uT * 2.9));
	bump = vec3(0.5 + slope * 0.055 * (1.0 - calm) * (0.4 + 1.2 * c.r), 0.5);
	tone = mix(vec3(0.085, 0.105, 0.045), vec3(0.15, 0.165, 0.075), c.r) * (0.94 + 0.1 * slope.x * (1.0 - calm));
	gMirror = 0.34; gShine = 0.6; gRough = 0.75;
}`;

const landMaterial = (u: Uniforms) =>
	patch(new THREE.MeshToonMaterial({color: '#FFFFFF', gradientMap: softRamp()}), 'desa-lahan', u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', '#include <common>\nattribute vec4 aState;\nattribute float aKind;\nvarying vec4 vState;\nvarying float vKind;\nvarying vec2 vMetres;\nvarying vec3 vPos;');
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', 'vec3 transformed = position;\nvState = aState; vKind = aKind; vPos = position; vMetres = uv;');
		s.fragmentShader = swap(s.fragmentShader, 'common', `#include <common>${HEAD}`);
		s.fragmentShader = swap(s.fragmentShader, 'map_fragment', `${TONE}\ntone *= mix(vec3(0.36, 0.36, 0.4), vec3(1.0), vAir);\ndiffuseColor.rgb = tone;`);
		s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_maps', '#include <normal_fragment_maps>\nnormal = leanBy(normal, -vViewPosition, vKind < 2.5 ? vPos.xz : vMetres, (bump.xy * 2.0 - 1.0) * gRough);');
		s.fragmentShader = swap(s.fragmentShader, 'opaque_fragment', `${LIT}\n#include <opaque_fragment>`);
	});

const useLandMaterial = () => {
	const k = useKulit();
	const [a, b] = useMaps();
	return useMemo(() => landMaterial({uKulit: {value: k.color}, uRelief: {value: k.relief}, uA: {value: a}, uB: {value: b}, uT: ANGIN.uT}), [k, a, b]);
};

// ---------------------------------------------------------------------------
// Grass
// ---------------------------------------------------------------------------

type Cell = {x: number; z: number; from: number; to: number};
type Grass = {data: Float32Array; cells: Cell[]};
let grass: Promise<Grass> | null = null;
const loadGrass = async (): Promise<Grass> => {
	const all = await loadTitik();
	// none through the paving
	const kept: number[] = [];
	for (let i = 0; i < all.length; i += 6) if (!HALAMAN.some((h) => Math.abs(all[i] - h.x) < 40 && Math.abs(all[i + 2] - h.z) < 40 && rectDistance(h, [all[i], all[i + 2]]) < 0.06)) kept.push(i);
	const data = new Float32Array(kept.length * 6);
	kept.forEach((k, i) => data.set(all.subarray(k, k + 6), i * 6));
	const cells: Cell[] = [];
	let last = '';
	for (let i = 0; i < data.length / 6; i++) {
		const [cx, cz] = [Math.floor((data[i * 6] + 440) / 20), Math.floor((data[i * 6 + 2] + 360) / 20)];
		if (`${cx}_${cz}` !== last) cells.push({x: cx * 20 - 430, z: cz * 20 - 350, from: i, to: i});
		last = `${cx}_${cz}`;
		cells[cells.length - 1].to = i + 1;
	}
	return {data, cells};
};

const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);
const COL = new THREE.Color();
type Plant = {x: number; y: number; z: number; s: number; a: number; hue: number};
const plantMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Plant[], shadow?: THREE.Material) => {
	const m = new THREE.InstancedMesh(geo, mat, list.length);
	list.forEach((p, i) => {
		m.setMatrixAt(i, M4.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.a), new THREE.Vector3(p.s, p.s, p.s)));
		m.setColorAt(i, COL.setRGB(0.86 + 0.3 * p.hue, 0.92 + 0.14 * p.hue, 0.85 + 0.1 * (1 - p.hue)));
	});
	m.computeBoundingSphere();
	m.receiveShadow = true;
	if (shadow) {
		m.castShadow = true;
		m.customDepthMaterial = shadow;
	}
	return m;
};

const KINDS: [near: string, far: string][] = [['pendek', 'pendek-jauh'], ['tinggi', 'tinggi-jauh'], ['semak', 'semak'], ['bunga1', 'bunga1'], ['bunga2', 'bunga2']];
const grown = new Map<string, THREE.InstancedMesh[]>();
const grassCell = (g: Grass, c: Cell, near: boolean, model: Model, mats: ReturnType<typeof useBahan>) => {
	const key = `${c.from}_${near}`;
	const hit = grown.get(key);
	if (hit) return hit;
	const lists: Plant[][] = KINDS.map(() => []);
	const end = near ? c.to : c.from + Math.ceil((c.to - c.from) * 0.55);
	for (let i = c.from; i < end; i++) {
		const d = g.data.subarray(i * 6, i * 6 + 6);
		lists[d[5]].push({x: d[0], y: d[1], z: d[2], s: d[3] * (near ? 1 : 1.25), a: d[4], hue: (Math.sin(d[0] * 0.31) * Math.cos(d[2] * 0.27) + 1) / 2});
	}
	const out = lists.flatMap((l, k) => (l.length ? [plantMesh(model[KINDS[k][near ? 0 : 1]], mats.body, l, near && k > 0 ? mats.shadow : undefined)] : []));
	grown.set(key, out);
	return out;
};

// ---------------------------------------------------------------------------
// Rice
// ---------------------------------------------------------------------------

const middles = SAWAH.map((q) => {
	const k = Math.floor(q.top.length / 2);
	return [(q.top[k][0] + q.bottom[k][0]) / 2, (q.top[k][1] + q.bottom[k][1]) / 2];
});
const LEVELS = [
	{upTo: 34, gap: 0.27, size: 1, far: false},
	{upTo: 80, gap: 0.5, size: 1.25, far: true},
	{upTo: 190, gap: 1.05, size: 1.7, far: true},
];
const riceField = (n: number, level: number, model: Model, mats: ReturnType<typeof useBahan>) => {
	const key = `p${n}_${level}`;
	const hit = grown.get(key);
	if (hit) return hit;
	const q = SAWAH[n];
	const {gap, size, far} = LEVELS[level];
	const kind = q.tone < 0.3 ? 'muda' : q.tone < 0.72 ? 'hijau' : q.tone < 0.93 ? 'kuning' : 'tunggul';
	const len = (l: number[][]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
	const at = (l: number[][], u: number) => {
		const x = u * (l.length - 1);
		const i = Math.min(l.length - 2, Math.floor(x));
		return [l[i][0] + (l[i + 1][0] - l[i][0]) * (x - i), l[i][1] + (l[i + 1][1] - l[i][1]) * (x - i)];
	};
	const a = at(q.top, 0.5);
	const b = at(q.bottom, 0.5);
	const [nu, nv] = [Math.floor(len(q.top) / gap), Math.floor(Math.hypot(a[0] - b[0], a[1] - b[1]) / gap)];
	const list: Plant[] = [];
	for (let i = 0; i < nu; i++) {
		const [p, r] = [at(q.top, (i + 0.5) / nu), at(q.bottom, (i + 0.5) / nu)];
		for (let j = 0; j < nv; j++) {
			const v = (j + 0.5) / nv;
			const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + n) * 43758.5453) % 1;
			const h2 = (h * 91.7) % 1;
			if (h2 > 0.985) continue;
			const [x, z] = [p[0] + (r[0] - p[0]) * v + (h - 0.5) * gap * 0.3, p[1] + (r[1] - p[1]) * v + (h2 - 0.5) * gap * 0.3];
			const slow = Math.sin(x * 0.23 + n) * Math.sin(z * 0.31 + n * 2) * 0.5 + 0.5;
			list.push({x, y: 0.02 + 0.05 * q.tone, z, s: size * (0.85 + 0.2 * h + 0.12 * slow), a: h * 6.28, hue: slow * 0.7 + h2 * 0.3});
		}
	}
	const geo = model[kind === 'tunggul' ? kind : far ? `${kind}-jauh` : kind];
	const out = list.length ? [plantMesh(geo, mats.body, list, level === 0 && kind !== 'muda' && kind !== 'tunggul' ? mats.shadow : undefined)] : [];
	grown.set(key, out);
	return out;
};

/** Everything that grows within reach of the camera; how dense depends only on where the camera is. */
const Tumbuhan: React.FC<{eye: V3}> = ({eye}) => {
	const model = useModel('rumput');
	const padi = useModel('padi');
	const g = use((grass ??= loadGrass()));
	const mats = useBahan();
	const high = Math.max(0, eye[1] - 12);
	const list: THREE.InstancedMesh[] = [];
	for (const c of g.cells) {
		const d = Math.hypot(Math.max(0, Math.abs(c.x - eye[0]) - 10), Math.max(0, Math.abs(c.z - eye[2]) - 10)) + high;
		if (d < 95) list.push(...grassCell(g, c, d < 26, model, mats));
	}
	middles.forEach(([x, z], n) => {
		const d = Math.max(0, Math.hypot(x - eye[0], z - eye[2]) - 8) + high;
		const level = LEVELS.findIndex((l) => d < l.upTo);
		if (level >= 0) list.push(...riceField(n, level, padi, mats));
	});
	return (
		<>
			{list.map((m) => (
				<primitive key={m.uuid} object={m} />
			))}
		</>
	);
};

/** Paved yards, driveways and the school court: slabs a few centimetres above the soil, painted like the roads. */
const halaman = () => {
	const [pos, uv, nor, state, kind, idx]: number[][] = [[], [], [], [], [], []];
	for (const h of HALAMAN) {
		const [c, s] = [Math.cos((h.rot * Math.PI) / 180), Math.sin((h.rot * Math.PI) / 180)];
		const put = (corners: V3[], n: V3, k: number) => {
			const at = pos.length / 3;
			for (const [lx, y, lz] of corners) {
				pos.push(h.x + lx * c + lz * s, y, h.z - lx * s + lz * c);
				uv.push(h.along ? lz : lx, h.along ? lx : lz);
				nor.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c);
				state.push(1, h.seed, 0, (h.along ? h.w : h.d) / 10);
				kind.push(k);
			}
			idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
		};
		const [w, d, y, low] = [h.w / 2, h.d / 2, h.y, -0.05];
		put([[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]], [0, 1, 0], h.kind === 'paving' ? 6 : 5);
		put([[-w, low, d], [w, low, d], [w, y, d], [-w, y, d]], [0, 0, 1], 5);
		put([[w, low, -d], [-w, low, -d], [-w, y, -d], [w, y, -d]], [0, 0, -1], 5);
		put([[w, low, d], [w, low, -d], [w, y, -d], [w, y, d]], [1, 0, 0], 5);
		put([[-w, low, -d], [-w, low, d], [-w, y, d], [-w, y, -d]], [-1, 0, 0], 5);
	}
	const g = new THREE.BufferGeometry();
	const add = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
	add('position', pos, 3), add('uv', uv, 2), add('normal', nor, 3), add('aState', state, 4), add('aKind', kind, 1);
	g.setIndex(idx);
	return g;
};
/** Painted lines of the basketball court. */
const garis = () => {
	const h = HALAMAN.find((q) => q.kind === 'lapangan')!;
	const pos: number[] = [];
	const quad = (cx: number, cz: number, ux: number, uz: number, hw: number, ht: number) => {
		const p = (a: number, b: number) => [cx + ux * a * hw - uz * b * ht, h.y + 0.006, cz + uz * a * hw + ux * b * ht];
		for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) pos.push(...p(a, b));
	};
	const [w, d, t] = [h.w / 2 - 0.8, h.d / 2 - 0.6, 0.03];
	for (const s of [-1, 1]) quad(0, s * d, 1, 0, w, t), quad(s * w, 0, 1, 0, t, d), quad(s * (w - 2.9), 2.45, 1, 0, 2.9, t), quad(s * (w - 2.9), -2.45, 1, 0, 2.9, t), quad(s * (w - 5.8), 0, 1, 0, t, 2.45);
	quad(0, 0, 1, 0, t, d);
	const ring = (x: number, r: number, from: number, to: number) => {
		for (let i = 0; i < 44; i++) {
			const a = from + ((to - from) * (i + 0.5)) / 44;
			if (Math.abs(Math.sin(a) * r) < d) quad(x + Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a), Math.cos(a), ((to - from) * r) / 88 + 0.01, t);
		}
	};
	const half = Math.PI / 2;
	ring(0, 1.8, 0, Math.PI * 2);
	for (const s of [-1, 1]) ring(s * (w - 1.2), 6.25, s > 0 ? half : -half, s > 0 ? half * 3 : half), ring(s * (w - 5.8), 1.8, 0, Math.PI * 2);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	return {g, h};
};
const Halaman: React.FC<{mat: THREE.Material}> = ({mat}) => {
	const [slabs, lines] = useMemo(() => [halaman(), garis()] as const, []);
	return (
		<>
			<mesh geometry={slabs} material={mat} receiveShadow />
			<mesh geometry={lines.g} position={[lines.h.x, 0, lines.h.z]} rotation={[0, (lines.h.rot * Math.PI) / 180, 0]} receiveShadow>
				<meshToonMaterial color="#D9D6C8" side={THREE.DoubleSide} transparent opacity={0.72} polygonOffset polygonOffsetFactor={-2} />
			</mesh>
		</>
	);
};

const Lahan: React.FC<{eye: V3; tumbuhan?: boolean}> = ({eye, tumbuhan = true}) => {
	const model = useModel('lahan');
	const mat = useLandMaterial();
	return (
		<>
			{Object.entries(model).map(([k, geo]) => (
				<mesh key={k} geometry={geo} material={mat} receiveShadow castShadow={k.startsWith('tanah')} />
			))}
			<Halaman mat={mat} />
			<Aset nama="saluran" />
			{tumbuhan ? <Tumbuhan eye={eye} /> : null}
		</>
	);
};

/** Sky over the desa: haze at eye level, blue higher up, a few soft clouds, Gunung Merapi and Merbabu far to the north-west,
 *  and the fields that run on beyond the modelled land. */

const HAZE = '#DFE6DE';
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
const Langit: React.FC = () => {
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

/** A wire hanging `sag` metres low, as a thin square tube. */
const wire = (a: V3, b: V3, sag: number, r: number, pos: number[], idx: number[]) => {
	const n = 14;
	const at = pos.length / 3;
	const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
	const l = Math.hypot(dx, dz) || 1;
	const [sx, sz] = [(-dz / l) * r, (dx / l) * r];
	for (let i = 0; i <= n; i++) {
		const u = i / n;
		const [x, y, z] = [a[0] + dx * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + dz * u];
		pos.push(x + sx, y, z + sz, x, y + r, z, x - sx, y, z - sz, x, y - r, z);
		if (i < n) for (let k = 0; k < 4; k++) {
			const [p, q] = [at + i * 4 + k, at + i * 4 + ((k + 1) % 4)];
			idx.push(p, q, q + 4, p, q + 4, p + 4);
		}
	}
};
const build = () => {
	const [pos, idx]: [number[], number[]] = [[], []];
	const r = random(77);
	const cross = (t: Tiang, off: number, y: number): V3 => [t.x - t.dir[1] * off, y, t.z + t.dir[0] * off];
	for (const chain of TIANG)
		chain.slice(1).forEach((q, i) => {
			const p = chain[i];
			const far = Math.hypot(q.x - p.x, q.z - p.z);
			if (far > 75) return;
			for (const off of [-0.62, 0, 0.62]) wire(cross(p, off, off ? 8.6 : 9.1), cross(q, off, off ? 8.6 : 9.1), far * 0.018, 0.009, pos, idx);
			for (let k = 0; k < 3; k++) wire(cross(p, 0.13, 7.46 + k * 0.12), cross(q, 0.13, 7.46 + k * 0.12), far * 0.02, 0.008, pos, idx);
			for (let k = 0; k < 4; k++) wire(cross(p, 0.1, 6.3 - k * 0.09), cross(q, 0.1, 6.3 - k * 0.09), far * (0.022 + 0.022 * r()), 0.009 + 0.006 * r(), pos, idx);
		});
	const poles = TIANG.flat();
	for (const h of HOUSES) {
		const near = poles.reduce<Tiang | null>((b, p) => (!b || Math.hypot(p.x - h.x, p.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? p : b), null);
		if (!near) continue;
		const d = Math.hypot(near.x - h.x, near.z - h.z);
		if (d > 38 || d < 8) continue;
		const k = (d - 4.4) / d;
		wire(cross(near, 0.1, 6.9), [near.x + (h.x - near.x) * k, h.name === 'rumah 2 lantai' ? 5.8 : 3.0, near.z + (h.z - near.z) * k], d * 0.03, 0.008, pos, idx);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	return g;
};
const Kabel: React.FC<{eye: V3}> = ({eye}) => {
	const geo = useMemo(build, []);
	return eye[1] > 60 ? null : <mesh geometry={geo}><meshBasicMaterial color="#26282B" side={THREE.DoubleSide} /></mesh>;
};

const radOfIsi = Math.PI / 180;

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
				list.forEach((t, i) => mesh.setMatrixAt(i, m.compose(p.set(t.x, t.y ?? 0, t.z), q.setFromAxisAngle(Y, t.rot * radOfIsi), s.setScalar(t.s ?? 1).multiply(V.set(t.sx ?? 1, t.sy ?? 1, 1)))));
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
const Isi: React.FC<{eye: V3; atap?: boolean; hemat?: boolean}> = ({eye, atap = true, hemat = false}) => {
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
				<group key={`${t.nama}${t.x}${t.z}`} position={[t.x, t.y ?? 0, t.z]} rotation={[0, t.rot * radOfIsi, 0]} scale={[(t.s ?? 1) * (t.sx ?? 1), (t.s ?? 1) * (t.sy ?? 1), t.s ?? 1]}>
					<Aset nama={t.nama} warna={t.warna} hanya={t.hanya} ink={ink} buang={buang} tingkat={d < 70 ? 0 : d < 165 ? 1 : 2} dalam={!hemat && d < (atap ? 75 : 170)} />
				</group>
			))}
			{[...groups].map(([key, list]) => (
				<Banyak key={key} nama={list[0].nama} warna={list[0].warna} hanya={list[0].hanya} buang={buang} list={list} ink={key.endsWith('true')} tingkat={Number(key.slice(0, key.lastIndexOf('#')).slice(-1))} />
			))}
		</>
	);
};

/**
 * The approved trees (mango, beringin, bamboo, banana) at every spot of the map. Each is mounted once, unseen; all its trees
 * share that one's shapes and paint, so a hundred cost little memory. Far away a tree keeps every 4th or 16th leaf, larger.
 */

const WIND = 0.3;
const JENIS: {kind: TreeKind; build: (t: number) => React.ReactNode; height: number}[] = [
	{kind: 'mangga', build: (t) => <PohonMangga t={t} wind={WIND} fruit={0.7} ripe={0.45} />, height: 6},
	{kind: 'beringin', build: (t) => <PohonBeringin t={t} wind={WIND} />, height: 13},
	{kind: 'bambu', build: (t) => <PohonBambu t={t} wind={WIND} />, height: 9},
	{kind: 'pisang', build: (t) => <PohonPisang t={t} wind={WIND} />, height: 3.4},
];

/** Every `step`th leaf, grown to cover the same area. */
const thin = new WeakMap<THREE.BufferGeometry, Map<number, {geo: THREE.BufferGeometry; at: THREE.InstancedBufferAttribute; n: number}>>();
const thinned = (m: THREE.InstancedMesh, step: number) => {
	const all = thin.get(m.geometry) ?? new Map();
	thin.set(m.geometry, all);
	const hit = all.get(step);
	if (hit) return hit as {geo: THREE.BufferGeometry; at: THREE.InstancedBufferAttribute; n: number};
	const n = Math.ceil(m.count / step);
	const geo = m.geometry.clone();
	for (const [name, a] of Object.entries(m.geometry.attributes)) {
		if (!(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) continue;
		const out = new Float32Array(n * a.itemSize);
		for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i * step, k);
		geo.setAttribute(name, new THREE.InstancedBufferAttribute(out, a.itemSize));
	}
	const mats = new Float32Array(n * 16);
	const grow = Math.sqrt(step) * 0.92;
	for (let i = 0; i < n; i++) for (let k = 0; k < 16; k++) mats[i * 16 + k] = m.instanceMatrix.array[i * step * 16 + k] * (k < 12 ? grow : 1);
	const made = {geo, at: new THREE.InstancedBufferAttribute(mats, 16), n};
	all.set(step, made);
	return made;
};

/** Trunks and stems from far away: corners within 3 or 9 cm of each other become one, and what falls flat goes. */
const less = new WeakMap<THREE.BufferGeometry, (THREE.BufferGeometry | undefined)[]>();
const ringkas = (geo: THREE.BufferGeometry, level: number) => {
	if (!level || !geo.index || geo.index.count < 3000) return geo;
	const all = less.get(geo) ?? [];
	less.set(geo, all);
	const hit = all[level];
	if (hit) return hit;
	const cell = [0, 0.03, 0.09][level];
	const p = geo.attributes.position;
	// a stem or part of its own may be hidden or sway by itself: never tied to another
	const part = Object.entries(geo.attributes).find(([n, a]) => a.itemSize === 1 && /bagian|batang|part/i.test(n))?.[1];
	const first = new Map<number, number>();
	const to = new Uint32Array(p.count);
	for (let i = 0; i < p.count; i++) {
		const at = (Math.round(p.getX(i) / cell) + 1024) * 4194304 + (Math.round(p.getY(i) / cell) + 1024) * 2048 + Math.round(p.getZ(i) / cell) + 1024 + (part ? Math.round(part.getX(i) * 4) * 2 ** 35 : 0);
		const was = first.get(at);
		if (was === undefined) first.set(at, i);
		to[i] = was ?? i;
	}
	const idx: number[] = [];
	const seen = new Set<string>();
	for (let i = 0; i < geo.index.count; i += 3) {
		const [a, b, c] = [to[geo.index.getX(i)], to[geo.index.getX(i + 1)], to[geo.index.getX(i + 2)]];
		if (a === b || b === c || a === c) continue;
		const low = Math.min(a, b, c);
		const key = low === a ? `${a},${b},${c}` : low === b ? `${b},${c},${a}` : `${c},${a},${b}`;
		if (!seen.has(key)) seen.add(key), idx.push(a, b, c);
	}
	const g = new THREE.BufferGeometry();
	for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a);
	g.setIndex(idx);
	[g.boundingBox, g.boundingSphere] = [geo.boundingBox, geo.boundingSphere];
	return (all[level] = g);
};

const balls = new WeakMap<THREE.BufferAttribute, THREE.Sphere>();
const lingkup = (m: THREE.InstancedMesh) => {
	let s = balls.get(m.instanceMatrix);
	if (!s) {
		const box = new THREE.Box3();
		const p = new THREE.Vector3();
		for (let i = 0; i < m.count; i++) box.expandByPoint(p.fromArray(m.instanceMatrix.array, i * 16 + 12));
		s = box.getBoundingSphere(new THREE.Sphere());
		s.radius += 1;
		balls.set(m.instanceMatrix, s);
	}
	return s;
};

/** The same tree again: new objects, shared shapes and paint. `level` 0 near, 1 middle, 2 far. */
const salin = (src: THREE.Object3D, level: number): THREE.Object3D => {
	const out = new THREE.Group();
	out.position.copy(src.position);
	out.quaternion.copy(src.quaternion);
	out.scale.copy(src.scale);
	for (const c of src.children) {
		const mesh = c as THREE.Mesh;
		if (!mesh.isMesh) {
			if (level === 0 || c.children.length > 3) out.add(salin(c, level));
			continue;
		}
		const ink = (mesh.material as THREE.MeshBasicMaterial).isMeshBasicMaterial;
		if (ink && level === 2) continue;
		let copy: THREE.Mesh;
		const many = c as THREE.InstancedMesh;
		if (many.isInstancedMesh) {
			const step = [1, 4, 16][level];
			if (many.count < 2000 && level > 0) continue; // fallen leaves
			const t = step === 1 ? {geo: many.geometry, at: many.instanceMatrix, n: many.count} : thinned(many, step);
			const im = new THREE.InstancedMesh(t.geo, many.material, 0);
			im.instanceMatrix = t.at as THREE.InstancedBufferAttribute;
			im.count = t.n;
			copy = im;
		} else copy = new THREE.Mesh(ringkas(mesh.geometry, level), mesh.material);
		copy.position.copy(mesh.position);
		copy.quaternion.copy(mesh.quaternion);
		copy.scale.copy(mesh.scale);
		copy.castShadow = mesh.castShadow;
		copy.receiveShadow = mesh.receiveShadow;
		copy.customDepthMaterial = mesh.customDepthMaterial;
		// leaves are placed by their instances: measure those, so a tree out of sight costs nothing
		if (many.isInstancedMesh) (copy as THREE.InstancedMesh).boundingSphere = lingkup(many);
		out.add(copy);
	}
	return out;
};

const LEVEL = [48, 125];
const Satu: React.FC<{jenis: (typeof JENIS)[number]; eye: V3; t: number; hemat?: boolean}> = ({jenis, eye, t, hemat}) => {
	const cetak = useRef<THREE.Group>(null);
	const kebun = useRef<THREE.Group>(null);
	const spots = useMemo(() => {
		const r = random(jenis.kind.length * 31);
		return TREES.filter((q) => q.kind === jenis.kind).map((q) => ({...q, rot: r() * Math.PI * 2, s: (TREE_SIZE[jenis.kind][0] / jenis.height) * q.size}));
	}, [jenis]);
	const kept = useRef(new Map<string, THREE.Object3D>());
	// filled before the frame is drawn, not by another render, so the very first picture already has its trees
	useLayoutEffect(() => {
		const shown = spots.map((q, i) => {
				const d = Math.hypot(q.x - eye[0], eye[1], q.z - eye[2]);
				const level = hemat ? 2 : d < LEVEL[0] * (jenis.kind === 'beringin' ? 1.8 : 1) ? 0 : d < LEVEL[1] ? 1 : 2;
				const key = `${i}_${level}`;
				let tree = kept.current.get(key);
				if (!tree) {
					tree = new THREE.Group();
					for (const c of cetak.current!.children) tree.add(salin(c, level));
					tree.position.set(q.x, 0, q.z);
					tree.rotation.y = q.rot;
					tree.scale.setScalar(q.s);
					kept.current.set(key, tree);
				}
				return tree;
		});
		const holder = kebun.current!;
		const now = new Set(shown);
		for (const c of [...holder.children]) if (!now.has(c)) holder.remove(c);
		for (const c of shown) if (c.parent !== holder) holder.add(c);
	});
	return (
		<>
			<group ref={cetak} visible={false}>{jenis.build(t)}</group>
			<group ref={kebun} dispose={null} />
		</>
	);
};
const Pohon: React.FC<{eye: V3; t?: number; hemat?: boolean}> = ({eye, t = 0, hemat}) => (
	<>
		{JENIS.map((j) => (
			<Satu key={j.kind} jenis={j} eye={eye} t={t} hemat={hemat} />
		))}
	</>
);

type Pandang = {p: V3; tg: V3};

/** Places to stand: `udara` over the whole desa, the others at eye height. */
const TEMPAT = ['udara', 'gapura', 'sd', 'kelas', 'masjid', 'masjid-dalam', 'kampung-utara', 'pemancingan', 'jembatan', 'kambing', 'taman', 'balai-desa', 'gedung-serbaguna', 'kopdes', 'smp', 'kampung-selatan', 'sapi', 'ayam'] as const;
type Tempat = (typeof TEMPAT)[number];
const UDARA: Pandang = {p: [-24, 62, 158], tg: [2, 0, 14]};
const lotOfBank = (id: string, at: [number, number], y: number): V3 => {
	const [x, z] = toWorld(PLACES.find((q) => q.id === id)!, at);
	return [x, y, z];
};
const pandang = (tempat: Tempat): Pandang => {
	if (tempat === 'udara') return UDARA;
	if (tempat === 'gedung-serbaguna') return {p: lotOfBank('gedung-serbaguna', [6, 19], 2.4), tg: lotOfBank('gedung-serbaguna', [0, 0], 3)};
	let from = 0;
	for (const s of SHOTS) {
		if (s.id === tempat) {
			const {p, look} = kelilingAt(from + s.seconds * 0.42);
			// turn round something near, not round the horizon
			const d = new THREE.Vector3(look[0] - p[0], look[1] - p[1], look[2] - p[2]);
			const k = Math.min(1, 9 / d.length());
			return {p, tg: [p[0] + d.x * k, p[1] + d.y * k, p[2] + d.z * k]};
		}
		from += s.seconds;
	}
	return UDARA;
};

/** The videos' sun; its shadow box follows what the camera looks at. */
const REACH = [26, 48, 90, 160, 230];
const DIR: V3 = [11, 21, 15];
const Matahari: React.FC<Pandang & {hemat: boolean}> = ({p, tg, hemat}) => {
	const gl = useThree((s) => s.gl);
	const light = useRef<THREE.DirectionalLight>(null);
	const d = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
	// how far away the ground is that the camera looks at; from eye height, a street's length
	const far = Math.min(260, Math.max(30, d.y < -0.05 ? p[1] / -d.y : 0));
	const r = REACH.find((x) => x >= Math.min(230, far * 0.85 + p[1] * 0.5)) ?? 230;
	const size = hemat ? 2048 : r > 90 ? 8192 : 4096;
	const step = (r * 2) / size;
	const k = Math.min(far, r * 0.75);
	const mid = [0, 2].map((a) => Math.round((p[a] + d.getComponent(a) * k) / step) * step);
	const m = (r * 2 + 30) / Math.hypot(...DIR);
	useLayoutEffect(() => {
		const l = light.current!;
		l.position.set(mid[0] + DIR[0] * m, DIR[1] * m, mid[1] + DIR[2] * m);
		l.target.position.set(mid[0], 0, mid[1]);
		l.updateMatrixWorld();
		l.target.updateMatrixWorld();
		l.shadow.normalBias = 0.02 + r * 0.0006;
		const c = l.shadow.camera;
		[c.left, c.right, c.top, c.bottom, c.near, c.far] = [-r, r, r, -r, 1, r * 4 + 90];
		c.updateProjectionMatrix();
		gl.shadowMap.needsUpdate = true;
	});
	return (
		<>
			<ambientLight intensity={1.15} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight key={size} ref={light} intensity={1.75} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} />
		</>
	);
};

/** Takes over from the lights, haze and grid of the stage it is shown on, and gives them back when it goes. */
const usePanggung = (mine: React.RefObject<THREE.Group | null>, on: boolean, eye: V3) => {
	const {gl, scene, camera} = useThree();
	useLayoutEffect(() => {
		if (!on) return;
		const hidden: THREE.Object3D[] = [];
		const look = (o: THREE.Object3D) => {
			if (o === mine.current) return;
			if (((o as THREE.Light).isLight || o.type === 'GridHelper') && o.visible) (o.visible = false), hidden.push(o);
			o.children.forEach(look);
		};
		look(scene);
		const kept = {background: scene.background, fog: scene.fog, auto: gl.shadowMap.autoUpdate};
		scene.background = new THREE.Color(HAZE);
		scene.fog = new THREE.Fog(HAZE, 130, 700);
		// the shadows are drawn again only when the camera has moved on
		gl.shadowMap.autoUpdate = false;
		gl.shadowMap.needsUpdate = true;
		return () => {
			hidden.forEach((o) => (o.visible = true));
			scene.background = kept.background;
			scene.fog = kept.fog;
			gl.shadowMap.autoUpdate = kept.auto;
			gl.shadowMap.needsUpdate = true;
		};
	}, [gl, scene, on, mine]);
	useFrame(() => {
		if (!on) return;
		const f = scene.fog as THREE.Fog | null;
		if (f) (f.near = 130 + camera.position.y * 4), (f.far = 700 + camera.position.y * 9);
		const c = camera as THREE.PerspectiveCamera;
		if (c.far < 5200) (c.far = 5200), (c.near = 0.08), c.updateProjectionMatrix();
	});
	void eye;
};

const Di: React.FC<{id: string; at: [number, number]; children: React.ReactNode}> = ({id, at, children}) => {
	const q = PLACES.find((p) => p.id === id)!;
	const [x, z] = toWorld(q, at);
	return <group position={[x, 0.02, z]} rotation={[0, (q.rot * Math.PI) / 180, 0]}>{children}</group>;
};

/** Drawn by the processor instead of a graphics card, as in the bank's own checks: leave out what is slow. */
const lambat = (gl: THREE.WebGLRenderer) => {
	const c = gl.getContext();
	const x = c.getExtension('WEBGL_debug_renderer_info');
	return !!x && /swiftshader|llvmpipe|software/i.test(String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)));
};

/**
 * For a still picture made by the processor (the bank's thumbnails): the whole scene is drawn once and stays on the canvas,
 * as one drawing takes it ten seconds.
 */
const SekaliGambar: React.FC<Pandang> = ({p, tg}) => {
	const drawn = useRef(false);
	useFrame(({gl, scene, camera}) => {
		if (drawn.current) return;
		drawn.current = true;
		camera.position.set(...p);
		camera.lookAt(...tg);
		camera.updateMatrixWorld();
		gl.render(scene, camera);
	}, 1);
	return null;
};

export type DesaSumberAsriProps = {
	t?: number;
	/** moves the camera there; after that it is free to walk on */
	tempat?: Tempat;
	/** false takes the roofs and ceilings off, to look into the rooms */
	atap?: boolean;
	tumbuhan?: boolean;
	angin?: number;
	/** its own sun, shadows, haze; false when the video has its own */
	cahaya?: boolean;
	/** where the camera is and looks, for a video: detail is ready for that very frame */
	mata?: V3;
	lihat?: V3;
};
export const DesaSumberAsri: React.FC<DesaSumberAsriProps> = ({t = 0, tempat = 'udara', atap = true, tumbuhan = true, angin = 0.6, cahaya = true, mata, lihat}) => {
	useSemua();
	const {camera, controls, gl} = useThree();
	const hemat = useMemo(() => lambat(gl), [gl]);
	const diam = hemat && !!gl.getContext().getContextAttributes()?.preserveDrawingBuffer;
	const [free, setFree] = useState<Pandang>(() => pandang(tempat));
	const at: Pandang = mata ? {p: mata, tg: lihat ?? [mata[0], mata[1], mata[2] - 10]} : free;
	const mine = useRef<THREE.Group>(null);
	usePanggung(mine, cahaya, at.p);
	ANGIN.uT.value = t;
	ANGIN.uAngin.value = angin;

	// the stage puts its own camera down in its first frames; a place chosen from the start comes after that
	const last = useRef<Tempat>('udara');
	const frames = useRef(0);
	useFrame(() => {
		if (frames.current++ < 8 || last.current === tempat || mata || diam) return;
		last.current = tempat;
		const v = pandang(tempat);
		camera.position.set(...v.p);
		const c = controls as unknown as {target: THREE.Vector3; update: () => void} | null;
		c?.target.set(...v.tg);
		camera.lookAt(...v.tg);
		c?.update();
	});

	const asked = useRef<{p: THREE.Vector3; d: THREE.Vector3} | null>(null);
	const d = useMemo(() => new THREE.Vector3(), []);
	useFrame(() => {
		if (mata || diam) return;
		camera.getWorldDirection(d);
		const was = asked.current;
		const p = camera.position;
		if (was && was.p.distanceTo(p) < 1.5 + p.y * 0.12 && was.d.dot(d) > 0.94) return;
		asked.current = {p: p.clone(), d: d.clone()};
		const next: Pandang = {p: [p.x, p.y, p.z], tg: [p.x + d.x, p.y + d.y, p.z + d.z]};
		startTransition(() => setFree(next));
	});

	// what is measured is the village, not the sky round it; and no counting of every leaf for that
	useLayoutEffect(() => {
		mine.current!.traverse((o) => {
			const m = o as THREE.InstancedMesh;
			if (m.isInstancedMesh && !m.boundingBox) m.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
			else if (m.isMesh && !m.isInstancedMesh && !m.geometry.userData.kecil) {
				if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
				const b = m.geometry.boundingBox!;
				if (b.max.x - b.min.x > 300 || b.max.y - b.min.y > 300) m.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-110, 0, -80), new THREE.Vector3(110, 8, 80));
				m.geometry.userData.kecil = true;
			}
		});
	});

	const plants = tumbuhan && !hemat;
	return (
		<group ref={mine}>
			{diam ? <SekaliGambar {...at} /> : null}
			{cahaya ? <Matahari {...at} hemat={hemat} /> : null}
			{/* first what loads files of its own: React starts over at each, and the rest is heavy */}
			<Di id="kopdes" at={[0, -6]}><KopdesMerahPutih t={t} doors={4} gate={0} roof={atap ? 1 : 0} village="DESA SUMBER ASRI" yard={false} acSpeed={2.4} /></Di>
			<Di id="gedung-serbaguna" at={[0, 1]}><GedungAula lampu={false} potong={atap ? 0 : 1} /></Di>
			{tumbuhan ? <Pohon eye={at.p} t={t} hemat={hemat} /> : null}
			<Langit />
			<Lahan eye={at.p} tumbuhan={plants} />
			<Isi eye={at.p} atap={atap} hemat={hemat} />
			<Kabel eye={at.p} />
		</group>
	);
};

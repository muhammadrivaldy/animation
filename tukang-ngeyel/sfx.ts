/**
 * SFX (public/sfx), cued on the story clock. Review cut: no VO. crowd / siren / engine / door / cheer were
 * generated for this video (ElevenLabs SFX v3) and now sit in the shared library.
 */
import {B, EV, ACT} from './story';

/** `fade`: seconds of fade-out at the end of `dur`. */
export type Cue = {file: string; at: number; vol: number; dur?: number; loop?: boolean; fade?: number};
const s = (file: string, at: number, vol: number, dur?: number, loop?: boolean, fade?: number): Cue => ({file, at, vol, dur, loop, fade});

export const SFX: Cue[] = [
	// hujan
	s('rain-bed', 0, 0.3, ACT.hujan[1] + 1.2),
	s('rain', 0.3, 0.16, ACT.hujan[1]),
	s('swoosh', B('flow').t0, 0.25),
	s('gurgle', B('flow').t0 + 1.0, 0.3),
	s('gurgle', B('luber').t0 + 0.4, 0.35),
	s('drip', EV.bocor, 0.45),
	s('drip', EV.bocor + 0.9, 0.4),
	s('drip', B('rina1').t0 + 0.6, 0.35),
	// ribut
	s('swoosh', B('keluar').t0, 0.3),
	s('creak', B('keluar').t0 + 0.1, 0.35),
	s('pop', B('rina2').t0, 0.25),
	s('buzz', B('jefri3').t1 - 0.5, 0.25),
	// warga: gemuruh from the first shouting, louder while the fight peaks, dying away as they walk home
	s('crowd', EV.crowd[0], 0.16, B('bongkar').t0 + 0.5 - EV.crowd[0], true, B('bongkar').t0 + 0.5 - (EV.carOut[0] + 3.4)),
	s('crowd', B('ribut').t0, 0.3, B('ribut').t1 - B('ribut').t0 + 0.6, true),
	s('siren', B('ribut').t1 - 1.2, 0.5, 6),
	s('door', EV.bambangOut, 0.45),
	// polisi
	s('swoosh', B('joko2').t0 + 0.6, 0.3),
	s('ding', EV.benar[0] + 0.3, 0.35),
	s('buzz', EV.salah[0] + 0.2, 0.3),
	s('drip', EV.salah[0] + 1.0, 0.35),
	s('pop', B('joko4').t1 - 1.0, 0.3),
	s('door', EV.masuk + 0.4, 0.5),
	s('engine', EV.carOut[0] - 0.4, 0.45),
	s('cheer', EV.carOut[0] + 2.2, 0.45),
	// bangun
	s('hammer', EV.bongkar[0] + 0.2, 0.4),
	s('creak', EV.bongkar[0] + 1.2, 0.35),
	s('hammer', EV.bongkar[0] + 1.9, 0.35),
	s('swoosh', B('kartu').t0, 0.4),
	s('rewind', B('bangun').t0 + 0.2, 0.25),
	s('clank', B('bangun').t0 + 1.4, 0.3),
	s('ding', B('bangun').t1 - 0.2, 0.4),
	// lamar
	s('ding', B('rinaT').t0 + 0.3, 0.25),
	s('pop', B('rinaP').t0 + 1.3, 0.25),
	s('ting', B('rina8').t0 + 0.4, 0.3),
	s('pop', B('kaget').t0 + 0.15, 0.45),
	s('swoosh', EV.bubble[0] + 0.3, 0.3),
	s('ding', B('tamat').t0 + 0.4, 0.4),
	// ajakan
	s('swoosh', ACT.cta[0], 0.45),
	s('pop', ACT.cta[0] + 3.2, 0.4),
];

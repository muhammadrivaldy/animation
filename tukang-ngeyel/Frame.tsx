/** Story moments as stills (checks + contact sheet). */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {TukangNgeyelVideo} from './TukangNgeyelVideo';

export const Frame: React.FC<{t: number}> = ({t}) => <TukangNgeyelVideo at={t} />;

/** Frame i of this composition = the video at story time ts[i] (render with --sequence). */
export const Sheet: React.FC<{ts: number[]}> = ({ts}) => {
	const f = useCurrentFrame();
	return <TukangNgeyelVideo at={ts[Math.min(f, ts.length - 1)]} />;
};

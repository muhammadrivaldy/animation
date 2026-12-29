// Lets TypeScript accept bundled audio imports (Remotion's webpack turns them into URLs).
declare module '*.mp3' {
	const src: string;
	export default src;
}

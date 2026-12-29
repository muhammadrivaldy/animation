type Pics = {(id: string): unknown; keys(): string[]};
declare namespace NodeJS {
	interface Require {
		context(dir: string, deep: boolean, match: RegExp): Pics;
	}
}

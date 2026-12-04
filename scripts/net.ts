// Blink: generates src/{server,client}/net.luau (+ .d.ts) from each net.blink.
// `bun scripts/net.ts lobby` runs common + lobby; no args runs every place.
import { existsSync, readdirSync } from "node:fs";
import { spawnSync } from "bun";

/** common's net.blink, then each place's that has one. */
export function blinkFiles(places: string[]): string[] {
	const names = places.length > 0 ? places : readdirSync("places");
	return ["common", ...names.filter((name) => name !== "common")]
		.map((name) => `places/${name}/net/net.blink`)
		.filter((file) => existsSync(file));
}

if (import.meta.main) {
	for (const file of blinkFiles(process.argv.slice(2))) {
		const { exitCode } = spawnSync(["blink", file, "--yes", "--quiet"], {
			stdout: "inherit",
			stderr: "inherit",
		});
		if (exitCode !== 0) process.exit(1);
	}
}

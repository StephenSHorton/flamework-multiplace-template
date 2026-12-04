// Watch one place: `bun scripts/watch.ts lobby`. Blink regenerates net.luau
// when a net.blink changes; rbxtsc recompiles the place (and common) into out/.
import { spawnSync } from "bun";
import { blinkFiles } from "./net";

const place = process.argv[2];
if (!place) {
	console.error("Usage: bun scripts/watch.ts <place>");
	process.exit(1);
}

const run = (cmd: string[]) =>
	spawnSync(cmd, { stdout: "inherit", stderr: "inherit" }).exitCode === 0 ||
	process.exit(1);

run(["bun", "scripts/generate-build-hash.ts"]);
run(["bun", "scripts/net.ts", place]);

const children = [
	...blinkFiles([place]).map((file) =>
		Bun.spawn(["blink", file, "--watch", "--yes", "--quiet"], {
			stdout: "inherit",
			stderr: "inherit",
		}),
	),
	Bun.spawn(["rbxtsc", "-w", "-p", `places/${place}/tsconfig.build.json`], {
		stdout: "inherit",
		stderr: "inherit",
	}),
];

const stop = () => {
	for (const child of children) child.kill();
	process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

await Promise.race(children.map((child) => child.exited));
stop();

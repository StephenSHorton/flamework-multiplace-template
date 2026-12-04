---

name: tests
description: Write and run Jest specs (@rbxts/jest) for this multi-place roblox-ts template with gate test. Use when adding, running or debugging *.spec.ts / *.spec.tsx tests.
---

# Tests

Specs sit beside the code: `foo.ts` → `foo.spec.ts` (`.spec.tsx` for Vide). They compile with everything else and run inside Roblox, in Run mode, in a throwaway place built from the place's `test.project.json`.

```ts
import { describe, expect, it } from "@rbxts/jest-globals";
```

Always import the globals. Specs run on the server: no `LocalPlayer`. Pass players, atoms and sources in as arguments (see `places/common/src/client/ui/Coins.spec.tsx`). jecs: make a fresh `world()` per test. Vide: `mount(() => <Comp />, new Instance("Frame"))`, assert on the instances, call the returned unmount.

Each place is its own test run. Common specs compile into every place, so they run in each.

## Running

`gate test` (the gate CLI, pinned in `rokit.toml`) runs one place's specs in a hidden Studio that the running `gate serve` starts and stops. Build the place first: `bun run test:<place>` does both. `gate serve` must be running. Run from the repo root and name the place's test project with `--project`.

| Task      | Command                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------ |
| All (PC)  | `hearth run -- bun run test`                                                                           |
| One place | `hearth run -- bun run test:game`                                                                      |
| One file  | `gate test --project places/game/test.project.json places/game/out/game/src/shared/ecs/spin.spec.luau` |
| By path   | `gate test --project places/game/test.project.json spin` (a Jest path regex)                           |
| By name   | `gate test --project places/lobby/test.project.json -t "countdown"`                                    |
| As JSON   | `gate test --project places/game/test.project.json --json`                                             |

- File and folder paths must be the compiled ones under `places/<place>/out/` (`places/<place>/src/...` paths match nothing: "no test ran"); anything else is a Jest path regex.
- Each run gets a fresh test place `gate-test-<n>` from gate's blank template (no world, no download). It never touches an open Studio, a copy or Team Create.
- A test Studio takes one of serve's `maxStudios` slots, like a copy. No free slot: exit 1, or `--wait` (up to 10 minutes).
- Exit codes: 0 every test passed, 2 a test failed or a spec file failed to load, 1 the tests couldn't run (no serve, no slot, Studio didn't start, the push failed, `--timeout`, no test ran).
- `--json`: one object with `numPassed`, `numFailed`, `numTotal`, `tests` (`file`, `name`, `status`, `failureMessages`), `failures`, `suiteErrors`, `error`, `exitCode`. Read it instead of re-running.
- gate patches the roblox-ts runtime in the test push only (roblox-ts#3011: without it every spec file after the first fails with "Invalid module access"). `include/` and the game's runtime are untouched.
- No Studio on the machine (Mac): run the tests on the PC.

Specs and the jest packages never reach the live places: each `default.project.json` `globIgnorePaths` drops them. Check with `gate push --project places/<place>/default.project.json --dry-run --json` (no `.spec` paths).

Details: `gate test -h` and "Testing" in gate's `docs/agents.md`.

# AGENTS.md

Guidance for agents working in this repository.

## Project

A multi-place Roblox template in **roblox-ts**. Two places (`lobby`, `game`) share `places/common` through TypeScript `rootDirs`. Stack: plain modules + a start-up loader, **jecs** for world entities, **Blink** for all networking, **Charm** atoms for state (synced with **charm-sync**), **Vide** for UI, **Lapis** for saving, **Janitor** for cleanup. No framework, no compiler plugin. Same patterns as roblox-ts-template, per place.

## Commands

Bun runs everything (`bunfig.toml` sets `[run] bun = true`, so rbxtsc, eslint and biome run on Bun even where Node is installed).

```bash
bun install
rokit install           # gate, blink (rokit.toml)
bun run build           # both places: build hash + Blink, then rbxtsc
bun run build:lobby     # one place (build:game)
bun run check:lobby     # same without cleaning out/ (check:game)
bun run watch:lobby     # Blink --watch + rbxtsc -w for one place; stop with Ctrl+C
bun run net             # Blink only, every place
bun run test            # specs of both places in a hidden Studio (test:lobby, test:game)
bun run lint            # eslint --fix, biome --write
```

## Studio sync (Gate)

[Gate](https://github.com/StephenSHorton/gate) syncs each place's `out/` into Studio. It reads `places/<place>/default.project.json` (Rojo format, which rbxtsc also needs).

```bash
gate plugin install     # once; restart Studio
bun run serve           # one gate serve for both places, leave running
bun run build && bun run push:all   # or push:lobby / push:game
```

- Each project's `servePlaceIds` must list its place id, or `gate serve` refuses to start.
- Studio edits are merged, not overwritten. Clashes are refused: `gate push` exits 2 and names them. Never pass `--force` unless asked. `--dry-run --json` previews; `gate status --json` shows what the serve holds.
- Nothing syncs on file change: push after a build.

## Checks (run locally - no CI)

```bash
bun install --frozen-lockfile
bun run build
bunx biome ci .
bun eslint places/
hearth run -- bun run test      # PC; see Tests
gate push --project places/<place>/default.project.json --dry-run --json   # with serve running: no .spec paths
```

## World geometry

**Edit mode first.** Everything that can exist before runtime exists as real instances in the Edit DataModel, built at its fullest, so it can be seen and judged in Studio without pressing Play. Building world, models or UI at server start (visible only in Play) needs an obvious reason, such as an object spawned during a round. Collaborators can only see and review what exists in Edit. Something that must stay hidden until it's needed still exists in Edit, and the game hides it at startup: hide at startup, never build at startup.

- Generated content comes from deterministic builder code in git (same input, same instances; no random ids or timestamps). Run the builder in your copy's Edit DataModel, check it, then keep the result as gate world units (`gate world add`/`gate world pull`, one unit per piece, never a unit for a shared parent folder) and commit it with the code.
- Never hand-place world in the shared place; units reach it through gate.

Tangible world objects are **edit-time**, not spawned from services on Play.

Break things into **small, named pieces** with maximum control:

- Split a station/prop into **several ProceduralModels** (body, frame, attachments) rather than one mega-model.
- Inside a model, keep **body, hardware, and interaction planes** as separate instances.
- Prefer **ProceduralModel** generators (`OnGenerate`) so Size and attributes in Properties regenerate the object.
- Prefer **EditableMesh** on `MeshPart`s for custom topology: recesses, arches, bevels, anything a box/wedge/cylinder can't do cleanly. Build vertices and triangles, then bake (`AssetService:CreateDataModelContentAsync` + `CreateMeshPartAsync`). Call `parameters.Pause()` before those yielding APIs.
- Use primitive `Part`s only for simple collision, sensors, or hardware that already _is_ a ball/cylinder.
- Never fill a volume with a solid slab and overlay decorations — they z-fight. Either cut the shape into the EditableMesh or abut non-overlapping pieces.
- Never set `BasePart.Position` when assembling; always `CFrame` / `PivotTo` (Position depenetrates and refuses overlaps).
- Play-mode instance edits do not persist — generate and author in Edit.

## Architecture

```
places/
├── common/                  never built alone; compiled into every place
│   ├── net/net.blink        Sync, SyncReady (RemoteScope COMMON)
│   └── src/
│       ├── server/systems/  players, data (Lapis + preflush), sync (charm-sync)
│       ├── client/          state.ts (playerData), systems/sync, ui/Coins
│       └── shared/          loader, scheduler, data/, sync.ts, constants/places.ts
├── lobby/                   a place
│   ├── default.project.json, test.project.json, tsconfig*.json
│   └── src/
│       ├── server/          main.server.ts, systems/lobby (countdown, teleport)
│       ├── client/          main.client.ts, systems/{lobby,ui}, ui/App
│       └── shared/lobby/    lobbyAtom, LobbyManager, lobbyStatus
└── game/                    a place, same shape
    ├── net/net.blink        Spinners (RemoteScope GAME)
    └── src/                 systems/{round,spinners,ui}, shared/{game,ecs}
```

- Each place's `tsconfig.build.json` sets `rootDirs: ["src", "../common/src"]`; output is `places/<place>/out/{<place>,common}/src/...`. The project file mounts `common` beside `TS` in ServerScriptService, ReplicatedStorage and StarterPlayerScripts.
- Import across folders with aliases, never `../../`: `@common/*`, `@lobby/*`, `@game/*` (`tsconfig.base.json`). Common never imports a place.
- Persistent player data lives in common (`Data`, `DataManager`). Place-only state (countdown, round timer) lives in the place's own atom.

### Loader and systems

A module in a `systems/` folder is plain exports, all optional:

```ts
export const order = 30; // lower first; ties by name
export function init() {} // every init runs before any start
export function start() {} // own thread, may yield
export function step(dt: number) {} // per frame, in order
```

`main.server.ts` / `main.client.ts` call `load(systemsOf(script), scheduler)`: common's `systems` and the place's are loaded as one list, sorted by `order`. All `init`s run, every `step` goes to the `Scheduler` (Heartbeat on the server, RenderStepped on the client, each wrapped in a profiler label and pcall), then every `start` is spawned. A system that throws while being required or in `init` is reported as an error with its traceback (`[loader] <name> failed in <phase>: ...`, raised in its own thread so it shows red and reaches the game's error reports) and dropped, with no step and no start; a throwing `start` is reported the same way. The rest keep loading. Register hooks (`onPlayerAdded`, `addSync`) in `init`.

Server order: players 0, data 10, sync 20, lobby/round/spinners 30. Client order: sync 0, lobby/round 10, spinners 30, ui 50.

### Blink

- One `.blink` per place plus common's. Each has its own `RemoteScope`, so their remotes never clash, and a place's network holds only common's events and its own.
- `bun run net` (also build, check, watch) writes `places/<x>/src/{server,client}/net.luau` + `.d.ts` (gitignored). rbxtsc copies them into `out/`.
- Import with `import * as Net from "../net"` from `src/server` or `src/client` code (common's or the place's own).
- A place with no events of its own has no `.blink` (lobby). Add `places/<place>/net/net.blink` and the scripts pick it up.
- Shared structs: a types-only `.blink` in `places/common/net`, `import`ed by the files that need it. An `import` copies events too, so keep events out of it.
- Validate every client→server value on the server.

### Charm and charm-sync

- State lives in atoms. Update with a new value (`produce()`, `DataManager.updateData`); never mutate what you read. Don't yield inside `effect()`.
- `common/src/server/systems/sync.ts` sends charm-sync patches over common's Blink `Sync` event (typed `unknown`: Blink passes it as a plain remote argument, so charm-sync's array fix applies; removed values arrive as `None`). A client is added when it fires `SyncReady`.
- Sync more state: server `addSync(() => ({ lobby: lobbyAtom }))` (or per player: `(player) => ({ [key]: selector })`), client `client.addSignals({ lobby: lobbyAtom })`, both in `init`. Keys are unique; per-player keys include the user id (`data-<userId>`).

### jecs (game place)

- Components are preregistered in `places/game/src/shared/ecs/components.ts` (`jecs.component()`), so any world made after that module loads has them, test worlds included.
- Systems are functions of `(world, dt)`; `spin` runs on both sides.
- The server owns three spinners and sends `Spinners` (full snapshot, 10 Hz, unreliable). The client mirrors them into its world, makes a Part per entity (destroyed by an `OnRemove` hook) and draws them each frame.

### Vide

- `tsconfig.base.json` sets `jsx: "react"`, `jsxFactory: "Vide.jsx"`, `jsxFragmentFactory: "Vide.Fragment"`. Every `.tsx` imports `Vide` (with the biome-ignore comment).
- Components run once. Reactive props are functions: ``Text={() => `${coins()} coins`}``. Read an atom with `useAtom` from `@rbxts/vide-charm`. Clean up with `cleanup(() => janitor.Destroy())`.
- Each place mounts its own `ui/App.tsx`; shared pieces (`Coins`) live in `common/src/client/ui`.

### Saving and teleports

- `common/src/server/systems/data.ts`: one Lapis document per player. An `effect` writes every `DataManager` change to it; play time is stamped before close. Migrations are append-only.
- In Studio a mock store is used (`USE_MOCK_DATA = RunService.IsStudio()`), so two Studio instances can teleport-test without lock fights.
- In Studio, where DataStores are unavailable (an unpublished place copy, `game.PlaceId == 0`, or `GetDataStore` throws), Lapis gets an in-memory DataStoreService (`common/src/server/data/memory-store.ts`, via `setConfig({ dataStoreService })`) and the server warns that nothing is saved. A live server never uses it: there a DataStore failure stays an error rather than silently not saving.
- Before `TeleportService.TeleportAsync`, call `preflush(player)` for each player: it stamps play time and the effect writes the latest data. The destination server steals the session lock and reads it. Teleport only players where `isLoaded(player)`. Never carry player state in TeleportData.
- Real place ids go in `places/common/src/shared/constants/places.ts`.

### Janitor

Use `@rbxts/janitor` for connections and instances. `players.ts` gives each player a Janitor that is destroyed when they leave: `onPlayerAdded((player, janitor) => janitor.Add(...))`.

## Tests

Specs sit beside the code (`foo.spec.ts`, `.spec.tsx` for Vide) and import from `@rbxts/jest-globals`. Each place runs its own specs plus common's with `gate test --project places/<place>/test.project.json`: the running `gate serve` makes a fresh test place from gate's blank template, starts a hidden Studio on it, pushes the place's test project into it, runs Jest in Run mode and then kills the Studio and deletes the place. It never touches an open Studio, a copy or Team Create.

- `gate serve` must be running (`bun run serve`); without it `gate test` exits 1 "gate test needs a running gate serve".
- PC: `hearth run -- bun run test` (or `test:lobby` / `test:game`: build the place, then `gate test --project ...`). A test Studio takes one of serve's `maxStudios` slots; with none free `gate test` exits 1, or add `--wait`.
- Exit codes: 0 every test passed, 2 a test failed or a spec file failed to load, 1 the tests couldn't run (no serve, no slot, Studio didn't start, timeout).
- `gate test --json` prints one JSON object: `numPassed`, `numFailed`, `numTotal`, `tests`, `failures`, `suiteErrors`, `error`, `exitCode`.
- gate applies the roblox-ts#3011 RuntimeLib patch to the test push only; `include/` and real places are untouched.
- Specs run on the server: no `LocalPlayer`. Pass players, atoms and sources in.

Details: `.claude/skills/tests/SKILL.md`.

## Adding a place

1. Copy `places/lobby` to `places/<new>`; rename `name` in both project files and set `servePlaceIds`.
2. Add `@<new>/*` to `tsconfig.base.json` paths.
3. Add `build:<new>`, `check:<new>`, `watch:<new>`, `test:<new>`, `push:<new>` to `package.json` and its project to `serve`.
4. Need events? Add `places/<new>/net/net.blink` with its own `RemoteScope`.
5. Add the place id to `places/common/src/shared/constants/places.ts`.

## Local library development

Junction the library into `node_modules/@rbxts/<lib>/`, or point the project at its real `out/`:

```json
"@rbxts": {
	"$path": "../../node_modules/@rbxts",
	"<lib>": { "$className": "Folder", "out": { "$path": "../../../<lib>/out" } }
}
```

`../../` is the repo root. After rebuilding the library, `bun run push:all`.

## Code style

- **Biome** formats (tabs, double quotes) and lints with `@rbxts/biome-plugin-roblox-ts` (plugin paths in `biome.json`). It also formats Markdown: run `bun run format` after editing docs. `scripts/` has the linter off.
- **ESLint** with `eslint-plugin-roblox-ts` for type-aware rules.
- Prefix unused variables with `_`. One module per file; keep modules small.
- Don't edit `places/common/src/shared/constants/build.ts` or the generated `net.luau` / `net.d.ts`.

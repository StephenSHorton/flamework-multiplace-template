# roblox-ts-multiplace-template

A multi-place Roblox template in roblox-ts: a `lobby` and a `game` place sharing `places/common`. [jecs](https://github.com/Ukendio/jecs) entities, [Blink](https://github.com/1Axen/blink) networking, [Charm](https://github.com/littensy/charm) state with charm-sync, [Vide](https://github.com/centau/vide) UI, [Lapis](https://github.com/nezuo/lapis) saving. No framework. Runs on [Bun](https://bun.sh). For one place see roblox-ts-template.

## Setup

```bash
bun install
rokit install          # gate, blink, jest-roblox (rokit.toml)
gate plugin install    # once; restart Studio
```

Put each place id in its project (`places/lobby/default.project.json`, `places/game/default.project.json`: `"servePlaceIds": [123]`) and in `places/common/src/shared/constants/places.ts`. gate won't serve without them.

```bash
bun run serve                       # one serve for both places; leave running
bun run build && bun run push:all   # after each change (or push:lobby / push:game)
```

## Layout

- `places/common/`: compiled into every place (tsconfig `rootDirs`). Player data, saving, state sync, loader, scheduler.
- `places/<place>/`: a place with its own project file, systems and UI.
- `places/*/net/net.blink`: network events, one file per place plus common's. Generated into `src/{server,client}/net.luau` on build.
- `src/{server,client}/systems/`: modules loaded at start (`order`, `init`, `start`, `step`), common's and the place's together.
- `*.spec.ts`: tests, run with `bun run test`.

Player data follows players between places through Lapis: `preflush` before each teleport, the next server steals the session lock.

See `AGENTS.md` for how it fits together.

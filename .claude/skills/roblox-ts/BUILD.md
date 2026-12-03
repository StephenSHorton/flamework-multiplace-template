# Build & Deployment Reference

Compilation, optimization, and deployment workflows.

## Build Commands

```bash
# Single build
npx rbxtsc

# Watch mode
npx rbxtsc -w

# Verbose output
npx rbxtsc -w --verbose

# Type check only
npx rbxtsc --noEmit

# Production build
npx rbxtsc --production
```

## Compiler Options

### Watch Mode

Automatically rebuilds on file changes. Best for development.

### Verbose Mode

Shows detailed compilation steps. Good for debugging.

### Production Mode

Optimizes output Luau code.

## Studio sync (Gate)

```bash
# Terminal 1: leave running (place IDs in each project's servePlaceIds)
bun run serve

# After a build
bun run push:all
```

The Gate plugin (`gate plugin install`, once) connects on its own.

## Publishing

1. Build production: `npx rbxtsc --production`
2. Publish place file in Studio
3. Test in live environment
4. Monitor for errors

## Troubleshooting

**Compilation errors**: Check tsconfig.json syntax
**Missing types**: Install @rbxts/types
**Build not in Studio**: run `bun run push:<place>`; verify outDir matches project `$path`s
**Performance issues**: Use production mode

# AGENTS.md

Chrome/Firefox MV3 extension (TypeScript + esbuild, CodeMirror 6) that detects and formats code blocks on any webpage via pluggable formatter backends.

## Environment gotcha

In some WSL setups bare `npm`/`npx` on PATH resolve to the **Windows** npm shim (`/mnt/c/Program Files/nodejs/npm`) and fail on the WSL mount with UNC-path errors (`UNC paths are not supported`, rollup `MODULE_NOT_FOUND`). If that happens, drive everything with the Linux `node` instead:

- Install/test: `node "/mnt/c/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" install|test`
- Or invoke tools directly: `node config/esbuild.config.js`, `node node_modules/vitest/vitest.mjs run`
- `npm run build` can break at its chained `npm run build:css`; compile CSS directly: `node node_modules/sass/sass.js src/css/content.scss css/content.min.css --style=compressed --no-source-map`

(On a plain Linux checkout with `/usr/bin/npm`, plain `npm test` / `npm run typecheck` work normally.)

## Commands (verified)

- Tests pass on main (152 tests, 12 files). Vitest, jsdom env, tests colocated as `src/**/*.test.ts`. Single file: `node node_modules/vitest/vitest.mjs run src/content/detection.test.ts`
- `npm run typecheck` (`tsc --noEmit`) passes cleanly on main.
- `npm run lint` is **broken**: eslint 8 with no `.eslintrc*` config anywhere in the repo.

## Build outputs are committed

The `.gitignore` only excludes `node_modules/`, `dist/`, logs and editor dirs — it does **not** ignore build outputs. These generated files are git-tracked and referenced by `manifest.json`: `background.min.js`, `content.min.js`, `options.js`, `changelog.js`, `css/content.min.css`, and everything in `wasm/*` (copied from node_modules by the build). After changing source or deps, rebuild and commit updated artifacts together with source changes. Ignore `tsconfig.json`'s `outDir: ./dist` — real output goes to repo root.

## Architecture

- Four entrypoints bundled by `config/esbuild.config.js`: `src/background.ts` (MV3 service worker), `src/content.ts` → `src/content/*` (content script injected into `<all_urls>`), `src/options.ts`, `src/changelog.ts`. HTML pages live in `assets/` and are copied to repo root by the build.
- Formatting uses a strategy registry (`src/formatters/registry.ts`): language → formatter id, last registered wins (Prettier overrides js-beautify for web languages). Prettier/js-beautify are bundled; Biome/Ruff/Gofmt/SQL/YAML/TOML are WASM, lazy-loaded at runtime from `/wasm` via `chrome.runtime.getURL` (`src/formatters/wasm-loader.ts`); CSP already allows `'wasm-unsafe-eval'`.
- Adding a WASM formatter requires four edits: dependency in `package.json`, `copyWasmFiles()` in `config/esbuild.config.js`, a class in `src/formatters/wasm-formatters.ts`, registration in `registry.ts`.

## Extension conventions

- Keep `version` in sync between `manifest.json` and `package.json`.
- Display name/description are i18n keys (`__MSG_extName__`) resolved from `_locales/`; default locale `en`.
- Ship with `npm run package:chrome` / `package:firefox` (zips repo root minus dev files).

## Release process

- Tag releases as `release-X.Y.Z` (annotated tag) and push with `git push origin release-X.Y.Z`.
- Create a GitHub release via `gh release create` with two assets:
  - `code-formatter-firefox.zip` — the extension zip to upload to addons.mozilla.org
  - `code-formatter-firefox-source.zip` — source zip for addon review (TypeScript source, build config, manifest, assets; no `node_modules/`, no minified JS, no WASM)
- Release notes should reference any relevant issues (e.g. `#5`).

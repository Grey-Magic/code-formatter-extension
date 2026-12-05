# Changelog

## v1.9.7 (2026-08-23)

### New
- **Use Tabs Option**: Added "Use tabs instead of spaces" toggle in Settings page with HTML checkbox and storage persistence.
- **Context Menu Expansion**: Added 16 new languages to `CONTEXT_MENU_LANGUAGE_MAP`: Rust, Ruby, Lua, Zig, Dart, PHP, Java, C, C++, C#, Swift, Kotlin, Scala, R, Bash, and Makefile.
- **Toast Stacking**: Toast notifications now reposition vertically when multiple are active instead of overlapping.

### Improved
- **Settings Deduplication**: Replaced local `FormatterSettings` interface in `options.ts` with `Required<ExtensionSettings>` from shared types. Local `defaultSettings` now aliases `DEFAULT_SETTINGS` from constants. Theme validation uses `AVAILABLE_THEMES` array.
- **Language Detection Performance**: All `DETECTION_PATTERNS` regexes now include the `g` flag by default, eliminating the `new RegExp(source, flags + "g")` allocation per pattern per scan. Also replaced `matchDetails` string arrays with a numeric `langMatchCounts` counter.
- **Code Scanner Performance**: `isWordChar` and new `isSpace` helper in `code-scan.ts` now use char code comparisons (`charCodeAt`) instead of `/\w/.test()` and `/\s/.test()` which allocate RegExp per character.
- **Editor Theme Lookup**: `DARK_THEMES` changed from `ThemeName[]` to `ReadonlySet<ThemeName>`, `.includes()` → `.has()`.
- **Extension Regex**: `CODE_EXTENSIONS_RE` in `utils.ts` derived from `LANGUAGES_BY_EXTENSION` keys, replacing hardcoded duplicate in `file-loader.ts`.
- **Formattable Languages**: Added `less`, `jsx`, `tsx` to `FORMATTABLE_LANGUAGES` set.
- **Language Defaults**: Fixed `semi: false` for Python, YAML, TOML, Markdown, Dockerfile, and dotenv in `LANGUAGE_DEFAULTS`.
- **Constants Consolidation**: Added `SEARCH_BAR`, `SEARCH_BTN`, `SEARCH_INPUT`, `SEARCH_CLOSE`, `SEARCH_COUNT`, `TOAST_STYLES` to `CSS_CLASSES`. Added `BUTTON_TOGGLE_ORIGINAL`, `BUTTON_BATCH_FORMAT`, `BUTTON_MINIFY`, `BUTTON_PRINT` to `ELEMENT_IDS`. Updated `toolbar.ts` and `toast.ts` to use them.

### Fixed
- **Settings Load Bug**: Moved `Object.assign(currentSettings, result)` before guarded `ignoredSites`/`minify` checks in `content.ts` so `undefined` from storage no longer overwrites the defaults.
- **Rate Limit Memory Leak**: Added `chrome.tabs.onRemoved` listener in `background.ts` to clean up `rateLimitMap` entries when tabs close.
- **Status Bar Selector**: Replaced hardcoded `.code-formatter-status-bar__item` string with `CSS_CLASSES.STATUS_BAR_ITEM` in `status-bar.ts`.

---

## v1.9.6 (2026-07-29)

### New
- Format on Save (Ctrl+S / Cmd+S)
- Batch Format All (Ctrl+Shift+B)
- Format Selection
- Biome Formatter (WASM-based)
- Formatter Selector (Prettier, js-beautify, Biome)
- Print Formatted Code
- Extension Icon opens Settings
- Dockerfile, Makefile, .env Support
- Context Menu for language selection

### Improved
- Language detection for special filenames
- Theme dropdown with all 10 themes
- Word wrap toggle
- Modular architecture
- 104 tests passing

### Fixed
- Duplicate null check in background handler
- Redundant parentElement access
- Wrap status display always showing 'off'
- Missing themes in options dropdown
- Missing tsconfig.json

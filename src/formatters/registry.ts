import type { IFormatter, FormatResult, FormatterSettings } from "./types";
import { normalizeLanguage } from "./types";
import { PrettierFormatter } from "./prettier-formatter";
import { JsBeautifyFormatter } from "./js-beautify-formatter";
import { FallbackFormatter } from "./fallback-formatter";
import { MinifyFormatter } from "./minify";
import {
  RuffFormatter,
  GofmtFormatter,
  SqlFormatter,
  YamlFormatter,
  TomlFormatter,
  BiomeFormatter,
} from "./wasm-formatters";

/**
 * Registry that manages all available formatters.
 * Uses a strategy pattern to route formatting requests to the appropriate formatter.
 * Instantiated once below as the module-level singleton; not exported so all
 * formatting goes through `formatterRegistry`.
 */
class FormatterRegistry {
  private formatters: Map<string, IFormatter> = new Map();
  private languageMap: Map<string, string> = new Map();
  private languageFormatters: Map<string, string[]> = new Map();
  /** Held separately so minify never becomes a language's default formatter */
  private readonly minifyFormatter = new MinifyFormatter();

  constructor() {
    this.registerDefaultFormatters();
  }

  /**
   * Register all default formatters
   */
  private registerDefaultFormatters(): void {
    // Register formatters. Prettier is registered LAST among web-language
    // claimants so that, with "last registered wins", Prettier owns the
    // default for web languages when no preferredFormatter is given.
    // (A caller-supplied preferredFormatter is always checked first.)
    this.register(new JsBeautifyFormatter());
    this.register(new RuffFormatter());
    this.register(new GofmtFormatter());
    this.register(new SqlFormatter());
    this.register(new YamlFormatter());
    this.register(new TomlFormatter());
    this.register(new BiomeFormatter());
    this.register(new PrettierFormatter());
    this.register(new FallbackFormatter());
  }

  /**
   * Register a formatter
   */
  register(formatter: IFormatter): void {
    this.formatters.set(formatter.metadata.id, formatter);

    // Map languages to this formatter
    formatter.metadata.languages.forEach((lang) => {
      const normalized = normalizeLanguage(lang);
      // If multiple formatters support a language, the last one registered
      // wins. Prettier is registered last so it owns web-language defaults.
      this.languageMap.set(normalized, formatter.metadata.id);

      // Track all formatters per language for the selector
      const existing = this.languageFormatters.get(normalized) || [];
      existing.push(formatter.metadata.id);
      this.languageFormatters.set(normalized, existing);
    });
  }

  /**
   * Get the best formatter for a language
   * Priority: true formatters over beautifiers
   */
  getFormatter(
    language: string,
    preferredFormatterId?: string,
  ): IFormatter | null {
    const normalized = normalizeLanguage(language);

    // If a preferred formatter is specified, try to use it
    if (preferredFormatterId) {
      const preferred = this.formatters.get(preferredFormatterId);
      if (
        preferred &&
        preferred.metadata.languages.some(
          (l) => normalizeLanguage(l) === normalized,
        )
      ) {
        return preferred;
      }
    }

    const formatterId = this.languageMap.get(normalized);

    if (formatterId) {
      return this.formatters.get(formatterId) || null;
    }

    return null;
  }

  /**
   * Get formatter by ID
   */
  getFormatterById(id: string): IFormatter | null {
    return this.formatters.get(id) || null;
  }

  /**
   * Format code using the appropriate formatter.
   * Routes to the minifier when settings.minify is enabled and the language
   * is minifiable; otherwise uses the normal strategy lookup.
   */
  async format(
    code: string,
    language: string,
    settings?: FormatterSettings,
  ): Promise<FormatResult> {
    if (settings?.minify && this.minifyFormatter.supports(language)) {
      return this.minifyFormatter.format(code, language, settings);
    }

    const formatter = this.getFormatter(language, settings?.preferredFormatter);

    if (!formatter) {
      return {
        success: false,
        code,
        error: `No formatter available for language: ${language}`,
      };
    }

    return formatter.format(code, language, settings);
  }

  /**
   * Check if a language is supported
   */
  isSupported(language: string): boolean {
    return this.languageMap.has(normalizeLanguage(language));
  }

  /**
   * Get all supported languages
   */
  getSupportedLanguages(): string[] {
    return Array.from(this.languageMap.keys());
  }

  /**
   * Get all registered formatters
   */
  getAllFormatters(): IFormatter[] {
    return Array.from(this.formatters.values());
  }

  /**
   * Get formatters for a specific language
   */
  getFormattersForLanguage(language: string): IFormatter[] {
    const normalized = normalizeLanguage(language);
    const formatterIds = this.languageFormatters.get(normalized) || [];
    return formatterIds
      .map((id) => this.formatters.get(id))
      .filter((f): f is IFormatter => f !== undefined);
  }
}

// Singleton instance
export const formatterRegistry = new FormatterRegistry();

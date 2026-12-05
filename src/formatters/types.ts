export interface FormatterSettings {
  indentSize: number;
  useTabs: boolean;
  singleQuote?: boolean;
  semi?: boolean;
  trailingComma?: "none" | "es5" | "all";
  e4x?: boolean;
  spaceInEmptyParens?: boolean;
  unescapeStrings?: boolean;
  keepArrayIndentation?: boolean;
  quoteStyle?: "single" | "double" | "preserve";
  /** WASM-specific quote style (e.g. ruff_fmt); separate from `quoteStyle`. */
  quoteStyleWasm?: "single" | "double" | "preserve";
  keywordCase?: "upper" | "lower" | "preserve";
  alignEntries?: boolean;
  alignComments?: boolean;
  indentTables?: boolean;
  autoFormatOnType?: boolean;
  formatOnPasteMinLength?: number;
  /** When true, compress (minify) instead of beautifying */
  minify?: boolean;
  preferredFormatter?: string;
  lineWidth?: number;
}

export interface FormatResult {
  success: boolean;
  code: string;
  error?: string;
}

export interface FormatterCapabilities {
  isFormatter: boolean;
  isOpinionated: boolean;
  tolerant: boolean;
}

export interface FormatterMetadata {
  id: string;
  name: string;
  description: string;
  languages: string[];
  capabilities: FormatterCapabilities;
}

export interface IFormatter {
  readonly metadata: FormatterMetadata;
  format(
    code: string,
    language: string,
    settings?: FormatterSettings,
  ): Promise<FormatResult>;
  isAvailable(): boolean;
}

const LANGUAGE_ALIASES: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  pyi: "python",
  rs: "rust",
  golang: "go",
  yml: "yaml",
  rb: "ruby",
  sh: "bash",
  zsh: "bash",
};

export function normalizeLanguage(language: string): string {
  return LANGUAGE_ALIASES[language.toLowerCase()] || language.toLowerCase();
}

/**
 * Options page script for Code Formatter Extension
 * Handles settings management, form interactions, and Chrome storage synchronization
 */

import type { ThemeName, ExtensionSettings } from "./shared/types";
import { DEFAULT_SETTINGS, AVAILABLE_THEMES, LANGUAGE_DEFAULTS } from "./shared/constants";

/**
 * Local settings interface — all properties required for options page binding
 */
type FormatterSettings =     Required<Omit<ExtensionSettings, "formatterByLanguage" | "languageSettings">> & {
      formatterByLanguage?: ExtensionSettings["formatterByLanguage"];
      languageSettings?: ExtensionSettings["languageSettings"];
    };

/**
 * Type for notification display types
 */
type NotificationType = "success" | "error" | "warning";

/**
 * Chrome storage result type for settings retrieval
 */
type StorageResult = Partial<FormatterSettings>;

document.addEventListener("DOMContentLoaded", function (): void {
  // DOM Elements - typed as nullable initially, will be checked
  const form: HTMLFormElement | null = document.getElementById(
    "options-form",
  ) as HTMLFormElement | null;
  const saveBtn: HTMLButtonElement | null = document.getElementById(
    "save-btn",
  ) as HTMLButtonElement | null;
  const resetBtn: HTMLButtonElement | null = document.getElementById(
    "reset-btn",
  ) as HTMLButtonElement | null;
  const notification: HTMLElement | null =
    document.getElementById("notification");

  // Form elements - typed appropriately
  const indentSize: HTMLSelectElement | null = document.getElementById(
    "indent-size",
  ) as HTMLSelectElement | null;
  const quoteStyle: HTMLSelectElement | null = document.getElementById(
    "quote-style",
  ) as HTMLSelectElement | null;
  const theme: HTMLSelectElement | null = document.getElementById(
    "theme",
  ) as HTMLSelectElement | null;
  const wrapLines: HTMLInputElement | null = document.getElementById(
    "wrap-lines",
  ) as HTMLInputElement | null;
  const fontSize: HTMLSelectElement | null = document.getElementById(
    "font-size",
  ) as HTMLSelectElement | null;
  const lineHeight: HTMLInputElement | null = document.getElementById(
    "line-height",
  ) as HTMLInputElement | null;
  const lineHeightValue: HTMLElement | null =
    document.getElementById("line-height-value");
  const singleQuote: HTMLInputElement | null = document.getElementById(
    "single-quote",
  ) as HTMLInputElement | null;
  const semi: HTMLInputElement | null = document.getElementById(
    "semi",
  ) as HTMLInputElement | null;
  const trailingComma: HTMLSelectElement | null = document.getElementById(
    "trailing-comma",
  ) as HTMLSelectElement | null;
  const autoFormatOnType: HTMLInputElement | null = document.getElementById(
    "auto-format-on-type",
  ) as HTMLInputElement | null;
  const formatOnPasteMinLength: HTMLInputElement | null =
    document.getElementById(
      "format-on-paste-min-length",
    ) as HTMLInputElement | null;
  const preferredFormatter: HTMLSelectElement | null = document.getElementById(
    "preferred-formatter",
  ) as HTMLSelectElement | null;
  const languageProfiles: HTMLTextAreaElement | null =
    document.getElementById("language-profiles") as HTMLTextAreaElement | null;
  const useTabs: HTMLInputElement | null = document.getElementById(
    "use-tabs",
  ) as HTMLInputElement | null;
  const minifyMode: HTMLInputElement | null = document.getElementById(
    "minify-mode",
  ) as HTMLInputElement | null;
  const ignoredSites: HTMLTextAreaElement | null = document.getElementById(
    "ignored-sites",
  ) as HTMLTextAreaElement | null;

  // js-beautify options
  const e4x: HTMLInputElement | null = document.getElementById(
    "e4x",
  ) as HTMLInputElement | null;
  const spaceInEmptyParens: HTMLInputElement | null = document.getElementById(
    "space-in-empty-parens",
  ) as HTMLInputElement | null;
  const unescapeStrings: HTMLInputElement | null = document.getElementById(
    "unescape-strings",
  ) as HTMLInputElement | null;
  const keepArrayIndentation: HTMLInputElement | null = document.getElementById(
    "keep-array-indentation",
  ) as HTMLInputElement | null;

  // WASM formatter options
  const quoteStyleWasm: HTMLSelectElement | null = document.getElementById(
    "quote-style-wasm",
  ) as HTMLSelectElement | null;
  const keywordCase: HTMLSelectElement | null = document.getElementById(
    "keyword-case",
  ) as HTMLSelectElement | null;

  // Validate that all required elements exist
  if (
    !form ||
    !saveBtn ||
    !resetBtn ||
    !notification ||
    !indentSize ||
    !quoteStyle ||
    !theme ||
    !wrapLines ||
    !fontSize ||
    !lineHeight ||
    !lineHeightValue ||
    !singleQuote ||
    !semi ||
    !trailingComma ||
    !autoFormatOnType ||
    !formatOnPasteMinLength ||
    !preferredFormatter ||
    !e4x ||
    !spaceInEmptyParens ||
    !unescapeStrings ||
    !keepArrayIndentation ||
    !quoteStyleWasm ||
    !keywordCase ||
    !useTabs ||
    !minifyMode ||
    !ignoredSites
  ) {
    console.error("[Code Formatter] Required DOM elements not found");
    return;
  }

  // Use settings from constants module
  const defaultSettings = { ...DEFAULT_SETTINGS } as FormatterSettings;

  // Theme management
  document.documentElement.setAttribute("data-theme", "dark");

  /**
   * Displays a notification message with icon
   * @param message - The message to display
   * @param type - The type of notification (success, error, warning)
   * @param duration - How long to show the notification in milliseconds
   */
  // Track the hide timer so a second notification isn't cut short by the
  // previous one's pending timeout, and clear stale timers.
  let notificationTimer: ReturnType<typeof setTimeout> | null = null;

  // Parse the per-language profiles JSON textarea safely. Returns `null` on
  // invalid JSON so the caller can leave existing profiles untouched.
  function parseLanguageProfiles(raw: string): {
    formatterByLanguage?: ExtensionSettings["formatterByLanguage"];
    languageSettings?: ExtensionSettings["languageSettings"];
  } | null {
    if (!raw.trim()) return { formatterByLanguage: {}, languageSettings: {} };
    try {
      const parsed = JSON.parse(raw) as {
        formatterByLanguage?: ExtensionSettings["formatterByLanguage"];
        languageSettings?: ExtensionSettings["languageSettings"];
      };
      return {
        formatterByLanguage:
          parsed.formatterByLanguage && typeof parsed.formatterByLanguage === "object"
            ? parsed.formatterByLanguage
            : {},
        languageSettings:
          parsed.languageSettings && typeof parsed.languageSettings === "object"
            ? parsed.languageSettings
            : {},
      };
    } catch (error) {
      console.warn("[Code Formatter] Invalid per-language profiles JSON:", error);
      return null;
    }
  }

  function showNotification(
    message: string,
    type: NotificationType = "success",
    duration: number = 3000,
  ): void {
    notification!.className = `notification notification-${type}`;

    // Inline SVG icon (no external font dependency / offline-safe).
    const icon: HTMLElement = document.createElement("i");
    const svgOpen =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="1em" height="1em">';
    switch (type) {
      case "success":
        icon.innerHTML =
          svgOpen + '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
        break;
      case "error":
        icon.innerHTML =
          svgOpen + '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
        break;
      case "warning":
        icon.innerHTML =
          svgOpen + '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        break;
    }

    notification!.textContent = "";
    notification!.appendChild(icon);
    notification!.appendChild(document.createTextNode(message));

    notification!.classList.add("show");

    if (notificationTimer) clearTimeout(notificationTimer);
    notificationTimer = setTimeout((): void => {
      notification!.classList.remove("show");
      notificationTimer = null;
    }, duration);
  }

  /**
   * Synchronizes the line height slider and display value
   */
  function syncLineHeightElements(): void {
    const value: string = lineHeight!.value;
    lineHeightValue!.textContent = value;
  }

  // Line height slider event listeners
  lineHeight.addEventListener("input", syncLineHeightElements);

  /**
   * Loads saved settings from Chrome storage
   */
  function loadSettings(): void {
    const storageKeys: Array<keyof FormatterSettings> = [
      "indentSize",
      "quoteStyle",
      "theme",
      "wrapLines",
      "fontSize",
      "lineHeight",
      "singleQuote",
      "semi",
      "trailingComma",
      "autoFormatOnType",
      "formatOnPasteMinLength",
      // js-beautify options
      "e4x",
      "spaceInEmptyParens",
      "unescapeStrings",
      "keepArrayIndentation",
      // WASM formatter options
      "quoteStyleWasm",
      "keywordCase",
      // Tabs/spaces
      "useTabs",
      // Minify + site ignore
      "minify",
      "ignoredSites",
      // Formatter selection
      "preferredFormatter",
      // Track 1 per-language profiles
      "formatterByLanguage",
      "languageSettings",
    ];

    chrome.storage.sync.get(
      storageKeys,
      function (result: StorageResult): void {
        if (chrome.runtime.lastError) {
          console.warn(
            "[Code Formatter] Storage load error:",
            chrome.runtime.lastError.message,
          );
          showNotification("Failed to load settings", "error");
          return;
        }

        // Apply loaded settings or defaults with proper type handling
        indentSize!.value = String(
          result.indentSize ?? defaultSettings.indentSize,
        );
        quoteStyle!.value = result.quoteStyle || defaultSettings.quoteStyle;
        theme!.value = result.theme || defaultSettings.theme;
        wrapLines!.checked =
          result.wrapLines !== undefined
            ? result.wrapLines
            : defaultSettings.wrapLines;
        fontSize!.value = result.fontSize || defaultSettings.fontSize;
        lineHeight!.value = String(
          result.lineHeight ?? defaultSettings.lineHeight,
        );
        singleQuote!.checked =
          result.singleQuote !== undefined
            ? result.singleQuote
            : defaultSettings.singleQuote;
        semi!.checked =
          result.semi !== undefined ? result.semi : defaultSettings.semi;
        useTabs!.checked =
          result.useTabs !== undefined ? result.useTabs : defaultSettings.useTabs;
        trailingComma!.value =
          result.trailingComma || defaultSettings.trailingComma;
        autoFormatOnType!.checked =
          result.autoFormatOnType !== undefined
            ? result.autoFormatOnType
            : defaultSettings.autoFormatOnType;
        formatOnPasteMinLength!.value = String(
          result.formatOnPasteMinLength ??
            defaultSettings.formatOnPasteMinLength,
        );

        // js-beautify options
        e4x!.checked =
          result.e4x !== undefined ? result.e4x : defaultSettings.e4x;
        spaceInEmptyParens!.checked =
          result.spaceInEmptyParens !== undefined
            ? result.spaceInEmptyParens
            : defaultSettings.spaceInEmptyParens;
        unescapeStrings!.checked =
          result.unescapeStrings !== undefined
            ? result.unescapeStrings
            : defaultSettings.unescapeStrings;
        keepArrayIndentation!.checked =
          result.keepArrayIndentation !== undefined
            ? result.keepArrayIndentation
            : defaultSettings.keepArrayIndentation;

        // WASM formatter options
        quoteStyleWasm!.value =
          result.quoteStyleWasm || defaultSettings.quoteStyleWasm;
        keywordCase!.value = result.keywordCase || defaultSettings.keywordCase;

        minifyMode!.checked =
          typeof result.minify === "boolean"
            ? result.minify
            : defaultSettings.minify;
        ignoredSites!.value = (
          Array.isArray(result.ignoredSites) ? result.ignoredSites : []
        ).join("\n");

        // Formatter selection
        preferredFormatter!.value =
          result.preferredFormatter ||
          (defaultSettings.preferredFormatter as string);

        // Track 1 per-language profiles
        if (languageProfiles) {
          languageProfiles.value = JSON.stringify(
            {
              formatterByLanguage: result.formatterByLanguage ?? {},
              languageSettings: result.languageSettings ?? {},
            },
            null,
            2,
          );
        }

        syncLineHeightElements();

        showNotification("Settings loaded successfully", "success", 2000);
      },
    );
  }

  // Event listeners for real-time preview updates

  /**
   * Validates and saves settings to Chrome storage
   * @param e - The click event
   */
  saveBtn.addEventListener("click", function (e: MouseEvent): void {
    e.preventDefault();

    const lineHeightValueNum: number = parseFloat(lineHeight.value);
    if (
      isNaN(lineHeightValueNum) ||
      lineHeightValueNum < 1.0 ||
      lineHeightValueNum > 3.0
    ) {
      showNotification("Line height must be between 1.0 and 3.0", "error");
      lineHeight.focus();
      return;
    }

    const formatOnPasteMinLengthNum: number = parseInt(
      formatOnPasteMinLength.value,
      10,
    );
    if (
      isNaN(formatOnPasteMinLengthNum) ||
      formatOnPasteMinLengthNum < 1 ||
      formatOnPasteMinLengthNum > 50
    ) {
      showNotification(
        "Format on paste minimum length must be between 1 and 50",
        "error",
      );
      formatOnPasteMinLength.focus();
      return;
    }

    // Validate fontSize is a valid number
    const fontSizeNum: number = parseInt(fontSize.value, 10);
    if (isNaN(fontSizeNum) || fontSizeNum < 8 || fontSizeNum > 32) {
      showNotification("Font size must be between 8 and 32", "error");
      fontSize.focus();
      return;
    }

    const settings: FormatterSettings = {
      indentSize: parseInt(indentSize.value, 10) || defaultSettings.indentSize,
      quoteStyle:
        quoteStyle.value === "single" || quoteStyle.value === "double"
          ? quoteStyle.value
          : defaultSettings.quoteStyle,
      theme: AVAILABLE_THEMES.some((t) => t.value === theme.value)
        ? (theme.value as ThemeName)
        : defaultSettings.theme,
      wrapLines: wrapLines.checked,
      fontSize: fontSize.value,
      lineHeight: lineHeightValueNum,
      useTabs: useTabs.checked,
      singleQuote: singleQuote.checked,
      semi: semi.checked,
      trailingComma:
        trailingComma.value === "none" ||
        trailingComma.value === "es5" ||
        trailingComma.value === "all"
          ? trailingComma.value
          : defaultSettings.trailingComma,
      autoFormatOnType: autoFormatOnType.checked,
      formatOnPasteMinLength: formatOnPasteMinLengthNum,
      // js-beautify options
      e4x: e4x.checked,
      spaceInEmptyParens: spaceInEmptyParens.checked,
      unescapeStrings: unescapeStrings.checked,
      keepArrayIndentation: keepArrayIndentation.checked,
      // WASM formatter options
      quoteStyleWasm:
        quoteStyleWasm.value === "single" ||
        quoteStyleWasm.value === "double" ||
        quoteStyleWasm.value === "preserve"
          ? quoteStyleWasm.value
          : defaultSettings.quoteStyleWasm,
      keywordCase:
        keywordCase.value === "upper" ||
        keywordCase.value === "lower" ||
        keywordCase.value === "preserve"
          ? keywordCase.value
          : defaultSettings.keywordCase,
      minify: minifyMode.checked,
      ignoredSites: ignoredSites.value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
      preferredFormatter:
        preferredFormatter.value === "prettier" ||
        preferredFormatter.value === "js-beautify" ||
        preferredFormatter.value === "biome"
          ? preferredFormatter.value
          : "prettier",
      ...(parseLanguageProfiles(languageProfiles?.value ?? "") ?? {}),
    };

    chrome.storage.sync.set(settings, function (): void {
      if (chrome.runtime.lastError) {
        console.warn(
          "[Code Formatter] Storage save error:",
          chrome.runtime.lastError.message,
        );
        showNotification("Failed to save settings", "error");
        return;
      }

      showNotification("Settings saved successfully!", "success");
    });
  });

  /**
   * Resets all settings to default values
   * @param e - The click event
   */
  resetBtn.addEventListener("click", function (e: MouseEvent): void {
    e.preventDefault();

    if (!confirm("Are you sure you want to reset all settings to defaults?")) {
      return;
    }

    indentSize.value = String(defaultSettings.indentSize);
    quoteStyle.value = defaultSettings.quoteStyle;
    theme.value = defaultSettings.theme;
    wrapLines.checked = defaultSettings.wrapLines;
    fontSize.value = defaultSettings.fontSize;
    lineHeight.value = String(defaultSettings.lineHeight);
    singleQuote.checked = defaultSettings.singleQuote;
    semi.checked = defaultSettings.semi;
    trailingComma.value = defaultSettings.trailingComma;
    useTabs.checked = defaultSettings.useTabs;
    autoFormatOnType.checked = defaultSettings.autoFormatOnType;
    formatOnPasteMinLength.value = String(
      defaultSettings.formatOnPasteMinLength,
    );

    // js-beautify options
    e4x.checked = defaultSettings.e4x;
    spaceInEmptyParens.checked = defaultSettings.spaceInEmptyParens;
    unescapeStrings.checked = defaultSettings.unescapeStrings;
    keepArrayIndentation.checked = defaultSettings.keepArrayIndentation;

    // WASM formatter options
    quoteStyleWasm.value = defaultSettings.quoteStyleWasm;
    keywordCase.value = defaultSettings.keywordCase;
    minifyMode.checked = defaultSettings.minify;
    ignoredSites.value = defaultSettings.ignoredSites.join("\n");
    // Reset preferred formatter too, else the dropdown shows a stale value
    // while storage is set to defaults (and a later Save re-persists stale).
    preferredFormatter!.value = defaultSettings.preferredFormatter as string;
    // Track 1: reset per-language profiles
    if (languageProfiles) {
      languageProfiles.value = JSON.stringify(
        { formatterByLanguage: {}, languageSettings: {} },
        null,
        2,
      );
    }

    syncLineHeightElements();

    chrome.storage.sync.set(defaultSettings, function (): void {
      if (chrome.runtime.lastError) {
        console.warn(
          "[Code Formatter] Storage reset error:",
          chrome.runtime.lastError.message,
        );
        return;
      }

      showNotification("Settings reset to defaults", "success");
    });
  });

  // Initialize
  loadSettings();

  /**
   * Handles keyboard shortcuts
   * Ctrl+S / Cmd+S - Save settings
   * Escape - Focus reset button (when not in input)
   * @param e - The keyboard event
   */
  document.addEventListener("keydown", function (e: KeyboardEvent): void {
    // Save shortcut: Ctrl+S or Cmd+S
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      saveBtn.click();
    }

    // Escape key focus reset button (when not in input field)
    if (
      e.key === "Escape" &&
      document.activeElement &&
      document.activeElement.tagName !== "INPUT" &&
      document.activeElement.tagName !== "SELECT" &&
      document.activeElement.tagName !== "TEXTAREA"
    ) {
      resetBtn.focus();
    }
  });

  // Accessibility improvements - add focus indicators to form controls
  const formControls: Array<HTMLSelectElement | HTMLInputElement> = [
    indentSize,
    quoteStyle,
    theme,
    wrapLines,
    fontSize,
    trailingComma,
    formatOnPasteMinLength,
  ];

  formControls.forEach(
    (control: HTMLSelectElement | HTMLInputElement): void => {
      control.addEventListener(
        "focus",
        function (this: HTMLSelectElement | HTMLInputElement): void {
          if (this.parentElement) {
            this.parentElement.style.borderLeft =
              "3px solid var(--primary-color)";
            this.parentElement.style.paddingLeft = "0.75rem";
          }
        },
      );

      control.addEventListener(
        "blur",
        function (this: HTMLSelectElement | HTMLInputElement): void {
          if (this.parentElement) {
            this.parentElement.style.borderLeft = "";
            this.parentElement.style.paddingLeft = "";
          }
        },
      );
    },
  );
});

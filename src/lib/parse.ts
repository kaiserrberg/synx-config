import { Synx } from '@aperturesyndicate/synx-format';
import { readFileSync } from 'node:fs';
import {
  META_DISABLED,
  META_FORMAT,
  META_JS_STYLE,
  META_OUTPUT,
  META_KEYS,
  lookupTool,
  type EmitFormat,
  type ToolEntry,
} from './tools.js';

export class ConfigParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigParseError';
  }
}

export interface ToolSection {
  name: string;
  output: string;
  format: EmitFormat;
  jsStyle?: 'cjs' | 'esm';
  disabled: boolean;
  /** Cleaned config payload — meta keys stripped. */
  payload: Record<string, unknown>;
}

export interface ProjectConfig {
  sections: ToolSection[];
}

const VALID_FORMATS: ReadonlySet<EmitFormat> = new Set(['json', 'yaml', 'toml', 'js']);

export function parseProjectFromFile(filePath: string): ProjectConfig {
  return parseProjectFromText(readFileSync(filePath, 'utf-8'));
}

export function parseProjectFromText(text: string): ProjectConfig {
  const obj = Synx.parse(text);
  const sections: ToolSection[] = [];

  for (const [name, raw] of Object.entries(obj)) {
    if (name === '__synx') continue;
    if (!isRecord(raw)) {
      throw new ConfigParseError(`tool "${name}" must be a block — got ${typeof raw}`);
    }
    sections.push(normalizeSection(name, raw));
  }
  return { sections };
}

function normalizeSection(name: string, raw: Record<string, unknown>): ToolSection {
  const fromRegistry: ToolEntry | undefined = lookupTool(name);

  const explicitOutput = raw[META_OUTPUT];
  const explicitFormat = raw[META_FORMAT];
  const explicitDisabled = raw[META_DISABLED];
  const explicitJsStyle = raw[META_JS_STYLE];

  const output = typeof explicitOutput === 'string'
    ? explicitOutput
    : fromRegistry?.output;
  if (!output) {
    throw new ConfigParseError(
      `tool "${name}" is not in the registry — add ${META_OUTPUT} <path> to its section`,
    );
  }

  const formatRaw = typeof explicitFormat === 'string'
    ? explicitFormat
    : fromRegistry?.format;
  if (!formatRaw) {
    throw new ConfigParseError(
      `tool "${name}" has no format — add ${META_FORMAT} <json|yaml|toml|js> to its section`,
    );
  }
  if (!VALID_FORMATS.has(formatRaw as EmitFormat)) {
    throw new ConfigParseError(`tool "${name}": unknown format "${formatRaw}"`);
  }
  const format = formatRaw as EmitFormat;

  const jsStyleRaw = typeof explicitJsStyle === 'string'
    ? explicitJsStyle
    : fromRegistry?.jsStyle;
  const jsStyle = jsStyleRaw === 'cjs' || jsStyleRaw === 'esm' ? jsStyleRaw : undefined;

  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === '__synx' || META_KEYS.includes(k)) continue;
    payload[k] = stripSynxMeta(v);
  }

  return {
    name,
    output,
    format,
    jsStyle,
    disabled: explicitDisabled === true,
    payload,
  };
}

/**
 * Recursively normalize a SYNX-parsed value:
 *   - drop `__synx` metadata keys
 *   - convert inline-array strings (`[a, b, c]`) into real arrays
 *
 * SYNX interprets bare `[a, b, c]` as a literal string token, but in a config
 * context users overwhelmingly mean an array. Auto-unpacking matches what
 * tooling like `synx-schema` already does for `values` lists, and lets people
 * write `include [src]` instead of the SYNX-native `include\n  - src`.
 */
function stripSynxMeta(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripSynxMeta);
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === '__synx') continue;
      out[k] = stripSynxMeta(v);
    }
    return out;
  }
  if (typeof value === 'string') {
    const arr = tryParseInlineArray(value);
    if (arr) return arr;
  }
  return value;
}

function tryParseInlineArray(s: string): unknown[] | null {
  const trimmed = s.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return null;
  // proper JSON first (handles strings, numbers, nested arrays)
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // fall through to bare-word comma split
  }
  const inner = trimmed.slice(1, -1).trim();
  if (inner.length === 0) return [];
  return inner.split(',').map((part) => coerceBareWord(part.trim()));
}

function coerceBareWord(s: string): unknown {
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null') return null;
  if (/^-?\d+$/.test(s)) return Number(s);
  if (/^-?\d+\.\d+$/.test(s)) return Number(s);
  return s;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

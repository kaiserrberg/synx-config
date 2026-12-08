/**
 * Emit a JS value as TOML.
 *
 * Conventions:
 *   - top-level scalars and scalar-arrays come out as `key = value`
 *   - nested objects become `[table]` / `[table.subtable]`
 *   - arrays of objects become `[[table]]` repeated
 *   - everything else (mixed-type arrays, etc.) falls back to inline JSON-ish
 *
 * No multiline strings, no datetime, no inline tables — those aren't needed
 * for the config-file flavour synx-config writes (Cargo.toml, pyproject.toml).
 */
export function emitToml(value: unknown): string {
  if (!isRecord(value)) {
    throw new Error('TOML root must be an object');
  }
  const lines: string[] = [];
  emitTable(value, [], lines);
  return lines.length === 0 ? '' : `${lines.join('\n')}\n`;
}

function emitTable(obj: Record<string, unknown>, path: string[], lines: string[]): void {
  const scalars: Array<[string, unknown]> = [];
  const tables: Array<[string, Record<string, unknown>]> = [];
  const arrayTables: Array<[string, Record<string, unknown>[]]> = [];

  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (isRecord(v)) {
      tables.push([k, v]);
    } else if (Array.isArray(v) && v.length > 0 && v.every(isRecord)) {
      arrayTables.push([k, v as Record<string, unknown>[]]);
    } else {
      scalars.push([k, v]);
    }
  }

  if (path.length > 0 && (scalars.length > 0 || (tables.length === 0 && arrayTables.length === 0))) {
    if (lines.length > 0) lines.push('');
    lines.push(`[${path.join('.')}]`);
  } else if (path.length === 0 && scalars.length > 0 && lines.length > 0) {
    // top-level scalars after something — start fresh
    lines.push('');
  }

  for (const [k, v] of scalars) {
    lines.push(`${formatKey(k)} = ${formatValue(v)}`);
  }
  for (const [k, v] of tables) {
    emitTable(v, [...path, k], lines);
  }
  for (const [k, items] of arrayTables) {
    for (const item of items) {
      lines.push('');
      lines.push(`[[${[...path, k].join('.')}]]`);
      // Each array-of-tables entry — emit its scalars inline first, then nested tables.
      const subScalars: Array<[string, unknown]> = [];
      const subTables: Array<[string, Record<string, unknown>]> = [];
      for (const [ik, iv] of Object.entries(item)) {
        if (iv === undefined) continue;
        if (isRecord(iv)) subTables.push([ik, iv]);
        else subScalars.push([ik, iv]);
      }
      for (const [ik, iv] of subScalars) {
        lines.push(`${formatKey(ik)} = ${formatValue(iv)}`);
      }
      for (const [ik, iv] of subTables) {
        emitTable(iv, [...path, k, ik], lines);
      }
    }
  }
}

function formatKey(k: string): string {
  // bare keys allowed: A-Za-z0-9_-
  return /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
}

function formatValue(v: unknown): string {
  if (v === null) return '""'; // TOML has no null
  if (typeof v === 'string') return formatString(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '0';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) return `[${v.map(formatValue).join(', ')}]`;
  if (isRecord(v)) {
    // inline table — used inside arrays of mixed shape
    const inner = Object.entries(v)
      .map(([k, val]) => `${formatKey(k)} = ${formatValue(val)}`)
      .join(', ');
    return `{ ${inner} }`;
  }
  return '""';
}

function formatString(s: string): string {
  // basic-string: double quotes with backslash escapes for ", \, control chars
  return JSON.stringify(s);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

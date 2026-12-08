/**
 * Emit a JS value as YAML.
 *
 * Supports: nested maps, arrays of scalars, arrays of maps. No anchors/aliases,
 * no flow mappings, no multiline scalars — none of that is needed for the
 * config-file flavour of YAML this tool writes (CI workflows, docker-compose,
 * helm values).
 */
export function emitYaml(value: unknown): string {
  const lines = renderValueAsYamlBlock(value, 0);
  return lines.join('\n') + '\n';
}

function renderValueAsYamlBlock(value: unknown, indent: number): string[] {
  if (!isRecord(value)) {
    // top-level non-object: emit as flow scalar/array
    return [renderInline(value)];
  }
  const lines: string[] = [];
  const entries = Object.entries(value);
  if (entries.length === 0) return ['{}'];
  for (const [k, v] of entries) {
    pushKeyValue(lines, k, v, indent);
  }
  return lines;
}

function pushKeyValue(out: string[], key: string, value: unknown, indent: number): void {
  const pad = '  '.repeat(indent);
  const safeKey = needsQuotes(key) ? JSON.stringify(key) : key;

  if (value === null || value === undefined) {
    out.push(`${pad}${safeKey}: null`);
    return;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    out.push(`${pad}${safeKey}: ${renderScalar(value)}`);
    return;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.push(`${pad}${safeKey}: []`);
      return;
    }
    out.push(`${pad}${safeKey}:`);
    // items get an extra indent level so they nest visually under the key
    pushArrayItems(out, value, indent + 1);
    return;
  }
  if (isRecord(value)) {
    if (Object.keys(value).length === 0) {
      out.push(`${pad}${safeKey}: {}`);
      return;
    }
    out.push(`${pad}${safeKey}:`);
    for (const [innerKey, innerValue] of Object.entries(value)) {
      pushKeyValue(out, innerKey, innerValue, indent + 1);
    }
  }
}

function pushArrayItems(out: string[], arr: unknown[], indent: number): void {
  const pad = '  '.repeat(indent);
  for (const item of arr) {
    if (isRecord(item) && Object.keys(item).length > 0) {
      const entries = Object.entries(item);
      const [firstKey, firstVal] = entries[0]!;
      const safeFirst = needsQuotes(firstKey) ? JSON.stringify(firstKey) : firstKey;
      // first field on the dash line
      if (isInlineable(firstVal)) {
        out.push(`${pad}- ${safeFirst}: ${renderScalar(firstVal)}`);
      } else {
        out.push(`${pad}- ${safeFirst}:`);
        if (Array.isArray(firstVal)) {
          pushArrayItems(out, firstVal, indent + 1);
        } else if (isRecord(firstVal)) {
          for (const [k, v] of Object.entries(firstVal)) {
            pushKeyValue(out, k, v, indent + 2);
          }
        }
      }
      // remaining fields aligned with the first key
      for (let i = 1; i < entries.length; i++) {
        const [k, v] = entries[i]!;
        pushKeyValue(out, k, v, indent + 1);
      }
    } else {
      out.push(`${pad}- ${renderInline(item)}`);
    }
  }
}

function isInlineable(v: unknown): v is string | number | boolean {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
}

function renderInline(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return renderScalar(v);
  }
  if (Array.isArray(v)) {
    return `[${v.map(renderInline).join(', ')}]`;
  }
  if (isRecord(v)) {
    const inner = Object.entries(v)
      .map(([k, val]) => `${k}: ${renderInline(val)}`)
      .join(', ');
    return `{ ${inner} }`;
  }
  return JSON.stringify(v);
}

function renderScalar(v: string | number | boolean): string {
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return needsQuotes(v) ? JSON.stringify(v) : v;
}

/** Quote when value would otherwise be ambiguous (looks like number/bool/null, contains `:` or `#`, etc.). */
function needsQuotes(s: string): boolean {
  if (s.length === 0) return true;
  if (/^(true|false|null|yes|no|on|off|~)$/i.test(s)) return true;
  if (/^-?\d/.test(s) && !Number.isNaN(Number(s))) return true;
  if (/[:#]/.test(s)) return true;
  if (/^[\s>|*&!%@`]/.test(s)) return true;
  if (/[\n\r\t]/.test(s)) return true;
  return false;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

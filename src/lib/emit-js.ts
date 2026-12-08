/**
 * Emit a JS value as a `.js` config module.
 *
 * Two styles:
 *   - 'cjs' → `module.exports = { ... };`
 *   - 'esm' → `export default { ... };`
 *
 * The body is a JSON value rendered with bare identifier keys when safe, so
 * the output reads as hand-written config rather than `module.exports = JSON`.
 */
export function emitJsModule(value: unknown, style: 'cjs' | 'esm' = 'esm'): string {
  const body = renderJs(value, 0);
  const line = style === 'cjs' ? `module.exports = ${body};` : `export default ${body};`;
  return `${line}\n`;
}

function renderJs(value: unknown, indent: number): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const pad = '  '.repeat(indent + 1);
    const close = '  '.repeat(indent);
    return `[\n${value.map((v) => `${pad}${renderJs(v, indent + 1)}`).join(',\n')},\n${close}]`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    const pad = '  '.repeat(indent + 1);
    const close = '  '.repeat(indent);
    const inner = entries
      .map(([k, v]) => `${pad}${jsKey(k)}: ${renderJs(v, indent + 1)}`)
      .join(',\n');
    return `{\n${inner},\n${close}}`;
  }

  return JSON.stringify(value);
}

const RESERVED = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default',
  'delete', 'do', 'else', 'export', 'extends', 'false', 'finally', 'for',
  'function', 'if', 'import', 'in', 'instanceof', 'new', 'null', 'return',
  'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'var', 'void',
  'while', 'with', 'yield', 'let', 'static', 'enum', 'await', 'implements',
  'interface', 'package', 'private', 'protected', 'public',
]);

function jsKey(k: string): string {
  if (RESERVED.has(k) || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k)) {
    return JSON.stringify(k);
  }
  return k;
}

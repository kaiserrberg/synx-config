/** Emit a JS value as pretty JSON (2-space indent, trailing newline). */
export function emitJson(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n';
}

import { describe, it, expect } from 'vitest';
import { parseProjectFromText, ConfigParseError } from '../src/lib/parse.js';

describe('parseProjectFromText', () => {
  it('parses a known tool with registry defaults', () => {
    const c = parseProjectFromText(`!active

prettier
  semi false
`);
    expect(c.sections).toHaveLength(1);
    const s = c.sections[0]!;
    expect(s.name).toBe('prettier');
    expect(s.output).toBe('.prettierrc.json');
    expect(s.format).toBe('json');
    expect(s.payload).toEqual({ semi: false });
  });

  it('respects synx_output and synx_format overrides', () => {
    const c = parseProjectFromText(`!active

custom-tool
  synx_output config/custom.json
  synx_format json
  enabled true
`);
    const s = c.sections[0]!;
    expect(s.output).toBe('config/custom.json');
    expect(s.format).toBe('json');
    expect(s.payload).toEqual({ enabled: true });
  });

  it('rejects unknown tool with no overrides', () => {
    expect(() => parseProjectFromText(`!active

random-tool
  setting value
`)).toThrow(ConfigParseError);
  });

  it('strips meta keys from payload', () => {
    const c = parseProjectFromText(`!active

prettier
  synx_output custom.json
  synx_disabled false
  semi false
`);
    expect(c.sections[0]?.payload).toEqual({ semi: false });
  });

  it('honours synx_disabled', () => {
    const c = parseProjectFromText(`!active

prettier
  synx_disabled true
  semi false
`);
    expect(c.sections[0]?.disabled).toBe(true);
  });

  it('parses multiple tools', () => {
    const c = parseProjectFromText(`!active

prettier
  semi false

tsconfig
  compilerOptions
    strict true
`);
    expect(c.sections.map((s) => s.name)).toEqual(['prettier', 'tsconfig']);
  });

  it('preserves nested objects', () => {
    const c = parseProjectFromText(`!active

tsconfig
  compilerOptions
    target ES2022
    strict true
`);
    expect(c.sections[0]?.payload).toEqual({
      compilerOptions: { target: 'ES2022', strict: true },
    });
  });
});

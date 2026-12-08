import { describe, it, expect } from 'vitest';
import { emitJson } from '../src/lib/emit-json.js';
import { emitYaml } from '../src/lib/emit-yaml.js';
import { emitToml } from '../src/lib/emit-toml.js';
import { emitJsModule } from '../src/lib/emit-js.js';

describe('emitJson', () => {
  it('pretty-prints with 2-space indent', () => {
    expect(emitJson({ a: 1, b: [1, 2] })).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}\n');
  });
});

describe('emitYaml', () => {
  it('emits scalar key/value pairs', () => {
    const out = emitYaml({ name: 'CI', timeout: 30, debug: true });
    expect(out).toBe('name: CI\ntimeout: 30\ndebug: true\n');
  });

  it('emits nested objects with indent', () => {
    const out = emitYaml({ jobs: { test: { 'runs-on': 'ubuntu-latest' } } });
    expect(out).toContain('jobs:\n  test:\n    runs-on: ubuntu-latest');
  });

  it('emits inline arrays of scalars', () => {
    const out = emitYaml({ items: ['push', 'pull_request'] });
    expect(out).toBe('items:\n  - push\n  - pull_request\n');
  });

  it('quotes the reserved YAML key "on"', () => {
    expect(emitYaml({ on: ['push'] })).toMatch(/^"on":/);
  });

  it('emits arrays of objects with first-key on the dash line', () => {
    const out = emitYaml({ steps: [{ uses: 'actions/checkout@v4' }, { run: 'npm test' }] });
    expect(out).toContain('- uses: actions/checkout@v4');
    expect(out).toContain('- run: npm test');
  });

  it('quotes strings that look like numbers/bools', () => {
    const out = emitYaml({ a: '123', b: 'true', c: 'null' });
    expect(out).toContain('a: "123"');
    expect(out).toContain('b: "true"');
    expect(out).toContain('c: "null"');
  });
});

describe('emitToml', () => {
  it('emits top-level scalars as key = value', () => {
    expect(emitToml({ name: 'app', version: '1.0' })).toBe('name = "app"\nversion = "1.0"\n');
  });

  it('emits nested objects as [tables]', () => {
    const out = emitToml({
      package: { name: 'my-app', version: '0.1.0', edition: '2021' },
    });
    expect(out).toContain('[package]');
    expect(out).toContain('name = "my-app"');
    expect(out).toContain('edition = "2021"');
  });

  it('emits sub-tables with dotted path', () => {
    const out = emitToml({
      dependencies: { tokio: { version: '1', features: ['full'] } },
    });
    expect(out).toContain('[dependencies.tokio]');
    expect(out).toContain('version = "1"');
    expect(out).toContain('features = ["full"]');
  });

  it('emits booleans and integers without quotes', () => {
    expect(emitToml({ enabled: true, count: 5 })).toContain('enabled = true');
    expect(emitToml({ enabled: true, count: 5 })).toContain('count = 5');
  });

  it('emits arrays of objects as [[array.of.tables]]', () => {
    const out = emitToml({ bin: [{ name: 'app', path: 'src/main.rs' }] });
    expect(out).toContain('[[bin]]');
    expect(out).toContain('name = "app"');
  });
});

describe('emitJsModule', () => {
  it('emits ESM by default', () => {
    expect(emitJsModule({ a: 1 })).toBe('export default {\n  a: 1,\n};\n');
  });

  it('emits CJS when asked', () => {
    expect(emitJsModule({ a: 1 }, 'cjs')).toBe('module.exports = {\n  a: 1,\n};\n');
  });

  it('uses bare identifiers for safe keys', () => {
    expect(emitJsModule({ semi: false })).toContain('semi: false');
  });

  it('quotes keys that contain hyphens or are reserved', () => {
    expect(emitJsModule({ 'kebab-case': 1, default: 2 })).toContain('"kebab-case": 1');
    expect(emitJsModule({ 'kebab-case': 1, default: 2 })).toContain('"default": 2');
  });

  it('handles nested arrays and objects', () => {
    const out = emitJsModule({ rules: { 'no-console': ['error', 'warn'] } });
    expect(out).toContain('rules: {');
    expect(out).toContain('"no-console": [');
  });
});

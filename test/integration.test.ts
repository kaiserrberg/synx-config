import { describe, it, expect } from 'vitest';
import { parseProjectFromText } from '../src/lib/parse.js';
import { emitProject } from '../src/lib/emit.js';

describe('end-to-end emit', () => {
  it('round-trips a multi-tool project.synx into all native formats', () => {
    const project = parseProjectFromText(`!active

prettier
  semi false
  singleQuote true
  printWidth 100

tsconfig
  compilerOptions
    target ES2022
    strict true
  include [src]

cargo
  package
    name my-app
    version 0.1.0
    edition "2021"

pyproject
  project
    name my-app
    version 0.1.0
`);
    const files = emitProject(project);
    expect(files.map((f) => f.path).sort()).toEqual([
      '.prettierrc.json',
      'Cargo.toml',
      'pyproject.toml',
      'tsconfig.json',
    ]);

    const prettier = files.find((f) => f.path === '.prettierrc.json')!;
    expect(JSON.parse(prettier.content)).toEqual({ semi: false, singleQuote: true, printWidth: 100 });

    const tsconfig = files.find((f) => f.path === 'tsconfig.json')!;
    expect(JSON.parse(tsconfig.content)).toEqual({
      compilerOptions: { target: 'ES2022', strict: true },
      include: ['src'],
    });

    const cargo = files.find((f) => f.path === 'Cargo.toml')!;
    expect(cargo.content).toContain('[package]');
    expect(cargo.content).toContain('name = "my-app"');
    expect(cargo.content).toContain('edition = "2021"');

    const pyproject = files.find((f) => f.path === 'pyproject.toml')!;
    expect(pyproject.content).toContain('[project]');
    expect(pyproject.content).toContain('name = "my-app"');
  });

  it('skips disabled sections', () => {
    const project = parseProjectFromText(`!active

prettier
  synx_disabled true
  semi false

tsconfig
  compilerOptions
    strict true
`);
    const files = emitProject(project);
    expect(files.map((f) => f.toolName)).toEqual(['tsconfig']);
  });

  it('honours the "only" filter', () => {
    const project = parseProjectFromText(`!active

prettier
  semi false

tsconfig
  compilerOptions
    strict true
`);
    const files = emitProject(project, { only: new Set(['prettier']) });
    expect(files.map((f) => f.toolName)).toEqual(['prettier']);
  });

  it('adds banner to commentable formats but not JSON', () => {
    const project = parseProjectFromText(`!active

prettier
  semi false

cargo
  package
    name x
`);
    const files = emitProject(project, { bannerPrefix: 'auto-gen' });
    const prettier = files.find((f) => f.toolName === 'prettier')!;
    const cargo = files.find((f) => f.toolName === 'cargo')!;
    expect(prettier.content.startsWith('#')).toBe(false); // JSON has no banner
    expect(cargo.content.startsWith('# auto-gen')).toBe(true);
  });
});

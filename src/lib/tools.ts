export type EmitFormat = 'json' | 'yaml' | 'toml' | 'js';

export interface ToolEntry {
  /** Default output path, relative to cwd. */
  output: string;
  /** Default emission format. */
  format: EmitFormat;
  /** For format: 'js', whether to emit `module.exports =` (cjs) or `export default` (esm). */
  jsStyle?: 'cjs' | 'esm';
  /** Optional one-line banner emitted at the top of the generated file. */
  banner?: string;
}

/**
 * Built-in registry of well-known dev tools. Adding a tool here means users
 * just write `<tool>` in their project.synx and the right file appears.
 *
 * Anything not in the registry is still emittable — the user just has to set
 * `synx_output` and `synx_format` explicitly on their section.
 */
export const TOOLS: Readonly<Record<string, ToolEntry>> = {
  // Node / JS ecosystem
  package: { output: 'package.json', format: 'json' },
  prettier: { output: '.prettierrc.json', format: 'json' },
  eslint: { output: '.eslintrc.json', format: 'json' },
  'eslint-flat': { output: 'eslint.config.js', format: 'js', jsStyle: 'esm' },
  tsconfig: { output: 'tsconfig.json', format: 'json' },
  vite: { output: 'vite.config.js', format: 'js', jsStyle: 'esm' },
  vitest: { output: 'vitest.config.js', format: 'js', jsStyle: 'esm' },
  babel: { output: 'babel.config.json', format: 'json' },
  jest: { output: 'jest.config.js', format: 'js', jsStyle: 'cjs' },

  // Python
  pyproject: { output: 'pyproject.toml', format: 'toml' },
  ruff: { output: 'ruff.toml', format: 'toml' },

  // Rust
  cargo: { output: 'Cargo.toml', format: 'toml' },
  rustfmt: { output: 'rustfmt.toml', format: 'toml' },

  // Infra / CI
  'gh-actions': { output: '.github/workflows/ci.yml', format: 'yaml' },
  'docker-compose': { output: 'docker-compose.yml', format: 'yaml' },
  helm: { output: 'values.yaml', format: 'yaml' },

  // Editor
  editorconfig: { output: '.editorconfig', format: 'toml' }, // close enough; .editorconfig is INI-ish
};

export const META_OUTPUT = 'synx_output';
export const META_FORMAT = 'synx_format';
export const META_DISABLED = 'synx_disabled';
export const META_JS_STYLE = 'synx_js_style';
export const META_KEYS = [META_OUTPUT, META_FORMAT, META_DISABLED, META_JS_STYLE];

export function lookupTool(name: string): ToolEntry | undefined {
  return TOOLS[name];
}

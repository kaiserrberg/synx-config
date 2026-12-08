# synx-config

> One file. Every config. Zero drift.
> Write `project.synx` once — get `.prettierrc.json`, `tsconfig.json`, `Cargo.toml`, `pyproject.toml`, `package.json`, `.github/workflows/*.yml`, and friends generated for you.

[**APERTURESyndicate**](https://aperturesyndicate.com/) · [**SYNX format**](https://synx.aperturesyndicate.com/) · [GitHub](https://github.com/APERTURESyndicate/synx-format)

```bash
npm install -D synx-config
```

---

## The problem

A modern repo has 8–15 config files. Every tool has its own format:

```
.prettierrc.json    .eslintrc.json       tsconfig.json
package.json        vite.config.js       jest.config.js
pyproject.toml      Cargo.toml           rustfmt.toml
.editorconfig       docker-compose.yml   .github/workflows/ci.yml
```

You change the Node version. You touch four files. You miss one. CI fails on Tuesday.

---

## The fix

One source of truth, in [SYNX](https://synx.aperturesyndicate.com/):

```synx
!active

prettier
  semi false
  singleQuote true
  printWidth 100
  trailingComma all

tsconfig
  compilerOptions
    target ES2022
    module NodeNext
    strict true
  include [src]

package
  name my-app
  version 0.1.0
  type module
  scripts
    build tsc
    test vitest run

cargo
  package
    name my-app
    version 0.1.0
    edition "2021"
  dependencies
    serde "1"
    tokio "1"

pyproject
  project
    name my-app
    version 0.1.0
    requires-python ">=3.11"
  build-system
    requires [hatchling]
    build-backend hatchling.build
```

Generate everything:

```bash
$ synx-config emit
  prettier         → .prettierrc.json
  tsconfig         → tsconfig.json
  package          → package.json
  cargo            → Cargo.toml
  pyproject        → pyproject.toml
synx-config emit: wrote 5 file(s)
```

The native files come out clean and idiomatic — `[package]` tables in TOML, nested objects in JSON, indented blocks in YAML. Same as you'd write by hand.

---

## What this is — and isn't

**Not** a replacement for `prettier`, `eslint`, `cargo`, or any other tool. They keep reading their native formats. They don't even know `synx-config` exists.

**Is** a generator that emits those native formats from one upstream source. The ecosystem doesn't have to adopt SYNX — only you do.

That makes it adoptable in a single PR. Tools you depend on stay happy. You stop maintaining 12 config files.

---

## Built-in tool registry

Drop in by name — `synx-config` knows where the file goes and which format it uses:

| Tool key | Output | Format |
|---|---|---|
| `package` | `package.json` | JSON |
| `prettier` | `.prettierrc.json` | JSON |
| `eslint` | `.eslintrc.json` | JSON |
| `eslint-flat` | `eslint.config.js` | JS (ESM) |
| `tsconfig` | `tsconfig.json` | JSON |
| `vite` | `vite.config.js` | JS (ESM) |
| `vitest` | `vitest.config.js` | JS (ESM) |
| `babel` | `babel.config.json` | JSON |
| `jest` | `jest.config.js` | JS (CJS) |
| `pyproject` | `pyproject.toml` | TOML |
| `ruff` | `ruff.toml` | TOML |
| `cargo` | `Cargo.toml` | TOML |
| `rustfmt` | `rustfmt.toml` | TOML |
| `gh-actions` | `.github/workflows/ci.yml` | YAML |
| `docker-compose` | `docker-compose.yml` | YAML |
| `helm` | `values.yaml` | YAML |
| `editorconfig` | `.editorconfig` | TOML-ish |

Anything not in the list still works — just add `synx_output` and `synx_format` to its section:

```synx
my-custom-tool
  synx_output config/.toolrc
  synx_format json

  # everything below is the actual config
  some setting
  another value
```

---

## Drift detection

`emit` only writes files. `check` verifies the on-disk versions still match what `project.synx` would produce. Drop it in CI:

```yaml
# .github/workflows/config-drift.yml
- run: npx synx-config check
```

If anyone hand-edits a generated file, CI catches it:

```text
$ synx-config check
  DRIFT    .prettierrc.json
  OK       tsconfig.json
  OK       Cargo.toml
synx-config check: 1 file(s) out of date.
```

Exit code 1 — your pipeline fails before bad code ships.

---

## Per-section meta keys

Three keys, all optional, all prefixed `synx_` so they don't collide with real tool settings:

| Key | What it does |
|---|---|
| `synx_output <path>` | Override the default output path |
| `synx_format <json\|yaml\|toml\|js>` | Override the default format |
| `synx_disabled true` | Skip emitting this section |
| `synx_js_style <esm\|cjs>` | For `js` format, pick module style |

Example — disable a section without deleting it:

```synx
prettier
  synx_disabled true
  semi false           # kept here for when we re-enable it
```

---

## CLI reference

| Command | Purpose |
|---|---|
| `synx-config init` | Write a starter `project.synx` |
| `synx-config emit [tool ...]` | Generate native config files (all by default) |
| `synx-config check [tool ...]` | Verify on-disk configs match (CI-friendly, exit 1 on drift) |
| `synx-config list` | Print configured tools as a table |

Common flags:

- `-f, --file <path>` — `project.synx` path (default: `project.synx`)
- `--cwd <dir>` — working directory for resolving outputs
- `--banner` — prepend `# Generated by synx-config` to commentable formats
- `-y, --yes` — overwrite existing output (for `init`)

---

## Programmatic API

```ts
import {
  parseProjectFromFile,
  emitProject,
  emitJson,
  emitYaml,
  emitToml,
  emitJsModule,
  type ProjectConfig,
  type EmittedFile,
} from 'synx-config';

const config: ProjectConfig = parseProjectFromFile('project.synx');
const files: EmittedFile[] = emitProject(config);

for (const f of files) {
  // { path: '.prettierrc.json', content: '...', toolName: 'prettier' }
}

// Or emit a single value directly
const tomlText = emitToml({ package: { name: 'x', version: '1' } });
```

---

## Roadmap

- Watch mode (`synx-config emit -w`)
- Tool plugins (community-defined registry entries)
- `pre-commit` integration helpers
- Editorconfig (real INI emitter)
- Extends / merge for monorepo `project.synx` inheritance

---

## License

MIT

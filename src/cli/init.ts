import { parseArgs } from 'node:util';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TEMPLATE = `!active

# project.synx — single source of truth for tool configs.
#
# Run \`synx-config emit\` to generate the native files (.prettierrc.json,
# tsconfig.json, etc.). Run \`synx-config check\` in CI to ensure they
# stay in sync.

prettier
  semi false
  singleQuote true
  printWidth 100
  trailingComma all
  arrowParens always

tsconfig
  compilerOptions
    target ES2022
    module NodeNext
    moduleResolution NodeNext
    strict true
    esModuleInterop true
    skipLibCheck true
    declaration true
    outDir dist
    rootDir src
  include [src]
  exclude [node_modules, dist]

package
  name my-app
  version 0.1.0
  type module
  main ./dist/index.js
  scripts
    build tsc
    test vitest run
    lint prettier --check .
`;

export function initCmd(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: {
      out: { type: 'string', short: 'o' },
      yes: { type: 'boolean', short: 'y' },
    },
    strict: true,
    allowPositionals: false,
  });

  const out = resolve(values.out ?? 'project.synx');
  if (existsSync(out) && !values.yes) {
    console.error(`synx-config init: ${out} already exists. Use --yes to overwrite.`);
    return 1;
  }
  writeFileSync(out, TEMPLATE, 'utf-8');
  console.log(`synx-config init: wrote ${out}`);
  console.log(`  Next: synx-config emit`);
  return 0;
}

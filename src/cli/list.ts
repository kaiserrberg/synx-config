import { parseArgs } from 'node:util';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseProjectFromFile } from '../lib/parse.js';

export function listCmd(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: {
      file: { type: 'string', short: 'f' },
    },
    strict: true,
    allowPositionals: false,
  });

  const filePath = resolve(values.file ?? 'project.synx');
  if (!existsSync(filePath)) {
    console.error(`synx-config list: file not found: ${filePath}`);
    return 1;
  }

  let config;
  try {
    config = parseProjectFromFile(filePath);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`synx-config list: parse failed — ${msg}`);
    return 1;
  }

  const nameWidth = Math.max(4, ...config.sections.map((s) => s.name.length));
  console.log(`${'TOOL'.padEnd(nameWidth)}  FORMAT  STATUS    OUTPUT`);
  console.log(`${'-'.repeat(nameWidth)}  ------  --------  ------`);
  for (const s of config.sections) {
    const status = s.disabled ? 'disabled' : 'enabled ';
    console.log(`${s.name.padEnd(nameWidth)}  ${s.format.padEnd(6)}  ${status}  ${s.output}`);
  }
  return 0;
}

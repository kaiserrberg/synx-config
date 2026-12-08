import { emitJson } from './emit-json.js';
import { emitYaml } from './emit-yaml.js';
import { emitToml } from './emit-toml.js';
import { emitJsModule } from './emit-js.js';
import type { ProjectConfig, ToolSection } from './parse.js';

export interface EmittedFile {
  path: string;
  content: string;
  toolName: string;
}

export interface EmitOptions {
  /** Only emit sections whose name is in this set. Empty/undefined = all. */
  only?: Set<string>;
  /** Optional banner injected at the top of every emitted file. */
  bannerPrefix?: string;
}

export function emitProject(config: ProjectConfig, options: EmitOptions = {}): EmittedFile[] {
  const out: EmittedFile[] = [];
  for (const section of config.sections) {
    if (section.disabled) continue;
    if (options.only && !options.only.has(section.name)) continue;
    out.push(emitSection(section, options.bannerPrefix));
  }
  return out;
}

function emitSection(section: ToolSection, bannerPrefix?: string): EmittedFile {
  let content: string;
  switch (section.format) {
    case 'json':
      content = emitJson(section.payload);
      break;
    case 'yaml':
      content = emitYaml(section.payload);
      break;
    case 'toml':
      content = emitToml(section.payload);
      break;
    case 'js':
      content = emitJsModule(section.payload, section.jsStyle ?? 'esm');
      break;
  }

  if (bannerPrefix && section.format !== 'json') {
    const banner = formatComment(section.format, bannerPrefix);
    content = `${banner}\n${content}`;
  }

  return { path: section.output, content, toolName: section.name };
}

function formatComment(format: ToolSection['format'], message: string): string {
  switch (format) {
    case 'yaml': return `# ${message}`;
    case 'toml': return `# ${message}`;
    case 'js': return `// ${message}`;
    case 'json': return ''; // unreachable — JSON has no comments, callers skip it
  }
}

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

export interface Preset {
  name: string;
  file: string;
  title: string;
  intro: string;
  on?: readonly Preset[];
}

export type JsPlugin = string | { name: string; specifier: string };

export interface LintConfig {
  plugins: string[];
  categories: unknown;
  jsPlugins: JsPlugin[];
  settings: object;
  rules: Map<string, unknown>;
  overrides: unknown[];
}

export interface ExampleFile {
  name: string;
  code: string;
}

export interface RuleDoc {
  rule: string;
  preset: Preset;
  off: boolean;
  setting: unknown;
  files: string[] | undefined;
  group: string;
  summary: string;
  why: string;
  note: string | undefined;
  checkOptions: object | undefined;
  bad: ExampleFile[];
  good: ExampleFile[];
}

export const REPO_ROOT = join(import.meta.dirname, '..');
export const RULES_DIR = join(REPO_ROOT, 'rules');
export const README_PATH = join(REPO_ROOT, 'README.md');

export const BASE: Preset = {
  name: 'base',
  file: 'base.json',
  title: 'Base rules',
  intro: '`base.json`, for every TypeScript project.',
};

const REACT: Preset = {
  name: 'react',
  file: 'react.json',
  title: 'React rules',
  intro:
    '`react.json`, on top of `base.json` in React projects. It also turns on the `correctness`, `suspicious` and `perf` rules of the `react` and `jsx-a11y` plugins.',
};

export const PRESETS: readonly Preset[] = [
  BASE,
  REACT,
  {
    name: 'testing-library',
    on: [REACT],
    file: 'testing-library.json',
    title: 'Testing Library rules',
    intro:
      '`testing-library.json`, an opt-in layer on top of `base.json` and `react.json` for projects with React Testing Library tests. The rules come from `eslint-plugin-testing-library` and only run in `**/*.test.tsx` files.',
  },
  {
    name: 'tailwind',
    file: 'tailwind.json',
    title: 'Tailwind rules',
    intro:
      '`tailwind.json`, on top of `base.json` (and `react.json`) in projects on Tailwind CSS v4. The rules come from the `oxlint-tailwindcss` plugin and read your design system from the stylesheet that `settings.tailwindcss.entryPoint` names in your root config.',
  },
  {
    name: 'strict',
    file: 'strict.json',
    title: 'Strict rules',
    intro:
      '`strict.json`, an opt-in layer on top of `base.json` for projects that want named exports, no barrel files and kebab-case file names.',
  },
];

export function readPreset(preset: Preset): LintConfig {
  const parsed: unknown = JSON.parse(readFileSync(join(REPO_ROOT, preset.file), 'utf8'));
  if (!isLintConfigShape(parsed)) {
    throw new Error(`${preset.file} needs "plugins" and "rules"`);
  }

  const jsPlugins = 'jsPlugins' in parsed ? parsed.jsPlugins : [];
  if (!isStringList(parsed.plugins) || !isJsPluginList(jsPlugins)) {
    throw new Error(`${preset.file} "plugins" needs to be a list of names and "jsPlugins" a list of names or { name, specifier }`);
  }

  const overrides = 'overrides' in parsed && Array.isArray(parsed.overrides) ? parsed.overrides : [];
  const settings = 'settings' in parsed && typeof parsed.settings === 'object' && parsed.settings !== null ? parsed.settings : {};

  return {
    plugins: parsed.plugins,
    categories: 'categories' in parsed ? parsed.categories : undefined,
    jsPlugins: jsPlugins.map((plugin) => resolvedPlugin(plugin)),
    settings,
    rules: new Map(Object.entries(parsed.rules)),
    overrides,
  };
}

export function layeredConfig(preset: Preset): LintConfig {
  const base = readPreset(BASE);
  if (preset === BASE) {
    return base;
  }

  let merged = base;
  for (const layer of [...(preset.on ?? []), preset].map((next) => readPreset(next))) {
    merged = {
      plugins: [...new Set([...merged.plugins, ...layer.plugins])],
      categories: layer.categories ?? merged.categories,
      jsPlugins: uniquePlugins([...merged.jsPlugins, ...layer.jsPlugins]),
      settings: { ...merged.settings, ...layer.settings },
      rules: new Map([...merged.rules, ...layer.rules]),
      overrides: [...merged.overrides, ...layer.overrides],
    };
  }

  return merged;
}

export function readRuleDocs(): RuleDoc[] {
  const docs: RuleDoc[] = [];
  const seen = new Map<string, Preset>();

  for (const preset of PRESETS) {
    const config = readPreset(preset);
    for (const [rule, setting] of config.rules) {
      const earlier = seen.get(rule);
      if (earlier !== undefined) {
        throw new Error(`${rule} is set in both ${earlier.file} and ${preset.file}`);
      }

      seen.set(rule, preset);
      docs.push(readRuleDoc(rule, preset, setting, undefined));
    }

    docs.push(...overrideRuleDocs(config, preset, seen));
  }

  return docs;
}

function overrideRuleDocs(config: LintConfig, preset: Preset, seen: Map<string, Preset>): RuleDoc[] {
  const docs: RuleDoc[] = [];

  for (const override of config.overrides) {
    if (!isOverrideShape(override)) {
      throw new Error(`${preset.file} has an override that needs "files" as a list of globs and "rules", if set, as an object`);
    }

    for (const [rule, setting] of Object.entries(override.rules ?? {})) {
      const earlier = seen.get(rule);
      if (earlier === preset) {
        continue;
      }
      if (earlier !== undefined) {
        throw new Error(`${rule} is set in both ${earlier.file} and ${preset.file}`);
      }

      seen.set(rule, preset);
      docs.push(readRuleDoc(rule, preset, setting, override.files));
    }
  }

  return docs;
}

export function expectedReadme(docs: readonly RuleDoc[]): string {
  const readme = readFileSync(README_PATH, 'utf8');
  const start = readme.indexOf(RULES_START);
  const end = readme.indexOf(RULES_END);
  if (start === -1 || end === -1) {
    throw new Error(`README.md needs ${RULES_START} and ${RULES_END}`);
  }

  const before = readme.slice(0, start + RULES_START.length);
  const after = readme.slice(end);

  return `${before}\n\n${renderRulesSection(docs)}\n\n${after}`;
}

export function folderNames(path: string): string[] {
  const entries = readdirSync(path, { withFileTypes: true });

  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

const RULES_START = '<!-- rules:start -->';
const RULES_END = '<!-- rules:end -->';
const CODE_LANGUAGES = new Map([
  ['.ts', 'ts'],
  ['.tsx', 'tsx'],
  ['.txt', 'text'],
]);

interface RuleNotes {
  group: string;
  summary: string;
  why: string;
  note?: string;
  checkOptions?: object;
}

function readRuleDoc(rule: string, preset: Preset, setting: unknown, files: string[] | undefined): RuleDoc {
  const off = setting === 'off';
  const folder = join(RULES_DIR, rule);
  const notesPath = join(folder, 'rule.json');
  if (!existsSync(notesPath)) {
    throw new Error(`${rule} is set in ${preset.file} but has no rules/${rule}/rule.json`);
  }

  const notes: unknown = JSON.parse(readFileSync(notesPath, 'utf8'));
  if (!isRuleNotes(notes)) {
    throw new Error(`rules/${rule}/rule.json needs "group", "summary" and "why" strings`);
  }

  return {
    rule,
    preset,
    off,
    setting,
    files,
    group: notes.group,
    summary: notes.summary,
    why: notes.why,
    note: notes.note,
    checkOptions: notes.checkOptions,
    bad: off ? [] : readExample(folder, 'bad'),
    good: off ? [] : readExample(folder, 'good'),
  };
}

function readExample(folder: string, kind: 'bad' | 'good'): ExampleFile[] {
  const exampleFolder = join(folder, kind);
  if (existsSync(exampleFolder)) {
    return readExampleFolder(exampleFolder);
  }

  const fileName = readdirSync(folder).find((name) => name.startsWith(`${kind}.`));
  if (fileName === undefined) {
    throw new Error(`${folder} has no ${kind} example`);
  }

  return [{ name: fileName, code: readFileSync(join(folder, fileName), 'utf8') }];
}

function readExampleFolder(exampleFolder: string): ExampleFile[] {
  const entries = readdirSync(exampleFolder, { withFileTypes: true });
  const fileNames = entries.filter((entry) => entry.isFile() && !entry.name.startsWith('.')).map((entry) => entry.name);
  fileNames.sort((left, right) => left.localeCompare(right));

  return fileNames.map((name) => ({ name, code: readFileSync(join(exampleFolder, name), 'utf8') }));
}

function renderRulesSection(docs: readonly RuleDoc[]): string {
  const sections: string[] = [];

  for (const preset of PRESETS) {
    const presetDocs = docs.filter((doc) => doc.preset === preset);
    if (presetDocs.length === 0) {
      continue;
    }

    sections.push(`## ${preset.title}`, `Set in ${preset.intro}`);
    for (const [group, groupDocs] of groupedInOrder(presetDocs)) {
      sections.push(`### ${group}`);
      for (const doc of groupDocs) {
        sections.push(renderRule(doc));
      }
    }
  }

  return sections.join('\n\n');
}

function groupedInOrder(docs: readonly RuleDoc[]): Map<string, RuleDoc[]> {
  const groups = new Map<string, RuleDoc[]>();

  for (const doc of docs) {
    const groupDocs = groups.get(doc.group) ?? [];
    groupDocs.push(doc);
    groups.set(doc.group, groupDocs);
  }

  return groups;
}

function renderRule(doc: RuleDoc): string {
  const lines = [`#### \`${doc.rule}\``, '', doc.summary, '', `**Why:** ${doc.why}`];
  if (doc.files !== undefined && !doc.off) {
    lines.push('', `Only in ${doc.files.map((glob) => `\`${glob}\``).join(', ')}.`);
  }
  if (doc.note !== undefined) {
    lines.push('', doc.note);
  }
  if (doc.off) {
    return lines.join('\n');
  }

  lines.push('', 'Bad:', '', codeBlock(doc.bad), '', 'Good:', '', codeBlock(doc.good));

  return lines.join('\n');
}

function codeBlock(files: readonly ExampleFile[]): string {
  const firstName = files[0]?.name ?? '';
  const language = CODE_LANGUAGES.get(extname(firstName)) ?? 'ts';
  const body = files.length > 1 ? files.map((file) => withFileName(file)).join('\n') : (files[0]?.code ?? '');

  return `\`\`\`${language}\n${body.trimEnd()}\n\`\`\``;
}

function withFileName(file: ExampleFile): string {
  return `// ${file.name}\n${file.code}`;
}

function isLintConfigShape(value: unknown): value is { plugins: unknown; rules: object } {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (!('plugins' in value) || !('rules' in value)) {
    return false;
  }

  return typeof value.rules === 'object' && value.rules !== null;
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isJsPluginList(value: unknown): value is JsPlugin[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' || isNamedPlugin(item));
}

function isNamedPlugin(value: unknown): value is { name: string; specifier: string } {
  if (typeof value !== 'object' || value === null || !('name' in value) || !('specifier' in value)) {
    return false;
  }

  return typeof value.name === 'string' && typeof value.specifier === 'string';
}

function resolvedPlugin(plugin: JsPlugin): JsPlugin {
  if (typeof plugin === 'string') {
    return plugin.startsWith('.') ? resolve(REPO_ROOT, plugin) : plugin;
  }

  return plugin.specifier.startsWith('.') ? { ...plugin, specifier: resolve(REPO_ROOT, plugin.specifier) } : plugin;
}

function isOverrideShape(value: unknown): value is { files: string[]; rules?: object } {
  if (typeof value !== 'object' || value === null || !('files' in value)) {
    return false;
  }
  if (!('rules' in value)) {
    return isStringList(value.files);
  }

  return isStringList(value.files) && typeof value.rules === 'object' && value.rules !== null;
}

function uniquePlugins(plugins: readonly JsPlugin[]): JsPlugin[] {
  const byKey = new Map(plugins.map((plugin) => [typeof plugin === 'string' ? plugin : `${plugin.name}=${plugin.specifier}`, plugin]));

  return [...byKey.values()];
}

function isRuleNotes(value: unknown): value is RuleNotes {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const fields = new Map<string, unknown>(Object.entries(value));
  const hasText = (key: string): boolean => typeof fields.get(key) === 'string';
  const noteIsValid = !fields.has('note') || hasText('note');
  const checkOptions = fields.get('checkOptions');
  const checkOptionsIsValid = !fields.has('checkOptions') || (typeof checkOptions === 'object' && checkOptions !== null);

  return hasText('group') && hasText('summary') && hasText('why') && noteIsValid && checkOptionsIsValid;
}

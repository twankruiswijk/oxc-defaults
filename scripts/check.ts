import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type ExampleFile,
  expectedReadme,
  folderNames,
  layeredConfig,
  type LintConfig,
  type Preset,
  PRESETS,
  README_PATH,
  readRuleDocs,
  REPO_ROOT,
  RULES_DIR,
  type RuleDoc,
} from './rules.ts';

const WORK_DIR = mkdtempSync(join(tmpdir(), 'oxc-defaults-check-'));
const OXLINT = join(REPO_ROOT, 'node_modules', '.bin', 'oxlint');
const DIAGNOSTIC_RULE = /\[(?:Error|Warning)\/([\w-]+)\(([\w-]+)\)\]/g;
const DIAGNOSTIC_LINE = /\[(?:Error|Warning)\//;
const UNDECLARED_VALUE = /`error`|\ban error typed\b|\btype error\b/;
const PLUGIN_ALIASES = new Map([['react-hooks', 'react']]);
const EXAMPLE_TSCONFIG = {
  compilerOptions: {
    strict: true,
    target: 'ES2023',
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    types: ['node', 'react'],
    noEmit: true,
  },
  include: ['**/*.ts', '**/*.tsx'],
};

const EXAMPLE_STYLESHEET = 'styles.css';
const EXAMPLE_STYLESHEET_CSS = '@import "tailwindcss";\n\n@theme {\n  --color-brand: #0055ff;\n}\n';
const EXAMPLE_SETTINGS = { tailwindcss: { entryPoint: EXAMPLE_STYLESHEET } };

const configs = new Map<Preset, LintConfig>(PRESETS.map((preset) => [preset, layeredConfig(preset)]));
const docs = readRuleDocs();
const problems: string[] = [];
symlinkSync(join(REPO_ROOT, 'node_modules'), join(WORK_DIR, 'node_modules'));

problems.push(...unconfiguredRuleFolders(new Set(docs.map((doc) => doc.rule))));

for (const doc of docs) {
  const config = configs.get(doc.preset);
  if (config === undefined) {
    throw new Error(`${doc.preset.file} is not a preset`);
  }
  if (doc.off) {
    continue;
  }

  problems.push(...exampleProblems(doc, config));
}

problems.push(...readmeProblems(docs));
rmSync(WORK_DIR, { recursive: true, force: true });

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(`${docs.length} rules checked: every bad example is flagged, every good example is clean and README.md is current`);

function unconfiguredRuleFolders(configuredRules: ReadonlySet<string>): string[] {
  const problemsFound: string[] = [];

  for (const plugin of folderNames(RULES_DIR)) {
    for (const name of folderNames(join(RULES_DIR, plugin))) {
      const rule = `${plugin}/${name}`;
      if (!configuredRules.has(rule)) {
        problemsFound.push(`rules/${rule} documents a rule that no preset sets`);
      }
    }
  }

  return problemsFound;
}

function exampleProblems(doc: RuleDoc, lintConfig: LintConfig): string[] {
  const ruleSetting = checkedSetting(doc.setting, doc.checkOptions);
  const scopedRule = doc.files === undefined ? [] : [{ files: doc.files, rules: { [doc.rule]: ruleSetting } }];
  const topLevelRule = doc.files === undefined ? { [doc.rule]: ruleSetting } : {};
  const onlyThisRule = {
    plugins: lintConfig.plugins,
    jsPlugins: lintConfig.jsPlugins,
    categories: { correctness: 'off' },
    settings: { ...lintConfig.settings, ...EXAMPLE_SETTINGS },
    rules: topLevelRule,
    overrides: scopedRule,
  };
  const everyRule = {
    plugins: lintConfig.plugins,
    jsPlugins: lintConfig.jsPlugins,
    settings: { ...lintConfig.settings, ...EXAMPLE_SETTINGS },
    categories: lintConfig.categories,
    rules: { ...Object.fromEntries(lintConfig.rules), ...topLevelRule },
    overrides: [...lintConfig.overrides, ...scopedRule],
  };
  const problemsFound: string[] = [];

  const badRules = rulesFlagging(doc, 'bad', onlyThisRule);
  if (!badRules.includes(doc.rule)) {
    problemsFound.push(`${doc.rule}: the bad example is not flagged`);
  }

  const goodRules = rulesFlagging(doc, 'good', everyRule);
  if (goodRules.length > 0) {
    problemsFound.push(`${doc.rule}: the good example is flagged by ${[...new Set(goodRules)].join(', ')}`);
  }

  return problemsFound;
}

function checkedSetting(setting: unknown, checkOptions: object | undefined): unknown {
  if (checkOptions === undefined) {
    return setting;
  }

  const severity: unknown = Array.isArray(setting) ? setting[0] : setting;
  const options: unknown = Array.isArray(setting) ? setting[1] : {};
  if (typeof options !== 'object' || options === null) {
    throw new Error('checkOptions needs a rule whose options are an object');
  }

  return [severity, { ...options, ...checkOptions }];
}

function rulesFlagging(doc: RuleDoc, kind: 'bad' | 'good', lintConfig: object): string[] {
  const folder = join(WORK_DIR, doc.rule, kind);
  writeExampleFolder(folder, doc[kind], lintConfig);

  const linted = spawnSync(OXLINT, ['-c', 'oxlintrc.json', '-f', 'unix', '--type-aware', '.'], { cwd: folder, encoding: 'utf8' });
  if (linted.error !== undefined) {
    throw linted.error;
  }

  const diagnostics = linted.stdout.split('\n').filter((line) => DIAGNOSTIC_LINE.test(line));
  const oxlintFailed = linted.status !== 0 && diagnostics.length === 0;
  if (oxlintFailed) {
    throw new Error(`oxlint failed on the ${kind} example of ${doc.rule}:\n${linted.stdout}${linted.stderr}`);
  }

  const declaredDiagnostics = diagnostics.filter((line) => !UNDECLARED_VALUE.test(line)).join('\n');

  return Array.from(
    declaredDiagnostics.matchAll(DIAGNOSTIC_RULE),
    ([, plugin = '', name]) => `${PLUGIN_ALIASES.get(plugin) ?? plugin}/${name}`,
  );
}

function writeExampleFolder(folder: string, files: readonly ExampleFile[], lintConfig: object): void {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });

  for (const file of files) {
    writeFileSync(join(folder, file.name), file.code);
  }
  writeFileSync(join(folder, 'tsconfig.json'), JSON.stringify(EXAMPLE_TSCONFIG));
  writeFileSync(join(folder, EXAMPLE_STYLESHEET), EXAMPLE_STYLESHEET_CSS);
  writeFileSync(join(folder, 'oxlintrc.json'), JSON.stringify(lintConfig));
}

function readmeProblems(ruleDocs: readonly RuleDoc[]): string[] {
  const currentReadme = readFileSync(README_PATH, 'utf8');
  if (currentReadme === expectedReadme(ruleDocs)) {
    return [];
  }

  return ['README.md is out of date: run pnpm readme'];
}

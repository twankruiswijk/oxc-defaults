# oxc-defaults

Shared oxlint and oxfmt settings for TypeScript projects, with a bad and a good example for every lint rule.

## Presets

| Preset | For | Adds |
| --- | --- | --- |
| `base.json` | Every TypeScript project | The base rules, oxlint's `correctness`, `suspicious` and `perf` categories, the `paragraphs/*` whitespace plugin and the `comments/adr-only` plugin |
| `react.json` | React projects, on top of `base.json` | Hooks, list keys, JSX style and accessibility rules, plus the categories above for the `react` and `jsx-a11y` plugins |
| `testing-library.json` | Opt-in, on top of `base.json` and `react.json` | React Testing Library rules from `eslint-plugin-testing-library`, in `*.test.tsx` files only |
| `tailwind.json` | Tailwind CSS v4 projects, on top of `base.json` | Class rules from `oxlint-tailwindcss` that read your theme: unknown, conflicting, deprecated and hardcoded-color classes, and one canonical way to write each class |
| `strict.json` | Opt-in, on top of `base.json` | Named exports only, no barrel files, kebab-case file names |

A project lists the presets it needs in `extends` and puts its own rules on top. oxlint merges `extends` first to last, and the project's own `rules` win over all of them.

## Use them in a project

Pin a release tag, so a change here never lands in your project unannounced. Pick one from the [releases](https://github.com/twankruiswijk/oxc-defaults/tags).

### With the init script

`scripts/init.ts` downloads the presets you pick into `oxc/` and writes `.oxlintrc.json` and `.oxfmtrc.json` in the project root. It needs Node 22.18 or newer.

```sh
V=v1.1.0
curl -fsSL -o /tmp/oxc-init.ts https://raw.githubusercontent.com/twankruiswijk/oxc-defaults/$V/scripts/init.ts
node /tmp/oxc-init.ts --version $V --react --tailwind src/styles.css
```

| Flag | Does |
| --- | --- |
| `--version <tag>` | The release to download. Required. |
| `--react` | Adds `react.json`. |
| `--testing-library` | Adds `testing-library.json`. Needs `--react`. |
| `--tailwind <stylesheet>` | Adds `tailwind.json`, sets `settings.tailwindcss.entryPoint` to the stylesheet with `@import "tailwindcss"`, and turns on oxfmt's class sorting for it. |
| `--strict` | Adds `strict.json`. |
| `--recipe <name>` | Writes a project choice into your own `.oxlintrc.json`. Repeat it for several. |
| `--force` | Replaces an existing `.oxlintrc.json` and `.oxfmtrc.json`. Without it they are kept, so rerunning with a new `--version` only refreshes `oxc/`. |

Recipes are choices that differ per project, so no preset sets them. Run with `--help` for the list:

| Recipe | Needs | Rule |
| --- | --- | --- |
| `arrow-components` | `--react` | Components are arrow functions instead of function declarations (`react/function-component-definition`). |
| `no-inline-styles` | `--react` | No `style` prop on DOM elements (`react/forbid-dom-props`). |
| `no-raw-controls` | `--react` | No raw `<button>` and `<input>`, so apps use the design-system components (`react/forbid-elements`). |
| `no-text-literals` | `--react` | No hardcoded text in JSX, so every string goes through translations (`react/jsx-no-literals`). |
| `no-arbitrary-values` | `--tailwind` | No arbitrary values such as `w-[13px]` (`tailwindcss/no-arbitrary-value`). |
| `theme-colors-only` | `--tailwind` | No colors from Tailwind's default palette, only your theme's (`tailwindcss/no-default-palette`). |

The script prints the packages to install and the `package.json` scripts to add. A recipe only writes rules, so change or scope them in `.oxlintrc.json` afterwards, for example with an `overrides` entry that limits `no-raw-controls` to your apps.

### By hand

Download the presets into an `oxc/` folder:

```sh
V=v1.0.0
BASE_URL=https://raw.githubusercontent.com/twankruiswijk/oxc-defaults/$V
curl -fsSL --create-dirs -o oxc/base.json $BASE_URL/base.json
curl -fsSL --create-dirs -o oxc/plugins/paragraphs.ts $BASE_URL/plugins/paragraphs.ts
curl -fsSL --create-dirs -o oxc/plugins/comments.ts $BASE_URL/plugins/comments.ts
curl -fsSLO $BASE_URL/.oxfmtrc.json
```

### TypeScript app

`.oxlintrc.json` in the project root:

```json
{
  "extends": ["./oxc/base.json"],
  "rules": {}
}
```

### React app

Also download the React layer:

```sh
curl -fsSL --create-dirs -o oxc/react.json $BASE_URL/react.json
```

and extend both, base first:

```json
{
  "extends": ["./oxc/base.json", "./oxc/react.json"],
  "rules": {}
}
```

### React Testing Library

For React Testing Library tests, download `testing-library.json` the same way and add `"./oxc/testing-library.json"` to `extends` after `react.json`. It is a separate layer because it loads `eslint-plugin-testing-library` through oxlint's `jsPlugins`, and a project that extends it must have the plugin installed or every lint run fails. Install it next to oxlint, pinned to an exact version like oxlint itself:

```sh
pnpm add -D -E eslint-plugin-testing-library
```

The plugin has `eslint` as a peer dependency, so the package manager installs ESLint too and the lockfile grows by several hundred lines. ESLint is never run; oxlint only loads the plugin's rules, but the plugin needs ESLint installed to load. pnpm and npm install peers by themselves; with Yarn, or with `auto-install-peers=false`, add `eslint` to the command. The plugin's `@typescript-eslint/utils` dependency asks for TypeScript below 6.1, so on TypeScript 7 your package manager may warn about the peer range; the rules run fine on TypeScript 7 in this repo's checks.

For the strict layer, download `strict.json` the same way and add `"./oxc/strict.json"` to `extends`.

### Tailwind app

Download `tailwind.json` the same way, install `oxlint-tailwindcss`, extend it after the others and point the plugin at the stylesheet that has `@import "tailwindcss"`:

```json
{
  "extends": ["./oxc/base.json", "./oxc/react.json", "./oxc/tailwind.json"],
  "settings": {
    "tailwindcss": { "entryPoint": "src/styles.css" }
  },
  "rules": {}
}
```

Sort classes with oxfmt rather than the lint rule: add `"sortTailwindcss": { "stylesheet": "src/styles.css" }` to `.oxfmtrc.json`.

### Tools and scripts

```sh
pnpm add -D oxlint oxlint-tsgolint oxfmt
```

Add the scripts, replacing `src` with your source folder:

```json
"lint": "oxlint --type-aware --deny-warnings src",
"fmt": "oxfmt src",
"fmt:check": "oxfmt --check src"
```

To upgrade, change `V` and run the downloads again.

## Gotchas

- `--type-aware` needs `oxlint-tsgolint`. Without it, the rules marked "Needs `--type-aware`" below do not run, such as `no-unnecessary-condition`, `no-floating-promises` and the `no-unsafe-*` family. Pass it on the command line: oxlint only reads `options.typeAware` from the root config, never from a preset in `extends`.
- `base.json` sets oxlint's built-in `correctness`, `suspicious` and `perf` checks to errors, so they fail the run even without `--deny-warnings`. A few rules those categories turn on are switched off again; they are listed under "Turned off" with the reason. Keep the flag anyway: it also fails the run on warnings from any rule you add as `"warn"`.
- Paths inside a preset resolve from the preset's own folder. `jsPlugins` in `base.json` says `./plugins/paragraphs.ts`, so with `base.json` in `oxc/` the plugin lives in `oxc/plugins/`. The fixtures prove this.
- A preset's `plugins` adds to the plugins of the presets before it; the fixtures prove `react.json` keeps base's `typescript` rules and `paragraphs/*` plugin. `react.json` still lists the full set, so it stays correct if oxlint ever switches to replacing. In your own `.oxlintrc.json`, leave `plugins` out unless you need another plugin, and then list them all: at the root, `plugins` replaces oxlint's default plugin list.
- In `*.test.*` and `*.spec.*` files (`.ts` and `.tsx`), `max-lines-per-function` and `max-lines` are off, because a `describe` block and a test file are often longer than these limits.
- `testing-library.json` adds the rules of `eslint-plugin-testing-library`'s `flat/react` config, listed one by one because oxlint cannot extend an ESLint flat config. They are all errors, including `no-debugging-utils`, which the plugin sets to `warn`. The plugin is registered as `{ "name": "testing-library", "specifier": "eslint-plugin-testing-library" }`, so the rules are called `testing-library/*` whatever the package is named, and it resolves from your project's `node_modules`.
- The Testing Library rules only run in `**/*.test.tsx`, through an `overrides` entry. The plugin recognises Testing Library by name: any function called `render`, any `getBy*` or `findBy*` call and any `screen` object counts. In app code that flags functions that merely share those names, and Storybook stories query and click through `canvas` and `userEvent` from `storybook/test` in ways these rules read as mistakes. `.test.ts` and `.spec.tsx` files are not covered; add the rules to your own `overrides` if your component tests use those names.
- `testing-library/no-manual-cleanup` is off, although the plugin's React config turns it on. It assumes Testing Library unmounts after each test by itself, which only happens when the test runner exposes `afterEach` as a global, as Vitest does with `globals: true`. Setups that run Vitest without globals call `cleanup()` in a setup file, and some tests need to unmount before they reset other state.
- The `paragraphs/*` rules come from `plugins/paragraphs.ts`, an oxlint JS plugin. oxlint has no built-in rule for blank lines between statements, and oxfmt keeps the blank lines you write but never adds one. The plugin runs on Node 22.18 or newer, since it is TypeScript. JS plugins are still alpha in oxlint, so pin the oxlint version. `oxlint --fix` adds every missing blank line these rules report.
- `comments/adr-only` comes from `plugins/comments.ts`, the same kind of JS plugin. oxlint's own comment rules can ban inline or TODO comments, but none can allow only comments that match a pattern.
- The plugins only import types from `@oxlint/plugins`. If your `tsconfig.json` type-checks `oxc/plugins/`, add `@oxlint/plugins` as a dev dependency or exclude the folder.
- `tailwind.json` lists no entry point, because the stylesheet path differs per project. Without `settings.tailwindcss.entryPoint` in your root config, every file reports that the design system is unavailable. The rules need Tailwind CSS v4.1.15 or newer installed in the project.
- `tailwind.json` loads `oxlint-tailwindcss` by package name, so it resolves from your project's `node_modules`, not from `oxc/`.
- The `$schema` line in each preset points at `./node_modules/...`, which does not exist next to `oxc/`. oxlint ignores it; only editor completion in those files is lost.

## Formatting

- `printWidth: 140`: lines wrap after 140 characters.
- `singleQuote: true`: strings use single quotes, so `const greeting = "hello";` becomes `const greeting = 'hello';`.
- oxfmt keeps a single blank line where you put one and collapses several into one. Where blank lines are required is up to the `paragraphs/*` lint rules below.

## Changing a rule

1. Change the rule in the preset it belongs to: `base.json`, `react.json`, `testing-library.json`, `tailwind.json` or `strict.json`. A rule is set in one preset only. A rule that only applies to some files goes in an `overrides` entry of that preset, like the Testing Library rules in `testing-library.json`.
2. Add or update its folder `rules/<plugin>/<rule>/`. `rule.json` holds the group, summary and why. `bad.ts` and `good.ts` hold the examples (`bad.tsx` and `good.tsx` for React rules, `bad.test.tsx` and `good.test.tsx` for Testing Library rules, so the override applies to them); use `bad/` and `good/` folders when an example needs several files.
3. Run `pnpm readme` to regenerate the rule list below, then `pnpm check` and `pnpm fixtures`.

To switch off a rule that a category turns on, set it to `"off"` and give it a `rule.json` with the group `Turned off` and the reason; it needs no examples.

`pnpm check` lints each example with the preset that sets its rule, on top of `base.json` (and `react.json` for `testing-library.json`). It fails when a bad example is not flagged, a good example is flagged by any rule, a rule has no folder, or this README is out of date. Examples may call functions they never declare, to stay short; the check ignores `no-unsafe-*` reports about such undeclared values, since those come from the missing declaration, not from `any`. A rule can set `"checkOptions"` in `rule.json` to lower its limits during the check only, so a short example can still prove the rule fires. The size limits use this.

A rule set in an `overrides` entry is checked under the same `files` glob, so its examples prove the glob matches them.

Every example folder gets a `styles.css` with `@import "tailwindcss"` and one theme color, `--color-brand`, so Tailwind examples can use `bg-brand` and `text-brand`.

`pnpm fixtures` copies the presets into `oxc/` inside each project in `fixtures/`, the way the recipes above do, lints it and compares the result with its `expected.json`. `fixtures/ts-app` extends `base.json`; `fixtures/react-app` extends `base.json`, `react.json` and `testing-library.json`, and has the same Testing Library mistake in a `.test.tsx` file and in a `.stories.tsx` file to prove only the test is flagged; `fixtures/tailwind-app` adds `tailwind.json` with its entry point.

`pnpm init:check` runs the init script from this checkout in an empty project, once with no flags and once with every flag and recipe, and checks that oxlint loads the result and that each recipe rule fires. CI runs all three scripts on every push and pull request.

## Lint rules

Every rule below is an error unless it is listed under "Turned off". On top of these, oxlint runs the built-in `correctness`, `suspicious` and `perf` checks of every plugin a preset lists, also as errors.

<!-- rules:start -->

## Base rules

Set in `base.json`, for every TypeScript project.

### Imports

#### `import/no-cycle`

No circular imports between modules.

**Why:** Cycles make load order matter, so an import can still be `undefined` when it is first used, and they tie two modules together so neither can change on its own.

Move what both files need into a third module.

Bad:

```ts
// invoices.ts
import { orderTotal } from './orders';

export const formatPrice = (cents: number): string => `EUR ${cents / 100}`;
export const invoiceLine = (cents: number): string => `Total: ${orderTotal(cents)}`;

// orders.ts
import { formatPrice } from './invoices';

export const orderTotal = (cents: number): string => formatPrice(cents);
```

Good:

```ts
// invoices.ts
import { orderTotal } from './orders';

export const invoiceLine = (cents: number): string => `Total: ${orderTotal(cents)}`;

// money.ts
export const formatPrice = (cents: number): string => `EUR ${cents / 100}`;

// orders.ts
import { formatPrice } from './money';

export const orderTotal = (cents: number): string => formatPrice(cents);
```

#### `import/no-duplicates`

A module is imported once per file.

**Why:** Two imports from the same module split one dependency over two lines, so it is easy to miss one when moving or removing it. With `consistent-type-imports`, types join the same import inline.

Bad:

```ts
// label.ts
import { formatPrice } from './money.ts';
import { roundCents } from './money.ts';

export function label(cents: number): string {
  return formatPrice(roundCents(cents));
}

// money.ts
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function roundCents(cents: number): number {
  return Math.round(cents);
}
```

Good:

```ts
// label.ts
import { formatPrice, roundCents } from './money.ts';

export function label(cents: number): string {
  return formatPrice(roundCents(cents));
}

// money.ts
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function roundCents(cents: number): number {
  return Math.round(cents);
}
```

#### `typescript/consistent-type-imports`

A name used only as a type is imported with `type`, inline in the import list.

**Why:** Type-only imports are erased at build time, so a bundler never loads a module just for its types, and the reader sees at a glance which imports exist at runtime.

Bad:

```ts
import { EventEmitter } from 'node:events';

export function listenerTotal(emitter: EventEmitter): number {
  return emitter.eventNames().length;
}
```

Good:

```ts
import { type EventEmitter } from 'node:events';

export function listenerTotal(emitter: EventEmitter): number {
  return emitter.eventNames().length;
}
```

### Types

#### `typescript/no-explicit-any`

No `any` type.

**Why:** `any` switches off type checking for everything it touches, so mistakes only show up at runtime.

Bad:

```ts
export function userId(user: any): string {
  return user.id;
}
```

Good:

```ts
interface User {
  id: string;
}

export function userId(user: User): string {
  return user.id;
}
```

#### `typescript/no-unnecessary-condition`

No checks the types already prove always true or always false. Needs `--type-aware`.

**Why:** A check that can never fail is dead code, and it often means the types or the logic are wrong.

Bad:

```ts
export function itemCount(items: string[]): number {
  return items?.length ?? 0;
}
```

Good:

```ts
export function itemCount(items: string[]): number {
  return items.length;
}
```

#### `typescript/no-unsafe-type-assertion`

No `as` casts that claim a narrower type than the value has. Needs `--type-aware`.

**Why:** A cast tells the compiler to trust you without checking. If the value has another shape, the code breaks later, far from the cast.

Check the shape with a type guard instead of asserting it.

Bad:

```ts
interface User {
  name: string;
}

export function toUser(value: unknown): User {
  return value as User;
}
```

Good:

```ts
interface User {
  name: string;
}

function isUser(value: unknown): value is User {
  return typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string';
}

export function toUser(value: unknown): User {
  if (!isUser(value)) {
    throw new Error('Not a user');
  }
  return value;
}
```

#### `typescript/no-unsafe-assignment`

No `any` value assigned to a variable, property or destructured name. Needs `--type-aware`.

**Why:** `no-explicit-any` stops you writing `any`, but `JSON.parse`, `catch` and untyped libraries still hand it to you. Assigning it spreads unchecked values through typed code.

Bad:

```ts
export function readSettings(text: string): Settings {
  const settings = JSON.parse(text);

  return settings;
}

interface Settings {
  theme: string;
}
```

Good:

```ts
export function readSettings(text: string): Settings {
  const parsed: unknown = JSON.parse(text);
  if (!isSettings(parsed)) {
    throw new Error('Settings need a theme');
  }

  return parsed;
}

interface Settings {
  theme: string;
}

function isSettings(value: unknown): value is Settings {
  return typeof value === 'object' && value !== null && 'theme' in value && typeof value.theme === 'string';
}
```

#### `typescript/no-unsafe-call`

No calling a value typed `any`. Needs `--type-aware`.

**Why:** TypeScript cannot check a call on `any`: a missing function or wrong arguments only fail at runtime.

Bad:

```ts
export function notify(handlers: Record<string, any>, event: string): void {
  handlers[event]();
}
```

Good:

```ts
export function notify(handlers: ReadonlyMap<string, () => void>, event: string): void {
  const handler = handlers.get(event);
  if (handler === undefined) {
    return;
  }

  handler();
}
```

#### `typescript/no-unsafe-member-access`

No reading a property of a value typed `any`. Needs `--type-aware`.

**Why:** Every property of `any` is `any` again, so a typo or a changed API is never caught.

Bad:

```ts
export async function orderTotal(response: Response): Promise<number> {
  const body = (await response.json()) as any;

  return body.total;
}
```

Good:

```ts
export async function orderTotal(response: Response): Promise<number> {
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !('total' in body) || typeof body.total !== 'number') {
    throw new Error('Order response has no total');
  }

  return body.total;
}
```

#### `typescript/no-unsafe-return`

No returning a value typed `any` from a typed function. Needs `--type-aware`.

**Why:** The return type promises a shape the function never checked, so callers trust a value that may be anything.

Bad:

```ts
export function readCount(text: string): number {
  return JSON.parse(text);
}
```

Good:

```ts
export function readCount(text: string): number {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== 'number') {
    throw new Error('Count is not a number');
  }

  return parsed;
}
```

#### `typescript/no-unsafe-argument`

No passing a value typed `any` as an argument. Needs `--type-aware`.

**Why:** The parameter type looks checked, but an `any` argument skips the check, so the function receives values its type rules out.

Bad:

```ts
declare function sendInvoice(invoiceId: string): void;

export function handleMessage(data: string): void {
  sendInvoice(JSON.parse(data));
}
```

Good:

```ts
declare function sendInvoice(invoiceId: string): void;

export function handleMessage(data: string): void {
  const invoiceId: unknown = JSON.parse(data);
  if (typeof invoiceId !== 'string') {
    throw new Error('Message has no invoice id');
  }

  sendInvoice(invoiceId);
}
```

#### `typescript/no-misused-promises`

No promise where a plain value or a `void` callback is expected, such as an async `onClick` handler or `if (promise)`. Needs `--type-aware`.

**Why:** The caller ignores the returned promise, so a failure is lost and the code after it runs too early. It covers what `no-floating-promises` cannot see.

Wrap the call: `() => { void save(); }`, or handle the error inside.

Bad:

```ts
declare function save(): Promise<void>;

export function listen(button: HTMLButtonElement): void {
  button.addEventListener('click', async () => {
    await save();
  });
}
```

Good:

```ts
declare function save(): Promise<void>;

declare function showError(error: unknown): void;

export function listen(button: HTMLButtonElement): void {
  button.addEventListener('click', () => {
    save().catch(showError);
  });
}
```

#### `typescript/no-deprecated`

No use of anything marked `@deprecated`. Needs `--type-aware`.

**Why:** A deprecated API is scheduled to go away. Catching it at lint time turns a future breaking upgrade into a small change now.

Bad:

```ts
export function encode(text: string): string {
  return escape(text);
}
```

Good:

```ts
export function encode(text: string): string {
  return encodeURIComponent(text);
}
```

#### `typescript/no-non-null-assertion`

No `!` to claim a value is not `null` or `undefined`.

**Why:** `!` is a cast that skips the check, like `as`. If the value is missing, the code fails later with a vague `cannot read properties of undefined`.

Check for the missing value and handle it, as the good version does.

Bad:

```ts
interface User {
  email: string;
}

export function ownerEmail(users: Map<string, User>, id: string): string {
  return users.get(id)!.email;
}
```

Good:

```ts
interface User {
  email: string;
}

export function ownerEmail(users: Map<string, User>, id: string): string {
  const user = users.get(id);
  if (user === undefined) {
    throw new Error(`No user ${id}`);
  }
  return user.email;
}
```

#### `typescript/no-floating-promises`

No promises that are neither awaited nor handled. Needs `--type-aware`.

**Why:** A promise nobody waits for runs in the background: the code after it runs too early, and when it fails, the error is lost.

When fire-and-forget is the intent, write `void persist(draft)` so it is visible.

Bad:

```ts
declare function persist(draft: Draft): Promise<void>;

export async function saveDraft(draft: Draft): Promise<void> {
  persist(draft);
  showToast('Saved');
}
```

Good:

```ts
declare function persist(draft: Draft): Promise<void>;

export async function saveDraft(draft: Draft): Promise<void> {
  await persist(draft);
  showToast('Saved');
}
```

#### `typescript/switch-exhaustiveness-check`

A `switch` over a union handles every member. Needs `--type-aware`.

**Why:** When someone adds a member to the union, every `switch` that forgets it is flagged, instead of silently falling through at runtime.

Bad:

```ts
type Status = 'draft' | 'review' | 'published';

export function statusLabel(status: Status): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'review':
      return 'In review';
  }
}
```

Good:

```ts
type Status = 'draft' | 'review' | 'published';

export function statusLabel(status: Status): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'review':
      return 'In review';
    case 'published':
      return 'Published';
  }
}
```

### Control flow

#### `eslint/no-else-return`

No `else` after an `if` block that returns.

**Why:** The `else` adds a level of nesting without adding meaning: the code after the `if` only runs when it did not return.

Bad:

```ts
export function label(count: number): string {
  if (count === 0) {
    return 'empty';
  } else {
    return `${count} items`;
  }
}
```

Good:

```ts
export function label(count: number): string {
  if (count === 0) {
    return 'empty';
  }

  return `${count} items`;
}
```

#### `eslint/no-lonely-if`

No `if` as the only statement in an `else`. Write `else if`.

**Why:** `else if` says the same thing with one level less nesting.

Bad:

```ts
export function shippingLabel(express: boolean, total: number): string {
  let label = 'standard';
  if (express) {
    label = 'next day';
  } else {
    if (total > 50) {
      label = 'free';
    }
  }
  return label;
}
```

Good:

```ts
export function shippingLabel(express: boolean, total: number): string {
  let label = 'standard';
  if (express) {
    label = 'next day';
  } else if (total > 50) {
    label = 'free';
  }

  return label;
}
```

#### `eslint/curly`

Every `if`, `else`, `for`, `while` and `do` body is a block with braces.

**Why:** One shape for every branch: adding a second statement never silently falls outside the condition.

Bad:

```ts
export function shippingCost(weightGrams: number): number {
  if (weightGrams <= 0) throw new Error('weight must be positive');

  return weightGrams * 0.01;
}
```

Good:

```ts
export function shippingCost(weightGrams: number): number {
  if (weightGrams <= 0) {
    throw new Error('weight must be positive');
  }

  return weightGrams * 0.01;
}
```

#### `unicorn/no-lonely-if`

No `if` as the only statement in an `if` without `else`. Merge the conditions with `&&`.

**Why:** One combined condition reads faster than two nested blocks.

Bad:

```ts
export function notify(active: boolean, email: string | undefined): void {
  if (active) {
    if (email) {
      sendEmail(email);
    }
  }
}
```

Good:

```ts
export function notify(active: boolean, email: string | undefined): void {
  if (active && email) {
    sendEmail(email);
  }
}
```

#### `eslint/no-constant-condition`

No conditions that never change, loops such as `while (true)` included.

**Why:** A constant condition is either dead code or a loop whose real exit is hidden somewhere in its body.

Bad:

```ts
export function drain(queue: string[]): void {
  while (true) {
    const job = queue.shift();
    if (job === undefined) {
      break;
    }
    run(job);
  }
}
```

Good:

```ts
export function drain(queue: string[]): void {
  let job = queue.shift();
  while (job !== undefined) {
    run(job);
    job = queue.shift();
  }
}
```

#### `eslint/no-unmodified-loop-condition`

No loop conditions whose variables never change inside the loop.

**Why:** If nothing in the loop changes the condition, the loop never stops once it starts. That is almost always a bug.

The bad version never lowers `remaining`, so it loops forever. Conditions that read a property or call a function, such as `index < items.length`, are not checked.

Bad:

```ts
export function countdown(start: number): void {
  let remaining = start;
  while (remaining > 0) {
    console.log(remaining);
  }
}
```

Good:

```ts
export function countdown(start: number): void {
  let remaining = start;
  while (remaining > 0) {
    console.log(remaining);
    remaining -= 1;
  }
}
```

#### `eslint/no-sequences`

No comma operator to run several expressions in one statement, parentheses or not.

**Why:** The comma operator hides a second statement inside one line and is easy to mistake for an argument list.

oxfmt wraps every sequence in parentheses, so parentheses are not allowed as a way out. The setup and update parts of a `for` loop, such as `for (let i = 0, n = items.length; i < n; i += 1)`, are still allowed.

Bad:

```ts
export function store(record: string): void {
  (log('saving'), save(record));
}
```

Good:

```ts
export function store(record: string): void {
  log('saving');
  save(record);
}
```

#### `eslint/no-implicit-coercion`

No shorthand type conversion. Spell it out.

**Why:** `!!`, `+` and `'' +` hide the conversion. `Number()`, `String()` or a real comparison say what happens.

Bad:

```ts
export function parse(items: string[], input: string, id: number): void {
  const hasItems = !!items.length;
  const quantity = +input;
  const label = '' + id;
  show(hasItems, quantity, label);
}
```

Good:

```ts
export function parse(items: string[], input: string, id: number): void {
  const hasItems = items.length > 0;
  const quantity = Number(input);
  const label = String(id);
  show(hasItems, quantity, label);
}
```

#### `eslint/no-nested-ternary`

No ternary inside a ternary.

**Why:** Nested ternaries make the reader pair up every `?` with its `:` in their head.

Bad:

```ts
export const size = (count: number): string => (count > 100 ? 'large' : count > 10 ? 'medium' : 'small');
```

Good:

```ts
export function size(count: number): string {
  if (count > 100) {
    return 'large';
  }
  if (count > 10) {
    return 'medium';
  }
  return 'small';
}
```

### Comments

#### `eslint/no-warning-comments`

No TODO, FIXME, HACK, XXX or TEMP in comments. Fix it now or track it in an issue.

**Why:** TODO comments pile up and nobody follows them up. An issue has an owner and shows up in planning.

Bad:

```ts
export async function load(url: string): Promise<Response> {
  // TODO: retry when the request fails
  return fetch(url);
}
```

Good:

```ts
export async function load(url: string): Promise<Response> {
  return fetchWithRetry(url);
}
```

#### `eslint/no-inline-comments`

No comments on the same line as code. Let the name say it.

**Why:** Comments at the end of a line get missed and go stale. A clear name keeps the meaning in the code.

Bad:

```ts
export const timeout = 5000; // milliseconds
```

Good:

```ts
export const timeoutMs = 5000;
```

#### `comments/adr-only`

No comments, except a short `// ADR-012: reason` where the code makes a deliberate choice, and directives for tools such as `oxlint-disable-next-line` or `@ts-expect-error`.

**Why:** Code should explain itself through names and small functions. Where it does something on purpose that looks wrong, an agent or a teammate will "fix" it; a one-line pointer to the ADR stops that and leaves the full reasoning in the ADR.

The comment starts with `ADR-`, a number, a colon and the reason. Also allowed: `oxlint-`/`eslint-disable` and `-enable`, `@ts-expect-error`, `/// <reference>`, `oxfmt-ignore`/`prettier-ignore`, `@vitest-environment`/`@jest-environment` and `c8`/`v8`/`istanbul ignore`. JSDoc is not allowed. A project can allow more with `["error", { "allow": ["^@license"] }]`: each entry is a regular expression tested against the comment text.

Bad:

```ts
export function retryDelayMs(): number {
  // wait a fixed second, backoff overloads the payment provider
  return 1000;
}
```

Good:

```ts
const FIXED_RETRY_DELAY_MS = 1000;

export function retryDelayMs(): number {
  // ADR-014: a fixed delay, because backoff bursts overload the payment provider
  return FIXED_RETRY_DELAY_MS;
}
```

### Functions

#### `eslint/max-depth`

Blocks nest at most 4 deep. Return or `continue` early, or extract a function.

**Why:** Every level of nesting is one more condition the reader has to keep in mind.

Bad:

```ts
export function syncAll(accounts: Account[]): void {
  for (const account of accounts) {
    if (account.active) {
      try {
        for (const invoice of account.invoices) {
          if (invoice.open) {
            sync(invoice);
          }
        }
      } catch {
        report(account);
      }
    }
  }
}
```

Good:

```ts
export function syncAll(accounts: Account[]): void {
  for (const account of accounts) {
    if (!account.active) {
      continue;
    }

    try {
      syncOpenInvoices(account);
    } catch {
      report(account);
    }
  }
}

function syncOpenInvoices(account: Account): void {
  for (const invoice of account.invoices) {
    if (invoice.open) {
      sync(invoice);
    }
  }
}
```

#### `eslint/max-nested-callbacks`

Callbacks nest at most 10 deep. Use `async`/`await` or named functions.

**Why:** Callback pyramids are hard to follow and hard to handle errors in. `await` reads top to bottom.

Bad:

```ts
loadUser(id, (user) => {
  loadTeam(user, (team) => {
    loadProjects(team, (projects) => {
      // ...and 8 more levels
    });
  });
});
```

Good:

```ts
export const user = await loadUser(id);
export const team = await loadTeam(user);
export const projects = await loadProjects(team);
```

#### `eslint/max-params`

Functions take at most 4 parameters. Pass an object instead.

**Why:** Past four parameters, callers mix up the order. With an object, every value is labeled where the function is called.

Bad:

```ts
export function createUser(name: string, email: string, role: string, team: string, active: boolean): void {
  save({ name, email, role, team, active });
}
```

Good:

```ts
interface NewUser {
  name: string;
  email: string;
  role: string;
  team: string;
  active: boolean;
}

export function createUser(user: NewUser): void {
  save(user);
}
```

#### `eslint/func-names`

No anonymous `function` expressions. Use an arrow function or give it a name.

**Why:** Arrow functions become the one way to write an unnamed function, and they never get their own `this`, so there are no `this` surprises.

Bad:

```ts
export const onSave = function () {
  persist();
};
```

Good:

```ts
export const onSave = () => {
  persist();
};
```

#### `eslint/complexity`

Functions have at most 15 branches (`if`, loops, `case`, `catch`, ternaries, `&&`, `||`, `??`). Use a lookup or split the function.

**Why:** Every branch is another path to read and test. Past 15, a function is usually doing several jobs.

Bad:

```ts
export function statusLabel(status: string): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'review':
      return 'In review';
    // ...and 14 more cases
    default:
      return 'Unknown';
  }
}
```

Good:

```ts
const STATUS_LABELS = new Map([
  ['draft', 'Draft'],
  ['review', 'In review'],
]);

export function statusLabel(status: string): string {
  return STATUS_LABELS.get(status) ?? 'Unknown';
}
```

#### `eslint/max-lines-per-function`

Functions are at most 100 lines, not counting blank lines and comments. Split them into named steps.

**Why:** A function that fits on a screen or two can be read in one go, and named steps describe what it does.

Bad:

```ts
export async function checkout(cart: Cart): Promise<void> {
  if (cart.items.length === 0) {
    throw new Error('The cart is empty');
  }
  let total = 0;
  for (const item of cart.items) {
    total += item.price * item.quantity;
  }
  const shipping = total > 5000 ? 0 : 495;
  await charge(cart.customer, total + shipping);
  await sendReceipt(cart.customer, total + shipping);
  // ...and 110 more lines
}
```

Good:

```ts
export async function checkout(cart: Cart): Promise<void> {
  const order = validated(cart);
  const priced = withPrices(order);
  await charge(priced);
  await sendReceipt(priced);
}
```

#### `eslint/max-lines`

Files are at most 400 lines, not counting blank lines and comments. Split them by responsibility.

**Why:** Big files usually hold several responsibilities, and splitting them keeps each file about one thing. Blank lines do not count, so spacing code into paragraphs is never penalized.

Bad:

```ts
export const withTax = (cents: number): number => Math.round(cents * 1.21);
export const discounted = (cents: number, percent: number): number => Math.round(cents * (1 - percent / 100));

export const shippingCost = (cents: number): number => (cents > 5000 ? 0 : 495);
export const deliveryDays = (express: boolean): number => (express ? 1 : 3);

export const receiptSubject = (orderId: string): string => `Your order ${orderId}`;
export const shippedSubject = (orderId: string): string => `Order ${orderId} is on its way`;

// ...and 600 more lines of pricing, shipping and emails
```

Good:

```ts
// emails.ts
export const receiptSubject = (orderId: string): string => `Your order ${orderId}`;
export const shippedSubject = (orderId: string): string => `Order ${orderId} is on its way`;

// pricing.ts
export const withTax = (cents: number): number => Math.round(cents * 1.21);
export const discounted = (cents: number, percent: number): number => Math.round(cents * (1 - percent / 100));

// shipping.ts
export const shippingCost = (cents: number): number => (cents > 5000 ? 0 : 495);
export const deliveryDays = (express: boolean): number => (express ? 1 : 3);
```

### Arrays

#### `unicorn/no-array-reduce`

No `reduce` or `reduceRight`. Use a loop.

**Why:** A loop reads top to bottom. `reduce` makes the reader track the running value and puts its starting value at the end. Typing that value often needs a cast, and copying it on every step is slow.

A simple sum such as `prices.reduce((sum, price) => sum + price, 0)` is still allowed.

Bad:

```ts
interface User {
  id: string;
}

export function byId(users: User[]): Map<string, User> {
  return users.reduce((lookup, user) => lookup.set(user.id, user), new Map<string, User>());
}
```

Good:

```ts
interface User {
  id: string;
}

export function byId(users: User[]): Map<string, User> {
  const lookup = new Map<string, User>();
  for (const user of users) {
    lookup.set(user.id, user);
  }

  return lookup;
}
```

#### `unicorn/no-array-for-each`

No `forEach`. Use `for...of`.

**Why:** `forEach` does not wait for `await`, and `return` inside it only skips one item. `for...of` handles both and also supports `break`.

Bad:

```ts
export function saveAll(items: string[]): void {
  items.forEach((item) => save(item));
}
```

Good:

```ts
export function saveAll(items: string[]): void {
  for (const item of items) {
    save(item);
  }
}
```

#### `unicorn/no-unreadable-array-destructuring`

No destructuring that skips several slots.

**Why:** Counting commas to see which item you get is easy to get wrong. An index says it directly.

Bad:

```ts
export function third(parts: string[]): string | undefined {
  const [, , value] = parts;
  return value;
}
```

Good:

```ts
export function third(parts: string[]): string | undefined {
  const value = parts[2];
  return value;
}
```

#### `unicorn/no-unreadable-iife`

No immediately called arrow functions whose body is a parenthesized expression.

**Why:** The reader has to work out the function and what it is called with before reaching the value. A plain expression says it directly.

Bad:

```ts
export const name = ((user) => (user ? user.name : 'guest'))(currentUser);
```

Good:

```ts
export const name = currentUser ? currentUser.name : 'guest';
```

### Whitespace

#### `paragraphs/declarations`

A blank line separates top-level declarations: after the imports, and around every function, class, interface, enum and multi-line statement. Constants (even multi-line ones), one-line type aliases and overload signatures may sit together.

**Why:** Whitespace is paragraphs. A file reads like a chapter when each declaration stands on its own, and a wall of code with no blank lines hides where one thing ends and the next begins.

Imports and re-exports such as `export { a } from './a'` stay grouped, and so do constants, even when one of them spans several lines. `oxlint --fix` adds the missing blank lines.

Bad:

```ts
import { readFileSync } from 'node:fs';
const ENCODING = 'utf8';
export interface Order {
  id: string;
  cents: number;
}
export function readOrders(path: string): Order[] {
  return parseOrders(readFileSync(path, ENCODING));
}
function parseOrders(text: string): Order[] {
  return text.split('\n').map((line) => ({ id: line, cents: 0 }));
}
```

Good:

```ts
import { readFileSync } from 'node:fs';

const ENCODING = 'utf8';
const SEPARATOR = '\n';

export interface Order {
  id: string;
  cents: number;
}

export function readOrders(path: string): Order[] {
  return parseOrders(readFileSync(path, ENCODING));
}

function parseOrders(text: string): Order[] {
  return text.split(SEPARATOR).map((line) => ({ id: line, cents: 0 }));
}
```

#### `paragraphs/guards`

A blank line follows a guard clause: an `if` without `else` that returns, throws, continues or breaks. Functions of three statements or fewer are exempt.

**Why:** Whitespace is paragraphs. Guards are the first phase of a function, and a blank line after them shows where the checks end and the work starts.

A guard may sit right before another `if` or a `return`, so a chain like `if (a) return x; if (b) return y; return z;` reads as one paragraph. `oxlint --fix` adds the missing blank lines.

Bad:

```ts
export function shippingCents(weightGrams: number, country: string): number {
  if (weightGrams <= 0) {
    throw new Error('weight must be positive');
  }
  const base = country === 'NL' ? 495 : 1295;
  const perKilo = Math.ceil(weightGrams / 1000) * 150;
  console.log(`shipping to ${country}`);

  return base + perKilo;
}
```

Good:

```ts
export function shippingCents(weightGrams: number, country: string): number {
  if (weightGrams <= 0) {
    throw new Error('weight must be positive');
  }

  const base = country === 'NL' ? 495 : 1295;
  const perKilo = Math.ceil(weightGrams / 1000) * 150;
  console.log(`shipping to ${country}`);

  return base + perKilo;
}
```

#### `paragraphs/result`

A blank line comes before the final `return` of a function. Functions of three statements or fewer, and a `return` that closes a chain of guard clauses, are exempt.

**Why:** Whitespace is paragraphs. The result is the last phase of a function, and setting it apart lets a reader jump straight to what the function gives back.

`oxlint --fix` adds the missing blank lines.

Bad:

```ts
export function invoiceTotal(lineCents: number[], vatRate: number): number {
  let subtotal = 0;
  for (const cents of lineCents) {
    subtotal += cents;
  }
  const vat = Math.round(subtotal * vatRate);
  return subtotal + vat;
}
```

Good:

```ts
export function invoiceTotal(lineCents: number[], vatRate: number): number {
  let subtotal = 0;
  for (const cents of lineCents) {
    subtotal += cents;
  }
  const vat = Math.round(subtotal * vatRate);

  return subtotal + vat;
}

export function discountCents(cents: number, code: string): number {
  if (code === 'HALF') {
    return cents / 2;
  }
  if (code === 'TENOFF') {
    return cents - 1000;
  }
  return cents;
}
```

### Turned off

#### `typescript/consistent-return`

Off, although the `suspicious` category turns it on.

**Why:** It flags an exhaustive `switch` without a `default`, which is exactly what `switch-exhaustiveness-check` asks for.

## React rules

Set in `react.json`, on top of `base.json` in React projects. It also turns on the `correctness`, `suspicious` and `perf` rules of the `react` and `jsx-a11y` plugins.

### Hooks

#### `react/rules-of-hooks`

Hooks are called at the top level of a component or custom hook: never inside a condition, a loop, a nested function or after an early return.

**Why:** React matches each hook call to its state by call order. A hook that runs only sometimes shifts that order, and the component reads another hook's state.

oxlint has two versions of this rule. `react/rules-of-hooks` is the port of `eslint-plugin-react-hooks` and also catches hooks called in loops and in plain functions; `react/hooks` only reports conditional calls.

Bad:

```tsx
import { useState } from 'react';

export function DiscountField({ hasCode }: { hasCode: boolean }) {
  if (!hasCode) {
    return null;
  }

  const [code, setCode] = useState('');

  return <input aria-label="Discount code" value={code} onChange={(event) => setCode(event.target.value)} />;
}
```

Good:

```tsx
import { useState } from 'react';

export function DiscountField({ hasCode }: { hasCode: boolean }) {
  const [code, setCode] = useState('');
  if (!hasCode) {
    return null;
  }

  return <input aria-label="Discount code" value={code} onChange={(event) => setCode(event.target.value)} />;
}
```

#### `react/exhaustive-deps`

The dependency list of `useEffect`, `useMemo`, `useCallback` and friends names every value from the component that the callback reads.

**Why:** A missing dependency leaves the callback holding the value from an earlier render. Nothing crashes; the screen just shows stale data.

When an effect should not re-run for a value, move that value out of the component or read it through a ref, instead of leaving it out of the list.

Bad:

```tsx
import { useEffect, useState } from 'react';

declare function fetchStatus(orderId: string): Promise<string>;

export function OrderStatus({ orderId }: { orderId: string }) {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    void fetchStatus(orderId).then(setStatus);
  }, []);

  return <p>{status}</p>;
}
```

Good:

```tsx
import { useEffect, useState } from 'react';

declare function fetchStatus(orderId: string): Promise<string>;

export function OrderStatus({ orderId }: { orderId: string }) {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    void fetchStatus(orderId).then(setStatus);
  }, [orderId]);

  return <p>{status}</p>;
}
```

### Lists

#### `react/jsx-key`

Every element in a list built with `map` (or a literal array of elements) has a `key`.

**Why:** React uses the key to tell list items apart between renders. Without one it re-renders every item and moves state such as input text to the wrong row.

Bad:

```tsx
interface Order {
  id: string;
  name: string;
}

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul>
      {orders.map((order) => (
        <li>{order.name}</li>
      ))}
    </ul>
  );
}
```

Good:

```tsx
interface Order {
  id: string;
  name: string;
}

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>{order.name}</li>
      ))}
    </ul>
  );
}
```

#### `react/no-array-index-key`

A list item's `key` comes from the item, such as its id, not from its position in the array.

**Why:** An index key stays with the position, not the item. When the list is sorted, filtered or prepended, React keeps the old row's state and DOM for a different item.

Bad:

```tsx
interface Order {
  id: string;
  name: string;
}

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul>
      {orders.map((order, index) => (
        <li key={index}>{order.name}</li>
      ))}
    </ul>
  );
}
```

Good:

```tsx
interface Order {
  id: string;
  name: string;
}

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>{order.name}</li>
      ))}
    </ul>
  );
}
```

### Components

#### `react/function-component-definition`

A named component is a function declaration, not an arrow function or function expression assigned to a variable.

**Why:** One shape for every component: it is hoisted, its name shows in stack traces and React DevTools, and it reads the same as every other function in the codebase.

Bad:

```tsx
export const Greeting = ({ name }: { name: string }) => {
  return <p>Hello {name}</p>;
};
```

Good:

```tsx
export function Greeting({ name }: { name: string }) {
  return <p>Hello {name}</p>;
}
```

#### `react/only-export-components`

A file that exports a component exports only components (and types).

**Why:** Fast refresh can only swap a module in place when every export is a component. One exported constant or helper makes every edit to that file reload the page and lose state.

Bad:

```tsx
export const MAX_ITEMS = 10;

export function CartBadge({ count }: { count: number }) {
  return <span>{Math.min(count, MAX_ITEMS)}</span>;
}
```

Good:

```tsx
const MAX_ITEMS = 10;

export function CartBadge({ count }: { count: number }) {
  return <span>{Math.min(count, MAX_ITEMS)}</span>;
}
```

#### `react/jsx-no-constructed-context-values`

A context provider's `value` is not an object, array or function created during render.

**Why:** A value created during render is new on every render, so every component that reads the context re-renders too, even when nothing in it changed. Wrap it in `useMemo` or `useCallback`.

Bad:

```tsx
import { createContext, type ReactNode, useState } from 'react';

const ThemeContext = createContext({ dark: false, toggle: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);

  return <ThemeContext value={{ dark, toggle: () => setDark(!dark) }}>{children}</ThemeContext>;
}
```

Good:

```tsx
import { createContext, type ReactNode, useMemo, useState } from 'react';

const ThemeContext = createContext({ dark: false, toggle: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const theme = useMemo(() => ({ dark, toggle: () => setDark(!dark) }), [dark]);

  return <ThemeContext value={theme}>{children}</ThemeContext>;
}
```

#### `react/self-closing-comp`

An element without children closes itself.

**Why:** `<Spinner />` says there is nothing inside at a glance; `<Spinner></Spinner>` makes you look for children.

Bad:

```tsx
export function Loading() {
  return <div className="loading"></div>;
}
```

Good:

```tsx
export function Loading() {
  return <div className="loading" />;
}
```

#### `react/jsx-no-useless-fragment`

No fragment around a single child or around nothing.

**Why:** A fragment only exists to group several children. Around one child it is noise that every reader has to look past.

Bad:

```tsx
export function Title({ text }: { text: string }) {
  return (
    <>
      <h1>{text}</h1>
    </>
  );
}
```

Good:

```tsx
export function Title({ text }: { text: string }) {
  return <h1>{text}</h1>;
}
```

#### `react/jsx-boolean-value`

A `true` boolean prop is written by name only: `disabled`, not `disabled={true}`.

**Why:** One way to write it, the same way HTML does.

Bad:

```tsx
export function Submit() {
  return (
    <button type="submit" disabled={true}>
      Save
    </button>
  );
}
```

Good:

```tsx
export function Submit() {
  return (
    <button type="submit" disabled>
      Save
    </button>
  );
}
```

#### `react/jsx-curly-brace-presence`

No curly braces around a plain string prop or child: `title="Save"`, not `title={'Save'}`.

**Why:** Braces signal an expression. Around a string literal they make a reader look for logic that is not there.

Bad:

```tsx
export function Save() {
  return (
    <button type="button" title={'Save the draft'}>
      {'Save'}
    </button>
  );
}
```

Good:

```tsx
export function Save() {
  return (
    <button type="button" title="Save the draft">
      Save
    </button>
  );
}
```

### Forms

#### `react/button-has-type`

Every `<button>` has an explicit `type`: `button`, `submit` or `reset`.

**Why:** A button without a type is a submit button. Inside a form, a button meant to open a menu or clear a field submits the form instead.

Bad:

```tsx
export function ClearButton({ onClear }: { onClear: () => void }) {
  return <button onClick={onClear}>Clear</button>;
}
```

Good:

```tsx
export function ClearButton({ onClear }: { onClear: () => void }) {
  return (
    <button type="button" onClick={onClear}>
      Clear
    </button>
  );
}
```

### Security

#### `react/jsx-no-target-blank`

A link with `target="_blank"` to another site also has `rel="noreferrer"`.

**Why:** Without it, older browsers give the opened page `window.opener`, so it can redirect your tab to a phishing page, and every browser sends it your page's full URL as the referrer.

Bad:

```tsx
export function DocsLink() {
  return (
    <a href="https://oxc.rs/docs" target="_blank">
      Docs
    </a>
  );
}
```

Good:

```tsx
export function DocsLink() {
  return (
    <a href="https://oxc.rs/docs" target="_blank" rel="noreferrer">
      Docs
    </a>
  );
}
```

#### `react/no-danger`

No `dangerouslySetInnerHTML`.

**Why:** Raw HTML skips React's escaping, so any user input that reaches it is a cross-site scripting hole. Render the content as elements, or turn the rule off on the one line that sanitizes it first.

Bad:

```tsx
export function Comment({ body }: { body: string }) {
  return <p dangerouslySetInnerHTML={{ __html: body }} />;
}
```

Good:

```tsx
export function Comment({ body }: { body: string }) {
  return <p>{body}</p>;
}
```

### Accessibility

#### `jsx-a11y/alt-text`

Every `<img>`, `<area>`, `<input type="image">` and `<object>` has a text alternative. Use `alt=""` for an image that is only decoration.

**Why:** Screen readers read the `alt` text in place of the image. Without it they read the file name, or skip an image that carries meaning.

Bad:

```tsx
export function Receipt({ url }: { url: string }) {
  return <img src={url} />;
}
```

Good:

```tsx
export function Receipt({ url }: { url: string }) {
  return <img src={url} alt="Receipt for your order" />;
}
```

#### `jsx-a11y/anchor-is-valid`

An `<a>` has an `href` that goes somewhere. No `href="#"`, no `javascript:` and no `<a onClick>` without a link.

**Why:** A link is for navigation: it can be opened in a new tab, bookmarked and reached by keyboard because of its `href`. An action such as cancelling an order belongs on a `<button>`, which keyboards and screen readers treat as one.

Bad:

```tsx
export function CancelOrder({ onCancel }: { onCancel: () => void }) {
  return <a onClick={onCancel}>Cancel order</a>;
}
```

Good:

```tsx
export function CancelOrder({ onCancel }: { onCancel: () => void }) {
  return (
    <p>
      <button type="button" onClick={onCancel}>
        Cancel order
      </button>
      <a href="/orders">Back to your orders</a>
    </p>
  );
}
```

#### `jsx-a11y/label-has-associated-control`

Every `<label>` has text and is tied to a form control, by wrapping it or with `htmlFor`.

**Why:** A screen reader announces an input by its label, and clicking a tied label focuses the input. A label that sits next to an input without being tied to it does neither.

Bad:

```tsx
export function EmailField() {
  return (
    <div>
      <label>Email</label>
      <input type="email" />
    </div>
  );
}
```

Good:

```tsx
export function EmailField() {
  return (
    <label>
      Email
      <input type="email" />
    </label>
  );
}
```

#### `jsx-a11y/no-autofocus`

No `autoFocus` prop.

**Why:** Autofocus moves a screen reader past the content above the field without warning, and on phones it pops up the keyboard over the page the moment it loads.

Bad:

```tsx
export function SearchField() {
  return (
    <label>
      Search orders
      <input type="search" autoFocus />
    </label>
  );
}
```

Good:

```tsx
export function SearchField() {
  return (
    <label>
      Search orders
      <input type="search" />
    </label>
  );
}
```

#### `jsx-a11y/anchor-ambiguous-text`

No link text that means nothing on its own, such as "click here", "here", "link" or "more".

**Why:** Screen reader users often jump through a list of links. Ten links called "click here" tell them nothing about where each one goes.

Bad:

```tsx
export function Terms() {
  return (
    <p>
      Read the terms <a href="/terms">here</a>.
    </p>
  );
}
```

Good:

```tsx
export function Terms() {
  return (
    <p>
      Read the <a href="/terms">terms of service</a>.
    </p>
  );
}
```

#### `jsx-a11y/click-events-have-key-events`

An element with `onClick` also handles the keyboard, with `onKeyDown`, `onKeyUp` or `onKeyPress`. Native buttons and links already do.

**Why:** What a mouse can do, a keyboard can do. People who navigate with a keyboard or a switch device cannot click, so a click-only handler locks them out.

Bad:

```tsx
export function OrderRow({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <div role="button" tabIndex={0} onClick={onOpen}>
      {name}
    </div>
  );
}
```

Good:

```tsx
export function OrderRow({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen}>
      {name}
    </button>
  );
}
```

#### `jsx-a11y/no-static-element-interactions`

Elements without a role, such as `<div>` and `<span>`, get no mouse or keyboard handlers. Use a `<button>` or a link instead.

**Why:** A clickable `div` is invisible to screen readers and cannot be reached with Tab. A `<button>` comes with the role, focus and Enter and Space handling for free.

Bad:

```tsx
export function OrderRow({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <div onClick={onOpen} onKeyDown={onOpen}>
      {name}
    </div>
  );
}
```

Good:

```tsx
export function OrderRow({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen}>
      {name}
    </button>
  );
}
```

### Turned off

#### `react/react-in-jsx-scope`

Off, although the `suspicious` category turns it on.

**Why:** The JSX transform since React 17 imports what it needs, so a file with JSX does not have to import `React`.

#### `react/hooks`

Off, although the `suspicious` category turns it on.

**Why:** It checks the same hook calls as `react/rules-of-hooks`, so every mistake would be reported twice.

## Testing Library rules

Set in `testing-library.json`, an opt-in layer on top of `base.json` and `react.json` for projects with React Testing Library tests. The rules come from `eslint-plugin-testing-library` and only run in `**/*.test.tsx` files.

### Testing Library

#### `testing-library/await-async-events`

Every `userEvent` call is awaited.

**Why:** `userEvent` methods return promises in v14. Without `await` the test moves on before the click or the typing has happened, and asserts on the old screen.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

#### `testing-library/await-async-queries`

Every `findBy*` and `findAllBy*` query is awaited.

**Why:** `findBy*` returns a promise. Without `await` the assertion runs on the promise, which always exists, so the test passes whether the element shows up or not.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', () => {
  render(<OrderForm />);
  expect(screen.findByText('Saved')).toBeTruthy();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  expect(await screen.findByText('Saved')).toBeInTheDocument();
});
```

#### `testing-library/await-async-utils`

Every `waitFor` and `waitForElementToBeRemoved` call is awaited.

**Why:** Without `await` the test ends before the wait does, so a failing assertion inside it is never reported, or is reported against the next test.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', () => {
  render(<OrderForm />);
  waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
});
```

Good:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
});
```

#### `testing-library/no-await-sync-events`

`fireEvent` calls are not awaited.

**Why:** `fireEvent` is synchronous. An `await` in front of it suggests the test waits for something, while it waits for nothing; use `await screen.findBy*` or `waitFor` for what comes after.

Only in `**/*.test.tsx`.

Options: `eventModules: ['fire-event']`, as in the plugin's React config. `userEvent` is async and is covered by `await-async-events`.

Bad:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

Good:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

#### `testing-library/no-await-sync-queries`

`getBy*` and `queryBy*` queries are not awaited.

**Why:** They return right away. An `await` in front of one hides that the element must already be there; when it may still appear, use `findBy*`.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', async () => {
  render(<OrderForm />);
  expect(await screen.getByText('Order 1')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

#### `testing-library/no-container`

No DOM queries on the `container` that `render` returns.

**Why:** `container.querySelector` finds elements by markup and class names, which change with every refactor and say nothing about what a user sees. `screen` queries find them by role, label and text.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('has a save button', () => {
  const { container } = render(<OrderForm />);
  expect(container.querySelector('button.save')).toBeTruthy();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('has a save button', () => {
  render(<OrderForm />);
  expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
});
```

#### `testing-library/no-debugging-utils`

No `screen.debug()`, `prettyDOM` or `logRoles` left in a test.

**Why:** They print the whole DOM on every run and bury real failures in the output. The plugin's React config sets this to `warn`; it is `error` here because we lint with `--deny-warnings` anyway.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  screen.debug();
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

#### `testing-library/no-dom-import`

Tests import from `@testing-library/react`, never from `@testing-library/dom`.

**Why:** The React package re-exports everything from the DOM package and wraps events and waits in `act`. Importing from the DOM package skips that wrapping and gives `act` warnings and flaky state updates.

Only in `**/*.test.tsx`.

Options: `'react'`, so the message names `@testing-library/react` as the package to use.

Bad:

```tsx
import { screen } from '@testing-library/dom';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

#### `testing-library/no-global-regexp-flag-in-query`

Regular expressions passed to a query have no `g` flag.

**Why:** A `g` regex remembers where its last match ended, so the same query matches on the first call and misses on the next.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText(/order 1/gi)).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText(/order 1/i)).toBeInTheDocument();
});
```

#### `testing-library/no-node-access`

No DOM traversal such as `.firstChild`, `.parentElement` or `.children` on queried elements.

**Why:** Walking the tree ties the test to the markup. `within` and role queries find the same elements the way a user would, and keep working when a wrapper `div` is added.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('lists the first order', () => {
  render(<OrderForm />);
  expect(screen.getByRole('list').firstChild).toHaveTextContent('Order 1');
});
```

Good:

```tsx
import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('lists the first order', () => {
  render(<OrderForm />);
  const [first] = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(first).toHaveTextContent('Order 1');
});
```

#### `testing-library/no-promise-in-fire-event`

`fireEvent` gets an element, never a promise such as an unawaited `findBy*`.

**Why:** `fireEvent` does not wait for a promise. It throws, or fires on nothing, while the element is still loading.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  fireEvent.click(screen.findByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

Good:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

#### `testing-library/no-render-in-lifecycle`

No `render` in `beforeEach`, `beforeAll` or other setup hooks.

**Why:** A render in a hook hides what each test starts from and makes it hard to render with other props in one test. Render in the test itself, or call a named setup function from it.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { OrderForm } from './order-form';

beforeEach(() => {
  render(<OrderForm />);
});

test('shows the order', () => {
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

#### `testing-library/no-unnecessary-act`

No `act` around `render`, `fireEvent`, `userEvent` or `waitFor`.

**Why:** Testing Library already wraps those in `act`. A second wrapper does nothing but hide the `act` warnings that point at a real missing wait.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  });
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

Good:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', () => {
  render(<OrderForm />);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved')).toBeInTheDocument();
});
```

#### `testing-library/no-wait-for-multiple-assertions`

A `waitFor` callback asserts on each value once.

**Why:** `waitFor` retries the whole callback until it stops throwing, so a second assertion on the same value only adds to the time a failure takes to report. Wait for one, then assert the rest after the wait. The rule flags repeated `expect` calls on the same value only.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    expect(screen.getByRole('status')).toBeVisible();
  });
});
```

Good:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
  expect(screen.getByRole('status')).toBeVisible();
});
```

#### `testing-library/no-wait-for-side-effects`

A `waitFor` callback has no side effects such as `fireEvent` or `render`.

**Why:** `waitFor` may run the callback many times, so a click inside it can fire many times. Do the action first, then wait for its result.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  await waitFor(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });
});
```

Good:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('saves the order', async () => {
  render(<OrderForm />);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
});
```

#### `testing-library/no-wait-for-snapshot`

No snapshot assertions inside `waitFor`.

**Why:** A snapshot that does not match yet is written as a new snapshot or fails at once, so retrying it in `waitFor` never waits for the right state. Wait for the state first, then take the snapshot.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('renders the saved form', async () => {
  const { asFragment } = render(<OrderForm />);
  await waitFor(() => expect(asFragment()).toMatchSnapshot());
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('renders the saved form', async () => {
  const { asFragment } = render(<OrderForm />);
  await screen.findByText('Saved');
  expect(asFragment()).toMatchSnapshot();
});
```

#### `testing-library/prefer-find-by`

`findBy*` instead of `waitFor` around a `getBy*` query.

**Why:** `findBy*` is the same wait in one call, and its error message names the query that never matched.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  const message = await waitFor(() => screen.getByText('Saved'));
  expect(message).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the saved order', async () => {
  render(<OrderForm />);
  const message = await screen.findByText('Saved');
  expect(message).toBeInTheDocument();
});
```

#### `testing-library/prefer-presence-queries`

`getBy*` to assert that an element is there, `queryBy*` to assert that it is not.

**Why:** `getBy*` throws with a clear message when the element is missing, so a presence check fails at the right line. `queryBy*` returns `null` instead of throwing, which is the only way to assert absence.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order but no error', () => {
  render(<OrderForm />);
  expect(screen.queryByText('Order 1')).toBeInTheDocument();
  expect(screen.getByRole('alert')).not.toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order but no error', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
```

#### `testing-library/prefer-query-by-disappearance`

`waitForElementToBeRemoved` gets a `queryBy*` callback.

**Why:** `waitForElementToBeRemoved` waits until the callback returns `null`. A `getBy*` callback throws as soon as the element is gone instead, so the wait fails at the very moment it should succeed.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('hides the spinner once loaded', async () => {
  render(<OrderForm />);
  await waitForElementToBeRemoved(() => screen.getByText('Loading'));
});
```

Good:

```tsx
import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('hides the spinner once loaded', async () => {
  render(<OrderForm />);
  await waitForElementToBeRemoved(() => screen.queryByText('Loading'));
});
```

#### `testing-library/prefer-screen-queries`

Queries go through `screen`, not through the result of `render`.

**Why:** `screen` always queries the whole document, so tests read the same everywhere and nobody has to keep the destructured queries in sync with what `render` returns.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  const { getByText } = render(<OrderForm />);
  expect(getByText('Order 1')).toBeInTheDocument();
});
```

Good:

```tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { OrderForm } from './order-form';

test('shows the order', () => {
  render(<OrderForm />);
  expect(screen.getByText('Order 1')).toBeInTheDocument();
});
```

#### `testing-library/render-result-naming-convention`

The result of `render` is destructured, or named `view` or `utils`.

**Why:** Names such as `wrapper` or `component` come from Enzyme and suggest a component instance that Testing Library does not give you.

Only in `**/*.test.tsx`.

Bad:

```tsx
import { render } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('unmounts cleanly', () => {
  const wrapper = render(<OrderForm />);
  wrapper.unmount();
});
```

Good:

```tsx
import { render } from '@testing-library/react';
import { test } from 'vitest';
import { OrderForm } from './order-form';

test('unmounts cleanly', () => {
  const { unmount } = render(<OrderForm />);
  unmount();
});
```

### Turned off

#### `testing-library/no-manual-cleanup`

Off, although the plugin's `flat/react` config turns it on.

**Why:** It assumes Testing Library cleans up after each test by itself, which is only true when the test runner exposes `afterEach` as a global (Vitest with `globals: true`). Setups that run Vitest without globals call `cleanup()` themselves, and some tests call it to unmount before they reset other state, such as mocks or a store.

## Tailwind rules

Set in `tailwind.json`, on top of `base.json` (and `react.json`) in projects on Tailwind CSS v4. The rules come from the `oxlint-tailwindcss` plugin and read your design system from the stylesheet that `settings.tailwindcss.entryPoint` names in your root config.

### Classes

#### `tailwindcss/no-conflicting-classes`

No two classes on one element that set the same CSS property, such as `flex` and `block`.

**Why:** Which one wins depends on the order in the generated stylesheet, not the order you wrote, so the element rarely looks the way the class list reads.

Bad:

```tsx
export function Badge() {
  return <span className="flex block gap-2">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="flex gap-2">New</span>;
}
```

#### `tailwindcss/no-contradicting-variants`

No variant class that repeats what the same element already sets without the variant, such as `font-bold hover:font-bold`.

**Why:** The variant does nothing, but it reads as if the style only applies on hover, which misleads the next reader.

Bad:

```tsx
export function Badge() {
  return <span className="font-bold hover:font-bold">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="font-bold">New</span>;
}
```

#### `tailwindcss/no-dark-without-light`

A `dark:` class comes with a base class for the same property, such as `bg-white dark:bg-black`.

**Why:** Without the base class, light mode shows whatever the element inherits, which is easy to miss when you build in dark mode.

Bad:

```tsx
export function Badge() {
  return <span className="dark:bg-black">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="bg-white dark:bg-black">New</span>;
}
```

#### `tailwindcss/no-duplicate-classes`

No class listed twice on one element. Auto-fixable.

**Why:** A duplicate does nothing and makes the list longer to read and harder to change.

Bad:

```tsx
export function Badge() {
  return <span className="p-4 text-sm p-4">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="p-4 text-sm">New</span>;
}
```

#### `tailwindcss/no-dynamic-classes`

No class names built at runtime, such as `` `p-${size}` ``.

**Why:** Tailwind scans the source for complete class names. A name built at runtime never appears whole, so Tailwind generates no CSS for it and the style silently disappears.

Map each value to its full class name instead.

Bad:

```tsx
export function Box({ size }: { size: 2 | 4 }) {
  return <div className={`p-${size}`}>Content</div>;
}
```

Good:

```tsx
const PADDING = { 2: 'p-2', 4: 'p-4' } as const;

export function Box({ size }: { size: 2 | 4 }) {
  return <div className={PADDING[size]}>Content</div>;
}
```

#### `tailwindcss/no-unknown-classes`

Every class exists in the design system that the entry point stylesheet defines.

**Why:** A typo or a removed token generates no CSS and no error. The rule reads your theme, so it also catches tokens that do not exist in your project.

Bad:

```tsx
export function Badge() {
  return <span className="text-brnd">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="text-brand">New</span>;
}
```

### Modern classes

#### `tailwindcss/no-deprecated-classes`

No classes that Tailwind v4 deprecated, such as `flex-grow` (now `grow`). Auto-fixable.

**Why:** Deprecated classes are removed in a later major version, and the new names are shorter.

Bad:

```tsx
export function Badge() {
  return <div className="flex flex-grow">New</div>;
}
```

Good:

```tsx
export function Badge() {
  return <div className="flex grow">New</div>;
}
```

#### `tailwindcss/enforce-canonical`

Classes use the canonical form Tailwind itself would write, such as `h-full` instead of `h-[100%]`. Auto-fixable.

**Why:** One spelling per style makes classes searchable and keeps reviews about the design, not the syntax.

Bad:

```tsx
export function Badge() {
  return <span className="h-[100%]">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="h-full">New</span>;
}
```

#### `tailwindcss/no-unnecessary-arbitrary-value`

No arbitrary value where a theme class gives the same CSS, such as `text-[var(--color-brand)]` for `text-brand`. Auto-fixable.

**Why:** An arbitrary value hides that the design system already has this step, so it drifts the moment the scale changes.

Bad:

```tsx
export function Badge() {
  return <span className="text-[var(--color-brand)]">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="text-brand">New</span>;
}
```

#### `tailwindcss/enforce-negative-arbitrary-values`

The minus sign of a negative arbitrary value goes inside the brackets: `top-[-5px]`, not `-top-[5px]`. Auto-fixable.

**Why:** One way to write it, the way Tailwind v4 documents it.

Bad:

```tsx
export function Badge() {
  return <span className="relative -top-[5px]">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="relative top-[-5px]">New</span>;
}
```

### Consistent classes

#### `tailwindcss/enforce-shorthand`

Use the shorthand when all sides or axes share a value: `p-2`, not `px-2 py-2`. Auto-fixable.

**Why:** Shorter class lists, and a later change touches one class instead of two.

Bad:

```tsx
export function Badge() {
  return <span className="px-2 py-2">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="p-2">New</span>;
}
```

#### `tailwindcss/consistent-variant-order`

Stacked variants are written in one order, such as `dark:hover:` everywhere instead of mixing it with `hover:dark:`. Auto-fixable.

**Why:** The same style written two ways looks like two different styles and defeats search.

Bad:

```tsx
export function Badge() {
  return <span className="bg-white hover:dark:bg-black">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="bg-white dark:hover:bg-black">New</span>;
}
```

#### `tailwindcss/enforce-consistent-important-position`

The important modifier goes at the end: `font-bold!`, not `!font-bold`. Auto-fixable.

**Why:** Tailwind v4 writes it as a suffix; one position keeps classes searchable.

Bad:

```tsx
export function Badge() {
  return <span className="!font-bold">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="font-bold!">New</span>;
}
```

#### `tailwindcss/enforce-consistent-variable-syntax`

CSS variables use the v4 shorthand: `bg-(--accent)`, not `bg-[var(--accent)]`. Auto-fixable.

**Why:** One way to write it, and the shorthand is the form Tailwind v4 documents.

Bad:

```tsx
export function Badge() {
  return <span className="bg-[var(--accent)]">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="bg-(--accent)">New</span>;
}
```

#### `tailwindcss/no-unnecessary-whitespace`

Classes are separated by single spaces, with none at the start or end. Auto-fixable.

**Why:** Extra spaces make diffs noisy and class lists harder to compare.

Bad:

```tsx
export function Badge() {
  return <span className=" flex  gap-2 ">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="flex gap-2">New</span>;
}
```

### Design tokens

#### `tailwindcss/no-hardcoded-colors`

No hardcoded color values in classes, such as `text-[#0055ff]`. Use a theme color.

**Why:** Colors belong in the theme, so a brand change is one edit and dark mode or contrast fixes reach every use.

Bad:

```tsx
export function Badge() {
  return <span className="text-[#ff0000]">New</span>;
}
```

Good:

```tsx
export function Badge() {
  return <span className="text-brand">New</span>;
}
```

### Turned off

#### `tailwindcss/enforce-sort-order`

Off. Sort classes with oxfmt instead.

**Why:** oxfmt's `sortTailwindcss` option sorts classes when it formats, the same way, so the lint rule would only report what the formatter fixes.

## Strict rules

Set in `strict.json`, an opt-in layer on top of `base.json` for projects that want named exports, no barrel files and kebab-case file names.

### Modules

#### `import/no-default-export`

Modules use named exports, never `export default`. Files that a tool requires to default-export, `*.config.*`, Storybook `*.stories.*` and the files in `.storybook/`, are exempt.

**Why:** A named export has one name everywhere, so search, rename and auto-import find every use. A default export is renamed by each file that imports it.

Bad:

```ts
export default function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}
```

Good:

```ts
// format-price.ts
export function formatPrice(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

// vite.config.ts
export default {
  build: { target: 'es2022' },
};
```

#### `oxc/no-barrel-file`

No barrel files: an `index.ts` that re-exports other modules with `export *`. Import from the module that defines the value.

**Why:** A barrel makes every importer load every module behind it, which slows builds, tests and dev servers, and it hides import cycles behind one path.

The rule is set with `threshold: 0`, so a single `export *` counts. It does not see named re-exports such as `export { a } from './a'`.

Bad:

```ts
// index.ts
export * from './invoices';
export * from './orders';

// invoices.ts
export interface Invoice {
  orderId: string;
}

// orders.ts
export interface Order {
  id: string;
}
```

Good:

```ts
// checkout.ts
import type { Invoice } from './invoices';
import type { Order } from './orders';

export function invoiceFor(order: Order): Invoice {
  return { orderId: order.id };
}

// invoices.ts
export interface Invoice {
  orderId: string;
}

// orders.ts
export interface Order {
  id: string;
}
```

### Files

#### `unicorn/filename-case`

File names are kebab-case: `order-summary.tsx`, not `OrderSummary.tsx`. A component keeps its PascalCase name inside the file.

**Why:** One naming style means nobody has to guess how a file is spelled, and it avoids imports that work on a case-insensitive Mac and break on Linux CI.

Bad:

```ts
export function OrderSummary(): string {
  return 'Order summary';
}
```

Good:

```ts
export function OrderSummary(): string {
  return 'Order summary';
}
```

<!-- rules:end -->

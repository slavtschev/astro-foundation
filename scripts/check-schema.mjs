// @ts-check
// Checks the Studio's content model (framework-owned). See docs/rules/editing.md, EDIT-2.
// node scripts/check-schema.mjs [studio/src/schemaTypes/index.ts] [--strict]
// With --strict, missing Studio packages are an error.
// Node.js runs the TypeScript files directly, so schema files import each other with ".ts".
import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const given = args.find((arg) => !arg.startsWith('--'));
const file = resolve(given ?? 'studio/src/schemaTypes/index.ts');
const name = relative(process.cwd(), file);

if (!given && !existsSync('studio')) {
  console.log('check-schema: no studio/ in this project, nothing to check.');
  process.exit(0);
}
if (!existsSync(file)) {
  console.error(`check-schema: ${name} not found.`);
  process.exit(1);
}

/** @type {any[]} */
let schemaTypes;
try {
  ({ schemaTypes } = await import(pathToFileURL(file).href));
} catch (error) {
  // "Cannot find package" is an npm package. "Cannot find module" is a wrong path in the schema.
  if (!/Cannot find package/.test(/** @type {Error} */ (error).message)) throw error;
  console.log('check-schema: the Studio packages are not installed, so nothing was checked.');
  console.log('Run npm install in the Studio folder first.');
  process.exit(strict ? 1 : 0);
}
if (!Array.isArray(schemaTypes)) {
  console.error(`check-schema: ${name} doesn't export a schemaTypes array.`);
  process.exit(1);
}

/** @type {string[]} */ const errors = [];
/** @type {string[]} */ const warnings = [];

/** The validation rules that count as a limit, per field type. */
const LIMITS = {
  string: ['max', 'length', 'email', 'uri'],
  text: ['max', 'length'],
  array: ['max', 'length'],
  number: ['max', 'lessThan'],
};

/** Names of the rules a validation function calls, found by running it with a recorder. @param {any} validation */
function rulesOf(validation) {
  const seen = new Set();
  /** @type {any} */
  const recorder = new Proxy(() => recorder, {
    get: (_, key) =>
      key === 'then' || typeof key === 'symbol' ? undefined : (seen.add(key), () => recorder),
  });
  for (const fn of [validation].flat()) if (typeof fn === 'function') fn(recorder, {});
  return seen;
}

/** @param {any} field @param {string} path */
function visit(field, path) {
  if (!field.description && field.hidden !== true)
    errors.push(`${path}: no help text (description)`);
  const wanted = LIMITS[/** @type {keyof typeof LIMITS} */ (field.type)];
  if (wanted && !field.options?.list?.length && field.readOnly !== true) {
    const rules = rulesOf(field.validation);
    if (!wanted.some((name) => rules.has(name)))
      errors.push(`${path}: no limit (validation: ${wanted[0]})`);
  }
  if (field.type === 'slug' && !field.options?.maxLength)
    errors.push(`${path}: no limit (options.maxLength)`);
  children(field, path);
}

/** @param {any} type @param {string} path */
function children(type, path) {
  const fields = type.fields ?? [];
  for (const field of fields) visit(field, `${path}.${field.name}`);
  for (const member of type.of ?? []) children(member, `${path}[]`);
  const plain = fields.filter(
    (/** @type {any} */ f) =>
      f.type === 'array' &&
      f.of?.every((/** @type {any} */ m) => ['string', 'number', 'image'].includes(m.type)),
  );
  if (plain.length > 1) {
    const names = plain.map((/** @type {any} */ f) => f.name).join(' and ');
    warnings.push(
      `${path}: ${names} are separate lists. If their items belong together, use one list of rows`,
    );
  }
}

for (const type of schemaTypes) children(type, type.name);
for (const line of warnings) console.log(`WARN  ${line}`);
for (const line of errors) console.log(`ERROR ${line}`);
console.log(
  `check-schema: ${schemaTypes.length} types, ${errors.length} errors, ${warnings.length} warnings`,
);
process.exit(errors.length ? 1 : 0);

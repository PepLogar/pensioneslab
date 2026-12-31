// Updates the `src/shared/settings-catalog.js:N` references of docs/modelo/ after the catalogue moves (the same rule
// as tests/adversarial-review-batch2.test.mjs, 26: one reference and one setting key in the line).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const catalog = readFileSync(new URL('src/shared/settings-catalog.js', root), 'utf8').split(/\r?\n/);
const lineOf = key => catalog.findIndex(l => l.includes(`{ key: '${key}'`)) + 1;
let fixed = 0;
for (const name of readdirSync(new URL('docs/modelo/', root))) {
  const file = new URL(`docs/modelo/${name}`, root);
  const raw = readFileSync(file, 'utf8'), eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/).map(line => {
    const refs = [...line.matchAll(/settings-catalog\.js:(\d+)/g)];
    const keys = [...line.matchAll(/`([a-zA-Z][a-zA-Z0-9]*)`/g)].map(m => m[1]).filter(k => lineOf(k) > 0);
    if (refs.length !== 1 || keys.length !== 1 || Number(refs[0][1]) === lineOf(keys[0])) return line;
    fixed++;
    return line.replace(/settings-catalog\.js:\d+/, `settings-catalog.js:${lineOf(keys[0])}`);
  });
  writeFileSync(file, lines.join(eol));
}
console.log(`referencias corregidas: ${fixed}`);

// Offline build: node src/build.mjs   (needs the "tailwindcss" package, v4)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let root;
try { root = path.dirname(require.resolve('tailwindcss/package.json')); }
catch { root = process.env.TAILWIND_DIR; }
const { compile } = await import(path.join(root, 'dist/lib.mjs'));
const here = path.dirname(new URL(import.meta.url).pathname);
const css = fs.readFileSync(path.join(here, 'input.css'), 'utf8').replace(/^@source .*$/gm, '').replace(' source(none)', '');
const compiler = await compile(css, {
  base: here,
  loadStylesheet: async () => ({ base: root, content: fs.readFileSync(path.join(root, 'index.css'), 'utf8') }),
});
const words = new Set();
for (const f of ['index.html', '404.html', 'main.js']) {
  const text = fs.readFileSync(path.join(here, '../site', f), 'utf8');
  for (const m of text.matchAll(/class(?:Name)?="([^"]*)"/g)) m[1].split(/\s+/).forEach(w => words.add(w));
  for (const m of text.matchAll(/'([a-z:-]+)'/g)) words.add(m[1]);
}
fs.writeFileSync(path.join(here, '../site/styles.css'), compiler.build([...words]));
console.log('styles.css written');

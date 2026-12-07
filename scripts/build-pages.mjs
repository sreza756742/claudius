import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const target = process.argv[2];
if (!target) throw new Error('Pass a new directory for the GitHub Pages artifact.');
const output = resolve(target);

const html = await readFile(join(source, 'index.html'), 'utf8');
if (!html.includes('<head>')) throw new Error('The homepage is missing its head element.');
const pagesHtml = html.replace('<head>', '<head>\n  <meta name="forgeweb-routing" content="fragment">');

await mkdir(output);
for (const name of ['styles.css', 'main.js', 'forms.js', 'homepage.js', 'map.js', 'receptionist.js', 'fonts', 'media', 'vendor']) {
  await cp(join(source, name), join(output, name), { recursive: true });
}
await writeFile(join(output, 'index.html'), pagesHtml);

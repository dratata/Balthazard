const { copyFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const output = join(root, 'dist');
const assets = [
  'index.html', 'app.css', 'app-ui.js', 'calculator.js', 'workspace.js',
  'sw.js', 'manifest.webmanifest', 'icon.svg',
];

mkdirSync(output, { recursive: true });
for (const asset of assets) {
  copyFileSync(join(root, asset), join(output, asset));
}

const { copyFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const output = join(root, 'dist');
const assets = [
  'index.html', 'app.css', 'app-ui.js', 'calculator.js', 'workspace.js', 'report-pdf.js',
  'sw.js', 'manifest.webmanifest', 'icon.svg',
];

mkdirSync(output, { recursive: true });
for (const asset of assets) {
  copyFileSync(join(root, asset), join(output, asset));
}

for (const asset of ['pdfmake.min.js', 'vfs_fonts.js']) {
  copyFileSync(join(root, 'node_modules', 'pdfmake', 'build', asset), join(output, asset));
}
copyFileSync(join(root, 'node_modules', 'pdfmake', 'LICENSE'), join(output, 'pdfmake-LICENSE.txt'));

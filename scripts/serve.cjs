const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const files = ['index.html', 'app.css', 'app-ui.js', 'calculator.js', 'workspace.js', 'report-pdf.js', 'pdfmake.min.js', 'vfs_fonts.js', 'sw.js', 'icon.svg', 'manifest.webmanifest'];
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const port = Number(process.env.PORT || 4173);
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!files.includes(file)) { response.writeHead(404); response.end('Not found'); return; }
  response.writeHead(200, { 'Content-Type':`${types[path.extname(file)]}; charset=utf-8`, 'Cache-Control':'no-cache' });
  const directory = ['pdfmake.min.js', 'vfs_fonts.js'].includes(file) ? path.join(root, 'node_modules', 'pdfmake', 'build') : root;
  fs.createReadStream(path.join(directory, file)).pipe(response);
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`Balthazard: http://127.0.0.1:${port}`));

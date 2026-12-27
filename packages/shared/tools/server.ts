// Small static web server for a folder (for PDF creation, browser tests and local work). It serves TypeScript files
// without types as JavaScript, so the browser tests load the modules without a build.
//   const srv = await server(folder); const url = `http://127.0.0.1:${srv.address().port}/`; … srv.close();
// Folders serve their index.html (`/stereography/`), without a trailing slash a redirect follows. Started directly it
// serves the working folder like GitHub Pages:
//   node crystallography-common/tools/server.ts [folder] [port, default 8000]
// Default folder: two levels above this file, in the shared repository that is the working folder.
//   → http://127.0.0.1:8000/stereography/, …/plane-groups/

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, extname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.pdf': 'application/pdf', '.wasm': 'application/wasm',
};

export function server(root: string, port: number = 0): Promise<import('node:http').Server> {
  root = resolve(root);
  const srv = createServer(async (req, res) => {
    // invalid address (e.g. /%ZZ): 400, instead of the error ending the server
    let urlState, path_, path;
    try {
      urlState = new URL(req.url ?? '/', 'http://x'); path_ = urlState.pathname;
      path = normalize(decodeURIComponent(path_)).replace(/^([/\\])+/, '');
    } catch { res.writeHead(400).end(); return; }
    let file = resolve(root, path || 'index.html');
    // only files inside root (also no neighbouring folder with the same start of the name, such as root-private)
    const rel = relative(root, file);
    if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(file)).isDirectory()) {
        // relative links of the page need the trailing slash
        if (!path_.endsWith('/')) { res.writeHead(301, { Location: path_ + '/' + urlState.search }).end(); return; }
        file = join(file, 'index.html');
      }
      const data = await readFile(file);
      const ts = extname(file) === '.ts';
      res.writeHead(200, { 'Content-Type': ts ? MIME['.js'] : MIME[extname(file)] || 'application/octet-stream' })
        .end(ts ? stripTypeScriptTypes(data.toString('utf8')) : data);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok(srv)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
  const srv = await server(folder, Number(process.argv[3] || 8000));
  console.log(`${folder} at http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/ (stop with Ctrl+C)`);
}

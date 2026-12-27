// Kleiner statischer Webserver für einen Ordner (für PDF-Erzeugung, Browser-Tests und lokales Arbeiten).
// TypeScript-Dateien liefert er ohne Typen als JavaScript aus, so laden die Browser-Tests die Module ohne Build.
//   const srv = await server(ordner); const url = `http://127.0.0.1:${srv.address().port}/`; … srv.close();
// Ordner liefern ihre index.html aus (`/stereography/`), ohne Schrägstrich am Ende wird umgeleitet.
// Direkt gestartet bedient er den Arbeitsordner wie GitHub Pages:
//   node crystallography-common/tools/server.ts [ordner] [port, Standard 8000]
// Standardordner: zwei Ebenen über dieser Datei, in common also der Arbeitsordner.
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
    // ungültige Adresse (z. B. /%ZZ): 400, statt dass der Fehler den Server beendet
    let urlState, path_, path;
    try {
      urlState = new URL(req.url ?? '/', 'http://x'); path_ = urlState.pathname;
      path = normalize(decodeURIComponent(path_)).replace(/^([/\\])+/, '');
    } catch { res.writeHead(400).end(); return; }
    let file = resolve(root, path || 'index.html');
    // nur Dateien innerhalb von root (auch kein Nachbarordner mit gleichem Namensanfang wie root-privat)
    const rel = relative(root, file);
    if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(file)).isDirectory()) {
        // relative Links der Seite brauchen den Schrägstrich am Ende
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
  console.log(`${folder} unter http://127.0.0.1:${(srv.address() as import('node:net').AddressInfo).port}/ (Ende mit Ctrl+C)`);
}

// Statischer Server: liefert Dateien aus dem Ordner, aber nichts ausserhalb (auch keinen Nachbarordner).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { server } from '../tools/server.ts';

// Rohe Anfrage (fetch würde ../ in der Adresse selbst auflösen)
const fetch_ = (port: number, path_: string, withHeader: boolean = false): Promise<{ status?: number, body: string, location?: string }> => new Promise((ok, error) => {
  const req = request({ host: '127.0.0.1', port, path: path_ }, (res) => {
    let body = '';
    res.on('data', (d) => { body += d; });
    res.on('end', () => ok(withHeader ? { status: res.statusCode, body, location: res.headers.location } : { status: res.statusCode, body }));
  });
  req.on('error', error);
  req.end();
});

test('Server: Dateien im Ordner ja, ausserhalb und im Nachbarordner nein', async () => {
  const basis = mkdtempSync(join(tmpdir(), 'srv-'));
  const app = join(basis, 'app'), private_ = join(basis, 'app-privat');
  mkdirSync(app); mkdirSync(private_);
  writeFileSync(join(app, 'index.html'), 'start');
  writeFileSync(join(private_, 'secret.txt'), 'secret');
  writeFileSync(join(basis, 'outside.txt'), 'outside');
  const srv = await server(app);
  const port = (srv.address() as import('node:net').AddressInfo).port;
  try {
    assert.deepEqual(await fetch_(port, '/'), { status: 200, body: 'start' });
    for (const p of ['/%5c../app-privat/geheim.txt', '/../app-privat/geheim.txt', '/..%2fapp-privat/geheim.txt', '/%5c../aussen.txt', '/..%2f..%2fetc/passwd']) {
      const r = await fetch_(port, p);
      assert.notEqual(r.status, 200, p);
      assert.ok(!['secret', 'outside'].includes(r.body), p);
    }
  } finally {
    srv.close();
    rmSync(basis, { recursive: true, force: true });
  }
});

test('Server: Ordner liefern index.html, ohne Schrägstrich Umleitung', async () => {
  const basis = mkdtempSync(join(tmpdir(), 'srv-'));
  mkdirSync(join(basis, 'app'));
  writeFileSync(join(basis, 'index.html'), 'roof');
  writeFileSync(join(basis, 'app', 'index.html'), 'app');
  const srv = await server(basis);
  const port = (srv.address() as import('node:net').AddressInfo).port;
  try {
    assert.deepEqual(await fetch_(port, '/'), { status: 200, body: 'roof' });
    assert.deepEqual(await fetch_(port, '/app/'), { status: 200, body: 'app' });
    assert.equal((await fetch_(port, '/app', true)).location, '/app/');
    const around = await fetch_(port, '/app?sw=1&blick=2', true);
    assert.equal(around.status, 301);
    assert.equal(around.location, '/app/?sw=1&blick=2');
    assert.equal((await fetch_(port, '/fehlt/')).status, 404);
  } finally {
    srv.close();
    rmSync(basis, { recursive: true, force: true });
  }
});

test('Server: ungültig kodierte Adresse ergibt 400, der Server läuft weiter (#62)', async () => {
  const basis = mkdtempSync(join(tmpdir(), 'srv-'));
  writeFileSync(join(basis, 'index.html'), 'start');
  const srv = await server(basis);
  const port = (srv.address() as import('node:net').AddressInfo).port;
  try {
    for (const p of ['/%ZZ', '/%E0%A4%A', '/app/%']) assert.equal((await fetch_(port, p)).status, 400, p);
    assert.deepEqual(await fetch_(port, '/'), { status: 200, body: 'start' });
  } finally {
    srv.close();
    rmSync(basis, { recursive: true, force: true });
  }
});

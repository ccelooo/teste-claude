'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer } = require('../server.js');
const Catalog = require('../js/catalog.js');

test('reservas pela API', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cine-'));
  const server = createServer({ dataFile: path.join(dir, 'bookings.json') });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const session = Catalog.sessionsFor(new Date().toISOString().slice(0, 10))[0];
  const taken = new Set(Catalog.demoOccupied(session.id));
  const seat = Catalog.SEATS.find((s) => !taken.has(s.id));
  const post = (body) => fetch(base + '/api/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const good = { sessionId: session.id, seatId: seat.id, name: 'Pessoa Teste', contact: 'teste@example.com' };

  const first = await post(good);
  assert.strictEqual(first.status, 201);
  assert.match((await first.json()).code, /^[0-9A-F]{6}$/);
  assert.strictEqual((await post(good)).status, 409, 'mesma poltrona duas vezes');
  assert.strictEqual((await post({ ...good, seatId: 'Z99' })).status, 400);
  assert.strictEqual((await post({ ...good, name: '' })).status, 400);
  assert.strictEqual((await post({ ...good, sessionId: 'x' })).status, 400);
  assert.strictEqual((await post({ ...good, name: 'a'.repeat(9000) })).status, 413);

  const seats = await (await fetch(`${base}/api/sessions/${session.id}/seats`)).text();
  assert.ok(seats.includes(`"${seat.id}"`));
  assert.ok(!seats.includes('Pessoa'), 'API não pode vazar nomes');

  for (const url of ['/data/bookings.json', '/server.js', '/js/%2e%2e/server.js', '/..%2fpackage.json']) {
    assert.strictEqual((await fetch(base + url)).status, 404, url);
  }
  assert.strictEqual((await fetch(base + '/js/a%00.js')).status, 400, 'byte nulo não derruba o servidor');
  assert.strictEqual((await fetch(base + '/')).status, 200);
});

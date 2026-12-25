/* Servidor do Cine Aurora (back end). Sem dependências: rode com
     node server.js
   e abra http://localhost:3000 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Catalog = require('./js/catalog.js');

const ROOT = __dirname;
const PUBLIC_DIRS = ['css', 'js', 'vendor'];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const MAX_BODY = 4096;

const today = () => new Date().toISOString().slice(0, 10);

function createServer({ dataFile = path.join(ROOT, 'data', 'bookings.json') } = {}) {
  let bookings = [];
  try {
    bookings = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err; // arquivo corrompido: não sobrescrever reservas
  }

  function save() {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile + '.tmp', JSON.stringify(bookings, null, 2));
    fs.renameSync(dataFile + '.tmp', dataFile);
  }

  // Só devolve o número das poltronas, nunca nome ou contato de ninguém.
  const occupiedFor = (sessionId) => [...new Set([
    ...Catalog.demoOccupied(sessionId),
    ...bookings.filter((b) => b.sessionId === sessionId).map((b) => b.seatId),
  ])];

  function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  }

  function readJson(req, res, done) {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        if (!res.headersSent) send(res, 413, { error: 'Pedido grande demais.' });
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (res.headersSent) return;
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { body = null; }
      if (!body || typeof body !== 'object') return send(res, 400, { error: 'Dados inválidos.' });
      done(body);
    });
  }

  function book(body, res) {
    const session = Catalog.findSession(String(body.sessionId), today());
    const seat = Catalog.SEAT_BY_ID.get(String(body.seatId));
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
    if (!session) return send(res, 400, { error: 'Sessão não encontrada. Atualize a página.' });
    if (!seat) return send(res, 400, { error: 'Poltrona não existe.' });
    if (name.length < 2 || name.length > 80) return send(res, 400, { error: 'Escreva seu nome.' });
    if (contact.length < 8 || contact.length > 80) return send(res, 400, { error: 'Escreva um WhatsApp ou e-mail.' });
    // Verificar e gravar sem pausa no meio: duas pessoas não levam a mesma poltrona.
    if (occupiedFor(session.id).includes(seat.id)) {
      return send(res, 409, { error: `A poltrona ${seat.id} acabou de ser reservada. Escolha outra.` });
    }
    const booking = {
      code: crypto.randomBytes(3).toString('hex').toUpperCase(),
      sessionId: session.id, seatId: seat.id, price: seat.price,
      name, contact, createdAt: new Date().toISOString(),
    };
    bookings.push(booking);
    try { save(); } catch (err) {
      bookings.pop();
      console.error(err);
      return send(res, 500, { error: 'Não foi possível salvar a reserva. Tente de novo.' });
    }
    send(res, 201, { code: booking.code, seatId: seat.id, sessionId: session.id, price: seat.price });
  }

  function serveStatic(urlPath, res) {
    const rel = urlPath === '/' ? 'index.html' : urlPath.slice(1);
    const file = path.resolve(ROOT, rel);
    const inside = path.relative(ROOT, file);
    const allowed = inside === 'index.html' || PUBLIC_DIRS.includes(inside.split(path.sep)[0]);
    const type = TYPES[path.extname(file)];
    if (!allowed || !type) return send(res, 404, { error: 'Não encontrado.' });
    fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, { error: 'Não encontrado.' });
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      res.end(data);
    });
  }

  return http.createServer((req, res) => {
    let url;
    try { url = decodeURIComponent(req.url.split('?')[0]); } catch { return send(res, 400, { error: 'Endereço inválido.' }); }

    if (url.includes('\0')) return send(res, 400, { error: 'Endereço inválido.' });
    if (url === '/api/health') return send(res, 200, { ok: true });
    const seats = url.match(/^\/api\/sessions\/([\w-]+)\/seats$/);
    if (seats && req.method === 'GET') {
      if (!Catalog.findSession(seats[1], today())) return send(res, 404, { error: 'Sessão não encontrada.' });
      return send(res, 200, { occupied: occupiedFor(seats[1]) });
    }
    if (url === '/api/bookings' && req.method === 'POST') {
      // Exigir JSON impede que outro site envie reservas por formulário.
      if (!String(req.headers['content-type']).startsWith('application/json')) {
        return send(res, 415, { error: 'Envie os dados em JSON.' });
      }
      return readJson(req, res, (body) => book(body, res));
    }
    if (url.startsWith('/api/')) return send(res, 404, { error: 'Não encontrado.' });
    if (req.method !== 'GET') return send(res, 405, { error: 'Método não permitido.' });
    serveStatic(url, res);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '127.0.0.1';
  createServer().listen(port, host, () => console.log(`Cine Aurora em http://localhost:${port}`));
}

module.exports = { createServer };

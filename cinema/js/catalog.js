/* Catálogo do cinema: filmes, sessões, poltronas e preços.
   Este arquivo é usado pelo site (navegador) E pelo servidor (Node),
   então preço ou poltrona só precisam ser mudados aqui. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Catalog = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FILMS = [
    { id: 'lua', title: 'A Lua de Papel', genre: 'Animação', minutes: 92, rating: 'Livre', times: ['16:00', '20:00'],
      synopsis: 'Um balão sobe atrás da lua que sumiu do céu da cidade.' },
    { id: 'mare', title: 'Maré de Outubro', genre: 'Drama', minutes: 108, rating: '12 anos', times: ['18:30'],
      synopsis: 'O último faroleiro espera um barco que prometeu voltar.' },
    { id: 'neon', title: 'Última Saída Neon', genre: 'Suspense', minutes: 101, rating: '14 anos', times: ['21:45'],
      synopsis: 'Uma noite, uma estrada e uma cidade que não apaga.' },
  ];

  // Preços em centavos (evita erro de arredondamento).
  const ZONES = {
    frente: { name: 'Frente', price: 2400, people: 1 },
    centro: { name: 'Centro', price: 3600, people: 1 },
    fundo: { name: 'Fundo', price: 3200, people: 1 },
    vip: { name: 'VIP reclinável', price: 5800, people: 1 },
    casal: { name: 'Namoradeira', price: 9600, people: 2 },
  };

  const ROWS = 'ABCDEFGHIJKL'.split('');
  const ROW_ZONE = { A: 'frente', B: 'frente', C: 'frente', D: 'centro', E: 'centro', F: 'centro',
    G: 'centro', H: 'centro', I: 'fundo', J: 'fundo', K: 'vip', L: 'casal' };

  const FIRST_ROW_Z = 7;   // distância da fileira A até a tela (metros)
  const ROW_GAP = 1.25;    // distância entre fileiras
  const ROW_RISE = 0.36;   // altura de cada degrau
  const CENTER_HALF = 4.32;
  const AISLE = 1.2;

  function buildSeats() {
    const seats = [];
    ROWS.forEach((row, rowIndex) => {
      const zone = ROW_ZONE[row];
      const layout = zone === 'casal' ? { side: 1, center: 5 }
        : zone === 'vip' ? { side: 2, center: 8 }
          : { side: 3, center: 12 };
      const centerWidth = (CENTER_HALF * 2) / layout.center;
      const sideWidth = 2.16 / layout.side;
      const xs = [];
      const sideStart = -CENTER_HALF - AISLE - 2.16;
      for (let i = 0; i < layout.side; i++) xs.push([sideStart + sideWidth * (i + 0.5), sideWidth]);
      for (let i = 0; i < layout.center; i++) xs.push([-CENTER_HALF + centerWidth * (i + 0.5), centerWidth]);
      for (let i = 0; i < layout.side; i++) xs.push([CENTER_HALF + AISLE + sideWidth * (i + 0.5), sideWidth]);
      xs.forEach(([x, width], i) => {
        seats.push({
          id: row + (i + 1), row, number: i + 1, rowIndex, zone, width,
          x: Math.round(x * 1000) / 1000,
          y: rowIndex * ROW_RISE,
          z: FIRST_ROW_Z + rowIndex * ROW_GAP,
          price: ZONES[zone].price,
          people: ZONES[zone].people,
        });
      });
    });
    return seats;
  }

  const SEATS = buildSeats();
  const SEAT_BY_ID = new Map(SEATS.map((s) => [s.id, s]));

  function addDays(iso, days) {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function sessionId(date, filmId, time) { return `${date}_${filmId}_${time.replace(':', 'h')}`; }

  function sessionsFor(todayIso) {
    const list = [];
    [0, 1].forEach((offset) => {
      const date = addDays(todayIso, offset);
      FILMS.forEach((film) => film.times.forEach((time) => {
        list.push({ id: sessionId(date, film.id, time), date, time, filmId: film.id });
      }));
    });
    return list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  // Aceita sessões de ontem até depois de amanhã (folga para fuso horário).
  function findSession(id, todayIso) {
    for (let offset = -1; offset <= 1; offset++) {
      const hit = sessionsFor(addDays(todayIso, offset)).find((s) => s.id === id);
      if (hit) return hit;
    }
    return null;
  }

  // Poltronas "já vendidas" de DEMONSTRAÇÃO (sempre as mesmas para a mesma sessão).
  function demoOccupied(id) {
    let h = 2166136261;
    for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const taken = [];
    SEATS.forEach((seat) => {
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      const center = 1 - Math.min(1, Math.hypot(seat.x / 8, (seat.rowIndex - 6) / 7));
      if ((h % 1000) / 1000 < 0.07 + center * 0.3) taken.push(seat.id);
    });
    return taken;
  }

  return { FILMS, ZONES, ROWS, SEATS, SEAT_BY_ID, FIRST_ROW_Z, ROW_GAP, ROW_RISE,
    addDays, sessionsFor, findSession, demoOccupied };
});

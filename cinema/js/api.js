/* Conversa com o servidor. Sem servidor (ex.: GitHub Pages), o site entra em
   modo demonstração e guarda as reservas só neste navegador. */
(function () {
  'use strict';
  const KEY = 'cineaurora.bookings';
  let online = false;
  let memory = [];

  const readLocal = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch { return memory; }
  };
  const writeLocal = (list) => {
    memory = list;
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* sem armazenamento */ }
  };

  async function init() {
    if (!location.protocol.startsWith('http')) return false;
    try {
      const res = await fetch('api/health', { signal: AbortSignal.timeout(2500) });
      online = res.ok && (await res.json()).ok === true;
    } catch { online = false; }
    return online;
  }

  async function occupied(sessionId) {
    if (online) {
      const res = await fetch(`api/sessions/${sessionId}/seats`);
      if (!res.ok) throw new Error('Não foi possível carregar as poltronas.');
      return (await res.json()).occupied;
    }
    return [...Catalog.demoOccupied(sessionId),
      ...readLocal().filter((b) => b.sessionId === sessionId).map((b) => b.seatId)];
  }

  async function book({ sessionId, seatId, name, contact }) {
    if (online) {
      let res;
      try {
        res = await fetch('api/bookings', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, seatId, name, contact }),
        });
      } catch { throw new Error('Sem conexão com o cinema. Tente de novo.'); }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não foi possível reservar. Tente de novo.');
      return data;
    }
    if ((await occupied(sessionId)).includes(seatId)) {
      throw new Error(`A poltrona ${seatId} já está reservada. Escolha outra.`);
    }
    const code = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, '0');
    writeLocal([...readLocal(), { sessionId, seatId, code }]); // não guarda nome nem contato
    return { code, seatId, sessionId };
  }

  window.Api = { init, occupied, book, isOnline: () => online };
})();

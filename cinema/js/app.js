/* Câmera, cliques, ingresso, programação e reserva. */
(function () {
  'use strict';
  const T = THREE;
  const $ = (sel) => document.querySelector(sel);
  const canvas = $('#stage');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const DEG = 180 / Math.PI;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    $('#loading').textContent = 'Este aparelho não consegue mostrar a sala em 3D. Tente outro navegador.';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const camera = new T.PerspectiveCamera(55, 1, 0.08, 90);

  /* ---------- estado ---------- */
  const localToday = () => {
    const d = new Date();
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const sessions = Catalog.sessionsFor(localToday());
  const nowTime = new Date().toTimeString().slice(0, 5);
  let session = sessions.find((s) => s.date > localToday() || s.time > nowTime) || sessions[0];
  const filmOf = (s) => Catalog.FILMS.find((f) => f.id === s.filmId);
  const dateLabel = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

  let world;
  let view = 'overview'; // overview | flying | seated
  let selected = null;
  let hovered = null;
  let curtainTarget = 0;
  let curtain = 0;
  let house = 1;
  let closeup = false;
  let flight = null;
  const look = { yaw: 0, pitch: 0, zoom: 1, panX: 0 };
  const pos = new T.Vector3();
  const target = new T.Vector3();

  /* ---------- câmera ---------- */
  const portrait = () => innerWidth / innerHeight < 1;

  function fovFor(minHorizontal, vertical) {
    const needed = 2 * Math.atan(Math.tan(minHorizontal / 2 / DEG) / camera.aspect) * DEG;
    return Math.min(96, Math.max(vertical, needed));
  }

  const overviewPose = () => ({
    pos: new T.Vector3(0, portrait() ? 12.2 : 11, 27.6),
    target: new T.Vector3(0, portrait() ? 3 : 4.3, 9),
  });

  const eyeOf = (seat) => new T.Vector3(seat.x, seat.y + 1.34, seat.z + 0.12);

  function seatPose(seat) {
    const eye = eyeOf(seat);
    // o olhar aponta um pouco abaixo do centro da tela, como quem se recosta
    return { pos: eye, target: new T.Vector3(seat.x * 0.2, eye.y + (Cinema.SCREEN.y - eye.y) * 0.62, 0) };
  }

  function wantedFov() {
    if (view === 'seated') return closeup ? fovFor(54, 40) : fovFor(68, 68) * look.zoom;
    return fovFor(portrait() ? 50 : 56, 55) * look.zoom;
  }

  function flyTo(pose, endView) {
    const from = { pos: pos.clone(), target: target.clone() };
    const mid = from.pos.clone().lerp(pose.pos, 0.5);
    mid.y = Math.max(from.pos.y, pose.pos.y) + 0.6; // passa por cima das cabeças
    flight = { curve: new T.QuadraticBezierCurve3(from.pos, mid, pose.pos), from, pose, t: 0, endView };
    setView('flying');
  }

  function setView(next) {
    view = next;
    document.body.dataset.view = next;
    $('#panel').hidden = next !== 'overview';
    hideTag();
    updateTools();
    showHint(next === 'seated' ? 'Arraste para olhar em volta'
      : next === 'overview' ? (matchMedia('(pointer: coarse)').matches ? 'Toque numa poltrona' : 'Aponte para uma poltrona e clique') : '');
  }

  let hintTimer;
  function showHint(text) {
    const hint = $('#hint');
    clearTimeout(hintTimer);
    hint.textContent = text;
    hint.style.opacity = text ? 1 : 0;
    hintTimer = setTimeout(() => { hint.style.opacity = 0; }, 4500);
  }

  /* ---------- poltronas ---------- */
  function viewText(seat) {
    const eye = eyeOf(seat);
    const angle = Math.round(2 * Math.atan(Cinema.SCREEN.width / 2 / Math.hypot(eye.z, eye.x)) * DEG);
    const distance = angle > 70 ? 'muito perto' : angle > 50 ? 'ponto ideal' : 'tela inteira';
    const side = Math.abs(seat.x) > 4.5 ? ', de lado' : '';
    return { angle, text: `${distance[0].toUpperCase()}${distance.slice(1)}${side}` };
  }

  const seatName = (seat) => `${seat.zone === 'casal' ? 'Namoradeira' : 'Poltrona'} ${seat.id}`;

  function showPanel(seat) {
    $('#panelInfo').hidden = !seat;
    $('#sit').hidden = !seat || seat !== selected || view !== 'overview';
    if (!seat) {
      $('#panelZone').textContent = `${filmOf(session).title}, ${session.time.replace(':', 'h')}`;
      $('#panelSeat').textContent = 'Escolha seu lugar';
      return;
    }
    const v = viewText(seat);
    $('#panelZone').textContent = `${Catalog.ZONES[seat.zone].name}, fila ${seat.row}`;
    $('#panelSeat').textContent = seatName(seat);
    $('#panelPeople').textContent = seat.people === 2 ? 'Dois' : 'Um';
    $('#panelView').textContent = v.text;
    $('#panelPrice').textContent = money(seat.price);
  }

  function hideTag() {
    $('#tag').hidden = true;
    $('#leader').style.display = 'none';
  }

  function placeTag() {
    const seat = hovered || selected;
    if (view !== 'overview' || !seat || portrait()) return hideTag(); // no celular o cartão já mostra
    const p = new T.Vector3(seat.x, seat.y + 1.1, seat.z + 0.3).project(camera);
    if (p.z > 1) return hideTag();
    const x = (p.x + 1) / 2 * innerWidth;
    const y = (1 - p.y) / 2 * innerHeight;
    const tag = $('#tag');
    tag.hidden = false;
    tag.querySelector('strong').textContent = seat.id;
    tag.querySelector('span').textContent = `${money(seat.price)}, ${seat.people === 2 ? 'dois lugares' : 'um lugar'}`;
    const tx = Math.min(x + 44, innerWidth - tag.offsetWidth - 8);
    const ty = Math.max(y - 54, tag.offsetHeight + 8);
    tag.style.left = `${tx}px`;
    tag.style.top = `${ty}px`;
    $('#leader').style.display = 'block';
    const line = $('#leader line');
    line.setAttribute('x1', x);
    line.setAttribute('y1', y);
    line.setAttribute('x2', tx);
    line.setAttribute('y2', ty);
  }

  function fillTicket() {
    if (!selected) return;
    const film = filmOf(session);
    $('#tKicker').textContent = `${film.title}, ${selected.people === 2 ? 'vale para dois' : 'vale para um'}`;
    $('#tSeat').textContent = seatName(selected);
    $('#tZone').textContent = `${Catalog.ZONES[selected.zone].name}. A tela ocupa ${viewText(selected).angle}° do seu olhar`;
    $('#tDate').textContent = dateLabel(session.date);
    $('#tTime').textContent = session.time.replace(':', 'h');
    $('#tPrice').textContent = money(selected.price);
    $('#tRow').textContent = selected.row;
    $('#tNumber').textContent = `lugar ${selected.number}`;
  }

  function select(seat) {
    selected = seat;
    world.mark(seat);
    showPanel(seat);
    fillTicket();
  }

  function sit(seat) {
    if (!seat || world.isOccupied(seat.id)) return;
    select(seat);
    hovered = null;
    world.mark(null);
    Object.assign(look, { yaw: 0, pitch: 0, zoom: 1, panX: 0 });
    setCloseup(false);
    flyTo(seatPose(seat), 'seated');
  }

  function leaveSeat() {
    setCloseup(false);
    setCurtain(false);
    Object.assign(look, { yaw: 0, pitch: 0, zoom: 1, panX: 0 });
    flyTo(overviewPose(), 'overview');
  }

  /* ---------- cortina, zoom, som ---------- */
  let muted = false;
  function updateTools() {
    const open = curtainTarget === 1;
    $('#curtainBtn').textContent = open ? 'Fechar a cortina' : 'Abrir a cortina';
    $('#curtainBtn').setAttribute('aria-pressed', open);
    $('#closeupBtn').hidden = view !== 'seated';
    $('#closeupBtn').textContent = closeup ? 'Voltar ao normal' : 'Ver de perto';
    $('#closeupBtn').setAttribute('aria-pressed', closeup);
    $('#soundBtn').hidden = !open;
    $('#soundBtn').textContent = muted ? 'Ligar o som' : 'Desligar o som';
    $('#soundBtn').setAttribute('aria-pressed', muted);
    document.body.classList.toggle('watching', open);
  }

  function setCurtain(open) {
    if (open === (curtainTarget === 1)) return;
    curtainTarget = open ? 1 : 0;
    if (open) Film.start();
    updateTools();
  }

  function setCloseup(on) {
    closeup = on;
    document.body.classList.toggle('closeup', on);
    if (on) { look.yaw = 0; look.pitch = 0; }
    updateTools();
  }

  /* ---------- sessões e poltronas ocupadas ---------- */
  let loadToken = 0;
  async function loadSession(next) {
    session = next;
    const token = ++loadToken;
    Film.setFilm(session.filmId);
    if (curtainTarget) Film.start();
    $('#sessionLabel').textContent = `${filmOf(session).title}, ${dateLabel(session.date)} às ${session.time.replace(':', 'h')}`;
    let occupied;
    try { occupied = await Api.occupied(session.id); } catch (err) {
      showHint(err.message);
      occupied = [];
    }
    if (token !== loadToken) return;
    world.setOccupied(occupied);
    if (selected && world.isOccupied(selected.id)) {
      if (view !== 'overview') leaveSeat();
      select(null);
    } else select(selected);
    if (view === 'seated') world.mark(null);
    renderSessions();
    renderMap();
  }

  function renderSessions() {
    const list = $('#sessions');
    list.textContent = '';
    let date = '';
    sessions.forEach((s) => {
      const film = filmOf(s);
      const li = document.createElement('li');
      if (s.date !== date) {
        const h = document.createElement('h3');
        h.textContent = `${date ? 'Amanhã' : 'Hoje'}, ${dateLabel(s.date)}`;
        li.append(h);
        date = s.date;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-current', s.id === session.id);
      button.innerHTML = `<span>${film.title}<small>${film.genre}, ${film.minutes} min, ${film.rating}. ${film.synopsis}</small></span><time>${s.time.replace(':', 'h')}</time>`;
      button.addEventListener('click', () => { $('#program').close(); loadSession(s); });
      li.append(button);
      list.append(li);
    });
  }

  function renderMap() {
    const map = $('#seatMap');
    map.textContent = '';
    Catalog.ROWS.forEach((row) => {
      const line = document.createElement('div');
      line.className = 'maprow';
      const label = document.createElement('b');
      label.textContent = row;
      line.append(label);
      let previous = null;
      Catalog.SEATS.filter((s) => s.row === row).forEach((seat) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = seat.number;
        b.className = seat.zone;
        if (previous && seat.x - previous.x > (seat.width + previous.width) / 2 + 0.5) b.classList.add('gap');
        previous = seat;
        b.disabled = world.isOccupied(seat.id);
        b.setAttribute('aria-label', `${seatName(seat)}, ${money(seat.price)}${b.disabled ? ', ocupada' : ''}`);
        b.addEventListener('click', () => { $('#map').close(); setCurtain(false); sit(seat); });
        line.append(b);
      });
      map.append(line);
    });
  }

  /* ---------- reserva ---------- */
  function openBooking() {
    const form = $('#bForm');
    $('#bError').textContent = '';
    $('#bTitle').textContent = 'Reservar';
    form.hidden = !selected;
    $('#bSummary').textContent = selected
      ? `${seatName(selected)}, ${filmOf(session).title}, ${dateLabel(session.date)} às ${session.time.replace(':', 'h')}. ${money(selected.price)}.`
      : 'Escolha uma poltrona primeiro: toque na sala ou abra o menu Poltronas.';
    $('#bNote').textContent = Api.isOnline()
      ? 'Nenhum pagamento é feito pelo site.'
      : 'Modo demonstração: a reserva fica só neste aparelho e nenhum pagamento é feito.';
  }

  $('#bForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.elements.name.value.trim();
    const contact = form.elements.contact.value.trim();
    if (name.length < 2) { $('#bError').textContent = 'Escreva seu nome.'; return; }
    if (contact.length < 8) { $('#bError').textContent = 'Escreva um WhatsApp com DDD ou um e-mail.'; return; }
    const button = form.querySelector('button');
    const seat = selected;
    const booked = session;
    button.disabled = true;
    try {
      const result = await Api.book({ sessionId: booked.id, seatId: seat.id, name, contact });
      form.hidden = true;
      $('#bTitle').textContent = 'Poltrona reservada';
      $('#bSummary').textContent = `${seatName(seat)}, ${filmOf(booked).title}, ${dateLabel(booked.date)} às ${booked.time.replace(':', 'h')}. Seu código é ${result.code}.`;
      form.reset();
      if (view !== 'overview') leaveSeat();
      select(null);
      await loadSession(session);
    } catch (err) {
      $('#bError').textContent = err.message;
      const occupied = await Api.occupied(booked.id).catch(() => null);
      if (occupied && booked === session) { world.setOccupied(occupied); renderMap(); }
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- botões ---------- */
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open]');
    if (opener) {
      const id = opener.dataset.open;
      if (id === 'booking') openBooking();
      $('#' + id).showModal();
    }
    const closer = event.target.closest('[data-close]');
    if (closer) closer.closest('dialog').close();
    if (event.target.tagName === 'DIALOG') event.target.close();
  });
  $('#sit').addEventListener('click', () => sit(selected));
  $('#changeSeat').addEventListener('click', leaveSeat);
  $('#curtainBtn').addEventListener('click', () => setCurtain(curtainTarget !== 1));
  $('#closeupBtn').addEventListener('click', () => setCloseup(!closeup));
  $('#soundBtn').addEventListener('click', () => { muted = !muted; Film.setMuted(muted); updateTools(); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view === 'seated' && !document.querySelector('dialog[open]')) {
      if (closeup) setCloseup(false); else leaveSeat();
    }
  });

  /* ---------- mouse e toque ---------- */
  const ray = new T.Raycaster();
  const pointers = new Map();
  let dragged = 0;
  let pinch = 0;

  function seatAt(x, y) {
    ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
    const [first] = ray.intersectObject(world.hit);
    const seat = first && Catalog.SEATS[first.instanceId];
    return seat && !world.isOccupied(seat.id) ? seat : null;
  }

  function hover(seat) {
    hovered = seat;
    canvas.classList.toggle('pointing', Boolean(seat));
    world.mark(seat || selected);
    showPanel(seat || selected);
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) dragged = 0;
    pinch = 0;
  });

  canvas.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) {
      if (view === 'overview' && world) hover(seatAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) look.zoom = T.MathUtils.clamp(look.zoom * pinch / d, 0.45, 1.2);
      pinch = d;
    } else if (view === 'seated' && !closeup) {
      look.yaw = T.MathUtils.clamp(look.yaw + dx * 0.005, -2.9, 2.9);
      look.pitch = T.MathUtils.clamp(look.pitch + dy * 0.004, -0.7, 0.8);
    } else if (view === 'overview') {
      look.panX = T.MathUtils.clamp(look.panX - dx * 0.02, -7, 7);
    }
  });

  function release(e) {
    const had = pointers.delete(e.pointerId);
    if (!had || e.type === 'pointercancel' || dragged > 10 || view !== 'overview' || pointers.size) return;
    const seat = seatAt(e.clientX, e.clientY);
    if (!seat) return;
    if (e.pointerType === 'mouse' || (selected && selected.id === seat.id)) sit(seat);
    else select(seat);
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { if (!pointers.size && view === 'overview' && world) hover(null); });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    look.zoom = T.MathUtils.clamp(look.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.2);
  }, { passive: false });

  /* ---------- laço de desenho ---------- */
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (view === 'overview') { const p = overviewPose(); pos.copy(p.pos); target.copy(p.target); }
  }

  const clock = new T.Timer();
  let time = 0;
  const forward = new T.Vector3();
  const aim = new T.Vector3();
  let lift = 0;

  function frame(stamp) {
    clock.update(stamp);
    const dt = Math.min(clock.getDelta(), 0.1);
    time += dt;
    const ease = (speed) => (reduceMotion ? 1 : 1 - Math.exp(-dt * speed));

    if (flight) {
      flight.t = reduceMotion ? 1 : Math.min(1, flight.t + dt / 2.1);
      const k = flight.t * flight.t * (3 - 2 * flight.t);
      flight.curve.getPoint(k, pos);
      target.lerpVectors(flight.from.target, flight.pose.target, k);
      if (flight.t === 1) {
        const end = flight.endView;
        flight = null;
        setView(end);
        if (end === 'overview') { showPanel(selected); world.mark(selected); }
      }
    }

    curtain += Math.sign(curtainTarget - curtain) * Math.min(Math.abs(curtainTarget - curtain), dt / (reduceMotion ? 0.01 : 2.6));
    if (!curtainTarget && curtain === 0 && Film.isPlaying()) Film.stop();
    house += ((curtainTarget ? 0 : 1) - house) * ease(1.6);
    if (Math.abs(house - (curtainTarget ? 0 : 1)) < 0.003) house = curtainTarget ? 0 : 1;

    camera.position.copy(pos);
    if (view === 'seated') {
      forward.subVectors(target, pos);
      const yaw = Math.atan2(-forward.x, -forward.z) + look.yaw;
      const pitch = Math.atan2(forward.y, Math.hypot(forward.x, forward.z)) + look.pitch;
      aim.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).add(pos);
    } else {
      if (view === 'overview') camera.position.x += look.panX;
      aim.copy(target);
      if (view === 'overview') aim.x += look.panX * 0.55;
      // no celular, sobe a sala para o cartão não cobrir a poltrona escolhida
      lift += ((view === 'overview' && selected && portrait() ? 3 : 0) - lift) * ease(5);
      aim.y -= lift;
    }
    camera.lookAt(aim);
    const fov = wantedFov();
    camera.fov += (fov - camera.fov) * ease(5);
    camera.updateProjectionMatrix();

    Film.tick(dt);
    world.update({ time, curtain, house });
    renderer.render(world.scene, camera);
    placeTag();
    requestAnimationFrame(frame);
  }

  async function start() {
    // espera a fonte para os letreiros desenhados em canvas
    await Promise.all(['400 40px "Bodoni Moda"', 'italic 400 40px "Bodoni Moda"', '600 40px "Bodoni Moda"']
      .map((f) => document.fonts.load(f))).catch(() => {});
    world = Cinema.build();
    resize();
    camera.fov = wantedFov();
    addEventListener('resize', resize);
    setView('overview');
    await Api.init();
    await loadSession(session);
    requestAnimationFrame(frame);
    $('#loading').hidden = true;
  }

  start().catch((err) => {
    console.error(err);
    $('#loading').textContent = 'Algo deu errado ao abrir a sala. Recarregue a página.';
  });
})();

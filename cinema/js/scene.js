/* A sala de cinema em 3D: paredes, tela, cortina, degraus, poltronas e luzes.
   A tela fica em z = 0 e o público olha na direção -z. */
(function () {
  'use strict';
  const T = THREE;

  const ROOM = { half: 10.2, back: 28.5, height: 13.4 };
  const SCREEN = { width: 16, height: 7, y: 5.2 };

  const VELVET = { frente: 0x8d1119, centro: 0xa3141c, fundo: 0x8d1119, vip: 0x5e0f3a, casal: 0x7a1030 };

  /* ---------- texturas desenhadas por código ---------- */
  function texture(w, h, paint, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    return t;
  }

  const carpet = () => texture(128, 128, (g, w, h) => {
    g.fillStyle = '#3a0a0f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6e1d1c';
    g.lineWidth = 3;
    for (const [x, y] of [[0, 0], [128, 0], [64, 64], [0, 128], [128, 128]]) {
      for (const r of [20, 34]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); }
    }
    g.fillStyle = '#8a6a2a';
    for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 14, (i % 2) * 64 + 28, 4, 4);
  }, 12, 20);

  const wallFabric = () => texture(128, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 16) {
      const grad = g.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, '#21070a');
      grad.addColorStop(0.5, '#4a1016');
      grad.addColorStop(1, '#21070a');
      g.fillStyle = grad;
      g.fillRect(x, 0, 16, h);
    }
  }, 2, 1);

  const frieze = (repeat) => texture(256, 64, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#e8c56a');
    base.addColorStop(0.5, '#8d6423');
    base.addColorStop(1, '#3f2a0d');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f7dd93';
    g.lineWidth = 3;
    for (let x = 32; x < w; x += 64) {
      for (let r = 8; r <= 28; r += 7) { g.beginPath(); g.arc(x, h - 8, r, Math.PI, 0); g.stroke(); }
    }
    g.fillStyle = '#2b1c08';
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 6, w, 6);
  }, repeat, 1);

  const glowTexture = () => texture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });

  const sign = (text, w, h, color, background, font) => texture(w, h, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, w, h);
    g.fillStyle = color;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
  });

  function build() {
    const scene = new T.Scene();
    scene.background = new T.Color(0x0a0405);
    scene.fog = new T.Fog(0x0a0405, 30, 62);

    const dimmables = []; // tudo que escurece quando o filme começa
    const dim = (object, prop, min) => dimmables.push({ object, prop, full: object[prop], min });

    const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);
    const std = (color, extra) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...extra });

    const gold = std(0xc99a3f, { metalness: 0.55, roughness: 0.35, emissive: 0x3a2506 });
    const friezeMat = std(0xffffff, { map: frieze(10), metalness: 0.35, roughness: 0.4, emissive: 0x2a1c06 });
    const dark = std(0x150a0b);
    const fabric = std(0xffffff, { map: wallFabric(), roughness: 1 });

    /* ---------- luz ---------- */
    const hemi = new T.HemisphereLight(0xffd9a8, 0x2a0b0b, 0.95);
    scene.add(hemi);
    dim(hemi, 'intensity', 0.16);
    for (const [x, y, z, power] of [[0, 11.5, 12, 130], [-7, 8, 5, 40], [7, 8, 5, 40], [0, 11, 22, 70]]) {
      const light = new T.PointLight(0xffc27a, power, 0, 1.7);
      light.position.set(x, y, z);
      scene.add(light);
      dim(light, 'intensity', power * 0.05);
    }
    const screenLight = new T.PointLight(0x8fa8ff, 0, 0, 1.4);
    screenLight.position.set(0, 5, 3);
    scene.add(screenLight);

    /* ---------- sala ---------- */
    const floorMat = std(0xffffff, { map: carpet(), roughness: 1 });
    add(new T.PlaneGeometry(ROOM.half * 2, ROOM.back + 3), floorMat, 0, -0.02, (ROOM.back - 3) / 2)
      .rotation.x = -Math.PI / 2;

    // degraus, um por fileira
    const stepLight = new T.MeshBasicMaterial({ color: 0xffb45a });
    const dots = [];
    Catalog.ROWS.forEach((row, i) => {
      const z = Catalog.FIRST_ROW_Z + i * Catalog.ROW_GAP;
      const y = i * Catalog.ROW_RISE;
      const depth = i === Catalog.ROWS.length - 1 ? ROOM.back - z + 0.7 : Catalog.ROW_GAP;
      if (i > 0) add(box(ROOM.half * 2, y, depth), floorMat, 0, y / 2, z - 0.7 + depth / 2);
      for (const x of [-5.45, -4.4, 4.4, 5.45]) dots.push([x, y + 0.03, z - 0.66]);
    });
    const dotMesh = new T.InstancedMesh(box(0.09, 0.035, 0.05), stepLight, dots.length);
    const m = new T.Matrix4();
    dots.forEach((p, i) => dotMesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])));
    scene.add(dotMesh);

    // paredes, teto e fundo
    for (const side of [-1, 1]) {
      const wall = add(new T.PlaneGeometry(ROOM.back + 3, ROOM.height), fabric,
        side * ROOM.half, ROOM.height / 2, (ROOM.back - 3) / 2);
      wall.rotation.y = -side * Math.PI / 2;
    }
    const backWall = add(new T.PlaneGeometry(ROOM.half * 2, ROOM.height), fabric, 0, ROOM.height / 2, ROOM.back);
    backWall.rotation.y = Math.PI;
    add(new T.PlaneGeometry(ROOM.half * 2, ROOM.height), dark, 0, ROOM.height / 2, -3);
    add(new T.PlaneGeometry(ROOM.half * 2, ROOM.back + 3), std(0x14080a), 0, ROOM.height, (ROOM.back - 3) / 2)
      .rotation.x = Math.PI / 2;

    const glowMap = glowTexture();
    const glows = [];
    const glow = (x, y, z, size, color, opacity = 0.8) => {
      const sprite = new T.Sprite(new T.SpriteMaterial({
        map: glowMap, color, opacity, blending: T.AdditiveBlending, depthWrite: false, transparent: true,
      }));
      sprite.position.set(x, y, z);
      sprite.scale.setScalar(size);
      scene.add(sprite);
      glows.push(sprite);
      dim(sprite.material, 'opacity', opacity * 0.12);
      return sprite;
    };

    // teto art déco: molduras douradas com estrelas
    for (let k = 0; k < 4; k++) {
      const z = 3 + k * 6.6;
      add(box(ROOM.half * 2, 0.35, 0.5), friezeMat, 0, ROOM.height - 0.18, z);
      for (let x = -8; x <= 8; x += 2) glow(x, ROOM.height - 0.45, z, 0.55, 0xffe3b0, 0.8);
    }
    // sancas de luz nas laterais do teto
    const cove = new T.MeshBasicMaterial({ color: 0xffb65c });
    dim(cove, 'color', new T.Color(0x3a1d08));
    for (const side of [-1, 1]) add(box(0.08, 0.08, ROOM.back + 2), cove, side * (ROOM.half - 0.55), 11.9, (ROOM.back - 3) / 2);

    // colunas, frisos e arandelas nas paredes
    const lampMat = new T.MeshBasicMaterial({ color: 0xfff0d0 });
    dim(lampMat, 'color', new T.Color(0x3b2a18));
    for (const side of [-1, 1]) {
      const x = side * (ROOM.half - 0.14);
      for (let z = 3; z <= 27; z += 4) {
        add(box(0.28, ROOM.height, 0.55), dark, x, ROOM.height / 2, z);
        for (const dz of [-0.2, 0, 0.2]) add(box(0.06, ROOM.height - 2, 0.05), gold, x - side * 0.16, ROOM.height / 2, z + dz);
      }
      for (const y of [3.4, 8.8, 11.6]) {
        add(box(0.16, 0.42, ROOM.back + 2), friezeMat, x, y, (ROOM.back - 3) / 2);
      }
      for (let z = 5; z <= 25; z += 4) {
        for (const y of [5.4, 10]) {
          const fan = add(new T.CircleGeometry(0.36, 24, 0, Math.PI), gold, x - side * 0.02, y - 0.1, z);
          fan.rotation.set(0, -side * Math.PI / 2, Math.PI);
          add(new T.SphereGeometry(0.08, 12, 8), lampMat, x - side * 0.18, y + 0.05, z);
          glow(x - side * 0.35, y + 0.2, z, 1.25, 0xffa64d, 0.7);
        }
      }
    }

    // placas de saída (continuam acesas durante o filme)
    const exitMat = new T.MeshBasicMaterial({ map: sign('SAÍDA', 256, 96, '#eaffea', '#0c7a3a', '600 52px sans-serif') });
    for (const side of [-1, 1]) {
      const x = side * (ROOM.half - 0.32);
      add(box(0.12, 2.6, 1.4), dark, x, 1.3, 4).material = std(0x241012);
      add(new T.PlaneGeometry(0.9, 0.34), exitMat, x - side * 0.08, 2.95, 4).rotation.y = -side * Math.PI / 2;
    }

    // cabine de projeção
    add(box(3.4, 1.7, 0.2), gold, 0, 10, ROOM.back - 0.05);
    add(box(3, 1.35, 0.2), dark, 0, 10, ROOM.back - 0.12);
    add(new T.CircleGeometry(0.16, 20), new T.MeshBasicMaterial({ color: 0xf2f6ff }), 0, 10, ROOM.back - 0.24)
      .rotation.y = Math.PI;

    /* ---------- boca de cena, tela e cortina ---------- */
    const top = SCREEN.y + SCREEN.height / 2;
    const bottom = SCREEN.y - SCREEN.height / 2;
    [0, 1, 2].forEach((i) => { // moldura escalonada
      const half = 8.35 + i * 0.42;
      const height = top + 0.75 + i * 0.42;
      const z = 0.95 - i * 0.28;
      const mat = i === 1 ? friezeMat : gold;
      for (const side of [-1, 1]) add(box(0.3, height, 0.3), mat, side * half, height / 2, z);
      add(box(half * 2 + 0.3, 0.3, 0.3), mat, 0, height, z);
    });
    for (let k = -5; k <= 5; k++) { // leque déco no alto
      const ray = add(box(0.09, 1.7 - Math.abs(k) * 0.16, 0.08), gold, 0, 0, 0.6);
      const a = k * 0.21;
      ray.position.set(Math.sin(a) * 1.35, top + 1.6 + Math.cos(a) * 0.95, 0.6);
      ray.rotation.z = -a;
    }
    const marquee = new T.MeshBasicMaterial({
      map: sign('Cine Aurora', 640, 128, '#ffe9ae', '#2a080b', 'italic 400 82px "Bodoni Moda", serif'),
    });
    add(box(4.9, 1.1, 0.2), gold, 0, top + 1.75, 0.95);
    add(new T.PlaneGeometry(4.6, 0.92), marquee, 0, top + 1.75, 1.07);

    const screenTexture = new T.CanvasTexture(Film.canvas);
    screenTexture.colorSpace = T.SRGBColorSpace;
    const screenMat = new T.MeshBasicMaterial({ map: screenTexture, color: 0x222222, toneMapped: false, fog: false });
    add(new T.PlaneGeometry(SCREEN.width, SCREEN.height), screenMat, 0, SCREEN.y, -0.6);
    add(box(ROOM.half * 2, bottom, 2.4), dark, 0, bottom / 2 - 0.05, -0.7);
    add(box(17, 0.22, 0.1), friezeMat, 0, bottom - 0.12, 0.53);
    for (let x = -7.5; x <= 7.5; x += 1) glow(x, bottom - 0.05, 0.75, 0.55, 0xffc46a, 0.7);

    const curtainUniforms = { uOpen: { value: 0 }, uTime: { value: 0 }, uLight: { value: 1 } };
    const curtainMaterial = (side, width, folds, valance) => new T.ShaderMaterial({
      uniforms: {
        ...curtainUniforms,
        uSide: { value: side },
        uWidth: { value: width },
        uFolds: { value: folds },
        uValance: { value: valance ? 1 : 0 },
      },
      side: T.DoubleSide,
      vertexShader: `
        uniform float uOpen, uTime, uSide, uWidth, uFolds, uValance;
        varying float vShade; varying vec3 vWorld; varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float phase = uv.x * uFolds * 6.2831853;
          float open = uOpen * (1.0 - uValance);
          float amp = 0.14 + open * 0.16;
          float sway = sin(uTime * 0.6 + uv.x * 9.0) * 0.015 * (1.0 - uv.y);
          p.z += sin(phase) * amp + sin(phase * 2.3) * 0.035 + sway;
          if (uValance < 0.5) {
            float outer = uSide * uWidth * 0.5;
            p.x = outer + (p.x - outer) * (1.0 - open * 0.86);
          } else {
            p.y += abs(sin(uv.x * 3.14159 * 9.0)) * 0.3 * (1.0 - uv.y);
          }
          vShade = cos(phase);
          vec4 world = modelMatrix * vec4(p, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        uniform float uLight, uValance;
        varying float vShade; varying vec3 vWorld; varying vec2 vUv;
        void main() {
          float spot = 1.0 - smoothstep(0.5, 8.6, length((vWorld.xy - vec2(0.0, 4.6)) * vec2(1.0, 1.25)));
          vec3 col = mix(vec3(0.09, 0.0, 0.012), vec3(0.42, 0.012, 0.025), 0.5 + 0.5 * vShade);
          col += spot * uLight * (0.5 + 0.35 * vShade) * vec3(0.85, 0.17, 0.06);
          col *= 0.35 + 0.65 * uLight;
          col *= mix(1.0, 0.72, uValance) * (0.75 + 0.25 * smoothstep(0.0, 0.35, 1.0 - vUv.y));
          if (uValance > 0.5 && vUv.y < 0.09) col = vec3(0.55, 0.36, 0.09) * (0.5 + 0.5 * uLight);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const half = 8.3;
    const curtainHeight = top + 0.55 - (bottom - 0.05);
    for (const side of [-1, 1]) {
      const geo = new T.PlaneGeometry(half, curtainHeight, 200, 1);
      add(geo, curtainMaterial(side, half, 11, false), side * (half / 2 - 0.02), bottom - 0.05 + curtainHeight / 2,
        0.2 + side * 0.01).frustumCulled = false;
    }
    add(new T.PlaneGeometry(half * 2, 1.35, 320, 6), curtainMaterial(0, half * 2, 26, true), 0, top + 0.05, 0.6);

    /* ---------- facho do projetor ---------- */
    const beamUniforms = { uStrength: { value: 0 }, uTime: { value: 0 }, uColor: { value: new T.Color(0x8fa8ff) } };
    const beamGeo = new T.BufferGeometry();
    {
      const a = [0, 10, ROOM.back - 0.3];
      const c = [[-8, bottom, -0.4], [8, bottom, -0.4], [8, top, -0.4], [-8, top, -0.4]];
      const pos = [];
      const fade = [];
      for (let i = 0; i < 4; i++) { pos.push(...a, ...c[i], ...c[(i + 1) % 4]); fade.push(0, 1, 1); }
      beamGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      beamGeo.setAttribute('far', new T.Float32BufferAttribute(fade, 1));
    }
    const beam = add(beamGeo, new T.ShaderMaterial({
      uniforms: beamUniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float far; varying float vFar; varying vec3 vP;
        void main() { vFar = far; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uStrength, uTime; uniform vec3 uColor; varying float vFar; varying vec3 vP;
        void main() {
          float dust = 0.75 + 0.25 * sin(vP.x * 2.1 + uTime * 1.7) * sin(vP.y * 2.7 - uTime);
          float a = uStrength * dust * smoothstep(0.02, 0.45, vFar) * (1.0 - smoothstep(0.55, 1.0, vFar)) * 0.075;
          gl_FragColor = vec4(uColor * a, 1.0);
        }`,
    }));
    beam.frustumCulled = false;
    beam.visible = false;

    /* ---------- poltronas ---------- */
    const seats = Catalog.SEATS;
    const count = seats.length;
    const rounded = (w, h, d, r, x, y, z, tilt = 0) => {
      const geo = new T.RoundedBoxGeometry(w, h, d, 3, r);
      if (tilt) geo.rotateX(tilt);
      geo.translate(x, y, z);
      return geo;
    };
    const velvetGeo = T.mergeGeometries([
      rounded(0.6, 0.66, 0.15, 0.07, 0, 0.8, 0.3, 0.1),  // encosto
      rounded(0.44, 0.2, 0.17, 0.07, 0, 1.13, 0.34, 0.1), // apoio de cabeça
      rounded(0.58, 0.14, 0.52, 0.06, 0, 0.45, 0.01),     // assento
    ]);
    const velvet = new T.InstancedMesh(velvetGeo, std(0xffffff, { roughness: 0.82 }), count);
    const armGeo = T.mergeGeometries([
      rounded(0.09, 0.08, 0.6, 0.035, 0, 0.66, 0.08),
      rounded(0.07, 0.62, 0.34, 0.03, 0, 0.31, 0.16),
    ]);
    const arms = new T.InstancedMesh(armGeo, std(0x241416, { metalness: 0.1, roughness: 0.75 }), count * 2);
    const trim = new T.InstancedMesh(box(0.56, 0.025, 0.03), gold, count);
    const plates = {};
    const dummy = new T.Object3D();
    seats.forEach((seat, i) => {
      const sx = seat.width / 0.72;
      dummy.position.set(seat.x, seat.y, seat.z);
      dummy.scale.set(sx, seat.zone === 'vip' ? 1.06 : 1, 1);
      dummy.updateMatrix();
      velvet.setMatrixAt(i, dummy.matrix);
      velvet.setColorAt(i, new T.Color(VELVET[seat.zone]));
      dummy.scale.set(1, 1, 1);
      [-1, 1].forEach((side, k) => {
        dummy.position.set(seat.x + side * (seat.width / 2 - 0.045), seat.y, seat.z);
        dummy.updateMatrix();
        arms.setMatrixAt(i * 2 + k, dummy.matrix);
      });
      trim.setMatrixAt(i, m.makeTranslation(seat.x, seat.y + 0.56, seat.z + 0.405));
      (plates[seat.number] = plates[seat.number] || []).push(seat);
    });
    scene.add(velvet, arms, trim);
    for (const [number, list] of Object.entries(plates)) {
      const mesh = new T.InstancedMesh(new T.PlaneGeometry(0.17, 0.11),
        new T.MeshBasicMaterial({ map: sign(number, 96, 64, '#241503', '#caa45a', '600 44px "Bodoni Moda", serif'), color: 0x999999 }),
        list.length);
      list.forEach((seat, i) => mesh.setMatrixAt(i, m.makeTranslation(seat.x, seat.y + 0.86, seat.z + 0.395)));
      scene.add(mesh);
    }

    // áreas de clique (invisíveis, maiores que a poltrona para facilitar o toque)
    const hit = new T.InstancedMesh(box(1, 1, 1), new T.MeshBasicMaterial({ visible: false }), count);
    seats.forEach((seat, i) => {
      dummy.position.set(seat.x, seat.y + 0.75, seat.z + 0.1);
      dummy.scale.set(seat.width * 0.98, 1, 0.7);
      dummy.updateMatrix();
      hit.setMatrixAt(i, dummy.matrix);
    });
    scene.add(hit);

    // pessoas sentadas nas poltronas vendidas (elas aparecem na sua vista)
    const personGeo = T.mergeGeometries([
      new T.SphereGeometry(0.135, 14, 10).translate(0, 1.35, 0.12),
      new T.CapsuleGeometry(0.17, 0.32, 4, 12).rotateZ(Math.PI / 2).translate(0, 0.98, 0.14),
      new T.CapsuleGeometry(0.17, 0.3, 4, 10).translate(0, 0.76, 0.14),
    ]);
    const people = new T.InstancedMesh(personGeo, std(0x2a2026, { roughness: 0.95 }), count * 2);
    people.count = 0;
    people.frustumCulled = false;
    scene.add(people);

    // destaque da poltrona apontada/escolhida
    const marker = new T.Group();
    const markerMat = new T.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false });
    const markerBody = add(velvetGeo, markerMat, 0, 0, 0, marker);
    markerBody.scale.set(1.04, 1.03, 1.04);
    const markerGlow = new T.Sprite(new T.SpriteMaterial({
      map: glowMap, color: 0xffb640, transparent: true, depthWrite: false, depthTest: false,
      blending: T.AdditiveBlending, opacity: 0.55,
    }));
    markerGlow.position.set(0, 0.9, 0.3);
    markerGlow.scale.setScalar(2);
    marker.add(markerGlow);
    marker.visible = false;
    scene.add(marker);

    let occupied = new Set();
    function setOccupied(ids) {
      occupied = new Set(ids);
      let n = 0;
      seats.forEach((seat, i) => {
        const taken = occupied.has(seat.id);
        velvet.setColorAt(i, new T.Color(taken ? 0x33151a : VELVET[seat.zone]));
        if (!taken) return;
        const offsets = seat.people === 2 ? [-0.36, 0.36] : [0];
        offsets.forEach((dx, k) => {
          const h = ((i * 37 + k * 11) % 10) / 10;
          dummy.position.set(seat.x + dx, seat.y + h * 0.05 - 0.02, seat.z);
          dummy.scale.set(0.92 + h * 0.14, 0.95 + h * 0.08, 1);
          dummy.updateMatrix();
          people.setMatrixAt(n++, dummy.matrix);
        });
      });
      people.count = n;
      people.instanceMatrix.needsUpdate = true;
      velvet.instanceColor.needsUpdate = true;
    }

    function mark(seat) {
      marker.visible = Boolean(seat);
      if (!seat) return;
      marker.position.set(seat.x, seat.y, seat.z);
      marker.scale.x = seat.width / 0.72;
      markerGlow.scale.x = 2 / marker.scale.x;
    }

    let lightLevel = -1;
    const white = new T.Color(0xffffff);
    function update({ time, curtain, house }) {
      curtainUniforms.uOpen.value = curtain;
      curtainUniforms.uTime.value = time;
      curtainUniforms.uLight.value = 0.25 + house * 0.75;
      beamUniforms.uTime.value = time;
      if (house !== lightLevel) {
        lightLevel = house;
        dimmables.forEach(({ object, prop, full, min }) => {
          if (full.isColor) object[prop] = new T.Color().copy(min).lerp(full, house);
          else object[prop] = min + (full - min) * house;
        });
      }
      const projecting = Film.isPlaying() ? curtain : 0;
      beam.visible = projecting > 0.01;
      beamUniforms.uStrength.value = projecting;
      beamUniforms.uColor.value.setHex(Film.lightColor());
      screenLight.color.setHex(Film.lightColor()).lerp(white, 0.65);
      screenLight.intensity = projecting * (38 + Math.sin(time * 9) * 3);
      screenMat.color.setScalar(Film.isPlaying() ? 0.15 + 0.85 * curtain : 0.14);
      if (Film.isPlaying()) screenTexture.needsUpdate = true;
    }

    // as cores que escurecem guardam uma cópia do valor cheio
    dimmables.forEach((d) => { if (d.full && d.full.isColor) d.full = d.full.clone(); });

    return { scene, hit, mark, setOccupied, update, isOccupied: (id) => occupied.has(id) };
  }

  window.Cinema = { build, SCREEN, ROOM };
})();

import * as THREE from 'three';

const C = {
  navy: 0x07152D, ocean: 0x0B1E3A, twilight: 0x263D66,
  silver: 0xDCE7F5, gold: 0xF5C66A, lavender: 0xB6A3E8, pink: 0xE8BBD0,
};
const rand = (a, b) => a + Math.random() * (b - a);

/* Wave function: JS and GLSL versions MUST stay identical so the boat rides the visible waves. */
export function waveHeight(x, z, t) {
  return Math.sin(x * 0.35 + t * 0.8) * 0.22
    + Math.sin(z * 0.28 + t * 0.6 + 1.3) * 0.18
    + Math.sin((x + z) * 0.6 + t * 1.1) * 0.08
    + Math.sin((x * 0.8 - z * 0.5) * 1.1 + t * 1.6) * 0.04;
}
const WAVE_GLSL = /* glsl */`
float waveH(vec2 p, float t){
  return sin(p.x*0.35 + t*0.8)*0.22
       + sin(p.y*0.28 + t*0.6 + 1.3)*0.18
       + sin((p.x+p.y)*0.6 + t*1.1)*0.08
       + sin((p.x*0.8 - p.y*0.5)*1.1 + t*1.6)*0.04;
}
float waveF(vec2 p, float t){
  return waveH(p,t) + sin(p.x*2.3 + t*1.9)*sin(p.y*2.1 - t*1.4)*0.02;
}`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function trailTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 8;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.7, 'rgba(220,231,245,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorld(canvas) {
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || window.matchMedia('(pointer: coarse)').matches
    || Math.min(window.innerWidth, window.innerHeight) < 600;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const onMotion = (e) => { reduced = e.matches; };
  motionQuery.addEventListener?.('change', onMotion);

  // Throws if WebGL is unavailable -> caller shows the CSS fallback.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(C.navy);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);

  const U = {
    uTime: { value: 0 },
    uPR: { value: pr },
    uHorizon: { value: new THREE.Color(C.twilight).lerp(new THREE.Color(C.lavender), 0.1) },
    uTop: { value: new THREE.Color(C.navy) },
    uDeep: { value: new THREE.Color(0x061428) },
    uMoonDir: { value: new THREE.Vector3(-0.5, 0.2, -1).normalize() },
    uMoonColor: { value: new THREE.Color(C.silver) },
    uLanternPos: { value: new THREE.Vector3() },
    uLanternColor: { value: new THREE.Color(C.gold) },
    uLanternI: { value: 1 },
  };

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0x7d8fc4, 1.4));
  scene.add(new THREE.HemisphereLight(0x8fa4d8, 0x0b1e3a, 0.9));
  const moonLight = new THREE.DirectionalLight(C.silver, 2.0);
  scene.add(moonLight);

  /* ---------- Sky group (follows camera) ---------- */
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false,
      uniforms: { uHorizon: U.uHorizon, uTop: U.uTop, uMoonDir: U.uMoonDir, uMoonColor: U.uMoonColor },
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */`
        uniform vec3 uHorizon, uTop, uMoonDir, uMoonColor;
        varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float t = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, pow(t, 0.45));
          float m = max(dot(d, normalize(uMoonDir)), 0.0);
          col += uMoonColor * (pow(m, 90.0)*0.35 + pow(m, 10.0)*0.07);
          float disk = smoothstep(0.9981, 0.9985, m);
          float shade = 0.9 + 0.1*sin(d.x*320.0+1.0)*sin(d.y*380.0 + d.z*60.0);
          col = mix(col, uMoonColor*shade*1.1, disk);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  skyGroup.add(sky);

  /* ---------- Stars ---------- */
  const starCount = mobile ? 380 : 950;
  {
    const pos = new Float32Array(starCount * 3);
    const size = new Float32Array(starCount);
    const phase = new Float32Array(starCount);
    const col = new Float32Array(starCount * 3);
    const tints = [C.silver, C.silver, C.silver, C.silver, C.silver, C.silver, C.silver, C.gold, C.lavender, C.pink].map((h) => new THREE.Color(h));
    for (let i = 0; i < starCount; i++) {
      const y = 0.02 + Math.random() * 0.98;
      const r2 = Math.sqrt(1 - y * y);
      const az = Math.random() < 0.75 ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95 : Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(az) * r2 * 450;
      pos[i * 3 + 1] = y * 450;
      pos[i * 3 + 2] = Math.sin(az) * r2 * 450;
      size[i] = 2.0 + Math.pow(Math.random(), 3) * 4.5;
      phase[i] = Math.random();
      const c = tints[Math.floor(Math.random() * tints.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.uTime, uPR: U.uPR },
      vertexShader: /* glsl */`
        attribute float aSize; attribute float aPhase; attribute vec3 aColor;
        uniform float uTime; uniform float uPR;
        varying vec3 vColor; varying float vTw;
        void main(){
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
          gl_PointSize = aSize * uPR;
          vTw = 0.55 + 0.45*sin(uTime*(0.8 + aPhase*0.5) + aPhase*40.0);
          vColor = aColor;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vColor; varying float vTw;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = pow(smoothstep(0.5, 0.0, d), 1.5);
          gl_FragColor = vec4(vColor, a * vTw);
          #include <colorspace_fragment>
        }`,
    }));
    stars.frustumCulled = false;
    stars.renderOrder = -5;
    skyGroup.add(stars);
  }

  /* ---------- Shooting stars ---------- */
  const trailTex = trailTexture();
  const shooters = [0, 1].map(() => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
    );
    mesh.scale.set(36, 0.7, 1);
    mesh.visible = false;
    mesh.frustumCulled = false;
    skyGroup.add(mesh);
    return { mesh, age: 0, life: 1.2, active: false };
  });
  let shooterTimer = 2.5;
  function spawnShooter() {
    const s = shooters.find((x) => !x.active);
    if (!s) return;
    const az = rand(-0.85, 0.85);
    const el = rand(0.3, 0.95);
    const R = 430;
    s.mesh.position.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, -Math.cos(az) * Math.cos(el) * R);
    s.mesh.quaternion.identity();
    s.mesh.lookAt(skyGroup.position);
    const ang = rand(0.15, 0.6);
    s.mesh.rotateZ(s.mesh.position.x > 0 ? Math.PI + ang : -ang);
    s.age = 0; s.life = rand(0.9, 1.4); s.active = true;
    s.mesh.visible = true;
  }

  /* ---------- Water ---------- */
  const seg = mobile ? 120 : 220;
  const waterGeo = new THREE.PlaneGeometry(260, 260, seg, seg);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime, uHorizon: U.uHorizon, uTop: U.uTop, uDeep: U.uDeep, uMoonDir: U.uMoonDir,
      uMoonColor: U.uMoonColor, uLanternPos: U.uLanternPos, uLanternColor: U.uLanternColor, uLanternI: U.uLanternI,
    },
    vertexShader: /* glsl */`
      uniform float uTime; varying vec3 vWorld;
      ${WAVE_GLSL}
      void main(){
        vec3 pos = position;
        pos.y += waveH(pos.xz, uTime);
        vWorld = pos;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uHorizon, uTop, uDeep, uMoonDir, uMoonColor, uLanternPos, uLanternColor;
      uniform float uLanternI;
      varying vec3 vWorld;
      ${WAVE_GLSL}
      vec3 skyCol(vec3 d){ float t = clamp(d.y, 0.0, 1.0); return mix(uHorizon, uTop, pow(t, 0.45)); }
      void main(){
        vec2 p = vWorld.xz; float e = 0.12;
        float hl = waveF(p - vec2(e,0.0), uTime);
        float hr = waveF(p + vec2(e,0.0), uTime);
        float hd = waveF(p - vec2(0.0,e), uTime);
        float hu = waveF(p + vec2(0.0,e), uTime);
        vec3 N = normalize(vec3(hl - hr, 2.0*e, hd - hu));
        vec3 V = normalize(cameraPosition - vWorld);
        float dist = length(cameraPosition - vWorld);
        N = normalize(mix(N, vec3(0.0,1.0,0.0), smoothstep(30.0, 140.0, dist)*0.8));
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        float f = 0.06 + 0.94*pow(1.0 - max(dot(N,V), 0.0), 4.0);
        vec3 col = mix(uDeep, skyCol(R), clamp(f*1.1, 0.0, 1.0));

        // lantern light pooling on the water
        vec2 dl = vWorld.xz - uLanternPos.xz;
        float pool = exp(-dot(dl,dl)*0.05) * uLanternI;
        col += uLanternColor * pool * 0.18;
        vec3 toL = normalize(uLanternPos - vWorld);
        col += uLanternColor * pow(max(dot(R, toL), 0.0), 60.0) * 0.45 * uLanternI;

        // distance fade into the horizon colour
        float fade = smoothstep(45.0, 125.0, dist);
        col = mix(col, uHorizon, fade);

        // moon glitter path
        float ms = max(dot(R, normalize(uMoonDir)), 0.0);
        col += uMoonColor * (pow(ms, 500.0)*3.0 + pow(ms, 60.0)*0.35 + pow(ms, 8.0)*0.04) * (1.0 - fade*0.6);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  water.frustumCulled = false;
  scene.add(water);

  /* ---------- Soft fog banks ---------- */
  const glowTex = glowTexture();
  const fogBanks = [];
  for (let i = 0; i < (mobile ? 4 : 7); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xaebfdc, transparent: true, opacity: rand(0.09, 0.16), depthWrite: false, fog: false,
    }));
    s.scale.set(rand(70, 110), rand(12, 20), 1);
    s.position.set(rand(-100, 100), rand(2, 5), rand(-110, -45));
    s.userData.speed = rand(0.3, 0.9) * (Math.random() < 0.5 ? -1 : 1);
    scene.add(s);
    fogBanks.push(s);
  }

  /* ---------- Floating particles ---------- */
  {
    const n = mobile ? 45 : 130;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const phase = new Float32Array(n);
    const speed = new Float32Array(n);
    const col = new Float32Array(n * 3);
    const palette = [C.gold, C.gold, C.lavender, C.pink, C.silver].map((h) => new THREE.Color(h));
    for (let i = 0; i < n; i++) {
      pos[i * 3] = rand(-14, 14);
      pos[i * 3 + 1] = rand(0.4, 7);
      pos[i * 3 + 2] = rand(-9, 8);
      size[i] = rand(1.5, 3.5);
      phase[i] = Math.random();
      speed[i] = rand(0.6, 1.5);
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    const motes = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.uTime, uPR: U.uPR },
      vertexShader: /* glsl */`
        attribute float aSize; attribute float aPhase; attribute float aSpeed; attribute vec3 aColor;
        uniform float uTime; uniform float uPR;
        varying vec3 vColor; varying float vTw;
        void main(){
          vec3 p = position;
          p.x += sin(uTime*0.25*aSpeed + aPhase*6.0)*0.9;
          p.y += sin(uTime*0.35*aSpeed + aPhase*9.0)*0.5;
          p.z += cos(uTime*0.20*aSpeed + aPhase*4.0)*0.9;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(aSize * uPR * (30.0 / -mv.z), 1.5);
          vTw = 0.4 + 0.6*sin(uTime*(0.7 + aPhase) + aPhase*30.0);
          vColor = aColor;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vColor; varying float vTw;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = pow(smoothstep(0.5, 0.0, d), 2.0);
          gl_FragColor = vec4(vColor, a * vTw * 0.9);
          #include <colorspace_fragment>
        }`,
    }));
    motes.frustumCulled = false;
    scene.add(motes);
  }

  /* ---------- Boat ---------- */
  const lanternColor = new THREE.Color(C.gold);
  const boat = new THREE.Group();
  boat.rotation.order = 'YXZ';
  scene.add(boat);

  const stdMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, side: THREE.DoubleSide });
  const wood = stdMat(0x7a4a2b);
  const woodLight = stdMat(0xa4713f);
  const woodDark = stdMat(0x432716);
  const brass = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.5, metalness: 0.6, flatShading: true });

  const hullG = new THREE.Group();
  hullG.scale.set(0.95, 1, 2.1);
  hullG.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.55, 0.8, 8, 1, true), wood));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.55, 8), woodDark);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.38;
  hullG.add(floor);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 5, 8), woodLight);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.4;
  hullG.add(rim);
  boat.add(hullG);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.09, 0.42), woodLight);
  seat.position.set(0, 0.1, -0.45);
  boat.add(seat);
  const thwart = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.3), woodLight);
  thwart.position.set(0, 0.1, 0.25);
  boat.add(thwart);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.3, 6), woodDark);
  pole.position.set(0, 0.25, 1.15);
  boat.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), woodDark);
  arm.position.set(0, 0.88, 1.38);
  boat.add(arm);

  const pivot = new THREE.Group();
  pivot.position.set(0, 0.85, 1.55);
  boat.add(pivot);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), woodDark);
  rope.position.y = -0.05;
  pivot.add(rope);

  const lanternG = new THREE.Group();
  lanternG.position.y = -0.27;
  pivot.add(lanternG);

  const coreMat = new THREE.MeshBasicMaterial({ color: lanternColor });
  lanternG.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), coreMat));
  const glassMat = new THREE.MeshBasicMaterial({ color: lanternColor, transparent: true, opacity: 0.28, depthWrite: false });
  lanternG.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), glassMat));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.19, 0.1, 6), brass);
  cap.position.y = 0.21;
  lanternG.add(cap);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.06, 6), brass);
  base.position.y = -0.19;
  lanternG.add(base);
  for (const [x, z] of [[0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.32, 0.022), brass);
    post.position.set(x, 0, z);
    lanternG.add(post);
  }

  const BASE_LIGHT = 12;
  const lanternLight = new THREE.PointLight(lanternColor, BASE_LIGHT, 0, 2);
  lanternG.add(lanternLight);
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: lanternColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9,
  }));
  glowSprite.scale.setScalar(2.2);
  lanternG.add(glowSprite);

  /* ---------- Camera views & state ---------- */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const VIEWS = {
    home: { pos: V3(0, 2.5, 9.8), look: V3(0, 1.5, 0) },
    far: { pos: V3(0, 2.4, 12.5), look: V3(0, -0.2, 0) },
    near: { pos: V3(1.4, 1.9, 6.5), look: V3(0, 0.2, 0.6) },
    lantern: { pos: V3(0.4, 1.4, 4.0), look: V3(0, 0.7, 1.4) },
  };
  let baseView = 'home';
  let view = 'home';
  let journeyActive = false;
  let journeyCb = null;
  let journeyT = 0;
  let rate = 2.0;
  let snap = true;
  let boost = 1;
  let boostT = 1;
  let aspect = 1;
  let portrait = false;
  const curPos = VIEWS.home.pos.clone();
  const curLook = VIEWS.home.look.clone();
  const tgtPos = new THREE.Vector3();
  const tgtLook = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const tmp = new THREE.Vector3();

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    aspect = w / h;
    portrait = aspect < 0.9;
    camera.aspect = aspect;
    camera.fov = portrait ? 68 : 55;
    camera.updateProjectionMatrix();
    const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect);
    const az = Math.min(0.52, hHalf * 0.72);
    const el = portrait ? 0.24 : 0.2;
    U.uMoonDir.value.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    moonLight.position.copy(U.uMoonDir.value).multiplyScalar(50);
  }
  resize();
  window.addEventListener('resize', resize);

  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });

  function setViewInternal(name, r) {
    view = name;
    rate = r;
    if (reduced) snap = true;
  }

  /* ---------- Frame update ---------- */
  let time = 0;
  function update(dt) {
    const ts = reduced ? 0.25 : 1;
    time += dt * ts;
    U.uTime.value = time;

    if (journeyCb) {
      journeyT += dt;
      if (journeyT >= (reduced ? 0.15 : 2.6)) {
        const cb = journeyCb;
        journeyCb = null;
        cb();
      }
    }

    // lantern brightness + flicker
    if (reduced) boost = boostT; else boost += (boostT - boost) * (1 - Math.exp(-2.2 * dt));
    const flicker = 1 + Math.sin(time * 7) * 0.05 + Math.sin(time * 12.3) * 0.03;
    lanternLight.intensity = BASE_LIGHT * boost * flicker;
    glowSprite.scale.setScalar(2.2 * (0.85 + 0.15 * boost) * flicker);
    U.uLanternI.value = boost * flicker;

    // pointer smoothing
    const tx = reduced ? 0 : pointer.x, ty = reduced ? 0 : pointer.y;
    const pk = 1 - Math.exp(-3 * dt);
    pointer.sx += (tx - pointer.sx) * pk;
    pointer.sy += (ty - pointer.sy) * pk;

    // boat rides the waves
    const bx = Math.sin(time * 0.2) * 0.15;
    const bz = Math.cos(time * 0.17) * 0.1;
    const hb = waveHeight(bx, bz + 2.0, time);
    const hs = waveHeight(bx, bz - 2.0, time);
    const hr = waveHeight(bx + 0.9, bz, time);
    const hl = waveHeight(bx - 0.9, bz, time);
    const hc = waveHeight(bx, bz, time);
    boat.position.set(bx, (hb + hs + hr + hl + hc) / 5 + 0.12, bz);
    boat.rotation.x = -Math.atan2(hb - hs, 4.0) * 1.5;
    boat.rotation.z = Math.atan2(hr - hl, 1.8) * 1.5 + pointer.sx * 0.03;
    boat.rotation.y = pointer.sx * 0.18 + Math.sin(time * 0.15) * 0.06;
    pivot.rotation.z = Math.sin(time * 1.3) * 0.07;
    pivot.rotation.x = Math.sin(time * 1.1 + 1.0) * 0.05;
    boat.updateMatrixWorld(true);
    lanternG.getWorldPosition(U.uLanternPos.value);

    // fog drift
    for (const s of fogBanks) {
      s.position.x += s.userData.speed * dt * ts;
      if (s.position.x > 120) s.position.x = -120;
      if (s.position.x < -120) s.position.x = 120;
    }

    // camera
    const v = VIEWS[view];
    const zoom = portrait ? 0.88 : 1;
    tgtLook.copy(v.look);
    tgtPos.copy(v.pos).sub(v.look).multiplyScalar(zoom).add(v.look);
    if (snap) {
      curPos.copy(tgtPos); curLook.copy(tgtLook); snap = false;
    } else {
      const k = 1 - Math.exp(-rate * dt);
      curPos.lerp(tgtPos, k);
      curLook.lerp(tgtLook, k);
    }
    const pf = view === 'lantern' ? 0.3 : 1;
    camera.position.set(curPos.x + pointer.sx * 0.9 * pf, curPos.y - pointer.sy * 0.3 * pf, curPos.z);
    tmp.set(curLook.x + pointer.sx * 0.25 * pf, curLook.y, curLook.z);
    camera.lookAt(tmp);

    skyGroup.position.copy(camera.position);

    // shooting stars
    if (!reduced) {
      shooterTimer -= dt;
      if (shooterTimer <= 0) {
        spawnShooter();
        shooterTimer = mobile ? rand(9, 16) : rand(5, 10);
      }
    }
    for (const s of shooters) {
      if (!s.active) continue;
      s.age += dt;
      s.mesh.translateX(220 * dt);
      s.mesh.material.opacity = Math.sin(Math.PI * Math.min(s.age / s.life, 1)) * 0.9;
      if (s.age >= s.life || reduced) { s.active = false; s.mesh.visible = false; }
    }
  }

  /* ---------- Loop ---------- */
  let raf = 0;
  let last = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  document.addEventListener('visibilitychange', onVisibility);

  /* ---------- Public API ---------- */
  return {
    /** 'home' | 'far' | 'near' */
    setView(name) {
      baseView = VIEWS[name] ? name : 'home';
      if (!journeyActive) setViewInternal(baseView, 2.0);
    },
    /** Zoom to the boat, brighten the lantern, then call cb. */
    beginJourney(cb) {
      journeyActive = true;
      journeyT = 0;
      journeyCb = cb;
      boostT = 3;
      setViewInternal('lantern', 1.5);
    },
    endJourney() {
      journeyActive = false;
      journeyCb = null;
      boostT = 1;
      setViewInternal(baseView, 2.0);
    },
    /** Live lantern colour change (hex number or CSS string). */
    setLanternColor(color) {
      lanternColor.set(color);
      coreMat.color.copy(lanternColor);
      glassMat.color.copy(lanternColor);
      lanternLight.color.copy(lanternColor);
      glowSprite.material.color.copy(lanternColor);
      U.uLanternColor.value.copy(lanternColor);
    },
    onContextLost(cb) {
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); cb(); });
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener?.('change', onMotion);
      renderer.dispose();
    },
  };
}

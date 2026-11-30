import * as THREE from 'three';
history.scrollRestoration = 'manual'; scrollTo(0, 0);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 720px)').matches;
gsap.registerPlugin(ScrollTrigger);

/* ---------- smooth scroll ---------- */
let lenis;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); lenis.scrollTo(a.getAttribute('href'), { duration: 1.6 });
  }));
}

const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- scene ---------- */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = !mobile;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x15110e, 12, 26);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 11);

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1a10, 0.9));
const key = new THREE.DirectionalLight(0xffd6a0, 2.6); key.position.set(4, 6, 6); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); scene.add(key);
const rim = new THREE.DirectionalLight(0xfff0dd, 1.2); rim.position.set(-6, 2, -4); scene.add(rim);
const ovenGlow = new THREE.PointLight(0xffd9a8, 8, 14); ovenGlow.position.set(0, -3, 3); scene.add(ovenGlow);

/* pizza: their real pizza (photo from above), cut into 8 real slices */
const root = new THREE.Group(); root.visible = false; // real photos replace the 3D pizza   // position / scroll
const pizza = new THREE.Group(); root.add(pizza);   // rotation / shape morph
const texs = ['img/pizza-top.png', 'img/pizza-top2.png'].map(u => { const t = new THREE.TextureLoader().load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const pizzaTex = texs[0]; let curTex = 0;
const topMat = new THREE.MeshStandardMaterial({ map: pizzaTex, emissive: 0xffffff, emissiveMap: pizzaTex, emissiveIntensity: .45, alphaTest: .5, roughness: .55 });
const edgeMat = new THREE.MeshBasicMaterial({ visible: false }); // no side wall: the slice is just the photographed pizza
const R = 2.1, SL = 8, slices = [];
for (let i = 0; i < SL; i++) {
  const a0 = i / SL * Math.PI * 2, da = Math.PI * 2 / SL;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .05, 24, 1, false, a0, da), [edgeMat, topMat, topMat]);
  m.castShadow = true; pizza.add(m);
  const mid = a0 + da / 2; // cylinder theta: x = sin, z = cos
  slices.push({ m, dir: new THREE.Vector3(Math.sin(mid), 0, Math.cos(mid)), lift: rnd(.6, 1.6), spin: new THREE.Vector3(rnd(-1.2, 1.2), rnd(-.8, .8), rnd(-1.2, 1.2)) });
}

/* ingredient shapes for the floating garnish around the scene */
const mozzMat = new THREE.MeshStandardMaterial({ color: 0xfbf4e6, roughness: .55 });
const mozzGeo = new THREE.SphereGeometry(0.22, 20, 14);
{ const p = mozzGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 18) * Math.cos(v.z * 15)); p.setXYZ(i, v.x, v.y, v.z); }
  mozzGeo.computeVertexNormals(); }
const leafShape = new THREE.Shape();
leafShape.moveTo(0, -0.42); leafShape.quadraticCurveTo(0.3, -0.1, 0, 0.42); leafShape.quadraticCurveTo(-0.3, -0.1, 0, -0.42);
const leafGeo = new THREE.ShapeGeometry(leafShape, 12);
const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a2c, roughness: .35, side: THREE.DoubleSide });
const tomGeo = new THREE.SphereGeometry(0.17, 18, 14);
const tomMat = new THREE.MeshStandardMaterial({ color: 0xe0901c, roughness: .25 }); // yellow datterini, like their pizza

/* the padellino pan (fades in on the third dough) */
const panMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, metalness: .85, roughness: .35, transparent: true, opacity: 0 });
const pan = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, -.12), new THREE.Vector2(2.35, -.12), new THREE.Vector2(2.42, .05), new THREE.Vector2(2.5, .32), new THREE.Vector2(2.44, .34), new THREE.Vector2(2.34, .02)], 96), panMat);
pan.position.y = -0.02; pizza.add(pan);

/* floating ingredients + flour around the scene */
const floaters = new THREE.Group(); // fake garnish removed; only the flour stays in the WebGL layer
const floatList = [];
for (let i = 0; i < (mobile ? 10 : 22); i++) {
  const kind = i % 3;
  const m = kind === 0 ? new THREE.Mesh(tomGeo, tomMat) : kind === 1 ? new THREE.Mesh(leafGeo, leafMat) : new THREE.Mesh(mozzGeo, mozzMat);
  m.scale.setScalar(kind === 1 ? rnd(.7, 1.3) : rnd(.6, 1.4));
  m.position.set(rnd(-8, 8), rnd(-6, 6), rnd(-9, 2));
  if (Math.abs(m.position.x) < 2.5 && m.position.z > -2) m.position.x += 4 * Math.sign(m.position.x || 1);
  floaters.add(m);
  floatList.push({ m, sp: rnd(.2, .6), ph: rnd(0, 6), rs: new THREE.Vector3(rnd(-.6, .6), rnd(-.6, .6), rnd(-.6, .6)) });
}
const flourGeo = new THREE.BufferGeometry();
const N = mobile ? 400 : 1200, fp = new Float32Array(N * 3);
for (let i = 0; i < N; i++) { fp[i * 3] = rnd(-12, 12); fp[i * 3 + 1] = rnd(-8, 8); fp[i * 3 + 2] = rnd(-10, 4); }
flourGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const flour = new THREE.Points(flourGeo, new THREE.PointsMaterial({ color: 0xfff3dd, size: .03, transparent: true, opacity: .45, depthWrite: false }));
scene.add(flour);

/* ---------- scroll-driven state ---------- */
const S = { x: 0, y: -0.3, z: 0, tilt: 0.95, scale: 1, explode: 0, pala: 0, pan: 0, alpha: 1, spin: 0 };
// side offset for text sections: ~half of the visible width at z=0
const sx = () => innerWidth < 720 ? 0 : Math.tan(THREE.MathUtils.degToRad(17.5)) * 11 * camera.aspect * .55;

if (!reduce) {
  // hero -> manifesto: pizza slides right and bursts open
  gsap.timeline({ scrollTrigger: { trigger: '#manifesto', start: 'top bottom', end: 'bottom bottom', scrub: 1 } })
    .to(S, { x: () => sx(), y: 0, tilt: 0.55, explode: 1, scale: .9, spin: 2.2, ease: 'none' });

  // impasti: one scrubbed, snapping timeline — tonda -> pala -> padellino (no 3D pizza any more)
  const panels = gsap.utils.toArray('.impasto-panel'), photos = gsap.utils.toArray('.imp-photo');
  gsap.set(panels, { autoAlpha: 0, y: 50 }); gsap.set(panels[0], { autoAlpha: 1, y: 0 });
  gsap.set(photos, { clipPath: 'inset(100% 0 0 0)' }); gsap.set(photos[0], { clipPath: 'inset(0% 0 0 0)' });
  const imp = gsap.timeline({ defaults: { ease: 'power2.inOut' }, scrollTrigger: {
    trigger: '#impasti', start: 'top top', end: 'bottom bottom', scrub: .6,
    snap: { snapTo: [0, .5, 1], duration: { min: .3, max: .7 }, delay: .08, ease: 'power2.inOut' } } });
  [1, 2].forEach(i => {
    const at = i - 1;
    imp.to(panels[i - 1], { autoAlpha: 0, y: -40, duration: .35 }, at + .15)
       .to(photos[i], { clipPath: 'inset(0% 0 0 0)', duration: .7 }, at + .15)
       .fromTo(photos[i].querySelector('img'), { scale: 1.35 }, { scale: 1.1, duration: .7 }, at + .15)
       .to(photos[i - 1].querySelector('img'), { scale: 1.2, duration: .7 }, at + .15)
       .to(panels[i], { autoAlpha: 1, y: 0, duration: .35 }, at + .5);
  });
  imp.to({}, { duration: .15 }, 1.85); // hold on the last dough before the pin releases

  // leave: pizza flies up out of frame
  gsap.to(S, { y: 6, alpha: 0, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: 1 } });
} else {
  document.querySelectorAll('.impasto-panel').forEach(el => { el.style.opacity = 1; el.style.visibility = 'visible'; });
}

/* mouse parallax */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });

/* ---------- render loop ---------- */
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  canvas.style.opacity = S.alpha;
  if (S.alpha < .01) return; // canvas hidden under the lower sections: skip GPU work
  const t = clock.getElapsedTime();
  mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;

  root.position.set(S.x, S.y + Math.sin(t * .8) * .06, S.z);
  root.scale.setScalar(S.scale * (mobile ? .72 : 1));
  pizza.rotation.x = S.tilt + mouse.y * .25;
  pizza.rotation.y = S.spin + t * .12 + mouse.x * .4;
  // each dough shows a different real pizza of theirs
  const want = S.pala > .5 ? 1 : 0;
  if (want !== curTex) { curTex = want; topMat.map = topMat.emissiveMap = texs[want]; topMat.needsUpdate = true; }
  panMat.opacity = S.pan; pan.visible = S.pan > .01;

  const e = S.explode;
  for (const s of slices) {
    s.m.position.copy(s.dir).multiplyScalar(e * 1.4);
    s.m.position.y = e * s.lift + Math.sin(t * 1.4 + s.lift * 5) * .06 * e;
    s.m.rotation.set(s.spin.x * e, s.spin.y * e, s.spin.z * e);
  }
  for (const f of floatList) {
    f.m.position.y += Math.sin(t * f.sp + f.ph) * .004;
    f.m.rotation.x += f.rs.x * .01; f.m.rotation.y += f.rs.y * .01;
  }
  floaters.position.y = (scrollY / innerHeight) * 1.2;
  floaters.rotation.y = mouse.x * .15;
  flour.rotation.y = t * .015; flour.position.y = (scrollY / innerHeight) * .6;

  camera.position.x = mouse.x * .6; camera.position.y = -mouse.y * .4;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
});

/* ---------- loader + hero intro ---------- */
document.querySelectorAll('.hero-title > *').forEach(el => {
  el.innerHTML = [...el.textContent].map(c => `<span class="ch">${c}</span>`).join('');
});
const n = { v: 0 }, num = document.getElementById('loaderNum'), bar = document.getElementById('loaderBar');
gsap.timeline()
  .to(n, { v: 1, duration: reduce ? .1 : 2, ease: 'power3.inOut', onUpdate: () => {
    num.style.setProperty('--fill', (100 - n.v * 100) + '%'); bar.style.transform = `scaleX(${n.v})`;
  } })
  .to('#loaderNum', { scale: 1.08, duration: .5, ease: 'power2.out' }, '-=.2')
  .to('.loader-bar, .loader-label', { opacity: 0, duration: .4 }, '<')
  .to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: reduce ? .1 : 1.3, ease: 'expo.inOut' }, '-=.1')
  .to('#loaderNum', { yPercent: -60, opacity: 0, duration: 1, ease: 'expo.in' }, '<')
  .from(S, { scale: .2, spin: -3, tilt: 1.5, duration: 2.4, ease: 'expo.out' }, '-=.7')
  .from('.hero-title .ch', { yPercent: 110, rotate: 8, opacity: 0, stagger: .035, duration: 1.1, ease: 'expo.out' }, '<.1')
  .from('.hero .kicker, .hero-sub, .hero-foot, .scroll-cue', { y: 20, opacity: 0, stagger: .1, duration: .9 }, '<.5')
  .set('#loader', { display: 'none' });
frame();

/* ---------- hero photo ---------- */
if (!reduce) {
  gsap.fromTo('.hero-bg img', { scale: 1.3 }, { scale: 1.08, duration: 3.2, ease: 'expo.out', delay: 2.4 });
  gsap.to('.hero-bg', { yPercent: 25, scale: 1.1, opacity: .3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  addEventListener('pointermove', e => gsap.to('.hero-bg img', { x: (e.clientX / innerWidth - .5) * -24, y: (e.clientY / innerHeight - .5) * -18, duration: 1.2, ease: 'power2.out', overwrite: 'auto' }));
}

/* ---------- manifesto: word-by-word reveal ---------- */
if (!reduce) {
  gsap.fromTo('.mani-photo', { clipPath: 'inset(100% 0 0 0)', rotate: 3 }, { clipPath: 'inset(0% 0 0 0)', rotate: 0, ease: 'expo.out', duration: 1.6, scrollTrigger: { trigger: '.manifesto', start: 'top 60%' } });
  gsap.fromTo('.mani-photo img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true } });
}
const big = document.querySelector('[data-words]');
big.innerHTML = big.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
if (!reduce) {
  gsap.to('.big-text .w', { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  // hero title drifts apart on scroll
  gsap.to('.hero-title', { yPercent: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- fusion horizontal scroll ---------- */
ScrollTrigger.matchMedia({
  '(min-width: 721px)': () => {
    if (reduce) return;
    const track = document.querySelector('.fusion-track');
    const dist = () => track.scrollWidth - innerWidth + document.querySelector('.fusion-head').offsetWidth + 160;
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.fusion', start: 'top top', end: () => '+=' + dist(), pin: '.fusion-pin', scrub: 1, invalidateOnRefresh: true } });
    gsap.utils.toArray('.card').forEach(c => {
      gsap.fromTo(c.querySelector('img'), { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(c, { rotate: 4, y: 80, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left 100%', end: 'left 70%', scrub: true } });
    });
  }
});

/* ---------- stack parallax ---------- */
if (!reduce && !mobile) {
  gsap.utils.toArray('.stack-img img').forEach((img, i) =>
    gsap.fromTo(img, { yPercent: -6 - i * 2 }, { yPercent: 6 + i * 2, ease: 'none', scrollTrigger: { trigger: '.stack', start: 'top bottom', end: 'bottom top', scrub: true } }));
  gsap.utils.toArray('.stack-img').forEach(el => gsap.from(el, { clipPath: 'inset(100% 0 0 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
}
if (!reduce) gsap.utils.toArray('h2').forEach(h => { if (!h.closest('.impasto-panel')) gsap.from(h, { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } }); });

/* ---------- counters ---------- */
document.querySelectorAll('[data-count]').forEach(el => {
  const end = +el.dataset.count, dec = +(el.dataset.dec || 0), o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () =>
    gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => el.textContent = o.v.toFixed(dec).replace('.', ',') }) });
});

/* ---------- menu (from the restaurant's TheFork menu, Oct 2026) ---------- */
const MENU = {
  'Antipastini': [
    ['Il nostro cacio fritto', 6, 'Provola affumicata panata nel panko, salsa alle cipolle rosse · 4 cubetti'],
    ['Crocchetta di patate', 6, 'Ripiene di provola, mayo al melograno · 2 pezzi'],
    ['Katsu sando', 7, 'Pan brioche, cotoletta di maiale nel panko, teriyaki, cavolo cappuccio, mayo giappo · 2 pezzi'],
    ['I tacos a modo nostro', 8, "Mini piadine all'olio, pollo in agrodolce, porro fritto, mayo giappo · 2 pezzi"],
    ['Gyoza alla parmigiana', 8, 'Ripieni di sugo alle melanzane, Parmigiano 40 mesi · 4 pezzi'],
    ['Crocchette di bietole e patate', 7, 'Con fonduta di Grana Padano · 2 pezzi'],
    ["Bao all'amatriciana", 5, 'Mazzancolla in tempura, cacio e pepe, emulsione al pomodoro, guanciale'],
    ['Aperitivo a Quarantotto', 12, 'Tagliere a persona: 3/4 assaggini caldi cucinati al momento (bevanda esclusa)'],
  ],
  'La tonda': [
    ['Provola e pepe', 10, 'Salsa al pomodoro, provola affumicata e pepe'],
    ['Napoli', 11, 'Pomodoro, bufala campana DOP, alici di Cetara'],
    ['Gricia e patate', 12, 'Fiordilatte, patate arrostite con guanciale e pecorino, pecorino di Farindola'],
    ['Croce e delizia', 13, 'Fiordilatte, provola affumicata, cavolo rosso, speck croccante'],
    ['Zucca e Melograno', 13, 'Fiordilatte, carpaccio di zucca, mayo al melograno, ricotta, semi di zucca'],
    ['La Signora', 14, 'Fiordilatte, bresaola, rucola, Parmigiano 40 mesi, noci, glassa balsamica'],
    ['Come un tagliolino', 14, 'Fiordilatte, pancetta arrotolata, provola, granella di ceci, peperone crusco'],
    ['Nel bosco', 14, "Fiordilatte, pioppini fritti, peperone crusco, salsiccia di maiale nero d'Abruzzo"],
    ['Fior di pera', 15, 'Fiordilatte, pera, culatello, Parmigiano 40 mesi, noci, rucola, balsamico'],
    ['J so wild', 15, 'Fiordilatte, patate al forno, marmellata di pancetta e cipolle, Pecorino Gregorio Rotolo'],
    ['Speck, Taleggio e mirtilli', 16, 'Fiordilatte, taleggio, julienne di speck, salsa ai mirtilli'],
    ['Cappuccetto rosa', 16, 'Provola affumicata, mortadella "Favola", crema yogurt alla barbabietola, noci'],
    ['Taurus', 17, 'Crema di zucca, tartare di Black Angus, vino cotto, ricotta affumicata al ginepro'],
    ["Tagliata anni '80", 18, 'Fiordilatte, tartare di Fassona, pesto di rucola, cremoso al parmigiano, confit'],
  ],
  'In pala': [
    ['Margherita', 8, 'Salsa al pomodoro e fiordilatte'],
    ['Margherita vegetale', 10, 'Salsa al pomodoro e mozzarella vegetale'],
    ['Bufala', 10, 'Salsa al pomodoro e bufala campana DOP'],
    ['Quattro formaggi', 10, 'Fiordilatte, Parmigiano 24 mesi, caciocavallo, gorgonzola'],
    ['Patate e salsiccia', 10, "Fiordilatte, salsiccia di maiale nero d'Abruzzo, patate al forno"],
    ['Concetto di diavola', 11, 'Pomodoro, stracciatella, ventricina, olive taggiasche'],
    ['Friarielli e salsiccia', 11, "Fiordilatte, friarielli spadellati, salsiccia di maiale nero d'Abruzzo"],
    ['Capricciosa in Abruzzo', 11, 'Pomodoro, fiordilatte, champignon, porchetta, taggiasche, peperone crusco'],
    ['Fresh', 12, 'Pomodoro, stracciatella, datterini confit, origano'],
    ["La vegetariana d'inverno", 12, 'Fiordilatte, friarielli, funghi, zucca arrostita, cipolla caramellata'],
    ['Giallo carbonara', 13, 'Mozzarella, riduzione di Parmigiano e zafferano, guanciale, pecorino di Farindola'],
    ['Veggie', 13, 'Crema di zucca, cremoso vegetale, pomodorini confit, peperone crusco, nocciole'],
    ['Sughetta', 14, 'Base rossa, mozzarella, salsiccia, patate al forno, pecorino, cipolla caramellata'],
    ['Toni', 14, 'Fiordilatte, provola affumicata, patate al forno, pancetta arrotolata'],
    ['Rustica', 16, 'Pomodoro, fiordilatte, capocollo di Martina Franca, origano'],
  ],
  'Padellini': [
    ['Margherita nel padellino', 14, 'Salsa di datterini arrostiti, stracciatella, olio al basilico'],
    ['Essenza', 15, 'Lardo di Colonnata, miele, Pecorino Gregorio Rotolo'],
    ['Nonno Giovanni', 15, 'Mortadella scottata, stracciatella, pomodorini confit, ceci tostati'],
    ['Padellino veggie', 16, 'Cremoso vegetale, cipolla caramellata, pomodorini confit, noci'],
    ['Semplice.. ma non troppo', 16, 'Stracciatella, culatello croccante, pioppini al burro, nocciole'],
    ['Love', 16, 'Tartare di Fassona, maionese al rum, cioccolato fondente'],
    ['Dicembre', 16, 'Cremoso al Parmigiano, friarielli, peperone crusco, ventricina teramana'],
    ['Porro star', 18, 'Cremoso al parmigiano, tartare di Fassona, porro fritto, polvere di caffè'],
    ['Scampo alla pizzaiola', 18, 'Ristretto di datterini, tartare di scampo, taggiasche, olio al basilico'],
    ['Ricordo di una pizzaiola', 19, 'Datterini arrostiti, tartare di Fassona, cipolla bianca, origano'],
  ],
  'Dolci': [
    ['Crumble e vaniglia', 6, 'Crumble di frolla, mousse alla vaniglia, olio EVO, sale Maldon'],
    ['Bon bon al tiramisù', 7, 'Cioccolatini al caramello con crema al tiramisù e crumble di mandorle · 3 pezzi'],
    ["Tartelletta sacher d'Abruzzo", 7, "Frolla, mousse al cacao, scrucchiata d'Abruzzo, scaglie di cioccolato"],
  ],
  'Da bere': [
    ['Lo spritz', 5, 'Charmat 100% cococciola Tenuta De Melis, Aperol'],
    ['Cacao spritz', 6, 'Cococciola, Fusetti cacao bitter'],
    ['Gin tonic Piero 58', 9, 'Abruzzo · navy strength, secco e cristallino'],
    ['Gin tonic 400 Conigli coffee', 9, 'Torino · infusione al caffè'],
    ['Opperbacco Rushtell 0,33', 4, "Notaresco · helles con grano del pastore, l'anima abruzzese"],
    ["Cerasuolo d'Abruzzo San Michele", 16, 'Centorame · dalla carta: oltre 90 etichette tra bianchi, rossi, rosati e bollicine'],
  ],
};
const PHOTO = {
  'Crocchetta di patate': 'img/p8.jpg', 'Katsu sando': 'img/p7.jpg', 'I tacos a modo nostro': 'img/p6.jpg',
  'Gyoza alla parmigiana': 'img/p9.jpg', 'Crocchette di bietole e patate': 'img/ig/crocchette.jpg', "Bao all'amatriciana": 'img/ig/bao.jpg',
  'La Signora': 'img/ig/signora.jpg', 'J so wild': 'img/ig/jsowild.jpg', 'Zucca e Melograno': 'img/ig/zucca.jpg',
  'Fresh': 'img/ig/fresh.jpg',
  'Margherita nel padellino': 'img/ig/margherita-padellino.jpg', 'Ricordo di una pizzaiola': 'img/p2.jpg', 'Crumble e vaniglia': 'img/ig/crumble.jpg',
};
const tabs = document.getElementById('tabs'), list = document.getElementById('menuList');
function showCat(cat) {
  tabs.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.cat === cat));
  list.innerHTML = MENU[cat].map(([nm, p, d]) => { const img = PHOTO[nm];
    return `<article class="dish${img ? '' : ' noimg'}">${img ? `<div class="dish-img"><img src="${img}" alt="${nm}" loading="lazy"></div>` : ''}<h3>${nm}</h3><span class="price">${p}€</span><p>${d}</p></article>`; }).join('');
  if (!reduce) gsap.from(list.children, { y: 30, opacity: 0, stagger: .04, duration: .7, ease: 'expo.out' });
  ScrollTrigger.refresh();
}
Object.keys(MENU).forEach(cat => {
  const b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.cat = cat; b.textContent = cat;
  b.onclick = () => showCat(cat); tabs.appendChild(b);
});
showCat('La tonda');

/* ---------- booking ---------- */
const form = document.getElementById('bookForm'), msg = document.getElementById('formMsg');
const dateIn = document.getElementById('bDate'), timeIn = document.getElementById('bTime');
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
dateIn.min = dateIn.value = iso(new Date());
for (let m = 18 * 60 + 30; m <= 22 * 60 + 30; m += 30) {
  const v = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  timeIn.add(new Option(v, v, false, v === '20:30'));
}
let people = 2; const out = document.getElementById('peopleOut');
document.getElementById('people').addEventListener('click', e => {
  const s = +e.target.dataset.step; if (!s) return;
  people = Math.max(1, Math.min(30, people + s)); out.textContent = people;
  gsap.fromTo(out, { scale: 1.4 }, { scale: 1, duration: .4, ease: 'back.out(3)' });
});
form.addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  form.querySelectorAll('[required]').forEach(el => { const bad = !el.value.trim() || !el.checkValidity(); el.closest('.field').classList.toggle('err', bad); if (bad) ok = false; });
  if (!ok) { msg.textContent = 'Controlla i campi evidenziati.'; return; }
  const f = new FormData(form);
  const d = new Date(f.get('date') + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const text = `Ciao Quarantotto! Vorrei prenotare un tavolo:\n• ${people} persone\n• ${d} alle ${f.get('time')}\n• Nome: ${f.get('name')}\n• Tel: ${f.get('phone')}` + (f.get('notes') ? `\n• Note: ${f.get('notes')}` : '');
  msg.textContent = `Perfetto ${f.get('name')}! Ti apriamo WhatsApp per confermare il tavolo.`;
  gsap.fromTo(form, { scale: .98 }, { scale: 1, duration: .6, ease: 'back.out(2)' });
  // ponytail: demo has no backend; booking goes to the restaurant's WhatsApp. Swap for TheFork widget or an API when live.
  setTimeout(() => open('https://wa.me/393717982666?text=' + encodeURIComponent(text), '_blank', 'noopener'), 700);
});

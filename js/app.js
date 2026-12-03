import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARController } from './ar.js?v=20261203l';
import { HQTextures } from './hq.js?v=20261203l';
import { makeLawn } from './lawn.js?v=20261203l';

/* ------------------------------------------------------------------ *
 *  Contenu : les noms de nœuds sont ceux du fichier Blender (GLB)
 * ------------------------------------------------------------------ */
const MODEL_URL = 'assets/hangar.glb?v=20261203l';
const USDZ_URL = 'assets/hangar.usdz?v=20261203l';

const GROUPES = [
  { id: 'ossature', titre: 'Ossature en bambou', items: [
    { id: 'poteaux', nom: 'Poteaux', noeuds: ['Poteaux_Bambou'], couleur: '#d9bd84',
      info: 'Poteaux de bambou bien droits qui portent la charpente, avec leurs diagonales de contreventement.' },
    { id: 'fermes', nom: 'Fermes : chevrons et entraits', noeuds: ['Fermes_Chevrons_Entraits'], couleur: '#c98f4b',
      info: 'Le squelette du toit à deux pans : arbalétriers (chevrons principaux), entraits et jambes de force.' },
    { id: 'pannes', nom: 'Pannes horizontales', noeuds: ['Pannes_Horizontales'], couleur: '#9a6a3a',
      info: 'Grosses perches horizontales posées sous les chevrons pour tenir la toiture.' },
    { id: 'faitiere', nom: 'Faîtière', noeuds: ['Faitiere'], couleur: '#7a5230',
      info: 'La grande perche du sommet, là où les deux pans du toit se rejoignent.' },
    { id: 'cordages', nom: 'Cordages', noeuds: ['Cordage_01', 'Cordage_02', 'Cordage_03'], couleur: '#4a2f17',
      info: 'Ligatures en corde tressée, aux jonctions des bambous.' },
  ] },
  { id: 'toiture', titre: 'Toiture', items: [
    { id: 'bache', nom: 'Bâche plastique', noeuds: ['Bache_Plastique'], couleur: '#9aa0a8',
      info: 'Couche argentée posée sur la charpente pour garder la pluie dehors.' },
    { id: 'fibre', nom: 'Couverture en fibre végétale', noeuds: ['Couverture_Fibre'], couleur: '#e0b36a',
      info: 'Natte de fibres végétales tressées qui recouvre les deux pans, avec ses fines rayures vertes et bleues.' },
    { id: 'pignons', nom: 'Pignons en fibre', noeuds: ['Pignon_Ouest_Fibre', 'Pignon_Est_Fibre'], couleur: '#c9964f',
      info: 'Les deux extrémités triangulaires du toit, fermées avec la même natte de fibres végétales.' },
  ] },
  { id: 'rideau', titre: 'Rideau du pignon est', items: [
    { id: 'ouverture', nom: 'Cadre de l’ouverture', noeuds: ['Ouverture_Cadre'], couleur: '#c98f4b',
      info: 'Cadre de bambou autour de l’ouverture percée dans le pignon est : 1,8 m de large, de la base du pignon jusqu’en haut.' },
    { id: 'rideau', nom: 'Rideau en lattes de bambou', noeuds: ['Rideau_Store', 'Rideau_Rouleau', 'Rideau_Barre'], couleur: '#d9a85a',
      info: 'Rideau enroulable : fines lattes de bambou, barre en haut, rouleau en bas. Il reste dans l’ouverture, un peu plus étroit qu’elle.' },
    { id: 'cordes_rideau', nom: 'Cordes, poulies et poignées', noeuds: ['Rideau_Cordes_Haut', 'Rideau_Cordes_Bas', 'Rideau_Poignees'], couleur: '#5a3a1e',
      info: 'Deux cordes passent sur des poulies en haut et redescendent à hauteur de main. On tire les poignées vers le bas : le rideau s’enroule.' },
  ] },
  { id: 'coulissant', titre: 'Fermeture coulissante (côté sud)', items: [
    { id: 'coul_mob', nom: 'Vantaux mobiles', noeuds: ['Coulissant_Panneaux_Mobiles'], couleur: '#b9854a',
      info: 'Ils glissent sur la voie extérieure, devant les vantaux fixes, et dégagent un passage de 1,68 m par travée.' },
    { id: 'coul_fix', nom: 'Vantaux fixes', noeuds: ['Coulissant_Panneaux_Fixes'], couleur: '#d9a85a',
      info: 'Sur la voie intérieure. Persiennes de bambou inclinées dans un cadre ; le dernier panneau, vers l’est, ne s’ouvre pas.' },
    { id: 'coul_rail', nom: 'Rails', noeuds: ['Coulissant_Rails'], couleur: '#3a2418',
      info: 'Un caisson sombre sous la panne, en haut, et deux rails posés au sol.' },
  ] },
  { id: 'barriere', titre: 'Barrière ajourée (côté ouest)', items: [
    { id: 'bar_mob', nom: 'Vantaux mobiles (lattis)', noeuds: ['Barriere_Ouest_Mobiles'], couleur: '#b9854a',
      info: 'Croix de Saint-André en haut, lattis carré ajouré en bas. Ils coulissent sur la voie extérieure.' },
    { id: 'bar_fix', nom: 'Vantaux fixes (lames)', noeuds: ['Barriere_Ouest_Fixes'], couleur: '#d9a85a',
      info: 'Croix de Saint-André en haut, lames verticales en bas.' },
    { id: 'bar_rail', nom: 'Rails et poteau central', noeuds: ['Barriere_Ouest_Rails', 'Barriere_Ouest_Poteau'], couleur: '#3a2418',
      info: 'Rail haut sombre, rails du bas, et un poteau de bambou au centre qui porte la poutre.' },
  ] },
  { id: 'divers', titre: 'Décor et repères', items: [
    { id: 'plantes', nom: 'Plantes en pot', noeuds: ['Pot_Plante_01', 'Pot_Plante_02'], couleur: '#2f6b35',
      info: 'Deux pots en terre cuite avec de grandes feuilles vert foncé, posés contre le mur nord, comme dans la vidéo d’origine.' },
    { id: 'guides', nom: 'Flèches repères', noeuds: ['Guide_Fleche_Tirer', 'Guide_Fleche_Relacher', 'Guide_Fleche_Ouvrir', 'Guide_Fleche_Fermer', 'Guide_Fleche_Ouvrir_Ouest', 'Guide_Fleche_Fermer_Ouest'], couleur: '#f0a020',
      info: 'Les flèches dorées montrent le geste à faire pendant les démonstrations (tirer, relâcher, pousser, ramener).' },
  ] },
  { id: 'batiment', titre: 'Bâtiment', items: [
    { id: 'murs', nom: 'Murs, portes et façade', noeuds: ['Batiment_Murs_Portes'], couleur: '#e7dccb',
      info: 'Murs enduits, grandes portes en bois sombre, claustra décoratif et boîtier blanc.' },
    { id: 'sol', nom: 'Sol carrelé', noeuds: ['Sol_Carrelage'], couleur: '#c79a6a',
      info: 'Carrelage grand format imitant le bois, avec de fins joints.' },
  ] },
];
const ETAPES = {
  Poteaux_Bambou: 'Dressage des poteaux', Fermes_Chevrons_Entraits: 'Pose des fermes', Pannes_Horizontales: 'Pose des pannes',
  Faitiere: 'Pose de la faîtière', Bache_Plastique: 'Pose de la bâche', Couverture_Fibre: 'Couverture en fibre végétale',
  Pignon_Ouest_Fibre: 'Fermeture des pignons', Pignon_Est_Fibre: 'Fermeture des pignons',
  Ouverture_Cadre: 'Cadre de l’ouverture', Rideau_Store: 'Pose du rideau', Rideau_Rouleau: 'Pose du rideau', Rideau_Barre: 'Pose du rideau',
  Rideau_Cordes_Haut: 'Pose du rideau', Rideau_Cordes_Bas: 'Pose du rideau', Rideau_Poignees: 'Pose du rideau',
  Coulissant_Rails: 'Pose des rails coulissants', Coulissant_Panneaux_Fixes: 'Pose des panneaux coulissants', Coulissant_Panneaux_Mobiles: 'Pose des panneaux coulissants',
  Barriere_Ouest_Rails: 'Pose de la barrière ouest', Barriere_Ouest_Poteau: 'Pose de la barrière ouest', Barriere_Ouest_Fixes: 'Pose de la barrière ouest', Barriere_Ouest_Mobiles: 'Pose de la barrière ouest',
  Pot_Plante_01: 'Les plantes en pot', Pot_Plante_02: 'Les plantes en pot',
};

/* ------------------------------------------------------------------ *
 *  Démonstrations : chacune ne fait jouer que son mécanisme, sur sa fenêtre de temps dans l'animation
 *  (temps = image Blender / 24). Les autres pièces restent en place. Positions de caméra en coordonnées Blender (x, y, z).
 * ------------------------------------------------------------------ */
const FPS = 24;
/* Mécanismes actionnables à la main en mode marche. Chacun a une « fenêtre de pose » dans l'animation (de fermé à ouvert), qu'on pilote avec u (0 -> 1).
   axis = sens (repère de la scène) dans lequel u augmente ; travel = course en mètres (pour convertir un glissement de souris en u). */
const MECH = {
  rideau: { items: ['rideau', 'cordes_rideau'], nodes: ['Rideau_Store', 'Rideau_Rouleau', 'Rideau_Barre', 'Rideau_Cordes_Haut', 'Rideau_Cordes_Bas', 'Rideau_Poignees'],
            f0: 366, f1: 426, axis: [0, -1, 0], travel: 1.82, nom: 'le rideau', verbes: ['Enrouler', 'Dérouler'] },
  coul:   { items: ['coul_mob', 'coul_fix'], nodes: ['Coulissant_Panneaux_Mobiles'],
            f0: 540, f1: 600, axis: [1, 0, 0], travel: 1.68, nom: 'les panneaux coulissants', verbes: ['Ouvrir', 'Fermer'] },
  bar:    { items: ['bar_mob', 'bar_fix'], nodes: ['Barriere_Ouest_Mobiles'],
            f0: 730, f1: 790, axis: [0, 0, -1], travel: 1.7, nom: 'la barrière ouest', verbes: ['Ouvrir', 'Fermer'] },
};
const inter = { on: false, clips: null, others: null, mech: {}, targets: [], meshes: new Map() };
let aim = null; const aimIds = new Set(); let grab = null;
const DEMOS = {
  rideau: {
    titre: 'Le rideau', f0: 358, f1: 522, fov: 58,
    noeuds: ['Rideau_Store', 'Rideau_Rouleau', 'Rideau_Barre', 'Rideau_Cordes_Haut', 'Rideau_Cordes_Bas', 'Rideau_Poignees', 'Guide_Fleche_Tirer', 'Guide_Fleche_Relacher'],
    cam: { pos: [3.4, 3.72, 2.0], tgt: [12.0, 3.72, 3.2] },
    etapes: [[366, 426, 'On tire les poignées vers le bas : le rideau s’enroule'], [426, 456, 'Le rideau reste enroulé : l’ouverture est dégagée'], [456, 516, 'On relâche : le rideau se déroule et referme l’ouverture']],
    msg: 'On tire les poignées vers le bas : le rideau s’enroule.',
  },
  coulissant: {
    titre: 'Les panneaux coulissants', f0: 532, f1: 708, fov: 46,
    noeuds: ['Coulissant_Panneaux_Mobiles', 'Guide_Fleche_Ouvrir', 'Guide_Fleche_Fermer'],
    cam: { pos: [6.0, -9.2, 2.6], tgt: [6.0, 0, 1.5] },
    etapes: [[540, 600, 'On pousse chaque vantail : il glisse devant le vantail fixe'], [600, 640, 'Les trois passages sont ouverts'], [640, 700, 'On ramène les vantaux : la façade se referme']],
    msg: 'Côté sud : les vantaux mobiles glissent pour ouvrir les passages.',
  },
  barriere: {
    titre: 'La barrière ouest', f0: 722, f1: 898, fov: 46, cacher: ['murs'],
    noeuds: ['Barriere_Ouest_Mobiles', 'Guide_Fleche_Ouvrir_Ouest', 'Guide_Fleche_Fermer_Ouest'],
    cam: { pos: [-9.5, 3.7, 2.4], tgt: [0, 3.7, 1.6] },
    etapes: [[730, 790, 'On pousse les vantaux lattis : ils glissent devant les vantaux à lames'], [790, 830, 'Les deux passages sont ouverts'], [830, 890, 'On les ramène : la barrière se referme (sans être pleine)']],
    msg: 'Le mur du bout est caché pour voir la barrière ajourée.',
  },
};

/* ------------------------------------------------------------------ *
 *  Outils
 * ------------------------------------------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const fmt = (t) => t.toFixed(1).replace('.', ',') + ' s';
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const QS = new URLSearchParams(location.search);
const DEBUG = QS.has('debug');
// Textures réalistes : par défaut sur ordinateur (écran large, souris) ; ?q=hd ou ?q=std pour forcer
const HQ_DEFAULT = QS.get('q') === 'hd' || (QS.get('q') !== 'std' && !matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) >= 560);
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ------------------------------------------------------------------ *
 *  Scène
 * ------------------------------------------------------------------ */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 1.5; controls.maxDistance = 90;
controls.screenSpacePanning = true; controls.rotateSpeed = 0.8;

const root = new THREE.Group(); scene.add(root);          // tout ce qui se pose en AR
scene.add(new THREE.HemisphereLight(0xfff6e8, 0xd2bf9c, 0.65));
const SHADOW = { half: 24, near: 1, far: 110 };
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.position.set(14, 28, 18); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -SHADOW.half, right: SHADOW.half, top: SHADOW.half, bottom: -SHADOW.half, near: SHADOW.near, far: SHADOW.far });
root.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.ShadowMaterial({ opacity: 0.2 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.13; ground.receiveShadow = true; root.add(ground);

/* ---- ciel : dégradé, soleil, nuages qui dérivent ; sol de terre qui se fond dans l'horizon ---- */
camera.far = 2000; camera.updateProjectionMatrix();
const HORIZON = new THREE.Color(0xb4cfec);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSun: { value: sun.position.clone().normalize() }, uTime: { value: 0 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    varying vec3 vDir; uniform vec3 uSun; uniform float uTime;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+7.1; a*=0.5; } return v; }
    void main(){
      vec3 d = normalize(vDir);
      float h = clamp(d.y, 0.0, 1.0);
      vec3 zen = vec3(0.045, 0.19, 0.60), hor = vec3(0.50, 0.70, 0.93);
      vec3 col = mix(hor, zen, pow(h, 0.5));
      float s = max(dot(d, normalize(uSun)), 0.0);
      col += vec3(1.0, 0.80, 0.52) * pow(s, 6.0) * 0.28 + vec3(1.0, 0.92, 0.75) * pow(s, 220.0) * 1.6;
      if (d.y > 0.015) {
        vec2 uv = d.xz / (d.y + 0.2) * 1.15 + vec2(uTime * 0.012, uTime * 0.004);
        float c = smoothstep(0.50, 0.82, fbm(uv * 1.6));
        float shade = fbm(uv * 1.6 + 3.7);
        vec3 cc = mix(vec3(1.0), vec3(0.70, 0.76, 0.88), smoothstep(0.35, 0.8, shade) * 0.55);
        col = mix(col, cc, c * smoothstep(0.015, 0.22, d.y) * 0.92);
      }
      col = mix(col, hor, smoothstep(0.0, 0.12, -d.y));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const EARTH_COLOR = 0x85817a;                         // terrain : une seule couleur unie (gris clair). Change cette valeur pour une autre couleur, ex. 0xc9c5bd (gris clair) ou 0x6f6c66 (gris foncé).
const earth = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), new THREE.MeshStandardMaterial({ color: EARTH_COLOR, roughness: 1, metalness: 0 }));
earth.rotation.x = -Math.PI / 2; earth.position.y = -0.14; earth.receiveShadow = true; scene.add(earth);
const FOG = new THREE.Fog(HORIZON, 60, 520); scene.fog = FOG;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 55 : 42;
  if (w > 1100) camera.setViewOffset(w, h, 170, 0, w, h); else camera.clearViewOffset();   // centre le modèle à gauche du panneau
  camera.updateProjectionMatrix();
  if (model) { fitPresets(); }
}
window.addEventListener('resize', resize);

/* ------------------------------------------------------------------ *
 *  État
 * ------------------------------------------------------------------ */
let model = null, mixer = null, action = null, clip = null, duration = 0, hq = null;
let grass = null;                                  // brins d'herbe 3D sur la plaque verte
let fullAction = null, fullDuration = 0, fullSteps = [], demoId = null, demoActs = null; const gOff = new THREE.Vector3(); const demoCache = new Map(); let demoHidden = [];
let playing = false, speedIdx = 0; const SPEEDS = [1, 1.5, 2, 0.5];
const nodeToItem = new Map(); const itemById = new Map();
const vis = new Map();                  // id -> bool
let selId = null, soloId = null, soloBackup = null;
let presets = {}; let activePreset = 'vue'; let tween = null; let center = new THREE.Vector3(); let sizeBox = new THREE.Vector3();
const clock = new THREE.Clock();
for (const g of GROUPES) for (const it of g.items) { itemById.set(it.id, it); vis.set(it.id, true); it.nodes = []; for (const n of it.noeuds) nodeToItem.set(n, it); }

/* ------------------------------------------------------------------ *
 *  Chargement
 * ------------------------------------------------------------------ */
new GLTFLoader().load(MODEL_URL, onLoaded, (e) => {
  if (e.total) { const p = Math.min(1, e.loaded / e.total); $('#loaderBar').style.width = (4 + p * 92) + '%'; $('#loaderText').textContent = `Chargement du modèle 3D… ${Math.round(p * 100)} %`; }
}, (err) => { console.error(err); $('#loaderText').textContent = 'Oups, le modèle n’a pas pu être chargé. Recharge la page.'; });

function onLoaded(gltf) {
  model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const clone = (m) => { const c = m.clone(); c.envMapIntensity = 0.85; return c; };
    o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (m.name === 'Plastique_gris') m.roughness = 0.35;
      if (m.name.startsWith('Porte_noire')) { m.color.set(0x2b1c14); m.roughness = 0.6; m.metalness = 0; }   // bois sombre plutôt que noir total
      if (m.name.startsWith('Bois_sombre')) { m.color.set(0x3a2418); m.roughness = 0.6; m.metalness = 0; }
    });
  });
  // rattache chaque nœud à son élément de l'interface
  model.traverse((o) => { const it = nodeToItem.get(o.name); if (it && !it.nodes.includes(o)) it.nodes.push(o); });
  for (const [, it] of itemById) if (!it.nodes.length) console.warn('Élément sans objet 3D :', it.id);
  // matériaux visibles des deux côtés pour les nappes fines
  for (const id of ['bache', 'fibre', 'pignons']) itemById.get(id).nodes.forEach((n) => n.traverse((o) => {
    if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; });
  }));
  root.add(model);

  // animation : montée en un seul clip, état final au départ
  mixer = new THREE.AnimationMixer(model);
  clip = gltf.animations[0];
  if (clip) {
    duration = clip.duration;
    action = mixer.clipAction(clip); action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; fullAction = action; fullDuration = duration;
    action.play(); action.paused = true; action.time = duration; mixer.update(0);
    mixer.addEventListener('finished', () => { playing = false; refreshPlay(); });
  }
  model.updateMatrixWorld(true);

  // centre du hangar : on l'amène à l'origine pour que les vues et l'AR soient simples
  const box = new THREE.Box3();
  ['poteaux', 'fermes', 'pannes', 'faitiere', 'fibre'].forEach((id) => itemById.get(id).nodes.forEach((n) => box.expandByObject(n)));
  box.getCenter(center); box.getSize(sizeBox); gOff.copy(center);
  model.position.set(-center.x, 0, -center.z);
  center.set(0, sizeBox.y * 0.42, 0);

  buildUI(); buildSteps(); fullSteps = steps; buildAppear(); applyWaiting(); initDemos(); fitPresets(); resize();
  // textures réalistes (PBR) : projection d'UV à l'état final, puis chargement en arrière-plan
  hq = new HQTextures({ renderer, sun, earth }); hq.prepareUV(model); hq.applyBase(model);
  // gazon en 3D : des milliers de brins semés sur la plaque verte (matériau Carrelage_bois.003)
  { let patch = null, mi = 0;
    model.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const k = ms.findIndex((m) => m.name === 'Carrelage_bois.003'); if (k >= 0) { patch = o; mi = ms.length > 1 ? k : null; } });
    if (patch) { grass = makeLawn(patch, { materialIndex: mi, maxBlades: HQ_DEFAULT ? 90000 : 30000, density: HQ_DEFAULT ? 4200 : 1800 }); if (grass) { scene.add(grass); grass.visible = vis.get('murs') !== false; } } }
  const hqBtn = $('#hqBtn');
  const setHQ = async (on) => {
    hqBtn.setAttribute('aria-pressed', String(on)); hqBtn.textContent = on ? 'Textures HD : oui' : 'Textures HD : non'; hqBtn.classList.toggle('on', on);
    if (on) { hqBtn.disabled = true; await hq.enable(model); hqBtn.disabled = false; } else hq.disable();
  };
  hqBtn.addEventListener('click', () => setHQ(!hq.on));
  setHQ(HQ_DEFAULT);
  const arc = new ARController({
    renderer, scene, root, sun, ground, controls, camera, usdz: USDZ_URL, glb: MODEL_URL, toast,
    footprint: Math.max(sizeBox.x, sizeBox.z), shadow: SHADOW,
    isPlaying: () => playing, togglePlay: () => togglePlay(), onSessionChange: (on) => { document.body.classList.toggle('in-ar', on); },
  });
  $('#arBtn').addEventListener('click', () => arc.start());
  window.__ar = arc;

  const startPos = presets.vue.pos.clone().multiplyScalar(1.6);
  camera.position.copy(startPos); controls.target.copy(presets.vue.target); controls.update();
  goPreset('vue', 1600, true);
  $('#playBtn').classList.add('pulse');
  setTimeout(() => {
    $('#loader').classList.add('done');
    if (action) { action.time = 0; mixer.update(0); updateScrub(); setTimeout(() => { play(); toast('Le hangar se monte : regarde la construction !'); }, 900); }
  }, 350);
  if (DEBUG) window.__app = { THREE, scene, camera, controls, model, itemById, vis, get action() { return action; }, setVisible, select, solo, play, togglePlay, goPreset, enterWalk, exitWalk, walk, inter, startDemo, exitDemo, get demoId() { return demoId; }, get duration() { return duration; } };
}

/* ------------------------------------------------------------------ *
 *  Points de vue
 * ------------------------------------------------------------------ */
function fitPresets() {
  const portrait = window.innerWidth / window.innerHeight < 0.8;
  const d = Math.max(sizeBox.x * (portrait ? 1.5 : 1.08), sizeBox.z * 1.9, sizeBox.y * 2.6);
  presets = {
    vue:      { nom: 'Vue d’ensemble', pos: new THREE.Vector3(d * 0.62, d * 0.44, d * 0.86), target: center.clone() },
    face:     { nom: 'Face',           pos: new THREE.Vector3(0, d * 0.2, d * 1.02),          target: center.clone() },
    dessus:   { nom: 'Dessus',         pos: new THREE.Vector3(d * 0.02, d * 1.18, d * 0.12),  target: new THREE.Vector3(0, 0, 0) },
    interieur:{ nom: 'Intérieur',      pos: new THREE.Vector3(-sizeBox.x * 0.44, 1.7, sizeBox.z * 0.12), target: new THREE.Vector3(sizeBox.x * 0.2, 2.9, -sizeBox.z * 0.04) },
  };
  if (!$('#presets').children.length) {
    for (const [k, p] of Object.entries(presets)) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = p.nom;
      b.addEventListener('click', () => goPreset(k, 1100)); $('#presets').append(b);
    }
    $('#walkBtn').addEventListener('click', () => (walk.on ? exitWalk(true) : enterWalk()));
  }
}
function goPreset(k, ms = 1000, silent = false) {
  const p = presets[k]; if (!p) return;
  if (walk.on) exitWalk(false);
  activePreset = k;
  [...$('#presets').children].forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  const from = { pos: camera.position.clone(), tgt: controls.target.clone() };
  tween = { t0: performance.now(), ms, from, to: p, fov: k === 'interieur' ? 68 : (window.innerWidth / window.innerHeight < 0.8 ? 55 : 42), fov0: camera.fov };
  controls.minDistance = k === 'interieur' ? 0.1 : 1.5;
  if (!silent) controls.enabled = false;
}
function flyTo(pos, tgt, fov, ms = 1100) {
  if (walk.on) exitWalk(false);
  activePreset = null; [...$('#presets').children].forEach((b) => b.classList.remove('on'));
  tween = { t0: performance.now(), ms, from: { pos: camera.position.clone(), tgt: controls.target.clone() }, to: { pos, target: tgt }, fov, fov0: camera.fov };
  controls.minDistance = 0.1; controls.enabled = false;
}
function stepTween(now) {
  if (!tween) return;
  const t = Math.min(1, (now - tween.t0) / tween.ms), e = ease(t);
  camera.position.lerpVectors(tween.from.pos, tween.to.pos, e);
  controls.target.lerpVectors(tween.from.tgt, tween.to.target, e);
  camera.fov = tween.fov0 + (tween.fov - tween.fov0) * e; camera.updateProjectionMatrix();
  if (t >= 1) { tween = null; if (!renderer.xr.isPresenting) controls.enabled = true; }
}
canvas.addEventListener('pointerdown', () => { if (tween) { tween = null; controls.enabled = true; } });

/* ------------------------------------------------------------------ *
 *  Interface : liste des éléments
 * ------------------------------------------------------------------ */
const ICON = (id) => `<svg><use href="#${id}"/></svg>`;
function buildUI() {
  const wrap = $('#groups'); wrap.innerHTML = '';
  for (const g of GROUPES) {
    const sec = document.createElement('section'); sec.className = 'group'; sec.dataset.g = g.id;
    sec.innerHTML = `<div class="group-h"><button class="fold" type="button" aria-expanded="true">${ICON('i-chev')}<span>${g.titre}</span></button>
      <button class="icon-btn gtoggle" type="button" aria-label="Cacher ou afficher : ${g.titre}">${ICON('i-eye')}</button></div><div class="rows"></div>`;
    const rows = $('.rows', sec);
    for (const it of g.items) {
      const r = document.createElement('div'); r.className = 'row'; r.dataset.id = it.id;
      r.innerHTML = `<span class="dot" style="background:${it.couleur}"></span>
        <button class="name" type="button">${it.nom}</button>
        <button class="icon-btn solo" type="button" aria-label="Isoler : ${it.nom}" title="Isoler">${ICON('i-solo')}</button>
        <button class="icon-btn eye" type="button" aria-label="Cacher ou afficher : ${it.nom}" title="Cacher / afficher">${ICON('i-eye')}</button>`;
      $('.name', r).addEventListener('click', () => select(selId === it.id ? null : it.id, true));
      $('.eye', r).addEventListener('click', () => setVisible(it.id, !vis.get(it.id)));
      $('.solo', r).addEventListener('click', () => solo(it.id));
      r.addEventListener('pointerenter', () => { hoverId = it.id; }); r.addEventListener('pointerleave', () => { hoverId = null; });
      rows.append(r);
    }
    $('.fold', sec).addEventListener('click', (e) => { const c = sec.classList.toggle('closed'); e.currentTarget.setAttribute('aria-expanded', String(!c)); });
    $('.gtoggle', sec).addEventListener('click', () => {
      const all = g.items.every((i) => vis.get(i.id)); g.items.forEach((i) => setVisible(i.id, !all, true)); refreshUI();
    });
    wrap.append(sec);
  }
  $('#showAll').addEventListener('click', () => { soloId = null; soloBackup = null; for (const id of vis.keys()) setVisible(id, true, true); refreshUI(); toast('Tous les éléments sont visibles'); });
  $('#layersBtn').addEventListener('click', () => setPanelOpen(!$('#panel').classList.contains('open')));
  $('#panelClose').addEventListener('click', () => setPanelOpen(false));
  refreshUI();
}
let hoverId = null;
function setVisible(id, v, quiet = false) {
  vis.set(id, v); itemById.get(id).nodes.forEach((n) => { n.userData.userVis = v; syncVis(n); });
  if (id === 'murs' && grass) grass.visible = v;                     // le gazon fait partie de l'élément « Murs, portes et façade »
  if (soloId && v === false && soloId === id) { soloId = null; soloBackup = null; }
  if (!quiet) refreshUI();
}
function solo(id) {
  if (soloId === id) { for (const [k, v] of soloBackup) setVisible(k, v, true); soloId = null; soloBackup = null; refreshUI(); toast('Isolation annulée'); return; }
  if (!soloId) soloBackup = new Map(vis);
  soloId = id; for (const k of vis.keys()) setVisible(k, k === id, true);
  refreshUI(); select(id, false); toast('Seul « ' + itemById.get(id).nom + ' » est visible');
}
function select(id, fly = false) {
  selId = id; refreshUI();
  const it = id && itemById.get(id);
  $('#info').hidden = !it;
  if (it) { $('#infoTitle').textContent = it.nom; $('#infoText').textContent = it.info; $('.row.sel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
function refreshUI() {
  let n = 0, tot = 0;
  for (const [id, v] of vis) { tot++; if (v) n++; }
  $('#panelCount').textContent = `${n} / ${tot} visibles`;
  document.querySelectorAll('.row').forEach((r) => {
    const id = r.dataset.id, on = vis.get(id);
    r.classList.toggle('off', !on); r.classList.toggle('sel', id === selId);
    $('.eye', r).innerHTML = ICON(on ? 'i-eye' : 'i-eye-off');
    $('.solo', r).classList.toggle('on', id === soloId);
  });
  document.querySelectorAll('.group').forEach((s) => {
    const g = GROUPES.find((x) => x.id === s.dataset.g), all = g.items.every((i) => vis.get(i.id));
    $('.gtoggle', s).innerHTML = ICON(all ? 'i-eye' : 'i-eye-off');
  });
}

/* ------------------------------------------------------------------ *
 *  Sélection dans la scène 3D (toucher / clic)
 * ------------------------------------------------------------------ */
const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || !model || walk.on) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 6 || dt > 500) return;
  ptr.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObject(model, true).filter((h) => { let o = h.object, ok = true; while (o) { if (o.visible === false) ok = false; o = o.parent; } return ok; });
  for (const h of hits) {
    let o = h.object;
    while (o && !nodeToItem.has(o.name)) o = o.parent;
    if (o) { const it = nodeToItem.get(o.name); select(it.id, false); toast(it.nom); if (window.innerWidth <= 760) setPanelOpen(true); return; }
  }
  select(null);
});

/* ------------------------------------------------------------------ *
 *  Animation de montage
 * ------------------------------------------------------------------ */
let steps = [];
function buildSteps() {
  if (!clip) { $('#dock').querySelector('.scrub').style.opacity = .4; return; }
  const byNode = new Map();
  for (const tr of clip.tracks) {
    const [name, prop] = tr.name.split('.'); if (prop !== 'position' || name.startsWith('Guide_')) continue;
    byNode.set(name, { start: tr.times[0], end: tr.times[tr.times.length - 1] });
  }
  const all = [...byNode].map(([n, v]) => ({ node: n, ...v, label: ETAPES[n] || n })).sort((a, b) => a.start - b.start);
  steps = []; for (const st of all) { const prev = steps.find((x) => x.label === st.label); if (prev) { prev.end = Math.max(prev.end, st.end); prev.start = Math.min(prev.start, st.start); } else steps.push({ ...st }); }
  for (const [id, d] of Object.entries(DEMOS)) steps.push({ node: 'demo_' + id, start: d.f0 / FPS, end: d.f1 / FPS, label: 'Démonstration : ' + d.titre.toLowerCase() });
  steps.sort((a, b) => a.start - b.start); fullSteps = steps;
  renderTicks();
  $('#scrub').addEventListener('input', onScrub);
  $('#playBtn').addEventListener('click', togglePlay);
  $('#speedBtn').addEventListener('click', () => { speedIdx = (speedIdx + 1) % SPEEDS.length; $('#speedBtn').textContent = '×' + String(SPEEDS[speedIdx]).replace('.', ','); });
  refreshPlay(); updateScrub();
}
/* Les pièces qui attendent leur animation sont invisibles : elles apparaissent à la première image de leur mouvement. */
const appearAt = new Map();                       // nom de nœud -> instant (s) où son animation commence
function buildAppear() { for (const tr of clip.tracks) { const [n, p] = tr.name.split('.'); if (p === 'position') appearAt.set(n, Math.min(appearAt.get(n) ?? Infinity, tr.times[0])); } }
function syncVis(n) { n.visible = n.userData.userVis !== false && !n.userData.waiting; }
function applyWaiting() {
  const t = (!demoId && !inter.on && fullAction) ? fullAction.time : Infinity;   // en démonstration ou en marche : tout est en place
  for (const [, it] of itemById) for (const n of it.nodes) {
    const w = t < (appearAt.get(n.name) ?? -1) - 1e-3;
    if (n.userData.waiting !== w) { n.userData.waiting = w; syncVis(n); }
  }
}
function renderTicks() {
  $('#ticks').innerHTML = steps.map((s) => `<i style="left:${(s.start / duration) * 100}%" title="${s.label}"></i>`).join('');
  $('#tEnd').textContent = fmt(duration);
}
function togglePlay() { $('#playBtn').classList.remove('pulse'); playing ? pause() : play(); }
function play() {
  if (!action) return;
  if (action.time >= duration - 0.03 || !action.isRunning() && action.time >= duration - 0.03) { action.reset(); action.time = 0; }
  $('#playBtn').classList.remove('pulse');
  action.paused = false; action.enabled = true; action.play(); playing = true; refreshPlay();
}
function pause() { if (action) action.paused = true; playing = false; refreshPlay(); }
function onScrub(e) {
  if (!action) return;
  const t = (e.target.value / 1000) * duration;
  action.enabled = true; action.paused = true; action.time = t; mixer.update(0); playing = false; refreshPlay(); updateScrub(true);
}
function refreshPlay() {
  const atEnd = action && action.time >= duration - 0.03 && !playing;
  const icon = playing ? 'i-pause' : atEnd ? 'i-replay' : 'i-play';
  $('#playIcon').setAttribute('href', '#' + icon); const ai = $('#arPlayIcon'); if (ai) ai.setAttribute('href', '#' + (playing ? 'i-pause' : 'i-play'));
  const fresh = action && action.time <= 0.05 && !playing;
  $('#playText').textContent = playing ? 'Pause' : atEnd ? 'Relancer l’animation' : fresh ? 'Lancer l’animation' : 'Reprendre l’animation';
  $('#playBtn').setAttribute('aria-label', $('#playText').textContent);
}
function updateScrub(fromUser = false) {
  if (!action) return;
  applyWaiting();
  const t = Math.min(duration, Math.max(0, action.time)); const p = (t / duration) * 1000;
  const s = $('#scrub'); if (!fromUser) s.value = p; s.style.setProperty('--p', (t / duration * 100) + '%');
  $('#tNow').textContent = fmt(t);
  let label = demoId ? 'Démonstration terminée' : 'Montage terminé';
  if (t < 0.05 && steps.length) label = demoId ? 'Prêt : lance la démonstration' : 'Début : les pièces attendent';
  else if (t < duration - 0.05) { const cur = steps.filter((x) => t >= x.start && t <= x.end + 0.05).pop() || steps.filter((x) => t > x.end).pop(); label = cur ? cur.label : 'Montage en cours'; }
  if ($('#stepLabel').textContent !== label) $('#stepLabel').textContent = label;
}

/* ------------------------------------------------------------------ *
 *  Démonstrations séparées : rideau, panneaux coulissants (sud), barrière ouest
 * ------------------------------------------------------------------ */
const fromBlender = (b) => new THREE.Vector3(b[0] - gOff.x, b[2], -b[1] - gOff.z);        // (x, y, z) Blender -> repère de la scène
function setPanelOpen(on) { $('#panel').classList.toggle('open', on); document.body.classList.toggle('panel-open', on); }
function demoClips(id) {
  if (demoCache.has(id)) return demoCache.get(id);
  const d = DEMOS[id], mine = new Set(d.noeuds), nodeOf = (t) => t.name.split('.')[0];
  const others = new THREE.AnimationClip('autres_' + id, clip.duration, clip.tracks.filter((t) => !mine.has(nodeOf(t))));
  const own = new THREE.AnimationClip('demo_' + id, clip.duration, clip.tracks.filter((t) => mine.has(nodeOf(t))));
  const sub = THREE.AnimationUtils.subclip(own, 'demo_' + id + '_fenetre', d.f0, d.f1 + 1, FPS);
  const c = { others, demo: sub }; demoCache.set(id, c); return c;
}
function startDemo(id) {
  const d = DEMOS[id]; if (!d || !clip || !model) return;
  if (walk.on) exitWalk(false);
  const prev = demoActs;
  const { others, demo } = demoClips(id);
  const aOthers = mixer.clipAction(others); aOthers.setLoop(THREE.LoopOnce, 1); aOthers.clampWhenFinished = true; aOthers.reset().play(); aOthers.paused = true; aOthers.time = clip.duration;
  const aDemo = mixer.clipAction(demo); aDemo.setLoop(THREE.LoopOnce, 1); aDemo.clampWhenFinished = true; aDemo.reset().play(); aDemo.paused = false;
  fullAction.enabled = false;
  if (prev) { prev.others.stop(); prev.demo.stop(); }
  restoreDemoHidden(); demoActs = { others: aOthers, demo: aDemo };
  demoId = id; action = aDemo; duration = demo.duration; playing = true; speedIdx = 0; $('#speedBtn').textContent = '×1';
  steps = d.etapes.map(([a, b, label]) => ({ node: 'e', start: (a - d.f0) / FPS, end: (b - d.f0) / FPS, label }));
  renderTicks(); $('#playBtn').classList.remove('pulse');
  (d.cacher || []).forEach((k) => { if (vis.get(k)) { demoHidden.push(k); setVisible(k, false, true); } }); refreshUI();
  flyTo(fromBlender(d.cam.pos), fromBlender(d.cam.tgt), d.fov, 1200);
  document.querySelectorAll('.demo').forEach((b) => b.classList.toggle('on', b.dataset.demo === id));
  $('#dock').classList.add('in-demo'); refreshPlay(); updateScrub(); toast(d.msg);
}
function restoreDemoHidden() { demoHidden.forEach((k) => setVisible(k, true, true)); demoHidden = []; refreshUI(); }
function exitDemo(replayFull = false) {
  if (!demoId) { if (replayFull) { fullAction.reset(); fullAction.time = 0; play(); } return; }
  fullAction.enabled = true; fullAction.reset().play(); fullAction.paused = true; fullAction.time = fullDuration;
  if (demoActs) { demoActs.others.stop(); demoActs.demo.stop(); demoActs = null; }
  restoreDemoHidden();
  demoId = null; action = fullAction; duration = fullDuration; steps = fullSteps; renderTicks();
  document.querySelectorAll('.demo').forEach((b) => b.classList.remove('on')); $('#dock').classList.remove('in-demo');
  playing = false; mixer.update(0);
  if (replayFull) { action.reset(); action.time = 0; mixer.update(0); play(); } else { refreshPlay(); updateScrub(); }
}
function initDemos() {
  document.querySelectorAll('.demo').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.demo;
    if (id === 'montage') { exitDemo(true); goPreset('vue', 1100); toast('Le hangar se monte depuis le début'); return; }
    startDemo(id);
    if (window.innerWidth <= 760) setPanelOpen(false);
  }));
  $('#demosToggle')?.addEventListener('click', () => $('#demos').classList.toggle('collapsed'));
}

/* ------------------------------------------------------------------ *
 *  Actionner les mécanismes en mode marche : clic / tap = ouvrir-fermer, glisser = déplacer à la main, touche E = agir
 * ------------------------------------------------------------------ */
const REACH = 4.6, pray = new THREE.Raycaster();
function startInteractive() {
  if (inter.on || !clip || !model) return;
  if (demoId) exitDemo(false);
  const all = new Set(Object.values(MECH).flatMap((m) => m.nodes)), nodeOf = (t) => t.name.split('.')[0];
  if (!inter.clips) {
    inter.clips = { others: new THREE.AnimationClip('inter_autres', clip.duration, clip.tracks.filter((t) => !all.has(nodeOf(t)))), mech: {} };
    for (const [k, m] of Object.entries(MECH)) {
      const own = new THREE.AnimationClip('inter_' + k, clip.duration, clip.tracks.filter((t) => m.nodes.includes(nodeOf(t))));
      inter.clips.mech[k] = THREE.AnimationUtils.subclip(own, 'inter_' + k + '_pose', m.f0, m.f1 + 1, FPS);
    }
  }
  const aO = mixer.clipAction(inter.clips.others); aO.setLoop(THREE.LoopOnce, 1); aO.clampWhenFinished = true; aO.reset().play(); aO.paused = true; aO.time = clip.duration;
  inter.others = aO; inter.mech = {};
  for (const k of Object.keys(MECH)) {
    const act = mixer.clipAction(inter.clips.mech[k]); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.reset().play(); act.paused = true; act.time = 0;
    inter.mech[k] = { act, u: 0, target: null, dur: inter.clips.mech[k].duration };
  }
  fullAction.enabled = false; playing = false; inter.on = true; mixer.update(0);
  inter.targets = []; inter.meshes = new Map();
  for (const [k, m] of Object.entries(MECH)) for (const id of m.items) itemById.get(id).nodes.forEach((n) => n.traverse((o) => { if (o.isMesh) { inter.targets.push({ o, mech: k }); inter.meshes.set(o, k); } }));
  applyWaiting();
}
function stopInteractive() {
  if (!inter.on) return;
  inter.others?.stop(); Object.values(inter.mech).forEach((m) => m.act.stop());
  inter.on = false; inter.mech = {}; inter.others = null; aim = null; aimIds.clear(); grab = null; $('#walkTip').hidden = true;
  fullAction.enabled = true; fullAction.reset().play(); fullAction.paused = true; fullAction.time = fullDuration;
  action = fullAction; duration = fullDuration; steps = fullSteps; playing = false; mixer.update(0); refreshPlay(); updateScrub();
}
function pickMech(ndcX, ndcY) {
  pray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera); pray.far = REACH;
  const visibleUp = (o) => { while (o) { if (o.visible === false) return false; o = o.parent; } return true; };
  const list = [...inter.meshes.keys(), ...solids.map((s) => s.o)].filter(visibleUp);            // les murs et poteaux bloquent le regard
  const hit = pray.intersectObjects(list, false)[0];
  if (!hit || !inter.meshes.has(hit.object)) return null;
  return { mech: inter.meshes.get(hit.object), point: hit.point, dist: hit.distance };
}
function toggleMech(k) { const st = inter.mech[k]; if (st) st.target = st.u < 0.5 ? 1 : 0; }
function tryGrab(e) {
  if (!inter.on) return false;
  const r = pickMech((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); if (!r) return false;
  const st = inter.mech[r.mech], axis = new THREE.Vector3(...MECH[r.mech].axis);
  const p0 = r.point.clone().project(camera), p1 = r.point.clone().add(axis).project(camera);
  const dx = (p1.x - p0.x) * window.innerWidth / 2, dy = -(p1.y - p0.y) * window.innerHeight / 2, pxPerM = Math.hypot(dx, dy);
  grab = { id: e.pointerId, mech: r.mech, x0: e.clientX, y0: e.clientY, u0: st.u, dir: new THREE.Vector2(dx, dy).normalize(), pxPerM, moved: false, t0: performance.now() };
  st.target = null; $('#walkTip').hidden = true; try { canvas.setPointerCapture?.(e.pointerId); } catch { /* pointeur synthétique */ } return true;
}
window.addEventListener('pointermove', (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  const dx = e.clientX - grab.x0, dy = e.clientY - grab.y0; if (Math.hypot(dx, dy) > 6) grab.moved = true;
  if (grab.pxPerM > 25) inter.mech[grab.mech].u = THREE.MathUtils.clamp(grab.u0 + (dx * grab.dir.x + dy * grab.dir.y) / (grab.pxPerM * MECH[grab.mech].travel), 0, 1);
});
const endGrab = (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  const quick = performance.now() - grab.t0 < 450;
  if ((!grab.moved && quick) || (grab.moved && grab.pxPerM <= 25)) toggleMech(grab.mech);             // simple clic / tap (ou geste dans l'axe de la vue) : ouvre ou ferme
  grab = null;
};
window.addEventListener('pointerup', endGrab); window.addEventListener('pointercancel', endGrab);
function stepInteractive(dt) {
  for (const st of Object.values(inter.mech)) {
    if (st.target !== null) { const d = st.target - st.u; st.u += Math.sign(d) * Math.min(Math.abs(d), dt / 2.0); if (Math.abs(st.target - st.u) < 1e-4) { st.u = st.target; st.target = null; } }
    st.act.time = st.u * st.dur;
  }
  mixer.update(0);
  // ce qu'on vise (viseur au centre de l'écran)
  const r = grab ? null : pickMech(0, 0); aim = r ? r.mech : null; aimIds.clear();
  const tip = $('#walkTip');
  if (aim) {
    MECH[aim].items.forEach((i) => aimIds.add(i)); const m = MECH[aim], st = inter.mech[aim];
    tip.textContent = (TOUCH ? 'Touche ou glisse : ' : 'Clique ou glisse · E : ') + m.verbes[st.u < 0.5 ? 0 : 1] + ' ' + m.nom; tip.hidden = false;
  } else tip.hidden = true;
}

/* ------------------------------------------------------------------ *
 *  Mode « marcher dans le modèle » (vue à la première personne)
 *  Clavier : ZQSD / WASD / flèches · Maj = courir · glisser = regarder
 *  Téléphone : joystick à gauche, glisser à droite pour regarder
 * ------------------------------------------------------------------ */
const walk = { on: false, pos: new THREE.Vector3(), yaw: 0, pitch: 0, keys: new Set(), joy: { x: 0, y: 0 }, look: null, saved: null, t: 0 };
const EYE = 1.65, wray = new THREE.Raycaster(); let solids = [];
const TOUCH = matchMedia('(pointer: coarse)').matches;
function enterWalk() {
  if (!model || walk.on) return;
  walk.on = true; tween = null;
  walk.saved = { pos: camera.position.clone(), tgt: controls.target.clone(), fov: camera.fov };
  controls.enabled = false; camera.fov = 72; camera.near = 0.05; camera.updateProjectionMatrix();
  walk.pos.set(sizeBox.x * 0.24, EYE, sizeBox.z * 0.08); walk.yaw = Math.PI / 2; walk.pitch = -0.02;   // départ : côté est, face aux portes
  solids = []; for (const id of ['murs', 'poteaux', 'coul_mob', 'coul_fix', 'bar_mob', 'bar_fix']) itemById.get(id).nodes.forEach((n) => n.traverse((o) => { if (o.isMesh) solids.push({ o, id }); }));
  startInteractive();
  $('#walkHud').hidden = false; document.body.classList.add('walking');
  $('#walkBtn').classList.add('on'); [...$('#presets').children].forEach((b) => b.id !== 'walkBtn' && b.classList.remove('on'));
  $('#walkHint').textContent = TOUCH ? 'Joystick pour marcher · glisse pour regarder · touche ou glisse le rideau et les panneaux pour les actionner'
    : 'ZQSD ou flèches : marcher · Maj : courir · glisse : regarder · clique ou glisse le rideau et les panneaux pour les actionner · Échap : sortir';
  setPanelOpen(false); camera.clearViewOffset(); camera.updateProjectionMatrix();
}
function exitWalk(restore) {
  if (!walk.on) return;
  stopInteractive();
  walk.on = false; walk.keys.clear(); walk.joy.x = walk.joy.y = 0; walk.look = null; $('#joyKnob').style.transform = '';
  camera.near = 0.1; camera.fov = walk.saved.fov; resize();
  if (restore) { camera.position.copy(walk.saved.pos); controls.target.copy(walk.saved.tgt); }
  else { controls.target.copy(camera.position).add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(8)); }
  controls.enabled = true; controls.update();
  $('#walkHud').hidden = true; document.body.classList.remove('walking'); $('#walkBtn').classList.remove('on');
  if (restore) [...$('#presets').children].forEach((b) => b.classList.toggle('on', b.dataset.k === activePreset));
}
$('#walkExit').addEventListener('click', () => exitWalk(true));
window.addEventListener('keydown', (e) => {
  if (!walk.on) return; const c = e.code;
  if (c === 'KeyE' && inter.on && aim) { toggleMech(aim); e.preventDefault(); return; }
  if (['KeyW', 'KeyZ', 'KeyA', 'KeyQ', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(c)) { walk.keys.add(c); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => walk.keys.delete(e.code));
window.addEventListener('blur', () => walk.keys.clear());
// regarder autour : glisser sur la scène
canvas.addEventListener('pointerdown', (e) => { if (!walk.on) return; if (tryGrab(e)) return; if (!walk.look) walk.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
window.addEventListener('pointermove', (e) => {
  if (!walk.on || !walk.look || e.pointerId !== walk.look.id) return;
  const k = TOUCH ? 0.0042 : 0.0030;
  walk.yaw -= (e.clientX - walk.look.x) * k; walk.pitch = Math.max(-1.25, Math.min(1.25, walk.pitch - (e.clientY - walk.look.y) * k));
  walk.look.x = e.clientX; walk.look.y = e.clientY;
});
window.addEventListener('pointerup', (e) => { if (walk.look && e.pointerId === walk.look.id) walk.look = null; });
window.addEventListener('pointercancel', (e) => { if (walk.look && e.pointerId === walk.look.id) walk.look = null; });
// joystick tactile
{
  const joy = $('#joy'), knob = $('#joyKnob'); let jid = null;
  const move = (e) => {
    const r = joy.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    walk.joy.x = dx; walk.joy.y = dy; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; joy.setPointerCapture(e.pointerId); move(e); e.stopPropagation(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) move(e); });
  const end = (e) => { if (e.pointerId !== jid) return; jid = null; walk.joy.x = walk.joy.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
}
function blocked(dx, dz) {                                   // un mur ou un poteau est-il devant ?
  const len = Math.hypot(dx, dz); if (len < 1e-5) return false;
  wray.set(new THREE.Vector3(walk.pos.x, 0.9, walk.pos.z), new THREE.Vector3(dx / len, 0, dz / len)); wray.near = 0; wray.far = len + 0.38;
  return wray.intersectObjects(solids.filter((s) => vis.get(s.id)).map((s) => s.o), false).length > 0;
}
function stepWalk(dt) {
  const k = walk.keys, key = (...c) => c.some((x) => k.has(x)) ? 1 : 0;
  walk.yaw += (key('ArrowLeft') - key('ArrowRight')) * 1.6 * dt;
  const f = key('KeyW', 'KeyZ', 'ArrowUp') - key('KeyS', 'ArrowDown') - walk.joy.y;
  const s = key('KeyD') - key('KeyA', 'KeyQ') + walk.joy.x;
  const fwd = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)), right = new THREE.Vector3(Math.cos(walk.yaw), 0, -Math.sin(walk.yaw));
  const v = fwd.multiplyScalar(f).add(right.multiplyScalar(s)); const m = v.length(); if (m > 1) v.divideScalar(m);
  const speed = (key('ShiftLeft', 'ShiftRight') ? 3.4 : 1.7) * dt, mx = v.x * speed, mz = v.z * speed;
  if (!blocked(mx, 0)) walk.pos.x += mx;
  if (!blocked(0, mz)) walk.pos.z += mz;
  const lim = Math.max(sizeBox.x, sizeBox.z) * 2; walk.pos.x = THREE.MathUtils.clamp(walk.pos.x, -lim, lim); walk.pos.z = THREE.MathUtils.clamp(walk.pos.z, -lim, lim);
  walk.t += dt * Math.min(1, m) * 8.5;
  camera.position.set(walk.pos.x, EYE + (m > 0.05 ? Math.sin(walk.t) * 0.022 : 0), walk.pos.z);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
}

/* ------------------------------------------------------------------ *
 *  Boucle de rendu
 * ------------------------------------------------------------------ */
const tmpC = new THREE.Color(0xF9D58B);
function pulse(t) {
  const hot = new Set([selId, hoverId, ...aimIds].filter(Boolean));
  for (const [id, it] of itemById) {
    const on = hot.has(id), k = on ? 0.22 + 0.16 * Math.sin(t * 0.005) : 0;
    it.nodes.forEach((n) => n.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.emissive) { m.emissive.copy(tmpC); m.emissiveIntensity = k; } });
    }));
  }
}
renderer.setAnimationLoop((now, frame) => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mixer && playing) { mixer.update(dt * SPEEDS[speedIdx]); updateScrub(); if (action.time >= duration - 0.001 && playing && !action.isRunning()) { playing = false; refreshPlay(); } }
  stepTween(now);
  const xr = renderer.xr.isPresenting;                       // en AR : plus de ciel ni de sol, on voit la vraie pièce
  sky.visible = earth.visible = !xr; scene.fog = xr ? null : FOG;
  if (walk.on) { stepWalk(dt); if (inter.on) stepInteractive(dt); }
  if (!xr) { sky.position.copy(camera.position); skyMat.uniforms.uTime.value = now * 0.001; if (!walk.on) controls.update(); }
  window.__ar?.update(frame);
  if (model) pulse(now);
  if (grass) grass.userData.update(now * 0.001);
  renderer.render(scene, camera);
});

/* ------------------------------------------------------------------ *
 *  Divers
 * ------------------------------------------------------------------ */
window.addEventListener('keydown', (e) => {
  if (e.target?.matches?.('input, textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.key === 'Escape') { if (walk.on) exitWalk(true); select(null); $('#qrModal').hidden = true; }
});
resize();

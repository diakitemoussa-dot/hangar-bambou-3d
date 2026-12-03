import * as THREE from 'three';

/**
 * Textures réalistes (PBR : couleur + relief + rugosité) pour le mode « haute qualité » (PC).
 * Les fichiers sont dans assets/tex/ (générés par tools/make_textures.py).
 * Tout est réversible : on garde l'état d'origine de chaque matériau pour revenir au mode standard.
 */
const DIR = 'assets/tex/';
// tile = taille réelle (en mètres) d'un motif ; absent = on garde les UV du fichier (bambou, natte)
const SPEC = {
  Bambou_dore:    { c: 'bamboo_dore.jpg',  n: 'bamboo_n.png', r: 'bamboo_r.jpg', ns: 0.9, white: true },
  Bambou_sec2:    { c: 'bamboo_sec.jpg',   n: 'bamboo_n.png', r: 'bamboo_r.jpg', ns: 0.9, white: true },
  Bambou_creme2:  { c: 'bamboo_creme.jpg', n: 'bamboo_n.png', r: 'bamboo_r.jpg', ns: 0.9, white: true },
  Carrelage_bois: { c: 'floor_c.jpg', n: 'floor_n.png', r: 'floor_r.jpg', tile: 1.2, ns: 1.0, white: true },
  Enduit_blanc:   { c: 'plaster_c.jpg', n: 'plaster_n.png', tile: 1.6, ns: 0.7, rough: 0.92 },
  Enduit_creme:   { c: 'plaster_c.jpg', n: 'plaster_n.png', tile: 1.6, ns: 0.7, rough: 0.92 },
  Porte_noire:    { c: 'wood_c.jpg', n: 'wood_n.png', r: 'wood_r.jpg', tile: 1.0, ns: 1.0, white: true },
  Bois_sombre:    { c: 'wood_c.jpg', n: 'wood_n.png', r: 'wood_r.jpg', tile: 1.0, ns: 1.0, white: true },
  Cordage_tresse: { c: 'rope_c.jpg', n: 'rope_n.png', tile: 0.18, ns: 1.3, white: true },
  Plastique_gris: { n: 'plastic_n.png', r: 'plastic_r.jpg', tile: 1.4, ns: 0.9 },
  Fibre_1_natte_rayee: { n: 'natte_n.png', ns: 1.0 },
};
// gazon (plaques vertes = matériau Carrelage_bois.003) : couleur de base partout, relief en mode HD
const LAWN_BASE = { c: 'lawn_c.jpg', tile: 0.4, white: true };
const LAWN_HD = { ...LAWN_BASE, n: 'lawn_n.png', ns: 0.9 };
// pierre : le matériau Carrelage_bois.002 (le chemin, non vert) devient un dallage de pierre grise, comme dans la vidéo
const STONE_BASE = { c: 'stone_c.jpg', tile: 2.4, white: true };
const STONE_HD = { ...STONE_BASE, n: 'stone_n.png', ns: 1.0 };
const isGreen = (m) => m.color.g > m.color.r * 1.05;


export class HQTextures {
  constructor({ renderer, sun, earth }) {
    this.renderer = renderer; this.sun = sun; this.earth = earth;
    this.loader = new THREE.TextureLoader(); this.cache = new Map(); this.saved = new Map(); this.baseOf = new Map(); this.on = false; this.uvDone = false;
    this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }

  /** Projection d'UV « boîte » (en mètres) pour les objets sans UV : murs, sol, bâche, cordages. À faire à l'état final de l'animation. */
  prepareUV(root) {
    if (this.uvDone) return; this.uvDone = true; root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.normal) return;
      const uvA = o.geometry.attributes.uv;
      if (uvA) {                                                       // des UV existent : on les garde sauf s'ils sont dégénérés (tous identiques, ex. morceaux fusionnés sans dépliage)
        let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
        for (let i = 0; i < uvA.count; i++) { const u = uvA.getX(i), v = uvA.getY(i); if (u < a) a = u; if (u > b) b = u; if (v < c) c = v; if (v > d) d = v; }
        if (b - a > 1e-4 || d - c > 1e-4) return;
      }
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = new Float32Array(pos.count * 2);
      nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
        if (ay >= ax && ay >= az) { uv[2 * i] = p.x; uv[2 * i + 1] = p.z; }        // dessus / dessous : (x, z)
        else if (ax >= az) { uv[2 * i] = p.z; uv[2 * i + 1] = p.y; }               // face est / ouest : (z, y)
        else { uv[2 * i] = p.x; uv[2 * i + 1] = p.y; }                              // face nord / sud : (x, y)
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    });
  }

  _tex(file, srgb, tile) {
    const key = file + '|' + tile;
    if (!this.cache.has(key)) {
      this.cache.set(key, this.loader.loadAsync(DIR + file).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; t.flipY = false;     // même convention d'UV que le GLB
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        if (tile) t.repeat.set(1 / tile, 1 / tile); return t;
      }).catch((e) => { console.warn('texture absente :', file, e); return null; }));
    }
    return this.cache.get(key);
  }

  _specFor(m) {
    if (SPEC[m.name]) return SPEC[m.name];
    if (m.name.startsWith('Carrelage_bois.')) return isGreen(m) ? LAWN_HD : STONE_HD;      // plaques vertes = gazon, les autres = pierre
    return null;
  }
  _baseSpecFor(m) { return m.name.startsWith('Carrelage_bois.') ? (isGreen(m) ? LAWN_BASE : STONE_BASE) : null; }

  async _apply(m, spec, force = false) {
    if (!this.saved.has(m)) this.saved.set(m, { map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, color: m.color.clone(), roughness: m.roughness, ns: m.normalScale.clone() });
    const [c, n, r] = await Promise.all([spec.c && this._tex(spec.c, true, spec.tile), spec.n && this._tex(spec.n, false, spec.tile), spec.r && this._tex(spec.r, false, spec.tile)]);
    if (!this.on && !force) return;                              // l'utilisateur a rebasculé entre-temps
    if (c) { m.map = c; if (spec.white) m.color.set(0xffffff); }
    if (n) { m.normalMap = n; m.normalScale.set(spec.ns ?? 1, spec.ns ?? 1); }
    if (r) { m.roughnessMap = r; m.roughness = 1; } else if (spec.rough !== undefined) m.roughness = spec.rough;
    m.needsUpdate = true;
  }

  _revert(m) {
    const s = this.saved.get(m); if (!s) return;
    m.map = s.map; m.normalMap = s.normalMap; m.roughnessMap = s.roughnessMap; m.color.copy(s.color); m.roughness = s.roughness; m.normalScale.copy(s.ns); m.needsUpdate = true;
  }

  /** Texture de base, toujours appliquée (téléphone compris) : le gazon sur Carrelage_bois.003. */
  async applyBase(model) {
    this.prepareUV(model); const jobs = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { const s = this._baseSpecFor(m); if (s) { this.baseOf.set(m, s); jobs.push(this._apply(m, s, true)); } });
    });
    await Promise.all(jobs);
  }

  async enable(model) {
    this.on = true; this.prepareUV(model); const jobs = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { const s = this._specFor(m); if (s) jobs.push(this._apply(m, s)); });
    });
    // ombres plus nettes
    this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    await Promise.all(jobs);
  }

  disable() {
    this.on = false; for (const m of this.saved.keys()) this._revert(m);
    for (const [m, spec] of this.baseOf) this._apply(m, spec, true);                // on garde le gazon de base (sans relief)
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
  }
}

import * as THREE from 'three';

/**
 * Réalité augmentée, selon l'appareil :
 *  - Android + Chrome (WebXR)  : le modèle réel (avec les éléments cachés) se pose sur le sol, on le tourne, on le réduit, on lance l'animation.
 *  - Android sans WebXR        : ouverture de Google Scene Viewer (GLB).
 *  - iPhone / iPad             : AR Quick Look (fichier USDZ).
 *  - Ordinateur                : fenêtre avec un code QR à scanner avec le téléphone.
 */
const $ = (s) => document.querySelector(s);
const UA = navigator.userAgent || '';
const IS_IOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/i.test(UA);

export class ARController {
  constructor(o) {
    Object.assign(this, o);
    this.session = null; this.hitSource = null; this.placed = false; this.scale = 0.08; this.baseScale = 0.08;
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.18, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xF9D58B, side: THREE.DoubleSide }));
    this.reticle.matrixAutoUpdate = false; this.reticle.visible = false; this.scene.add(this.reticle);
    // échelle de départ : le hangar tient dans environ 1,2 m
    this.baseScale = THREE.MathUtils.clamp(1.2 / Math.max(1, this.footprint), 0.02, 0.5);
    this._bindOverlay(); this._bindQr();
  }

  /* ------------------------------ point d'entrée ------------------------------ */
  async start() {
    if (IS_IOS) return this._quickLook();
    if (IS_ANDROID || (navigator.xr && matchMedia('(pointer: coarse)').matches)) {
      if (navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar').catch(() => false))) {
        try { return await this._startXR(); } catch (e) { console.warn('WebXR impossible', e); }
      }
      if (IS_ANDROID) return this._sceneViewer();
    }
    this._showQr();
  }

  /* ------------------------------ iPhone : Quick Look ------------------------------ */
  _quickLook() {
    const a = document.createElement('a');
    if (!a.relList || !a.relList.supports || !a.relList.supports('ar')) { this.toast('Ouvre cette page avec Safari pour voir le hangar en AR.'); return; }
    a.rel = 'ar'; a.href = new URL(this.usdz, location.href).href + '#allowsContentScaling=1';
    const img = document.createElement('img'); img.alt = ''; img.width = img.height = 1; img.style.cssText = 'position:absolute;opacity:0;pointer-events:none';
    a.append(img); document.body.append(a); a.click(); setTimeout(() => a.remove(), 1500);
  }

  /* ------------------------------ Android sans WebXR : Scene Viewer ------------------------------ */
  _sceneViewer() {
    const file = new URL(this.glb, location.href).href;
    const q = `file=${encodeURIComponent(file)}&mode=ar_preferred&resizable=true&title=${encodeURIComponent('Hangar en bambou')}`;
    location.href = `intent://arvr.google.com/scene-viewer/1.0?${q}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent('https://arvr.google.com/scene-viewer?' + q)};end;`;
  }

  /* ------------------------------ Android : WebXR ------------------------------ */
  async _startXR() {
    const overlay = $('#arOverlay'); overlay.hidden = false;
    const session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'light-estimation'], domOverlay: { root: overlay },
    }).catch((e) => { overlay.hidden = true; throw e; });
    this.session = session; this.placed = false;
    this.renderer.xr.setReferenceSpaceType('local');
    await this.renderer.xr.setSession(session);
    this.controls.enabled = false; this.root.visible = false;
    this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this._setScale(this.baseScale);
    $('#arHint').textContent = 'Bouge doucement ton téléphone pour repérer le sol.';
    session.requestReferenceSpace('viewer').then((vs) => session.requestHitTestSource({ space: vs })).then((src) => { this.hitSource = src; });
    session.addEventListener('select', this._onSelect = () => {
      if (!this.reticle.visible || this.placed) return;
      this.root.position.setFromMatrixPosition(this.reticle.matrix); this.root.visible = true; this.placed = true; this.reticle.visible = false;
      $('#arHint').textContent = 'Hangar posé ! Tourne-le, réduis-le ou lance le montage.';
    });
    session.addEventListener('end', () => this._endXR());
    this.onSessionChange?.(true);
  }
  _endXR() {
    this.session = null; this.hitSource?.cancel?.(); this.hitSource = null; this.reticle.visible = false; this.placed = false;
    $('#arOverlay').hidden = true;
    this.root.visible = true; this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this._setScale(1);
    this.controls.enabled = true; this.onSessionChange?.(false);
  }
  update(frame) {
    if (!frame || !this.hitSource || this.placed) return;
    const ref = this.renderer.xr.getReferenceSpace(); const hits = frame.getHitTestResults(this.hitSource);
    if (hits.length) { const pose = hits[0].getPose(ref); this.reticle.visible = true; this.reticle.matrix.fromArray(pose.transform.matrix); if (!this._seen) { this._seen = true; $('#arHint').textContent = 'Touche l’écran pour poser le hangar.'; } }
    else this.reticle.visible = false;
  }
  _setScale(s) {
    this.scale = THREE.MathUtils.clamp(s, 0.01, 1.5); this.root.scale.setScalar(this.scale);
    const k = this.scale, c = this.sun.shadow.camera, S = this.shadow;     // l'ombre suit l'échelle, sinon elle devient floue
    c.left = -S.half * k; c.right = S.half * k; c.top = S.half * k; c.bottom = -S.half * k; c.near = S.near * k; c.far = S.far * k; c.updateProjectionMatrix();
  }
  _bindOverlay() {
    const ov = $('#arOverlay'); ov.addEventListener('beforexrselect', (e) => e.preventDefault());
    const on = (id, fn) => { const b = $(id); b.addEventListener('beforexrselect', (e) => e.preventDefault()); b.addEventListener('click', fn); };
    on('#arExit', () => this.session?.end());
    on('#arRotL', () => { this.root.rotation.y += Math.PI / 12; }); on('#arRotR', () => { this.root.rotation.y -= Math.PI / 12; });
    on('#arMinus', () => this._setScale(this.scale * 0.8)); on('#arPlus', () => this._setScale(this.scale * 1.25));
    on('#arReal', () => { const real = Math.abs(this.scale - 1) < 0.01; this._setScale(real ? this.baseScale : 1); $('#arReal').textContent = real ? 'Taille réelle' : 'Petite taille'; });
    on('#arPlay', () => this.togglePlay());
    on('#arMove', () => { this.placed = false; this._seen = false; this.root.visible = false; $('#arHint').textContent = 'Vise un nouvel endroit puis touche l’écran.'; });
  }

  /* ------------------------------ ordinateur : QR ------------------------------ */
  _bindQr() {
    $('#qrClose').addEventListener('click', () => { $('#qrModal').hidden = true; });
    $('#qrModal').addEventListener('click', (e) => { if (e.target.id === 'qrModal') $('#qrModal').hidden = true; });
    $('#qrCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('#qrUrl').value); } catch { $('#qrUrl').select(); document.execCommand?.('copy'); }
      $('#qrCopy').textContent = 'Lien copié ✓'; setTimeout(() => { $('#qrCopy').textContent = 'Copier le lien'; }, 1800);
    });
  }
  _showQr() {
    const url = location.origin === 'null' || location.protocol === 'file:' ? location.href : location.origin + location.pathname;
    $('#qrUrl').value = url;
    try {
      const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
      $('#qrBox').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
      const svg = $('#qrBox svg'); if (svg) { svg.querySelectorAll('[fill="#000000"]').forEach((p) => p.setAttribute('fill', '#3e2e45')); }
    } catch (e) { $('#qrBox').textContent = 'Code indisponible : copie le lien ci-dessous.'; }
    $('#qrModal').hidden = false;
  }
}

// =============================================================================
// THUMBNAIL GENERATOR LAZY (IntersectionObserver, MÁX. 2/FRAME) + PREVIEW 360°
// =============================================================================
import { COLOR_PALETTE, LIGHT_PALETTE, MOUNT_LABELS } from './constants.js';
import { disposeObject3D, makeCanvasTex, applyStudioEnvironment } from './materials.js';

export const thumbCache = new Map();

export class ThumbnailGenerator {
  constructor(THREE, buildModel) {
    this.THREE = THREE;
    this.buildModel = buildModel;
    this.size = 140;
    this.queue = [];
    this.enqueued = new Set();
    this.rafScheduled = false;
    this.observer = null;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(this.size, this.size);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    applyStudioEnvironment(this.renderer, this.scene, 0.78);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.05, 30);

    const amb = new THREE.AmbientLight('#ffffff', 1.1);
    const hemi = new THREE.HemisphereLight('#f8fafc', '#475569', 0.85);
    const key = new THREE.DirectionalLight('#ffffff', 1.6);
    key.position.set(2.5, 4.0, 3.2);
    const rim = new THREE.DirectionalLight('#e2e8f0', 0.65);
    rim.position.set(-2.5, 2.0, -2.5);
    this.scene.add(amb, hemi, key, rim);

    const shadowTex = makeCanvasTex(128, (ctx, s) => {
      const grd = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
      grd.addColorStop(0, 'rgba(2, 6, 23, 0.50)');
      grd.addColorStop(0.65, 'rgba(2, 6, 23, 0.16)');
      grd.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, s, s);
    });
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.userData.shared = true;
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    shadowMat.userData.shared = true;
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.contactShadow);
  }

  getCacheKey(catalogItem, colorHex = catalogItem.defaultColor) {
    return `${catalogItem.id}_${colorHex}`;
  }

  renderItem(catalogItem, colorHex = catalogItem.defaultColor) {
    const key = this.getCacheKey(catalogItem, colorHex);
    if (thumbCache.has(key)) return thumbCache.get(key);

    const THREE = this.THREE;
    const { group } = this.buildModel(catalogItem.id, colorHex, { forPreview: true });
    this.scene.add(group);
    group.updateMatrixWorld(true);

    const box3 = new THREE.Box3().setFromObject(group);
    const center = box3.getCenter(new THREE.Vector3());
    const size = box3.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.15);

    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.48;

    if (catalogItem.placement === 'wall') {
      this.contactShadow.visible = false;
      this.camera.position.set(center.x + dist * 0.22, center.y + dist * 0.10, center.z + dist * 0.98);
    } else if (catalogItem.placement === 'ceiling') {
      this.contactShadow.visible = false;
      this.camera.position.set(center.x + dist * 0.65, center.y - dist * 0.28, center.z + dist * 0.72);
    } else if (catalogItem.id.startsWith('rug_') || catalogItem.id === 'doormat_coir' || catalogItem.id === 'yoga_mat_flat' || catalogItem.id === 'bath_mat_plush') {
      this.contactShadow.visible = false;
      this.camera.position.set(center.x, center.y + dist * 0.92, center.z + dist * 0.55);
    } else if (catalogItem.placement === 'tabletop' && box3.min.y < -0.05) {
      // Plantas pendentes de prateleira com ramos caindo abaixo de y=0
      this.contactShadow.visible = false;
      this.camera.position.set(center.x + dist * 0.58, center.y + dist * 0.14, center.z + dist * 0.90);
    } else {
      this.contactShadow.visible = true;
      this.contactShadow.position.set(center.x, box3.min.y + 0.002, center.z);
      this.contactShadow.scale.set(Math.max(size.x, size.z) * 1.35, Math.max(size.x, size.z) * 1.35, 1);
      this.camera.position.set(center.x + dist * 0.72, center.y + dist * 0.48, center.z + dist * 0.76);
    }

    this.camera.lookAt(center);
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');

    this.scene.remove(group);
    disposeObject3D(group);
    thumbCache.set(key, url);
    return url;
  }

  resetObserver(scrollRoot) {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.queue.length = 0;
    this.enqueued.clear();

    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const img = entry.target;
        this.observer.unobserve(img);
        const item = img._catalogItem;
        if (!item) continue;
        const key = this.getCacheKey(item);
        if (thumbCache.has(key)) {
          img.src = thumbCache.get(key);
          img.classList.add('loaded');
          img.parentElement?.classList.remove('thumb-placeholder');
          continue;
        }
        if (!this.enqueued.has(img)) {
          this.enqueued.add(img);
          this.queue.push({ img, item });
        }
      }
      this.scheduleFlush();
    }, {
      root: scrollRoot,
      rootMargin: '140px 0px'
    });
  }

  observe(img, catalogItem) {
    const key = this.getCacheKey(catalogItem);
    if (thumbCache.has(key)) {
      img.src = thumbCache.get(key);
      img.classList.add('loaded');
      img.parentElement?.classList.remove('thumb-placeholder');
      return;
    }
    img._catalogItem = catalogItem;
    if (this.observer) this.observer.observe(img);
  }

  scheduleFlush() {
    if (this.rafScheduled || this.queue.length === 0) return;
    this.rafScheduled = true;
    requestAnimationFrame(() => {
      this.rafScheduled = false;
      let rendered = 0;
      while (rendered < 1 && this.queue.length > 0) {
        const entry = this.queue.shift();
        this.enqueued.delete(entry.img);
        if (!entry.img.isConnected) continue;
        const url = this.renderItem(entry.item);
        entry.img.src = url;
        entry.img.classList.add('loaded');
        entry.img.parentElement?.classList.remove('thumb-placeholder');
        rendered++;
      }
      if (this.queue.length > 0) this.scheduleFlush();
    });
  }
}

export function createPreviewModal(THREE, buildModel, onAddItem) {
  const previewModal = {
    el: document.getElementById('preview-modal'),
    canvas: document.getElementById('pm-canvas'),
    renderer: null,
    scene: null,
    camera: null,
    stageGroup: null,
    currentItem: null,
    selectedColor: '#f1f5f9',
    rotY: 0.55,
    rotX: 0.22,
    zoom: 1.0,
    autoRotate: true,
    dragging: false,
    lastX: 0,
    lastY: 0,
    rafId: null,
    baseDist: 2.0,
    targetY: 0.4,

    init() {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.scene = new THREE.Scene();
      applyStudioEnvironment(this.renderer, this.scene, 0.85);
      this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 30);

      this.scene.add(new THREE.AmbientLight('#ffffff', 1.05));
      this.scene.add(new THREE.HemisphereLight('#f8fafc', '#334155', 0.85));
      const key = new THREE.DirectionalLight('#ffffff', 1.6);
      key.position.set(2.5, 4.0, 3.0);
      const rim = new THREE.DirectionalLight('#d6d3d1', 0.65);
      rim.position.set(-2.5, 1.5, -2.5);
      this.scene.add(key, rim);

      const baseDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.0, 0.03, 40),
        new THREE.MeshStandardMaterial({ color: '#D8D1C4', roughness: 0.85, metalness: 0.05, transparent: true, opacity: 0.85 })
      );
      baseDisc.position.y = -0.02;
      this.scene.add(baseDisc);
      this.baseDisc = baseDisc;

      this.stageGroup = new THREE.Group();
      this.scene.add(this.stageGroup);

      this.canvas.addEventListener('pointerdown', (e) => {
        this.dragging = true;
        this.autoRotate = false;
        this.updateAutoBtn();
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      });
      window.addEventListener('pointermove', (e) => {
        if (!this.dragging) return;
        this.rotY += (e.clientX - this.lastX) * 0.012;
        this.rotX = THREE.MathUtils.clamp(this.rotX + (e.clientY - this.lastY) * 0.008, -0.45, 0.95);
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      });
      window.addEventListener('pointerup', () => { this.dragging = false; });
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.zoom = THREE.MathUtils.clamp(this.zoom + (e.deltaY > 0 ? 0.1 : -0.1), 0.65, 1.75);
      }, { passive: false });
    },

    updateAutoBtn() {
      const b = document.getElementById('pm-autorotate');
      b.textContent = `Auto-giro: ${this.autoRotate ? 'ON' : 'OFF'}`;
      b.classList.toggle('active', this.autoRotate);
    },

    rebuildMesh() {
      while (this.stageGroup.children.length) {
        const old = this.stageGroup.children[0];
        this.stageGroup.remove(old);
        disposeObject3D(old);
      }
      if (!this.currentItem) return;

      const { group } = buildModel(this.currentItem.id, this.selectedColor, { forPreview: true });
      group.updateMatrixWorld(true);
      const box3 = new THREE.Box3().setFromObject(group);
      const center = box3.getCenter(new THREE.Vector3());
      const size = box3.getSize(new THREE.Vector3());

      group.position.set(-center.x, -box3.min.y, -center.z);
      this.stageGroup.add(group);

      const maxDim = Math.max(size.x, size.y, size.z, 0.25);
      const isTrailingPlant = this.currentItem.placement === 'tabletop' && box3.min.y < -0.05;
      if (isTrailingPlant) {
        group.position.y = -center.y + size.y * 0.5;
      }
      this.baseDisc.visible = this.currentItem.placement !== 'wall' && this.currentItem.placement !== 'ceiling' && !isTrailingPlant;
      this.baseDisc.scale.setScalar(Math.max(0.45, Math.max(size.x, size.z) * 0.85));
      this.baseDist = maxDim * 1.95;
      this.targetY = size.y * 0.48;
    },

    open(catalogItem) {
      if (!this.renderer) this.init();
      this.currentItem = catalogItem;
      this.selectedColor = catalogItem.defaultColor;
      this.rotY = catalogItem.placement === 'wall' ? 0.22 : 0.55;
      this.rotX = catalogItem.placement === 'ceiling' ? -0.18 : 0.22;
      this.zoom = 1.0;
      this.autoRotate = true;
      this.updateAutoBtn();

      document.getElementById('pm-title').textContent = catalogItem.name;
      document.getElementById('pm-subtitle').textContent = `${catalogItem.dims} • ${MOUNT_LABELS[catalogItem.placement] || 'Chão'}`;
      document.getElementById('pm-dim-wp').textContent = `${Math.round(catalogItem.w * 100)} × ${Math.round(catalogItem.d * 100)} cm`;
      document.getElementById('pm-dim-h').textContent = `${Math.round(catalogItem.h * 100)} cm`;
      document.getElementById('pm-mount').textContent = MOUNT_LABELS[catalogItem.placement] || 'Chão';

      const pal = catalogItem.isLight ? LIGHT_PALETTE : COLOR_PALETTE;
      const cWrap = document.getElementById('pm-colors');
      cWrap.innerHTML = '';
      pal.forEach(hex => {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.setAttribute('aria-label', `Cor ${hex}`);
        sw.className = 'swatch w-6 h-6 rounded-full border border-[#7A736A] cursor-pointer transition' + (hex.toLowerCase() === this.selectedColor.toLowerCase() ? ' active' : '');
        sw.style.background = hex;
        sw.onclick = () => {
          this.selectedColor = hex;
          cWrap.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
          sw.classList.add('active');
          this.rebuildMesh();
        };
        cWrap.appendChild(sw);
      });

      this.rebuildMesh();
      this.el.classList.remove('hidden');
      this.el.classList.add('flex');

      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.renderer.setSize(rect.width, rect.height, false);
      this.camera.aspect = rect.width / rect.height;
      this.camera.updateProjectionMatrix();

      const loop = () => {
        if (this.el.classList.contains('hidden')) return;
        if (this.autoRotate && !this.dragging) this.rotY += 0.012;
        const d = this.baseDist * this.zoom;
        this.camera.position.set(
          Math.sin(this.rotY) * Math.cos(this.rotX) * d,
          this.targetY + Math.sin(this.rotX) * d,
          Math.cos(this.rotY) * Math.cos(this.rotX) * d
        );
        this.camera.lookAt(0, this.targetY, 0);
        this.renderer.render(this.scene, this.camera);
        this.rafId = requestAnimationFrame(loop);
      };
      cancelAnimationFrame(this.rafId);
      loop();
    },

    close() {
      this.el.classList.add('hidden');
      this.el.classList.remove('flex');
      cancelAnimationFrame(this.rafId);
    },

    isOpen() {
      return !this.el.classList.contains('hidden');
    }
  };

  document.getElementById('pm-close').onclick = () => previewModal.close();
  document.getElementById('pm-cancel').onclick = () => previewModal.close();
  document.getElementById('pm-autorotate').onclick = () => {
    previewModal.autoRotate = !previewModal.autoRotate;
    previewModal.updateAutoBtn();
  };
  document.getElementById('pm-add').onclick = () => {
    if (!previewModal.currentItem) return;
    onAddItem(previewModal.currentItem, previewModal.selectedColor);
    previewModal.close();
  };
  previewModal.el.addEventListener('click', (e) => {
    if (e.target.id === 'preview-modal') previewModal.close();
  });

  return previewModal;
}

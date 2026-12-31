// =============================================================================
// MODO PRIMEIRA PESSOA (1,60 m) — COLISÃO, AGACHAR, JOYSTICK, MINIMAPA, PORTAS
// =============================================================================
import { ROOM_W, ROOM_D, HALF_W, HALF_D } from './constants.js';

export function createFpMode(deps) {
  const {
    THREE, canvas, camera, controls, sidebar,
    CZ_WORLD, BN_WORLD, QT_WORLD, roomState,
    getSceneItems, getDoorOpen, getSidebarOpen, setSidebarOpen,
    clearCamAnim, selectItem, showToast,
    shouldStartLook, onShortEmptyClick
  } = deps;

  const fpMode = {
    active: false,
    personHeight: 1.60,
    eyeDrop: 0.12,
    radius: 0.21,
    pos: new THREE.Vector3(-0.55, 0, -0.65),
    vel: new THREE.Vector2(0, 0),
    yaw: -2.42,
    pitch: -0.05,
    fov: 62,
    crouching: false,
    furnitureCollision: true,
    currentFloorY: 0,
    currentEyeOffset: 1.48,
    bobPhase: 0,
    bobAmp: 0,
    keys: { w: false, a: false, s: false, d: false, shift: false },
    joyVec: new THREE.Vector2(0, 0),
    joyPointerId: null,
    lookPointerId: null,
    lastLookX: 0,
    lastLookY: 0,
    lookStartX: 0,
    lookStartY: 0,
    lookDidDrag: false,
    isPointerLocked: false,
    savedOrbit: null,
    transition: null, // voo de câmera entrando/saindo do FPS
    savedSidebarOpen: true,
    minimapCtx: null,

    getWalkableRects() {
      const r = this.radius;
      const doorOpen = getDoorOpen();
      const rects = [
        { minX: -HALF_W + r, maxX: HALF_W - r, minZ: -HALF_D + r, maxZ: HALF_D - r },
        { minX: -1.45 + r, maxX: -0.58 - r, minZ: HALF_D - 0.30, maxZ: CZ_WORLD.minZ + 0.30 },
        { minX: CZ_WORLD.minX + r, maxX: CZ_WORLD.maxX - r, minZ: CZ_WORLD.minZ + r, maxZ: CZ_WORLD.maxZ - r },
        { minX: BN_WORLD.minX + r, maxX: BN_WORLD.maxX - r, minZ: BN_WORLD.minZ + r, maxZ: BN_WORLD.maxZ - r }
      ];
      if (!roomState.bathDoorEnabled || doorOpen) {
        rects.push({ minX: 0.64 + r, maxX: 1.36 - r, minZ: BN_WORLD.maxZ - 0.30, maxZ: -HALF_D + 0.30 });
      }
      if (doorOpen) {
        rects.push({ minX: -1.35 + r, maxX: -0.52 - r, minZ: QT_WORLD.maxZ - 0.30, maxZ: -HALF_D + 0.30 });
        rects.push({ minX: QT_WORLD.minX + r, maxX: QT_WORLD.maxX - r, minZ: QT_WORLD.minZ + r, maxZ: QT_WORLD.maxZ - r });
      }
      return rects;
    },

    isInsideWalkable(x, z) {
      const rects = this.getWalkableRects();
      for (let i = 0; i < rects.length; i++) {
        const b = rects[i];
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true;
      }
      return false;
    },

    hitsFurnitureItem(item, x, z, floorY) {
      if (!item || !item.group.visible) return false;
      if (item.placement === 'wall' || item.placement === 'tabletop' || item.placement === 'ceiling') return false;
      if (item.catalogId.startsWith('rug_') || item.catalogId === 'orig_bathmat' || item.catalogId === 'doormat_coir' || item.catalogId === 'yoga_mat_flat' || item.catalogId === 'bath_mat_plush') return false;
      if (Math.abs(item.group.position.y - floorY) > 0.35) return false;
      const h = (item.meta.h || 0.5) * item.scale;
      if (h < 0.12) return false;

      const dx = x - item.group.position.x;
      const dz = z - item.group.position.z;
      const rot = item.group.rotation.y;
      const cos = Math.cos(-rot);
      const sin = Math.sin(-rot);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;

      const pad = 0.15;
      const hw = item.meta.w * 0.5 * item.scale + pad;
      const hd = item.meta.d * 0.5 * item.scale + pad;
      return Math.abs(lx) < hw && Math.abs(lz) < hd;
    },

    canStepTo(nx, nz, fromX, fromZ) {
      if (!this.isInsideWalkable(nx, nz)) return false;
      if (!this.furnitureCollision) return true;
      const targetY = this.getFloorInfoAt(nx, nz).y;
      const curY = this.getFloorInfoAt(fromX, fromZ).y;
      const items = getSceneItems();
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (this.hitsFurnitureItem(it, fromX, fromZ, curY)) continue;
        if (this.hitsFurnitureItem(it, nx, nz, targetY)) return false;
      }
      return true;
    },

    getFloorInfoAt(x, z) {
      if (z < -HALF_D - 0.08) {
        if (x >= BN_WORLD.minX - 0.05) {
          return { y: BN_WORLD.floorY, name: 'Banheiro', label: 'Piso +12 cm' };
        }
        return { y: QT_WORLD.floorY, name: 'Quintal', label: 'Piso -2,5 cm' };
      }
      if (z > HALF_D + 0.05) {
        if (z < CZ_WORLD.minZ + 0.36 && x <= -0.52) {
          return { y: CZ_WORLD.floorY + 0.15, name: 'Degrau Cozinha', label: 'Piso -15 cm' };
        }
        return { y: CZ_WORLD.floorY, name: 'Cozinha', label: 'Piso -30 cm' };
      }
      return { y: 0, name: 'Quarto', label: 'Piso 0 cm' };
    },

    findNearestFreePoint(startX, startZ) {
      if (this.canStepTo(startX, startZ, startX, startZ)) return { x: startX, z: startZ };
      const candidates = [
        [-0.45, -0.55], [-0.25, -0.15], [-0.55, -0.95], [0.25, -0.45],
        [-0.10, 0.20], [0.00, 3.60], [0.95, -2.90]
      ];
      for (const [cx, cz] of candidates) {
        if (this.canStepTo(cx, cz, cx, cz)) return { x: cx, z: cz };
      }
      return { x: -0.45, z: -0.55 };
    },

    updateHeightUI() {
      const standEye = Math.max(0.95, this.personHeight - this.eyeDrop);
      const curEye = this.crouching ? Math.max(0.82, standEye - 0.43) : standEye;
      const hTxt = this.personHeight.toFixed(2).replace('.', ',') + 'm';
      const eyeTxt = curEye.toFixed(2).replace('.', ',');
      document.getElementById('fp-h-val').textContent = hTxt;
      document.getElementById('fp-eye-info').textContent = this.crouching
        ? `Agachado / Sentado • Olhos ${eyeTxt} m`
        : `Altura ${this.personHeight.toFixed(2).replace('.', ',')} m • Olhos ${eyeTxt} m`;
      document.getElementById('fp-btn-crouch').classList.toggle('active', this.crouching);
    },

    // Voo suave de câmera entre a vista orbital e o FPS (sem teleporte).
    startTransition(mode, toPos, toQuat, toFov, onDone) {
      this.transition = {
        mode, t: 0, dur: 1.5, startAt: performance.now(),
        fromPos: camera.position.clone(),
        fromQuat: camera.quaternion.clone(),
        fromFov: camera.fov,
        toPos: toPos.clone(), toQuat: toQuat.clone(), toFov,
        onDone
      };
    },

    stepTransition(dt) {
      const tr = this.transition;
      // relógio real (não acumula dt): um frame pesado no clique não vira salto
      tr.t = Math.min(1, (performance.now() - tr.startAt) / (tr.dur * 1000));
      // smootherstep: acelera e desacelera sem tranco nas pontas
      const e = tr.t * tr.t * tr.t * (tr.t * (tr.t * 6 - 15) + 10);
      // arco leve: sobe um pouco no meio do caminho, como um drone pousando
      camera.position.lerpVectors(tr.fromPos, tr.toPos, e);
      camera.position.y += Math.sin(e * Math.PI) * 0.35;
      camera.quaternion.slerpQuaternions(tr.fromQuat, tr.toQuat, e);
      camera.fov = tr.fromFov + (tr.toFov - tr.fromFov) * e;
      camera.updateProjectionMatrix();
      if (tr.t >= 1) {
        this.transition = null;
        camera.position.copy(tr.toPos);
        camera.quaternion.copy(tr.toQuat);
        camera.fov = tr.toFov;
        camera.updateProjectionMatrix();
        if (tr.onDone) tr.onDone();
      }
    },

    enter() {
      if (this.active) return;
      this.active = true;
      clearCamAnim();
      selectItem(null);

      this.savedOrbit = {
        pos: camera.position.clone(),
        target: controls.target.clone(),
        fov: camera.fov
      };
      this.savedSidebarOpen = getSidebarOpen();

      const free = this.findNearestFreePoint(-0.55, -0.65);
      this.pos.set(free.x, 0, free.z);
      this.vel.set(0, 0);
      this.yaw = -2.42;
      this.pitch = -0.04;
      this.crouching = false;

      const info = this.getFloorInfoAt(this.pos.x, this.pos.z);
      this.currentFloorY = info.y;
      this.currentEyeOffset = this.personHeight - this.eyeDrop;
      this.updateHeightUI();
      this.syncHUDButtons();

      controls.enabled = false;
      // Trocar a ordem de rotação recalcula a orientação e faz o quarto
      // "tremer" no primeiro frame do voo: guarda e restaura o quaternion.
      const quatAntes = camera.quaternion.clone();
      camera.rotation.order = 'YXZ';
      camera.quaternion.copy(quatAntes);

      const eyePos = new THREE.Vector3(this.pos.x, this.currentFloorY + this.currentEyeOffset, this.pos.z);
      const eyeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));

      this.startTransition('enter', eyePos, eyeQuat, this.fov, () => {
        if (getSidebarOpen()) {
          setSidebarOpen(false);
          sidebar.classList.add('-translate-x-[120%]');
        }
        sidebar.classList.remove('fp-sidebar-open');
        document.querySelector('header').classList.add('hidden');
        document.getElementById('hint-bar').classList.add('hidden');
        document.getElementById('fp-hud').classList.remove('hidden');
        this.applyCameraTransform();
        showToast('Modo Pessoa (1,60 m): WASD anda, K catálogo, C agacha, E portas, X colisão, F mouse');
      });
    },

    exit() {
      if (!this.active) return;
      this.clearInputs();

      if (document.pointerLockElement === canvas) {
        try { document.exitPointerLock(); } catch {}
      }

      document.getElementById('fp-hud').classList.add('hidden');
      sidebar.classList.remove('fp-sidebar-open');

      const orbit = this.savedOrbit;
      const finish = () => {
        this.active = false;
        document.querySelector('header').classList.remove('hidden');
        document.getElementById('hint-bar').classList.remove('hidden');
        if (this.savedSidebarOpen) {
          setSidebarOpen(true);
          sidebar.classList.remove('-translate-x-[120%]');
        }
        const quatFim = camera.quaternion.clone();
        camera.rotation.order = 'XYZ';
        camera.quaternion.copy(quatFim);
        if (orbit) {
          camera.fov = orbit.fov;
          camera.position.copy(orbit.pos);
          controls.target.copy(orbit.target);
          camera.updateProjectionMatrix();
        }
        controls.enabled = true;
        controls.update();
        showToast('Voltou para a câmera 3D orbital');
      };

      if (!orbit) { finish(); return; }

      // Voa de volta até a vista orbital de onde saiu (também cancela
      // um voo de entrada em andamento, se o Esc vier no meio do caminho).
      const m = new THREE.Matrix4().lookAt(orbit.pos, orbit.target, new THREE.Vector3(0, 1, 0));
      const orbitQuat = new THREE.Quaternion().setFromRotationMatrix(m);
      this.startTransition('exit', orbit.pos, orbitQuat, orbit.fov, finish);
    },

    clearInputs() {
      this.keys.w = this.keys.a = this.keys.s = this.keys.d = this.keys.shift = false;
      this.joyVec.set(0, 0);
      this.joyPointerId = null;
      this.lookPointerId = null;
      const knob = document.getElementById('fp-joy-knob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
      ['w', 'a', 's', 'd'].forEach(k => {
        const el = document.getElementById('fp-key-' + k);
        if (el) el.classList.remove('pressed');
      });
    },

    syncHUDButtons() {
      document.getElementById('fp-btn-collide').classList.toggle('active', this.furnitureCollision);
      document.getElementById('fp-btn-door').classList.toggle('active', getDoorOpen());
      const lockBtn = document.getElementById('fp-btn-lock');
      lockBtn.classList.toggle('active', this.isPointerLocked);
      lockBtn.textContent = this.isPointerLocked ? 'Mouse Travado (F)' : 'Mouse FPS (F)';
    },

    requestPointerLock() {
      try {
        if (document.pointerLockElement === canvas) {
          document.exitPointerLock();
        } else if (canvas.requestPointerLock) {
          const p = canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') {
            p.catch(() => showToast('Arraste na tela com o mouse para olhar ao redor'));
          }
        }
      } catch {
        showToast('Arraste na tela com o mouse para olhar ao redor');
      }
    },

    handleKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp')    { e.preventDefault(); this.keys.w = true; document.getElementById('fp-key-w')?.classList.add('pressed'); }
      if (k === 's' || e.key === 'ArrowDown')  { e.preventDefault(); this.keys.s = true; document.getElementById('fp-key-s')?.classList.add('pressed'); }
      if (k === 'a' || e.key === 'ArrowLeft')  { e.preventDefault(); this.keys.a = true; document.getElementById('fp-key-a')?.classList.add('pressed'); }
      if (k === 'd' || e.key === 'ArrowRight') { e.preventDefault(); this.keys.d = true; document.getElementById('fp-key-d')?.classList.add('pressed'); }
      if (e.key === 'Shift') this.keys.shift = true;
      if (k === 'c' && !e.repeat) {
        this.crouching = !this.crouching;
        this.updateHeightUI();
      }
      if (k === 'k' && !e.repeat) {
        document.getElementById('fp-btn-catalog')?.click();
      }
      if (k === 'x' && !e.repeat) {
        document.getElementById('fp-btn-collide')?.click();
      }
      if (k === 'f' && !e.repeat) {
        this.requestPointerLock();
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        this.personHeight = Math.min(1.95, +(this.personHeight + 0.05).toFixed(2));
        this.updateHeightUI();
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        this.personHeight = Math.max(1.40, +(this.personHeight - 0.05).toFixed(2));
        this.updateHeightUI();
      }
      if (k === 'e' && !e.repeat) {
        document.getElementById('btn-door').click();
        this.syncHUDButtons();
        showToast(getDoorOpen() ? 'Portas abertas' : 'Portas fechadas');
      }
      if (k === 'escape' || k === 'v') {
        if (document.pointerLockElement === canvas) return;
        this.exit();
      }
    },

    handleKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp')    { this.keys.w = false; document.getElementById('fp-key-w')?.classList.remove('pressed'); }
      if (k === 's' || e.key === 'ArrowDown')  { this.keys.s = false; document.getElementById('fp-key-s')?.classList.remove('pressed'); }
      if (k === 'a' || e.key === 'ArrowLeft')  { this.keys.a = false; document.getElementById('fp-key-a')?.classList.remove('pressed'); }
      if (k === 'd' || e.key === 'ArrowRight') { this.keys.d = false; document.getElementById('fp-key-d')?.classList.remove('pressed'); }
      if (e.key === 'Shift') this.keys.shift = false;
    },

    applyCameraTransform() {
      const bobY = Math.sin(this.bobPhase) * 0.018 * this.bobAmp;
      camera.position.set(this.pos.x, this.currentFloorY + this.currentEyeOffset + bobY, this.pos.z);
      camera.rotation.y = this.yaw;
      camera.rotation.x = this.pitch;
      camera.rotation.z = 0;
    },

    update(delta) {
      const dt = Math.min(delta, 0.05);
      if (this.transition) { this.stepTransition(dt); return; }

      let moveForward = (this.keys.w ? 1 : 0) - (this.keys.s ? 1 : 0) - this.joyVec.y;
      let moveRight   = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0) + this.joyVec.x;

      const mag = Math.hypot(moveForward, moveRight);
      if (mag > 1) {
        moveForward /= mag;
        moveRight /= mag;
      }

      const baseSpeed = this.crouching ? 0.78 : (this.keys.shift ? 2.25 : 1.35);
      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx =  Math.cos(this.yaw);
      const rz = -Math.sin(this.yaw);

      const targetVx = (fx * moveForward + rx * moveRight) * baseSpeed;
      const targetVz = (fz * moveForward + rz * moveRight) * baseSpeed;

      const accel = mag > 0.02 ? 13 : 16;
      const lerpF = 1 - Math.exp(-accel * dt);
      this.vel.x += (targetVx - this.vel.x) * lerpF;
      this.vel.y += (targetVz - this.vel.y) * lerpF;

      const curX = this.pos.x;
      const curZ = this.pos.z;
      const nextX = curX + this.vel.x * dt;
      const nextZ = curZ + this.vel.y * dt;

      let finalX = curX;
      let finalZ = curZ;
      if (this.canStepTo(nextX, curZ, curX, curZ)) {
        finalX = nextX;
      } else {
        this.vel.x = 0;
      }
      if (this.canStepTo(finalX, nextZ, finalX, curZ)) {
        finalZ = nextZ;
      } else {
        this.vel.y = 0;
      }

      const movedDist = Math.hypot(finalX - curX, finalZ - curZ);
      this.pos.x = finalX;
      this.pos.z = finalZ;

      const info = this.getFloorInfoAt(this.pos.x, this.pos.z);
      this.currentFloorY += (info.y - this.currentFloorY) * (1 - Math.exp(-12 * dt));

      const standEye = Math.max(0.95, this.personHeight - this.eyeDrop);
      const targetEye = this.crouching ? Math.max(0.82, standEye - 0.43) : standEye;
      this.currentEyeOffset += (targetEye - this.currentEyeOffset) * (1 - Math.exp(-11 * dt));

      const speedNow = dt > 0 ? movedDist / dt : 0;
      if (speedNow > 0.12) {
        this.bobPhase += dt * (this.keys.shift ? 11.5 : 8.2);
        this.bobAmp += (Math.min(1, speedNow / 1.35) - this.bobAmp) * (1 - Math.exp(-10 * dt));
      } else {
        this.bobAmp += (0 - this.bobAmp) * (1 - Math.exp(-10 * dt));
      }

      const roomEl = document.getElementById('fp-room-name');
      const elevEl = document.getElementById('fp-floor-elev');
      if (roomEl.textContent !== info.name) roomEl.textContent = info.name;
      if (elevEl.textContent !== info.label) elevEl.textContent = info.label;

      this.applyCameraTransform();
      this.drawMinimap();
    },

    drawMinimap() {
      const cvs = document.getElementById('fp-minimap');
      if (!cvs) return;
      if (!this.minimapCtx) this.minimapCtx = cvs.getContext('2d');
      const ctx = this.minimapCtx;
      const W = cvs.width;
      const H = cvs.height;
      const doorOpen = getDoorOpen();

      const minWX = -1.95, maxWX = 1.75;
      const minWZ = -4.55, maxWZ = 5.85;
      const toMX = (wx) => ((wx - minWX) / (maxWX - minWX)) * W;
      const toMY = (wz) => ((wz - minWZ) / (maxWZ - minWZ)) * H;
      const toMW = (w) => (w / (maxWX - minWX)) * W;
      const toMH = (d) => (d / (maxWZ - minWZ)) * H;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#EAE5DB';
      ctx.fillRect(toMX(QT_WORLD.minX), toMY(QT_WORLD.minZ), toMW(QT_WORLD.maxX - QT_WORLD.minX), toMH(QT_WORLD.maxZ - QT_WORLD.minZ));
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(toMX(QT_WORLD.minX), toMY(QT_WORLD.minZ), toMW(QT_WORLD.maxX - QT_WORLD.minX), toMH(QT_WORLD.maxZ - QT_WORLD.minZ));

      ctx.fillStyle = '#E7E1D6';
      ctx.fillRect(toMX(BN_WORLD.minX), toMY(BN_WORLD.minZ), toMW(BN_WORLD.maxX - BN_WORLD.minX), toMH(BN_WORLD.maxZ - BN_WORLD.minZ));
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(toMX(BN_WORLD.minX), toMY(BN_WORLD.minZ), toMW(BN_WORLD.maxX - BN_WORLD.minX), toMH(BN_WORLD.maxZ - BN_WORLD.minZ));

      ctx.fillStyle = '#F1EDE5';
      ctx.fillRect(toMX(-HALF_W), toMY(-HALF_D), toMW(ROOM_W), toMH(ROOM_D));
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(toMX(-HALF_W), toMY(-HALF_D), toMW(ROOM_W), toMH(ROOM_D));

      ctx.fillStyle = '#EFECE6';
      ctx.fillRect(toMX(CZ_WORLD.minX), toMY(CZ_WORLD.minZ), toMW(CZ_WORLD.maxX - CZ_WORLD.minX), toMH(CZ_WORLD.maxZ - CZ_WORLD.minZ));
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(toMX(CZ_WORLD.minX), toMY(CZ_WORLD.minZ), toMW(CZ_WORLD.maxX - CZ_WORLD.minX), toMH(CZ_WORLD.maxZ - CZ_WORLD.minZ));

      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(toMX(-1.42), toMY(HALF_D - 0.08), toMW(0.82), toMH(0.32));
      if (!roomState.bathDoorEnabled || doorOpen) {
        ctx.fillRect(toMX(0.66), toMY(-HALF_D - 0.22), toMW(0.68), toMH(0.30));
      }
      if (doorOpen) {
        ctx.fillRect(toMX(-1.32), toMY(-HALF_D - 0.16), toMW(0.76), toMH(0.24));
      }

      const items = getSceneItems();
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.placement === 'wall' || it.placement === 'tabletop' || it.placement === 'ceiling') continue;
        if (it.catalogId.startsWith('rug_') || it.catalogId === 'orig_bathmat') continue;
        ctx.save();
        ctx.translate(toMX(it.group.position.x), toMY(it.group.position.z));
        ctx.rotate(-it.group.rotation.y);
        const fw = toMW(it.meta.w * it.scale);
        const fd = toMH(it.meta.d * it.scale);
        ctx.fillStyle = 'rgba(87, 83, 78, 0.45)';
        ctx.fillRect(-fw * 0.5, -fd * 0.5, fw, fd);
        ctx.restore();
      }

      ctx.fillStyle = '#85666A';
      ctx.font = '600 8px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QUINTAL', toMX((QT_WORLD.minX + QT_WORLD.maxX) * 0.5), toMY((QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5));
      ctx.fillText('BANH.', toMX(0.86), toMY(-3.15));
      ctx.fillText('QUARTO', toMX(0.05), toMY(-0.05));
      ctx.fillText('COZINHA', toMX(-0.05), toMY(3.75));

      const px = toMX(this.pos.x);
      const py = toMY(this.pos.z);
      const dirAngle = Math.atan2(-Math.cos(this.yaw), -Math.sin(this.yaw));
      const halfFov = THREE.MathUtils.degToRad(this.fov * 0.55);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, 24, dirAngle - halfFov, dirAngle + halfFov);
      ctx.closePath();
      const grad = ctx.createRadialGradient(px, py, 2, px, py, 24);
      grad.addColorStop(0, 'rgba(184, 92, 115, 0.42)');
      grad.addColorStop(1, 'rgba(184, 92, 115, 0.02)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#B85C73';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFF9F7';
      ctx.stroke();
      ctx.restore();
    },

    initListeners() {
      const btnFp = document.getElementById('btn-fp-mode');
      const btnFpMob = document.getElementById('btn-fp-mode-mobile');
      if (btnFp) btnFp.onclick = () => this.enter();
      if (btnFpMob) btnFpMob.onclick = () => this.enter();
      document.getElementById('fp-btn-exit').onclick = () => this.exit();

      document.getElementById('fp-h-minus').onclick = () => {
        this.personHeight = Math.max(1.40, +(this.personHeight - 0.05).toFixed(2));
        this.updateHeightUI();
      };
      document.getElementById('fp-h-plus').onclick = () => {
        this.personHeight = Math.min(1.95, +(this.personHeight + 0.05).toFixed(2));
        this.updateHeightUI();
      };
      document.getElementById('fp-btn-crouch').onclick = () => {
        this.crouching = !this.crouching;
        this.updateHeightUI();
      };
      document.getElementById('fp-btn-collide').onclick = () => {
        this.furnitureCollision = !this.furnitureCollision;
        this.syncHUDButtons();
        showToast(this.furnitureCollision ? 'Colisão com móveis ativada' : 'Modo fantasma nos móveis ativado');
      };
      document.getElementById('fp-btn-door').onclick = () => {
        document.getElementById('btn-door').click();
        this.syncHUDButtons();
      };
      document.getElementById('fp-btn-lock').onclick = () => this.requestPointerLock();
      document.getElementById('fp-btn-catalog')?.addEventListener('click', () => {
        const nextOpen = !getSidebarOpen();
        setSidebarOpen(nextOpen);
        sidebar.classList.toggle('-translate-x-[120%]', !nextOpen);
        sidebar.classList.toggle('fp-sidebar-open', nextOpen);
      });

      window.addEventListener('keyup', (e) => {
        if (this.active) this.handleKeyUp(e);
      });
      window.addEventListener('blur', () => {
        if (this.active) this.clearInputs();
      });

      document.addEventListener('pointerlockchange', () => {
        this.isPointerLocked = document.pointerLockElement === canvas;
        if (this.active) this.syncHUDButtons();
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.active || !this.isPointerLocked) return;
        const sens = 0.0022;
        this.yaw -= e.movementX * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.38, 1.38);
      });

      canvas.addEventListener('pointerdown', (e) => {
        if (!this.active || this.isPointerLocked) return;
        if (e.pointerId === this.joyPointerId) return;
        if (shouldStartLook && !shouldStartLook(e)) return;
        this.lookPointerId = e.pointerId;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        this.lookStartX = e.clientX;
        this.lookStartY = e.clientY;
        this.lookDidDrag = false;
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.active || this.isPointerLocked) return;
        if (e.pointerId !== this.lookPointerId) return;
        const dx = e.clientX - this.lastLookX;
        const dy = e.clientY - this.lastLookY;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        if (Math.hypot(e.clientX - this.lookStartX, e.clientY - this.lookStartY) > 6) {
          this.lookDidDrag = true;
        }
        const sens = 0.0048;
        this.yaw += dx * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * sens, -1.38, 1.38);
      });

      const endLook = (e) => {
        if (e.pointerId === this.lookPointerId) {
          const wasShortClick = !this.lookDidDrag && e.type === 'pointerup';
          this.lookPointerId = null;
          if (wasShortClick && onShortEmptyClick) onShortEmptyClick();
        }
      };
      window.addEventListener('pointerup', endLook);
      window.addEventListener('pointercancel', endLook);

      canvas.addEventListener('wheel', (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.fov = THREE.MathUtils.clamp(this.fov + (e.deltaY > 0 ? 2.5 : -2.5), 46, 76);
        camera.fov = this.fov;
        camera.updateProjectionMatrix();
      }, { passive: false });

      const joyEl = document.getElementById('fp-joystick');
      const knobEl = document.getElementById('fp-joy-knob');
      const maxRad = 38;

      const updateJoyFromClient = (cx, cy) => {
        const rect = joyEl.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + rect.height * 0.5;
        let dx = cx - centerX;
        let dy = cy - centerY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxRad) {
          dx = (dx / dist) * maxRad;
          dy = (dy / dist) * maxRad;
        }
        knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
        this.joyVec.set(dx / maxRad, dy / maxRad);
      };

      joyEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.joyPointerId = e.pointerId;
        try { joyEl.setPointerCapture(e.pointerId); } catch {}
        updateJoyFromClient(e.clientX, e.clientY);
      });
      joyEl.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        updateJoyFromClient(e.clientX, e.clientY);
      });
      const endJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        this.joyPointerId = null;
        this.joyVec.set(0, 0);
        knobEl.style.transform = 'translate(0px, 0px)';
      };
      joyEl.addEventListener('pointerup', endJoy);
      joyEl.addEventListener('pointercancel', endJoy);

      const miniEl = document.getElementById('fp-minimap');
      miniEl.addEventListener('click', (e) => {
        if (!this.active) return;
        const rect = miniEl.getBoundingClientRect();
        const u = (e.clientX - rect.left) / rect.width;
        const v = (e.clientY - rect.top) / rect.height;
        const wx = -1.95 + u * (1.75 - (-1.95));
        const wz = -4.55 + v * (5.85 - (-4.55));
        if (this.isInsideWalkable(wx, wz)) {
          this.pos.x = wx;
          this.pos.z = wz;
          this.vel.set(0, 0);
          const info = this.getFloorInfoAt(wx, wz);
          this.currentFloorY = info.y;
          showToast(`Teleportado para: ${info.name}`);
        } else {
          showToast('Toque dentro de um cômodo na planta para ir até lá');
        }
      });
    }
  };

  fpMode.initListeners();
  return fpMode;
}

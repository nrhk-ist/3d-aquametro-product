import * as THREE from 'three';
import { createSharedParts } from '../parts/index.js';
import { VARIANTS } from '../variants.js';
import { createFluid } from '../fluid.js';
import { CYCLE_VOLUME_L, G, TAU } from '../kinematics.js';

// 回転ピストン式（CONTOIL VZO 15。DOMINO ARD も同じ方式）。
// 部品は CONTOIL のページと同じモジュールを使う。

const SHELLS = ['housing', 'chamber', 'cover', 'topLid', 'registerCase', 'bigGasket', 'smallGasket', 'lidScrews', 'coverScrews', 'strainer'];

// すき間からの漏れ（推定の目安）。粘度が低いほど、ピストンのすき間をすり抜ける量が増える
export function rotaryError(q, nu) {
  if (q <= 0) return { e: 0, leak: 0 };
  const leak = 0.12 * Math.sqrt(5 / nu); // L/h
  return { e: (-leak / q) * 100, leak };
}

export function createRotary() {
  const group = new THREE.Group();
  group.name = 'rotary';
  // 配管の中心を y = 0 に合わせる
  const inner = new THREE.Group();
  inner.position.y = -G.pipeY;
  group.add(inner);

  const fluid = createFluid();
  inner.add(fluid.group);
  const parts = [...createSharedParts(), ...VARIANTS.find((v) => v.id === 'VZO').build()];
  const byId = {};
  for (const p of parts) {
    byId[p.id] = p;
    if (p.defaultMode) p.setMode(p.defaultMode);
    inner.add(p.root);
  }
  const pickables = [];
  const labels = [];
  for (const p of parts) {
    for (const m of p.meshes) {
      m.userData.info = { name: p.name, material: p.material, role: p.role, estimate: p.estimate };
      pickables.push(m);
    }
    labels.push({ text: p.estimate ? `${p.name}（推定）` : p.name, obj: p.root, pos: p.anchor, minor: !['piston', 'chamber', 'plate', 'driveMagnet', 'counter'].includes(p.id) });
  }

  const state = { theta: 0.6, volume: 0, flow: 200, explode: 0, playing: true };
  const api = {
    id: 'rotary',
    group,
    pickables,
    labels,
    parts: byId,
    show: { particles: true },
    q: { rps: 0, e: 0, read: 0 },
    setShell(mode) {
      for (const id of SHELLS) {
        const p = byId[id];
        if (!p) continue;
        p.setMode(mode === 'solid' ? 'solid' : mode === 'hidden' && id !== 'chamber' ? 'hidden' : 'ghost');
      }
    },
    update(dt, s) {
      const { flow, liquid, playing, speed } = s;
      const err = rotaryError(flow, liquid.nu);
      const read = Math.max(0, flow * (1 + err.e / 100));
      const rps = read / 3600 / CYCLE_VOLUME_L;
      api.q = { ...err, rps, read };
      if (playing) {
        const d = rps * speed * TAU * dt;
        state.theta += d;
        state.volume += (d / TAU) * CYCLE_VOLUME_L;
      }
      state.flow = flow;
      state.playing = playing;
      for (const p of parts) p.update(state);
      fluid.show.particles = api.show.particles;
      fluid.update(state.theta, byId.chamber.root.position, 0);
    },
    drawDisplay() {},
  };
  api.setShell('ghost');
  return api;
}

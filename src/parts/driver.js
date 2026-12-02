import * as THREE from 'three';
import { Part, metal, plastic, extrude, rect, disk } from './common.js';
import { G } from '../kinematics.js';

// ドライバー: ピストンのピンに押されて中心の軸ごと回る腕。軸の上に駆動マグネットが付く
export function createDriver() {
  const p = new Part({
    id: 'driver',
    name: 'ドライバー（駆動アーム）',
    material: '樹脂・ステンレスの軸',
    role:
      'ピストンのピンを先のフォークではさんだ腕。ピストンの中心が 1 周するとドライバーも 1 回転し、ピストンの首振りの動きが、中心の軸のなめらかな回転に変わります。',
    chamberFrame: true,
    moving: true,
    explode: new THREE.Vector3(0, 118, 0),
    anchor: new THREE.Vector3(0, 22, 0),
  });
  p.pivot = new THREE.Group();
  p.body.add(p.pivot);
  const mat = plastic(0x2c3138, 0.5);
  const y0 = 21.3;
  const h = 1.1;
  p.add(extrude(rect(-3, G.e - 2.2, -1.6, 1.6), y0, h, 2), mat, { parent: p.pivot });
  p.add(extrude(rect(G.e - 2.2, G.e + 2.6, 2.0, 3.5), y0, h, 2), mat, { parent: p.pivot });
  p.add(extrude(rect(G.e - 2.2, G.e + 2.6, -3.5, -2.0), y0, h, 2), mat, { parent: p.pivot });
  p.add(disk(2, y0, 30 - y0, 24), metal(0xb8bec6, 0.25), { parent: p.pivot });

  p.update = ({ theta }) => {
    p.pivot.rotation.y = theta;
  };
  return p;
}

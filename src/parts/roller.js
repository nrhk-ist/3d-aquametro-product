import * as THREE from 'three';
import { Part, metal, ring, extrude, rect } from './common.js';
import { G, pistonPose } from '../kinematics.js';

// ガイドローラー: ピストンのピンにはまり、ふたの固定ガイドの周りを転がる
export function createRoller() {
  const p = new Part({
    id: 'roller',
    name: 'ガイドローラー',
    material: '鋼・樹脂',
    role:
      'ピストン中心のピンにはまった小さなローラー。計量室ふたの固定ガイドの周りを転がるので、ピストンの中心はいつも同じ半径の円の上を回ります。これでピストンが外壁とハブに正しく接したまま動きます。',
    chamberFrame: true,
    moving: true,
    explode: new THREE.Vector3(0, 104, 0),
    anchor: new THREE.Vector3(0, 26, 0),
  });
  p.pivot = new THREE.Group();
  p.body.add(p.pivot);
  const y0 = 22.6;
  p.add(ring(1.9, G.rollerR, y0, 3.4, 32), metal(0x8f969e, 0.3), { parent: p.pivot });
  // 回っているのが分かる印
  p.add(extrude(rect(2.0, 3.3, -0.4, 0.4), y0 + 3.4, 0.3, 2), metal(0xe0b040, 0.4, 0.5), { parent: p.pivot });

  p.update = ({ theta }) => {
    const { cu, cw } = pistonPose(theta);
    p.pivot.position.set(cu, 0, -cw);
    // 固定ガイドの外側を滑らずに転がる
    p.pivot.rotation.y = (theta * (G.bossR + G.rollerR)) / G.rollerR;
  };
  return p;
}

import * as THREE from 'three';
import { Part, metal, extrude, circlePath } from './common.js';

// 上ぶた（非磁性の隔壁）: 油の入った本体と、外にある積算計を分ける板
export function createTopLid() {
  const p = new Part({
    id: 'topLid',
    name: '上ぶた（非磁性の隔壁）',
    material: '非磁性の金属（黄銅・ステンレス）',
    role:
      '本体を密閉するふた。磁石の力はこの板を通り抜けるので、油は中に閉じ込めたまま、駆動マグネットの回転だけを外の積算計に伝えられます。',
    explode: new THREE.Vector3(0, 180, 0),
    anchor: new THREE.Vector3(30, 38, 30),
  });
  const s = circlePath(49);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    s.holes.push(circlePath(1.3, 45.5 * Math.cos(a), 45.5 * Math.sin(a), true));
  }
  p.add(extrude(s, 35, 3, 96), metal(0xb7bcc3, 0.32));
  return p;
}

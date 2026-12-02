import * as THREE from 'three';
import { Part, metal, disk } from './common.js';
import { magnetDisk } from './driveMagnet.js';

// 従動マグネット: 積算計の中の磁石。駆動マグネットに引かれて同じ速さで回る
export function createFollowerMagnet() {
  const p = new Part({
    id: 'followerMagnet',
    name: '従動マグネット',
    material: '永久磁石',
    role: '積算計の底にある磁石。上ぶたの向こうの駆動マグネットに引き寄せられ、ピストンと同じ回数だけ回ります。この回転が歯車で積算計へ伝わります。',
    chamberFrame: true,
    moving: true,
    explode: new THREE.Vector3(0, 212, 0),
    anchor: new THREE.Vector3(-10, 42, 0),
  });
  p.pivot = new THREE.Group();
  p.body.add(p.pivot);
  magnetDisk(p, 39.6, 3, p.pivot);
  p.add(disk(1.3, 42.6, 4.4, 16), metal(0xb8bec6, 0.25), { parent: p.pivot });
  p.update = ({ theta }) => {
    p.pivot.rotation.y = theta;
  };
  return p;
}

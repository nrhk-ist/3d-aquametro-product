import * as THREE from 'three';
import { Part, metal, ring } from './common.js';
import { G } from '../kinematics.js';

// ハウジング（本体）: 黄銅の鋳物。左右に配管をつなぐねじ（G 3/4）、中に計量室が入る
export function createHousing() {
  const p = new Part({
    id: 'housing',
    name: 'ハウジング（本体）',
    material: '黄銅の鋳物（フランジ形は球状黒鉛鋳鉄 GJS 400-15）、外側は赤のエナメル塗装（RAL 3013）',
    role:
      '配管につなぐ本体。左（入口）から入った油は本体の下の流路を通って計量室の入口ポートへ上がり、計量室を出た油は出口ポートから下の流路を通って右（出口）へ出ます。DN15 のねじ込み形で、本体の長さ 165 mm、配管の中心から底まで 45 mm、上ぶたの上面まで 65 mm（データシートの寸法表）。',
    anchor: new THREE.Vector3(-30, -50, 40),
    capColor: 0xd9b46a,
  });
  // 外側は赤のエナメル塗装（RAL 3013 トマトレッド、CONTOIL のカタログ VD 4-410 e の「Housing finish」）
  const brass = new THREE.MeshStandardMaterial({ color: 0x8e1f12, roughness: 0.42, metalness: 0.05 });
  // ねじの部分は塗らずに黄銅のまま
  const brassDark = metal(0xc9a14e, 0.4, 0.85);

  // 下の厚い部分（流路が通る）。配管の中心から底まで b = 45 mm
  const upper = new THREE.CylinderGeometry(46, 44.5, 36, 96);
  upper.translate(0, -22, 0);
  p.add(upper, brass);
  const bowl = new THREE.CylinderGeometry(44.5, 32, -4 - 36 - G.bottomY, 96);
  bowl.translate(0, (G.bottomY + -40) / 2, 0);
  p.add(bowl, brass);
  // 計量室が入る筒
  p.add(ring(37, 46, -4, 27.5, 96), brass);
  // 上のつば（上ぶたを留める）
  p.add(ring(41, 49, 23.5, 10.5, 96), brass);

  // 左右の配管接続（おねじ G 3/4、端から端まで L = 165 mm）
  for (const side of [-1, 1]) {
    const pipe = ring(10.5, 13, 40, 42.5, 48);
    pipe.rotateZ(-Math.PI / 2);
    if (side < 0) pipe.rotateY(Math.PI);
    pipe.translate(0, G.pipeY, 0);
    p.add(pipe, brassDark);
  }
  return p;
}

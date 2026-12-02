import * as THREE from 'three';
import { Part, metal, ring, extrude, circlePath } from './common.js';
import { G } from '../kinematics.js';

// ハウジング（本体）: 黄銅の鋳物。左右に配管をつなぐねじ（G 3/4）、中に計量室が入る
export function createHousing() {
  const p = new Part({
    id: 'housing',
    name: 'ハウジング（本体）',
    material: '黄銅 または 球状黒鉛鋳鉄 GJS 400-15',
    role:
      '配管につなぐ本体。左（入口）から入った油は本体の下の流路を通って計量室の入口ポートへ上がり、計量室を出た油は出口ポートから下の流路を通って右（出口）へ出ます。DN15 のねじ込み形で全長 165 mm。',
    anchor: new THREE.Vector3(-30, -24, 40),
  });
  const brass = metal(0xc9a14e, 0.4, 0.85);
  const brassDark = metal(0xa9853a, 0.5, 0.8);

  // 下の厚い部分（流路が通る）
  const base = new THREE.CylinderGeometry(46, 40, 24, 96);
  base.translate(0, -16, 0);
  p.add(base, brass);
  // 計量室が入る筒
  p.add(ring(37, 46, -4, 27.5, 96), brass);
  // 上のつば（上ぶたを留める）
  p.add(ring(41, 49, 23.5, 10.5, 96), brass);

  // 左右の配管接続（ねじ）と六角
  for (const side of [-1, 1]) {
    const pipe = ring(10.5, 13, 40, 42, 48);
    pipe.rotateZ(-Math.PI / 2);
    if (side < 0) pipe.rotateY(Math.PI);
    pipe.translate(0, G.pipeY, 0);
    p.add(pipe, brass);

    const hs = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = 17 * Math.cos(a);
      const y = 17 * Math.sin(a);
      if (i === 0) hs.moveTo(x, y);
      else hs.lineTo(x, y);
    }
    hs.closePath();
    hs.holes.push(circlePath(10.5, 0, 0, true));
    const hex = extrude(hs, 64, 12, 48);
    hex.rotateZ(-Math.PI / 2);
    if (side < 0) hex.rotateY(Math.PI);
    hex.translate(0, G.pipeY, 0);
    p.add(hex, brassDark);
  }
  return p;
}

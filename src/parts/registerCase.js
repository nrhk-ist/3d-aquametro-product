import * as THREE from 'three';
import { Part, plastic, ring, extrude, circlePath, canvasTexture } from './common.js';
import { DIAL } from './counter.js';

// 積算計のケース: 文字盤・窓・ガラス
export function createRegisterCase() {
  const p = new Part({
    id: 'registerCase',
    name: '積算計のケース（文字盤・ガラス）',
    material: '樹脂・ガラス',
    role: '積算計を収めるケース。文字盤の窓から数字ドラムが見え、針の目盛りで 0.01 L まで読めます。ケースは本体と油の通る部分から分かれているので、そのまま取り替えたり、パルス発信器付きのものに替えたりできます。',
    explode: new THREE.Vector3(0, 262, 0),
    anchor: new THREE.Vector3(-36, 62, -30),
  });
  const body = plastic(0x2b3036, 0.55);
  p.add(ring(49.6, 52, 38, 24, 96), body);
  p.add(ring(2.2, 43, 38, 1.2, 64), body);
  const face = circlePath(49.6);
  // 数字ドラムが見える窓（奥側）
  const win = new THREE.Path();
  win.moveTo(-16, 4.5);
  win.lineTo(-16, 15.5);
  win.lineTo(16, 15.5);
  win.lineTo(16, 4.5);
  win.closePath();
  face.holes.push(win);
  p.add(extrude(face, 57, 1.5, 96), plastic(0xeceae4, 0.6));

  // 目盛り（針の文字盤）
  const dialTex = canvasTexture(512, 512, (ctx, w) => {
    const c = w / 2;
    ctx.fillStyle = '#f7f5ef';
    ctx.beginPath();
    ctx.arc(c, c, c - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.fillStyle = '#222';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, c - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2 - Math.PI / 2;
      const r0 = i % 5 === 0 ? c - 52 : c - 30;
      ctx.lineWidth = i % 5 === 0 ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      ctx.lineTo(c + Math.cos(a) * (c - 10), c + Math.sin(a) * (c - 10));
      ctx.stroke();
      if (i % 5 === 0) ctx.fillText(String(i / 5), c + Math.cos(a) * (c - 92), c + Math.sin(a) * (c - 92));
    }
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.fillText('× 0.01 L', c, c + 60);
  });
  const dial = new THREE.CircleGeometry(DIAL.r, 64);
  dial.rotateX(-Math.PI / 2);
  dial.translate(DIAL.x, DIAL.y - 0.05, DIAL.z);
  p.add(dial, new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.7 }), { cap: false });

  // 文字（製品名と単位）
  const label = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eceae4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b3e7a';
    ctx.font = 'bold 120px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CONTOIL', w / 2, 90);
    ctx.fillStyle = '#333';
    ctx.font = '64px Arial, sans-serif';
    ctx.fillText('VZO 15   litre', w / 2, 200);
  });
  const lg = new THREE.PlaneGeometry(36, 9);
  lg.rotateX(-Math.PI / 2);
  lg.translate(0, 58.52, -24);
  p.add(lg, new THREE.MeshStandardMaterial({ map: label, roughness: 0.7 }), { cap: false });

  // ガラス
  const glass = new THREE.MeshStandardMaterial({
    color: 0xddeeff,
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  p.add(new THREE.CylinderGeometry(49.6, 49.6, 0.8, 96).translate(0, 61.2, 0), glass, { cap: false });
  return p;
}

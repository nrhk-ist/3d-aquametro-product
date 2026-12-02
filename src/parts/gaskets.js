import * as THREE from 'three';
import { Part, plastic, ring } from './common.js';

const fpm = () => plastic(0x23262a, 0.8);

export function createSmallGasket() {
  const p = new Part({
    id: 'smallGasket',
    name: 'ガスケット（小）',
    material: 'FPM（フッ素ゴム）',
    role: '計量室のつばとハウジングの段の間をふさぐパッキン。入口側の油が計量室を通らずに出口側へ回り込むのを防ぎます。',
    explode: new THREE.Vector3(0, 30, 0),
    anchor: new THREE.Vector3(-39, 24, 0),
  });
  p.add(ring(37, 41, 23.5, 0.5, 96), fpm());
  return p;
}

export function createBigGasket() {
  const p = new Part({
    id: 'bigGasket',
    name: 'ガスケット（大）',
    material: 'FPM（フッ素ゴム）',
    role: 'ハウジングのつばと上ぶたの間をふさぐパッキン。本体の中の油が外へ漏れないようにします（定格圧力 PN16）。',
    explode: new THREE.Vector3(0, 166, 0),
    anchor: new THREE.Vector3(-47, 35, 0),
  });
  p.add(ring(41, 49, 34, 1, 96), fpm());
  return p;
}

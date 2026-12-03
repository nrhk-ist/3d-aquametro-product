// 回転ピストン（リングピストン）式流量計の動き
//
// 単位は mm。計量室の床の上面を y = 0 とする。
// 計量室の中の位置は「計量室の座標」(u, w) と角度 φ で表す。
//   u = r cos φ, w = r sin φ。three.js の (x, z) には (u, -w) として置く
//   （上から見て φ が増える向きが反時計回り）。
// 仕切り板は φ = 0 の向きにあり、入口ポートは φ = +portAngle、出口ポートは φ = -portAngle。
// 計量室の部品はまとめて Y 軸まわりに 90° 回して置き、仕切り板が奥 (-Z)、入口が左 (-X)、
// 出口が右 (+X) に来るようにしている。

export const G = {
  Ro: 32, // 計量室の内壁の半径
  Rh: 12, // 中心の柱（ハブ）の半径
  e: 8.5, // ピストンの中心が回る円の半径（偏心量）
  rOut: 23.5, // リングピストンの外側の半径 = Ro - e（外壁に接する）
  rIn: 20.5, // リングピストンの内側の半径 = Rh + e（ハブに接する）
  rMid: 22, // リングの肉厚の中央
  H: 19.6, // 計量室・仕切り板・ハブの高さ
  slotHalf: 1.6, // ピストンの切り欠きの幅の半分（仕切り板の厚みの半分 = 1）
  plateHalf: 1,
  portAngle: (25 * Math.PI) / 180, // 仕切り板から入口・出口ポートまでの角度
  portR: 22, // ポートの中心の半径
  portHole: 4, // ポートの穴の半径
  bossR: 5, // ふたのガイド（固定）の半径
  rollerR: 3.5, // ガイドローラーの半径。bossR + rollerR = e
  pipeY: -12, // 配管の中心の高さ。本体の下寄りに接続ねじが付く（カタログの写真）
  bottomY: -32, // 本体の底。上ぶたの上面（y = 38）まで本体の高さ 70 mm
  bodyR: 51, // 本体の半径（幅 105 mm、カタログの寸法表）
  pipeEnd: 82.5, // 接続ねじの端（本体の長さ L = 165 mm）
};

// CONTOIL VZO 15 の計量室の 1 サイクルの体積（データシートの値）
export const CYCLE_VOLUME_L = 0.012;

// ピストンの位置と向き。theta はピストンの中心（＝外壁との接点）の角度
export function pistonPose(theta) {
  const cu = G.e * Math.cos(theta);
  const cw = G.e * Math.sin(theta);
  // 仕切り板（w = 0, u > 0）とリングの肉厚の中央の交点に切り欠きが来るように回す
  const us = cu + Math.sqrt(G.rMid * G.rMid - cw * cw);
  const alpha = Math.atan2(-cw, us - cu);
  return { cu, cw, alpha };
}

// 原点から角度 φ の向きに進んだときに、半径 r・中心 (e, theta) の円に当たる距離
function hit(r, phi, theta) {
  const d = phi - theta;
  const s = G.e * Math.sin(d);
  return G.e * Math.cos(d) + Math.sqrt(r * r - s * s);
}

// 外側の区画（ピストンの外側と外壁の間）の、角度 φ での内側の半径
export const outerFrom = (phi, theta) => hit(G.rOut, phi, theta);
// 内側の区画（ハブとピストンの内側の間）の、角度 φ での外側の半径
export const innerTo = (phi, theta) => hit(G.rIn, phi, theta);

export const TAU = Math.PI * 2;
export const mod = (a, m = TAU) => ((a % m) + m) % m;

// 計量室の座標 → three.js の座標（計量室の部品を 90° 回した後の、ハウジング基準の座標）
export function chamberToWorld(u, y, w, out) {
  // ローカル (x, z) = (u, -w) を Y 軸まわりに +90° 回すと (x', z') = (z, -x) = (-w, -u)
  out.set(-w, y, -u);
  return out;
}

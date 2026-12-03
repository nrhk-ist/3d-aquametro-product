// CONTOIL DN 15–50 の機種。計量部（本体・計量室・ピストン）は共通で、上に載る表示部が違う。
// 出典: CONTOIL VZ. DN15–50 データシート（VD 4-300 e）、VZF II / VZFA II 取扱説明書（VD 4-365 e）、
//       パンフレット（VD 4-312 e）、製品ページ（VZF3）。
import { createFollowerMagnet } from './parts/followerMagnet.js';
import { createGears } from './parts/gears.js';
import { createCounter } from './parts/counter.js';
import { createRegisterCase } from './parts/registerCase.js';
import { createPulser } from './parts/pulser.js';
import { createSensorBoard, createDisplay, createTempSensor } from './parts/electronic.js';

const mech = (model, extra = []) => () => [
  createFollowerMagnet(),
  createGears(),
  ...extra.map((f) => f()),
  createCounter(),
  createRegisterCase({
    model,
    glands: extra.length ? [{ angle: (200 * Math.PI) / 180 }] : [],
  }),
];

const electronic = (model, { modules = false, glands = 2, extra = '' } = {}) => () => [
  createFollowerMagnet(),
  createTempSensor(),
  createSensorBoard({ modules }),
  createDisplay({ model, extra }),
  createRegisterCase({
    name: '電子表示のケース（窓・ガラス）',
    role: `${model} の表示部のケース。液晶の窓と操作ボタンがあり、横のケーブルグランドから出力・電源の配線を出します。形は機械式と同じ直径 105 mm の丸形として描いています（高さは推定）。`,
    window: 'lcd',
    model: `${model}  15`,
    glands: Array.from({ length: glands }, (_, i) => ({ angle: ((200 + i * 32) * Math.PI) / 180, color: i === 1 ? 'red' : '' })),
    estimate: true,
  }),
];

export const VARIANTS = [
  {
    id: 'VZO',
    name: 'VZO',
    kind: '機械式（数字ドラム）',
    accuracy: '±1 %（再現性 ±0.1 %）',
    outputs: 'なし（表示だけ）',
    power: '不要',
    note: '最も基本の機種。マグネットカップリングで回る歯車が数字ドラムと針を回します。',
    estimate: '',
    build: mech('VZO 15'),
  },
  {
    id: 'VZOA',
    name: 'VZOA',
    kind: '機械式（数字ドラム）・精度クラス A',
    accuracy: '±0.5 %（CE 付きの VZOA CE は MID 認証、精度等級 0.5）',
    outputs: 'なし（表示だけ）',
    power: '不要',
    note: '形と作りは VZO と同じで、検定のしかたが違い精度が高い機種。差を取る測定（行きと戻りの差）にも使います。',
    estimate: '見た目は VZO と同じとして、型式の文字だけを変えています。',
    build: mech('VZOA 15'),
  },
  {
    id: 'VZO_RV',
    name: 'VZO RV',
    kind: '機械式 ＋ リードスイッチのパルス',
    accuracy: '±1 %',
    outputs: 'リードスイッチのパルス（VZO 15 は 0.1 L または 1 L/パルス）',
    power: '不要',
    note: '数字ドラムに加えて、遠くの積算計やデータ収集へパルスを送ります。',
    estimate: 'パルス発信器の円板と接点の位置は推定です。',
    build: mech('VZO 15 RV', [() => createPulser('RV')]),
  },
  {
    id: 'VZO_IN',
    name: 'VZO IN',
    kind: '機械式 ＋ 誘導形のパルス（NAMUR）',
    accuracy: '±1 %',
    outputs: '誘導形パルス（VZO 15 は 0.01 L/パルス）',
    power: '5〜25 V DC（センサー用）',
    note: '細かいパルスが出るので、バーナーの制御などに使います。',
    estimate: 'パルス発信器の円板とセンサーの位置は推定です。',
    build: mech('VZO 15 IN', [() => createPulser('IN')]),
  },
  {
    id: 'VZF2',
    name: 'VZF II',
    kind: '電子表示（液晶）',
    accuracy: '±1 %',
    outputs: 'デジタル出力 2 つ（体積パルス・流量・上下限・状態から選ぶ）、4〜20 mA（受動）',
    power: '4〜20 mA の 2 線式ループから受ける（6〜30 V DC）',
    note: '温度センサー（Pt1000）付きで、基準温度での体積や、設定した密度から質量も出せます。',
    estimate: '中の基板・センサー・表示の配置と、ケースの高さは推定です（資料に内部の説明がないため）。',
    build: electronic('VZF II'),
  },
  {
    id: 'VZFA2',
    name: 'VZFA II',
    kind: '電子表示（液晶）・精度クラス A',
    accuracy: '±0.5 %（特別な直線化校正で ±0.3 %、CE 付きは MID 認証）',
    outputs: 'VZF II と同じ',
    power: 'VZF II と同じ',
    note: 'VZF II の精度の高い機種。2 台を組にした差の測定（エンジンの燃料消費など）にも使います。',
    estimate: 'VZF II と同じ見た目として描いています。中の配置とケースの高さは推定です。',
    build: electronic('VZFA II'),
  },
  {
    id: 'VZF3',
    name: 'VZF3',
    kind: '電子表示（液晶）・新しい世代',
    accuracy: '0.1〜1 %（製品ページの範囲）',
    outputs: 'Modbus RTU（RS-485）、Qmin/Qmax の上下限スイッチ、差し替えできるモジュール',
    power: '資料を読めず不明',
    note: '温度センサー内蔵で、質量流量の測定、流量の表示（バーナーの調整用）、リセットできる積算に対応します。',
    estimate:
      '取扱説明書を読めなかったので、製品ページの説明だけをもとにした推定の形です。表示部の形・大きさ、モジュールの位置は実物と違う可能性が高いです。',
    build: electronic('VZF3', {
      modules: true,
      glands: 2,
      extra: 'VZF3 では温度も表示し、Modbus（RS-485）で上位のシステムにつなげます。',
    }),
  },
  {
    id: 'DFM',
    name: 'DFM',
    kind: '表示なし（パルスだけのブラインドユニット）',
    accuracy: '±1 %',
    outputs: 'オープンドレインのパルス',
    power: '6〜32 V DC',
    note: '表示を持たず、パルスだけを遠方の表示器や制御盤へ送る機種。実物は DN 20 と DN 25 だけで、ここでは比べやすいように DN 15 の本体に載せています。',
    estimate: 'ふたの形と中の基板の配置は推定です。',
    build: () => [
      createFollowerMagnet(),
      createSensorBoard(),
      createRegisterCase({
        name: 'ブラインドユニットのケース',
        role: '表示のないケース。中の基板が回転を読み取り、ケーブルグランドからパルスを送ります。形は推定です。',
        window: 'none',
        model: 'DFM',
        glands: [{ angle: (200 * Math.PI) / 180 }],
        estimate: true,
      }),
    ],
  },
];

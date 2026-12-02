// 部品の一覧。並びは「組み立てる順」（下から上）で、画面の部品リストもこの順に出す
import { createHousing } from './housing.js';
import { createStrainer } from './strainer.js';
import { createSmallGasket, createBigGasket } from './gaskets.js';
import { createChamber } from './chamber.js';
import { createPlate } from './plate.js';
import { createPiston } from './piston.js';
import { createRoller } from './roller.js';
import { createDriver } from './driver.js';
import { createCover } from './cover.js';
import { createCoverScrews, createLidScrews } from './screws.js';
import { createDriveMagnet } from './driveMagnet.js';
import { createTopLid } from './topLid.js';
import { createFollowerMagnet } from './followerMagnet.js';
import { createGears } from './gears.js';
import { createCounter } from './counter.js';
import { createRegisterCase } from './registerCase.js';

export function createParts() {
  return [
    createHousing(),
    createStrainer(),
    createSmallGasket(),
    createChamber(),
    createPlate(),
    createPiston(),
    createRoller(),
    createDriver(),
    createCover(),
    createCoverScrews(),
    createDriveMagnet(),
    createBigGasket(),
    createTopLid(),
    createLidScrews(),
    createFollowerMagnet(),
    createGears(),
    createCounter(),
    createRegisterCase(),
  ];
}

// 部品のまとまり（画面の部品リストの見出し）
export const GROUPS = [
  { name: '本体', ids: ['housing', 'strainer', 'smallGasket', 'bigGasket', 'topLid', 'lidScrews'] },
  { name: '計量部（流れを測る部分）', ids: ['chamber', 'plate', 'piston', 'roller', 'driver', 'cover', 'coverScrews', 'driveMagnet'] },
  { name: '積算計（表示部）', ids: ['followerMagnet', 'gears', 'counter', 'registerCase'] },
];

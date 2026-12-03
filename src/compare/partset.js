import { registerClipped } from '../parts/common.js';

// 方式くらべの部品の一覧。部品ごとに 表示（solid）・透明（ghost）・隠す（hidden）を切り替え、
// 材料は断面（クリッピング）の対象にする。同じ id で何度か add すると 1 つの部品にまとまる。
export function createPartSet() {
  const list = [];
  const byId = {};

  function add(obj, i) {
    let p = byId[i.id];
    if (!p) {
      p = {
        id: i.id,
        name: i.partName ?? i.name,
        estimate: !!i.estimate,
        shell: !!i.shell,
        defaultMode: i.defaultMode ?? 'solid',
        info: i,
        objects: [],
        mats: new Set(),
        mode: 'solid',
        onMode: null,
        setMode(mode) {
          p.mode = mode;
          for (const o of p.objects) o.visible = mode !== 'hidden';
          const ghost = mode === 'ghost';
          for (const m of p.mats) {
            const b = m.userData.base;
            m.transparent = ghost || b.transparent;
            m.opacity = ghost ? Math.min(0.16, b.opacity) : b.opacity;
            m.depthWrite = ghost ? false : b.depthWrite;
            m.needsUpdate = true;
          }
          p.onMode?.(mode);
        },
      };
      byId[i.id] = p;
      list.push(p);
    }
    p.objects.push(obj);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (!p.mats.has(m)) {
        p.mats.add(m);
        m.userData.base ??= { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
        registerClipped(m);
      }
    });
    return p;
  }

  return { list, byId, add };
}

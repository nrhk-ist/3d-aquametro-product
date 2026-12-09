import * as THREE from 'three';

// カメラの映像に 3D モデルを重ねる（AR）
//
// - WebXR の immersive-ar が使える端末（Android の Chrome など）: 床や机を見つけて、タップした所に置く。
//   画面の上の操作パネル（DOM オーバーレイ）はそのまま使えるので、分解・透明・断面・動きも AR の中で切り替えられる。
// - 使えない端末（iPhone、パソコンなど）: カメラの映像を背景にして、その上にモデルを描く（床には固定されない）。
//
// モデルは mm、WebXR は m で表すので、AR の間はシーン全体を 1/1000 にして置いた場所へ動かす。

const MM = 0.001;
const SCALES = [
  [1, '実物大'],
  [2, '2 倍'],
  [5, '5 倍'],
];

/**
 * @param {object} o
 * @param {THREE.WebGLRenderer} o.renderer
 * @param {THREE.Scene} o.scene
 * @param {THREE.PerspectiveCamera} o.camera
 * @param {number} o.floorY モデルの床の高さ（mm）。現実の床・机の面に合わせる
 * @param {THREE.Object3D[]} [o.hideInAR] AR の間は隠すもの（方眼など）
 * @param {THREE.Plane[]} [o.clipPlanes] 断面に使う平面（モデルの座標で決めたもの）
 * @param {THREE.Vector3} [o.center] 置く場所に合わせるモデルの中心（mm、床の上の点）
 */
export function setupAR({ renderer, scene, camera, floorY, hideInAR = [], clipPlanes = [], center = new THREE.Vector3() }) {
  renderer.xr.enabled = true;

  const ui = buildUI();
  const ar = { mode: null, xr: false };

  // ------------------------------------------------------------------ 共通

  let saved = null;
  function enter(mode) {
    ar.mode = mode;
    ar.xr = mode === 'xr';
    saved = {
      background: scene.background,
      hidden: hideInAR.map((o) => [o, o.visible]),
      camPos: camera.position.clone(),
      camQuat: camera.quaternion.clone(),
      near: camera.near,
      far: camera.far,
    };
    for (const o of hideInAR) o.visible = false;
    document.body.classList.add('ar-on', `ar-${mode}`);
    ui.bar.hidden = false;
    ui.xrTools.hidden = mode !== 'xr';
  }
  function leave() {
    if (!saved) return;
    scene.background = saved.background;
    for (const [o, v] of saved.hidden) o.visible = v;
    camera.position.copy(saved.camPos);
    camera.quaternion.copy(saved.camQuat);
    camera.near = saved.near;
    camera.far = saved.far;
    camera.updateProjectionMatrix();
    saved = null;
    document.body.classList.remove('ar-on', 'ar-xr', 'ar-camera');
    ui.bar.hidden = true;
    ar.mode = null;
    ar.xr = false;
  }
  function say(text) {
    ui.msg.textContent = text;
  }
  function fail(text) {
    leave();
    toast(ui, text);
  }

  // ------------------------------------------------------------------ WebXR（床に置く）

  let session = null;
  let hitSource = null;
  let placed = false;
  let anchorPoint = new THREE.Vector3();
  let yaw = 0;
  let scaleK = 1;
  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.035, 0.05, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.9 }),
  );
  reticle.matrixAutoUpdate = false;
  reticle.renderOrder = 999;
  reticle.visible = false;
  const reticleWorld = new THREE.Matrix4();
  let contentHidden = [];
  let lights = [];

  function setContentVisible(on) {
    if (!on) {
      contentHidden = scene.children.filter((o) => o !== reticle && !o.isLight && o.visible);
      for (const o of contentHidden) o.visible = false;
    } else {
      for (const o of contentHidden) o.visible = true;
      contentHidden = [];
    }
  }

  // シーン全体を、置いた場所・向き・大きさに合わせる
  function applyPlacement() {
    const s = MM * scaleK;
    scene.scale.setScalar(s);
    scene.rotation.set(0, yaw, 0);
    const off = new THREE.Vector3(-center.x, -floorY, -center.z).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    scene.position.copy(anchorPoint).add(off);
    scene.updateMatrixWorld(true);
    // 影を落とす光の範囲も同じだけ縮める
    for (const l of lights) {
      const c = l.light.shadow.camera;
      for (const k of ['left', 'right', 'top', 'bottom', 'near', 'far']) c[k] = l.cam[k] * s;
      c.updateProjectionMatrix();
    }
  }

  function resetPlacement() {
    scene.position.set(0, 0, 0);
    scene.rotation.set(0, 0, 0);
    scene.scale.setScalar(1);
    scene.updateMatrixWorld(true);
  }

  // 断面の平面はワールド座標で効くので、描く間だけシーンの動きに合わせる
  const planeBackup = clipPlanes.map(() => new THREE.Plane());
  scene.onBeforeRender = () => {
    if (!ar.xr) return;
    clipPlanes.forEach((p, i) => {
      planeBackup[i].copy(p);
      p.applyMatrix4(scene.matrixWorld);
    });
  };
  scene.onAfterRender = () => {
    if (!ar.xr) return;
    clipPlanes.forEach((p, i) => p.copy(planeBackup[i]));
  };

  async function startXR() {
    try {
      session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: { root: document.body },
      });
    } catch (e) {
      // AR を始められないときは、カメラ映像に重ねる方へ切り替える
      console.warn(e);
      return startCamera();
    }
    enter('xr');
    scene.background = null;
    camera.near = 0.01;
    camera.far = 50;
    camera.updateProjectionMatrix();
    lights = [];
    scene.traverse((o) => {
      if (o.isDirectionalLight && o.castShadow) {
        const c = o.shadow.camera;
        lights.push({ light: o, cam: { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far }, hadTarget: !!o.target.parent });
        if (!o.target.parent) scene.add(o.target);
      }
    });
    scene.add(reticle);
    placed = false;
    scaleK = 1;
    updateScaleButtons();
    setContentVisible(false);
    say('床や机にカメラを向けてゆっくり動かし、青い輪が出たら画面をタップして置きます。');

    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    session.addEventListener('end', endXR);
    session.addEventListener('select', onSelect);
    const viewer = await session.requestReferenceSpace('viewer');
    hitSource = await session.requestHitTestSource({ space: viewer });
  }

  function onSelect() {
    if (reticle.visible) anchorPoint.setFromMatrixPosition(reticleWorld);
    else {
      // 面が見つからないときは、目の前 60 cm・少し下に置く
      const cam = renderer.xr.getCamera();
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      dir.y = 0;
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
      dir.normalize();
      anchorPoint.copy(cam.position).addScaledVector(dir, 0.6);
      anchorPoint.y -= 0.35;
    }
    // こちらを向くように置く
    const cam = renderer.xr.getCamera();
    yaw = Math.atan2(cam.position.x - anchorPoint.x, cam.position.z - anchorPoint.z) - Math.PI / 6;
    if (!placed) setContentVisible(true);
    placed = true;
    applyPlacement();
    say('置きました。まわりを歩いて見られます。別の場所をタップすると置き直します。');
  }

  function endXR() {
    hitSource?.cancel?.();
    hitSource = null;
    session = null;
    if (!placed) setContentVisible(true);
    contentHidden = [];
    reticle.removeFromParent();
    for (const l of lights) {
      const c = l.light.shadow.camera;
      Object.assign(c, l.cam);
      c.updateProjectionMatrix();
      if (!l.hadTarget) {
        l.light.target.removeFromParent();
        l.light.target.updateMatrixWorld(true);
      }
    }
    lights = [];
    resetPlacement();
    leave();
  }

  // 毎フレーム、描く前に呼ぶ（renderer.setAnimationLoop の 2 番目の引数を渡す）
  ar.update = (xrFrame) => {
    if (!ar.xr || !xrFrame || !hitSource) return;
    const results = xrFrame.getHitTestResults(hitSource);
    const pose = results.length ? results[0].getPose(renderer.xr.getReferenceSpace()) : null;
    reticle.visible = !!pose;
    if (pose) {
      reticleWorld.fromArray(pose.transform.matrix);
      scene.updateMatrixWorld();
      reticle.matrix.copy(scene.matrixWorld).invert().multiply(reticleWorld);
      reticle.matrixWorldNeedsUpdate = true;
    }
  };

  // ------------------------------------------------------------------ カメラの映像を背景にする

  let stream = null;
  let video = null;
  function fitVideo() {
    const tex = scene.background;
    if (!video || !tex?.isVideoTexture || !video.videoWidth) return;
    const va = video.videoWidth / video.videoHeight;
    const sa = innerWidth / innerHeight;
    // 画面いっぱいに切り取る（cover）
    if (va > sa) tex.repeat.set(sa / va, 1);
    else tex.repeat.set(1, va / sa);
    tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) / 2);
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast(ui, 'このブラウザではカメラを使えません（https で開いているか確認してください）。');
      return;
    }
    enter('camera');
    say('カメラの映像の上にモデルを重ねています。床には固定されないので、指で回して見てください。');
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
    } catch (e) {
      console.warn(e);
      fail(e?.name === 'NotAllowedError' ? 'カメラの使用が許可されませんでした。ブラウザの設定でカメラを許可してください。' : 'カメラを開けませんでした。');
      return;
    }
    if (ar.mode !== 'camera') return stopStream();
    video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    video.setAttribute('playsinline', '');
    video.srcObject = stream;
    try {
      await video.play();
    } catch (e) {
      console.warn(e);
    }
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    scene.background = tex;
    video.addEventListener('loadedmetadata', fitVideo);
    video.addEventListener('resize', fitVideo);
    fitVideo();
  }

  function stopStream() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if (scene.background?.isVideoTexture) scene.background.dispose();
    video = null;
  }

  function endCamera() {
    stopStream();
    leave();
  }

  addEventListener('resize', fitVideo);

  // ------------------------------------------------------------------ ボタン

  let xrSupported = false;
  ui.btn.addEventListener('click', () => (xrSupported ? startXR() : startCamera()));
  ui.exit.addEventListener('click', () => {
    if (ar.mode === 'xr') session?.end();
    else if (ar.mode === 'camera') endCamera();
  });
  ui.rotate.addEventListener('click', () => {
    yaw += Math.PI / 4;
    if (placed) applyPlacement();
  });
  function updateScaleButtons() {
    for (const b of ui.scales) b.classList.toggle('on', Number(b.dataset.k) === scaleK);
  }
  for (const b of ui.scales)
    b.addEventListener('click', () => {
      scaleK = Number(b.dataset.k);
      updateScaleButtons();
      if (placed) applyPlacement();
    });

  // 操作パネルを押したときは、AR の「タップして置く」にしない
  document.body.addEventListener('beforexrselect', (e) => {
    if (e.target instanceof Element && e.target.closest('#panel, #ar-bar, #part-info, #readout, #scope-box, .label, .meter-title, button, input, select, a, label'))
      e.preventDefault();
  });

  if (navigator.xr?.isSessionSupported) {
    navigator.xr
      .isSessionSupported('immersive-ar')
      .then((ok) => {
        xrSupported = ok;
        ui.btnLabel.textContent = ok ? 'AR で床に置く' : 'カメラ映像に重ねる';
      })
      .catch(() => {});
  }

  ar.start = () => (xrSupported ? startXR() : startCamera());
  ar.startCamera = startCamera;
  ar.place = onSelect; // 確認用（画面をタップしたのと同じ）
  ar.stop = () => ui.exit.click();
  return ar;
}

// ------------------------------------------------------------------ 画面の部品

function buildUI() {
  const btn = document.createElement('button');
  btn.id = 'ar-btn';
  btn.type = 'button';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9Zm3 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg><span>カメラ映像に重ねる</span>';
  const btnLabel = btn.querySelector('span');
  document.body.appendChild(btn);

  const bar = document.createElement('div');
  bar.id = 'ar-bar';
  bar.hidden = true;
  bar.innerHTML = `
    <p id="ar-msg"></p>
    <div class="row">
      <span id="ar-xr-tools">
        <button type="button" id="ar-rotate">↻ 回す</button>
        ${SCALES.map(([k, t]) => `<button type="button" class="ar-scale" data-k="${k}">${t}</button>`).join('')}
      </span>
      <button type="button" id="ar-exit" class="primary">AR を終わる</button>
    </div>`;
  document.body.appendChild(bar);

  const t = document.createElement('div');
  t.id = 'ar-toast';
  t.hidden = true;
  document.body.appendChild(t);

  return {
    btn,
    btnLabel,
    bar,
    msg: bar.querySelector('#ar-msg'),
    xrTools: bar.querySelector('#ar-xr-tools'),
    rotate: bar.querySelector('#ar-rotate'),
    scales: [...bar.querySelectorAll('.ar-scale')],
    exit: bar.querySelector('#ar-exit'),
    toast: t,
  };
}

let toastTimer = 0;
function toast(ui, text) {
  ui.toast.textContent = text;
  ui.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (ui.toast.hidden = true), 5000);
}

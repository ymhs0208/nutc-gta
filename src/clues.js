import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const CLUE_IDS = ['Clue_A', 'Clue_B', 'Clue_C'];
export const CLUES = [
  {
    id: 'Clue_A',
    short: 'A',
    name: '正門石柱',
    place: '三民路正門花園',
    x: -3.4,
    z: -10.4,
    color: '#7ad7c7',
  },
  {
    id: 'Clue_B',
    short: 'B',
    name: '圖書館書冊',
    place: '中商大樓圖書館前',
    x: 52.4,
    z: -176.8,
    color: '#8eb4ff',
  },
  {
    id: 'Clue_C',
    short: 'C',
    name: '體育館籃球',
    place: '體育館西側步道',
    x: 47.6,
    z: -63.4,
    color: '#ffb15a',
  },
];

let shadowMap = null;

function contactShadowMap() {
  if (shadowMap) return shadowMap;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(22, 32, 42, 0.34)');
  gradient.addColorStop(0.52, 'rgba(22, 32, 42, 0.14)');
  gradient.addColorStop(1, 'rgba(22, 32, 42, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  shadowMap = new T.CanvasTexture(canvas);
  shadowMap.colorSpace = T.SRGBColorSpace;
  return shadowMap;
}

const QUESTIONS = {
  'Clue_A,Clue_B': {
    prompt: '你找到「正門石柱」和「圖書館書冊」。這兩件線索分別放在三民校區哪裡？',
    choices: [
      { id: 'ab', text: '正門花園、中商大樓圖書館前', correct: true },
      { id: 'ac', text: '正門花園、體育館西側', correct: false },
      { id: 'bc', text: '圖書館前、體育館西側', correct: false },
    ],
  },
  'Clue_A,Clue_C': {
    prompt: '你找到「正門石柱」和「體育館籃球」。這兩件線索分別對應哪兩處？',
    choices: [
      { id: 'ac', text: '三民路正門花園、體育館西側步道', correct: true },
      { id: 'ab', text: '正門花園、中商大樓圖書館前', correct: false },
      { id: 'bc', text: '圖書館前、田徑場跑道', correct: false },
    ],
  },
  'Clue_B,Clue_C': {
    prompt: '你找到「圖書館書冊」和「體育館籃球」。哪一項配對正確？',
    choices: [
      { id: 'bc', text: '圖書館書冊在中商大樓前，籃球在體育館西側', correct: true },
      { id: 'ab', text: '書冊在正門，籃球在圖書館前', correct: false },
      { id: 'ac', text: '書冊在體育館，籃球在正門', correct: false },
    ],
  },
  'Clue_A,Clue_B,Clue_C': {
    prompt: '三件線索都找到了。哪一項同時符合正門、圖書館與體育館？',
    choices: [
      { id: 'abc', text: '正門石柱、圖書館書冊、體育館籃球', correct: true },
      { id: 'swap', text: '正門籃球、圖書館石柱、體育館書冊', correct: false },
      { id: 'gate', text: '三件線索都放在三民路正門', correct: false },
    ],
  },
};

export function questionFor(collected) {
  const key = [...collected].filter((id) => CLUE_IDS.includes(id)).sort().join(',');
  return QUESTIONS[key] ?? null;
}

export function createQuestState() {
  return {
    collected: [],
    score: 0,
    unlocked: false,
    solved: false,
    feedback: '先在校園裡找出 2 件不同線索，才能解鎖辨識題。',
  };
}

export function collectClue(state, id) {
  if (!CLUE_IDS.includes(id)) return { state, kind: 'unknown' };
  if (state.collected.includes(id)) {
    return {
      state: { ...state, feedback: '這件線索已經記錄過，不會重複累計。' },
      kind: 'repeat',
    };
  }
  const collected = [...state.collected, id];
  const unlocked = collected.length >= 2;
  const clue = CLUES.find((item) => item.id === id);
  const remain = Math.max(0, 2 - collected.length);
  const feedback = unlocked
    ? collected.length === 2
      ? '已集滿 2 件不同線索，辨識題解鎖！題目會依你找到的線索改變。'
      : '第三件線索已記錄。挑戰維持解鎖，線索數不重複計算。'
    : `找到「${clue.name}」。再找 ${remain} 件不同線索就能解鎖。`;
  return {
    state: { ...state, collected, unlocked, feedback },
    kind: unlocked && collected.length === 2 ? 'unlock' : 'collect',
  };
}

export function answerQuestion(state, choiceId) {
  if (!state.unlocked) {
    return { state: { ...state, feedback: '尚未解鎖。請先收集 2 件不同線索。' }, kind: 'locked' };
  }
  const question = questionFor(state.collected);
  const choice = question?.choices.find((item) => item.id === choiceId);
  if (!choice) return { state, kind: 'unknown' };
  if (!choice.correct) {
    return { state: { ...state, feedback: '答錯了，不加分。可以再試一次。' }, kind: 'wrong' };
  }
  if (state.solved) {
    return { state: { ...state, feedback: '先前已答對，重複答對不再加分。' }, kind: 'repeat-correct' };
  }
  return {
    state: { ...state, score: state.score + 10, solved: true, feedback: '首次答對，加 10 分！' },
    kind: 'correct',
  };
}

export function resetQuest(state) {
  return {
    ...createQuestState(),
    feedback: '已重設：線索 0、分數 0，辨識題重新鎖定。',
  };
}

export function modelUrl() {
  const override = new URLSearchParams(location.search).get('model');
  if (override) return override;
  const base = location.pathname.includes('/.preview/')
    ? new URL('../', location.href)
    : new URL('.', location.href);
  return new URL('assets/model.glb', base).href;
}

function clueIdFrom(object) {
  let node = object;
  while (node) {
    if (CLUE_IDS.includes(node.name)) return node.name;
    node = node.parent;
  }
  return null;
}

function groundY(x, z, gardenRise) {
  return gardenRise(x, z) + 0.02;
}

export function createCampusQuest({
  scene,
  camera,
  canvas,
  gardenRise,
  sound,
  toast,
  $,
  getPlayer,
  onNavigate,
}) {
  const state = createQuestState();
  const root = new T.Group();
  root.name = 'CampusClues';
  scene.add(root);
  const markers = [];
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  let loaded = false;
  let loadError = '';
  let inspect = null;
  let pulse = 0;
  let unlockFlash = 0;

  const hud = {
    panel: $('clueHud'),
    count: $('clueCount'),
    score: $('clueScore'),
    hint: $('clueHint'),
    stage: $('clueStage'),
    reset: $('clueReset'),
    quiz: $('clueQuiz'),
    prompt: $('cluePrompt'),
    choices: $('clueChoices'),
    error: $('clueError'),
    inspect: $('clueInspect'),
    inspectClose: $('clueInspectClose'),
    nav: $('clueNav'),
    quizOpen: $('clueQuizOpen'),
    quizModal: $('clueQuizModal'),
    quizModalClose: $('clueQuizModalClose'),
    quizModalPrompt: $('clueQuizModalPrompt'),
    quizModalChoices: $('clueQuizModalChoices'),
    quizModalFeedback: $('clueQuizModalFeedback'),
  };
  let quizModalOpen = false;

  function snapshot() {
    return {
      collected: [...state.collected],
      count: state.collected.length,
      score: state.score,
      unlocked: state.unlocked,
      solved: state.solved,
      feedback: state.feedback,
      loaded,
      loadError,
      question: questionFor(state.collected),
      markers: CLUES.map((clue) => ({
        ...clue,
        found: state.collected.includes(clue.id),
      })),
    };
  }

  function showError(message) {
    loadError = message;
    if (hud.error) {
      hud.error.hidden = false;
      hud.error.textContent = message;
    }
    state.feedback = message;
    render();
  }

  function render() {
    if (!hud.panel) return;
    hud.panel.hidden = false;
    hud.count.textContent = String(state.collected.length);
    hud.score.textContent = String(state.score);
    hud.hint.textContent = state.feedback;
    hud.stage.textContent = state.unlocked ? '第 2 段・辨識挑戰' : '第 1 段・尋找線索';
    hud.panel.classList.toggle('unlocked', state.unlocked);
    hud.panel.classList.toggle('solved', state.solved);
    hud.quiz.hidden = !state.unlocked;
    if (hud.quizOpen) hud.quizOpen.hidden = !state.unlocked;
    if (!state.unlocked) quizModalOpen = false;
    if (hud.quizModal) hud.quizModal.hidden = !quizModalOpen || !state.unlocked;
    if (state.unlocked) {
      const question = questionFor(state.collected);
      hud.prompt.textContent = question?.prompt ?? '';
      hud.choices.replaceChildren();
      if (hud.quizModalPrompt) hud.quizModalPrompt.textContent = question?.prompt ?? '';
      hud.quizModalChoices?.replaceChildren();
      if (hud.quizModalFeedback) {
        hud.quizModalFeedback.textContent = state.solved
          ? '答對了，辨識挑戰完成。'
          : '選出同時符合你找到的線索的配對。';
      }
      for (const choice of question?.choices ?? []) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.choice = choice.id;
        btn.textContent = choice.text;
        btn.addEventListener('click', () => submit(choice.id));
        hud.choices.append(btn);
        if (hud.quizModalChoices) {
          const modalBtn = btn.cloneNode(true);
          modalBtn.addEventListener('click', () => submit(choice.id));
          hud.quizModalChoices.append(modalBtn);
        }
      }
    }
    for (const marker of markers) {
      const found = state.collected.includes(marker.id);
      marker.group.traverse((node) => {
        if (node.isMesh && node.material && node !== marker.beam && node !== marker.ring) {
          node.material.transparent = found;
          node.material.opacity = found ? 0.55 : 1;
        }
      });
      marker.beam.visible = !found;
      if (marker.ring) marker.ring.visible = !found;
      if (marker.glow) marker.glow.visible = !found;
    }
  }

  function apply(next, kind) {
    Object.assign(state, next);
    if (kind === 'collect' || kind === 'unlock') {
      sound?.tone?.(kind === 'unlock' ? 784 : 620, 0.18, 0.16, kind === 'unlock' ? 1174 : 880);
      if (kind === 'unlock') {
        sound?.win?.();
        unlockFlash = 1.4;
        hud.panel?.classList.add('justUnlocked');
        setTimeout(() => hud.panel?.classList.remove('justUnlocked'), 1400);
      }
    } else if (kind === 'correct') sound?.win?.();
    else if (kind === 'wrong' || kind === 'repeat') sound?.tone?.(220, 0.12, 0.1, 160);
    toast?.(state.feedback);
    render();
    return snapshot();
  }

  function collect(id) {
    const result = collectClue(state, id);
    return apply(result.state, result.kind);
  }

  function submit(choiceId) {
    const result = answerQuestion(state, choiceId);
    return apply(result.state, result.kind);
  }

  function reset() {
    closeInspect();
    return apply(resetQuest(state), 'reset');
  }

  function nearest() {
    const player = getPlayer();
    let best = null;
    for (const clue of CLUES) {
      if (state.collected.includes(clue.id)) continue;
      const d = Math.hypot(player.x - clue.x, player.z - clue.z);
      if (!best || d < best.d) best = { ...clue, d };
    }
    return best;
  }

  function placeClone(source, clue, y) {
    const group = new T.Group();
    group.name = clue.id + '_site';
    const base = source.base.clone(true);
    base.name = 'Base';
    const item = source[clue.id].clone(true);
    item.name = clue.id;
    const polish = (node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (!node.material) return;
      node.material = node.material.clone();
      if (node.material.map) {
        node.material.map.anisotropy = 16;
        node.material.map.colorSpace = T.SRGBColorSpace;
        node.material.map.minFilter = T.LinearMipmapLinearFilter;
        node.material.map.magFilter = T.LinearFilter;
        node.material.map.generateMipmaps = true;
        node.material.map.needsUpdate = true;
      }
      if (node.material.normalMap) {
        node.material.normalMap.colorSpace = T.NoColorSpace;
        node.material.normalMap.anisotropy = 8;
      }
      if (node.material.transparent || node.material.alphaTest > 0) {
        node.material.side = T.DoubleSide;
        node.material.alphaTest = Math.max(node.material.alphaTest || 0, 0.35);
        node.material.depthWrite = true;
      }
    };
    base.traverse(polish);
    item.traverse(polish);
    item.position.set(0, 0.43, 0);
    item.scale.setScalar(clue.id === 'Clue_B' ? 1.78 : clue.id === 'Clue_C' ? 1.42 : 1.02);
    group.add(base, item);
    group.position.set(clue.x, y, clue.z);
    group.scale.setScalar(1.28);
    const shadow = new T.Mesh(
      new T.CircleGeometry(1.62, 48),
      new T.MeshBasicMaterial({
        map: contactShadowMap(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.name = clue.id + '_shadow';
    const ring = new T.Mesh(
      new T.TorusGeometry(1.70, 0.026, 10, 72),
      new T.MeshBasicMaterial({
        color: clue.color,
        transparent: true,
        opacity: 0.30,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    ring.name = clue.id + '_ring';
    const glow = new T.PointLight(clue.color, 0.42, 4.4, 2);
    glow.position.set(0, 1.15, 0);
    glow.name = clue.id + '_glow';
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.028, 0.09, 2.8, 12),
      new T.MeshBasicMaterial({ color: clue.color, transparent: true, opacity: 0.045 })
    );
    beam.position.y = 1.85;
    beam.name = clue.id + '_beam';
    group.add(shadow, ring, glow, beam);
    root.add(group);
    markers.push({ id: clue.id, group, item, beam, ring, glow, y });
  }

  async function load() {
    if (location.protocol === 'file:') {
      showError('無法載入 assets/model.glb。請不要用 file:// 開啟，改在專案資料夾執行 python -m http.server 8000，再開 http://localhost:8000 。');
      return snapshot();
    }
    try {
      const gltf = await new GLTFLoader().loadAsync(modelUrl());
      const found = {};
      gltf.scene.traverse((node) => {
        if (node.name === 'Base' || CLUE_IDS.includes(node.name)) found[node.name] = node;
      });
      if (!found.Base || CLUE_IDS.some((id) => !found[id])) {
        throw new Error('GLB 缺少 Base 或 Clue_A／Clue_B／Clue_C');
      }
      const source = {
        base: found.Base,
        Clue_A: found.Clue_A,
        Clue_B: found.Clue_B,
        Clue_C: found.Clue_C,
      };
      for (const clue of CLUES) placeClone(source, clue, groundY(clue.x, clue.z, gardenRise));
      loaded = true;
      if (hud.error) hud.error.hidden = true;
      render();
    } catch (error) {
      showError('線索模型載入失敗：' + (error?.message || '無法讀取 assets/model.glb') + '。請確認已用本機伺服器開啟，且 assets/model.glb 存在。');
    }
    return snapshot();
  }

  function pick(clientX, clientY) {
    if (!loaded || !markers.length) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    for (const hit of hits) {
      const id = clueIdFrom(hit.object);
      if (id) {
        collect(id);
        return id;
      }
    }
    return null;
  }

  function update(dt) {
    pulse += dt;
    if (unlockFlash > 0) unlockFlash -= dt;
    for (const marker of markers) {
      const found = state.collected.includes(marker.id);
      marker.item.rotation.y = 0;
      marker.item.position.set(0, 0.43, 0);
      marker.beam.material.opacity = found ? 0 : 0.04 + Math.sin(pulse * 3) * 0.015;
      if (marker.ring) {
        marker.ring.material.opacity = found ? 0 : 0.26 + Math.sin(pulse * 3.2) * 0.05;
        marker.ring.rotation.z += dt * 0.35;
      }
    }
    const player = getPlayer();
    if (loaded && player) {
      for (const clue of CLUES) {
        if (!state.collected.includes(clue.id) && Math.hypot(player.x - clue.x, player.z - clue.z) < 4.2)
          collect(clue.id);
      }
    }
    const next = nearest();
    if (hud.nav) {
      hud.nav.hidden = !next;
      if (next) hud.nav.textContent = '導航：' + next.name + '　' + Math.round(next.d) + ' m';
    }
  }

  function openInspect(id = state.collected[0] || 'Clue_A') {
    const marker = markers.find((item) => item.id === id) || markers[0];
    if (!marker || !hud.inspect) return;
    closeInspect();
    hud.inspect.hidden = false;
    const view = hud.inspect.querySelector('canvas');
    void view.offsetWidth;
    const renderer = new T.WebGLRenderer({ canvas: view, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping ?? T.NoToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const inspectScene = new T.Scene();
    inspectScene.background = new T.Color(0xeef3f7);
    inspectScene.add(new T.HemisphereLight(0xfffaf4, 0xd5dde4, 1.18));
    const key = new T.DirectionalLight(0xfff6ea, 2.35);
    key.position.set(3.4, 6.0, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.4;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const fill = new T.DirectionalLight(0xf2f7ff, 1.05);
    fill.position.set(-3.6, 2.8, 2.6);
    const rim = new T.DirectionalLight(0xffffff, 0.92);
    rim.position.set(0.2, 3.4, -3.8);
    inspectScene.add(key, fill, rim);
    const floor = new T.Mesh(
      new T.CircleGeometry(5.4, 64),
      new T.MeshStandardMaterial({ color: 0xd5dee6, roughness: 0.94, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    floor.receiveShadow = true;
    inspectScene.add(floor);
    const clone = marker.group.clone(true);
    clone.position.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.traverse((node) => {
      if (/_(beam|ring|glow|shadow)$/.test(node.name || '')) node.visible = false;
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    inspectScene.add(clone);
    clone.updateMatrixWorld(true);
    const box = new T.Box3();
    clone.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      if (/_(beam|ring|glow|shadow)$/.test(node.name || '')) return;
      box.expandByObject(node);
    });
    const center = box.getCenter(new T.Vector3());
    const sphere = box.getBoundingSphere(new T.Sphere());
    const viewW = Math.max(1, view.clientWidth);
    const viewH = Math.max(1, view.clientHeight);
    renderer.setSize(viewW, viewH, false);
    const aspect = viewW / viewH;
    const inspectCamera = new T.PerspectiveCamera(32, aspect, 0.08, 80);
    const views = {
      Clue_A: new T.Vector3(0.26, 0.24, 0.94),
      Clue_B: new T.Vector3(0.42, 0.50, 0.76),
      Clue_C: new T.Vector3(0.40, 0.16, 0.90),
    };
    const dir = (views[marker.id] || views.Clue_A).clone().normalize();
    const corners = [];
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) corners.push(new T.Vector3(x, y, z));
      }
    }
    let dist = Math.max(sphere.radius * 2.4, 1.2);
    const target = center.clone();
    for (let step = 0; step < 8; step += 1) {
      inspectCamera.position.copy(target).add(dir.clone().multiplyScalar(dist));
      inspectCamera.lookAt(target);
      inspectCamera.updateMatrixWorld(true);
      inspectCamera.updateProjectionMatrix();
      let minX = 1;
      let maxX = 0;
      let minY = 1;
      let maxY = 0;
      for (const corner of corners) {
        const projected = corner.clone().project(inspectCamera);
        const sx = projected.x * 0.5 + 0.5;
        const sy = projected.y * 0.5 + 0.5;
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy);
        maxY = Math.max(maxY, sy);
      }
      const span = Math.max(maxX - minX, maxY - minY, 1e-4);
      dist *= span / 0.92;
      const midX = (minX + maxX) * 0.5;
      const midY = (minY + maxY) * 0.5;
      const right = new T.Vector3().setFromMatrixColumn(inspectCamera.matrixWorld, 0);
      const up = new T.Vector3().setFromMatrixColumn(inspectCamera.matrixWorld, 1);
      const halfH = Math.tan((inspectCamera.fov * Math.PI) / 360) * dist;
      const halfW = halfH * aspect;
      target.add(right.multiplyScalar((midX - 0.5) * 2 * halfW));
      target.add(up.multiplyScalar((midY - 0.5) * 2 * halfH));
    }
    inspectCamera.position.copy(target).add(dir.clone().multiplyScalar(dist));
    inspectCamera.lookAt(target);
    const controls = new OrbitControls(inspectCamera, view);
    controls.enableDamping = true;
    controls.target.copy(target);
    let active = true;
    function frame() {
      if (!active) return;
      const nextW = Math.max(1, view.clientWidth);
      const nextH = Math.max(1, view.clientHeight);
      if (view.width !== Math.floor(nextW * renderer.getPixelRatio()) || view.height !== Math.floor(nextH * renderer.getPixelRatio())) {
        renderer.setSize(nextW, nextH, false);
        inspectCamera.aspect = nextW / nextH;
        inspectCamera.updateProjectionMatrix();
      }
      controls.update();
      renderer.render(inspectScene, inspectCamera);
      requestAnimationFrame(frame);
    }
    frame();
    inspect = {
      close() {
        active = false;
        controls.dispose();
        renderer.dispose();
        hud.inspect.hidden = true;
      },
    };
  }

  function closeInspect() {
    inspect?.close();
    inspect = null;
  }

  hud.reset?.addEventListener('click', reset);
  hud.nav?.addEventListener('click', () => {
    const next = nearest();
    if (next) onNavigate?.(next);
  });
  hud.inspectClose?.addEventListener('click', closeInspect);
  $('clueLook')?.addEventListener('click', () => openInspect());
  hud.quizOpen?.addEventListener('click', () => {
    quizModalOpen = true;
    render();
  });
  hud.quizModalClose?.addEventListener('click', () => {
    quizModalOpen = false;
    render();
  });

  render();
  load();

  return {
    state,
    snapshot,
    collect,
    submit,
    reset,
    pick,
    update,
    load,
    openInspect,
    openQuiz() {
      if (!state.unlocked) return snapshot();
      quizModalOpen = true;
      render();
      return snapshot();
    },
    nearest,
    questionFor: () => questionFor(state.collected),
  };
}

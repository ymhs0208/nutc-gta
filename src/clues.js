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
    x: 7.4,
    z: -13.8,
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
  };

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
    if (state.unlocked) {
      const question = questionFor(state.collected);
      hud.prompt.textContent = question?.prompt ?? '';
      hud.choices.replaceChildren();
      for (const choice of question?.choices ?? []) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.choice = choice.id;
        btn.textContent = choice.text;
        btn.addEventListener('click', () => submit(choice.id));
        hud.choices.append(btn);
      }
    }
    for (const marker of markers) {
      const found = state.collected.includes(marker.id);
      marker.group.traverse((node) => {
        if (node.isMesh && node.material && node !== marker.beam) {
          node.material.transparent = found;
          node.material.opacity = found ? 0.55 : 1;
        }
      });
      marker.beam.visible = !found;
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
    item.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) node.material = node.material.clone();
      }
    });
    group.add(base, item);
    group.position.set(clue.x, y, clue.z);
    group.scale.setScalar(1.35);
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.08, 0.18, 4.6, 8),
      new T.MeshBasicMaterial({ color: clue.color, transparent: true, opacity: 0.38 })
    );
    beam.position.y = 2.6;
    beam.name = clue.id + '_beam';
    group.add(beam);
    root.add(group);
    markers.push({ id: clue.id, group, item, beam, y });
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
      marker.item.rotation.y += dt * (found ? 0.25 : 0.8);
      marker.item.position.y = found ? 0.12 : 0.18 + Math.sin(pulse * 2.2) * 0.08;
      marker.beam.material.opacity = found ? 0 : 0.22 + Math.sin(pulse * 3) * 0.12;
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
    const renderer = new T.WebGLRenderer({ canvas: view, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(view.clientWidth, view.clientHeight, false);
    const inspectScene = new T.Scene();
    inspectScene.add(new T.HemisphereLight(0xf2f6ff, 0x243044, 1.2));
    const lamp = new T.DirectionalLight(0xffffff, 1.4);
    lamp.position.set(2, 4, 3);
    inspectScene.add(lamp);
    const clone = marker.group.clone(true);
    clone.position.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.traverse((node) => {
      if (node.name?.endsWith('_beam')) node.visible = false;
    });
    inspectScene.add(clone);
    const inspectCamera = new T.PerspectiveCamera(45, view.clientWidth / Math.max(1, view.clientHeight), 0.1, 40);
    inspectCamera.position.set(3.2, 2.2, 4.4);
    const controls = new OrbitControls(inspectCamera, view);
    controls.enableDamping = true;
    controls.target.set(0, 1.05, 0);
    let active = true;
    function frame() {
      if (!active) return;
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
    nearest,
    questionFor: () => questionFor(state.collected),
  };
}

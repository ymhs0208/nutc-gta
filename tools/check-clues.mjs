// Developer QA for the W17/W18 clue rules. Not a substitute for human playtests.
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { browser } from './browser.mjs';
import { bundle } from './build.mjs';
import {
  createQuestState,
  collectClue,
  answerQuestion,
  resetQuest,
  questionFor,
} from '../src/clues.js';

function applyCollect(state, id) {
  return collectClue(state, id).state;
}
function applyAnswer(state, id) {
  return answerQuestion(state, id).state;
}

let unit = createQuestState();
assert.equal(unit.collected.length, 0);
assert.equal(unit.unlocked, false);
unit = applyCollect(unit, 'Clue_A');
assert.equal(unit.collected.length, 1);
assert.equal(unit.unlocked, false);
unit = applyCollect(unit, 'Clue_A');
assert.equal(unit.collected.length, 1, 'repeat clue must not double count');
unit = applyCollect(unit, 'Clue_B');
assert.equal(unit.collected.length, 2);
assert.equal(unit.unlocked, true);
const qAB = questionFor(unit.collected);
unit = applyCollect(unit, 'Clue_C');
assert.equal(unit.collected.length, 3);
assert.equal(unit.unlocked, true);
const qABC = questionFor(unit.collected);
assert.notEqual(qAB.prompt, qABC.prompt, 'stage 2 question must depend on collected clues');
const wrong = qABC.choices.find((c) => !c.correct);
const right = qABC.choices.find((c) => c.correct);
unit = applyAnswer(unit, wrong.id);
assert.equal(unit.score, 0);
unit = applyAnswer(unit, right.id);
assert.equal(unit.score, 10);
unit = applyAnswer(unit, right.id);
assert.equal(unit.score, 10, 'repeat correct must add 0');
unit = resetQuest(unit);
assert.deepEqual(unit.collected, []);
assert.equal(unit.score, 0);
assert.equal(unit.unlocked, false);
console.log('Passed rule-unit cases: lock, unlock, no double count, score, reset.');

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

mkdirSync('.preview', { recursive: true });
const src = readFileSync('src/ui.html', 'utf8').replace('/*STYLE*/', () => readFileSync('src/game.css', 'utf8'));
const code = await bundle('src/game.js', { __TEST__: 'true' });
const testHtml = src.replace('/*GAME*/', () => code);

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/test.html') {
    res.writeHead(200, { 'content-type': mime['.html'] });
    res.end(testHtml);
    return;
  }
  const file = resolve('.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(resolve('.')) || !existsSync(file)) {
    res.writeHead(404);
    res.end('missing');
    return;
  }
  res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const { port } = server.address();
const origin = 'http://127.0.0.1:' + port;

const b = await browser();
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  // Headless SwiftShader can take several seconds per frame, and Playwright
  // waits for a stable box before clicking the quiz buttons.
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(origin + '/test.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => window.inspectGame?.quest, null, { timeout: 90000 });
  await p.waitForFunction(() => inspectGame.quest.snapshot().loaded || inspectGame.quest.snapshot().loadError, null, {
    timeout: 30000,
  });
  const snap = () => p.evaluate(() => inspectGame.quest.snapshot());
  assert.equal((await snap()).loaded, true, 'GLB should load over HTTP');
  assert.equal(await p.locator('#clueCount').textContent(), '0');
  assert.equal(await p.locator('#clueQuiz').isVisible(), false);

  await p.evaluate(() => inspectGame.quest.collect('Clue_A'));
  assert.equal((await snap()).count, 1);
  assert.equal((await snap()).unlocked, false);
  assert.equal(await p.locator('#clueQuiz').isVisible(), false);

  await p.evaluate(() => inspectGame.quest.collect('Clue_A'));
  assert.equal((await snap()).count, 1);

  await p.evaluate(() => inspectGame.quest.collect('Clue_B'));
  assert.equal((await snap()).count, 2);
  assert.equal((await snap()).unlocked, true);
  assert.equal(await p.locator('#clueQuiz').isVisible(), true);
  const promptAB = await p.locator('#cluePrompt').textContent();

  await p.evaluate(() => inspectGame.quest.collect('Clue_C'));
  assert.equal((await snap()).count, 3);
  assert.equal((await snap()).unlocked, true);
  const promptABC = await p.locator('#cluePrompt').textContent();
  assert.notEqual(promptAB, promptABC);

  const choices = await p.evaluate(() => inspectGame.quest.questionFor().choices);
  await p.locator('#clueChoices button[data-choice="' + choices.find((c) => !c.correct).id + '"]').click();
  assert.equal((await snap()).score, 0);
  await p.locator('#clueChoices button[data-choice="' + choices.find((c) => c.correct).id + '"]').click();
  assert.equal((await snap()).score, 10);
  await p.locator('#clueChoices button[data-choice="' + choices.find((c) => c.correct).id + '"]').click();
  assert.equal((await snap()).score, 10);

  await p.locator('#clueReset').click();
  const reset = await snap();
  assert.equal(reset.count, 0);
  assert.equal(reset.score, 0);
  assert.equal(reset.unlocked, false);
  assert.equal(await p.locator('#clueQuiz').isVisible(), false);

  await p.screenshot({ path: '.preview/clues-reset.png' });
  await p.evaluate(() => {
    inspectGame.quest.collect('Clue_A');
    inspectGame.quest.collect('Clue_C');
  });
  await p.screenshot({ path: '.preview/clues-unlock.png' });
  await p.evaluate(() => inspectGame.quest.openInspect('Clue_A'));
  await p.waitForTimeout(250);
  assert.equal(await p.locator('#clueInspect').isVisible(), true);
  await p.locator('#clueInspectClose').click();

  await p.setViewportSize({ width: 390, height: 844 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 390), true);

  const fail = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await fail.goto(origin + '/test.html?model=assets/missing-model.glb', {
    waitUntil: 'domcontentloaded',
    timeout: 90000,
  });
  await fail.waitForFunction(() => window.inspectGame?.quest, null, { timeout: 90000 });
  await fail.waitForFunction(() => inspectGame.quest.snapshot().loadError, null, { timeout: 15000 });
  assert.match(await fail.locator('#clueError').textContent(), /載入失敗|無法/);
  assert.equal(await fail.locator('#clueError').isVisible(), true);
  await fail.screenshot({ path: '.preview/clues-load-fail.png' });

  assert.deepEqual(errors, []);
  console.log('Passed browser clue rules, linked quiz, reset, inspect and load-failure UI.');
} finally {
  await b.close();
  server.close();
}

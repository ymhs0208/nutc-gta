// W17／W18 互動原始碼入口。遊玩請用本機伺服器開啟 index.html，不要用 file://。
// 建置後的遊戲邏輯已包進 index.html；此檔保留可讀的規則與模型載入模組。
export {
  CLUES,
  CLUE_IDS,
  createQuestState,
  collectClue,
  answerQuestion,
  resetQuest,
  questionFor,
  modelUrl,
  createCampusQuest,
} from './src/clues.js';

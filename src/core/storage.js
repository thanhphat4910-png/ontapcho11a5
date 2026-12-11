// Đường dẫn: src/core/storage.js
const STORAGE_KEY = "quiz_app_history_v1";
const SETTINGS_KEY = "quiz_app_settings";

export function getHistory() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      return [];
    }
  }
  return [];
}

export function saveResult(resultData) {
  const history = getHistory();
  history.push(resultData);
  if (history.length > 50) history.shift();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getHistoryById(id) {
  const history = getHistory();
  return history.find((item) => item.id === id);
}

export function getSettings() {
  const data = localStorage.getItem(SETTINGS_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data);
      if (parsed.fontSize) parsed.fontSize = parseInt(parsed.fontSize);
      if (parsed.shuffleQuestions === undefined) parsed.shuffleQuestions = true;
      return parsed;
    } catch (e) {
      return {};
    }
  }
  // Mặc định ban đầu
  return { theme: "light", sound: true, fontSize: 16, shuffleQuestions: true };
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// Đường dẫn: src/main.js
import { loadSubjects } from "./subjects-loader.js";
import { ICONS, SUBJECT_ICON_MAP, injectIcons } from "./utils/icons.js";
import { renderSubjectPage } from "./pages/subject.js";
import { renderExamPage } from "./pages/exam.js";
import { renderProfilePage } from "./pages/profile.js";
import { openSettingsModal } from "./components/modal.js";
import { getSettings } from "./core/storage.js";

const app = document.getElementById("app-main");
let subjects = [];

async function router() {
  const hash = window.location.hash || "#/";
  const path = hash.replace("#", "").split("/");

  if (subjects.length === 0) {
    subjects = await loadSubjects();
  }

  if (hash === "#/" || hash === "") {
    await renderHome();
  } else if (path[1] === "subject" && path[2]) {
    const subject = subjects.find((s) => s.id === path[2]);
    if (subject) {
      renderSubjectPage(app, subject);
    } else {
      app.innerHTML = `<h1>Không tìm thấy môn học</h1><a href="#/">Về trang chủ</a>`;
    }
  } else if (path[1] === "exam" && path[2] && path[3]) {
    const subject = subjects.find((s) => s.id === path[2]);
    if (subject) {
      const exam = subject.exams.find((e) => e.id === path[3]);
      if (exam) {
        const mode = path[4] || "test"; // Mặc định là test nếu không có
        await renderExamPage(app, subject, exam, mode);
      } else {
        app.innerHTML = `<h1>Không tìm thấy đề thi</h1><a href="#/subject/${subject.id}">Quay lại</a>`;
      }
    }
  } else if (path[1] === "profile") {
    renderProfilePage(app, subjects); // Truyền subjects vào đây
  } else {
    app.innerHTML = `<h1>Chưa hỗ trợ đường dẫn này: ${hash}</h1><a href="#/">Về trang chủ</a>`;
  }

  injectIcons();
}

async function renderHome() {
  let html = `
        <div class="home-view">
            <h1>Chọn môn học</h1>
            <div class="subjects-grid">
    `;
  for (const sub of subjects) {
    const iconName = SUBJECT_ICON_MAP[sub.id] || "book";
    const examCount = sub.exams ? sub.exams.length : 0;
    html += `
            <button class="subject-tile" onclick="window.location.hash='#/subject/${sub.id}'">
                <span class="subject-tile-icon" data-icon="${iconName}"></span>
                <span class="subject-tile-name">${sub.name}</span>
                <span class="subject-tile-count">${examCount > 0 ? examCount + " đề" : "Chưa có đề"}</span>
            </button>
        `;
  }
  html += `</div></div>`;
  app.innerHTML = html;
}

// Xử lý các nút trên Header
document.getElementById("btn-home").addEventListener("click", () => {
  window.location.hash = "#/";
});

document.getElementById("btn-profile").addEventListener("click", () => {
  window.location.hash = "#/profile";
});

document.getElementById("btn-settings").addEventListener("click", () => {
  openSettingsModal();
});

window.addEventListener("hashchange", router);
window.addEventListener("DOMContentLoaded", () => {
  // LỖI ĐÃ ĐƯỢC SỬA: Thêm dòng khai báo biến settings ở đây
  const settings = getSettings();

  if (settings.theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }
  if (settings.fontSize) {
    document.documentElement.style.setProperty(
      "--base-font-size",
      settings.fontSize + "px",
    );
  }

  router();
  injectIcons();
});

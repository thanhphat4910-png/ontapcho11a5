// Đường dẫn: src/main.js
import { loadSubjects } from "./subjects-loader.js";
import { ICONS, SUBJECT_ICON_MAP, injectIcons } from "./utils/icons.js";
import { renderSubjectPage } from "./pages/subject.js";
import { renderExamPage } from "./pages/exam.js";
import { renderProfilePage } from "./pages/profile.js";
import { openSettingsModal, showConfirmModal } from "./components/modal.js";
import { getSettings, saveSettings } from "./core/storage.js"; // <-- Thêm saveSettings vào đây
import { renderRandomPage } from "./pages/random.js";
import { setSoundStatus } from "./utils/sound.js";

const app = document.getElementById("app-main");
let subjects = [];

async function router() {
  const hash = window.location.hash || "#/";
  const path = hash.replace("#", "").split("/");

  if (subjects.length === 0) {
    subjects = await loadSubjects();
    window.subjectsCache = subjects;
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
    // XỬ LÝ ĐỀ ẢO (RANDOM VÀ RETRY)
    if (path[2] === "random" || path[2] === "retry") {
      const mode = path[4] || "practice";
      const dummySubject = { id: path[2], name: "Luyện tập" };
      const dummyExam = { id: path[3], title: "Luyện tập", path: "" };
      await renderExamPage(app, dummySubject, dummyExam, mode);
      return;
    }

    // XỬ LÝ ĐỀ BÌNH THƯỜNG
    const subject = subjects.find((s) => s.id === path[2]);
    if (subject) {
      const exam = subject.exams.find((e) => e.id === path[3]);
      if (exam) {
        const mode = path[4] || "test";
        await renderExamPage(app, subject, exam, mode);
      } else {
        app.innerHTML = `<h1>Không tìm thấy đề thi</h1><a href="#/subject/${subject.id}">Quay lại</a>`;
      }
    }
  } else if (path[1] === "profile") {
    renderProfilePage(app, subjects);
  } else if (path[1] === "random") {
    renderRandomPage(app, subjects);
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

  html += `
            <button class="subject-tile" onclick="window.location.hash='#/random'" style="border-style: dashed; border-width: 2px;">
                <span class="subject-tile-icon" data-icon="shuffle"></span>
                <span class="subject-tile-name">Tạo đề ngẫu nhiên</span>
                <span class="subject-tile-count">Trộn đề tự động</span>
            </button>
    `;

  html += `</div></div>`;
  app.innerHTML = html;
}

// Xử lý các nút trên Header
document.getElementById("btn-home").addEventListener("click", () => {
  const hash = window.location.hash || "#/";

  // Nếu đang ở trong màn hình làm bài thi
  if (hash.startsWith("#/exam/")) {
    showConfirmModal(
      "Thoát bài làm?",
      "Bài làm hiện tại sẽ bị hủy và không được lưu vào lịch sử. Bạn có chắc chắn muốn thoát?",
      () => {
        window.location.hash = "#/";
      },
      "Thoát",
      "Tiếp tục làm bài",
      true,
    );
  } else {
    // Nếu đang ở các trang bình thường (Trang chủ, Hồ sơ, Cài đặt) thì về thẳng
    window.location.hash = "#/";
  }
});

document.getElementById("btn-profile").addEventListener("click", () => {
  window.location.hash = "#/profile";
});

document.getElementById("btn-settings").addEventListener("click", () => {
  openSettingsModal();
});

// THÊM SỰ KIỆN CHO NÚT ÂM THANH
document.getElementById("btn-sound").addEventListener("click", () => {
  const settings = getSettings();
  const newStatus = !(settings.sound !== undefined ? settings.sound : true);

  // Cập nhật biến toàn cục
  settings.sound = newStatus;
  setSoundStatus(newStatus);
  saveSettings(settings); // Bây giờ đã có hàm này

  // Đổi icon
  const soundIcon = document.getElementById("sound-icon-container");
  if (soundIcon) {
    soundIcon.setAttribute("data-icon", newStatus ? "soundOn" : "soundOff");
    injectIcons(); // Vẽ lại icon SVG
  }
});

window.addEventListener("hashchange", router);
window.addEventListener("DOMContentLoaded", () => {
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

  // XỬ LÝ TRẠNG THÁI ÂM THANH BAN ĐẦU
  const soundEnabled = settings.sound !== undefined ? settings.sound : true;
  setSoundStatus(soundEnabled);
  const soundIcon = document.getElementById("sound-icon-container");
  if (soundIcon) {
    soundIcon.setAttribute("data-icon", soundEnabled ? "soundOn" : "soundOff");
  }

  router();
  injectIcons();
});

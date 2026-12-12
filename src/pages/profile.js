// Đường dẫn: src/pages/profile.js
import { getHistory } from "../core/storage.js";
import { renderResultPage } from "./result.js";

export function renderProfilePage(app, subjects) {
  const history = getHistory();
  history.sort((a, b) => new Date(b.date) - new Date(a.date));

  let html = `
        <div class="profile-view">
            <div class="profile-header">
                <div class="profile-name">Hồ sơ học tập</div>
                <p class="muted" style="margin-top: 0.5rem;">Tổng số bài đã làm: ${history.length}</p>
            </div>
            
            <div class="history-section">
                <h3>Lịch sử làm bài (Bấm để xem lại)</h3>
    `;

  if (history.length === 0) {
    html += `<p class="muted" style="margin-top: 1rem;">Bạn chưa làm bài kiểm tra nào. Hãy bắt đầu ôn tập nhé!</p>`;
  } else {
    html += `<div class="history-list">`;
    history.forEach((item) => {
      const d = new Date(item.date);
      const dateStr = d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const percent = (item.score / item.maxScore) * 100;
      let scoreColor = "var(--primary)";
      if (percent < 50) scoreColor = "var(--danger)";
      else if (percent >= 80) scoreColor = "var(--success)";

      html += `
                <button class="history-item" data-id="${item.id}">
                    <div class="history-title">${item.examTitle}</div>
                    <div class="history-meta" style="display: flex; justify-content: space-between; align-items: center;">
                        <span>Môn: <strong>${item.subjectName}</strong> | ${dateStr}</span>
                        <span style="font-size: 1.1rem; color: ${scoreColor}; font-weight: bold;">
                            ${item.score.toFixed(2)} / ${item.maxScore.toFixed(2)}
                        </span>
                    </div>
                </button>
            `;
    });
    html += `</div>`;
  }

  html += `</div></div>`;
  app.innerHTML = html;

  // Gắn sự kiện click cho từng item
  document.querySelectorAll(".history-item").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const historyId = e.currentTarget.dataset.id;
      const record = history.find((h) => h.id === historyId);
      if (!record) return;

      app.innerHTML = `<p style="text-align:center; padding: 2rem;">⏳ Đang tải lại bài làm cũ...</p>`;

      try {
        // Tạo subject/exam giả lập để không bị lỗi nếu môn học không tồn tại trong mảng gốc
        const subject = subjects.find((s) => s.id === record.subjectId) || {
          id: record.subjectId,
          name: record.subjectName,
        };
        const exam = { id: record.examId, title: record.examTitle };

        let examData;
        if (record.examSnapshot) {
          // Ưu tiên dùng dữ liệu đã lưu (dành cho đề random, retry)
          examData = record.examSnapshot;
        } else {
          // Fallback: Đi fetch file JSON nếu là đề thường cũ
          const originalSubject = subjects.find(
            (s) => s.id === record.subjectId,
          );
          if (originalSubject && originalSubject.exams) {
            const originalExam = originalSubject.exams.find(
              (ex) => ex.id === record.examId,
            );
            if (originalExam && originalExam.path) {
              const response = await fetch(originalExam.path);
              examData = await response.json();
            }
          }
          if (!examData) throw new Error("Không tìm thấy file đề gốc");
        }

        renderResultPage(
          app,
          subject,
          exam,
          examData,
          record.userAnswers,
          true,
        );
        window.scrollTo(0, 0);
      } catch (error) {
        console.error(error);
        alert("Không thể tải lại dữ liệu đề thi này! Lỗi: " + error.message);
        renderProfilePage(app, subjects);
      }
    });
  });
}

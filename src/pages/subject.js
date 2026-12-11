// Đường dẫn: src/pages/subject.js

export function renderSubjectPage(app, subject) {
  if (!subject.exams || subject.exams.length === 0) {
    app.innerHTML = `<div class="subject-view"><h1 class="subject-title" style="color: ${subject.color}">${subject.name}</h1><p class="muted">Môn học này hiện chưa có đề thi nào.</p></div>`;
    return;
  }

  let html = `
        <div class="subject-view">
            <h1 class="subject-title" style="color: ${subject.color}; border-bottom-color: ${subject.color}">
                ${subject.name}
            </h1>
            <div class="exam-list">`;

  subject.exams.forEach((exam) => {
    const descHtml = exam.description
      ? `<div class="exam-desc" style="margin-top: 5px;">${exam.description}</div>`
      : "";

    // Sử dụng flex-row, justify-content: space-between và align-items: center để căn giữa
    html += `
            <div class="exam-card" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; padding: 1.25rem; cursor: default;">
                
                <!-- BÊN TRÁI: THÔNG TIN ĐỀ THI -->
                <div style="flex: 1; min-width: 220px;">
                    <div class="exam-card-header" style="margin-bottom: 0.35rem;">
                        <span class="exam-card-icon" data-icon="fileText"></span>
                        <span class="exam-title" style="font-size: 1.1rem;">${exam.title}</span>
                    </div>
                    <div class="exam-meta">
                        <span style="display:inline-flex; align-items:center; gap:4px;">
                            <span style="width:14px; height:14px; display:inline-block;" data-icon="clock"></span>
                            Thời gian: ${exam.duration} phút
                        </span>
                    </div>
                    ${descHtml}
                </div>
                
                <!-- BÊN PHẢI: 2 NÚT BẤM -->
                <div style="display: flex; gap: 10px; align-items: center; flex-shrink: 0;">
                    <button class="btn btn-outline" style="padding: 0.5rem 1.2rem; font-weight: 600;" onclick="window.location.hash='#/exam/${subject.id}/${exam.id}/practice'">
                        Luyện tập
                    </button>
                    <button class="btn btn-primary" style="padding: 0.5rem 1.2rem; font-weight: 600;" onclick="window.location.hash='#/exam/${subject.id}/${exam.id}/test'">
                        Thi thử
                    </button>
                </div>
            </div>`;
  });
  html += `</div></div>`;
  app.innerHTML = html;
}

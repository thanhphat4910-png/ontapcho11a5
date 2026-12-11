// Đường dẫn: src/pages/result.js
import { calculateTotalScore } from "../core/scoring.js";
import { saveResult } from "../core/storage.js";

export function renderResultPage(
  app,
  subject,
  exam,
  examData,
  userAnswers,
  isReview = false,
) {
  const { totalScore, correctCount, details } = calculateTotalScore(
    examData.questions,
    userAnswers,
  );

  const maxScore = examData.questions.reduce((sum, q) => {
    if (q.type === "multiple-choice" || q.type === "short-answer")
      return sum + (q.score || 0.25);
    if (q.type === "true-false") return sum + 1.0;
    if (q.type === "fill-blank") return sum + q.blanks.length * 0.25;
    return sum;
  }, 0);

  if (!isReview) {
    const resultRecord = {
      id: Date.now().toString(),
      subjectId: subject.id,
      subjectName: subject.name,
      examId: exam.id,
      examTitle: examData.title || exam.title,
      score: totalScore,
      maxScore: maxScore,
      userAnswers: userAnswers,
      date: new Date().toISOString(),
    };
    saveResult(resultRecord);
  }

  const wrongDetails = details.filter((d) => !d.isCorrect);
  const wrongQuestions = wrongDetails.map((d) => d.question); // Chỉ lấy data câu hỏi sai

  const backBtnHtml = isReview
    ? `<button class="btn btn-primary" onclick="window.location.hash='#/profile'">Về Hồ sơ</button>`
    : `<button class="btn btn-primary" onclick="window.location.hash='#/subject/${subject.id}'">Về danh sách đề</button>`;

  // GIAO DIỆN CHÍNH
  let html = `
        <div class="summary-view">
            <div class="summary-card">
                <h2>${isReview ? "Chi tiết bài làm" : "Kết quả bài thi"}</h2>
                <div class="summary-score">${totalScore.toFixed(2)} <small>/ ${maxScore.toFixed(2)}</small></div>
                <p>Số câu đúng tuyệt đối: <strong>${correctCount} / ${examData.questions.length}</strong></p>
                
                <div class="summary-actions" style="margin-top: 1.5rem; display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
                    ${backBtnHtml}
                    
                    ${
                      wrongQuestions.length > 0
                        ? `
                        <button class="btn" id="btn-retry-wrong" style="background-color: var(--warning); border-color: var(--warning); color: #fff; font-weight: bold;">
                            Luyện lại câu sai (${wrongQuestions.length} câu)
                        </button>
                    `
                        : ""
                    }
                    
                    <button class="btn btn-ghost" id="btn-redo-all">Làm lại toàn bộ</button>
                    
                    <button class="btn btn-primary" id="btn-toggle-view" style="background-color: var(--success); border-color: var(--success); margin-top: 10px; width: 100%;">
                        Xem toàn bộ bài làm
                    </button>
                </div>
            </div>
            
            <!-- KHU VỰC CHỈ HIỆN CÂU SAI (Mặc định) -->
            <div id="wrong-only-view" style="margin-top: 1.5rem;">
                <h3 style="margin-bottom: 0.5rem;">Chi tiết các câu làm sai / chưa hoàn thành</h3>
    `;

  if (wrongDetails.length === 0) {
    html += `<div class="feedback correct" style="text-align:center; padding: 2rem;">
                    🎉 Tuyệt vời! Bạn đã làm đúng tất cả các câu hỏi.
                 </div>`;
  } else {
    html += `<div class="wrong-list">`;
    wrongDetails.forEach((d) => {
      html += renderReviewItem(d.question, d.userAnswer);
    });
    html += `</div>`;
  }
  html += `</div>`;

  // KHU VỰC HIỆN TOÀN BỘ BÀI LÀM (Bị ẩn mặc định)
  html += `
            <div id="all-questions-view" style="display: none; margin-top: 1.5rem;">
                <h3 style="margin-bottom: 0.5rem;">Toàn bộ bài làm</h3>
                <div class="wrong-list">
    `;
  details.forEach((d) => {
    html += renderReviewItem(d.question, d.userAnswer);
  });
  html += `</div></div></div>`;

  app.innerHTML = html;

  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise([app]).catch((err) => console.log(err));
  }
  renderChartsInReview(examData.questions);

  // --- XỬ LÝ SỰ KIỆN ---
  const btnToggle = document.getElementById("btn-toggle-view");
  const wrongView = document.getElementById("wrong-only-view");
  const allView = document.getElementById("all-questions-view");

  btnToggle.addEventListener("click", () => {
    if (wrongView.style.display !== "none") {
      wrongView.style.display = "none";
      allView.style.display = "block";
      btnToggle.textContent = "Chỉ xem câu sai";
      btnToggle.style.backgroundColor = "var(--surface-2)";
      btnToggle.style.color = "var(--text)";
      btnToggle.style.borderColor = "var(--border)";
    } else {
      wrongView.style.display = "block";
      allView.style.display = "none";
      btnToggle.textContent = "Xem toàn bộ bài làm";
      btnToggle.style.backgroundColor = "var(--success)";
      btnToggle.style.color = "#fff";
      btnToggle.style.borderColor = "var(--success)";
    }
  });

  // Xử lý Luyện lại câu sai
  // Xử lý Luyện lại câu sai
  const btnRetryWrong = document.getElementById("btn-retry-wrong");
  if (btnRetryWrong) {
    btnRetryWrong.addEventListener("click", () => {
      // Lưu các câu hỏi sai vào bộ nhớ tạm
      sessionStorage.setItem("retry_questions", JSON.stringify(wrongQuestions));

      const targetHash = `#/exam/${subject.id}/${exam.id}/practice`;

      // Nếu đang ở đúng trang practice thì ép tải lại, nếu khác thì chuyển hướng
      if (window.location.hash === targetHash) {
        window.location.reload();
      } else {
        window.location.hash = targetHash;
      }
    });
  }

  // Xử lý Làm lại toàn bộ
  document.getElementById("btn-redo-all").addEventListener("click", () => {
    sessionStorage.removeItem("retry_questions");
    window.location.reload(); // Ép tải lại trang hiện tại
  });
}

// HÀM TẠO GIAO DIỆN CHO 1 CÂU HỎI KHI XEM LẠI
function renderReviewItem(q, userAnswer) {
  let html = `<div class="wrong-item" style="padding: 1.5rem 1rem; border-bottom: 1px solid var(--border); background: var(--surface); border-radius: 8px; margin-bottom: 1rem; box-shadow: var(--shadow);">`;

  // Hiển thị Đoạn văn / Âm thanh / Hình ảnh
  if (q.passage)
    html += `<div class="passage-box" style="margin-bottom: 1rem;"><div class="passage-title">${q.passage.title || "Đoạn văn"}</div><div class="passage-content">${q.passage.content}</div></div>`;
  if (q.audio)
    html += `<div style="margin-bottom: 1rem;"><audio controls src="${q.audio}" style="width: 100%; max-width: 400px;"></audio></div>`;
  if (q.image)
    html += `<div style="margin-bottom: 1rem;"><img src="${q.image}" alt="Hình minh họa" style="max-width: 100%; border-radius: 8px;"></div>`;
  if (q.chart) {
    html += `<div class="chart-container" style="position: relative; height: 250px; width: 100%; margin-bottom: 1rem;"><canvas id="review-chart-${q.id}"></canvas></div>`;
  }
  if (q.charts && Array.isArray(q.charts)) {
    html += `<div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center; margin-bottom: 1rem;">`;
    q.charts.forEach((c, idx) => {
      html += `
                <div style="flex: 1; min-width: 250px;">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px;">${c.title || ""}</div>
                    <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
                        <canvas id="review-chart-${q.id}-${idx}"></canvas>
                    </div>
                </div>
            `;
    });
    html += `</div>`;
  }
  // Nội dung câu hỏi
  html += `<div style="margin-bottom: 1rem; font-weight: 500;">${q.content}</div>`;

  // --- HIỂN THỊ ĐÁP ÁN THEO TỪNG LOẠI ---

  if (q.type === "multiple-choice") {
    html += `<div class="options">`;
    q.options.forEach((opt, i) => {
      const label = String.fromCharCode(65 + i);
      let btnClass = "option";
      let stateMarker = "";

      if (opt.id === q.correctOptionId) {
        btnClass += " correct";
        stateMarker = `<span class="state-marker">✓ Đáp án đúng</span>`;
      } else if (opt.id === userAnswer && userAnswer !== q.correctOptionId) {
        btnClass += " wrong";
        stateMarker = `<span class="state-marker">✗ Bạn chọn</span>`;
      } else if (opt.id === userAnswer && userAnswer === q.correctOptionId) {
        stateMarker = `<span class="state-marker">✓ Bạn chọn đúng</span>`;
      }

      html += `<div class="${btnClass}" style="cursor: default; pointer-events: none;">
                        <span class="opt-label">${label}.</span>
                        <span class="opt-text">${opt.text}</span>
                        ${stateMarker}
                     </div>`;
    });
    html += `</div>`;
  } else if (q.type === "true-false") {
    html += `<div class="statements">`;
    q.statements.forEach((st) => {
      const uVal = userAnswer ? userAnswer[st.id] : undefined;
      html += `<div class="statement">
                        <div class="statement-text">${st.text}</div>
                        <div class="statement-actions">
                            <button class="tf-btn ${st.correct === true ? "correct" : uVal === true ? "wrong" : ""}" style="pointer-events: none;">
                                Đúng ${uVal === true && st.correct === true ? "(Bạn chọn)" : uVal === true && st.correct === false ? "(Bạn chọn - Sai)" : ""}
                            </button>
                            <button class="tf-btn ${st.correct === false ? "correct" : uVal === false ? "wrong" : ""}" style="pointer-events: none;">
                                Sai ${uVal === false && st.correct === false ? "(Bạn chọn)" : uVal === false && st.correct === true ? "(Bạn chọn - Sai)" : ""}
                            </button>
                        </div>
                     </div>`;
    });
    html += `</div>`;
  } else if (q.type === "short-answer") {
    const normalize = (str) =>
      String(str).trim().toLowerCase().replace(/,/g, ".");
    const isCorrect = normalize(userAnswer) === normalize(q.answer);

    html += `<div class="feedback ${isCorrect ? "correct" : "wrong"}" style="margin-top: 0;">
                    <div class="feedback-title">Bạn trả lời: <span style="font-size: 1.1rem">${userAnswer || "(Bỏ trống)"}</span></div>
                 </div>
                 <div class="feedback correct" style="margin-top: 0.5rem;">
                    <div class="feedback-title">Đáp án đúng: <span style="font-size: 1.1rem">${q.answer}</span></div>
                 </div>`;
  } else if (q.type === "fill-blank") {
    let parsedContent = q.content.replace(
      /\{\{([^}]+)\}\}/g,
      (match, blankId) => {
        const uAns = userAnswer ? userAnswer[blankId] : undefined;
        const blankConfig = q.blanks.find((b) => b.id === blankId);
        const isCorrect = uAns === blankConfig.correctAnswerId;

        const uText = uAns
          ? q.options.find((o) => o.id === uAns)?.text || "..."
          : "...";
        const cText =
          q.options.find((o) => o.id === blankConfig.correctAnswerId)?.text ||
          "...";

        // Render gọn gàng, không có khoảng trắng thừa
        if (isCorrect) {
          return `<span class="fill-blank correct" style="pointer-events: none;">${uText}</span>`;
        } else {
          return `<span class="fill-blank wrong" style="pointer-events: none;">
                            <span style="text-decoration: line-through; opacity: 0.7; font-size: 0.9em;">${uText}</span> 
                            <span style="color: var(--success); font-weight: bold; margin-left: 4px;">${cText}</span>
                        </span>`;
        }
      },
    );
    html += `<div class="fill-sentence">${parsedContent}</div>`;
  }

  // Giải thích
  if (q.explanation) {
    html += `<div class="explanation" style="margin-top: 1rem;">
                    <strong>Giải thích:</strong> ${q.explanation}
                 </div>`;
  }

  html += `</div>`;
  return html;
}

// Hàm vẽ lại biểu đồ trong trang kết quả
function renderChartsInReview(questions) {
  if (typeof Chart === "undefined") return;
  questions.forEach((q) => {
    if (q.chart) {
      const canvas = document.getElementById(`review-chart-${q.id}`);
      if (canvas) {
        new Chart(canvas, {
          type: q.chart.type || "bar",
          data: {
            labels: q.chart.labels || [],
            datasets: q.chart.datasets || [],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              title: { display: !!q.chart.title, text: q.chart.title },
              legend: { position: "bottom" },
            },
          },
        });
      }
    }

    // THÊM ĐOẠN NÀY ĐỂ VẼ NHIỀU BIỂU ĐỒ
    if (q.charts && Array.isArray(q.charts)) {
      q.charts.forEach((c, idx) => {
        const canvas = document.getElementById(`review-chart-${q.id}-${idx}`);
        if (canvas) {
          new Chart(canvas, {
            type: c.type || "bar",
            data: { labels: c.labels || [], datasets: c.datasets || [] },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                title: { display: false },
                legend: { position: "bottom" },
              },
            },
          });
        }
      });
    }
  });
}

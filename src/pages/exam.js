// Đường dẫn: src/pages/exam.js
import { renderQuestion } from "../components/question-renderer.js";
import { renderResultPage } from "./result.js";
import { playSound } from "../utils/sound.js";
import { showConfirmModal } from "../components/modal.js";
import { getSettings } from "../core/storage.js";
import { checkAnswer } from "../core/scoring.js";
import { injectIcons } from "../utils/icons.js";

let currentIndex = 0;
let blocks = [];
let examData = null;
let userAnswers = {};
let checkedAnswers = {};
let bookmarks = {};
let mode = "test";
let currentSubject, currentExam, currentApp;
let timerInterval = null;
let globalKeydownHandler = null;

function shuffleArray(array) {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

function shuffleQuestions(questions, subjectId) {
  let processedQs = questions.map((q) => {
    let newQ = { ...q };
    if (newQ.type === "multiple-choice" && newQ.options)
      newQ.options = shuffleArray(newQ.options);
    if (newQ.type === "true-false" && newQ.statements)
      newQ.statements = shuffleArray(newQ.statements);
    return newQ;
  });

  if (subjectId === "tieng-anh") {
    const listeningQs = [];
    const otherChunks = [];
    const tempGroups = {};
    const independentQs = [];

    processedQs.forEach((q) => {
      if (q.group_id) {
        if (!tempGroups[q.group_id]) tempGroups[q.group_id] = [];
        tempGroups[q.group_id].push(q);
      } else {
        independentQs.push(q);
      }
    });

    for (const [gid, qs] of Object.entries(tempGroups)) {
      if (qs[0].group_type === "audio") listeningQs.push(...qs);
      else otherChunks.push(qs);
    }
    independentQs.forEach((q) => otherChunks.push([q]));

    const shuffledChunks = shuffleArray(otherChunks);
    let finalQuestions = [...listeningQs];
    shuffledChunks.forEach((chunk) => finalQuestions.push(...chunk));
    return finalQuestions;
  }

  const groupedBySection = {};
  const sectionOrder = [];
  processedQs.forEach((q) => {
    const sec = q.section || "Mặc định";
    if (!groupedBySection[sec]) {
      groupedBySection[sec] = [];
      sectionOrder.push(sec);
    }
    groupedBySection[sec].push(q);
  });

  let finalQuestions = [];
  sectionOrder.forEach((sec) => {
    const shuffledSection = shuffleArray(groupedBySection[sec]);
    finalQuestions.push(...shuffledSection);
  });
  return finalQuestions;
}

function processBlocks(questions) {
  const result = [];
  questions.forEach((q) => {
    if (q.group_id) {
      let block = result.find((b) => b.group_id === q.group_id);
      if (!block) {
        block = {
          group_id: q.group_id,
          group_type: q.group_type,
          group_audio: q.group_audio,
          group_passage: q.group_passage,
          group_instruction: q.group_instruction,
          questions: [],
        };
        result.push(block);
      }
      block.questions.push(q);
    } else {
      result.push({ group_id: null, questions: [q] });
    }
  });
  return result;
}

export async function renderExamPage(app, subject, exam, examMode) {
  // DỌN DẸP SỰ KIỆN BÀN PHÍM CŨ NẾU CÓ (Tránh bị dính phím khi đổi trang)
  if (globalKeydownHandler) {
    document.removeEventListener("keydown", globalKeydownHandler);
    globalKeydownHandler = null;
  }

  app.innerHTML = `<p style="text-align:center; padding: 2rem;">⏳ Đang tải đề thi...</p>`;

  currentIndex = 0;
  userAnswers = {};
  checkedAnswers = {};
  bookmarks = {};
  mode = examMode;
  currentSubject = subject;
  currentExam = exam;
  currentApp = app;

  try {
    let rawExamData;

    // 1. XỬ LÝ ĐỀ RANDOM VÀ RETRY (TỪ SESSION STORAGE)
    if (subject.id === "random") {
      const randomDataStr = sessionStorage.getItem("random_exam_data");
      const randomSubStr = sessionStorage.getItem("random_exam_subject");
      if (randomDataStr && randomSubStr) {
        rawExamData = JSON.parse(randomDataStr);
        currentSubject = JSON.parse(randomSubStr);
        currentExam.title = rawExamData.title;
        sessionStorage.removeItem("random_exam_data");
        sessionStorage.removeItem("random_exam_subject");
      } else {
        throw new Error("Không tìm thấy dữ liệu đề ngẫu nhiên");
      }
    } else if (subject.id === "retry") {
      const retryDataStr = sessionStorage.getItem("retry_exam_data");
      if (retryDataStr) {
        rawExamData = JSON.parse(retryDataStr);
        currentExam.title = rawExamData.title;
        if (rawExamData.originalSubjectId) {
          currentSubject = {
            id: rawExamData.originalSubjectId,
            name: "Luyện tập",
          };
        }
        sessionStorage.removeItem("retry_exam_data");
      } else {
        throw new Error("Không tìm thấy dữ liệu luyện tập");
      }
    }
    // 2. XỬ LÝ ĐỀ BÌNH THƯỜNG
    else {
      const response = await fetch(exam.path);
      if (!response.ok) throw new Error(`Lỗi tải file JSON`);
      rawExamData = await response.json();
    }

    examData = rawExamData;
    const settings = getSettings();
    if (settings.shuffleQuestions) {
      examData.questions = shuffleQuestions(
        examData.questions,
        currentSubject.id,
      );
    }

    blocks = processBlocks(examData.questions);

    let html = `
            <div class="exam-view">
                <div class="exam-sticky-header">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <button class="btn btn-ghost btn-icon" id="btn-exit-exam">
                            <span data-icon="arrowLeft" style="width: 20px; height: 20px; display: inline-block;"></span>
                        </button>
                        <strong>${examData.title || exam.title} <span style="font-size: 0.8rem; color: var(--primary);">(${mode === "practice" ? "Luyện tập" : "Thi thử"})</span></strong>
                    </div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <div class="exam-timer" id="exam-timer">${examData.duration || exam.duration}:00</div>
                        <button class="btn btn-with-icon" id="btn-toggle-palette">
                            <span data-icon="grid" style="width:16px; height:16px; display:inline-block;"></span>
                            <span class="btn-text">DS Câu hỏi</span>
                        </button>
                    </div>
                </div>

                <div class="question-palette-overlay" id="palette-overlay"></div>
                <div class="question-palette" id="question-palette">
                    <div class="palette-header">
                        <h3>Danh sách câu hỏi</h3>
                        <button class="btn-close-palette" id="btn-close-palette">×</button>
                    </div>
                    <div class="palette-body" id="palette-body"></div>
                </div>

                <div class="exam-question-list" id="exam-questions" style="min-height: 50vh;"></div>

                <div class="exam-bottom-actions" id="exam-bottom-actions">
                    <button class="btn btn-ghost" id="btn-prev" style="flex: 0.5;">&larr; Câu trước</button>
                    ${mode === "practice" ? `<button class="btn btn-primary" id="btn-action" style="flex: 1;">Kiểm tra</button>` : `<button class="btn btn-primary" id="btn-action" style="flex: 1;">Câu tiếp &rarr;</button>`}
                </div>
            </div>
        `;

    app.innerHTML = html;
    injectIcons();

    startTimer(examData.duration || exam.duration);
    attachEvents();
    renderCurrentBlock();

    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([app]).catch((err) => console.log(err));
    }
  } catch (error) {
    console.error(error);
    app.innerHTML = `<h2 style="color: red; text-align:center;">❌ Lỗi: ${error.message}</h2>`;
  }
}

function renderCurrentBlock() {
  const container = document.getElementById("exam-questions");
  const block = blocks[currentIndex];
  const isLast = currentIndex === blocks.length - 1;

  const existingAudios = container.querySelectorAll("audio");
  const audioStates = Array.from(existingAudios).map((a) => ({
    src: a.getAttribute("src"),
    currentTime: a.currentTime,
    paused: a.paused,
  }));

  let html = "";

  if (block.group_id) {
    html += `<div class="group-header" style="background: var(--surface); padding: 1rem; border-radius: 8px; margin-bottom: 1rem; border-left: 4px solid var(--primary); box-shadow: var(--shadow);">`;
    if (block.group_instruction)
      html += `<div style="font-weight: 600; margin-bottom: 10px; color: var(--primary);">${block.group_instruction}</div>`;
    if (block.group_type === "audio" && block.group_audio)
      html += `<audio controls src="${block.group_audio}" style="width: 100%; max-width: 400px; margin-bottom: 10px;"></audio>`;
    if (block.group_type === "passage" && block.group_passage)
      html += `<div class="passage-box" style="margin-bottom: 0;"><div class="passage-title">${block.group_passage.title || "Đọc đoạn văn sau:"}</div><div class="passage-content">${block.group_passage.content}</div></div>`;
    html += `</div>`;
  }

  container.innerHTML = html;
  block.questions.forEach((q) => {
    const globalIndex = examData.questions.findIndex(
      (item) => item.id === q.id,
    );
    const qHtml = renderQuestion(
      q,
      globalIndex,
      currentSubject,
      userAnswers,
      checkedAnswers,
      bookmarks,
    );
    container.innerHTML += qHtml;
    if (q.chart || q.charts) renderChart(q);
  });

  const newAudios = container.querySelectorAll("audio");
  newAudios.forEach((newAudio) => {
    const oldState = audioStates.find(
      (s) => s.src === newAudio.getAttribute("src"),
    );
    if (oldState) {
      newAudio.currentTime = oldState.currentTime;
      if (!oldState.paused)
        newAudio.play().catch((e) => console.log("Bị chặn autoplay:", e));
    }
  });

  const btnPrev = document.getElementById("btn-prev");
  const btnAction = document.getElementById("btn-action");
  btnPrev.disabled = currentIndex === 0;

  if (mode === "practice") {
    const allAnswered = block.questions.every((q) => {
      const ans = userAnswers[q.id];
      if (!ans) return false;
      if (q.type === "multiple-choice" || q.type === "short-answer")
        return String(ans).trim() !== "";
      if (q.type === "true-false")
        return Object.keys(ans).length === q.statements.length;
      if (q.type === "fill-blank")
        return Object.keys(ans).length === q.blanks.length;
      return true;
    });

    const isChecked = checkedAnswers[block.questions[0].id];
    if (isChecked) {
      btnAction.textContent = isLast ? "Hoàn thành" : "Tiếp tục →";
      btnAction.classList.replace("btn-primary", "btn-success");
      btnAction.style.background = "var(--success)";
      btnAction.disabled = false;
    } else {
      btnAction.textContent = "Kiểm tra";
      btnAction.classList.replace("btn-success", "btn-primary");
      btnAction.style.background = "";
      btnAction.disabled = !allAnswered;
    }
  } else {
    btnAction.textContent = isLast ? "Nộp bài" : "Câu tiếp →";
    btnAction.disabled = false;
  }

  updatePaletteStatus();
  buildPalette();
  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise([container]).catch((err) => console.log(err));
  }
}

function updatePaletteStatus() {
  document.querySelectorAll(".palette-btn").forEach((btn) => {
    const qid = btn.dataset.qid;
    if (
      userAnswers[qid] !== undefined &&
      Object.keys(userAnswers[qid] || {}).length > 0 &&
      String(userAnswers[qid]).trim() !== ""
    )
      btn.classList.add("answered");
    else btn.classList.remove("answered");
    if (bookmarks[qid]) btn.classList.add("bookmarked");
    else btn.classList.remove("bookmarked");
    const currentBlock = blocks[currentIndex];
    if (currentBlock.questions.some((q) => q.id === qid))
      btn.classList.add("active");
    else btn.classList.remove("active");
  });
}

function buildPalette() {
  const paletteBody = document.getElementById("palette-body");
  if (!paletteBody) return;
  if (paletteBody.innerHTML !== "") return;

  let html = "";
  examData.questions.forEach((q, index) => {
    if (index === 0 || q.section !== examData.questions[index - 1].section) {
      if (html !== "") html += `</div>`;
      html += `<div class="palette-section-title">${q.section || "Phần câu hỏi"}</div><div class="palette-grid">`;
    }
    html += `<button class="palette-btn" data-qid="${q.id}">${index + 1}</button>`;
  });
  if (html !== "") html += `</div>`;
  paletteBody.innerHTML = html;
}

function attachEvents() {
  const container = document.getElementById("exam-questions");
  const btnAction = document.getElementById("btn-action");
  const btnPrev = document.getElementById("btn-prev");

  document.getElementById("btn-exit-exam").addEventListener("click", () => {
    showConfirmModal(
      "Thoát bài làm?",
      "Bài làm sẽ không được lưu.",
      () => {
        window.location.hash =
          currentSubject.id === "random" || currentSubject.id === "retry"
            ? "#/"
            : `#/subject/${currentSubject.id}`;
      },
      "Thoát",
      "Tiếp tục",
      true,
    );
  });

  btnPrev.addEventListener("click", () => {
    if (currentIndex > 0) {
      currentIndex--;
      renderCurrentBlock();
      window.scrollTo(0, 0);
    }
  });

  btnAction.addEventListener("click", () => {
    const block = blocks[currentIndex];
    const isLast = currentIndex === blocks.length - 1;

    if (mode === "practice" && !checkedAnswers[block.questions[0].id]) {
      let isAllCorrect = true;
      block.questions.forEach((q) => {
        const res = checkAnswer(q, userAnswers[q.id]);
        if (!res.isCorrect) isAllCorrect = false;
      });
      playSound(isAllCorrect ? "success" : "error");

      block.questions.forEach((q) => {
        checkedAnswers[q.id] = true;
      });
      renderCurrentBlock();
    } else {
      if (isLast) {
        if (mode === "test") {
          showConfirmModal(
            "Nộp bài thi?",
            "Bạn có chắc chắn muốn nộp bài?",
            () => {
              clearInterval(timerInterval);
              playSound("submit");
              renderResultPage(
                currentApp,
                currentSubject,
                currentExam,
                examData,
                userAnswers,
              );
            },
            "Nộp bài",
            "Hủy",
            false,
          );
        } else {
          clearInterval(timerInterval);
          playSound("submit");
          renderResultPage(
            currentApp,
            currentSubject,
            currentExam,
            examData,
            userAnswers,
          );
        }
      } else {
        currentIndex++;
        renderCurrentBlock();
        window.scrollTo(0, 0);
      }
    }
  });

  const palette = document.getElementById("question-palette");
  const overlay = document.getElementById("palette-overlay");
  const togglePalette = () => {
    palette.classList.toggle("show");
    overlay.classList.toggle("show");
  };
  document
    .getElementById("btn-toggle-palette")
    .addEventListener("click", togglePalette);
  document
    .getElementById("btn-close-palette")
    .addEventListener("click", togglePalette);
  overlay.addEventListener("click", togglePalette);

  document.getElementById("palette-body").addEventListener("click", (e) => {
    const btn = e.target.closest(".palette-btn");
    if (btn) {
      const qid = btn.dataset.qid;
      const blockIndex = blocks.findIndex((b) =>
        b.questions.some((q) => q.id === qid),
      );
      if (blockIndex !== -1) {
        currentIndex = blockIndex;
        renderCurrentBlock();
        togglePalette();
        window.scrollTo(0, 0);
      }
    }
  });

  container.addEventListener("click", (e) => {
    const block = blocks[currentIndex];
    const isChecked = checkedAnswers[block.questions[0].id];
    if (isChecked && mode === "practice") return;

    const bookmarkBtn = e.target.closest(".btn-bookmark");
    if (bookmarkBtn) {
      const qid = bookmarkBtn.dataset.qid;
      bookmarks[qid] = !bookmarks[qid];
      renderCurrentBlock();
      return;
    }

    const optionBtn = e.target.closest(".option");
    if (optionBtn) {
      playSound("click");
      const qid = optionBtn.dataset.qid;
      userAnswers[qid] = optionBtn.dataset.oid;
      renderCurrentBlock();
      return;
    }

    const tfBtn = e.target.closest(".tf-btn");
    if (tfBtn) {
      playSound("click");
      const qid = tfBtn.dataset.qid;
      if (!userAnswers[qid]) userAnswers[qid] = {};
      userAnswers[qid][tfBtn.dataset.sid] = tfBtn.dataset.val === "true";
      renderCurrentBlock();
      return;
    }

    const fillOpt = e.target.closest(".fill-option");
    if (fillOpt) {
      playSound("click");
      const activeBlank = container.querySelector(".fill-blank.active");
      if (!activeBlank) {
        alert("Hãy click vào ô trống (dấu ...) trước!");
        return;
      }
      const qid = activeBlank.dataset.qid;
      activeBlank.textContent = fillOpt.textContent;
      activeBlank.classList.add("filled");
      activeBlank.classList.remove("active");
      if (!userAnswers[qid]) userAnswers[qid] = {};
      userAnswers[qid][activeBlank.dataset.bid] = fillOpt.dataset.oid;
      renderCurrentBlock();
      return;
    }

    const blankBtn = e.target.closest(".fill-blank");
    if (blankBtn) {
      container
        .querySelectorAll(".fill-blank")
        .forEach((b) => b.classList.remove("active"));
      blankBtn.classList.add("active");
      return;
    }

    const keypadBtn = e.target.closest(".keypad-btn");
    if (keypadBtn) {
      playSound("click");
      const area = keypadBtn.closest(".short-answer-area");
      const input = area.querySelector(".short-answer-input");
      const charCount = area.querySelector(".char-count");
      const qid = input.dataset.qid;
      const val = keypadBtn.dataset.val;
      const action = keypadBtn.dataset.action;
      const maxLength = parseInt(input.getAttribute("maxlength")) || 10;

      if (action === "backspace") input.value = input.value.slice(0, -1);
      else if (action === "clear") input.value = "";
      else if (val !== undefined) {
        if (input.value.length < maxLength) input.value += val;
      }

      charCount.textContent = input.value.length;
      userAnswers[qid] = input.value.trim();

      const btnAction = document.getElementById("btn-action");
      if (mode === "practice" && !checkedAnswers[block.questions[0].id]) {
        const allAnswered = block.questions.every((q) => {
          const ans = userAnswers[q.id];
          if (!ans) return false;
          if (q.type === "multiple-choice" || q.type === "short-answer")
            return String(ans).trim() !== "";
          if (q.type === "true-false")
            return Object.keys(ans).length === q.statements.length;
          if (q.type === "fill-blank")
            return Object.keys(ans).length === q.blanks.length;
          return true;
        });
        btnAction.disabled = !allAnswered;
      }
      updatePaletteStatus();
      return;
    }
  });

  container.addEventListener("input", (e) => {
    if (e.target.classList.contains("short-answer-input")) {
      const block = blocks[currentIndex];
      const qid = e.target.dataset.qid;
      userAnswers[qid] = e.target.value.trim();
      const charCount = e.target.parentElement.querySelector(".char-count");
      if (charCount) charCount.textContent = e.target.value.length;

      const btnAction = document.getElementById("btn-action");
      if (mode === "practice" && !checkedAnswers[block.questions[0].id]) {
        const allAnswered = block.questions.every((q) => {
          const ans = userAnswers[q.id];
          if (!ans) return false;
          if (q.type === "multiple-choice" || q.type === "short-answer")
            return String(ans).trim() !== "";
          if (q.type === "true-false")
            return Object.keys(ans).length === q.statements.length;
          if (q.type === "fill-blank")
            return Object.keys(ans).length === q.blanks.length;
          return true;
        });
        btnAction.disabled = !allAnswered;
      }
      updatePaletteStatus();
    }
  });

  // ====================================================
  // XỬ LÝ SỰ KIỆN BÀN PHÍM (PHÍM ENTER) - ĐÃ CHUYỂN ĐẾN ĐÚNG VỊ TRÍ
  // ====================================================
  if (globalKeydownHandler) {
    document.removeEventListener("keydown", globalKeydownHandler);
  }
  globalKeydownHandler = (e) => {
    if (e.key === "Enter") {
      const btnAction = document.getElementById("btn-action");
      if (btnAction && !btnAction.disabled) {
        e.preventDefault(); // Ngăn chặn hành vi mặc định (như xuống dòng trong input)
        btnAction.click(); // Kích hoạt nút
      }
    }
  };
  document.addEventListener("keydown", globalKeydownHandler);
}

function renderChart(q) {
  if (typeof Chart === "undefined") return;
  if (typeof ChartDataLabels !== "undefined") Chart.register(ChartDataLabels);

  if (q.chart) {
    const canvas = document.getElementById(`chart-${q.id}`);
    if (canvas)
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

  if (q.charts && Array.isArray(q.charts)) {
    q.charts.forEach((c, idx) => {
      const canvas = document.getElementById(`chart-${q.id}-${idx}`);
      if (canvas)
        new Chart(canvas, {
          type: c.type || "doughnut",
          data: { labels: c.labels || [], datasets: c.datasets || [] },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: 10 },
            plugins: {
              legend: { display: false },
              datalabels: {
                color: "#fff",
                font: { weight: "bold", size: 12 },
                formatter: (value, ctx) => {
                  let sum = 0;
                  let dataArr = ctx.chart.data.datasets[0].data;
                  dataArr.map((data) => {
                    sum += data;
                  });
                  return ((value * 100) / sum).toFixed(1) + "%";
                },
              },
            },
          },
        });
    });
    const legendContainer = document.getElementById(`legend-${q.id}`);
    if (legendContainer && q.charts.length > 0) {
      const firstChart = q.charts[0];
      let legendHtml = "";
      if (firstChart.labels && firstChart.datasets && firstChart.datasets[0]) {
        const colors = firstChart.datasets[0].backgroundColor || [];
        firstChart.labels.forEach((label, i) => {
          const color = Array.isArray(colors) ? colors[i] : colors;
          legendHtml += `<div style="display: flex; align-items: center; gap: 5px;"><span style="display: inline-block; width: 14px; height: 14px; background-color: ${color}; border-radius: 2px;"></span><span style="color: var(--text-muted);">${label}</span></div>`;
        });
      }
      legendContainer.innerHTML = legendHtml;
    }
  }
}

function startTimer(minutes) {
  if (mode === "practice") {
    document.getElementById("exam-timer").textContent = `${minutes}:00`;
    return;
  }
  let time = minutes * 60;
  const timerEl = document.getElementById("exam-timer");
  timerInterval = setInterval(() => {
    if (time <= 0) {
      clearInterval(timerInterval);
      playSound("submit");
      alert("⏰ Đã hết thời gian làm bài! Hệ thống tự động nộp bài.");
      renderResultPage(
        currentApp,
        currentSubject,
        currentExam,
        examData,
        userAnswers,
      );
      return;
    }
    time--;
    const m = Math.floor(time / 60);
    const s = time % 60;
    timerEl.textContent = `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    if (time < 300) timerEl.classList.add("urgent");
  }, 1000);
}

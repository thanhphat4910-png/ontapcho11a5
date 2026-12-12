// Đường dẫn: src/pages/random.js
import { injectIcons, SUBJECT_ICON_MAP } from "../utils/icons.js";

let currentStep = 1;
let selectedSubject = null;
let selectedExams = [];
let allQuestions = [];
let isEnglish = false;

let config = {};

export function renderRandomPage(app, subjects) {
  currentStep = 1;
  selectedSubject = null;
  selectedExams = [];
  allQuestions = [];
  renderStep1(app, subjects);
}

// --- BƯỚC 1: CHỌN MÔN HỌC ---
function renderStep1(app, subjects) {
  let html = `
        <div class="home-view">
            <h1 style="text-align:center; margin-bottom: 2rem;">Chọn môn học để tạo đề</h1>
            <div class="subjects-grid">
    `;
  for (const sub of subjects) {
    if (!sub.exams || sub.exams.length === 0) continue;
    const iconName = SUBJECT_ICON_MAP[sub.id] || "book";
    html += `
            <button class="subject-tile" id="btn-select-sub-${sub.id}">
                <span class="subject-tile-icon" data-icon="${iconName}"></span>
                <span class="subject-tile-name">${sub.name}</span>
            </button>
        `;
  }
  html += `</div></div>`;
  app.innerHTML = html;
  injectIcons();

  subjects.forEach((sub) => {
    const btn = document.getElementById(`btn-select-sub-${sub.id}`);
    if (btn) {
      btn.addEventListener("click", () => {
        selectedSubject = sub;
        isEnglish = sub.id === "tieng-anh";
        currentStep = 2;
        renderStep2(app);
      });
    }
  });
}

// --- BƯỚC 2: CHỌN ĐỀ THI ---
function renderStep2(app) {
  let html = `
        <div class="subject-view">
            <div style="display:flex; align-items:center; gap: 10px; margin-bottom: 1rem;">
                <button class="btn btn-ghost btn-icon" id="btn-back-step1"><span data-icon="arrowLeft" style="width:20px; height:20px; display:inline-block;"></span></button>
                <h1 class="subject-title" style="color: ${selectedSubject.color}; margin: 0;">Chọn đề môn ${selectedSubject.name}</h1>
            </div>
            <p class="muted">Chọn một hoặc nhiều đề để trộn câu hỏi.</p>
            
            <div class="exam-list" style="margin-top: 1rem;">
    `;

  selectedSubject.exams.forEach((exam) => {
    html += `
            <label class="exam-card" style="display: flex; flex-direction: row; align-items: flex-start; gap: 15px; cursor: pointer;">
                <input type="checkbox" class="random-exam-checkbox" value="${exam.id}" style="width: 20px; height: 20px; margin-top: 4px; cursor: pointer;">
                <div style="flex: 1;">
                    <div class="exam-card-header" style="margin-bottom: 5px;">
                        <span class="exam-title" style="font-size: 1.1rem;">${exam.title}</span>
                    </div>
                    <div class="exam-meta">
                        <span style="display:inline-flex; align-items:center; gap:4px;">
                            <span style="width:14px; height:14px; display:inline-block;" data-icon="clock"></span>
                            ${exam.duration} phút
                        </span>
                    </div>
                </div>
            </label>
        `;
  });

  html += `</div>
            <div class="exam-bottom-actions" style="margin-top: 1.5rem;">
                <button class="btn btn-primary btn-large" id="btn-continue-step3" disabled>Tiếp tục cấu hình</button>
            </div>
        </div>
    `;
  app.innerHTML = html;
  injectIcons();

  document.getElementById("btn-back-step1").addEventListener("click", () => {
    currentStep = 1;
    renderStep1(app, window.subjectsCache || []);
  });

  const checkboxes = document.querySelectorAll(".random-exam-checkbox");
  const btnContinue = document.getElementById("btn-continue-step3");

  checkboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      const checkedCount = document.querySelectorAll(
        ".random-exam-checkbox:checked",
      ).length;
      btnContinue.disabled = checkedCount === 0;
    });
  });

  btnContinue.addEventListener("click", async () => {
    selectedExams = Array.from(
      document.querySelectorAll(".random-exam-checkbox:checked"),
    ).map((cb) => cb.value);
    btnContinue.textContent = "⏳ Đang tải dữ liệu...";
    btnContinue.disabled = true;

    await loadAllQuestions();
    currentStep = 3;
    renderStep3(app);
  });
}

// --- HÀM TẢI VÀ GOM CÂU HỎI ---
async function loadAllQuestions() {
  allQuestions = [];
  const examObjects = selectedSubject.exams.filter((e) =>
    selectedExams.includes(e.id),
  );

  for (const exam of examObjects) {
    try {
      const res = await fetch(exam.path);
      const data = await res.json();
      allQuestions.push(...data.questions);
    } catch (e) {
      console.error("Lỗi tải đề:", exam.path);
    }
  }

  // Nếu là Tiếng Anh, gom nhóm lại thành các CỤM (Blocks)
  if (isEnglish) {
    allQuestions = groupEnglishQuestions(allQuestions);
  }
}

// Hàm gom nhóm câu hỏi Tiếng Anh
function groupEnglishQuestions(questions) {
  const blocks = [];
  const processedIds = new Set();

  questions.forEach((q) => {
    if (processedIds.has(q.id)) return;

    if (q.group_id) {
      // Nếu là câu thuộc nhóm, gom tất cả các câu cùng group_id
      const groupQs = questions.filter((x) => x.group_id === q.group_id);
      blocks.push({
        is_group: true,
        group_id: q.group_id,
        group_type: q.group_type,
        type: q.type,
        questions: groupQs,
      });
      groupQs.forEach((x) => processedIds.add(x.id));
    } else {
      // Câu độc lập
      blocks.push({
        is_group: false,
        type: q.type,
        questions: [q],
      });
      processedIds.add(q.id);
    }
  });
  return blocks;
}

// --- BƯỚC 3: CẤU HÌNH SỐ LƯỢNG ---
function renderStep3(app) {
  let html = "";

  if (isEnglish) {
    // === GIAO DIỆN RIÊNG CHO TIẾNG ANH ===
    let listening1Count = allQuestions.filter(
      (b) => b.group_id && b.group_id.includes("listening-1"),
    ).length;
    let listening2Count = allQuestions.filter(
      (b) => b.group_id && b.group_id.includes("listening-2"),
    ).length;
    let readingCount = allQuestions.filter(
      (b) => b.group_id && b.group_id.includes("reading"),
    ).length;

    let anotherCount = 0;
    let fillBlankCount = 0;

    allQuestions.forEach((item) => {
      if (!item.is_group) {
        if (item.type === "multiple-choice") anotherCount++;
        if (item.type === "fill-blank") fillBlankCount++;
      }
    });

    config = {
      l1: { max: listening1Count, selected: listening1Count },
      l2: { max: listening2Count, selected: listening2Count },
      reading: { max: readingCount, selected: readingCount },
      another: { max: anotherCount, selected: anotherCount },
      fb: { max: fillBlankCount, selected: fillBlankCount },
    };

    html = `
        <div class="subject-view" style="max-width: 700px; margin: 0 auto;">
            <div style="display:flex; align-items:center; gap: 10px; margin-bottom: 1rem;">
                <button class="btn btn-ghost btn-icon" id="btn-back-step2"><span data-icon="arrowLeft" style="width:20px; height:20px; display:inline-block;"></span></button>
                <h1 class="subject-title" style="margin: 0;">Cấu hình đề Tiếng Anh</h1>
            </div>
            <p class="muted" style="margin-bottom: 1.5rem;">Chọn số lượng bài nghe / đoạn văn / câu hỏi bạn muốn có trong đề.</p>

            <div class="settings-modal-body" id="config-container">
                <!-- Listening 1 -->
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-l1" ${config.l1.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Listening Part 1 (Trắc nghiệm - Tối đa: ${config.l1.max} bài)
                    </label>
                    <div id="slider-box-l1" style="display: ${config.l1.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('l1', -1)">-</button>
                        <input type="range" id="range-l1" min="1" max="${config.l1.max}" value="${config.l1.selected}" style="flex:1;" ${config.l1.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-l1" value="${config.l1.selected}" min="1" max="${config.l1.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('l1', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">

                <!-- Listening 2 -->
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-l2" ${config.l2.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Listening Part 2 (Điền đáp án - Tối đa: ${config.l2.max} bài)
                    </label>
                    <div id="slider-box-l2" style="display: ${config.l2.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('l2', -1)">-</button>
                        <input type="range" id="range-l2" min="1" max="${config.l2.max}" value="${config.l2.selected}" style="flex:1;" ${config.l2.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-l2" value="${config.l2.selected}" min="1" max="${config.l2.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('l2', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">

                <!-- Reading -->
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-reading" ${config.reading.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Reading (Đoạn văn - Tối đa: ${config.reading.max} bài)
                    </label>
                    <div id="slider-box-reading" style="display: ${config.reading.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('reading', -1)">-</button>
                        <input type="range" id="range-reading" min="1" max="${config.reading.max}" value="${config.reading.selected}" style="flex:1;" ${config.reading.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-reading" value="${config.reading.selected}" min="1" max="${config.reading.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('reading', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">

                <!-- Another -->
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-another" ${config.another.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Another (Trắc nghiệm khác - Tối đa: ${config.another.max} câu)
                    </label>
                    <div id="slider-box-another" style="display: ${config.another.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('another', -1)">-</button>
                        <input type="range" id="range-another" min="1" max="${config.another.max}" value="${config.another.selected}" style="flex:1;" ${config.another.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-another" value="${config.another.selected}" min="1" max="${config.another.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('another', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">

                <!-- Fill Blank -->
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-fb" ${config.fb.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Điền khuyết (Tối đa: ${config.fb.max} câu)
                    </label>
                    <div id="slider-box-fb" style="display: ${config.fb.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('fb', -1)">-</button>
                        <input type="range" id="range-fb" min="1" max="${config.fb.max}" value="${config.fb.selected}" style="flex:1;" ${config.fb.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-fb" value="${config.fb.selected}" min="1" max="${config.fb.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('fb', 1)">+</button>
                    </div>
                </div>
            </div>

            <div class="exam-bottom-actions" style="margin-top: 2rem;">
                <button class="btn btn-primary btn-large" id="btn-generate">Bắt đầu làm bài 🚀</button>
            </div>
        </div>
    `;
  } else {
    // === GIAO DIỆN CHO CÁC MÔN KHÁC ===
    let counts = { mc: 0, tf: 0, sa: 0, fb: 0 };
    allQuestions.forEach((item) => {
      const qType = item.type;
      if (qType === "multiple-choice") counts.mc++;
      if (qType === "true-false") counts.tf++;
      if (qType === "short-answer") counts.sa++;
      if (qType === "fill-blank") counts.fb++;
    });

    config = {
      mc: { max: counts.mc, selected: counts.mc > 0 ? counts.mc : 0 },
      tf: { max: counts.tf, selected: counts.tf > 0 ? counts.tf : 0 },
      sa: { max: counts.sa, selected: counts.sa > 0 ? counts.sa : 0 },
      fb: { max: counts.fb, selected: counts.fb > 0 ? counts.fb : 0 },
    };

    // Render như cũ (giữ nguyên code phần này)
    html = `
        <div class="subject-view" style="max-width: 700px; margin: 0 auto;">
            <div style="display:flex; align-items:center; gap: 10px; margin-bottom: 1rem;">
                <button class="btn btn-ghost btn-icon" id="btn-back-step2"><span data-icon="arrowLeft" style="width:20px; height:20px; display:inline-block;"></span></button>
                <h1 class="subject-title" style="margin: 0;">Cấu hình đề ngẫu nhiên</h1>
            </div>
            <p class="muted" style="margin-bottom: 1.5rem;">Chọn số lượng câu hỏi cho mỗi phần.</p>
            <div class="settings-modal-body" id="config-container">
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-mc" ${config.mc.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Trắc nghiệm nhiều lựa chọn (Tối đa: ${config.mc.max})
                    </label>
                    <div id="slider-box-mc" style="display: ${config.mc.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('mc', -1)">-</button>
                        <input type="range" id="range-mc" min="1" max="${config.mc.max}" value="${config.mc.selected}" style="flex:1;" ${config.mc.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-mc" value="${config.mc.selected}" min="1" max="${config.mc.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('mc', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-tf" ${config.tf.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Trắc nghiệm Đúng / Sai (Tối đa: ${config.tf.max})
                    </label>
                    <div id="slider-box-tf" style="display: ${config.tf.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('tf', -1)">-</button>
                        <input type="range" id="range-tf" min="1" max="${config.tf.max}" value="${config.tf.selected}" style="flex:1;" ${config.tf.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-tf" value="${config.tf.selected}" min="1" max="${config.tf.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('tf', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-sa" ${config.sa.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Trả lời ngắn (Tối đa: ${config.sa.max})
                    </label>
                    <div id="slider-box-sa" style="display: ${config.sa.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('sa', -1)">-</button>
                        <input type="range" id="range-sa" min="1" max="${config.sa.max}" value="${config.sa.selected}" style="flex:1;" ${config.sa.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-sa" value="${config.sa.selected}" min="1" max="${config.sa.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('sa', 1)">+</button>
                    </div>
                </div>
                <hr style="border: none; border-top: 1px solid var(--border); margin: 15px 0;">
                <div class="config-row">
                    <label style="display:flex; align-items:center; gap:10px; font-weight:bold; font-size:1.1rem; margin-bottom:10px;">
                        <input type="checkbox" id="chk-fb" ${config.fb.max > 0 ? "checked" : "disabled"} style="width:20px; height:20px;">
                        Điền khuyết (Tối đa: ${config.fb.max})
                    </label>
                    <div id="slider-box-fb" style="display: ${config.fb.max > 0 ? "flex" : "none"}; align-items:center; gap:10px; padding-left:30px;">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('fb', -1)">-</button>
                        <input type="range" id="range-fb" min="1" max="${config.fb.max}" value="${config.fb.selected}" style="flex:1;" ${config.fb.max === 0 ? "disabled" : ""}>
                        <input type="number" id="num-fb" value="${config.fb.selected}" min="1" max="${config.fb.max}" style="width:60px; padding:5px; text-align:center; border:1px solid var(--border); border-radius:4px; background:var(--surface); color:var(--text);">
                        <button class="btn btn-ghost btn-icon" onclick="changeQty('fb', 1)">+</button>
                    </div>
                </div>
            </div>
            <div class="exam-bottom-actions" style="margin-top: 2rem;">
                <button class="btn btn-primary btn-large" id="btn-generate">Bắt đầu làm bài 🚀</button>
            </div>
        </div>
    `;
  }

  app.innerHTML = html;
  injectIcons();

  document.getElementById("btn-back-step2").addEventListener("click", () => {
    currentStep = 2;
    renderStep2(app);
  });

  window.updateQty = (type, val) => {
    let v = parseInt(val);
    if (isNaN(v) || v < 1) v = 1;
    if (v > config[type].max) v = config[type].max;
    config[type].selected = v;
    document.getElementById(`range-${type}`).value = v;
    document.getElementById(`num-${type}`).value = v;
  };

  window.changeQty = (type, amount) => {
    let v = config[type].selected + amount;
    window.updateQty(type, v);
  };

  const types = isEnglish
    ? ["l1", "l2", "reading", "another", "fb"]
    : ["mc", "tf", "sa", "fb"];
  types.forEach((type) => {
    const chk = document.getElementById(`chk-${type}`);
    const box = document.getElementById(`slider-box-${type}`);
    const range = document.getElementById(`range-${type}`);
    const num = document.getElementById(`num-${type}`);

    if (chk && !chk.disabled) {
      chk.addEventListener("change", (e) => {
        box.style.display = e.target.checked ? "flex" : "none";
        if (e.target.checked) window.updateQty(type, num.value);
        else config[type].selected = 0;
      });
      range.addEventListener("input", (e) =>
        window.updateQty(type, e.target.value),
      );
      num.addEventListener("change", (e) =>
        window.updateQty(type, e.target.value),
      );
    }
  });

  document.getElementById("btn-generate").addEventListener("click", () => {
    generateRandomExam(app);
  });
}

// --- BƯỚC 4: TẠO ĐỀ VÀ CHUYỂN HƯỚNG ---
function generateRandomExam(app) {
  let finalQuestions = [];

  const getRandom = (arr, n) => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, n);
  };

  if (isEnglish) {
    // 1. Listening 1
    if (config.l1.selected > 0) {
      const pool = allQuestions.filter(
        (b) => b.group_id && b.group_id.includes("listening-1"),
      );
      const selected = getRandom(pool, config.l1.selected);
      selected.forEach((item) => finalQuestions.push(...item.questions));
    }
    // 2. Listening 2
    if (config.l2.selected > 0) {
      const pool = allQuestions.filter(
        (b) => b.group_id && b.group_id.includes("listening-2"),
      );
      const selected = getRandom(pool, config.l2.selected);
      selected.forEach((item) => finalQuestions.push(...item.questions));
    }
    // 3. Reading
    if (config.reading.selected > 0) {
      const pool = allQuestions.filter(
        (b) => b.group_id && b.group_id.includes("reading"),
      );
      const selected = getRandom(pool, config.reading.selected);
      selected.forEach((item) => finalQuestions.push(...item.questions));
    }
    // 4. Another
    if (config.another.selected > 0) {
      const pool = allQuestions.filter(
        (b) => !b.is_group && b.type === "multiple-choice",
      );
      const selected = getRandom(pool, config.another.selected);
      selected.forEach((item) => finalQuestions.push(item.questions[0]));
    }
    // 5. Fill-blank
    if (config.fb.selected > 0) {
      const pool = allQuestions.filter(
        (b) => !b.is_group && b.type === "fill-blank",
      );
      const selected = getRandom(pool, config.fb.selected);
      selected.forEach((item) => finalQuestions.push(item.questions[0]));
    }
  } else {
    // XỬ LÝ CÁC MÔN THƯỜNG
    const addToFinal = (item) => {
      finalQuestions.push(item);
    };

    if (config.mc.selected > 0) {
      const pool = allQuestions.filter(
        (item) => item.type === "multiple-choice",
      );
      getRandom(pool, config.mc.selected).forEach(addToFinal);
    }
    if (config.tf.selected > 0) {
      const pool = allQuestions.filter((item) => item.type === "true-false");
      getRandom(pool, config.tf.selected).forEach(addToFinal);
    }
    if (config.sa.selected > 0) {
      const pool = allQuestions.filter((item) => item.type === "short-answer");
      getRandom(pool, config.sa.selected).forEach(addToFinal);
    }
    if (config.fb.selected > 0) {
      const pool = allQuestions.filter((item) => item.type === "fill-blank");
      getRandom(pool, config.fb.selected).forEach(addToFinal);
    }
  }

  if (finalQuestions.length === 0) {
    alert("Vui lòng chọn ít nhất 1 câu hỏi!");
    return;
  }

  const randomExamData = {
    id: "random-" + Date.now(),
    title: `Đề thi ngẫu nhiên môn ${selectedSubject.name}`,
    duration: finalQuestions.length * 1,
    questions: finalQuestions,
    originalSubjectId: selectedSubject.id, // Lưu lại ID môn gốc để xử lý bàn phím số
  };

  sessionStorage.setItem("random_exam_data", JSON.stringify(randomExamData));
  sessionStorage.setItem(
    "random_exam_subject",
    JSON.stringify(selectedSubject),
  );

  window.location.hash = `#/exam/random/random-test/practice`;
}

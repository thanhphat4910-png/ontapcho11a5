// Đường dẫn: src/components/question-renderer.js

export function renderQuestion(
  q,
  index,
  subject,
  userAnswers,
  checkedAnswers,
  bookmarks,
) {
  const isChecked = checkedAnswers[q.id];
  const userAns = userAnswers[q.id];
  const isBookmarked = bookmarks[q.id];

  let html = `
        <div class="question-card" id="question-${q.id}">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <div class="exam-question-number">Câu ${index + 1}</div>
                <button class="btn-icon btn-bookmark ${isBookmarked ? "active" : ""}" data-qid="${q.id}" title="Đánh dấu câu hỏi">
                    <svg viewBox="0 0 24 24" fill="${isBookmarked ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 20px; height: 20px; color: ${isBookmarked ? "#f59e0b" : "var(--text-muted)"}"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                </button>
            </div>
    `;

  if (q.passage)
    html += `<div class="passage-box"><div class="passage-title">${q.passage.title || "Đọc đoạn văn sau:"}</div><div class="passage-content">${q.passage.content}</div></div>`;
  if (q.audio)
    html += `<div style="margin-bottom: 1rem;"><audio controls src="${q.audio}" style="width: 100%;"></audio></div>`;
  if (q.image)
    html += `<div style="margin-bottom: 1rem;"><img src="${q.image}" style="max-width: 100%; border-radius: 8px;"></div>`;
  if (q.svg) {
    html += `<div class="question-svg" style="margin-bottom: 1rem; text-align: center; overflow-x: auto;">${q.svg}</div>`;
  }

  html += `<div class="question-prompt"><div class="question-content">${q.content}</div></div>`;

  // Biểu đồ
  if (q.chart) {
    html += `<div class="chart-container" style="position: relative; height: 300px; width: 100%; margin-bottom: 1rem;"><canvas id="chart-${q.id}"></canvas></div>`;
  }
  if (q.charts && Array.isArray(q.charts)) {
    html += `<div style="display: flex; flex-wrap: wrap; gap: 20px; justify-content: center; margin-bottom: 1rem;">`;
    q.charts.forEach((c, idx) => {
      html += `
                <div style="flex: 1; min-width: 250px; max-width: 350px;">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 10px; color: var(--text);">${c.title || ""}</div>
                    <div class="chart-container" style="position: relative; height: 250px; width: 100%;">
                        <canvas id="chart-${q.id}-${idx}"></canvas>
                    </div>
                </div>
            `;
    });
    html += `</div>`;
    html += `<div id="legend-${q.id}" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 15px; margin-top: 10px; font-size: 0.9rem;"></div>`;
  }

  // XỬ LÝ CÁC DẠNG CÂU HỎI
  if (q.type === "multiple-choice") {
    html += `<div class="question-type-badge">Trắc nghiệm</div><div class="options">`;
    let displayOptions = [...q.options];
    if (q.shuffleOptions && !isChecked) {
      for (let i = displayOptions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [displayOptions[i], displayOptions[j]] = [
          displayOptions[j],
          displayOptions[i],
        ];
      }
    }

    displayOptions.forEach((opt, i) => {
      const label = String.fromCharCode(65 + i);
      let btnClass = "option";
      let marker = "";

      if (isChecked) {
        if (opt.id === q.correctOptionId) {
          btnClass += " correct";
          marker = `<span class="state-marker">✓ Đúng</span>`;
        } else if (opt.id === userAns && userAns !== q.correctOptionId) {
          btnClass += " wrong";
          marker = `<span class="state-marker">✗ Bạn chọn</span>`;
        }
      } else if (opt.id === userAns) {
        btnClass += " selected";
      }

      html += `<button class="${btnClass}" data-qid="${q.id}" data-oid="${opt.id}" ${isChecked ? "disabled" : ""}>
                        <span class="opt-label">${label}.</span>
                        <span class="opt-text">${opt.text}</span>
                        ${marker}
                     </button>`;
    });
    html += `</div>`;
  } else if (q.type === "true-false") {
    html += `<div class="question-type-badge">Đúng / Sai</div><div class="statements">`;
    q.statements.forEach((st) => {
      const uVal = userAns ? userAns[st.id] : undefined;
      html += `<div class="statement">
                        <div class="statement-text">${st.text}</div>
                        <div class="statement-actions">
                            <button class="tf-btn ${uVal === true ? (isChecked ? (st.correct === true ? "correct" : "wrong") : "selected") : ""}" data-qid="${q.id}" data-sid="${st.id}" data-val="true" ${isChecked ? "disabled" : ""}>Đúng</button>
                            <button class="tf-btn ${uVal === false ? (isChecked ? (st.correct === false ? "correct" : "wrong") : "selected") : ""}" data-qid="${q.id}" data-sid="${st.id}" data-val="false" ${isChecked ? "disabled" : ""}>Sai</button>
                        </div>
                     </div>`;
    });
    html += `</div>`;
  } else if (q.type === "short-answer") {
    const maxLength = q.maxLength || 10;

    // 1. Kiểm tra đúng sai
    const normalize = (str) =>
      String(str).trim().toLowerCase().replace(/,/g, ".");
    const uAns = normalize(userAns);
    const cAns = normalize(q.answer);
    const isCorrect =
      isChecked &&
      (uAns === cAns ||
        (q.acceptedAnswers &&
          q.acceptedAnswers.some((a) => normalize(a) === uAns)));

    // 2. Màu sắc cho ô input
    const inputBorder = isChecked
      ? isCorrect
        ? "var(--success-border)"
        : "var(--danger-border)"
      : "var(--border)";
    const inputBg = isChecked
      ? isCorrect
        ? "var(--success-bg)"
        : "var(--danger-bg)"
      : "var(--surface-2)";
    const inputColor = isChecked
      ? isCorrect
        ? "var(--success)"
        : "var(--danger)"
      : "var(--text)";

    html += `<div class="question-type-badge">Trả lời ngắn</div>
                 <div class="short-answer-area">
                    <input type="text" class="short-answer-input" 
                           style="border-color: ${inputBorder}; background-color: ${inputBg}; color: ${inputColor};"
                           data-qid="${q.id}" placeholder="Nhập đáp án..." autocomplete="off" 
                           maxlength="${maxLength}" value="${userAns || ""}" ${isChecked ? "disabled" : ""}>
                    <div class="char-counter"><span class="char-count">${userAns ? userAns.length : 0}</span>/${maxLength} ký tự</div>`;

    // Bàn phím số
    if (!isChecked && subject.id !== "tieng-anh") {
      html += `
                <div class="virtual-keypad">
                    <button class="keypad-btn" data-val="7">7</button><button class="keypad-btn" data-val="8">8</button><button class="keypad-btn" data-val="9">9</button><button class="keypad-btn keypad-action" data-action="backspace">⌫</button>
                    <button class="keypad-btn" data-val="4">4</button><button class="keypad-btn" data-val="5">5</button><button class="keypad-btn" data-val="6">6</button><button class="keypad-btn keypad-action" data-action="clear">Xóa</button>
                    <button class="keypad-btn" data-val="1">1</button><button class="keypad-btn" data-val="2">2</button><button class="keypad-btn" data-val="3">3</button><button class="keypad-btn" data-val=",">,</button>
                    <button class="keypad-btn" data-val="0">0</button><button class="keypad-btn" data-val="-">-</button>
                </div>
            `;
    }

    // 3. KHUNG THÔNG BÁO (Sử dụng màu trực tiếp, không lo lỗi CSS)
    if (isChecked) {
      const maxScore = q.score !== undefined ? q.score : 0.5;
      const currentScore = isCorrect ? maxScore : 0;

      // Xác định màu cho khung
      const fbBg = isCorrect ? "var(--success-bg)" : "var(--danger-bg)";
      const fbBorder = isCorrect
        ? "var(--success-border)"
        : "var(--danger-border)";
      const fbColor = isCorrect ? "var(--success)" : "var(--danger)";

      html += `
                <div style="margin-top: 1rem; padding: 1rem; border-radius: 8px; border: 1px solid ${fbBorder}; background-color: ${fbBg}; color: ${fbColor};">
                    <div style="font-weight: bold; margin-bottom: 0.5rem; font-size: 1.05rem;">
                        ${isCorrect ? "✓ Chính xác!" : "✗ Chưa đúng"}
                    </div>
                    
                    ${
                      !isCorrect
                        ? `<div style="margin-bottom: 0.5rem; font-weight: 600;">
                        <span style="color: var(--success);">Đáp án đúng: ${q.answer}</span>
                    </div>`
                        : ""
                    }
                    
                    ${
                      q.explanation
                        ? `<div style="background: rgba(0,0,0,0.1); padding: 0.6rem; border-left: 3px solid ${fbBorder}; margin: 0.5rem 0; border-radius: 4px; color: var(--text);">
                        <strong>Giải thích:</strong> ${q.explanation}
                    </div>`
                        : ""
                    }
                    
                    <div style="font-weight: bold; margin-top: 0.5rem;">Điểm: ${currentScore} / ${maxScore}</div>
                </div>
            `;
    }
    html += `</div>`;
  } else if (q.type === "fill-blank") {
    html += `<div class="question-type-badge">Điền khuyết</div>`;
    let parsedContent = q.content.replace(
      /\{\{([^}]+)\}\}/g,
      (match, blankId) => {
        const uAnsId = userAns ? userAns[blankId] : undefined;
        const blankConfig = q.blanks.find((b) => b.id === blankId);
        const isCorrect = isChecked && uAnsId === blankConfig.correctAnswerId;
        const isWrong = isChecked && uAnsId !== blankConfig.correctAnswerId;
        const displayText = uAnsId
          ? q.options.find((o) => o.id === uAnsId)?.text
          : "...";

        return `<span class="fill-blank ${uAnsId ? "filled" : ""} ${isCorrect ? "correct" : ""} ${isWrong ? "wrong" : ""}" data-qid="${q.id}" data-bid="${blankId}">${displayText}</span>`;
      },
    );
    html += `<div class="fill-blank-area"><div class="fill-sentence">${parsedContent}</div>`;
    if (!isChecked) {
      html += `<div class="fill-options">`;
      q.options.forEach((opt) => {
        html += `<button class="fill-option" data-qid="${q.id}" data-oid="${opt.id}">${opt.text}</button>`;
      });
      html += `</div>`;
    }
    html += `</div>`;
  }

  // Giải thích cho các câu hỏi khác (trừ short-answer vì đã có ở trên)
  if (isChecked && q.explanation && q.type !== "short-answer") {
    html += `<div class="explanation" style="margin-top: 1rem;"><strong>Giải thích:</strong> ${q.explanation}</div>`;
  }
  if (isChecked && q.explanationSvg) {
    html += `<div class="question-svg" style="margin-top: 0.75rem;">${q.explanationSvg}</div>`;
  }

  html += `</div>`;
  return html;
}

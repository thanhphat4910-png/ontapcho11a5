// Đường dẫn: src/core/scoring.js
export function checkAnswer(question, userAnswer) {
  if (userAnswer === undefined || userAnswer === null)
    return { isCorrect: false, score: 0 };

  let score = 0;
  let isCorrect = false;

  if (question.type === "multiple-choice") {
    isCorrect = userAnswer === question.correctOptionId;
    score = isCorrect ? 0.25 : 0;
  } else if (question.type === "true-false") {
    let correctCount = 0;
    question.statements.forEach((st) => {
      if (userAnswer[st.id] === st.correct) correctCount++;
    });
    if (correctCount === 1) score = 0.1;
    else if (correctCount === 2) score = 0.25;
    else if (correctCount === 3) score = 0.5;
    else if (correctCount >= 4) score = 1.0;
    isCorrect = correctCount === question.statements.length;
  } else if (question.type === "short-answer") {
    const normalize = (str) =>
      String(str).trim().toLowerCase().replace(/,/g, ".");
    const uAns = normalize(userAnswer);
    const cAns = normalize(question.answer);

    if (uAns === "") {
      isCorrect = false;
    } else {
      isCorrect = uAns === cAns;
      if (!isCorrect && question.acceptedAnswers) {
        isCorrect = question.acceptedAnswers.some(
          (ans) => normalize(ans) === uAns,
        );
      }
    }

    // SỬA DÒNG NÀY: Lấy điểm từ JSON (nếu có), không thì mặc định 0.5
    const maxScore = question.score !== undefined ? question.score : 0.5;
    score = isCorrect ? maxScore : 0;
  } else if (question.type === "fill-blank") {
    let correctCount = 0;
    question.blanks.forEach((b) => {
      if (userAnswer[b.id] === b.correctAnswerId) correctCount++;
    });
    score = correctCount * 0.25;
    isCorrect = correctCount === question.blanks.length;
  }

  return { isCorrect, score };
}

export function calculateTotalScore(questions, userAnswers) {
  let totalScore = 0;
  let correctCount = 0;
  const details = [];

  questions.forEach((q) => {
    const res = checkAnswer(q, userAnswers[q.id]);
    totalScore += res.score;
    if (res.isCorrect) correctCount++;

    details.push({
      question: q,
      userAnswer: userAnswers[q.id],
      isCorrect: res.isCorrect,
      score: res.score,
    });
  });

  return { totalScore, correctCount, details };
}

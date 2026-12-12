// Đường dẫn: src/utils/sound.js
// Âm thanh được chuyển thể 1:1 từ dự án cũ của bạn

let audioCtx;
let isSoundOn = true;

function initAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch (err) {
    console.warn("AudioContext không khả dụng:", err);
  }
}

function tone(freq, duration, type = "sine", volume = 0.15, delay = 0) {
  initAudio();
  if (!audioCtx) return;

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  const t0 = audioCtx.currentTime + delay;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    // Kỹ thuật Envelope từ dự án cũ: Tăng nhanh (0.01s) và giảm dần (duration)
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch (err) {
    // Bỏ qua lỗi nếu trình duyệt chặn autoplay
  }
}
export function setSoundStatus(status) {
  isSoundOn = status;
}

export function playSound(type = "click") {
  // Nếu đang tắt âm thanh thì không phát gì cả
  if (!isSoundOn) return;

  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();

  const now = audioCtx.currentTime;
  if (type === "click") {
    // Từ dự án cũ: 600Hz (0.05s)
    tone(600, 0.05, "sine", 0.08, 0);
  } else if (type === "success") {
    // Từ dự án cũ: correct() - 660Hz → 990Hz
    tone(660, 0.12, "sine", 0.15, 0);
    tone(990, 0.18, "sine", 0.14, 0.09);
  } else if (type === "error") {
    // Từ dự án cũ: wrong() - 200Hz → 140Hz (sóng vuông)
    tone(200, 0.16, "square", 0.1, 0);
    tone(140, 0.22, "square", 0.1, 0.13);
  } else if (type === "submit") {
    // Từ dự án cũ: complete() - Chuỗi 4 nốt C5 → E5 → G5 → C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, 0.22, "sine", 0.12, i * 0.09));
  }
}

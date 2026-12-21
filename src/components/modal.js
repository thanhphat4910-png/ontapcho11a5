// Đường dẫn: src/components/modal.js
import { getSettings, saveSettings, clearHistory } from "../core/storage.js";
import { injectIcons } from "../utils/icons.js";

export function showConfirmModal(
  title,
  message,
  onConfirm,
  confirmText = "Đồng ý",
  cancelText = "Hủy",
  isDanger = true,
) {
  const modalRoot = document.getElementById("modal-root");
  modalRoot.innerHTML = `
        <div class="modal-overlay" id="confirm-overlay">
            <div class="confirm-modal">
                <div class="confirm-modal-title">${title}</div>
                <div class="confirm-modal-message">${message}</div>
                <div class="confirm-modal-actions">
                    <button class="btn btn-outline" id="btn-confirm-cancel">${cancelText}</button>
                    <button class="btn ${isDanger ? "btn-danger" : "btn-primary"}" id="btn-confirm-ok">${confirmText}</button>
                </div>
            </div>
        </div>
    `;
  const close = () => {
    modalRoot.innerHTML = "";
  };
  document
    .getElementById("btn-confirm-cancel")
    .addEventListener("click", close);
  document.getElementById("confirm-overlay").addEventListener("click", (e) => {
    if (e.target.id === "confirm-overlay") close();
  });
  document.getElementById("btn-confirm-ok").addEventListener("click", () => {
    close();
    if (typeof onConfirm === "function") onConfirm();
  });
}

export function openSettingsModal() {
  const modalRoot = document.getElementById("modal-root");
  const settings = getSettings();

  const getFontLabel = (val) => {
    const v = parseInt(val);
    if (v <= 9) return "Minimum"; // Mức mới
    if (v <= 11) return "Siêu nhỏ"; // Mức mới
    if (v <= 13) return "Rất nhỏ";
    if (v <= 15) return "Nhỏ";
    if (v <= 17) return "Trung bình";
    if (v <= 19) return "To";
    return "Rất to";
  };

  modalRoot.innerHTML = `
        <div class="modal-overlay" id="settings-overlay">
            <div class="modal">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h3 class="modal-title" style="margin: 0;">Cài đặt</h3>
                    <button class="btn-icon" id="btn-close-settings" style="font-size: 1.5rem; color: var(--text-muted);">&times;</button>
                </div>
                
                <div class="settings-modal-body">
                    <!-- Chế độ tối -->
                    <div class="settings-row">
                        <div class="settings-info">
                            <div class="settings-text"><div class="settings-label">Chế độ tối (Dark Mode)</div></div>
                        </div>
                        <button class="toggle-switch ${settings.theme === "dark" ? "on" : ""}" id="toggle-theme">
                            <span class="toggle-knob"></span>
                        </button>
                    </div>

                    <!-- Xáo trộn đề (MỚI) -->
                    <div class="settings-row">
                        <div class="settings-info">
                            <div class="settings-text">
                                <div class="settings-label">Xáo trộn</div>
                                <div class="settings-desc muted">Đảo thứ tự câu hỏi và đáp án</div>
                            </div>
                        </div>
                        <button class="toggle-switch ${settings.shuffleQuestions ? "on" : ""}" id="toggle-shuffle">
                            <span class="toggle-knob"></span>
                        </button>
                    </div>

                     <!-- Thanh trượt cỡ chữ (MỚI) -->
                    <div class="settings-row" style="flex-direction: column; align-items: flex-start; border-bottom: none;">
                        <div class="settings-slider-container">
                            <div class="settings-slider-header">
                                <div class="settings-label">Cỡ chữ</div>
                                <div class="settings-slider-value" id="font-size-label">${getFontLabel(settings.fontSize)}</div>
                            </div>
                            <!-- SỬA MIN=8 VÀ CẬP NHẬT NHÃN DƯỚI ĐÂY -->
                            <input type="range" class="settings-slider" id="font-size-slider" 
                                   min="8" max="20" step="1" value="${settings.fontSize || 16}">
                            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                                <span>Siêu nhỏ</span>
                                <span>Rất to</span>
                            </div>
                        </div>
                    </div>

                    <!-- Xóa lịch sử -->
                    <div class="settings-row">
                        <div class="settings-info">
                            <div class="settings-text">
                                <div class="settings-label" style="color: var(--danger);">Xóa lịch sử</div>
                            </div>
                        </div>
                        <button class="btn btn-danger" id="btn-clear-history" style="min-height: 34px; padding: 0.3rem 0.8rem; font-size: 0.9rem;">Xóa</button>
                    </div>
                </div>
            </div>
        </div>
    `;

  injectIcons();

  const closeModal = () => {
    modalRoot.innerHTML = "";
  };
  document
    .getElementById("btn-close-settings")
    .addEventListener("click", closeModal);
  document.getElementById("settings-overlay").addEventListener("click", (e) => {
    if (e.target.id === "settings-overlay") closeModal();
  });

  // Xử lý Dark Mode
  document
    .getElementById("toggle-theme")
    .addEventListener("click", function () {
      const isDark =
        document.documentElement.getAttribute("data-theme") === "dark";
      const newTheme = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", newTheme);
      this.classList.toggle("on");
      settings.theme = newTheme;
      saveSettings(settings);
    });

  // Xử lý Xáo trộn (MỚI)
  document
    .getElementById("toggle-shuffle")
    .addEventListener("click", function () {
      this.classList.toggle("on");
      settings.shuffleQuestions = this.classList.contains("on");
      saveSettings(settings);
    });

  // XỬ LÝ THANH TRƯỢT CỠ CHỮ
  const slider = document.getElementById("font-size-slider");
  const lbl = document.getElementById("font-size-label");

  if (slider) {
    slider.addEventListener("input", function () {
      const val = parseInt(this.value);
      document.documentElement.style.setProperty(
        "--base-font-size",
        val + "px",
      );
      lbl.textContent = getFontLabel(val);
      settings.fontSize = val;
      saveSettings(settings);
    });
  }

  // Xóa lịch sử
  document.getElementById("btn-clear-history").addEventListener("click", () => {
    showConfirmModal(
      "Xóa lịch sử?",
      "Bạn có chắc chắn muốn xóa toàn bộ lịch sử làm bài? Hành động này không thể hoàn tác.",
      () => {
        clearHistory();
        closeModal();
        if (window.location.hash === "#/profile") window.location.reload();
      },
      "Xóa",
      "Hủy",
      true,
    );
  });
}

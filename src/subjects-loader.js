// Đường dẫn: src/subjects-loader.js

// Danh sách các môn học. Khi thêm môn mới, chỉ cần thêm tên thư mục vào đây.
const SUBJECT_FOLDERS = [
  "toan",
  "tieng-anh",
  "hoa-hoc",
  "vat-ly",
  "sinh-hoc",
  "lich-su",
  "dia-ly",
  "tin-hoc",
  "_dummy", // <-- Thêm dòng này để test môn mẫu
];

export async function loadSubjects() {
  const loadedSubjects = [];

  for (const folder of SUBJECT_FOLDERS) {
    try {
      const module = await import(`./subjects/${folder}/config.js`);
      loadedSubjects.push(module.default);
    } catch (error) {
      console.error(`[Lỗi] Không thể tải môn: ${folder}`, error);
    }
  }

  return loadedSubjects;
}

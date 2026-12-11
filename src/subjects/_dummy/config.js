// Đường dẫn: src/subjects/_dummy/config.js
export default {
  id: "_dummy",
  name: "Môn Mẫu",
  icon: "book", // Sẽ tự động lấy icon cuốn sách
  color: "#8b5cf6", // Màu tím
  features: {},
  exams: [
    {
      id: "dummy-de-1",
      title: "Đề thi thử nghiệm tính năng",
      path: "./src/subjects/_dummy/data/de-1.json",
      duration: 15,
      description:
        "Đề thi này chứa các dạng câu hỏi mẫu để bạn copy khi làm môn mới.",
    },
  ],
};

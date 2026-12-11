export default {
  id: "lich-su", // Sửa thành: vat-ly, hoa-hoc, sinh-hoc, tin-hoc, lich-su, tieng-anh
  name: "Lịch sử", // Sửa thành: Vật lý, Hóa học, Sinh học,...
  icon: "book",
  color: "#2563eb",
  features: {},
  exams: [
    {
      id: "lich-su-giua-ky-1-bai-1",
      title:
        "Ôn tập giữa kì I - Bài 1: Một số vấn đề chung về cách mạng tư sản. ",
      path: "./src/subjects/lich-su/data/lich-su-giua-ky-1-bai-1.json",
      duration: 45,
      description: "Cre: Hồ Đặng Quốc Khang",
    },
    {
      id: "lich-su-giua-ky-1-bai-2",
      title:
        "Ôn tập giữa kì I - Bài 2: Sự xác lập và phát triển của chủ nghĩa tư bản",
      path: "./src/subjects/lich-su/data/lich-su-giua-ky-1-bai-2.json",
      duration: 45,
      description: "Cre: Hồ Đặng Quốc Khang",
    },
  ],
};

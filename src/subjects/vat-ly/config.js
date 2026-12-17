export default {
  id: "vat-ly", // Sửa thành: vat-ly, hoa-hoc, sinh-hoc, tin-hoc, lich-su, tieng-anh
  name: "Vật lý", // Sửa thành: Vật lý, Hóa học, Sinh học,...
  icon: "calculator", // Sẽ map icon ở bước sau
  color: "#2563eb",
  features: {},
  exams: [
    {
      id: "vat-ly-cuoi-ky-1-de-test",
      title: "Đề thi Cuối kì I môn Vật lý 11",
      path: "./src/subjects/vat-ly/data/vat-ly-cuoi-ky-1-de-test.json",
      duration: 45,
      description: "Cre: Tân gay",
    },
    {
      id: "vat-ly-on-tap-tracnghiem",
      title: "Đề ôn tập trắc nghiệm",
      path: "./src/subjects/vat-ly/data/vat-ly-on-tap-tracnghiem.json",
      duration: 45,
      description: "Cre: bí thư",
    },
  ],
};

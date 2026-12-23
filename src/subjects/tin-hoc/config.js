export default {
  id: "tin-hoc", // Sửa thành: vat-ly, hoa-hoc, sinh-hoc, tin-hoc, lich-su, tieng-anh
  name: "Tin học", // Sửa thành: Vật lý, Hóa học, Sinh học,...
  icon: "calculator", // Sẽ map icon ở bước sau
  color: "#2563eb",
  features: {},
  exams: [
    {
      id: "tin-hoc-giua-ky-1",
      title: "Đề cương ôn tập giữa kì I",
      path: "./src/subjects/tin-hoc/data/tin-hoc-giua-ky-1.json",
      duration: 45,
      description: "Cre: Nguyễn Thành Phát",
    },
    {
      id: "tin-hoc-thuong-xuyen-2-ky-1",
      title: "Nội dung ôn kiểm tra TX2_HKI",
      path: "./src/subjects/tin-hoc/data/tin-hoc-thuong-xuyen-2-ky-1.json",
      duration: 45,
      description: "Cre: Đặng Cát Tường",
    },
    {
      id: "tin-hoc-cuoi-ky",
      title: "Đề cương ôn tập cuối kì I",
      path: "./src/subjects/tin-hoc/data/tin-hoc-cuoi-ky.json",
      duration: 45,
      description: "Cre: Nguyễn Thành Phát",
    },
  ],
};

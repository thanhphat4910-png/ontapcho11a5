// Đường dẫn: src/subjects/dia-ly/config.js
export default {
  id: "dia-ly",
  name: "Địa Lý",
  icon: "globe",
  color: "#0ea5e9",
  features: {},
  exams: [
    {
      id: "dia-ly-giua-ky-1",
      title: "Đề cương ôn tập giữa kì I môn Địa lí lớp 11",
      path: "./src/subjects/dia-ly/data/giua-ky-1.json",
      duration: 45,

    },
    {
      id: "dia-ly-cuoi-ky-1",
      title: "Đề cương ôn tập cuối kì I",
      path: "./src/subjects/dia-ly/data/dia-ly-cuoi-ky-1.json",
      duration: 45,
    },
    {
      id: "dia-ly-cuoi-ky-1-traloingan",
      title: "Đề cương ôn tập cuối kì I phần trả lời ngắn",
      path: "./src/subjects/dia-ly/data/dia-ly-cuoi-ky-1-traloingan.json",
      duration: 45,
    },
  ],
};

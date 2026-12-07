// Fictional examples for the development-only course preview. Never persisted.
const illustration = (background: string, accent: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="${background}"/><circle cx="650" cy="110" r="140" fill="${accent}" opacity=".18"/><path d="M0 410 Q200 340 400 410 T800 390 V500 H0Z" fill="${accent}" opacity=".18"/>${shape}</svg>`)}`;

const robot = '<g fill="none" stroke="#174783" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><rect x="265" y="145" width="270" height="210" rx="48" fill="#fff"/><path d="M400 145V90m-24 0h48M265 230h-45m315 0h45M320 355v35m160-35v35"/><circle cx="345" cy="230" r="16" fill="#ffb64d"/><circle cx="455" cy="230" r="16" fill="#ffb64d"/><path d="M350 290q50 35 100 0"/></g>';

export const demoCourses = [
  {
    id: "demo", title: "Khám phá robot sáng tạo", subject: "Robotics", age: "8 – 12 tuổi", duration: "8 tuần", level: "Cơ bản", levelBars: 1,
    brief: "Lắp ráp người bạn robot và lập trình những chuyển động đầu tiên.",
    overview: "Học viên khám phá cấu tạo robot qua các thử thách lắp ráp và điều khiển chuyển động bằng lệnh trực quan.",
    faq: [["Khóa học phù hợp với ai?", "Khóa học phù hợp với học viên 8 – 12 tuổi muốn làm quen với robot và lập trình trực quan."], ["Dự án cuối khóa là gì?", "Học viên tạo robot có thể di chuyển và phản hồi với vật cản."], ["Học viên cần chuẩn bị kiến thức gì?", "Không cần kiến thức lập trình trước; các nội dung được giới thiệu từ cơ bản."]],
    skills: ["Lắp ráp robot", "Lập trình trực quan", "Tư duy logic", "Làm việc nhóm"],
    outcome: "Hoàn thành một mô hình robot di chuyển và phản hồi với vật cản trong thử thách nhóm.",
    topics: [ ["Khám phá robot", "Nhận biết các bộ phận và lắp mô hình đầu tiên."], ["Điều khiển chuyển động", "Ghép lệnh để robot đi theo một hành trình."], ["Làm quen với cảm biến", "Khám phá cách robot nhận biết môi trường xung quanh."], ["Robot đi theo đường", "Lập trình robot di chuyển theo một đường dẫn."], ["Robot tránh vật cản", "Sử dụng cảm biến để phát hiện và tránh vật cản."], ["Thiết kế cơ cấu", "Lắp ráp cơ cấu giúp robot thực hiện nhiệm vụ."], ["Thử thách nhóm", "Cùng nhóm thử nghiệm và cải tiến robot."], ["Dự án cuối khóa", "Hoàn thiện và giới thiệu sản phẩm robot của nhóm."] ],
    images: [illustration('#e4f2ff', '#4d99df', robot), illustration('#fff3da', '#e6a443', robot), illustration('#e7f8ee', '#61b797', robot)],
    imageAlt: "Minh họa robot với hai mắt tròn",
  },
];

export type DemoCourse = (typeof demoCourses)[number];

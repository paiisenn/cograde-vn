import type { GradingResult } from "@/lib/schemas/grading";
import { SAMPLE_STUDIO_SUBMISSION } from "@/lib/demo/sample-grading";

export interface DemoPreset {
  id: string;
  label: string;
  studentName: string;
  taskType: "TASK_1" | "TASK_2";
  promptText: string;
  essayText: string;
  fallbackGrading: GradingResult;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "band-65",
    label: "Bài mẫu Band 6.5 — Giao thông đô thị",
    studentName: SAMPLE_STUDIO_SUBMISSION.studentName,
    taskType: "TASK_2",
    promptText: SAMPLE_STUDIO_SUBMISSION.promptText,
    essayText: SAMPLE_STUDIO_SUBMISSION.essayText,
    fallbackGrading: SAMPLE_STUDIO_SUBMISSION.grading,
  },
  {
    id: "band-55",
    label: "Bài mẫu Band 5.5 — Công nghệ & Giáo dục",
    studentName: "Trần Minh Khôi",
    taskType: "TASK_2",
    promptText:
      "Some people think that online learning will completely replace traditional classrooms in the future. To what extent do you agree or disagree?",
    essayText: `Nowadays, technology develop very fast and many students study online at home. Some people think online classes will replace normal schools completely, but I disagree with this opinion.

Firstly, studying online is very good because students can learn anytime they want. They do not need to go to school in traffic jam, so they save a lot of time. However, many young students gets distracted easily by games and social media when there is no teacher watching them directly.

Secondly, traditional classrooms give students important social skills. When children study together, they learn teamwork and communication with friends and teachers. Online platforms cannot fully recreate this natural face-to-face interaction.

In conclusion, although online learning is convenient, I believe traditional classrooms will still remain essential for students.`,
    fallbackGrading: {
      taskType: "TASK_2",
      wordCount: 132,
      overallBand: 5.5,
      criteria: {
        tr: {
          band: 5.5,
          summaryVi:
            "Có quan điểm rõ ràng nhưng bài còn ngắn (132 từ, dưới chuẩn 250 từ của Task 2) và ví dụ chưa đủ sâu.",
          strengthsVi: ["Trả lời đúng trọng tâm câu hỏi agree/disagree"],
          improvementsVi: [
            "Cần phát triển mỗi đoạn thân bài thêm 1 ví dụ cụ thể để đạt tối thiểu 250 từ",
          ],
        },
        cc: {
          band: 5.5,
          summaryVi:
            "Dùng các từ nối mở đoạn còn máy móc ('Firstly', 'Secondly', 'In conclusion').",
          strengthsVi: ["Chia 4 đoạn rõ ràng, dễ theo dõi"],
          improvementsVi: [
            "Đa dạng hóa cách dẫn ý giữa các câu thay vì chỉ liệt kê",
          ],
        },
        lr: {
          band: 5.5,
          summaryVi:
            "Từ vựng phổ thông, lặp các tính từ đơn giản ('very fast', 'very good').",
          strengthsVi: ["Dùng đúng cụm 'face-to-face interaction'"],
          improvementsVi: [
            "Thay 'very good' và 'normal schools' bằng từ vựng học thuật hơn",
          ],
        },
        gra: {
          band: 5.5,
          summaryVi:
            "Còn lỗi hòa hợp chủ ngữ — động từ ở thì hiện tại đơn và thiếu mạo từ.",
          strengthsVi: ["Biết dùng mệnh đề trạng ngữ 'When...' và 'Although...'"],
          improvementsVi: [
            "Kiểm tra lại chia động từ với chủ ngữ số ít/số nhiều",
          ],
        },
      },
      inlineAnnotations: [
        {
          id: "k1",
          type: "GRAMMAR_ERROR",
          exactQuote: "technology develop very fast",
          suggestion: "technology is advancing rapidly",
          explanationVi:
            "'Technology' là danh từ không đếm được (số ít) cần chia động từ số ít, đồng thời nâng cấp 'very fast' sang 'rapidly'.",
          acceptedByTeacher: true,
        },
        {
          id: "k2",
          type: "VOCAB_UPGRADE",
          exactQuote: "studying online is very good",
          suggestion: "online learning offers remarkable flexibility",
          explanationVi:
            "Tránh tính từ chung chung 'very good' trong bài IELTS Academic.",
          acceptedByTeacher: true,
        },
        {
          id: "k3",
          type: "GRAMMAR_ERROR",
          exactQuote: "many young students gets distracted",
          suggestion: "many young students get distracted",
          explanationVi:
            "Chủ ngữ số nhiều 'many young students' đi với động từ nguyên thể 'get'.",
          acceptedByTeacher: true,
        },
        {
          id: "k4",
          type: "PRAISE",
          exactQuote: "natural face-to-face interaction",
          suggestion: "Giữ nguyên cụm từ này",
          explanationVi: "Cụm danh từ học thuật rõ nghĩa và dùng đúng ngữ cảnh.",
          acceptedByTeacher: true,
        },
      ],
      upgradedEssay: `In recent years, educational technology has advanced rapidly, enabling millions of learners to study remotely. While some argue that digital platforms will eventually replace brick-and-mortar schools, I firmly disagree with this view.

Admittedly, online learning offers remarkable flexibility because students can access lectures at their own pace and avoid daily commutes. Nevertheless, without direct classroom supervision, many younger learners easily lose focus to digital distractions such as online games and social media.

More importantly, traditional classrooms foster indispensable interpersonal skills. Studying alongside peers encourages teamwork, empathy, and spontaneous discussion with teachers — a natural face-to-face interaction that virtual platforms cannot fully replicate.

In conclusion, despite the undeniable convenience of digital courses, traditional classrooms will remain irreplaceable for holistic student development.`,
      topVocabToLearn: [
        {
          term: "brick-and-mortar schools",
          meaningVi: "trường học truyền thống (trực tiếp)",
          exampleInContext:
            "Digital courses complement rather than replace brick-and-mortar schools.",
        },
        {
          term: "remarkable flexibility",
          meaningVi: "sự linh hoạt đáng kể",
          exampleInContext:
            "Online learning offers remarkable flexibility for working adults.",
        },
        {
          term: "indispensable interpersonal skills",
          meaningVi: "kỹ năng giao tiếp xã hội không thể thiếu",
          exampleInContext:
            "Group projects help teenagers build indispensable interpersonal skills.",
        },
      ],
      parentReportCard: {
        studentAttitudeVi:
          "Em hoàn thành đúng cấu trúc bài luận và thể hiện quan điểm rõ ràng ngay từ đầu bài.",
        keyStrengthVi:
          "Em biết lập luận so sánh hai mặt vấn đề và dùng tốt các cụm từ chủ đề giáo dục.",
        nextWeekFocusVi:
          "Tuần tới em tập viết đủ trên 250 từ và rà soát kỹ lỗi chia động từ số ít/số nhiều.",
      },
    },
  },
];

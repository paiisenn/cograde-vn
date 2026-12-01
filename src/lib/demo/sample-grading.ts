import type { GradingResult } from "@/lib/schemas/grading";

export interface SampleSubmissionRecord {
  id: string;
  studentName: string;
  className: string;
  teacherBrandName: string;
  brandColor: string;
  submittedDateVi: string;
  promptText: string;
  essayText: string;
  grading: GradingResult;
}

export const SAMPLE_STUDIO_SUBMISSION: SampleSubmissionRecord = {
  id: "preview",
  studentName: "Nguyễn Hoàng Phương Nhi",
  className: "IELTS Intensive K14",
  teacherBrandName: "Lớp IELTS Cô Mai Anh",
  brandColor: "#0F172A",
  submittedDateVi: "01/12/2026",
  promptText:
    "Traffic congestion and air pollution are becoming major problems in many large cities. Some people believe governments should invest heavily in public transport, while others think stricter limits on private cars are more effective. Discuss both views and give your own opinion.",
  essayText: `In many rapidly growing cities, traffic congestion has become a very big problem that directly threatens public health and economic productivity. While some people argue that imposing stricter rules on private vehicles is the best solution, I believe governments has to invest heavily in modern public transport to achieve lasting change.

On the one hand, restricting private cars can reduce emissions quickly in crowded city centres. For instance, congestion charges in London have encouraged many drivers to avoid peak hours, which helps curb urban carbon emissions effectively. However, without convenient alternatives, this policy often places an unfair financial burden on low-income commuters who live far from downtown areas.

On the other hand, expanding reliable metro and electric bus networks addresses the root cause of traffic jams. Also, people should use buses every day when stations are clean, punctual and affordable. When public transit is faster than driving, residents voluntarily leave their cars at home, resulting in a sustainable reduction in air pollution.

In conclusion, although limiting private cars brings short-term relief, investing in high-quality public transportation offers a more equitable and permanent solution for modern cities.`,
  grading: {
    taskType: "TASK_2",
    wordCount: 193,
    overallBand: 6.5,
    criteria: {
      tr: {
        band: 6.5,
        summaryVi:
          "Trả lời đủ cả 2 vế đề bài và nêu rõ quan điểm cá nhân ngay mở bài. Cần mở rộng thêm ví dụ để đạt mốc tối thiểu 250 từ của Task 2.",
        strengthsVi: [
          "Nêu quan điểm rõ ràng xuyên suốt bài viết",
          "Lập luận phản biện chính sách thu phí giao thông sắc bén",
        ],
        improvementsVi: [
          "Bài mới đạt 193 từ, cần phát triển thêm 60–80 từ ở thân bài 2 để tránh bị trừ điểm độ dài",
        ],
      },
      cc: {
        band: 6.0,
        summaryVi:
          "Bố cục 4 đoạn mạch lạc, rõ ràng. Một vài câu chuyển ý còn dùng từ nối đơn giản đầu câu.",
        strengthsVi: [
          "Chia đoạn logic theo đúng cấu trúc Discuss both views",
        ],
        improvementsVi: [
          "Hạn chế mở đầu câu bằng 'Also,' trong văn viết học thuật",
        ],
      },
      lr: {
        band: 6.5,
        summaryVi:
          "Vốn từ chủ đề đô thị và môi trường khá tốt, có collocation tự nhiên. Còn lặp một số tính từ cơ bản.",
        strengthsVi: [
          "Sử dụng chính xác 'curb urban carbon emissions effectively' và 'equitable'",
        ],
        improvementsVi: [
          "Nâng cấp các cụm từ phổ thông như 'very big problem' sang collocation Band 7.0+",
        ],
      },
      gra: {
        band: 6.5,
        summaryVi:
          "Kiểm soát tốt câu phức và mệnh đề quan hệ, chỉ mắc lỗi hòa hợp chủ vị nhỏ cần rà soát kỹ trước khi nộp.",
        strengthsVi: [
          "Kết hợp linh hoạt mệnh đề nhượng bộ (While / Although)",
        ],
        improvementsVi: [
          "Chú ý chia động từ số nhiều với danh từ số nhiều ('governments have')",
        ],
      },
    },
    inlineAnnotations: [
      {
        id: "ann-1",
        type: "VOCAB_UPGRADE",
        exactQuote: "very big problem",
        suggestion: "pressing urban challenge",
        explanationVi:
          "Tránh dùng 'very big problem' (Band 5.5). Thay bằng collocation học thuật tự nhiên ở Band 7.0+.",
        acceptedByTeacher: true,
      },
      {
        id: "ann-2",
        type: "GRAMMAR_ERROR",
        exactQuote: "governments has to invest",
        suggestion: "governments have to invest",
        explanationVi:
          "Chủ ngữ số nhiều 'governments' phải đi với động từ nguyên thể 'have', không chia 'has'.",
        acceptedByTeacher: true,
      },
      {
        id: "ann-3",
        type: "PRAISE",
        exactQuote: "curb urban carbon emissions effectively",
        suggestion: "Giữ nguyên cụm từ này",
        explanationVi:
          "Collocation chủ đề môi trường rất tự nhiên và chính xác ở mức Band 7.5+.",
        acceptedByTeacher: true,
      },
      {
        id: "ann-4",
        type: "PRAISE",
        exactQuote: "unfair financial burden on low-income commuters",
        suggestion: "Giữ nguyên cụm từ này",
        explanationVi:
          "Diễn đạt sắc bén, thể hiện tư duy phản biện rõ ràng cho tiêu chí Task Response.",
        acceptedByTeacher: true,
      },
      {
        id: "ann-5",
        type: "COHERENCE_TIP",
        exactQuote: "Also, people should use buses",
        suggestion:
          "Furthermore, commuters are far more likely to adopt public transit",
        explanationVi:
          "Tránh mở đầu câu bằng 'Also,' trong IELTS Academic; dùng 'Furthermore,' và nối trực tiếp với nguyên nhân.",
        acceptedByTeacher: true,
      },
    ],
    upgradedEssay: `In many rapidly expanding metropolises, traffic congestion has evolved into a pressing urban challenge that undermines both public health and economic productivity. While some contend that imposing stricter restrictions on private vehicles is the most effective remedy, I believe governments must invest substantially in modern public transport to achieve lasting progress.

On the one hand, curtailing private car usage can yield rapid reductions in emissions across dense city centres. Congestion charges in London, for instance, have incentivised motorists to avoid peak hours, helping curb urban carbon emissions effectively. Nevertheless, in the absence of viable alternatives, such measures disproportionately place an unfair financial burden on low-income commuters residing in outer suburbs.

On the other hand, expanding reliable metro lines and electric bus fleets directly addresses the root cause of gridlock. Furthermore, commuters are far more likely to adopt public transit daily when services are clean, punctual, and reasonably priced. Once rail and bus networks outperform private driving in speed and convenience, residents voluntarily leave their vehicles at home, generating a sustainable decline in air pollution.

In conclusion, although restricting private cars offers temporary relief, sustained investment in high-quality public transportation provides a far more equitable and permanent solution for modern cities.`,
    topVocabToLearn: [
      {
        term: "pressing urban challenge",
        meaningVi: "thách thức đô thị cấp bách",
        exampleInContext:
          "Air pollution has become a pressing urban challenge across Southeast Asia.",
      },
      {
        term: "curb carbon emissions",
        meaningVi: "kiềm chế lượng khí thải carbon",
        exampleInContext:
          "Electric rail systems help curb carbon emissions in dense metropolitan areas.",
      },
      {
        term: "unfair financial burden",
        meaningVi: "gánh nặng tài chính thiếu công bằng",
        exampleInContext:
          "High road tolls can place an unfair financial burden on suburban workers.",
      },
      {
        term: "viable alternatives",
        meaningVi: "các lựa chọn thay thế khả thi",
        exampleInContext:
          "Drivers rarely abandon cars unless cities offer viable alternatives.",
      },
      {
        term: "equitable and permanent solution",
        meaningVi: "giải pháp công bằng và lâu dài",
        exampleInContext:
          "Public transit investment remains the most equitable and permanent solution.",
      },
    ],
    parentReportCard: {
      studentAttitudeVi:
        "Em hoàn thành bài viết nghiêm túc, bố cục 4 đoạn rõ ràng và nộp đúng thời hạn của lớp.",
      keyStrengthVi:
        "Em nắm chắc yêu cầu đề bài, biết đưa ví dụ thực tế (London) và dùng được nhiều cụm từ học thuật hay.",
      nextWeekFocusVi:
        "Tuần tới em chú ý mở rộng thêm độ dài thân bài đạt trên 250 từ và rà soát lỗi chia động từ số nhiều.",
    },
  },
};

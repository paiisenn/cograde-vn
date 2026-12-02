import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { HeroStudioPreview } from "@/components/landing/HeroStudioPreview";
import { InteractiveLandingDemo } from "@/components/demo/InteractiveLandingDemo";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Tạo lớp và nhập nhanh học sinh từ Excel",
    detail:
      "Giáo viên tạo lớp (miễn phí tối đa 2 lớp), dán danh sách học viên từ Excel để tự sinh mã đăng nhập và copy thẻ tài khoản gửi thẳng qua Zalo lớp.",
  },
  {
    step: "02",
    title: "Học sinh làm bài chống gian lận hoặc chụp vở",
    detail:
      "Học sinh đăng nhập làm bài trên phòng thi khóa copy-paste, tắt Grammarly hoặc chụp ảnh vở viết tay giữ nguyên lỗi gốc. Bài làm tự động gắn vào hồ sơ học sinh.",
  },
  {
    step: "03",
    title: "Duyệt bài 30 giây và xuất Thẻ Zalo 4:5",
    detail:
      "Giáo viên rà soát 4 nhóm highlight trên màn hình chia đôi, chốt điểm 4 tiêu chí chuẩn IDP/BC và copy ảnh báo cáo tiếng Việt 1080×1350 mang tên lớp mình.",
  },
] as const;

const PRICING_TIERS = [
  {
    name: "Gói Khởi Đầu (Free)",
    price: "0đ",
    cadence: "Miễn phí trọn đời",
    classesLimit: "Tối đa 2 lớp (≤ 30 HS)",
    gradingLimit: "Tặng 15 lượt chấm dùng thử",
    highlights: [
      "Tạo lớp và nhập nhanh tài khoản học sinh từ Excel",
      "Bàn duyệt bài Split-Screen và thống kê tiến bộ cơ bản",
      "Xuất ảnh Thẻ Báo Cáo Zalo tỷ lệ 4:5",
    ],
    ctaLabel: "Tạo tài khoản miễn phí",
    ctaHref: "/login",
    featured: false,
  },
  {
    name: "Gói Nạp Lẻ",
    price: "149.000đ",
    cadence: "/ 60 lượt (không hết hạn)",
    classesLimit: "Mở tối đa 5 lớp học",
    gradingLimit: "60 lượt chấm (~2.480đ/bài)",
    highlights: [
      "Mua 1 lần dùng không giới hạn thời gian, không trừ phí hàng tháng",
      "Phù hợp giáo viên dạy kèm hoặc lịch dạy linh hoạt theo mùa",
      "Cộng dồn trực tiếp vào số lượt chấm hiện có",
    ],
    ctaLabel: "Chọn gói Nạp Lẻ 149k",
    ctaHref: "/dashboard/billing?plan=PACK_149K",
    featured: false,
  },
  {
    name: "Giáo Viên Pro",
    price: "299.000đ",
    cadence: "/ tháng (All-in-One)",
    classesLimit: "Không giới hạn lớp học",
    gradingLimit: "250 lượt chấm mỗi tháng",
    highlights: [
      "Quản lý lớp không giới hạn và 250 bài chấm/tháng (~1.190đ/bài)",
      "100% White-Label: gắn Logo và màu thương hiệu riêng, bỏ dấu ấn CoGrade",
      "Thống kê tiến bộ chuyên sâu theo từng lớp và từng học sinh",
    ],
    ctaLabel: "Nâng cấp Giáo Viên Pro",
    ctaHref: "/dashboard/billing?plan=PRO_299K",
    featured: true,
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <SiteHeader role="guest" />

      <main id="main-content">
        {/* Hero: Asymmetric 12-col split — Editorial copy left, live interactive product right */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <h1 className="text-3xl font-bold leading-[1.18] tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[42px]">
                Duyệt bài IELTS Writing trong 30 giây mang tên lớp của riêng bạn
              </h1>

              <p className="mt-5 max-w-prose text-base leading-relaxed text-[var(--ink-secondary)]">
                Quản lý lớp học, cấp tài khoản cho từng học sinh, chấm nháp 4
                tiêu chí chuẩn IDP/BC và xuất ảnh Thẻ Báo Cáo Zalo tiếng Việt
                không hiển thị nhãn máy chấm.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="cg-pressable inline-flex min-h-[48px] items-center justify-center rounded-md bg-[var(--brand-primary)] px-5 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
                >
                  Tạo lớp miễn phí
                </Link>
                <Link
                  href="/dashboard"
                  className="cg-pressable inline-flex min-h-[48px] items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                >
                  Mở bàn làm việc giáo viên
                </Link>
              </div>

              <p className="tabular-score mt-5 text-sm text-[var(--ink-muted)]">
                Miễn phí tối đa 2 lớp học và 15 lượt chấm đầu tiên. Không cần
                thẻ tín dụng.
              </p>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <HeroStudioPreview />
            </div>
          </div>
        </section>

        {/* Interactive Demo: Try grading + live White-Label Zalo Card without logging in */}
        <section
          id="cham-thu"
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Dán thử một bài Writing và xem Thẻ Zalo mang tên lớp bạn
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Đổi tên lớp ở ô bên trái để xem tiêu đề Thẻ Báo Cáo Zalo cập
                nhật tức thì — không cần đăng nhập.
              </p>
            </div>

            <div className="mt-8">
              <InteractiveLandingDemo />
            </div>
          </div>
        </section>

        {/* Sequence: 3 real sequential steps in an editorial hairline grid */}
        <section
          id="quy-trinh"
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Một vòng tròn khép kín giữa giáo viên, học sinh và phụ huynh
              </h2>
            </div>

            <ol className="mt-10 grid divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] md:grid-cols-3 md:divide-x md:divide-y-0">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="py-7 md:px-7 md:first:pl-0 md:last:pr-0"
                >
                  <span className="tabular-score text-sm font-bold text-[var(--brand-accent)]">
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing: Real V2 3-tier pricing with VietQR */}
        <section
          id="bang-gia"
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Bảng giá minh bạch theo số lớp và lượt chấm
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Thanh toán chuyển khoản VietQR tự động kích hoạt trong vài giây.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={
                    tier.featured
                      ? "flex flex-col justify-between rounded-lg border-2 border-[var(--brand-primary)] bg-[var(--bg-surface)] p-6"
                      : "flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
                  }
                >
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                      {tier.name}
                    </h3>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="tabular-score text-3xl font-bold text-[var(--ink-primary)]">
                        {tier.price}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">
                        {tier.cadence}
                      </span>
                    </div>

                    <dl className="mt-5 space-y-2 border-y border-[var(--border-hairline)] py-4 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--ink-muted)]">Lớp học</dt>
                        <dd className="font-semibold text-[var(--ink-primary)]">
                          {tier.classesLimit}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--ink-muted)]">Lượt chấm</dt>
                        <dd className="font-semibold text-[var(--ink-primary)]">
                          {tier.gradingLimit}
                        </dd>
                      </div>
                    </dl>

                    <ul className="mt-5 space-y-2.5 text-sm text-[var(--ink-secondary)]">
                      {tier.highlights.map((line) => (
                        <li key={line} className="leading-relaxed">
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={tier.ctaHref}
                    className={
                      tier.featured
                        ? "cg-pressable mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[var(--brand-primary)] px-4 text-sm font-semibold text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]"
                        : "cg-pressable mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                    }
                  >
                    {tier.ctaLabel}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-[var(--ink-muted)] sm:px-6 lg:px-8">
          <p className="font-medium text-[var(--ink-primary)]">
            CoGrade.vn — Nền tảng quản lý lớp và trợ giảng IELTS Writing
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/login"
              className="hover:text-[var(--ink-primary)]"
            >
              Đăng nhập
            </Link>
            <Link
              href="/dashboard"
              className="hover:text-[var(--ink-primary)]"
            >
              Bàn làm việc giáo viên
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

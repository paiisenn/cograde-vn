import type { Metadata } from "next";
import { Be_Vietnam_Pro, Source_Serif_4 } from "next/font/google";
import { IdleRoutePrefetcher } from "@/components/perf/IdleRoutePrefetcher";
import { BuildVersionStamp } from "@/components/layout/BuildVersionStamp";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const sourceSerif4 = Source_Serif_4({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-essay",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CoGrade.vn — Quản Lý Lớp Học & Trợ Giảng Chấm IELTS Writing 30 Giây",
  description:
    "Nền tảng Quản lý Lớp học, Trợ giảng Chấm IELTS Writing 30 Giây & Xuất Thẻ Báo Cáo Phụ Huynh Zalo White-Label 100% dành cho Giáo viên IELTS tại Việt Nam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${sourceSerif4.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <IdleRoutePrefetcher />
        {children}
        <BuildVersionStamp />
      </body>
    </html>
  );
}

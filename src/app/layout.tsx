import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  weight: ["400", "700"],
  subsets: ["latin"],
});

const courseHeadingFont = Montserrat({
  weight: "variable",
  subsets: ["latin"],
  variable: "--font-course-heading",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${montserrat.className} ${courseHeadingFont.variable}`}>{children}</body>
    </html>
  );
}

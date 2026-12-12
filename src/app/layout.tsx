import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Immersive Interviewer",
  description:
    "Mock interview platform with voice or text AI interviews, resume analysis, coding practice, and scored reports.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0b0f17] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}

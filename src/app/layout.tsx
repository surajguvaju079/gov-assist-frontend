import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "GovAssist Nepal | Public services, made clearer",
  icons: { icon: "/icon.svg" },
  description:
    "Explore Nepal public services, prepare with personal checklists, and find official sources in English and Nepali.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import "./premium.css";
export const metadata: Metadata = {
  title: "GovAssist Nepal | Public services, made clearer",
  icons: { icon: "/icon.svg" },
  description:
    "Ask about Nepal’s public services in English or Nepali and review official source citations.",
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

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Collective Voice | Zeal Education Group",
  description:
    "Anonymous stakeholder engagement, peer rating, and facilitator insight — built by Zeal Education Group.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-primary antialiased">
        {children}
      </body>
    </html>
  );
}

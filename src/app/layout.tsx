import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Advocate Case Manager",
    template: "%s | Advocate Case Manager",
  },
  description: "A considered workspace for legal practices to manage cases, clients and court hearings.",
  icons: { icon: [{ url: "/favicon.png", sizes: "96x96", type: "image/png" }] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}

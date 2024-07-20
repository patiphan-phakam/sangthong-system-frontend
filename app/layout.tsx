"use client";
import "./globals.css";
import AuthProvider from "@/provider/AuthProvider";
import { Prompt } from "next/font/google";

const prompt = Prompt({
  subsets: ["latin", "thai"],
  weight: "100",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html>
      <body className={prompt.className}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

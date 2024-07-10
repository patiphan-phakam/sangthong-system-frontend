"use client";
import "./globals.css";
import AuthProvider from "@/provider/AuthProvider";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className=" m-0">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

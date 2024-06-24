import { ConfigProvider, Layout, ThemeConfig } from "antd";
import "./globals.css";
import type { Metadata } from "next";
import { Prompt } from "next/font/google";

const prompt = Prompt({weight:'400', subsets: ["latin"] });

export const metadata: Metadata = {
  title: "sangthong",
  description: "sangthong",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const customTheme: ThemeConfig = {
    token: {
      fontFamily:`${prompt}`,
      colorPrimary: "#00a191" },
    components: {
      Layout: {
        // colorBgHeader: "#aaa",
        colorBgBody: "#ecf7f5",
      },
    },
  };
  return (
    <html lang="en">
      <ConfigProvider theme={customTheme}>
        <body className={`${prompt.className} m-0`}>{children}</body>
      </ConfigProvider>
    </html>
  );
}

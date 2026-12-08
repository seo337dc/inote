import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { Nav } from "@/widgets/nav";
import { ChatWorkspace } from "@/widgets/chat-dock";
import { GlobalMemoPad } from "@/widgets/global-memo";
import { MarkInoteUsed } from "@/features/mark-inote-used";
import { ReactQueryProvider } from "@/shared/lib/query-client";
import { MockProvider } from "./MockProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "iNote",
  description: "할일 리스트·일지·독서·글쓰기 등을 기록하고, LLM이 분석·평가·검색해주는 개인 기록 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex h-full bg-white text-zinc-900">
        <MockProvider>
        <ReactQueryProvider>
          <Suspense>
            <ChatWorkspace
              floating={<GlobalMemoPad />}
              nav={
                <Suspense>
                  <Nav />
                </Suspense>
              }
            >
              {children}
            </ChatWorkspace>
          </Suspense>
          <Toaster position="top-center" richColors />
          <MarkInoteUsed />
        </ReactQueryProvider>
        </MockProvider>
      </body>
    </html>
  );
}

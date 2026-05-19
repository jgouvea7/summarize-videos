import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Shell } from "@/shared/components/layout";
import { AuthProvider } from "@/features/auth";
import { ToastProvider } from "@/shared";
import { PreferencesProvider } from "@/features/preferences/context/PreferencesContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Video Summarizer",
  description: "AI-powered video summarization",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background`}
      >
        <AuthProvider>
          <ToastProvider>
            <PreferencesProvider>
              <Shell>{children}</Shell>
            </PreferencesProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

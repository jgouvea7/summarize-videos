import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";
import { Shell } from "@/shared/components/layout";
import { AuthProvider } from "@/features/auth";
import { ToastProvider } from "@/shared";
import { PreferencesProvider } from "@/features/preferences/context/PreferencesContext";

const pressStart2P = Press_Start_2P({
  variable: "--font-pixel-heading",
  subsets: ["latin"],
  weight: ["400"],
});

const vt323 = VT323({
  variable: "--font-pixel-body",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "GRIMOIRE",
  description: "Transforme vídeos em feitiços de conhecimento",
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect x='20' y='15' width='60' height='70' rx='4' fill='%230055ff' stroke='%231a1a2e' stroke-width='4'/><rect x='28' y='23' width='44' height='54' rx='2' fill='%23ffffff'/><rect x='34' y='30' width='32' height='4' fill='%231a1a2e'/><rect x='34' y='40' width='24' height='4' fill='%231a1a2e'/><rect x='34' y='50' width='28' height='4' fill='%231a1a2e'/><rect x='34' y='60' width='16' height='4' fill='%231a1a2e'/><rect x='50' y='15' width='6' height='8' fill='%23ffcc00'/></svg>",
        type: "image/svg+xml",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${pressStart2P.variable} ${vt323.variable} min-h-screen`}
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

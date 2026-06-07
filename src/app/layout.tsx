import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FinanceFlow - Gestão Financeira Pessoal",
  description: "Sistema completo de gestão financeira pessoal. Controle receitas, despesas, dívidas, investimentos e assinaturas com análise de temperatura financeira.",
  keywords: ["FinanceFlow", "finanças", "gestão financeira", "controle de gastos", "investimentos", "dívidas"],
  authors: [{ name: "FinanceFlow" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "FinanceFlow - Gestão Financeira Pessoal",
    description: "Controle completo das suas finanças pessoais com temperatura financeira e plano de quitação",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import "./studio.css";
import { AppProvider } from "@/components/AppProvider";
import {Rewards} from "@/components/Rewards";
import { Shell } from "@/components/Shell";
import { RegisterSW } from "@/components/RegisterSW";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sill",
  description: "A calm planner where your habits grow on a windowsill.",
  appleWebApp: { capable: true, title: "Sill", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f5ede3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/* Runs before paint: picks the saved theme (or day/night for auto) so there is no colour flash. */
const themeScript = `try{var c=localStorage.getItem('sill-theme')||'auto';var h=new Date().getHours();var t=c==='auto'?(h>=19||h<6?'dusk':'linen'):c;document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppProvider>
          <Rewards><Shell>{children}</Shell></Rewards>
        </AppProvider>
        <RegisterSW />
      </body>
    </html>
  );
}

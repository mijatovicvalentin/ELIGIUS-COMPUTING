import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./pages.css";
import { AppShell } from "@/components/shell";
export const metadata: Metadata = {
  title: "Eligius — Math & Physics Solver",
  description:
    "Solve equations, follow derivations, and explore interactive physics simulations locally.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BRAVA — место для своих",
  description: "Барбершоп, где хорошая стрижка становится частью вашего ритма.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}

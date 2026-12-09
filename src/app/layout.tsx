
import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import "./globals.css";
import { ThemeProvider } from "./components/theme-provider";

export const metadata: Metadata = {
  title: "TripWise | AI Travel Planner",
  description:
    "Plan your perfect journey with AI. Discover destinations, explore attractions and create personalized travel itineraries within your budget.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme="meadow">
      <body>
        <SessionProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}

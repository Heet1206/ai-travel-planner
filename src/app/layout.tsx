
import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

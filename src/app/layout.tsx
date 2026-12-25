import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

// Display face for public headlines and the Idea Machine
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

// viewport-fit=cover lets the bottom tab bar respect the iPhone home indicator
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export const metadata: Metadata = {
  title: "SRC e-solutions — Electronic Components, 3D Prints & Student Projects",
  description:
    "Shop sensors, microcontrollers, modules and 3D-printed parts from SRC e-solutions, Vijayawada. Order online without a login, or let us build your student project.",
  keywords: [
    "electronic components",
    "arduino",
    "sensors",
    "3D printed parts",
    "student project development",
    "project prototype",
    "college project help",
    "web development",
    "ML AI project",
    "IoT project",
    "mobile app development",
  ],
  openGraph: {
    title: "SRC e-solutions — Components, 3D Prints & Student Projects",
    description:
      "Parts for your project, 3D prints, and a team that can build the whole thing.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-screen antialiased" style={{ background: "var(--paper)", color: "var(--ink)" }}>
        {children}
      </body>
    </html>
  );
}

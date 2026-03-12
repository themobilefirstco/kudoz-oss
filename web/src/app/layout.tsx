import type { Metadata } from "next";
import { Lilita_One, DM_Sans, DM_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { Marquee } from "@/components/kudoz/Marquee";
import { getUser } from "@/lib/user-auth";
import "./globals.css";

const lilitaOne = Lilita_One({
  subsets: ["latin"],
  variable: "--font-lilita-one",
  weight: "400",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: "--font-dm-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Kudoz | Team Recognition",
  description: "Give kudoz, earn rewards, celebrate your team.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();

  return (
    <html lang="en">
      <body
        className={`${lilitaOne.variable} ${dmSans.variable} ${dmMono.variable} font-sans antialiased`}
      >
        <Nav user={user} />
        <Marquee text={"\u00A0\u00A0\u2726 GIVE KUDOZ DAILY \u2726 MAX 6 PER GIVE \u2726 SPEND IN THE SHOP \u2726 GIVE KUDOZ DAILY \u2726 MAX 6 PER GIVE \u2726 SPEND IN THE SHOP \u2726 GIVE KUDOZ DAILY \u2726 MAX 6 PER GIVE \u2726 SPEND IN THE SHOP \u2726\u00A0\u00A0"} />
        <main className="min-h-screen">{children}</main>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

function Nav({ user }: { user: { display_name: string; balance: number } | null }) {
  return (
    <nav className="sticky top-0 z-50" style={{ backgroundColor: "#1A0F05" }}>
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <a href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 items-center justify-center rounded-full bg-[oklch(0.90_0.18_95)] px-3">
            <span className="font-heading text-sm font-bold" style={{ color: "#1A0F05" }}>
              ₭
            </span>
          </div>
          <span className="font-heading text-lg tracking-wide text-[oklch(0.97_0.01_85)]">
            KUDOZ
          </span>
        </a>
        <div className="flex items-center gap-1">
          <NavLink href="/">FEED</NavLink>
          <NavLink href="/banks">BANKS</NavLink>
          <NavLink href="/shop">SHOP</NavLink>
          {user ? (
            <div className="flex items-center gap-2 ml-2">
              <span className="font-mono text-xs font-bold bg-kudoz-yellow text-kudoz-espresso px-2.5 py-1 rounded-lg">
                {user.balance} ₭
              </span>
              <span className="text-xs text-[oklch(0.75_0.02_85)] font-medium hidden sm:inline">
                {user.display_name.split(" ")[0]}
              </span>
            </div>
          ) : (
            <NavLink href="/login">LOGIN</NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="rounded-lg px-3 py-1.5 text-sm font-heading uppercase tracking-wider text-[oklch(0.75_0.02_85)] transition-colors hover:text-[oklch(0.90_0.18_95)]"
    >
      {children}
    </a>
  );
}

import "./globals.css";

export const metadata = {
  title: "SpendResQ — Recurring payments",
  description: "Manage regular income and expenses",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

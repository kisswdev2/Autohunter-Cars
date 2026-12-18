import "./style.css";
export const metadata = {
  title: "AutoHunter Car | UK Auctions",
  description:
    "Explore UK vehicle auction scenarios with illustrative demo data.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import "./globals.css";
export const metadata = { title: "GymDue", description: "Never miss a membership renewal" };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><main>{children}</main></body></html>;
}

import type { Metadata } from "next";
import "./globals.css";

// TODO(צוות): לשנות לשם האפליקציה ולתיאור שלה
export const metadata: Metadata = {
  title: "NearMe+",
  description: "כל מי שאתם צריכים, במרחק הליכה: מורים, מאמנים ועוזרים מהשכונה",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">דלגו לתוכן הראשי</a>
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import { CallManager } from "@/components/CallManager";

// TODO(צוות): לשנות לשם האפליקציה ולתיאור שלה
export const metadata: Metadata = {
  title: "NearMe+",
  description: "כל מי שאתם צריכים, במרחק הליכה: מורים, מאמנים ועוזרים מהשכונה",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('nm_theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}" }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">דלגו לתוכן הראשי</a>
        {children}
        <CallManager />
      </body>
    </html>
  );
}

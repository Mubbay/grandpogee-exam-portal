import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grand Apogee Academy Exam Portal",
  description: "Computer-Based Test (CBT) examination portal for Grand Apogee Academy. Take exams, view results, and manage assessments.",
  keywords: "Grand Apogee Academy, CBT, exam portal, quiz, school",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        {children}
        <footer className="site-footer">
          <div className="footer-content">
            <p>© {new Date().getFullYear()} Grand Apogee Academy Exam Portal</p>
            <p className="footer-credit">Developed by <span className="dev-name">Abdulazeez Mubarak</span></p>
          </div>
        </footer>
      </body>
    </html>
  );
}

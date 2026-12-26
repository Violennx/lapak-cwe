import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata = {
  title: 'Lapak CWE — Marketplace Kampus',
  description:
    'Marketplace peer-to-peer mahasiswa, civitas kampus, dan UMKM sekitar Politeknik Citra Widya Edukasi.',
};

export const viewport = {
  themeColor: '#ea580c',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="font-sans bg-gray-50 text-gray-900 antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}

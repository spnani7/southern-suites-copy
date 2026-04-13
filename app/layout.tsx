import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import { Playfair_Display, Inter } from 'next/font/google';
import WhatsAppButton from '@/components/ui/WhatsAppButton';
import Script from 'next/script';
import '../styles/globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-playfair',
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'Hotel Southern Suites — Hotels & Resorts | AP & Telangana',
    template: '%s | Hotel Southern Suites',
  },
  description:
    'Book directly with Hotel Southern Suites — 9 premium properties across Andhra Pradesh and Telangana. Tirupati, Nellore, Kakinada, Vijayawada, Hyderabad, Visakhapatnam. Best price guaranteed.',
  keywords: [
    'Hotel Southern Suites', 'hotels in Tirupati', 'hotels in Hyderabad',
    'hotels in Vijayawada', 'hotels in Visakhapatnam', 'hotels in Kakinada',
    'hotels in Nellore', 'resort Vizag', 'book hotel Andhra Pradesh',
    'hotel booking Telangana',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://southernsuites.com',
    siteName: 'Hotel Southern Suites',
    title: 'Hotel Southern Suites — 9 Properties Across AP & Telangana',
    description: 'Book direct. Best rates. Instant confirmation. 9 premium properties.',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hotel Southern Suites',
    description: '9 premium properties across Andhra Pradesh and Telangana.',
  },
  icons: { icon: '/favicon.png', apple: '/favicon.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    'name': 'Southern Suites',
    'url': 'https://southernsuites.com',
    'logo': 'https://southernsuites.com/logo.png',
    'contactPoint': {
      '@type': 'ContactPoint',
      'telephone': '+91 96181 38686',
      'contactType': 'customer service',
      'areaServed': 'IN',
      'availableLanguage': ['en', 'hi', 'te']
    },
    'sameAs': [
      'https://www.facebook.com/southernsuites',
      'https://www.instagram.com/southernsuites',
      'https://twitter.com/southernsuites'
    ]
  };

  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <head>
        <Script
          id="organization-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes pageFadeUp {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .page-transition {
            animation: pageFadeUp 0.4s ease-out forwards;
          }
          @media (pointer: fine) {
            body { cursor: none; }
            a, button, select, input, [role="button"] { cursor: none; }
            .custom-cursor {
              position: fixed;
              top: 0;
              left: 0;
              width: 8px;
              height: 8px;
              background: #C9A84C;
              border-radius: 50%;
              pointer-events: none;
              z-index: 9999;
              transform: translate(-50%, -50%);
            }
            .custom-cursor-trail {
              position: fixed;
              top: 0;
              left: 0;
              width: 24px;
              height: 24px;
              border: 1px solid #C9A84C;
              border-radius: 50%;
              pointer-events: none;
              z-index: 9998;
              transform: translate(-50%, -50%);
              transition: transform 0.1s ease-out;
            }
          }
          @media (pointer: coarse) {
            .custom-cursor, .custom-cursor-trail { display: none; }
          }
        `}} />
      </head>
      <body className="antialiased">
        <div className="custom-cursor hidden md:block" id="cursor-dot" />
        <div className="custom-cursor-trail hidden md:block" id="cursor-trail" />
        <Script id="cursor-script" strategy="afterInteractive">
          {`
            const dot = document.getElementById('cursor-dot');
            const trail = document.getElementById('cursor-trail');
            if (window.matchMedia("(pointer: fine)").matches) {
              window.addEventListener('mousemove', (e) => {
                dot.style.transform = \`translate(\${e.clientX}px, \${e.clientY}px)\`;
                setTimeout(() => {
                  trail.style.transform = \`translate(\${e.clientX}px, \${e.clientY}px)\`;
                }, 50);
              });
            }
          `}
        </Script>
        <div className="page-transition">
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#0a0a0a',
                color: '#C9A84C',
                border: '1px solid #C9A84C33',
                borderRadius: '0',
                fontFamily: 'var(--font-inter), sans-serif',
                fontSize: '13px',
                letterSpacing: '0.03em',
              },
            }}
          />
          {children}
          <WhatsAppButton />
        </div>
      </body>
    </html>
  );
}

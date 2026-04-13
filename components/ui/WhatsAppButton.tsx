'use client';
import { usePathname } from 'next/navigation';

export default function WhatsAppButton() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  if (isAdmin) return null;

  return (
    <a
      href="https://wa.me/919618138686"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center justify-center bg-[#25D366] hover:bg-[#128C7E] text-white rounded-full shadow-lg transition-all duration-300 w-14 h-14 md:w-16 md:h-16"
      aria-label="Contact us on WhatsApp"
    >
      <span className="font-sans font-bold text-2xl md:text-3xl leading-none">W</span>
    </a>
  );
}

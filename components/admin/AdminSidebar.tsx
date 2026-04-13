'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Hotel, BedDouble, CalendarCheck, Users, Settings, LogOut, ExternalLink, Menu, X } from 'lucide-react';

const NAV = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/hotels', icon: Hotel, label: 'Manage Hotels' },
  { href: '/admin/rooms', icon: BedDouble, label: 'Rooms & Rates' },
  { href: '/admin/bookings', icon: CalendarCheck, label: 'All Bookings' },
  { href: '/admin/managers', icon: Users, label: 'Branch Managers' },
  { href: '/admin/settings', icon: Settings, label: 'Settings' },
];

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  }

  return (
    <>
      {/* Mobile Toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 z-[60] md:hidden bg-gold text-brand-black p-2 shadow-lg"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-brand-black flex flex-col transition-transform duration-300 md:translate-x-0 md:sticky md:top-0 h-screen ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border border-gold flex items-center justify-center flex-shrink-0">
              <span className="text-gold font-serif text-lg italic">S</span>
            </div>
            <div>
              <div className="text-white font-serif text-sm tracking-widest uppercase">Southern Suites</div>
              <div className="text-gold/40 text-[9px] tracking-[0.2em] uppercase font-sans font-bold">Admin Portal</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto">
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = path === href || (href !== '/admin/dashboard' && path.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setIsOpen(false)}
                className={`group flex items-center gap-4 px-4 py-3 text-[11px] font-sans font-bold uppercase tracking-[0.2em] transition-all duration-500 relative overflow-hidden ${
                  active
                    ? 'text-gold bg-white/5'
                    : 'text-white/40 hover:text-white hover:bg-white/5'
                }`}
              >
                {/* Active Indicator Bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gold transition-transform duration-500 ease-out ${active ? 'scale-y-100' : 'scale-y-0'}`} />
                
                <Icon size={16} className={`transition-transform duration-500 ${active ? 'scale-110' : 'group-hover:translate-x-1'}`} />
                <span className="relative z-10">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-1">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-4 px-4 py-3 text-[10px] font-sans font-bold uppercase tracking-widest text-white/30 hover:text-white transition-colors"
          >
            <ExternalLink size={14} />
            Live Site
          </a>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3 text-[10px] font-sans font-bold uppercase tracking-widest text-white/30 hover:text-red-400 transition-colors"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
        />
      )}
    </>
  );
}

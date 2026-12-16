'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { UIContext } from '@/components/ui-context';
import { getSavedUser } from '@/lib/api';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('peleka_access_token');
    const user = getSavedUser();
    if (!token) { router.replace('/login'); return; }
    if (user?.must_change_password) { router.replace('/change-password'); return; }
    const adminOnlyPaths = ['/customers', '/pricing', '/reports', '/dispatchers'];
    if (user?.role !== 'admin' && adminOnlyPaths.some(path => pathname === path || pathname.startsWith(path + '/'))) {
      router.replace('/dashboard');
      return;
    }
    setReady(true);
  }, [router, pathname]);

  useEffect(() => { setSidebarOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!ready) return null;
  return (
    <UIContext.Provider value={{ sidebarOpen, openSidebar: () => setSidebarOpen(true), closeSidebar: () => setSidebarOpen(false) }}>
      <div className="min-h-screen">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        {sidebarOpen && <div className="fixed inset-0 z-30 bg-ink-900/50 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
        <main className="min-h-screen lg:ml-64">{children}</main>
      </div>
    </UIContext.Provider>
  );
}

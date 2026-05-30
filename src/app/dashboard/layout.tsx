import { requireAuth } from '@/modules/auth';
import { Sidebar } from '@/components/sidebar';
import { MobileNav, MobileTopBar } from '@/components/mobile-nav';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuth();

  return (
    <div className="flex h-screen text-zinc-100">
      {/* Desktop sidebar */}
      <Sidebar email={user.email} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <MobileTopBar email={user.email} />

        {/* Page content */}
        <main className="flex-1 overflow-auto scrollbar-thin pb-16 md:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />
    </div>
  );
}

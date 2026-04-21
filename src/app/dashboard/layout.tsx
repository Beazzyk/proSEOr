import { requireAuth } from "@/modules/auth";
import { Sidebar } from "@/components/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defense-in-depth: middleware is the primary gate; requireAuth() is the secondary check.
  // If middleware somehow passes an unauthenticated request, this redirects to /login.
  await requireAuth();

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto bg-background p-8">
        {children}
      </main>
    </div>
  );
}

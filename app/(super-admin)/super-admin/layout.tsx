import type { ReactNode } from "react";
import SuperAdminNavbar from "@/components/superAdmin/layout/SuperAdminNavbar";
import SuperAdminBottomNav from "@/components/superAdmin/layout/SuperAdminBottomNav";

export default function SuperAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <SuperAdminNavbar />
      <main className="pb-28 pt-1">{children}</main>
      <SuperAdminBottomNav />
    </div>
  );
}

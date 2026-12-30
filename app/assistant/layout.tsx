import PortalShell from "@/components/PortalShell";
import StaffShell from "@/components/StaffShell";
import { session } from "@/lib/session";

// The assistant keeps the same navigation as the rest of the signed-in area.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { role } = await session();
  const Shell = role === "patient" ? PortalShell : StaffShell;
  return <Shell>{children}</Shell>;
}

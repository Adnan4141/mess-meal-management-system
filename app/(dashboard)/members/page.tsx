import { requireAdmin } from "@/lib/rbac";
import { getAllMembers } from "@/server/repositories/member.repository";
import { MembersManager } from "@/features/members/components/members-manager";

export default async function MembersPage() {
  await requireAdmin();
  const members = await getAllMembers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Member Management</h1>
        <p className="text-muted-foreground">
          Add, edit, and manage mess members
        </p>
      </div>
      <MembersManager members={members} />
    </div>
  );
}

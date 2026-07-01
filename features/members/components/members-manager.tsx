"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, UserX } from "lucide-react";
import {
  createMemberAction,
  deactivateMemberAction,
  deleteMemberAction,
  updateMemberAction,
} from "@/actions/members";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Member = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  user: { id: string; email: string; isActive: boolean } | null;
  _count: { mealEntries: number };
};

export function MembersManager({ members }: { members: Member[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMember, setEditMember] = useState<Member | null>(null);

  const handleCreate = (formData: FormData) => {
    startTransition(async () => {
      const result = await createMemberAction({
        name: formData.get("name"),
        sortOrder: formData.get("sortOrder") ? Number(formData.get("sortOrder")) : undefined,
        email: formData.get("email") || "",
        password: formData.get("password") || "",
      });
      if (result.success) {
        toast.success("Member created");
        setDialogOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const handleUpdate = (formData: FormData) => {
    if (!editMember) return;
    startTransition(async () => {
      const result = await updateMemberAction({
        id: editMember.id,
        name: formData.get("name") || undefined,
        sortOrder: formData.get("sortOrder") ? Number(formData.get("sortOrder")) : undefined,
        isActive: formData.get("isActive") === "true",
        email: formData.get("email") || "",
        password: formData.get("password") || "",
      });
      if (result.success) {
        toast.success("Member updated");
        setEditMember(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const handleDeactivate = (id: string) => {
    startTransition(async () => {
      const result = await deactivateMemberAction(id);
      if (result.success) {
        toast.success("Member deactivated");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this member?")) return;
    startTransition(async () => {
      const result = await deleteMemberAction(id);
      if (result.success) {
        toast.success("Member removed");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Member</DialogTitle>
              <DialogDescription>
                Create a new mess member. Optionally add login credentials.
              </DialogDescription>
            </DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sort Order</Label>
                <Input id="sortOrder" name="sortOrder" type="number" min={0} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (optional)</Label>
                <Input id="email" name="email" type="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password (required if email set)</Label>
                <Input id="password" name="password" type="password" />
              </div>
              <Button type="submit" disabled={pending}>
                Create Member
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          <Card key={member.id}>
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-lg">{member.name}</CardTitle>
              <Badge variant={member.isActive ? "success" : "secondary"}>
                {member.isActive ? "Active" : "Inactive"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {member.user?.email ?? "No login"}
              </p>
              <p className="text-xs text-muted-foreground">
                {member._count.mealEntries} meal entries · Order: {member.sortOrder}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditMember(member)}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                {member.isActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeactivate(member.id)}
                    disabled={pending}
                  >
                    <UserX className="h-3 w-3" />
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(member.id)}
                  disabled={pending}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!editMember} onOpenChange={(open) => !open && setEditMember(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
          </DialogHeader>
          {editMember && (
            <form action={handleUpdate} className="space-y-4">
              <input type="hidden" name="isActive" value={String(editMember.isActive)} />
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" name="name" defaultValue={editMember.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-sortOrder">Sort Order</Label>
                <Input
                  id="edit-sortOrder"
                  name="sortOrder"
                  type="number"
                  defaultValue={editMember.sortOrder}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  defaultValue={editMember.user?.email ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">New Password (optional)</Label>
                <Input id="edit-password" name="password" type="password" />
              </div>
              <Button type="submit" disabled={pending}>
                Save Changes
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

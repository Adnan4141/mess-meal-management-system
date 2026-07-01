"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { changePasswordAction, updateSettingsAction } from "@/actions/settings";
import { logoutEverywhereAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";import type { SessionUser } from "@/types";

type AuditEntry = {
  id: string;
  action: string;
  entity: string;
  oldValue: string | null;
  newValue: string | null;
  ipAddress: string | null;
  createdAt: Date;
  user: { email: string } | null;
};

export function SettingsClient({
  user,
  settings,
  auditLogs,
}: {
  user: SessionUser;
  settings: { name: string; timezone: string };
  auditLogs: AuditEntry[];
}) {
  const [pending, startTransition] = useTransition();

  const handlePasswordChange = (formData: FormData) => {
    startTransition(async () => {
      const result = await changePasswordAction({
        currentPassword: formData.get("currentPassword"),
        newPassword: formData.get("newPassword"),
        confirmPassword: formData.get("confirmPassword"),
      });
      if (result.success) {
        toast.success("Password changed. Please log in again.");
      } else {
        toast.error(result.error);
      }
    });
  };

  const handleSettingsUpdate = (formData: FormData) => {
    startTransition(async () => {
      const result = await updateSettingsAction({
        name: formData.get("name"),
      });
      if (result.success) {
        toast.success("Settings updated");
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      {user.role === "ADMIN" && (
        <Card>
          <CardHeader>
            <CardTitle>Mess Settings</CardTitle>
            <CardDescription>Configure your mess details</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleSettingsUpdate} className="space-y-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="name">Mess Name</Label>
                <Input id="name" name="name" defaultValue={settings.name} required />
              </div>
              <div className="space-y-2">
                <Label>Timezone</Label>
                <Input value={settings.timezone} disabled />
              </div>
              <Button type="submit" disabled={pending}>
                Save Settings
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Update your account password</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handlePasswordChange} className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input id="currentPassword" name="currentPassword" type="password" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input id="newPassword" name="newPassword" type="password" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" required />
            </div>
            <Button type="submit" disabled={pending}>
              Change Password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>Manage your sessions</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => logoutEverywhereAction()}
            disabled={pending}
          >
            Logout Everywhere
          </Button>
        </CardContent>
      </Card>

      {user.role === "ADMIN" && auditLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Audit Trail</CardTitle>
            <CardDescription>Recent system activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">
                      {log.user?.email ?? "System"} — {log.action} {log.entity}
                    </span>
                    <time className="text-xs text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="text-muted-foreground">
                    {log.oldValue} → {log.newValue}
                    {log.ipAddress && ` · IP: ${log.ipAddress}`}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

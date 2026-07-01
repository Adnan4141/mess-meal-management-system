import { requireAuth } from "@/lib/rbac";
import { getSettings } from "@/server/repositories/settings.repository";
import { getAuditLogs } from "@/server/services/audit.service";
import { SettingsClient } from "@/features/settings/components/settings-client";

export default async function SettingsPage() {
  const user = await requireAuth();
  const settings = await getSettings();
  const auditLogs = user.role === "ADMIN" ? await getAuditLogs({ limit: 30 }) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account and mess settings</p>
      </div>
      <SettingsClient user={user} settings={settings} auditLogs={auditLogs} />
    </div>
  );
}

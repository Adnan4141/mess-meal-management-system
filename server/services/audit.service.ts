import { prisma } from "@/db/prisma";

type AuditParams = {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  ipAddress?: string | null;
};

export async function createAuditLog(params: AuditParams) {
  return prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      oldValue: params.oldValue ?? null,
      newValue: params.newValue ?? null,
      ipAddress: params.ipAddress ?? null,
    },
  });
}

export async function getRecentAuditLogs(limit = 10) {
  return prisma.auditLog.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true } },
    },
  });
}

export async function getAuditLogs(options?: {
  limit?: number;
  offset?: number;
}) {
  return prisma.auditLog.findMany({
    take: options?.limit ?? 50,
    skip: options?.offset ?? 0,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { email: true } },
    },
  });
}

import { prisma } from "@/db/prisma";
import { hashPassword } from "@/server/auth/password";

export async function getAllMembers() {
  return prisma.member.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      user: { select: { id: true, email: true, isActive: true } },
      _count: { select: { mealEntries: true } },
    },
  });
}

export async function getActiveMemberCount() {
  return prisma.member.count({ where: { isActive: true } });
}

export async function getMemberById(id: string) {
  return prisma.member.findUnique({
    where: { id },
    include: { user: true },
  });
}

export async function createMember(data: {
  name: string;
  sortOrder: number;
  email?: string;
  password?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const member = await tx.member.create({
      data: {
        name: data.name,
        sortOrder: data.sortOrder,
        isActive: true,
      },
    });

    if (data.email && data.password) {
      const passwordHash = await hashPassword(data.password);
      await tx.user.create({
        data: {
          email: data.email.toLowerCase().trim(),
          passwordHash,
          role: "MEMBER",
          memberId: member.id,
          isActive: true,
        },
      });
    }

    return member;
  });
}

export async function updateMember(
  id: string,
  data: {
    name?: string;
    sortOrder?: number;
    isActive?: boolean;
    email?: string;
    password?: string;
  },
) {
  return prisma.$transaction(async (tx) => {
    const member = await tx.member.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: { user: true },
    });

    if (data.email && data.password) {
      const passwordHash = await hashPassword(data.password);
      if (member.user) {
        await tx.user.update({
          where: { id: member.user.id },
          data: {
            email: data.email.toLowerCase().trim(),
            passwordHash,
            isActive: data.isActive ?? member.user.isActive,
          },
        });
      } else {
        await tx.user.create({
          data: {
            email: data.email.toLowerCase().trim(),
            passwordHash,
            role: "MEMBER",
            memberId: id,
            isActive: true,
          },
        });
      }
    } else if (data.email && member.user) {
      await tx.user.update({
        where: { id: member.user.id },
        data: { email: data.email.toLowerCase().trim() },
      });
    }

    if (data.isActive === false && member.user) {
      await tx.user.update({
        where: { id: member.user.id },
        data: { isActive: false },
      });
    }

    return member;
  });
}

export async function deleteMember(id: string) {
  const entryCount = await prisma.mealEntry.count({ where: { memberId: id } });
  if (entryCount > 0) {
    return prisma.member.update({
      where: { id },
      data: { isActive: false },
    });
  }
  return prisma.member.delete({ where: { id } });
}

export async function emailExists(email: string, excludeUserId?: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!user) return false;
  if (excludeUserId && user.id === excludeUserId) return false;
  return true;
}

export async function getNextSortOrder() {
  const last = await prisma.member.findFirst({
    orderBy: { sortOrder: "desc" },
  });
  return (last?.sortOrder ?? -1) + 1;
}

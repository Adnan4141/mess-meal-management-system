export type SessionUser = {
  id: string;
  email: string;
  role: "ADMIN" | "MEMBER";
  memberId: string | null;
};

export type MealValue = 0 | 1 | 2;

export type MonthGridMember = {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
};

export type MonthGridEntry = {
  memberId: string;
  date: string;
  meal: MealValue;
};

export type MonthGridData = {
  year: number;
  month: number;
  dates: string[];
  members: MonthGridMember[];
  entries: Record<string, MealValue>;
  rowTotals: Record<string, number>;
  memberTotals: Record<string, number>;
  grandTotal: number;
};

export type DashboardStats = {
  todayTotal: number;
  monthTotal: number;
  activeMembers: number;
  recentUpdates: {
    id: string;
    action: string;
    entity: string;
    newValue: string | null;
    createdAt: Date;
    userEmail: string | null;
  }[];
};

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };

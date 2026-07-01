export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const CSRF_TOKEN_COOKIE = "csrf_token";

export const ACCESS_TOKEN_EXPIRY = "15m";
export const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export const MEAL_OPTIONS = [
  { value: 0, label: "No Meal" },
  { value: 1, label: "One Meal" },
  { value: 2, label: "Two Meals" },
] as const;

export const TIMEZONE = "Asia/Dhaka";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  adminOnly?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/meals", label: "Meals", icon: "UtensilsCrossed" },
  { href: "/bazaar", label: "Bazaar", icon: "ShoppingCart", adminOnly: true },
  { href: "/members", label: "Members", icon: "Users", adminOnly: true },
  { href: "/reports", label: "Reports", icon: "FileText" },
  { href: "/settings", label: "Settings", icon: "Settings" },
];

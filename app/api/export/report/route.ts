import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { verifyAccessToken } from "@/lib/jwt";
import { ACCESS_TOKEN_COOKIE } from "@/lib/constants";
import { apiRateLimit } from "@/lib/rate-limit";
import { getTodayKey, getCurrentYearMonth } from "@/lib/date-utils";
import {
  getDailyReport,
  getMemberReport,
  getMonthlyReport,
} from "@/server/repositories/report.repository";
import { getSettings } from "@/server/repositories/settings.repository";

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = apiRateLimit(ip);
  if (!rateCheck.success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await verifyAccessToken(accessToken);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const format = searchParams.get("format") ?? "csv";
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
  const year = parseInt(searchParams.get("year") ?? String(currentYear), 10);
  const month = parseInt(searchParams.get("month") ?? String(currentMonth), 10);
  const date = searchParams.get("date") ?? getTodayKey();
  const memberId = searchParams.get("memberId") ?? "";

  const settings = await getSettings();
  const monthlyReport = await getMonthlyReport(year, month);

  if (format === "csv") {
    const lines = [
      `Mess Meal Report - ${settings.name}`,
      `Month: ${month}/${year}`,
      "",
      "Member,Total",
      ...monthlyReport.members.map((m) => `${m.name},${m.total}`),
      "",
      `Grand Total,${monthlyReport.grandTotal}`,
    ];

    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="meal-report-${year}-${month}.csv"`,
      },
    });
  }

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Monthly Report");

    sheet.addRow([settings.name]);
    sheet.addRow([`Month: ${month}/${year}`]);
    sheet.addRow([]);
    sheet.addRow(["Member", "Total"]);

    for (const m of monthlyReport.members) {
      sheet.addRow([m.name, m.total]);
    }

    sheet.addRow([]);
    sheet.addRow(["Grand Total", monthlyReport.grandTotal]);

    if (memberId) {
      const memberReport = await getMemberReport(memberId, year, month);
      if (memberReport) {
        const memberSheet = workbook.addWorksheet("Member Detail");
        memberSheet.addRow([memberReport.member.name]);
        memberSheet.addRow(["Date", "Meals"]);
        for (const d of memberReport.daily) {
          memberSheet.addRow([d.date, d.meal]);
        }
        memberSheet.addRow(["Total", memberReport.total]);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="meal-report-${year}-${month}.xlsx"`,
      },
    });
  }

  if (format === "pdf") {
    const dailyReport = await getDailyReport(date);
    const textReport = [
      settings.name,
      `Monthly Report: ${month}/${year}`,
      "",
      ...monthlyReport.members.map((m) => `${m.name}: ${m.total}`),
      "",
      `Grand Total: ${monthlyReport.grandTotal}`,
      "",
      `Daily (${date}): ${dailyReport.total} meals`,
    ].join("\n");

    return new NextResponse(textReport, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="meal-report-${year}-${month}.pdf"`,
      },
    });
  }

  return NextResponse.json({ error: "Invalid format" }, { status: 400 });
}

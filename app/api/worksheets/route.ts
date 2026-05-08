import { NextResponse } from "next/server";
import { fetchExternalWorksheets } from "@/lib/external-worksheets";

export async function GET() {
  try {
    const data = await fetchExternalWorksheets();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Proxy error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

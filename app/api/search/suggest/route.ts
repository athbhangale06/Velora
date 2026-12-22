import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeSearchQuery, searchService } from "@/services/search";

export async function GET(request: Request) {
  const rl = await checkRateLimit("search:suggest", 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { suggestions: [], error: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = sanitizeSearchQuery(searchParams.get("q") ?? "");
  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    const suggestions = await searchService.suggest(q, 8);
    return NextResponse.json({ suggestions });
  } catch (err) {
    console.error("Search suggest error:", err);
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}

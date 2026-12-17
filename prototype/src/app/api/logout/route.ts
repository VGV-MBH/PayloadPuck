import { NextRequest, NextResponse } from "next/server";

/** POST /api/logout — server-side session invalidation via cookie removal (NFR-104). */
export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set({ name: "payload-token", value: "", path: "/", maxAge: 0 });
  return res;
}

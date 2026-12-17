import { NextRequest, NextResponse } from "next/server";
import { payloadInstance } from "@/lib/payload";

/** POST /api/login — server-side session cookie (NFR-104: HttpOnly, Secure, SameSite). */
export async function POST(req: NextRequest) {
  const payload = await payloadInstance();
  const form = await req.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) {
    return NextResponse.json({ error: "Pflichtfelder fehlen." }, { status: 400 });
  }

  try {
    const result = await payload.login({ collection: "users", data: { email, password } });
    const res = NextResponse.redirect(new URL("/admin", req.url), 303);
    res.cookies.set({
      name: "payload-token",
      value: result.token ?? "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    // Generic message — no user enumeration (tech-spec §9)
    return NextResponse.json({ error: "Anmeldung fehlgeschlagen." }, { status: 401 });
  }
}

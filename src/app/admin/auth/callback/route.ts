import { NextResponse, type NextRequest } from "next/server";
import { finishSignIn } from "@/main/admin";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const result = await finishSignIn(origin, searchParams.get("code"), searchParams.get("state"));
  const target = result === "ok" ? "/admin" : `/admin/sign-in?error=${result}`;
  return NextResponse.redirect(new URL(target, origin));
}

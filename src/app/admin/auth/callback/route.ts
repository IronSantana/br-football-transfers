import { NextResponse, type NextRequest } from "next/server";
import { finishSignIn, requestOrigin } from "@/main/admin";

export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const { searchParams } = request.nextUrl;
  const result = await finishSignIn(origin, searchParams.get("code"), searchParams.get("state"));
  const target = result === "ok" ? "/admin" : `/admin/sign-in?error=${result}`;
  return NextResponse.redirect(new URL(target, origin));
}

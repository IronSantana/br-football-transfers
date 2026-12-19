import { NextResponse, type NextRequest } from "next/server";
import { startSignIn } from "@/main/admin";

export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL(await startSignIn(request.nextUrl.origin), request.nextUrl.origin));
}

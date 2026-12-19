import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin, siteOrigin, startSignIn } from "@/main/admin";

export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const { pathname } = request.nextUrl;
  const site = siteOrigin(origin);
  // Start on the site's own address, so the sign-in cookie is on the address GitHub returns to.
  if (site !== origin) return NextResponse.redirect(new URL(pathname, site));
  return NextResponse.redirect(new URL(await startSignIn(origin), origin));
}

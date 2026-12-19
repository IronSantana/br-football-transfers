import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin, signOut } from "@/main/admin";

export async function POST(request: NextRequest) {
  await signOut();
  // 303 turns the form's POST into a GET of the home page.
  return NextResponse.redirect(new URL("/", requestOrigin(request)), 303);
}

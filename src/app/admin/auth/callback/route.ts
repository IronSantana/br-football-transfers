import { NextResponse, type NextRequest } from "next/server";
import { finishSignIn } from "@/main/admin";

const ERROR_PARAM = { denied: "negado", failed: "falhou", config: "config" } as const;

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const result = await finishSignIn(origin, searchParams.get("code"), searchParams.get("state"));
  const target = result === "ok" ? "/admin" : `/admin/entrar?erro=${ERROR_PARAM[result]}`;
  return NextResponse.redirect(new URL(target, origin));
}

import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { authUrl, publicKey } from "./config";
export function requestAuth(request: NextRequest) {
  const changes = new NextResponse();
  const client = createServerClient(authUrl, publicKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies) {
        for (const { name, value, options } of cookies) {
          request.cookies.set(name, value);
          changes.cookies.set(name, value, options);
        }
      },
    },
  });
  function finish(path?: string, headers = request.headers) {
    const response = path
      ? NextResponse.redirect(new URL(path, request.url))
      : NextResponse.next({ request: { headers } });
    for (const cookie of changes.cookies.getAll()) response.cookies.set(cookie);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  return { client, auth: client.auth, finish };
}

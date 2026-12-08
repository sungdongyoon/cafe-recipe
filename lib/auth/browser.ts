import { createBrowserClient } from "@supabase/ssr";
import { authUrl, publicKey } from "./config";
export function browserAuth() {
  return createBrowserClient(authUrl, publicKey).auth;
}

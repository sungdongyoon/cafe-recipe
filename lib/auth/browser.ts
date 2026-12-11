import { createBrowserClient } from "@supabase/ssr";
import { authUrl, publicKey } from "./config";
export function browserClient() {
  return createBrowserClient(authUrl, publicKey);
}
export function browserAuth() {
  return browserClient().auth;
}

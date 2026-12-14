import "server-only";
import { createClient } from "@supabase/supabase-js";
import { authUrl, publicKey } from "./auth/config";
import type { Pair } from "../app/catalog";

export type Notice = {
  id: number;
  date: string;
  pinned: boolean;
  title: Pair;
  body: Pair;
};
export async function listNotices(full: boolean): Promise<Notice[]> {
  const db = createClient(authUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const items: Notice[] = [];
  const limit = full ? 500 : 2;
  do {
    const { data, error } = await db
      .from("notices")
      .select("id,title_ko,title_en,body_ko,body_en,pinned,published_at")
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .order("id", { ascending: false })
      .range(items.length, items.length + limit - 1);
    if (error) throw Error("Could not load notices");
    for (const n of data)
      items.push({
        id: n.id,
        pinned: n.pinned,
        date: new Date(n.published_at).toLocaleDateString("sv-SE", {
          timeZone: "Asia/Seoul",
        }),
        title: [n.title_ko, n.title_en || n.title_ko],
        body: [n.body_ko, n.body_en || n.body_ko],
      });
    if (!full || data.length < limit) return items;
  } while (true);
}

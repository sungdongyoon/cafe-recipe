import { useEffect, useState } from "react";
import { browserClient } from "../lib/auth/browser";

function legacyEntries(userId: string) {
  const prefix = "bookmark:" + userId + ":/products/";
  try {
    return Object.keys(localStorage).flatMap((key) => {
      if (!key.startsWith(prefix) || !localStorage.getItem(key)) return [];
      const id = key.split("/").pop();
      return id && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
        ? [{ key, id }]
        : [];
    });
  } catch {
    return [];
  }
}

async function loadBookmarks(userId: string) {
  const db = browserClient();
  const legacy = legacyEntries(userId);
  if (legacy.length) {
    const { data, error } = await db
      .from("product_catalog")
      .select("id")
      .in(
        "id",
        legacy.map((e) => e.id),
      );
    if (error) throw error;
    const available = new Set(data.map((p) => p.id));
    const rows = Array.from(available, (product_id) => ({
      user_id: userId,
      product_id,
    }));
    if (rows.length) {
      const result = await db
        .from("bookmarks")
        .upsert(rows, {
          onConflict: "user_id,product_id",
          ignoreDuplicates: true,
        });
      if (result.error) throw result.error;
      for (const entry of legacy)
        if (available.has(entry.id)) localStorage.removeItem(entry.key);
    }
  }
  const ids = new Set<string>();
  for (let start = 0; ; start += 500) {
    const { data, error } = await db
      .from("bookmarks")
      .select("product_id")
      .eq("user_id", userId)
      .order("product_id")
      .range(start, start + 499);
    if (error) throw error;
    data.forEach((row) => ids.add(row.product_id));
    if (data.length < 500) return ids;
  }
}

export function useBookmarks(userId: string) {
  const [state, setState] = useState<{
    userId: string;
    ids: Set<string> | null;
  }>();
  useEffect(() => {
    if (!userId) return;
    let version = 0;
    const refresh = () => {
      const token = ++version;
      loadBookmarks(userId)
        .then((ids) => {
          if (token === version) setState({ userId, ids });
        })
        .catch(() => {
          if (token === version) setState({ userId, ids: null });
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("bookmark-change", refresh);
    return () => {
      version++;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("bookmark-change", refresh);
    };
  }, [userId]);
  return state?.userId === userId ? state.ids : undefined;
}

export async function changeBookmark(
  user_id: string,
  product_id: string,
  remove: boolean,
) {
  const table = browserClient().from("bookmarks");
  const { error } = await (remove
    ? table.delete().match({ user_id, product_id })
    : table.upsert(
        { user_id, product_id },
        { onConflict: "user_id,product_id", ignoreDuplicates: true },
      ));
  if (error) throw error;
  window.dispatchEvent(new Event("bookmark-change"));
}

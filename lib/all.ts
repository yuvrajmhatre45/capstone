// Supabase returns at most "Max rows" (1000 by default) per request, so read in pages until none are left.
// The query needs a stable order. MAX is a safety stop, reported as an error rather than a short total.
const MAX = 50000;
type Page = PromiseLike<{ data: any[] | null; error: { message: string } | null }>;
export async function all(page: (from: number, to: number) => Page): Promise<{ data: any[]; error: { message: string } | null }> {
  const data: any[] = [];
  while (data.length < MAX) {
    const r = await page(data.length, data.length + 999);
    if (r.error) return { data, error: r.error };
    if (!r.data?.length) return { data, error: null };
    data.push(...r.data);
  }
  return { data, error: { message: "Too many records to total here." } };
}

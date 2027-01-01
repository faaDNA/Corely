import { getUser } from '@/lib/auth';
import { fetchPageTitle } from '@/lib/page-title';

/**
 * Judul sebuah halaman web, untuk bookmark baru. Bukan server action: itu berjalan bergiliran, jadi situs yang lambat
 * akan menahan simpanan lain.
 */
export async function POST(req: Request) {
  if (!(await getUser())) return Response.json({ title: null }, { status: 401 });
  const body: unknown = await req.json().catch(() => null);
  const url = body && typeof body === 'object' && 'url' in body ? body.url : null;
  return Response.json({ title: typeof url === 'string' && url.length <= 2000 ? await fetchPageTitle(url) : null });
}

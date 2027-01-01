export type ActionResult = { ok: boolean; error?: string };

/** Jalankan server action dari browser. Koneksi putus melempar error, bukan mengembalikan { ok: false }: disamakan di sini. */
export async function attempt(action: Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action;
  } catch (e) {
    console.error(e);
    return { ok: false, error: 'Tidak tersambung. Periksa internet, lalu coba lagi.' };
  }
}

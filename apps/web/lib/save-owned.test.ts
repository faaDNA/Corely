import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveOwned } from './save-owned.ts';

const ID = '11111111-2222-3333-4444-555555555555';

/** Stub Supabase: update mengembalikan `updated` baris, insert mengembalikan `insertError`. */
function stub(updated: number, insertError?: { code: string; message: string }) {
  const calls: string[] = [];
  const chain = {
    eq: () => chain,
    is: () => (calls.push('is'), chain),
    select: async () => ({ data: Array(updated).fill({ id: ID }), error: null }),
  };
  const client = {
    from: () => ({
      update: () => (calls.push('update'), chain),
      insert: async () => (calls.push('insert'), { error: insertError ?? null }),
    }),
  };
  return { client: client as never, calls };
}

test('saveOwned: update kena → tanpa insert', async () => {
  const s = stub(1);
  assert.equal(await saveOwned(s.client, 't', ID, 'u', {}), null);
  assert.deepEqual(s.calls, ['update']);
});

test('saveOwned: 0 baris → insert dengan id client', async () => {
  const s = stub(0);
  assert.equal(await saveOwned(s.client, 't', ID, 'u', {}, { activeOnly: true }), null);
  assert.deepEqual(s.calls, ['update', 'is', 'insert']);
});

test('saveOwned: baris terhapus (PK bentrok) → pesan, bukan sukses palsu', async () => {
  const s = stub(0, { code: '23505', message: 'dup' });
  assert.match((await saveOwned(s.client, 't', ID, 'u', {}))!, /sudah dihapus/);
});

test('saveOwned: id bukan UUID ditolak', async () => {
  assert.match((await saveOwned(stub(1).client, 't', 'new-123', 'u', {}))!, /tidak valid/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasPassword } from './has-password.ts';

test('hasPassword', () => {
  assert.equal(hasPassword({ app_metadata: { providers: ['email'] } }), true);
  assert.equal(hasPassword({ app_metadata: { providers: ['google'] } }), false);
  assert.equal(hasPassword({ app_metadata: { providers: ['google'] }, user_metadata: { has_password: true } }), true);
  assert.equal(hasPassword({}), false);
});

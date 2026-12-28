import assert from 'node:assert/strict';
import { it } from 'node:test';
import { plain } from '../lib/music-index.ts';

it('makes feed text harmless in GitHub issues', () => {
  const text = plain('<b>Hi</b>\n@someone [x](https://evil.example) `code`');
  assert.doesNotMatch(text, /<b>|\n|@someone|https:\/\//);
  assert.match(text, /\\\[x\\\]/);
});

it('shortens long text', () => {
  assert.equal(plain('a'.repeat(200), 20).length, 20);
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { npubEncode } from 'nostr-tools/nip19';
import { toMarkdown, withEventId, type Article } from '../lib/article.ts';
import { articleEvent } from '../lib/nostr.ts';
import { socialTexts } from '../social.ts';

const URL = 'https://podtunes.app/blog/a-test/';
const PUBKEY = 'ab'.repeat(32);

const article = (data: Partial<Article['data']> = {}): Article => ({
  slug: 'a-test',
  file: '',
  source: '',
  body: 'Hello.\n',
  url: URL,
  data: {
    title: 'A test',
    description: 'About tests.',
    category: 'guides',
    tags: ['Value 4 Value'],
    publishedAt: '2027-01-02',
    ...data,
  },
});

describe('toMarkdown', () => {
  it('replaces components and keeps the rest', () => {
    const markdown = toMarkdown(
      [
        '## Grüße 🎵 & more',
        '<Track feedGuid="f1" itemGuid="i 1" title="Song – Artist" />',
        '<Callout type="note" title="Tip">\n  One **bold**\n\n  - [two](/charts)\n</Callout>',
        'See [this](../other/), `<Track />` and [that](https://example.com).',
      ].join('\n\n'),
      URL,
    );
    assert.equal(
      markdown,
      [
        '## Grüße 🎵 & more',
        '🎵 [Song – Artist](https://podtunes.app/g/f1/i%201)',
        '> **Tip**\n>\n> One **bold**\n>\n> - [two](https://podtunes.app/charts)',
        'See [this](https://podtunes.app/blog/other/), `<Track />` and [that](https://example.com).',
      ].join('\n\n'),
    );
  });
});

describe('articleEvent', () => {
  it('has the NIP-23 tags, the canonical link and the artists', () => {
    const event = articleEvent(
      article({
        artists: [{ name: 'A', npub: npubEncode(PUBKEY) }, { name: 'B' }],
      }),
      'https://podtunes.app/x.png',
      2_000_000_000,
    );
    assert.equal(event.kind, 30023);
    assert.deepEqual(event.tags, [
      ['d', 'a-test'],
      ['title', 'A test'],
      ['summary', 'About tests.'],
      ['image', 'https://podtunes.app/x.png'],
      ['published_at', '1798848000'],
      ['r', URL],
      ['p', PUBKEY],
      ['t', 'value 4 value'],
    ]);
    assert.ok(event.content.includes(URL));
  });

  it('stops at an invalid npub', () => {
    const broken = article({ artists: [{ name: 'A', npub: 'npub1nope' }] });
    assert.throws(() => articleEvent(broken, undefined), /npub of A/);
  });
});

it('writes the event ID without touching the rest', () => {
  const source =
    '---\ntitle: T\nstatus: published\n---\n\nText\n\n---\n\nEnd\n';
  const once = withEventId(source, 'aa');
  assert.equal(
    once,
    '---\ntitle: T\nstatus: published\nnostrEventId: "aa"\n---\n\nText\n\n---\n\nEnd\n',
  );
  assert.equal(withEventId(once, 'bb'), once.replace('"aa"', '"bb"'));
});

it('writes social texts with link and hashtags', () => {
  const text = socialTexts(article());
  assert.match(text, /#value4value #podtunes/);
  assert.ok(text.includes(URL));
});

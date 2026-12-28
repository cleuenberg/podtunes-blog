// The article as a Nostr event, and the connection to the signer app (NIP-46).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decode } from 'nostr-tools/nip19';
import { BunkerSigner, type BunkerPointer } from 'nostr-tools/nip46';
import type { SimplePool } from 'nostr-tools/pool';
import type { EventTemplate } from 'nostr-tools/pure';
import { toMarkdown, type Article } from './article.ts';

const list = (value: string | undefined, fallback: string[]) =>
  value
    ?.split(',')
    .map((entry) => entry.trim())
    .filter(Boolean) ?? fallback;

/** Where articles are published. */
export const RELAYS = list(process.env.NOSTR_RELAYS, [
  'wss://relay.damus.io',
  'wss://nos.lol',
  'wss://relay.primal.net',
]);

/** Where this script and the signer app meet. */
export const SIGNER_RELAYS = list(process.env.NOSTR_SIGNER_RELAYS, [
  'wss://relay.primal.net',
  'wss://nos.lol',
]);

export const PERMISSIONS = ['get_public_key', 'sign_event:30023'];

/** NIP-23 long-form event. The slug is the `d` tag, so updates replace it. */
export function articleEvent(
  article: Article,
  image: string | undefined,
  now = Math.floor(Date.now() / 1000),
): EventTemplate {
  const { data, slug, url } = article;
  const published = Math.floor(
    new Date(data.publishedAt ?? 0).getTime() / 1000,
  );
  const people = (data.artists ?? []).flatMap(({ name, npub }) => {
    if (!npub) return [];
    try {
      const { type, data: pubkey } = decode(npub);
      if (type === 'npub') return [pubkey];
    } catch {
      // Reported below.
    }
    throw new Error(`The npub of ${name} is not valid.`);
  });
  const notes = [
    `Originally published on the podtunes blog: ${url}`,
    ...(data.disclosure ? [`Disclosure: ${data.disclosure.trim()}`] : []),
    ...(data.aiAssisted ? ['Researched with AI support, edited by hand.'] : []),
  ];
  return {
    kind: 30023,
    created_at: now,
    content: `${toMarkdown(article.body, url)}\n\n---\n\n${notes.join('\n\n')}\n`,
    tags: [
      ['d', slug],
      ['title', data.title],
      ['summary', data.description.trim()],
      ...(image ? [['image', image]] : []),
      ['published_at', String(published || now)],
      ['r', url],
      ...[...new Set(people)].map((pubkey) => ['p', pubkey]),
      ...[...new Set((data.tags ?? []).map((tag) => tag.toLowerCase()))].map(
        (tag) => ['t', tag],
      ),
    ],
  };
}

// The connection to the signer app. It is no Nostr key: signing still needs
// the app, and it can be cut off there. It stays on this computer anyway.
const SESSION = path.resolve(
  process.env.NOSTR_SESSION_FILE ?? '.nostr/session.json',
);

export interface Session {
  clientKey: string;
  signer: BunkerPointer;
  pubkey: string;
}

export function refuseCi(): void {
  if (process.env.CI) throw new Error('Nostr scripts never run in CI.');
}

export async function saveSession(session: Session): Promise<void> {
  await mkdir(path.dirname(SESSION), { recursive: true, mode: 0o700 });
  await writeFile(SESSION, JSON.stringify(session, null, 2), { mode: 0o600 });
}

export async function openSession(
  pool: SimplePool,
): Promise<{ signer: BunkerSigner; pubkey: string }> {
  const text = await readFile(SESSION, 'utf8').catch(() => {
    throw new Error('No signer connected yet. Run "pnpm nostr:connect" first.');
  });
  const session = JSON.parse(text) as Session;
  const signer = BunkerSigner.fromBunker(
    Buffer.from(session.clientKey, 'hex'),
    session.signer,
    {
      pool,
      timeout: 120_000,
      onauth: (url) => console.log(`Confirm in your signer: ${url}`),
    },
  );
  return { signer, pubkey: session.pubkey };
}

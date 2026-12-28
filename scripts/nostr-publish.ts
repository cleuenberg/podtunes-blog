// Publishes a live article on Nostr (NIP-23), after asking.
//   pnpm nostr:publish <slug> [--dry-run]
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { naddrEncode, npubEncode } from 'nostr-tools/nip19';
import { SimplePool } from 'nostr-tools/pool';
import { verifyEvent } from 'nostr-tools/pure';
import { checkLive, loadPublished, withEventId } from './lib/article.ts';
import { articleEvent, openSession, refuseCi, RELAYS } from './lib/nostr.ts';

async function main() {
  refuseCi();
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { 'dry-run': { type: 'boolean', default: false } },
  });
  const article = await loadPublished(positionals[0]);
  const template = articleEvent(article, await checkLive(article));

  console.log(`${template.content}\n${'='.repeat(60)}`);
  for (const tag of template.tags) console.log(tag.join(': '));
  if (values['dry-run']) return;

  const pool = new SimplePool();
  const { signer, pubkey } = await openSession(pool);
  console.log(`\nAs:     ${npubEncode(pubkey)}\nRelays: ${RELAYS.join(', ')}`);
  if (article.data.nostrEventId) {
    console.log('This replaces the version that is already on Nostr.');
  }
  const input = createInterface(process.stdin, process.stdout);
  const answer = await input.question(
    'Nostr events are public and cannot be reliably deleted. Type "yes" to publish: ',
  );
  input.close();
  if (answer.trim().toLowerCase() !== 'yes') {
    console.log('Nothing was published.');
    return;
  }

  console.log('Confirm in your signer app …');
  const event = await signer.signEvent(template);
  if (
    !verifyEvent(event) ||
    event.pubkey !== pubkey ||
    event.kind !== template.kind ||
    event.content !== template.content ||
    JSON.stringify(event.tags) !== JSON.stringify(template.tags)
  ) {
    throw new Error('The signer returned a different event. Not published.');
  }

  const results = await Promise.allSettled(pool.publish(RELAYS, event));
  results.forEach((result, index) =>
    console.log(
      result.status === 'fulfilled'
        ? `✔ ${RELAYS[index]}`
        : `✖ ${RELAYS[index]}: ${String(result.reason)}`,
    ),
  );
  if (!results.some(({ status }) => status === 'fulfilled')) {
    throw new Error('No relay accepted the event.');
  }

  await writeFile(article.file, withEventId(article.source, event.id));
  const address = naddrEncode({
    kind: event.kind,
    pubkey,
    identifier: article.slug,
    relays: RELAYS.slice(0, 2),
  });
  console.log(
    `\nPublished: https://njump.me/${address}\nThe event ID is in the article now, commit that change.`,
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);

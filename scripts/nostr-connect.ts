// Connects this computer to a Nostr signer app (NIP-46). Needed once.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { npubEncode } from 'nostr-tools/nip19';
import {
  BunkerSigner,
  createNostrConnectURI,
  parseBunkerInput,
} from 'nostr-tools/nip46';
import { SimplePool } from 'nostr-tools/pool';
import { generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import qrcode from 'qrcode-terminal';
import {
  PERMISSIONS,
  refuseCi,
  saveSession,
  SIGNER_RELAYS,
} from './lib/nostr.ts';

const APP = { name: 'podtunes blog', url: 'https://podtunes.app/blog/' };

async function main() {
  refuseCi();
  const pool = new SimplePool();
  const clientKey = generateSecretKey();
  const input = createInterface(process.stdin, process.stdout);
  const address = (
    await input.question(
      'Paste the bunker:// address of your signer, or press Enter for a QR code: ',
    )
  ).trim();
  input.close();
  if (/^nsec1/i.test(address)) {
    throw new Error('That is a secret key. Never enter it here.');
  }

  const params = {
    pool,
    timeout: 120_000,
    onauth: (url: string) => console.log(`Confirm in your signer: ${url}`),
  };
  let signer: BunkerSigner;
  if (address) {
    const pointer = await parseBunkerInput(address);
    if (!pointer) throw new Error('That is not a valid bunker:// address.');
    signer = BunkerSigner.fromBunker(clientKey, pointer, params);
    console.log('Confirm the connection in your signer app …');
    await signer.connect(APP, PERMISSIONS);
  } else {
    const uri = createNostrConnectURI({
      clientPubkey: getPublicKey(clientKey),
      relays: SIGNER_RELAYS,
      secret: randomBytes(16).toString('hex'),
      perms: PERMISSIONS,
      ...APP,
    });
    qrcode.generate(uri, { small: true });
    console.log(`${uri}\n\nScan or paste this in your signer app …`);
    signer = await BunkerSigner.fromURI(clientKey, uri, params, 300_000);
  }

  const pubkey = await signer.getPublicKey();
  await saveSession({
    clientKey: Buffer.from(clientKey).toString('hex'),
    // The secret is for the first connection only.
    signer: { ...signer.bp, secret: null },
    pubkey,
  });
  console.log(`Connected as ${npubEncode(pubkey)}`);
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);

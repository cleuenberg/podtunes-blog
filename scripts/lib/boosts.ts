// Public boost notes on Nostr (kind 1 with NIP-73 podcast ids), read only.
const RELAYS = [
  'wss://relay.fountain.fm',
  'wss://nos.lol',
  'wss://relay.primal.net',
];
const PAGES = 6;

interface Note {
  id: string;
  pubkey: string;
  created_at: number;
  tags: string[][];
}

function query(relay: string, filter: object): Promise<Note[]> {
  return new Promise((resolve) => {
    const notes: Note[] = [];
    const socket = new WebSocket(relay);
    const finish = () => {
      clearTimeout(timer);
      socket.close();
      resolve(notes);
    };
    const timer = setTimeout(finish, 10_000);
    socket.onopen = () =>
      socket.send(JSON.stringify(['REQ', 'boosts', filter]));
    socket.onerror = finish;
    socket.onmessage = ({ data }) => {
      const [type, , note] = JSON.parse(String(data)) as [string, string, Note];
      if (type === 'EVENT') notes.push(note);
      else if (type === 'EOSE' || type === 'CLOSED') finish();
    };
  });
}

const isBoost = (note: Note) =>
  note.tags.some(
    ([name, value]) =>
      (name === 't' &&
        ['boostagram', 'value4value', 'boost'].includes(
          (value ?? '').toLowerCase(),
        )) ||
      (name === 'amount' && Number(value) > 0),
  );

export interface BoostCount {
  boosts: number;
  people: number;
}

/** Boost notes per feed guid since a unix time. Relays that fail are skipped. */
export async function boostsByFeed(
  since: number,
): Promise<Map<string, BoostCount>> {
  const notes = new Map<string, Note>();
  await Promise.all(
    RELAYS.map(async (relay) => {
      let until = Math.floor(Date.now() / 1000);
      for (let page = 0; page < PAGES; page++) {
        const found = await query(relay, {
          kinds: [1],
          '#k': ['podcast:guid'],
          since,
          until,
          limit: 500,
        });
        for (const note of found) notes.set(note.id, note);
        const oldest = Math.min(...found.map((note) => note.created_at));
        if (found.length < 100 || oldest >= until) break;
        until = oldest - 1;
      }
    }),
  );

  const people = new Map<string, string[]>();
  for (const note of notes.values()) {
    if (!isBoost(note)) continue;
    const id = note.tags.find(
      ([name, value]) => name === 'i' && value?.startsWith('podcast:guid:'),
    )?.[1];
    if (!id) continue;
    const guid = id.slice('podcast:guid:'.length).toLowerCase();
    people.set(guid, [...(people.get(guid) ?? []), note.pubkey]);
  }
  return new Map(
    [...people].map(([guid, keys]) => [
      guid,
      { boosts: keys.length, people: new Set(keys).size },
    ]),
  );
}

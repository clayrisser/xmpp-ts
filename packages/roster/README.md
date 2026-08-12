# @xmpp-ts/roster

> xmpp roster management

Fetches and mutates the rfc6121 roster and listens for server roster pushes
on top of [`@xmpp/client`](https://www.npmjs.com/package/@xmpp/client).

## Installation

```sh
pnpm add @xmpp-ts/roster @xmpp/client
```

## Usage

```ts
import RosterClient from "@xmpp-ts/roster";
import { client } from "@xmpp/client";

const xmpp = client({ service: "xmpp://localhost:5222" /* ... */ });
const rosterClient = new RosterClient(xmpp);

rosterClient.on("set", ({ item }) => {
  console.log("roster updated", item);
});

await xmpp.start();
const roster = await rosterClient.get();
await rosterClient.set({ jid: "bob@example.com", name: "Bob", groups: ["friends"] });
await rosterClient.remove("bob@example.com");
```

Note servers only send roster pushes to sessions that have requested the
roster at least once (rfc6121 section 2.1.4), so call `get()` after
connecting.

## Resources

- [RFC-6121: Managing the Roster](https://xmpp.org/rfcs/rfc6121.html#roster)
- [XEP-0237: Roster Versioning](https://xmpp.org/extensions/xep-0237.html)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

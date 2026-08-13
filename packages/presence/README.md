# @xmpp-ts/presence

> xmpp presence and subscriptions

Broadcasts availability and handles rfc6121 presence subscriptions on top of
[`@xmpp/client`](https://www.npmjs.com/package/@xmpp/client). Subscription
requests are answered automatically (configurable via
`defaultSubscribeResponse`).

## Installation

```sh
pnpm add @xmpp-ts/presence @xmpp/client
```

## Usage

```ts
import PresenceClient, { PresenceShow } from "@xmpp-ts/presence";
import { client } from "@xmpp/client";

const xmpp = client({ service: "xmpp://localhost:5222" /* ... */ });
const presenceClient = new PresenceClient(xmpp);

presenceClient.on("available", (presence) => {
  console.log(`${presence.from.toString()} is online`);
});

await xmpp.start();
await presenceClient.available({ show: PresenceShow.CHAT, status: "hi" });
```

## Resources

- [RFC-6121: Exchanging Presence Information](https://xmpp.org/rfcs/rfc6121.html#presence)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

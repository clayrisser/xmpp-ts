# @xmpp-ts/message

> xmpp chat messages

Sends and receives rfc6121 chat messages on top of
[`@xmpp/client`](https://www.npmjs.com/package/@xmpp/client).

## Installation

```sh
pnpm add @xmpp-ts/message @xmpp/client
```

## Usage

```ts
import Jid from "@xmpp-ts/jid";
import MessageClient from "@xmpp-ts/message";
import { client } from "@xmpp/client";

const xmpp = client({ service: "xmpp://localhost:5222" /* ... */ });
const messageClient = new MessageClient(xmpp);

messageClient.on("message", (message) => {
  console.log(`${message.from.toString()}: ${message.body}`);
});

await xmpp.start();
await messageClient.send({
  to: new Jid("bob@example.com"),
  body: "hello bob",
});
```

## Resources

- [RFC-6121: Exchanging Messages](https://xmpp.org/rfcs/rfc6121.html#message)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

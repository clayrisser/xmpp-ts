# @xmpp-ts/jid

> xmpp jid with friendly string parsing

A small wrapper around [`@xmpp/jid`](https://www.npmjs.com/package/@xmpp/jid)
that also accepts full jid strings and plain jid objects in its constructor.

## Installation

```sh
pnpm add @xmpp-ts/jid @xmpp/jid
```

## Usage

```ts
import Jid from "@xmpp-ts/jid";

new Jid("alice@example.com").domain; // "example.com"
new Jid("alice@example.com/mobile").resource; // "mobile"
new Jid("alice", "example.com", "mobile").toString(); // "alice@example.com/mobile"
```

## Resources

- [XEP-0029: Definition of Jabber Identifiers (JIDs)](https://xmpp.org/extensions/xep-0029.html)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

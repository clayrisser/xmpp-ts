# @xmpp-ts/error

> typed xmpp stanza errors

A wrapper around [`@xmpp/error`](https://www.npmjs.com/package/@xmpp/error)
with an enum of the defined rfc6120 stanza error conditions.

## Installation

```sh
pnpm add @xmpp-ts/error @xmpp/error @xmpp/xml
```

## Usage

```ts
import XmppError, { XmppErrorCode } from "@xmpp-ts/error";

throw new XmppError(XmppErrorCode.ItemNotFound, "no such contact");
```

## Resources

- [RFC-6120: Stanza Errors](https://xmpp.org/rfcs/rfc6120.html#stanzas-error)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

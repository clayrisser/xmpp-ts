# @xmpp-ts/types

> shared types for xmpp-ts

Re-exports the [`@xmpp/events`](https://www.npmjs.com/package/@xmpp/events)
runtime and provides shared type aliases (`XmppClient`, `XmlElement`,
`IqContext`, ...) on top of the official `@types/xmpp__*` packages.

## Installation

```sh
pnpm add @xmpp-ts/types @xmpp/events
```

## Usage

```ts
import type { IqContext, XmlElement, XmppClient } from "@xmpp-ts/types";
import { EventEmitter, timeout } from "@xmpp-ts/types";
```

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

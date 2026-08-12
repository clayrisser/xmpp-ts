# @xmpp-ts/vcard

> xmpp vcard-temp profiles

Reads and writes xep-0054 `vcard-temp` profiles on top of
[`@xmpp/client`](https://www.npmjs.com/package/@xmpp/client).

## Installation

```sh
pnpm add @xmpp-ts/vcard @xmpp/client
```

## Usage

```ts
import VcardClient from "@xmpp-ts/vcard";
import { client } from "@xmpp/client";

const xmpp = client({ service: "xmpp://localhost:5222" /* ... */ });
const vcardClient = new VcardClient(xmpp);

await xmpp.start();
await vcardClient.set({ fullName: "Alice Example", nickName: "alice" });
const vcard = await vcardClient.get({ to: "bob@example.com" });
console.log(vcard?.fullName);
```

## Resources

- [XEP-0054: vcard-temp](https://xmpp.org/extensions/xep-0054.html)
- [XEP-0153: vCard-Based Avatars](https://xmpp.org/extensions/xep-0153.html)

## License

[MIT](./LICENSE) © [Clay Risser](https://clayrisser.com)

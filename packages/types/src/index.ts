import type { Client } from "@xmpp/client";
import type { IncomingContext } from "@xmpp/middleware";
import type { Element } from "@xmpp/xml";

export * from "@xmpp/events";

export type { Client as XmppClient, Options as XmppClientOptions } from "@xmpp/client";
export type { JID } from "@xmpp/jid";
export type { Element as XmlElement, Node as XmlNode } from "@xmpp/xml";

/**
 * Context passed to `@xmpp/iq` callee handlers. The `element` property is the
 * child element of the iq stanza; it is attached by the iq callee middleware
 * at runtime but missing from the upstream middleware context type.
 */
export type IqContext<TClient extends Client = Client> = IncomingContext<TClient> & {
  element: Element;
};

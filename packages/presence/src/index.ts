/**
 * https://xmpp.org/rfcs/rfc6121.html#presence
 */
import Jid from "@xmpp-ts/jid";
import type { XmppClient } from "@xmpp-ts/types";
import { EventEmitter } from "@xmpp/events";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";

export interface Logger {
  debug(message?: any, ...optionalParams: any[]): void;
}

export default class PresenceClient extends EventEmitter {
  options: PresenceClientOptions;

  logger: Logger = {
    debug: (message?: any, ...optionalParams: any[]) => {
      if (this.options.debug) console.debug(message, ...optionalParams);
    },
  };

  constructor(
    public client: XmppClient,
    options: Partial<PresenceClientOptions> = {},
  ) {
    super();
    this.options = {
      debug: false,
      defaultSubscribeResponse: PresenceType.SUBSCRIBED,
      ...options,
    };
    this.client.on("stanza", this.handleStanza.bind(this));
    this.on("presence", this.handlePresence.bind(this));
  }

  handleStanza(presenceElement: XmlElement) {
    if (presenceElement.name === "presence") {
      const presence = this.parsePresence(presenceElement);
      if (!presence) throw new Error("failed to parse presence");
      this.emit("presence", presence);
    }
  }

  handlePresence(presence: Presence) {
    const myBareJid = this.client.jid?.bare();
    if (!presence.type) {
      if (!myBareJid || !presence.from.bare().equals(myBareJid)) {
        this.emit("available", presence);
        return;
      }
    }
    switch (presence.type) {
      case PresenceType.SUBSCRIBE: {
        this.emit("subscribe", presence);
        if (this.options.defaultSubscribeResponse) {
          this.logger.debug("subscribe response", this.options.defaultSubscribeResponse);
          this.send({
            from: this.client.jid ?? undefined,
            to: presence.from,
            type: this.options.defaultSubscribeResponse,
          });
          this.send({
            from: this.client.jid ?? undefined,
            to: presence.from,
            type: PresenceType.SUBSCRIBE,
          });
        }
        break;
      }
      case PresenceType.UNAVAILABLE: {
        if (!myBareJid || !presence.from.bare().equals(myBareJid)) {
          this.emit("unavailable", presence);
        }
        break;
      }
    }
  }

  send({
    from,
    lang,
    priority,
    show,
    status,
    to,
    type,
  }: PresenceClientSendOptions = {}): Promise<void> {
    const children = [];
    if (show) {
      children.push(xml("show", {}, show));
      if (status) children.push(xml("status", {}, status));
    }
    if (typeof priority === "number") {
      if (priority < -128 || priority > 127) {
        throw new Error("priority must be an integer between -128 and +127");
      }
      children.push(xml("priority", {}, priority.toString()));
    }
    const request = xml(
      "presence",
      {
        "xml:lang": lang,
        from: from?.toString(),
        to: to?.bare().toString(),
        type,
      },
      ...children,
    );
    return this.client.send(request);
  }

  async available(options: PresenceClientAvailableOptions = {}) {
    return this.send(options);
  }

  async unavailable() {
    return this.send({
      type: PresenceType.UNAVAILABLE,
    });
  }

  on(event: "available", listener: (presence: Presence, args: any[]) => void): this;
  on(event: "presence", listener: (presence: Presence, args: any[]) => void): this;
  on(event: "subscribe", listener: (presence: Presence, args: any[]) => void): this;
  on(event: "unavailable", listener: (presence: Presence, args: any[]) => void): this;
  on(event: string | symbol, listener: (...args: any[]) => void): this {
    return super.on(event, listener) as this;
  }

  removeListener(event: "available", listener: (presence: Presence, args: any[]) => void): this;
  removeListener(event: "presence", listener: (presence: Presence, args: any[]) => void): this;
  removeListener(event: "subscribe", listener: (presence: Presence, args: any[]) => void): this;
  removeListener(event: "unavailable", listener: (presence: Presence, args: any[]) => void): this;
  removeListener(event: string | symbol, listener: (...args: any[]) => void): this {
    return super.removeListener(event, listener);
  }

  parsePresence(presenceElement: XmlElement): Presence {
    const fromStr = presenceElement.getAttr("from");
    const from = fromStr ? new Jid(fromStr) : undefined;
    const priorityString = presenceElement.getChild("priority")?.text();
    const showString = presenceElement.getChild("show")?.text();
    const show = showString?.length ? (showString as PresenceShow) : undefined;
    const status = presenceElement.getChild("status")?.text();
    const toStr = presenceElement.getAttr("to");
    // Servers may omit the to attribute on stanzas addressed to the session
    // itself (rfc6120 section 8.1.1.1), so fall back to the own jid.
    const to: Jid | undefined = toStr ? new Jid(toStr) : (this.client.jid ?? undefined);
    const type = presenceElement.getAttr("type");
    const priority = priorityString?.length ? Number(priorityString) : undefined;
    if (!to || !from) throw new Error("invalid presence stanza");
    return {
      from,
      priority,
      show,
      status,
      to,
      type,
    };
  }
}

export enum PresenceShow {
  AWAY = "away",
  CHAT = "chat",
  DND = "dnd",
  XA = "xa",
}

export enum PresenceType {
  ERROR = "error",
  PROBE = "probe",
  SUBSCRIBE = "subscribe",
  SUBSCRIBED = "subscribed",
  UNAVAILABLE = "unavailable",
  UNSUBSCRIBE = "unsubscribe",
  UNSUBSCRIBED = "unsubscribed",
}

export interface Presence {
  from: Jid;
  priority?: number;
  show?: PresenceShow;
  status?: string;
  to: Jid;
  type?: PresenceType;
}

export interface PresenceClientOptions {
  defaultSubscribeResponse: PresenceType.UNSUBSCRIBED | PresenceType.SUBSCRIBED | null;
  debug: boolean;
}

export interface PresenceClientSendOptions {
  from?: Jid;
  lang?: string;
  priority?: number;
  show?: PresenceShow;
  status?: string;
  to?: Jid;
  type?: PresenceType;
}

export interface PresenceClientAvailableOptions {
  lang?: string;
  priority?: number;
  show?: PresenceShow;
  status?: string;
}

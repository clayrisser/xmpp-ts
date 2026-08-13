import Jid from "@xmpp-ts/jid";
import type { XmppClient } from "@xmpp-ts/types";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PresenceClient, { PresenceShow, PresenceType, type Presence } from "../src/index.js";

class MockClient extends EventEmitter {
  jid = new Jid("alice", "example.com", "desktop");
  sent: XmlElement[] = [];

  async send(element: XmlElement) {
    this.sent.push(element);
    this.emit("send", element);
  }
}

function createClients(options?: ConstructorParameters<typeof PresenceClient>[1]) {
  const mockClient = new MockClient();
  const presenceClient = new PresenceClient(mockClient as unknown as XmppClient, options);
  return { mockClient, presenceClient };
}

describe("PresenceClient.send", () => {
  let mockClient: MockClient;
  let presenceClient: PresenceClient;

  beforeEach(() => {
    ({ mockClient, presenceClient } = createClients());
  });

  it("sends a bare available presence", async () => {
    await presenceClient.available();
    expect(mockClient.sent).toHaveLength(1);
    const element = mockClient.sent[0];
    expect(element.name).toBe("presence");
    expect(element.attrs.type).toBeUndefined();
    expect(element.children).toHaveLength(0);
  });

  it("sends show, status and priority children", async () => {
    await presenceClient.send({
      show: PresenceShow.AWAY,
      status: "out for lunch",
      priority: 10,
    });
    const element = mockClient.sent[0];
    expect(element.getChildText("show")).toBe("away");
    expect(element.getChildText("status")).toBe("out for lunch");
    expect(element.getChildText("priority")).toBe("10");
  });

  it("sends unavailable presence", async () => {
    await presenceClient.unavailable();
    const element = mockClient.sent[0];
    expect(element.attrs.type).toBe("unavailable");
  });

  it("addresses presence to the bare jid", async () => {
    await presenceClient.send({
      to: new Jid("bob@example.com/mobile"),
      type: PresenceType.SUBSCRIBE,
    });
    const element = mockClient.sent[0];
    expect(element.attrs.to).toBe("bob@example.com");
    expect(element.attrs.type).toBe("subscribe");
  });

  it("rejects out of range priorities", () => {
    expect(() => presenceClient.send({ priority: 128 })).toThrow(
      "priority must be an integer between -128 and +127",
    );
    expect(() => presenceClient.send({ priority: -129 })).toThrow();
  });
});

describe("PresenceClient incoming stanzas", () => {
  let mockClient: MockClient;
  let presenceClient: PresenceClient;

  beforeEach(() => {
    ({ mockClient, presenceClient } = createClients());
  });

  it("emits available for presence from another user", async () => {
    const available = new Promise<Presence>((resolve) => {
      presenceClient.on("available", (presence) => resolve(presence));
    });
    mockClient.emit(
      "stanza",
      xml(
        "presence",
        { from: "bob@example.com/mobile", to: "alice@example.com" },
        xml("show", {}, "chat"),
        xml("status", {}, "hello"),
        xml("priority", {}, "5"),
      ),
    );
    const presence = await available;
    expect(presence.from.bare().toString()).toBe("bob@example.com");
    expect(presence.show).toBe(PresenceShow.CHAT);
    expect(presence.status).toBe("hello");
    expect(presence.priority).toBe(5);
  });

  it("does not emit available for own presence", () => {
    const listener = vi.fn();
    presenceClient.on("available", listener);
    mockClient.emit(
      "stanza",
      xml("presence", {
        from: "alice@example.com/desktop",
        to: "alice@example.com",
      }),
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it("emits unavailable when another user goes offline", async () => {
    const unavailable = new Promise<Presence>((resolve) => {
      presenceClient.on("unavailable", (presence) => resolve(presence));
    });
    mockClient.emit(
      "stanza",
      xml("presence", {
        from: "bob@example.com/mobile",
        to: "alice@example.com",
        type: "unavailable",
      }),
    );
    const presence = await unavailable;
    expect(presence.type).toBe(PresenceType.UNAVAILABLE);
  });

  it("defaults a missing to attribute to the own jid", async () => {
    const available = new Promise<Presence>((resolve) => {
      presenceClient.on("available", (presence) => resolve(presence));
    });
    mockClient.emit("stanza", xml("presence", { from: "bob@example.com/mobile" }));
    const presence = await available;
    expect(presence.to.toString()).toBe("alice@example.com/desktop");
  });

  it("throws on presence stanzas missing a from attribute", () => {
    expect(() => presenceClient.handleStanza(xml("presence", { to: "alice@example.com" }))).toThrow(
      "invalid presence stanza",
    );
  });

  it("ignores non presence stanzas", () => {
    const listener = vi.fn();
    presenceClient.on("presence", listener);
    mockClient.emit("stanza", xml("message", { from: "bob@example.com", to: "alice@example.com" }));
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("PresenceClient subscriptions", () => {
  it("auto accepts subscription requests by default", async () => {
    const { mockClient, presenceClient } = createClients();
    const subscribe = new Promise<Presence>((resolve) => {
      presenceClient.on("subscribe", (presence) => resolve(presence));
    });
    mockClient.emit(
      "stanza",
      xml("presence", {
        from: "bob@example.com",
        to: "alice@example.com",
        type: "subscribe",
      }),
    );
    const presence = await subscribe;
    expect(presence.type).toBe(PresenceType.SUBSCRIBE);
    expect(mockClient.sent).toHaveLength(2);
    expect(mockClient.sent[0].attrs.type).toBe("subscribed");
    expect(mockClient.sent[0].attrs.to).toBe("bob@example.com");
    expect(mockClient.sent[1].attrs.type).toBe("subscribe");
    expect(mockClient.sent[1].attrs.to).toBe("bob@example.com");
  });

  it("does not auto respond when defaultSubscribeResponse is null", async () => {
    const { mockClient, presenceClient } = createClients({
      defaultSubscribeResponse: null,
    });
    const subscribe = new Promise<Presence>((resolve) => {
      presenceClient.on("subscribe", (presence) => resolve(presence));
    });
    mockClient.emit(
      "stanza",
      xml("presence", {
        from: "bob@example.com",
        to: "alice@example.com",
        type: "subscribe",
      }),
    );
    await subscribe;
    expect(mockClient.sent).toHaveLength(0);
  });
});

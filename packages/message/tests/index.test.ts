import Jid from "@xmpp-ts/jid";
import type { XmppClient } from "@xmpp-ts/types";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MessageClient, { type Message } from "../src/index.js";

class MockClient extends EventEmitter {
  jid = new Jid("alice", "example.com", "desktop");
  sent: XmlElement[] = [];

  async send(element: XmlElement) {
    this.sent.push(element);
    this.emit("send", element);
  }
}

function createClients() {
  const mockClient = new MockClient();
  const messageClient = new MessageClient(mockClient as unknown as XmppClient);
  return { mockClient, messageClient };
}

describe("MessageClient.send", () => {
  let mockClient: MockClient;
  let messageClient: MessageClient;

  beforeEach(() => {
    ({ mockClient, messageClient } = createClients());
  });

  it("sends a chat message stanza", async () => {
    await messageClient.send({
      to: new Jid("bob@example.com"),
      body: "hello bob",
    });
    expect(mockClient.sent).toHaveLength(1);
    const element = mockClient.sent[0];
    expect(element.name).toBe("message");
    expect(element.attrs.type).toBe("chat");
    expect(element.attrs.xmlns).toBe("jabber:client");
    expect(element.attrs.to).toBe("bob@example.com");
    expect(element.attrs.from).toBe("alice@example.com/desktop");
    expect(element.attrs.id).toBeTruthy();
    expect(element.getChildText("body")).toBe("hello bob");
  });

  it("honors an explicit from and lang", async () => {
    await messageClient.send({
      to: new Jid("bob@example.com"),
      from: new Jid("alice@example.com/mobile"),
      body: "hi",
      lang: "en",
    });
    const element = mockClient.sent[0];
    expect(element.attrs.from).toBe("alice@example.com/mobile");
    expect(element.attrs["xml:lang"]).toBe("en");
  });

  it("emits a message event for sent messages", async () => {
    const received = new Promise<Message>((resolve) => {
      messageClient.on("message", (message) => resolve(message));
    });
    await messageClient.send({
      to: new Jid("bob@example.com"),
      body: "round trip",
    });
    const message = await received;
    expect(message.body).toBe("round trip");
    expect(message.from.toString()).toBe("alice@example.com/desktop");
    expect(message.to.toString()).toBe("bob@example.com");
  });
});

describe("MessageClient incoming stanzas", () => {
  let mockClient: MockClient;
  let messageClient: MessageClient;

  beforeEach(() => {
    ({ mockClient, messageClient } = createClients());
  });

  function incoming(element: XmlElement): Promise<Message> {
    const received = new Promise<Message>((resolve) => {
      messageClient.on("message", (message) => resolve(message));
    });
    mockClient.emit("stanza", element);
    return received;
  }

  it("parses a message stanza without an explicit xmlns", async () => {
    const message = await incoming(
      xml(
        "message",
        {
          from: "bob@example.com/mobile",
          to: "alice@example.com",
          id: "abc123",
          type: "chat",
        },
        xml("body", {}, "hello alice"),
      ),
    );
    expect(message.body).toBe("hello alice");
    expect(message.from.bare().toString()).toBe("bob@example.com");
    expect(message.id).toBe("abc123");
    expect(message.stamp).toBeInstanceOf(Date);
  });

  it("ignores message stanzas with a foreign xmlns", () => {
    const listener = vi.fn();
    messageClient.on("message", listener);
    mockClient.emit(
      "stanza",
      xml(
        "message",
        {
          xmlns: "urn:example:other",
          from: "bob@example.com",
          to: "alice@example.com",
          id: "1",
        },
        xml("body", {}, "nope"),
      ),
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it("ignores messages without a body", () => {
    const listener = vi.fn();
    messageClient.on("message", listener);
    mockClient.emit(
      "stanza",
      xml("message", {
        from: "bob@example.com",
        to: "alice@example.com",
        id: "1",
      }),
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it("ignores non message stanzas", () => {
    const listener = vi.fn();
    messageClient.on("message", listener);
    mockClient.emit("stanza", xml("presence", { from: "bob@example.com" }));
    expect(listener).not.toHaveBeenCalled();
  });

  it("defaults a missing to attribute to the own jid", async () => {
    const message = await incoming(
      xml(
        "message",
        { from: "bob@example.com/mobile", id: "noto1" },
        xml("body", {}, "no to attribute"),
      ),
    );
    expect(message.to.toString()).toBe("alice@example.com/desktop");
  });

  it("joins multiple body elements with newlines", async () => {
    const message = await incoming(
      xml(
        "message",
        { from: "bob@example.com", to: "alice@example.com", id: "2" },
        xml("body", {}, "line one"),
        xml("body", {}, "line two"),
      ),
    );
    expect(message.body).toBe("line one\nline two");
  });

  it("parses archived and stanza-id metadata", async () => {
    const message = await incoming(
      xml(
        "message",
        { from: "bob@example.com", to: "alice@example.com", id: "3" },
        xml("body", {}, "archived message"),
        xml("archived", { xmlns: "urn:xmpp:mam:tmp", by: "example.com", id: "arch1" }),
        xml("stanza-id", { xmlns: "urn:xmpp:sid:0", by: "example.com", id: "sid1" }),
        xml("header", {}, "subject line"),
      ),
    );
    expect(message.archived?.id).toBe("arch1");
    expect(message.archived?.by.toString()).toBe("example.com@localhost");
    expect(message.stanzaId?.id).toBe("sid1");
    expect(message.header).toBe("subject line");
  });
});

describe("MessageClient logger", () => {
  it("logs debug output only when the debug option is set", () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    const { messageClient } = createClients();
    messageClient.logger.debug("silent");
    expect(debugSpy).not.toHaveBeenCalled();
    const mockClient = new MockClient();
    const debugClient = new MessageClient(mockClient as unknown as XmppClient, {
      debug: true,
    });
    debugClient.logger.debug("loud");
    expect(debugSpy).toHaveBeenCalledWith("loud");
    debugSpy.mockRestore();
  });
});

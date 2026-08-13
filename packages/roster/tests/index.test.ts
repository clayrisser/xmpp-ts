import Jid from "@xmpp-ts/jid";
import type { IqContext, XmppClient } from "@xmpp-ts/types";
import { JID } from "@xmpp/jid";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RosterClient, { RosterSubscription, type RosterItem } from "../src/index.js";

class MockClient extends EventEmitter {
  jid = new Jid("alice", "example.com", "desktop");
  requests: XmlElement[] = [];
  response: XmlElement = xml("iq", { type: "result" });
  calleeHandlers = new Map<string, (context: unknown) => unknown>();

  iqCallee = {
    set: (ns: string, name: string, handler: (context: unknown) => unknown) => {
      this.calleeHandlers.set(`set:${ns}:${name}`, handler);
    },
    get: (ns: string, name: string, handler: (context: unknown) => unknown) => {
      this.calleeHandlers.set(`get:${ns}:${name}`, handler);
    },
  };

  iqCaller = {
    request: async (element: XmlElement) => {
      this.requests.push(element);
      return this.response;
    },
  };
}

function createClients() {
  const mockClient = new MockClient();
  const rosterClient = new RosterClient(mockClient as unknown as XmppClient);
  return { mockClient, rosterClient };
}

function iqContext(from: JID | null, element: XmlElement, entity: MockClient): IqContext {
  return { entity, from, element } as unknown as IqContext;
}

describe("RosterClient.get", () => {
  let mockClient: MockClient;
  let rosterClient: RosterClient;

  beforeEach(() => {
    ({ mockClient, rosterClient } = createClients());
  });

  it("requests the roster with the correct query", async () => {
    await rosterClient.get();
    expect(mockClient.requests).toHaveLength(1);
    const request = mockClient.requests[0];
    expect(request.name).toBe("iq");
    expect(request.attrs.type).toBe("get");
    expect(request.getChild("query")?.attrs.xmlns).toBe("jabber:iq:roster");
  });

  it("passes the roster version when provided", async () => {
    await rosterClient.get("ver7");
    const query = mockClient.requests[0].getChild("query");
    expect(query?.attrs.ver).toBe("ver7");
  });

  it("parses roster items", async () => {
    mockClient.response = xml(
      "iq",
      { type: "result" },
      xml(
        "query",
        { xmlns: "jabber:iq:roster", ver: "v1" },
        xml(
          "item",
          {
            jid: "bob@example.com",
            name: "Bob",
            subscription: "both",
            ask: "subscribe",
            approved: "true",
          },
          xml("group", {}, "friends"),
          xml("group", {}, "work"),
        ),
        xml("item", { jid: "carol@example.com" }),
      ),
    );
    const roster = await rosterClient.get();
    expect(roster?.version).toBe("v1");
    expect(roster?.items).toHaveLength(2);
    const [bob, carol] = roster!.items;
    expect(bob.jid.toString()).toBe("bob@example.com");
    expect(bob.name).toBe("Bob");
    expect(bob.groups).toEqual(["friends", "work"]);
    expect(bob.ask).toBe(true);
    expect(bob.approved).toBe(true);
    expect(bob.subscription).toBe("both");
    expect(carol.name).toBe("");
    expect(carol.groups).toEqual([]);
    expect(carol.ask).toBe(false);
    expect(carol.subscription).toBe(RosterSubscription.NONE);
  });

  it("returns undefined for an empty result", async () => {
    const roster = await rosterClient.get();
    expect(roster).toBeUndefined();
  });
});

describe("RosterClient.set", () => {
  let mockClient: MockClient;
  let rosterClient: RosterClient;

  beforeEach(() => {
    ({ mockClient, rosterClient } = createClients());
  });

  it("adds a contact from a string jid", async () => {
    await rosterClient.set("bob@example.com");
    const item = mockClient.requests[0].getChild("query")?.getChild("item");
    expect(mockClient.requests[0].attrs.type).toBe("set");
    expect(item?.attrs.jid).toBe("bob@example.com");
  });

  it("adds a contact from a jid instance", async () => {
    await rosterClient.set(new Jid("bob@example.com"));
    const item = mockClient.requests[0].getChild("query")?.getChild("item");
    expect(item?.attrs.jid).toBe("bob@example.com");
  });

  it("adds a contact with name and groups", async () => {
    const options = {
      jid: "bob@example.com",
      name: "Bob",
      groups: ["friends", "work"],
    };
    await rosterClient.set(options);
    const item = mockClient.requests[0].getChild("query")?.getChild("item");
    expect(item?.attrs.name).toBe("Bob");
    expect(item?.getChildren("group").map((group) => group.text())).toEqual(["friends", "work"]);
    expect(options.groups).toEqual(["friends", "work"]);
  });

  it("removes a contact", async () => {
    await rosterClient.remove("bob@example.com");
    const item = mockClient.requests[0].getChild("query")?.getChild("item");
    expect(item?.attrs.jid).toBe("bob@example.com");
    expect(item?.attrs.subscription).toBe("remove");
  });
});

function queryElement(attrs: Record<string, string> = {}) {
  return xml(
    "query",
    { xmlns: "jabber:iq:roster", ver: "v2" },
    xml("item", { jid: "bob@example.com", subscription: "none", ...attrs }),
  );
}

describe("RosterClient.handleSetQuery", () => {
  let mockClient: MockClient;
  let rosterClient: RosterClient;

  beforeEach(() => {
    ({ mockClient, rosterClient } = createClients());
  });

  it("registers an iq callee handler for roster pushes", () => {
    expect(mockClient.calleeHandlers.has("set:jabber:iq:roster:query")).toBe(true);
  });

  it("accepts pushes without a from", () => {
    const listener = vi.fn();
    rosterClient.on("set", listener);
    const result = rosterClient.handleSetQuery(iqContext(null, queryElement(), mockClient));
    expect(result).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    const [{ item, version }] = listener.mock.calls[0];
    expect((item as RosterItem).jid.toString()).toBe("bob@example.com");
    expect(version).toBe("v2");
  });

  it("accepts pushes from the own bare jid", () => {
    const listener = vi.fn();
    rosterClient.on("set", listener);
    const result = rosterClient.handleSetQuery(
      iqContext(new JID("alice", "example.com"), queryElement(), mockClient),
    );
    expect(result).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("accepts pushes normalized to the bare server domain", () => {
    const listener = vi.fn();
    rosterClient.on("set", listener);
    const result = rosterClient.handleSetQuery(
      iqContext(new JID(null, "example.com"), queryElement(), mockClient),
    );
    expect(result).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("rejects spoofed pushes from other entities", () => {
    const listener = vi.fn();
    rosterClient.on("set", listener);
    const result = rosterClient.handleSetQuery(
      iqContext(new JID("mallory", "evil.example"), queryElement(), mockClient),
    );
    expect(result).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it("emits remove events for removal pushes", () => {
    const listener = vi.fn();
    rosterClient.on("remove", listener);
    const result = rosterClient.handleSetQuery(
      iqContext(null, queryElement({ subscription: "remove" }), mockClient),
    );
    expect(result).toBe(true);
    const [{ jid, version }] = listener.mock.calls[0];
    expect((jid as Jid).toString()).toBe("bob@example.com");
    expect(version).toBe("v2");
  });
});

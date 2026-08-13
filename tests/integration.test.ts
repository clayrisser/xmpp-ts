import Jid from "@xmpp-ts/jid";
import MessageClient, { type Message } from "@xmpp-ts/message";
import PresenceClient, { PresenceType, type Presence } from "@xmpp-ts/presence";
import RosterClient, { type RosterItem } from "@xmpp-ts/roster";
import VcardClient from "@xmpp-ts/vcard";
import { client, type Client } from "@xmpp/client";
import type { EventEmitter } from "node:events";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const service = process.env.XMPP_SERVICE ?? "xmpp://localhost:5222";
const domain = process.env.XMPP_DOMAIN ?? "localhost";

interface TestClient {
  xmpp: Client;
  message: MessageClient;
  presence: PresenceClient;
  roster: RosterClient;
  vcard: VcardClient;
}

async function connect(username: string, password: string): Promise<TestClient> {
  const xmpp = client({
    service,
    domain,
    resource: `${username}-test`,
    username,
    password,
  });
  // Attach protocol clients before the connection starts so no stanza is missed.
  const testClient: TestClient = {
    xmpp,
    message: new MessageClient(xmpp),
    presence: new PresenceClient(xmpp),
    roster: new RosterClient(xmpp),
    vcard: new VcardClient(xmpp),
  };
  xmpp.on("error", () => {
    // Prevent unhandled error events from crashing the test process; failed
    // operations already surface through rejected promises and timeouts.
  });
  await xmpp.start();
  return testClient;
}

function waitFor<TPayload>(
  emitter: EventEmitter,
  event: string,
  predicate: (payload: TPayload) => boolean,
  timeoutMs = 15000,
): Promise<TPayload> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      emitter.removeListener(event, listener);
      reject(new Error(`timed out waiting for ${event}`));
    }, timeoutMs);
    function listener(payload: TPayload) {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      emitter.removeListener(event, listener);
      resolve(payload);
    }
    emitter.on(event, listener);
  });
}

describe("xmpp-ts against a real xmpp server", () => {
  let alice: TestClient;
  let bob: TestClient;

  beforeAll(async () => {
    alice = await connect("alice", "alicepass");
    bob = await connect("bob", "bobpass");
  });

  afterAll(async () => {
    await alice?.xmpp.stop();
    await bob?.xmpp.stop();
  });

  it("connects and binds jids", () => {
    expect(alice.xmpp.jid?.bare().toString()).toBe(`alice@${domain}`);
    expect(bob.xmpp.jid?.bare().toString()).toBe(`bob@${domain}`);
  });

  it("manages the roster", async () => {
    // Fetching the roster marks this session as an interested resource;
    // servers only send roster pushes to interested resources (rfc6121
    // section 2.1.4).
    const initial = await alice.roster.get();
    expect(initial?.items ?? []).toEqual([]);

    // The server confirms roster changes with a push; receiving the push
    // also proves handleSetQuery accepts genuine server pushes.
    const push = waitFor<{ item: RosterItem; version: string }>(
      alice.roster,
      "set",
      ({ item }) => item?.jid.bare().toString() === `bob@${domain}`,
    );
    await alice.roster.set({
      jid: `bob@${domain}`,
      name: "Bob",
      groups: ["friends"],
    });
    const pushed = await push;
    expect(pushed.item.name).toBe("Bob");

    const roster = await alice.roster.get();
    const bobItem = roster?.items.find((item) => item.jid.bare().toString() === `bob@${domain}`);
    expect(bobItem).toBeDefined();
    expect(bobItem?.name).toBe("Bob");
    expect(bobItem?.groups).toEqual(["friends"]);

    const removed = waitFor<{ jid: Jid; version: string }>(
      alice.roster,
      "remove",
      ({ jid }) => jid.bare().toString() === `bob@${domain}`,
    );
    await alice.roster.remove(`bob@${domain}`);
    await removed;
    const rosterAfter = await alice.roster.get();
    expect(
      rosterAfter?.items.find((item) => item.jid.bare().toString() === `bob@${domain}`),
    ).toBeUndefined();
  });

  it("delivers messages end to end", async () => {
    await alice.presence.available();
    await bob.presence.available();

    const localEcho = waitFor<Message>(
      alice.message,
      "message",
      (message) => message.body === "hello bob",
    );
    const delivery = waitFor<Message>(
      bob.message,
      "message",
      (message) => message.body === "hello bob",
    );
    await alice.message.send({
      to: new Jid(`bob@${domain}`),
      body: "hello bob",
    });
    const echoed = await localEcho;
    expect(echoed.from.bare().toString()).toBe(`alice@${domain}`);
    const received = await delivery;
    expect(received.from.bare().toString()).toBe(`alice@${domain}`);
    expect(received.to.bare().toString()).toBe(`bob@${domain}`);
    expect(received.body).toBe("hello bob");
  });

  it("negotiates presence subscriptions", async () => {
    // Bob auto-accepts (defaultSubscribeResponse subscribed) and counter
    // subscribes; once mutual, the server relays bob's presence to alice.
    const subscribeSeenByBob = waitFor<Presence>(
      bob.presence,
      "subscribe",
      (presence) => presence.from.bare().toString() === `alice@${domain}`,
    );
    const bobBecomesVisible = waitFor<Presence>(
      alice.presence,
      "available",
      (presence) => presence.from.bare().toString() === `bob@${domain}`,
    );
    await alice.presence.send({
      to: new Jid(`bob@${domain}`),
      type: PresenceType.SUBSCRIBE,
    });
    await subscribeSeenByBob;
    const presence = await bobBecomesVisible;
    expect(presence.from.bare().toString()).toBe(`bob@${domain}`);
  });

  it("stores and retrieves vcards", async () => {
    await alice.vcard.set({
      fullName: "Alice Example",
      nickName: "alice",
    });
    const vcard = await alice.vcard.get();
    expect(vcard?.fullName).toBe("Alice Example");
    expect(vcard?.nickName).toBe("alice");
  });
});

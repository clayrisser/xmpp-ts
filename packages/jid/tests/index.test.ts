import { JID } from "@xmpp/jid";
import { describe, expect, it } from "vitest";
import Jid, { type JidObject } from "../src/index.js";

describe("@xmpp-ts/jid", () => {
  it("parses a bare jid string", () => {
    const jid = new Jid("alice@example.com");
    expect(jid.local).toBe("alice");
    expect(jid.domain).toBe("example.com");
    expect(jid.resource).toBe("");
    expect(jid.toString()).toBe("alice@example.com");
  });

  it("parses a full jid string", () => {
    const jid = new Jid("alice@example.com/mobile");
    expect(jid.local).toBe("alice");
    expect(jid.domain).toBe("example.com");
    expect(jid.resource).toBe("mobile");
    expect(jid.toString()).toBe("alice@example.com/mobile");
  });

  it("defaults the domain to localhost when the string has no domain", () => {
    const jid = new Jid("alice");
    expect(jid.local).toBe("alice");
    expect(jid.domain).toBe("localhost");
  });

  it("constructs from explicit parts", () => {
    const jid = new Jid("alice", "example.com", "desktop");
    expect(jid.toString()).toBe("alice@example.com/desktop");
  });

  it("constructs from another jid instance", () => {
    const original = new Jid("alice", "example.com", "desktop");
    const copy = new Jid(original);
    expect(copy.toString()).toBe("alice@example.com/desktop");
    expect(copy.equals(original)).toBe(true);
  });

  it("constructs from a plain jid object", () => {
    const jidObject: JidObject = {
      _local: "bob",
      _domain: "example.com",
      _resource: "web",
    };
    const jid = new Jid(jidObject);
    expect(jid.toString()).toBe("bob@example.com/web");
  });

  it("is an instance of the upstream JID class", () => {
    const jid = new Jid("alice@example.com");
    expect(jid).toBeInstanceOf(JID);
    expect(jid.bare().toString()).toBe("alice@example.com");
  });
});

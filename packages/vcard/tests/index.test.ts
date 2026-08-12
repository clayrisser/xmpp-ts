import type { IqContext, XmppClient } from "@xmpp-ts/types";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VcardClient, { type VCard } from "../src/index.js";

class MockClient extends EventEmitter {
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
  const vcardClient = new VcardClient(mockClient as unknown as XmppClient);
  return { mockClient, vcardClient };
}

function vCardFixture() {
  return xml(
    "vCard",
    { xmlns: "vcard-temp" },
    xml("BDAY", {}, "1990-05-04"),
    xml("FN", {}, "Bob Example"),
    xml("NICKNAME", {}, "bob"),
    xml("EMAIL", {}, "bob@example.com"),
    xml("TITLE", {}, "Engineer"),
    xml("ROLE", {}, "Builder"),
    xml("JABBERID", {}, "bob@example.com"),
    xml("PHOTO", {}, xml("EXTVAL", {}, "https://example.com/bob.png")),
    xml(
      "ADR",
      {},
      xml("CTRY", {}, "Freedonia"),
      xml("LOCALITY", {}, "Fredville"),
      xml("PCODE", {}, "78701"),
      xml("HOME", {}),
    ),
    xml("TEL", {}, xml("HOME", {}), xml("VOICE", {}), xml("NUMBER", {}, "+15125550100")),
  );
}

describe("VcardClient.get", () => {
  let mockClient: MockClient;
  let vcardClient: VcardClient;

  beforeEach(() => {
    ({ mockClient, vcardClient } = createClients());
  });

  it("requests the vcard", async () => {
    await vcardClient.get({ to: "bob@example.com" });
    const request = mockClient.requests[0];
    expect(request.attrs.type).toBe("get");
    expect(request.attrs.to).toBe("bob@example.com");
    expect(request.getChild("vCard")?.attrs.xmlns).toBe("vcard-temp");
  });

  it("parses a full vcard response", async () => {
    mockClient.response = xml("iq", { type: "result" }, vCardFixture());
    const vcard = await vcardClient.get({ to: "bob@example.com" });
    expect(vcard).toEqual({
      profileImage: "https://example.com/bob.png",
      birthday: "1990-05-04",
      fullName: "Bob Example",
      email: "bob@example.com",
      locality: "Fredville",
      country: "Freedonia",
      nickName: "bob",
      title: "Engineer",
      role: "Builder",
      phoneNumber: "+15125550100",
      jabberID: "bob@example.com",
      pincode: "78701",
    } satisfies VCard);
  });

  it("returns undefined for an empty result", async () => {
    const vcard = await vcardClient.get();
    expect(vcard).toBeUndefined();
  });
});

describe("VcardClient.set", () => {
  let mockClient: MockClient;
  let vcardClient: VcardClient;

  beforeEach(() => {
    ({ mockClient, vcardClient } = createClients());
  });

  it("sends only the provided fields", async () => {
    await vcardClient.set({ fullName: "Alice Example", nickName: "alice" });
    const request = mockClient.requests[0];
    const vCardElement = request.getChild("vCard");
    expect(request.attrs.type).toBe("set");
    expect(vCardElement?.attrs.xmlns).toBe("vcard-temp");
    expect(vCardElement?.getChildText("FN")).toBe("Alice Example");
    expect(vCardElement?.getChildText("NICKNAME")).toBe("alice");
    expect(vCardElement?.getChild("BDAY")).toBeUndefined();
    expect(vCardElement?.getChild("ADR")).toBeUndefined();
    expect(vCardElement?.getChild("TEL")).toBeUndefined();
    expect(vCardElement?.getChild("PHOTO")).toBeUndefined();
  });

  it("builds nested address, phone and photo elements", async () => {
    await vcardClient.set({
      image: "https://example.com/alice.png",
      country: "Freedonia",
      locality: "Fredville",
      pincode: 78701,
      number: "+15125550111",
    });
    const vCardElement = mockClient.requests[0].getChild("vCard");
    expect(vCardElement?.getChild("PHOTO")?.getChildText("EXTVAL")).toBe(
      "https://example.com/alice.png",
    );
    const address = vCardElement?.getChild("ADR");
    expect(address?.getChildText("CTRY")).toBe("Freedonia");
    expect(address?.getChildText("LOCALITY")).toBe("Fredville");
    expect(address?.getChildText("PCODE")).toBe("78701");
    expect(address?.getChild("HOME")).toBeDefined();
    expect(vCardElement?.getChild("TEL")?.getChildText("NUMBER")).toBe("+15125550111");
  });
});

describe("VcardClient incoming vcards", () => {
  it("registers an iq callee handler", () => {
    const { mockClient } = createClients();
    expect(mockClient.calleeHandlers.has("set:vcard-temp:vCard")).toBe(true);
  });

  it("emits a vcard event when a vcard iq arrives", () => {
    const { vcardClient } = createClients();
    const listener = vi.fn();
    vcardClient.on("vcard", listener);
    const result = vcardClient.parseVCard({
      element: vCardFixture(),
    } as unknown as IqContext);
    expect(result).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    const [vcard] = listener.mock.calls[0];
    expect((vcard as VCard).fullName).toBe("Bob Example");
  });
});

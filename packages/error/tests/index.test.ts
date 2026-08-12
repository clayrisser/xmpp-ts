import XmppJsError from "@xmpp/error";
import xml from "@xmpp/xml";
import { describe, expect, it } from "vitest";
import XmppError, { XmppErrorCode } from "../src/index.js";

describe("@xmpp-ts/error", () => {
  it("constructs an error with a condition", () => {
    const error = new XmppError(XmppErrorCode.ItemNotFound);
    expect(error.condition).toBe("item-not-found");
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(XmppJsError);
  });

  it("carries text and application element", () => {
    const application = xml("reason", { xmlns: "urn:example" });
    const error = new XmppError(XmppErrorCode.Forbidden, "not allowed to do that", application);
    expect(error.condition).toBe("forbidden");
    expect(error.text).toBe("not allowed to do that");
    expect(error.application).toBe(application);
    expect(error.message).toContain("forbidden");
  });

  it("exposes the rfc6120 defined conditions", () => {
    expect(XmppErrorCode.BadRequest).toBe("bad-request");
    expect(XmppErrorCode.ServiceUnavailable).toBe("service-unavailable");
    expect(Object.keys(XmppErrorCode)).toHaveLength(22);
  });
});

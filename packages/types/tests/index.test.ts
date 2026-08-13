import { describe, expect, it } from "vitest";
import { Deferred, EventEmitter, TimeoutError, delay, promise, timeout } from "../src/index.js";

describe("@xmpp-ts/types", () => {
  it("re-exports the @xmpp/events runtime", () => {
    expect(EventEmitter).toBeTypeOf("function");
    expect(TimeoutError).toBeTypeOf("function");
    expect(delay).toBeTypeOf("function");
    expect(promise).toBeTypeOf("function");
    expect(timeout).toBeTypeOf("function");
    expect(Deferred).toBeTypeOf("function");
  });

  it("provides a working EventEmitter", async () => {
    const emitter = new EventEmitter();
    const received = promise(emitter, "ping");
    emitter.emit("ping", "pong");
    await expect(received).resolves.toBe("pong");
  });
});

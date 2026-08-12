import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

function pkg(name: string) {
  return fileURLToPath(new URL(`./packages/${name}/src/index.ts`, import.meta.url));
}

export default defineConfig({
  resolve: {
    alias: {
      "@xmpp-ts/error": pkg("error"),
      "@xmpp-ts/jid": pkg("jid"),
      "@xmpp-ts/message": pkg("message"),
      "@xmpp-ts/presence": pkg("presence"),
      "@xmpp-ts/roster": pkg("roster"),
      "@xmpp-ts/types": pkg("types"),
      "@xmpp-ts/vcard": pkg("vcard"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30000,
    hookTimeout: 60000,
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**"],
      reporter: ["text", "lcov"],
    },
  },
});

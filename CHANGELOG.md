# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/en/1.0.0/)
and this project adheres to [Semantic Versioning](http://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-08-12

Revival release. Public apis are unchanged apart from the notes below.

### Changed

- **breaking:** packages are esm only and require node >= 20.10, following
  the xmpp.js 0.14 line (also esm only)
- **breaking:** peer dependencies moved from xmpp.js 0.11 to 0.14
- builds moved from babel + typescript 3.9 to plain tsc (typescript 7)
- tests moved from jest to vitest, with coverage emitted on every run
- lint/format moved from eslint + prettier to oxlint + oxfmt
- `@xmpp-ts/types` no longer ships ambient module declarations for xmpp.js
  (superseded by the official `@types/xmpp__*` packages); it still re-exports
  the `@xmpp/events` runtime and now provides shared type aliases
- repository moved to <https://gitlab.com/bitspur/misc/xmpp-ts>

### Fixed

- roster pushes sent by the server without a `from` attribute are accepted
  instead of rejected (rfc6121 section 2.1.6)
- presence and message stanzas without a `to` attribute (allowed by rfc6120
  section 8.1.1.1) no longer throw or get dropped
- message and presence debug loggers recursed infinitely when `debug` was
  enabled
- messages without an explicit `xmlns` attribute (tcp streams) are parsed
  instead of ignored
- multiple `<body/>` elements are joined with newlines instead of being
  mangled
- `VcardClient` now emits the documented `vcard` event and `set()` omits
  fields that were not provided instead of sending empty elements
- `RosterClient.set()` no longer mutates the caller's options object

### Added

- integration test suite that runs against a real prosody server via docker
  compose (connect, roster crud + pushes, message round-trip, presence
  subscriptions, vcards)
- unit tests for every package

## [0.0.1] - 2020-08-01

### Added

- Initial release

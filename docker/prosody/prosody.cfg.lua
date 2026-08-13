-- Throwaway prosody server for the xmpp-ts integration tests. Runs without
-- TLS and allows unencrypted plain auth so clients can connect over
-- localhost tcp with no certificates.
admins = {}

modules_enabled = {
	"roster",
	"saslauth",
	"disco",
	"ping",
	"time",
	"version",
	"vcard_legacy",
}

allow_registration = false
c2s_require_encryption = false
allow_unencrypted_plain_auth = true
authentication = "internal_hashed"
storage = "internal"

log = {
	{ levels = { min = "info" }, to = "console" },
}

VirtualHost("localhost")

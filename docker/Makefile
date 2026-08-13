.POSIX:
ROOTDIR ?= $(eval ROOTDIR := $(shell git rev-parse --show-toplevel))$(ROOTDIR)
include $(ROOTDIR)/make.mk

.DEFAULT_GOAL := up

.PHONY: up
up:
	@$(COMPOSE) up

# Waits for prosody to accept connections, then registers the integration
# test accounts (idempotent — re-registration of an existing user fails
# harmlessly).
.PHONY: up-d
up-d:
	@$(COMPOSE) up -d
	@i=0; while ! nc -z localhost 5222 >/dev/null 2>&1; do \
		i=$$((i+1)); [ $$i -le 120 ] || { echo "prosody did not become ready" >&2; exit 1; }; \
		sleep 0.5; \
	done
	@$(COMPOSE) exec prosody prosodyctl register alice localhost alicepass >/dev/null 2>&1 || true
	@$(COMPOSE) exec prosody prosodyctl register bob localhost bobpass >/dev/null 2>&1 || true

.PHONY: down
down:
	@$(COMPOSE) down --volumes --remove-orphans

.PHONY: logs
logs:
	@$(COMPOSE) logs -f

.PHONY: ps
ps:
	@$(COMPOSE) ps

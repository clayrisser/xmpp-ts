.POSIX:
export ROOTDIR ?= $(eval ROOTDIR := $(shell git rev-parse --show-toplevel))$(ROOTDIR)
include $(ROOTDIR)/make.mk

.DEFAULT_GOAL := build

ASDF_VERSION ?= v0.18.0
.PHONY: prepare prepare/asdf prepare/cloc
prepare: sudo
	@command -v asdf >/dev/null 2>&1 || $(MAKE) prepare/asdf
	@command -v cloc >/dev/null 2>&1 || $(MAKE) prepare/cloc
	@awk '!/^#/ && NF {print $$1}' .tool-versions | \
		while read t; do asdf plugin add "$$t" 2>/dev/null || true; done
	@rcfile=$$(mktemp); \
		{ asdf install 2>&1; echo $$? >$$rcfile; } | grep --line-buffered -v 'is already installed' || true; \
		rc=$$(cat $$rcfile); rm -f $$rcfile; exit $$rc
	@$(PNPM) install
prepare/asdf:
	@command -v brew >/dev/null 2>&1 && brew install asdf || { \
		o=$$(uname | tr A-Z a-z); a=$$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/'); \
		curl -fsSL "https://github.com/asdf-vm/asdf/releases/download/$(ASDF_VERSION)/asdf-$(ASDF_VERSION)-$$o-$$a.tar.gz" \
			| $(SUDO) tar -xz -C /usr/local/bin asdf; \
	}
prepare/cloc:
	@$(PKG_INSTALL) cloc

.PHONY: configure
configure:
	@for cmd in asdf node $(PNPM) docker $(CLOC); do \
		command -v $$cmd >/dev/null 2>&1 || { echo "$$cmd is missing, run \`make prepare\`"; exit 1; }; \
	done

.PHONY: deps ~deps
~deps: node_modules/.modules.yaml
node_modules/.modules.yaml: pnpm-lock.yaml $(shell $(GIT) ls-files | grep -E 'package\.json$$')
	@$(MAKE) deps
deps: FORCE
	@$(PNPM) install

.PHONY: build
build: configure ~deps
	@$(TURBO) run build

.PHONY: typecheck
typecheck: configure ~deps
	@$(TURBO) run typecheck

.PHONY: test
test: test/unit test/integration

.PHONY: test/unit
test/unit: configure ~deps
	@$(TURBO) run test/unit

# Integration tests run against a throwaway prosody server (docker compose).
# KEEP_STACK=1 leaves the server up for poking after the run.
.PHONY: test/integration
test/integration: configure ~deps
	@$(MAKE) -C docker up-d
	@rc=0; $(VITEST) run --config vitest.integration.config.ts --coverage || rc=$$?; \
		[ -n "$$KEEP_STACK" ] || $(MAKE) -C docker down; exit $$rc

.PHONY: format
format: configure ~deps
	@$(OXFMT) .

.PHONY: lint
lint: configure ~deps
	@$(OXFMT) --check .
	@$(OXLINT)

.PHONY: count
count: configure
	@$(CLOC) $$($(GIT) ls-files)

.PHONY: docker docker/%
docker: FORCE
	@$(MAKE) -C docker
docker/%: FORCE
	@$(MAKE) -C docker $*

.PHONY: clean
clean:
	@rm -rf .turbo coverage packages/*/.turbo packages/*/lib packages/*/coverage
	@rm -rf $(MAKEDIR)

.PHONY: purge
purge: clean
	@$(GIT) clean -fxd

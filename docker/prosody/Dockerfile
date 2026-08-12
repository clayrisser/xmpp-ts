FROM debian:bookworm-slim

RUN apt-get update \
	&& apt-get install -y --no-install-recommends prosody \
	&& rm -rf /var/lib/apt/lists/*

COPY prosody.cfg.lua /etc/prosody/prosody.cfg.lua

USER prosody
EXPOSE 5222
CMD ["prosody", "-F"]

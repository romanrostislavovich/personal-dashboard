# AmneziaWG for the dashboard's VPN: the userspace daemon (no kernel module — the server's
# kernel is newer than any ready one) and its `awg` tool. Built on the server by
# `docker compose --profile vpn build vpn` (deploy.sh does it). Pinned by commit, not only by
# tag: a tag can be moved, and this code holds the VPN's keys.
FROM golang:1.25.12-alpine3.23 AS daemon
# v3.1.20260828
ARG AWG_GO=b5928efb6ca19f0153958460c3d141f04abc5c2e
RUN apk add --no-cache git build-base && \
    git init -q /src && cd /src && \
    git fetch -q --depth 1 https://github.com/amnezia-vpn/amneziawg-go.git "$AWG_GO" && \
    git checkout -q FETCH_HEAD && test "$(git rev-parse HEAD)" = "$AWG_GO"
WORKDIR /src
RUN go mod download && go mod verify && \
    CGO_ENABLED=0 go build -trimpath -ldflags '-s -w' -o /amneziawg-go

FROM alpine:3.23 AS tools
# v3.1.20260812
ARG AWG_TOOLS=ee0f0a9aa34ff0a0da4b3433b9512781cfe02843
RUN apk add --no-cache git build-base linux-headers && \
    git init -q /src && cd /src && \
    git fetch -q --depth 1 https://github.com/amnezia-vpn/amneziawg-tools.git "$AWG_TOOLS" && \
    git checkout -q FETCH_HEAD && test "$(git rev-parse HEAD)" = "$AWG_TOOLS" && \
    make -C /src/src

# wgcf: registers a free Cloudflare WARP device once and prints its WireGuard keys — the exit
# for the sites Cloudflare keeps asking "are you a robot" from the server's address (VPN_WARP).
FROM golang:1.26.11-alpine3.23 AS wgcf
# v2.3.1
ARG WGCF=de6bba7147dc965a1b8e4de113a709750697ccea
RUN apk add --no-cache git && \
    git init -q /src && cd /src && \
    git fetch -q --depth 1 https://github.com/ViRb3/wgcf.git "$WGCF" && \
    git checkout -q FETCH_HEAD && test "$(git rev-parse HEAD)" = "$WGCF"
WORKDIR /src
RUN go mod download && go mod verify && \
    CGO_ENABLED=0 go build -trimpath -ldflags '-s -w' -o /wgcf

FROM alpine:3.23
# dnsmasq — the devices' DNS, which puts the addresses of the WARP sites into an ipset.
RUN apk add --no-cache bash iproute2 iptables ipset dnsmasq curl
COPY --from=daemon /amneziawg-go /usr/bin/amneziawg-go
COPY --from=tools /src/src/wg /usr/bin/awg
COPY --from=wgcf /wgcf /usr/bin/wgcf
COPY entrypoint.sh /entrypoint.sh
ENTRYPOINT ["bash", "/entrypoint.sh"]

#!/usr/bin/env bash
# The VPN container (see libs/modules/vpn): the dashboard writes the interface and its devices
# into /vpn/awg0.conf; this starts AmneziaWG with it, applies every change within 10 seconds
# and writes /vpn/status.tsv — a line per device, `publicKey endpoint handshake rx tx`, no keys
# but the public ones — which the dashboard reads every minute.
#
# With VPN_WARP=yes the sites of /vpn/warp-domains.txt (the dashboard writes it) leave through
# Cloudflare WARP instead of the server's own address: Cloudflare keeps asking a datacenter's
# address "are you a robot" and some sites (Preply) then never load. The devices' DNS is
# dnsmasq here; it puts the addresses of those sites into the ipset `warp`, and their packets
# are routed into warp0. With WARP down they go nowhere — never out of the server's address.
# Its state goes to /vpn/warp-status.tsv: `handshake rx tx exitIp error allTried` — the last is 1
# once every address and port of WARP_ENDPOINTS was tried and none answered (the dashboard tells
# the owner "WARP is down" only then).
set -euo pipefail

DIR=/vpn
CONF="$DIR/awg0.conf"
STATUS="$DIR/status.tsv"
IFACE=awg0
SUBNET=10.77.0.0/24
ADDRESS=10.77.0.1/24
# The devices' DNS (deviceConfig on the dashboard's side).
DNS_ADDRESS=10.77.0.1
# Small enough for any path, mobile networks included: 1280 inside + ~80 of AmneziaWG and UDP.
# With 1420 the packets were cut or lost on the way from Germany and the internet crawled.
MTU=1280
# TCP inside the tunnel: MTU minus 40 bytes of IP and TCP headers.
MSS=1240

WARP_DOMAINS="$DIR/warp-domains.txt"
WARP_STATUS="$DIR/warp-status.tsv"
# wgcf's account (the WARP device's keys) is kept here: registered once, not on every start.
WARP_DIR="$DIR/warp"
WARP_IFACE=warp0
WARP_TABLE=100
WARP_MARK=0x77
WARP_SET=warp
# The exit address is asked from Cloudflare this often (in rounds of 10 seconds).
TRACE_ROUNDS=60
# WARP answers on several addresses and ports, and one of them can go silent on the way: 2408
# did on 2026-12-02 for 10 hours while 500, 1701 and 4500 answered. With no handshake for
# WARP_SILENT_SECONDS the next one is tried, one a minute, round the list (the profile's first).
WARP_ENDPOINTS=(162.159.192.1:500 162.159.192.1:4500 162.159.192.1:1701
  162.159.193.10:2408 162.159.193.10:500 162.159.192.1:2408)
WARP_SILENT_SECONDS=180
WARP_TRY_ROUNDS=6

until [ -s "$CONF" ]; do
  echo "Waiting for $CONF: the dashboard writes it within a minute of its start"
  sleep 10
done

# The userspace daemon, in the foreground of its own; the container ends when it does.
amneziawg-go -f "$IFACE" &
daemon=$!
until ip link show "$IFACE" >/dev/null 2>&1; do sleep 0.2; done
awg setconf "$IFACE" "$CONF"
ip address add "$ADDRESS" dev "$IFACE"
ip link set mtu "$MTU" up dev "$IFACE"

# Devices reach the internet through this container's address; never the private networks
# around it — the dashboard's database, the host, the other containers.
iptables -t nat -A POSTROUTING -s "$SUBNET" -o eth0 -j MASQUERADE
for private in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16 100.64.0.0/10; do
  iptables -A FORWARD -i "$IFACE" -d "$private" -j DROP
done
# Sites are told to send TCP in pieces that fit the tunnel, both ways: a lost "too big" message
# on the way otherwise stalls a connection.
iptables -t mangle -A FORWARD -i "$IFACE" -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss "$MSS"
iptables -t mangle -A FORWARD -o "$IFACE" -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --set-mss "$MSS"
iptables -A FORWARD -i "$IFACE" -o eth0 -j ACCEPT
iptables -A FORWARD -i eth0 -o "$IFACE" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
iptables -P FORWARD DROP
# The devices' DNS is the one thing of the container that answers inside the tunnel. A device
# with an older config (DNS 1.1.1.1) is answered by it too: its plain DNS is turned here.
for proto in udp tcp; do
  iptables -A INPUT -i "$IFACE" -d "$DNS_ADDRESS" -p "$proto" --dport 53 -j ACCEPT
  iptables -t nat -A PREROUTING -i "$IFACE" -p "$proto" --dport 53 ! -d "$DNS_ADDRESS" \
    -j DNAT --to-destination "$DNS_ADDRESS:53"
done
iptables -A INPUT -i "$IFACE" -j DROP
echo "AmneziaWG is up on UDP $(awg show "$IFACE" listen-port)"

warp=no
warp_error=''
warp_address=''
warp_peer=''
warp_handshake=0
warp_endpoint=0
# The endpoints tried since WARP last answered.
warp_tried=0
if [ "${VPN_WARP:-}" = yes ]; then
  warp=yes
fi

# The WARP device: registered once (wgcf accepts Cloudflare's terms of WARP for it), its
# profile made again on every start; a failure leaves the VPN running and the WARP sites shut.
start_warp() {
  mkdir -p "$WARP_DIR" && chmod 700 "$WARP_DIR"
  cd "$WARP_DIR"
  if [ ! -s wgcf-account.toml ]; then
    wgcf register --accept-tos >/dev/null || { warp_error='WARP registration failed'; return 1; }
  fi
  wgcf generate >/dev/null 2>&1 || [ -s wgcf-profile.conf ] || {
    warp_error='WARP profile not made'
    return 1
  }
  local key peer endpoint
  key=$(awk -F' = ' '/^PrivateKey/ {print $2}' wgcf-profile.conf)
  peer=$(awk -F' = ' '/^PublicKey/ {print $2}' wgcf-profile.conf)
  endpoint=$(awk -F' = ' '/^Endpoint/ {print $2}' wgcf-profile.conf)
  # Only its IPv4: the server has no IPv6 inside the tunnel.
  warp_address=$(awk -F' = ' '/^Address/ {print $2}' wgcf-profile.conf |
    tr ',' '\n' | tr -d ' ' | grep -m1 -E '^[0-9.]+/[0-9]+$' | cut -d/ -f1)
  if [ -z "$key" ] || [ -z "$peer" ] || [ -z "$endpoint" ] || [ -z "$warp_address" ]; then
    warp_error='WARP profile unreadable'
    return 1
  fi
  cd /
  amneziawg-go -f "$WARP_IFACE" &
  until ip link show "$WARP_IFACE" >/dev/null 2>&1; do sleep 0.2; done
  # Plain WireGuard (no obfuscation lines): that is what WARP speaks.
  awg setconf "$WARP_IFACE" <(printf '%s\n' '[Interface]' "PrivateKey = $key" '' '[Peer]' \
    "PublicKey = $peer" 'AllowedIPs = 0.0.0.0/0' "Endpoint = $endpoint" \
    'PersistentKeepalive = 25')
  warp_peer=$peer
  WARP_ENDPOINTS=("$endpoint" "${WARP_ENDPOINTS[@]}")
  ip address add "$warp_address/32" dev "$WARP_IFACE"
  ip link set mtu "$MTU" up dev "$WARP_IFACE"
  ip route replace default dev "$WARP_IFACE" table "$WARP_TABLE"
  # Asking the exit address from WARP's own address goes through WARP too.
  ip rule add from "$warp_address" table "$WARP_TABLE"
  iptables -t nat -A POSTROUTING -s "$SUBNET" -o "$WARP_IFACE" -j MASQUERADE
  iptables -A FORWARD -i "$IFACE" -o "$WARP_IFACE" -j ACCEPT
  iptables -A FORWARD -i "$WARP_IFACE" -o "$IFACE" -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
  echo "WARP is set up for the sites of $WARP_DOMAINS"
}

if [ "$warp" = yes ]; then
  # The WARP sites are marked and routed by their own table before anything else is set up:
  # until WARP answers (or when it never does) that table holds only a blackhole.
  ipset create "$WARP_SET" hash:ip family inet -exist
  ip route add blackhole default table "$WARP_TABLE" metric 100
  ip rule add fwmark "$WARP_MARK" table "$WARP_TABLE"
  iptables -t mangle -A PREROUTING -i "$IFACE" -m set --match-set "$WARP_SET" dst \
    -j MARK --set-mark "$WARP_MARK"
  start_warp || echo "$warp_error: the WARP sites stay shut" >&2
fi

# The sites of the list, one per line as the dashboard checked them (a strange line is left out).
warp_domains() {
  [ "$warp" = yes ] && [ -f "$WARP_DOMAINS" ] &&
    grep -E '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$' "$WARP_DOMAINS" | paste -sd/ - || true
}

dns=''
start_dns() {
  local domains
  domains=$(warp_domains)
  {
    printf '%s\n' "listen-address=$DNS_ADDRESS" bind-interfaces no-resolv no-hosts \
      server=1.1.1.1 server=1.0.0.1 cache-size=1000
    # A name of the list and every name under it (static.preply.com too).
    [ -z "$domains" ] || echo "ipset=/$domains/$WARP_SET"
  } >/etc/dnsmasq.conf
  if [ -n "$dns" ]; then
    kill "$dns" 2>/dev/null && wait "$dns" 2>/dev/null || true
  fi
  # A site taken off the list leaves WARP at once; the others are put back by the next lookup.
  [ "$warp" != yes ] || ipset flush "$WARP_SET"
  dnsmasq --keep-in-foreground --conf-file=/etc/dnsmasq.conf &
  dns=$!
}
start_dns
domains_applied=$(md5sum <"$WARP_DOMAINS" 2>/dev/null || true)

# The WARP line of the status: its last handshake, bytes, the exit address and what failed.
exit_ip=''
round=0
write_warp_status() {
  if [ "$warp" != yes ]; then
    rm -f "$WARP_STATUS"
    return
  fi
  local rx=0 tx=0
  warp_handshake=0
  if [ -n "$warp_address" ]; then
    if [ $((round % TRACE_ROUNDS)) -eq 0 ]; then
      exit_ip=$(curl -s --max-time 8 --interface "$warp_address" \
        https://www.cloudflare.com/cdn-cgi/trace | awk -F= '/^ip=/ {print $2}' || true)
    fi
    read -r warp_handshake < <(awg show "$WARP_IFACE" latest-handshakes 2>/dev/null | awk '{print $2}') || true
    read -r rx tx < <(awg show "$WARP_IFACE" transfer 2>/dev/null | awk '{print $2, $3}') || true
  fi
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "${warp_handshake:-0}" "${rx:-0}" "${tx:-0}" "$exit_ip" \
    "$warp_error" "$((warp_tried >= ${#WARP_ENDPOINTS[@]} ? 1 : 0))" >"$WARP_STATUS.new"
  mv "$WARP_STATUS.new" "$WARP_STATUS"
}

# WARP silent for long (or never answered since the start): its next address and port.
next_warp_endpoint() {
  [ -n "$warp_peer" ] && [ "$round" -ge "$WARP_TRY_ROUNDS" ] &&
    [ $((round % WARP_TRY_ROUNDS)) -eq 0 ] || return 0
  if [ $(($(date +%s) - ${warp_handshake:-0})) -le "$WARP_SILENT_SECONDS" ]; then
    warp_tried=0
    return 0
  fi
  warp_tried=$((warp_tried + 1))
  warp_endpoint=$(((warp_endpoint + 1) % ${#WARP_ENDPOINTS[@]}))
  local endpoint=${WARP_ENDPOINTS[$warp_endpoint]}
  awg set "$WARP_IFACE" peer "$warp_peer" endpoint "$endpoint" &&
    echo "WARP silent, trying $endpoint" || true
}

applied=$(md5sum <"$CONF")
while kill -0 "$daemon" 2>/dev/null; do
  current=$(md5sum <"$CONF")
  if [ "$current" != "$applied" ]; then
    # Added and deleted devices, without dropping the connected ones.
    awg syncconf "$IFACE" "$CONF" && applied=$current && echo "Devices updated"
  fi
  domains_now=$(md5sum <"$WARP_DOMAINS" 2>/dev/null || true)
  if [ "$domains_now" != "$domains_applied" ] || ! kill -0 "$dns" 2>/dev/null; then
    start_dns && domains_applied=$domains_now && echo "DNS started, WARP sites: $(warp_domains)"
  fi
  awg show "$IFACE" dump |
    awk -F'\t' 'NR > 1 { print $1 "\t" $3 "\t" $5 "\t" $6 "\t" $7 }' >"$STATUS.new"
  mv "$STATUS.new" "$STATUS"
  write_warp_status
  next_warp_endpoint
  round=$((round + 1))
  sleep 10
done
echo "AmneziaWG stopped" >&2
exit 1

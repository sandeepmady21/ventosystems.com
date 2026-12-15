"""Verify the certificates served to visitors, independently of the Pages API."""

import errno
import json
import socket
import ssl
import sys
from datetime import datetime, timedelta, timezone

HOSTS = ("ventosystems.com", "www.ventosystems.com")
MIN_VALIDITY = timedelta(days=21)


def check_host(host, context, reported):
    try:
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    except OSError as error:
        return [f"{host} DNS lookup failed: {error}"]

    failures = []
    checked = 0
    for ip in sorted({addr[0] for *_, addr in addresses}):
        try:
            with socket.create_connection((ip, 443), timeout=8) as conn:
                with context.wrap_socket(conn, server_hostname=host) as tls:
                    cert = tls.getpeercert()
        except OSError as error:
            # Some runners have no IPv6 route even though DNS returns AAAA records.
            if ":" in ip and error.errno in (errno.ENETUNREACH, errno.EADDRNOTAVAIL):
                print(f"Skipping {ip} (no local IPv6 route)")
                continue
            failures.append(f"{host} ({ip}): {error}")
            continue

        checked += 1
        expiry = datetime.fromtimestamp(ssl.cert_time_to_seconds(cert["notAfter"]), timezone.utc)
        print(f"{host} ({ip}) serial {cert['serialNumber']} expires {expiry.isoformat()}")
        if reported and expiry.date().isoformat() != reported:
            failures.append(
                f"{host} ({ip}) serves expiry {expiry.date()} UTC, Pages reports {reported}. "
                "Recheck after propagation and contact GitHub Support if the mismatch persists."
            )
        if expiry - datetime.now(timezone.utc) <= MIN_VALIDITY:
            failures.append(f"{host} ({ip}) expires within 21 days on {expiry.date()} UTC")

    if not checked and not failures:
        failures.append(f"{host} had no usable addresses")
    return failures


def main():
    context = ssl.create_default_context()
    failures = []
    reported = None
    if len(sys.argv) > 1:
        try:
            with open(sys.argv[1], encoding="utf-8") as metadata:
                pages = json.load(metadata)
            certificate = pages.get("https_certificate") or {}
            reported = certificate.get("expires_at")
            if pages.get("cname") != HOSTS[0]:
                failures.append("Check the Pages custom domain and the CNAME file on main.")
            if not pages.get("https_enforced"):
                failures.append("Enable Enforce HTTPS in Pages once both hosts pass TLS verification.")
            if not reported or "error" in str(certificate.get("state", "")).lower():
                failures.append("Check Pages certificate provisioning, DNS and CAA records.")
            if not set(HOSTS).issubset(certificate.get("domains") or []):
                failures.append("Pages does not report coverage for both hostnames. Check DNS.")
        except (OSError, ValueError) as error:
            failures.append(f"Cannot read Pages metadata. Check pages:read and API status. {error}")
    for host in HOSTS:
        failures.extend(check_host(host, context, reported))
    for error in failures:
        print(f"::error::{error}")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())

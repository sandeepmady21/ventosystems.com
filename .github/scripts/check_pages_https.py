"""Verify the certificates served to visitors, independently of the Pages API."""

import errno
import socket
import ssl
from datetime import datetime, timedelta, timezone

HOSTS = ("ventosystems.com", "www.ventosystems.com")
MIN_VALIDITY = timedelta(days=14)


def check_host(host, context):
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
        if expiry - datetime.now(timezone.utc) <= MIN_VALIDITY:
            failures.append(f"{host} ({ip}) expires within 14 days on {expiry.date()} UTC")

    if not checked and not failures:
        failures.append(f"{host} had no usable addresses")
    return failures


def main():
    context = ssl.create_default_context()
    failures = []
    for host in HOSTS:
        failures.extend(check_host(host, context))
    for error in failures:
        print(f"::error::{error}")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())

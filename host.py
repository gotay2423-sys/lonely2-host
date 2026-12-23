#!/usr/bin/env python3
"""Minimal zero-dependency static HTTP server with caching disabled."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HOST = "0.0.0.0"
PORT = 8081


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()


def main() -> None:
    with ThreadingHTTPServer((HOST, PORT), NoCacheHandler) as server:
        print(f"Serving on http://{HOST}:{PORT}/ (no-cache)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

"""Tiny static dev server with caching turned off.

ES modules do not load from file://, and the stock `python -m http.server`
lets the browser cache modules, so edits appear not to apply. Use this instead:

    python serve.py <folder> [port]
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass


def main():
    folder = sys.argv[1] if len(sys.argv) > 1 else "."
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 4173
    server = ThreadingHTTPServer(("127.0.0.1", port), partial(NoCacheHandler, directory=folder))
    print(f"Serving {folder} at http://localhost:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()

"""Tiny static dev server with caching turned off.

ES modules do not load from file://, and the stock `python -m http.server`
lets the browser cache modules, so edits appear not to apply. Use this instead:

    python serve.py <folder> [port]

It also serves the check page (check.html, beside this file) at /__check:

    http://localhost:<port>/__check                    walk every step at four window sizes, list what is wrong
    http://localhost:<port>/__check?entry=deck.html    the same for a presentation
    http://localhost:<port>/__check?sheet              every step side by side, for one screenshot

Nothing is added to the project folder. A page asked for with `?__check` in
its address gets one small script put at the top of its <head>, which keeps a
list of errors for the check page to read.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

CHECK_PAGE = Path(__file__).resolve().parent / "check.html"

# Runs before anything else in a checked page: script errors, failed promises,
# console.error calls and files that did not load, kept in window.__checkLog.
ERROR_LOG = """<script>(function () {
  var log = window.__checkLog = [];
  function add(kind, text) { if (log.length < 60) log.push({ kind: kind, text: String(text).slice(0, 300) }); }
  addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) add('load', t.src || t.href);
    else if (!/^ResizeObserver loop/.test(e.message)) add('error', e.message + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : '')); // that one is a browser notice, not a fault
  }, true);
  addEventListener('unhandledrejection', function (e) { add('error', (e.reason && e.reason.message) || e.reason); });
  var was = console.error;
  console.error = function () { add('console', [].map.call(arguments, String).join(' ')); return was.apply(console, arguments); };
})();</script>"""


class NoCacheHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass

    def send_html(self, text):
        body = text.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path.rstrip("/") == "/__check":
            return self.send_html(CHECK_PAGE.read_text(encoding="utf-8"))
        if "__check" in url.query:
            page = Path(self.translate_path(self.path))
            if page.is_dir():
                page = page / "index.html"
            if page.suffix == ".html" and page.is_file():
                html = page.read_text(encoding="utf-8")
                at = html.lower().find("<head")
                at = html.find(">", at) + 1 if at >= 0 else 0
                return self.send_html(html[:at] + ERROR_LOG + html[at:])
        return super().do_GET()


class Server(ThreadingHTTPServer):
    request_queue_size = 64  # the check page loads the project in several frames at once
    daemon_threads = True


def main():
    folder = sys.argv[1] if len(sys.argv) > 1 else "."
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 4173
    server = Server(("127.0.0.1", port), partial(NoCacheHandler, directory=folder))
    print(f"Serving {folder} at http://localhost:{port}")
    print(f"Check it at  http://localhost:{port}/__check")
    server.serve_forever()


if __name__ == "__main__":
    main()

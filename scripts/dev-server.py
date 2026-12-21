#!/usr/bin/env python3
"""Serve ./web on http://localhost:8000 and send the same security headers as production (web/_headers),
so a Content-Security-Policy mistake shows up while you develop, not after you deploy."""
import http.server, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


def read_headers():
    out = []
    with open(os.path.join(ROOT, '_headers'), encoding='utf-8') as f:
        for line in f:
            if not line.strip():
                break  # only the first block (/*) applies to every file
            m = re.match(r'^\s+([A-Za-z-]+):\s*(.+)$', line.rstrip('\n'))
            if m:
                out.append((m.group(1), m.group(2)))
    return out


HEADERS = read_headers()


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        for k, v in HEADERS:
            self.send_header(k, v)
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    print(f'Growth Hub on http://localhost:{PORT} (security headers from web/_headers)')
    http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()

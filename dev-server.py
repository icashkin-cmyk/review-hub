"""Local preview server for the static Webdev project.

It serves the project root and maps the Webdev route manifest from
public/manus-routes.json to GET /manus-routes.json.
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "24992"))


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        pathname = urlsplit(path).path
        if pathname == "/manus-routes.json":
            return str(ROOT / "public" / "manus-routes.json")
        return super().translate_path(path)


if __name__ == "__main__":
    os.chdir(ROOT)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Preview server listening on http://127.0.0.1:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

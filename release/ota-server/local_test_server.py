# -*- coding: utf-8 -*-
"""星环疾驰 OTA 本地tests/自托管静态服务器（带 CORS）。
用法：python local_test_server.py [--dir site] [--port 8787]
访问 http://127.0.0.1:<port>/manifest.json 可看到版本清单。
如果部署到公网静态托管（GitHub Pages / 雨云静态站等），一般不需要本脚本，直接把 site 里文件上传即可。
"""
from pathlib import Path
import argparse
import http.server
import functools
import socketserver

HERE = Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def log_message(self, fmt, *args):
        print("[OTA]", self.address_string(), fmt % args, flush=True)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", default=str(HERE / "site"))
    ap.add_argument("--port", type=int, default=8787)
    ns = ap.parse_args()
    directory = Path(ns.dir).resolve()
    handler = functools.partial(Handler, directory=str(directory))
    with Server(("127.0.0.1", ns.port), handler) as httpd:
        print("OTA server:", directory, "http://127.0.0.1:%d/" % ns.port, flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    main()

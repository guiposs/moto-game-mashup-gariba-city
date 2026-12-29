#!/usr/bin/env python3
"""Servidor local do jogo: python3 tools/serve.py  ->  http://localhost:8123  (com "dist" no fim, serve a versão de publicar, na porta 8124)"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # o padrão (5) derruba conexões quando o navegador pede tudo junto


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # sempre confere se o arquivo mudou
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    dist = "dist" in sys.argv[1:]
    port = 8124 if dist else 8123  # portas diferentes: o navegador confundiria o cache das duas versões
    print(f"Moto Garibaldi em http://localhost:{port}")
    Server(("127.0.0.1", port), partial(Handler, directory=Path(__file__).resolve().parent.parent / ("dist" if dist else ""))).serve_forever()

#!/usr/bin/env python3
"""Servidor local do jogo: python3 tools/serve.py  ->  http://localhost:8123  (com "dist" no fim, serve a versão de publicar, na porta 8124)

Se a porta já estiver ocupada (outra janela do servidor aberta, talvez com outra cópia do jogo), usa a próxima livre e avisa. O endereço certo é sempre o que aparece aqui."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import socket
import sys


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # o padrão (5) derruba conexões quando o navegador pede tudo junto
    allow_reuse_address = os.name != "nt"  # no Windows isso deixaria dois servidores na mesma porta, e o navegador falaria com o mais antigo
    allow_reuse_port = False

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):  # só no Windows
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # nada fica guardado: arquivos de duas cópias do jogo não se misturam
        super().end_headers()

    def send_head(self):
        del self.headers["If-Modified-Since"]  # o que o navegador guardou antes pode ser de outra pasta: manda sempre o arquivo inteiro
        return super().send_head()

    def log_message(self, *a):
        pass


def main():
    dist = "dist" in sys.argv[1:]
    first = 8124 if dist else 8123  # portas diferentes: o navegador confundiria o cache das duas versões
    folder = Path(__file__).resolve().parent.parent / ("dist" if dist else "")
    for port in [first, *range(8125, 8145)]:
        try:
            server = Server(("127.0.0.1", port), partial(Handler, directory=folder))
        except OSError:
            continue
        if port != first:
            print(f"ATENÇÃO: a porta {first} já está em uso por outra janela do servidor. Feche a outra ou use o endereço abaixo.")
        print(f"Moto Garibaldi em http://localhost:{port}\nPasta: {folder}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        return
    sys.exit("Nenhuma porta livre entre 8123 e 8144.")


if __name__ == "__main__":
    main()

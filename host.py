import argparse
from http.server import HTTPServer, SimpleHTTPRequestHandler
from ssl import SSLContext, PROTOCOL_TLS_SERVER

parser = argparse.ArgumentParser(description="Lonely2 PS4 Exploit Host Server")
parser.add_argument("--http", action="store_true", help="Serve plain HTTP (avoids PS4 HTTPS->127.0.0.1 mixed-content block)")
parser.add_argument("--port", type=int, default=None, help="Port to bind (default: 8080 for --http, 443 for HTTPS)")
args = parser.parse_args()

port = args.port if args.port is not None else (8080 if args.http else 443)
httpd = HTTPServer(("0.0.0.0", port), SimpleHTTPRequestHandler)
if not args.http:
    context = SSLContext(PROTOCOL_TLS_SERVER)
    context.load_cert_chain("localhost.pem")
    httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
print(f"running {'HTTP' if args.http else 'HTTPS'} server on port {port} !!")
httpd.serve_forever()
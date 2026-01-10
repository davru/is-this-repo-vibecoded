from http.server import BaseHTTPRequestHandler
import sys
import os
import json
import urllib.parse

# Add backend directory to Python path
backend_path = os.path.join(os.path.dirname(__file__), '..', 'backend')
sys.path.insert(0, backend_path)

# Import the FastAPI app
from app.main import app

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self._handle_request()
    
    def do_POST(self):
        self._handle_request()
    
    def do_PUT(self):
        self._handle_request()
    
    def do_DELETE(self):
        self._handle_request()
    
    def do_PATCH(self):
        self._handle_request()
    
    def do_OPTIONS(self):
        self._handle_request()
    
    def _handle_request(self):
        """Handle all HTTP requests by converting to ASGI and calling FastAPI"""
        try:
            # Import ASGI tools
            import asyncio
            from starlette.requests import Request
            from starlette.responses import Response
            
            # Read request body if present
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length) if content_length > 0 else b''
            
            # Parse URL and strip /api prefix
            parsed_url = urllib.parse.urlparse(self.path)
            path = parsed_url.path
            
            # Strip /api prefix if present
            if path.startswith('/api'):
                path = path[4:] or '/'
            
            query_string = parsed_url.query.encode('latin-1')
            
            # Convert headers to dict
            headers = {}
            for key, value in self.headers.items():
                headers[key.lower()] = value
            
            # Create ASGI scope
            scope = {
                'type': 'http',
                'asgi': {'version': '3.0'},
                'http_version': '1.1',
                'method': self.command,
                'scheme': 'https',
                'path': path,
                'query_string': query_string,
                'headers': [(k.encode(), v.encode()) for k, v in headers.items()],
                'server': ('vercel', 443),
                'client': (self.client_address[0], self.client_address[1]),
            }
            
            # Create async receive callable
            async def receive():
                return {
                    'type': 'http.request',
                    'body': body,
                    'more_body': False,
                }
            
            # Response holder
            response_data = {
                'status': 200,
                'headers': [],
                'body': b''
            }
            
            # Create async send callable
            async def send(message):
                if message['type'] == 'http.response.start':
                    response_data['status'] = message['status']
                    response_data['headers'] = message.get('headers', [])
                elif message['type'] == 'http.response.body':
                    response_data['body'] += message.get('body', b'')
            
            # Call FastAPI app
            async def run_app():
                await app(scope, receive, send)
            
            # Run the async app
            asyncio.run(run_app())
            
            # Send HTTP response
            self.send_response(response_data['status'])
            
            # Send headers
            for header_name, header_value in response_data['headers']:
                self.send_header(
                    header_name.decode('latin-1'),
                    header_value.decode('latin-1')
                )
            
            self.end_headers()
            
            # Send body
            self.wfile.write(response_data['body'])
            
        except Exception as e:
            # Error handling
            import traceback
            error_details = traceback.format_exc()
            
            self.send_response(500)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            error_response = {
                'detail': f'Internal server error: {str(e)}',
                'traceback': error_details
            }
            self.wfile.write(json.dumps(error_response).encode())

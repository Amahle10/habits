from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sqlite3,json,os
ROOT=Path(__file__).resolve().parents[1]
DB=ROOT/'backend'/'become.db'
with sqlite3.connect(DB) as c:c.execute('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, data TEXT NOT NULL)')
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'web'),**kw)
 def do_GET(self):
  if self.path=='/api/state':
   with sqlite3.connect(DB) as c:r=c.execute('SELECT data FROM state WHERE id=1').fetchone()
   self.reply(r[0] if r else 'null');return
  super().do_GET()
 def do_PUT(self):
  if self.path!='/api/state':self.send_error(404);return
  try:
   n=int(self.headers.get('Content-Length',0));assert 0<n<2000000
   data=json.loads(self.rfile.read(n));assert isinstance(data,dict) and isinstance(data.get('goals'),list)
   with sqlite3.connect(DB) as c:c.execute('INSERT OR REPLACE INTO state VALUES (1,?)',(json.dumps(data),))
   self.reply('{"ok":true}')
  except Exception:self.send_error(400)
 def reply(self,s):
  b=s.encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
if __name__=='__main__':ThreadingHTTPServer((os.getenv('HOST','127.0.0.1'),int(os.getenv('PORT','8000'))),Handler).serve_forever()

const http = require('http');
http.get('http://localhost:3001/api/health', r => {
  let d = '';
  r.on('data', c => d += c);
  r.on('end', () => console.log(d));
}).on('error', e => console.log('Error:', e.message));
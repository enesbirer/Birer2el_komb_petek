const http = require('http');

const data = JSON.stringify({
  title: 'Test Product',
  category: 'kombi'
});

const options = {
  hostname: 'localhost',
  port: 8000,
  path: '/api/products',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, res => {
  console.log(`Status Code: ${res.statusCode}`);
  
  res.on('data', chunk => {
    console.log(`Response: ${chunk}`);
  });
  
  res.on('end', () => {
    console.log('Request completed');
  });
});

req.on('error', error => {
  console.error('Error:', error);
});

req.write(data);
req.end();
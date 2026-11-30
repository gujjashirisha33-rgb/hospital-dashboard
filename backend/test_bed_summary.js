const http = require('http');
const jwt = require('jsonwebtoken');

// Create a mock token for Yashoda admin
const token = jwt.sign({
  id: 4,
  email: 'admin@yashoda.com',
  role: 'Admin',
  hospital_id: 3,
  hospital_name: 'Yashoda Hospital'
}, 'NandhinisiriNasreen');

const postData = JSON.stringify({});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/beds/summary',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log(`Status: ${res.statusCode}\n`);
    try {
      const json = JSON.parse(data);
      console.log(JSON.stringify(json, null, 2));
    } catch {
      console.log(data);
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem: ${e.message}`);
});

req.end();

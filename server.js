// KaamSetu Prayagraj — Admin Panel server (halka setup: Express static, koi build nahi)
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5174;

app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => {
  console.log('==================================================');
  console.log(' KaamSetu Admin Panel chal raha hai');
  console.log(' Browser mein kholo: http://localhost:' + PORT);
  console.log(' Login: admin@kaamsetu.in / admin123');
  console.log(' Backend API: http://localhost:4100 (alag se chalao)');
  console.log(' Band karne ke liye Ctrl+C');
  console.log('==================================================');
});

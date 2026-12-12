const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

let bakiye = 0;
let islemler = [];
let bagliPaneller = [];

app.get('/canli-akis', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  res.write(`data: ${JSON.stringify({ bakiye, islemler })}\n\n`);

  bagliPaneller.push(res);
  req.on('close', () => {
    bagliPaneller = bagliPaneller.filter(client => client !== res);
  });
});

app.post('/bildirim-al', (req, res) => {
  const { baslik, tutar, tip } = req.body;
  const miktar = Number(tutar) || 0;

  if (tip === 'gider') {
    bakiye -= miktar;
  } else {
    bakiye += miktar;
  }

  const yeniIslem = {
    id: Date.now(),
    baslik: baslik || 'Yeni Bildirim',
    tutar: miktar,
    tip: tip || 'gelir',
    saat: new Date().toLocaleTimeString('tr-TR')
  };

  islemler.unshift(yeniIslem);
  if (islemler.length > 20) islemler.pop();

  bagliPaneller.forEach(client => {
    client.write(`data: ${JSON.stringify({ bakiye, islemler })}\n\n`);
  });

  res.status(200).json({ durum: 'Bildirim panele iletildi', veri: yeniIslem });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Sunucu ${PORT} portunda çalışıyor`));


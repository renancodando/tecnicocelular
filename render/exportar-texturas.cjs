// RNCWEB · roda texturas.html no Chromium e grava os PNG que o Blender consome
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:8765/render/texturas.html');
  const dados = await p.evaluate(() => window.exportar());
  for (const [nome, url] of Object.entries(dados)) fs.writeFileSync(path.join(__dirname, 'texturas', `${nome}.png`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(dados).join(', '));
  await b.close();
})();

import fs from 'node:fs';
const seed=JSON.parse(fs.readFileSync('ddanjit_codex_pack/seed/activities.json','utf8'));const evidence=JSON.parse(fs.readFileSync('src/evidence.json','utf8'));
const assets=['trees','sky','street','objects','senses','tea','paper','space','nature','city','music','language','fabric','shadow','balance','kitchen','threshold','workshop'];const ids=new Set(),titles=new Set();
for(const a of seed){if(ids.has(a.id)||titles.has(a.title))throw Error(`중복 콘텐츠: ${a.id}`);ids.add(a.id);titles.add(a.title);if(!['mission','imagine'].includes(a.group)||!['any','indoor','outdoor'].includes(a.environment)||!assets.includes(a.localAssetId)||!['mission-card','imagine-card'].includes(a.rendererKey)||!a.evidenceIds.length||!a.evidenceIds.every(id=>evidence.some(e=>e.id===id)))throw Error(`잘못된 콘텐츠: ${a.id}`);if(/치료|보장|인증|자해|자살|죽음|후회|연애/.test(a.title))throw Error(`안전 검토 필요: ${a.id}`);}
for(const asset of [...assets,'glass-window','glass-rain','quiet-dusk','quiet-cloudsea','play-island','play-puzzle'])if(!fs.existsSync('public/art/'+asset+'.webp'))throw Error(`삽화 누락: ${asset}`);
for(const f of ['icon-192.png','icon-512.png','maskable-512.png'])if(!fs.existsSync('public/icons/'+f))throw Error(`아이콘 누락: ${f}`);
console.log(`Validated ${seed.length} unique cards, ${evidence.length} sources and PWA icons.`);

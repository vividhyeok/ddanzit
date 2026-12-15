import fs from 'node:fs';
fs.mkdirSync('public/icons',{recursive:true});fs.mkdirSync('public/evidence',{recursive:true});
const spec=fs.readFileSync('ddanjit_codex_pack/specs/05_EVIDENCE.md','utf8');
const evidence=spec.split('\n').filter(line=>/^\| R\d/.test(line)).map(line=>{const cells=line.split('|').map(s=>s.trim());const url=cells[2].match(/https:\/\/[^\s)]+/)[0];return {id:cells[1],name:cells[2].split(' https:')[0],url,description:cells[3]};});
fs.writeFileSync('src/evidence.json',JSON.stringify(evidence,null,2));
const icon='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#f5f3ed"/><circle cx="256" cy="256" r="160" fill="#aac0a5"/><path d="M157 288Q208 173 285 162Q299 251 226 296" fill="#3e6959"/><path d="M184 326Q213 255 271 188" fill="none" stroke="#f5f3ed" stroke-width="9" stroke-linecap="round"/><circle cx="335" cy="328" r="17" fill="#3e6959"/></svg>';
fs.writeFileSync('public/icons/icon.svg',icon);
fs.writeFileSync('public/manifest.webmanifest',JSON.stringify({name:'딴짓.',short_name:'딴짓.',lang:'ko',start_url:'./',scope:'./',display:'standalone',background_color:'#f5f3ed',theme_color:'#f5f3ed',description:'손끝으로 잠깐, 딴짓.',icons:[{src:'icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},null,2));
// Preserve complete installed runtime license texts, not just links.
let notice='# 오픈소스 라이선스\n\n그림·Canvas 시뮬레이션·합성음은 이 프로젝트에서 직접 제작했습니다. 외부 폰트나 이미지, 시뮬레이션 코드를 복제하지 않았습니다.\n\n';
for(const name of ['react','react-dom','scheduler']){const pkg=JSON.parse(fs.readFileSync(`node_modules/${name}/package.json`));const license=fs.readFileSync(`node_modules/${name}/LICENSE`,'utf8');notice+=`## ${name}@${pkg.version}\nhttps://www.npmjs.com/package/${name}\n\n${license}\n\n`;}
notice+='빌드 도구: Vite (MIT), @vitejs/plugin-react (MIT), TypeScript (Apache-2.0), Vitest (MIT), Playwright (Apache-2.0). 정확한 버전은 package-lock.json에 고정되어 있으며 원문 고지는 node_modules 각 패키지의 LICENSE 파일에 있습니다. 빌드 도구 자체는 앱 런타임에 포함하지 않습니다.\n';
fs.writeFileSync('THIRD_PARTY_NOTICES.md',notice);fs.copyFileSync('THIRD_PARTY_NOTICES.md','public/THIRD_PARTY_NOTICES.md');
console.log(`Prepared ${evidence.length} evidence sources and runtime license notices.`);

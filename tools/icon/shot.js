const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();
for(const [svg,out,w,h] of [['desk.svg','title-art.png',1080,540],['logo.svg','logo-terminal.png',512,512]]){
const p=await b.newPage({viewport:{width:w,height:h}});
fs.writeFileSync('page2.html',`<html><head><style>@font-face{font-family:M;src:url(file:///home/claude/rush/assets/fonts/IBMPlexMono-Bold.ttf)}@font-face{font-family:B;src:url(file:///home/claude/rush/assets/fonts/BarlowCondensed-Bold.ttf)}html,body{margin:0;background:transparent}</style></head><body>${fs.readFileSync(svg,'utf8')}</body></html>`);
await p.goto('file://'+process.cwd()+'/page2.html');await p.waitForTimeout(400);
await p.screenshot({path:out,omitBackground:true,clip:{x:0,y:0,width:w,height:h}});await p.close();}
await b.close();})();

const {chromium}=require('playwright');const {execSync}=require('child_process');
(async()=>{const b=await chromium.launch();
const jobs=JSON.parse(process.argv[2]);
for(const j of jobs){const p=await b.newPage({viewport:{width:j.size,height:j.size}});
const svg=execSync(`python3 -c "import sys;sys.path.insert(0,'.');import art;print(art.svg(${j.scale},${j.bg?'True':'False'},${j.size}))"`).toString();
require('fs').writeFileSync('page.html',`<html><head><style>@font-face{font-family:M;src:url(file:///home/claude/rush/assets/fonts/IBMPlexMono-Bold.ttf)}html,body{margin:0;background:transparent}</style></head><body>${svg}</body></html>`);await p.goto('file://'+process.cwd()+'/page.html');
await p.waitForTimeout(300);await p.screenshot({path:j.out,omitBackground:!j.bg,clip:{x:0,y:0,width:j.size,height:j.size}});await p.close();}
await b.close();})();

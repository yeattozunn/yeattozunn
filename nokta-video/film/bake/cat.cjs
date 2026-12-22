// kedi sahnesini ışın yürüterek çizer: node cat.cjs [test]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const D=path.join(__dirname,'../data');
(async()=>{const J=process.argv[2]==='test'?[['/tmp/claude-0/s/060195673537/scratchpad/cat_t.png',960,540,[0,0,1.62,1]]]:[
 [D+'/cat_16x9.png',1920,1080,[0,0,1.62,1]],[D+'/cat_9x16.png',1080,1920,[0,0,1.62,1]],
 ...[[1,.5,1.62,1],[.6,-.5,1.5,-1],[0,.9,-1.5,-1],[1,-.9,1.7,1],[.3,1.4,1.5,1],[0,.35,1.2,-1]].flatMap((v,i)=>[[D+`/var${i}_16x9.png`,240,136,v],[D+`/var${i}_9x16.png`,136,240,v]])];
 await Promise.all([0,1,2,3].map(async k=>{const b=await chromium.launch();const p=await b.newPage();p.setDefaultTimeout(600000);await p.goto('file://'+__dirname+'/cat.html');for(let i=k;i<J.length;i+=4){const[f,w,h,v]=J[i];const t=Date.now();fs.writeFileSync(f,Buffer.from(await p.evaluate(a=>go(...a),[w,h,v]),'base64'));console.log(path.basename(f),Date.now()-t,'ms');}await b.close()}))})()

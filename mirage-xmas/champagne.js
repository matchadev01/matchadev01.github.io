// 香檳塔小遊戲：倒香檳、疊香檳塔、香檳 call 三種玩法（試玩用，先全部放進來比較）
(()=>{
const W=960,H=640;
const FONT='"MirageRound","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif';
const wrap=document.getElementById('cg'),cv=document.getElementById('cgcv'),ctx0=cv.getContext('2d');
let ctx=ctx0; // 畫選單插圖時會暫時換成別張畫布
const menu=document.getElementById('cgmenu'),again=document.getElementById('cgagain'),swap=document.getElementById('cgswap');
const BEST_KEY='mirage_xmas_champagne_best_v1';
let best={};try{best=JSON.parse(localStorage.getItem(BEST_KEY)||'{}')||{}}catch(e){best={}}
const saveBest=()=>{try{localStorage.setItem(BEST_KEY,JSON.stringify(best))}catch(e){}};

// ---------- 共用 ----------
const rnd=(a,b)=>a+Math.random()*(b-a);
// 舞台背景：紅布幕、燈泡、地板。每張畫布尺寸只畫一次，之後直接貼上
let bgCv=null;
function paintBg(c){
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2a0f3a');g.addColorStop(.6,'#5a1c58');g.addColorStop(1,'#3a123f');c.fillStyle=g;c.fillRect(0,0,W,H);
  // 斜的燈光，跟看板同一個角度
  c.save();c.transform(1,0,-.123,1,40,0);for(const[x,w,a]of[[180,120,.07],[330,40,.05],[470,170,.08],[690,50,.05],[790,110,.07]]){g=c.createLinearGradient(0,0,0,570);g.addColorStop(0,`rgba(255,190,225,${a*1.7})`);g.addColorStop(1,'rgba(255,190,225,0)');c.fillStyle=g;c.fillRect(x,0,w,570)}c.restore();
  // 地板
  g=c.createLinearGradient(0,570,0,H);g.addColorStop(0,'#7a2a6a');g.addColorStop(1,'#35102f');c.fillStyle=g;c.fillRect(0,570,W,H-570);
  c.strokeStyle='rgba(20,0,30,.35)';c.lineWidth=2;for(let i=-9;i<=9;i++){c.beginPath();c.moveTo(W/2+i*58,574);c.lineTo(W/2+i*88,H);c.stroke()}
  c.fillStyle='#e2b04a';c.fillRect(0,568,W,5);c.fillStyle='#8a5a1c';c.fillRect(0,573,W,3);
  // 兩側布幕
  for(const m of[1,-1]){c.save();if(m<0){c.translate(W,0);c.scale(-1,1)}
    for(let i=0;i<4;i++){const x=i*21,b=x+21;g=c.createLinearGradient(x,0,b,0);g.addColorStop(0,'#5e0f2a');g.addColorStop(.45,'#b4284a');g.addColorStop(1,'#6b1230');c.fillStyle=g;
      c.beginPath();c.moveTo(x,0);c.lineTo(b,0);c.quadraticCurveTo(b*.96,300,b*.7,430);c.quadraticCurveTo(b*.9,520,b*.84,590);c.lineTo(x*.84,590);c.quadraticCurveTo(x*.9,520,x*.7,430);c.quadraticCurveTo(x*.96,300,x,0);c.fill()}
    c.fillStyle='#e2b04a';c.beginPath();c.roundRect?c.roundRect(-6,422,68,14,7):c.rect(-6,422,68,14);c.fill();c.restore()}
  // 上緣：波浪布幔和燈泡
  const n=12,sw=W/n;for(let i=0;i<n;i++){g=c.createLinearGradient(i*sw,0,(i+1)*sw,0);g.addColorStop(0,'#7a1533');g.addColorStop(.5,'#c9304f');g.addColorStop(1,'#7a1533');c.fillStyle=g;c.beginPath();c.moveTo(i*sw,0);c.lineTo((i+1)*sw,0);c.lineTo((i+1)*sw,10);c.quadraticCurveTo((i+.5)*sw,40,i*sw,10);c.fill();
    c.strokeStyle='#e2b04a';c.lineWidth=3;c.beginPath();c.moveTo(i*sw,10);c.quadraticCurveTo((i+.5)*sw,40,(i+1)*sw,10);c.stroke()}
  for(let i=0;i<=n;i++)for(const[x,y]of[[i*sw,13],[(i+.5)*sw,28]]){g=c.createRadialGradient(x,y,1,x,y,13);g.addColorStop(0,'#fff');g.addColorStop(.28,'#ffe9a8');g.addColorStop(.5,'rgba(255,220,130,.4)');g.addColorStop(1,'rgba(255,220,130,0)');c.fillStyle=g;c.fillRect(x-13,y-13,26,26)}
}
function bg(dark){
  if(!bgCv||bgCv.width!==cv.width){bgCv=document.createElement('canvas');bgCv.width=cv.width;bgCv.height=cv.height;const c=bgCv.getContext('2d');c.setTransform(cv.width/W,0,0,cv.height/H,0,0);paintBg(c)}
  ctx.drawImage(bgCv,0,0,W,H);
  if(dark){ctx.fillStyle=`rgba(5,0,10,${dark})`;ctx.fillRect(0,0,W,H)}
}
// 香檳杯：x 是中心，y 是杯腳底部，lv 是酒量 0 到 1
function coupe(x,y,s,lv,o={}){
  const bw=34*s,bh=24*s,st=28*s,top=y-st-bh,bot=y-st;
  const bowl=()=>{ctx.beginPath();ctx.moveTo(x-bw,top);ctx.quadraticCurveTo(x-bw*.92,bot,x,bot);ctx.quadraticCurveTo(x+bw*.92,bot,x+bw,top);ctx.closePath()};
  ctx.save();
  // 杯腳、杯柄
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=Math.max(1.5,2.2*s);
  ctx.beginPath();ctx.moveTo(x,bot);ctx.lineTo(x,y-2*s);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(x,y-2*s,15*s,3.6*s,0,0,7);ctx.fill();ctx.stroke();
  // 杯身
  bowl();ctx.fillStyle=o.tint||'rgba(255,255,255,.12)';ctx.fill();
  if(lv>0){ctx.save();bowl();ctx.clip();
    const sy=bot-Math.min(1,lv)*bh;
    const g=ctx.createLinearGradient(0,sy,0,bot);g.addColorStop(0,o.liq2||'#fff1b0');g.addColorStop(1,o.liq||'#f0b93a');
    ctx.fillStyle=g;ctx.fillRect(x-bw,sy,bw*2,bot-sy+1);
    ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(x-bw,sy,bw*2,Math.max(1.5,2.2*s));
    ctx.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<3;i++){const bx=x+((i*17+Math.floor(performance.now()/90))%Math.max(4,bw*1.2))-bw*.6;ctx.fillRect(bx,sy+(bot-sy)*.5+i*2*s,1.6*s,1.6*s)}
    ctx.restore()}
  bowl();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.stroke();
  ctx.beginPath();ctx.ellipse(x,top,bw,3.5*s,0,0,7);ctx.strokeStyle='rgba(255,255,255,.9)';ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x-bw*.65,top+4*s,3*s,6*s);
  if(o.band){ // 金線：目標酒量
    const y1=bot-o.band[0]*bh,y2=bot-o.band[1]*bh;
    ctx.save();bowl();ctx.clip();ctx.fillStyle='rgba(255,220,90,.22)';ctx.fillRect(x-bw,y2,bw*2,y1-y2);ctx.restore();
    ctx.setLineDash([4*s,3*s]);ctx.strokeStyle='#ffd25a';ctx.lineWidth=1.6*s;
    const yy=bot-((o.band[0]+o.band[1])/2)*bh;ctx.beginPath();ctx.moveTo(x-bw*1.08,yy);ctx.lineTo(x+bw*1.08,yy);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.restore();
  return{top,bot,bw};
}
function text(t,x,y,size,color,align='center',stroke){
  ctx.font=`${size}px ${FONT}`;ctx.textAlign=align;ctx.textBaseline='middle';
  if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle='rgba(40,8,40,.85)';ctx.lineJoin='round';ctx.strokeText(t,x,y)}
  ctx.fillStyle=color;ctx.fillText(t,x,y);
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,r):ctx.rect(x,y,w,h)}
const NAME_COLOR={'牡丹':'#ffcf6a','蓮':'#9cc7ff','真央':'#ff9cc8','全員':'#fff3c4','':'#fff'};
// 斜的色塊，角度跟看板一樣
function slab(x,y,w,h,fill){const k=h*.123/2;ctx.beginPath();ctx.moveTo(x+k,y);ctx.lineTo(x+w+k,y);ctx.lineTo(x+w-k,y+h);ctx.lineTo(x-k,y+h);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}}
// 白邊貼紙字
function sticker(t,x,y,size,fill){ctx.font=`${size}px ${FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.strokeStyle='rgba(29,10,38,.55)';ctx.lineWidth=size*.34;ctx.strokeText(t,x,y+size*.04);ctx.strokeStyle='#fff';ctx.lineWidth=size*.24;ctx.strokeText(t,x,y);ctx.fillStyle=fill;ctx.fillText(t,x,y)}
// 左上角的資訊牌
function hud(rows){ctx.save();const w=Math.max(...rows.map(r=>(ctx.font=`${r[1]}px ${FONT}`,ctx.measureText(r[0]).width)))+44,h=rows.reduce((s,r)=>s+r[1]*1.5,0)+16;slab(24,14,w,h,'rgba(29,10,38,.88)');
  let y=22;for(const r of rows){y+=r[1]*.75;text(r[0],46,y,r[1],r[2],'left');y+=r[1]*.75}ctx.restore()}
// 說話的人的配色和頭像
const WHO={'牡丹':['botan','#c62f4c','#7d1530','#5c0d22'],'蓮':['ren','#7f9be0','#3a4fa0','#232f70'],'真央':['mao','#ff9dc6','#ee5597','#96205b'],'全員':[null,'#2f8f6b','#14523f','#0c3a2c']};
function wrapText(line,size,max){ctx.font=`${size}px ${FONT}`;const out=[];let s='';for(const ch of line){if(ctx.measureText(s+ch).width>max&&!'，。！？、」…'.includes(ch)){out.push(s);s=''}s+=ch}out.push(s);return out}
let lastTalk='';
function talk(name,line,hint){
  if(name+line!==lastTalk){lastTalk=name+line;window.SFX&&SFX.chatter(name,line)}
  ctx.save();
  if(!name){// 操作提示：深色斜牌，一行字
    ctx.font=`24px ${FONT}`;const w=ctx.measureText(line).width+80,y=hint?H-88:H-74;slab(W/2-w/2,y,w,50,'rgba(29,10,38,.86)');text(line,W/2,y+26,24,'#ffe3a3');if(hint)text(hint,W/2,y+66,15,'#f3cfe0');ctx.restore();return}
  const y=H-124,h=100,[id,c1,c2,c3]=WHO[name]||WHO['全員'];
  slab(40,y+8,W-80,h,c3);slab(40,y,W-80,h,'#fff');slab(45,y+5,W-90,h-10,'#fff8f0');
  const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);const pw=id?130:24;slab(45,y+5,pw,h-10,g);
  const im=id&&PORT[id];if(im&&im.complete&&im.naturalWidth){const fw=im.naturalWidth/4,fh=im.naturalHeight,s=230/fh,f=Math.floor(performance.now()/360)%4;
    ctx.save();ctx.beginPath();ctx.rect(20,y-70,200,70+h-5);ctx.clip();ctx.imageSmoothingQuality='high';ctx.drawImage(im,f*fw,0,fw,fh,110-fw*s/2,y-52,fw*s,fh*s);ctx.restore()}
  ctx.font=`22px ${FONT}`;const nw=ctx.measureText(name).width+44;slab(pw+66,y-19,nw+6,38,'#fff');slab(pw+69,y-16,nw,32,c3);text(name,pw+69+nw/2,y+1,22,'#fff');
  const L=wrapText(line,22,W-pw-170),y0=y+(L.length>1?42:56);L.forEach((s,i)=>text(s,pw+72,y0+i*30,22,'#4a2030','left'));
  if(hint){const b=Math.sin(performance.now()/160)*2;ctx.fillStyle=c3;ctx.beginPath();ctx.moveTo(W-86,y+76+b);ctx.lineTo(W-68,y+76+b);ctx.lineTo(W-77,y+87+b);ctx.fill()}
  ctx.restore();
}
const sparks=[];
function burst(x,y,n,colors){for(let i=0;i<n;i++){const a=rnd(0,7),v=rnd(60,260);sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,t:rnd(.5,1),c:colors[i%colors.length],s:rnd(2,5)})}}
function drawSparks(dt){
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.t-=dt;if(p.t<=0){sparks.splice(i,1);continue}
    p.vy+=380*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.globalAlpha=Math.min(1,p.t*2);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,p.s,p.s)}
  ctx.globalAlpha=1;
}
const confetti=[];
function rain(n){for(let i=0;i<n;i++)confetti.push({x:rnd(0,W),y:rnd(-H,0),vy:rnd(80,160),vx:rnd(-30,30),r:rnd(0,7),vr:rnd(-4,4),c:['#ff7aa8','#ffd36e','#fff','#c78bff'][i%4]})}
function drawConfetti(dt){
  for(let i=confetti.length-1;i>=0;i--){const p=confetti[i];p.y+=p.vy*dt;p.x+=p.vx*dt;p.r+=p.vr*dt;if(p.y>H+20){confetti.splice(i,1);continue}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-4,-2,8,4);ctx.restore()}
}
function spotlight(a){
  ctx.save();const g=ctx.createRadialGradient(W/2,330,60,W/2,330,420);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,`rgba(5,0,12,${.35*a})`);g.addColorStop(1,`rgba(5,0,12,${.85*a})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';const l=ctx.createLinearGradient(W/2,0,W/2,560);l.addColorStop(0,`rgba(255,240,200,${.25*a})`);l.addColorStop(1,'rgba(255,240,200,0)');
  ctx.fillStyle=l;ctx.beginPath();ctx.moveTo(W/2-40,0);ctx.lineTo(W/2+40,0);ctx.lineTo(W/2+230,560);ctx.lineTo(W/2-230,560);ctx.closePath();ctx.fill();ctx.restore();
}
// 結算畫面
const resEl=document.getElementById('cgres');let shown=null;
function result(r){
  if(shown===r)return;shown=r;const q=s=>resEl.querySelector(s),who=(r.lines.find(l=>WHO[l[0]]&&WHO[l[0]][0])||['牡丹'])[0];
  q('.res').dataset.t=WHO[who][0];q('h3').textContent=r.title;
  const m=(r.big||r.score).match(/^(\D*)([\d,]+)(.*)$/)||['','',r.big||r.score,''];
  q('.score').innerHTML=`<span>${m[1]}</span><b>${m[2]}</b><span>${m[3]}</span>`+(r.best?`<span>${r.best}</span>`:'');
  q('.sts').innerHTML=(r.stats||[]).map(s=>`<div style="background:${s[2]}">${s[0]}<b>${s[1]}</b></div>`).join('');
  q('.sayl').innerHTML=(r.stats?`<div style="color:#8a5a6c">${r.score}</div>`:'')+r.lines.map(l=>`<div>${l[0]?`<b>${l[0]}</b>「${l[1]}」`:l[1]}</div>`).join('');
  resEl.classList.add('show');
}

// ---------- 香檳 call 按鍵（電腦可自訂，存在瀏覽器）----------
const KEYKEY='mirage_xmas_call_keys_v1',DEFKEYS=['d','f','j'];
function loadKeys(){try{const v=JSON.parse(localStorage.getItem(KEYKEY));if(Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x))return v}catch(e){}return [...DEFKEYS]}
function saveKeys(k){try{localStorage.setItem(KEYKEY,JSON.stringify(k))}catch(e){}}
function keyName(k){return {' ':'空白','arrowleft':'←','arrowright':'→','arrowup':'↑','arrowdown':'↓','enter':'Enter','shift':'Shift','control':'Ctrl','alt':'Alt'}[k]||k.toUpperCase()}
// ---------- 音效（只用合成音，不用音檔）----------
let AC=null;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,t,d,type='sine',vol=.15,f2){const a=AC;if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)}
let noiseBuf=null;
function noise(t,d,vol=.12,hp=6000){const a=AC;if(!a)return;if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate*.5,a.sampleRate);const c=noiseBuf.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf;f.type='highpass';f.frequency.value=hp;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(a.destination);s.start(t);s.stop(t+d+.02)}
function jingle(v=.1,pitch=1,n=3){const a=AC;if(!a)return;const t0=a.currentTime;
  for(let b=0;b<n;b++){const t=t0+b*.011+Math.random()*.006,f0=(2900+Math.random()*700)*pitch;
    [[1,1],[1.48,.6],[2.13,.45],[2.71,.3],[3.4,.18]].forEach(([m,g])=>tone(f0*m,t,.16+Math.random()*.14,'sine',v*g*(b?0.7:1)));
    noise(t,.05,v*.5,7000)}}
const clink=(v=.12)=>{if(!AC)return;const t=AC.currentTime;tone(2350,t,.25,'sine',v);tone(3520,t,.18,'sine',v*.6)};
const cheer=()=>{if(!AC)return;const t=AC.currentTime;[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.09,.35,'triangle',.08))};
const boo=()=>{if(!AC)return;const t=AC.currentTime;tone(330,t,.25,'triangle',.08,220);tone(262,t+.2,.4,'triangle',.08,180)};
// 倒酒聲：濾過的白噪音持續播，加一點抖動，像酒倒進杯子的嘶嘶聲
let pourNode=null;
function pourOn(){const a=AC;if(!a||pourNode)return;
  const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;
  const s=a.createBufferSource();s.buffer=b;s.loop=true;
  const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.9;
  const hs=a.createBiquadFilter();hs.type='lowpass';hs.frequency.value=2200;hs.Q.value=.5;
  const g=a.createGain();g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(.035,a.currentTime+.12);
  const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=6;lg.gain.value=.008;lfo.connect(lg).connect(g.gain);
  s.connect(bp).connect(hs).connect(g).connect(a.destination);s.start();lfo.start();pourNode={s,g,lfo}}
function pourOff(){const a=AC;if(!a||!pourNode)return;const n=pourNode;pourNode=null;const t=a.currentTime;
  n.g.gain.cancelScheduledValues(t);n.g.gain.setValueAtTime(n.g.gain.value,t);n.g.gain.linearRampToValueAtTime(0,t+.15);n.s.stop(t+.2);n.lfo.stop(t+.2)}
// 杯子碎掉：短促的高頻噪音加幾聲清脆的叮
function shatter(big){const a=AC;if(!a)return;const t=a.currentTime;noise(t,big?.45:.25,big?.22:.15,2500);
  for(let i=0;i<(big?9:5);i++)tone(rnd(2600,5200),t+rnd(0,.18),rnd(.08,.2),'sine',.05)}
// 切掉時的咻一聲
function swish(){const a=AC;if(!a)return;const t=a.currentTime;tone(900,t,.18,'triangle',.05,300)}

// 開始前倒數：3、2、1、開始！每 0.6 秒一個，配嗶聲
function cdStart(o){o.cdT=0;o.cdStep=-1;o.state='count'}
function cdUpdate(o,dt){o.cdT+=dt;const s=Math.floor(o.cdT/.6);
  if(s!==o.cdStep&&s<4){o.cdStep=s;if(AC){const t=AC.currentTime;if(s===3){tone(1480,t,.35,'square',.06);tone(1976,t+.05,.3,'triangle',.04)}else tone(988,t,.12,'square',.05)}}
  return o.cdT>=2.4}
function cdDraw(o){const s=Math.min(3,Math.floor(o.cdT/.6)),p=Math.max(0,1-(o.cdT-s*.6)/.16),c=['3','2','1','開始！'][s];
  ctx.fillStyle='rgba(15,0,25,.4)';ctx.fillRect(0,0,W,H);sticker(c,W/2,H/2-30,Math.round((s===3?110:170)*(1+.45*p)),s===3?'#d62f55':'#5a1a4a')}
// 每層開頭的大標題
function banner(o,s){o.ban={s,t:1.1};if(AC){const t=AC.currentTime;[784,1175].forEach((f,i)=>tone(f,t+i*.08,.25,'triangle',.06))}}
function bannerDraw(o,dt){if(!o.ban)return;o.ban.t-=dt;if(o.ban.t<=0){o.ban=null;return}const a=Math.min(1,o.ban.t*3),s=1+Math.max(0,o.ban.t-.95)*3;
  ctx.save();ctx.globalAlpha=a*.9;slab(-20,H/2-78,W+40,96,'#c62f4c');ctx.fillStyle='#ffe3a3';ctx.fillRect(0,H/2-78,W,4);ctx.fillRect(0,H/2+14,W,4);ctx.globalAlpha=a;sticker(o.ban.s,W/2,H/2-30,Math.round(56*s),'#d62f55');ctx.restore()}

// ---------- A. 倒香檳 ----------
const Pour={
  name:'倒香檳',
  start(){
    this.tiers=[0,1,2,3,4].map(t=>({lv:0,res:null}));
    this.k=0;this.state='talk';this.hold=false;this.settle=0;this.score=0;this.msg=null;this.spill=[];this.endT=0;
    this.queue=[['牡丹','今晚第一杯，妳來倒。'],['蓮','……按住倒，看到金線就放手。'],['蓮','……放手之後泡沫還會再冒一點。']];
    this.line=this.queue.shift();
  },
  rate(){return[.42,.5,.58,.68,.8][this.k]*(1+.12*Math.sin(performance.now()/260))},
  pos(t,i){const s=1.3,step=86,base=212+t*62;return{x:W/2+(i-t/2)*step,y:base,s}},
  down(){
    if(this.state==='talk'){this.line=this.queue.shift();if(!this.line)cdStart(this);return}
    if(this.state==='count')return;
    if(this.state==='ready'){this.state='pour';this.hold=true;this.pourT=0;audio();pourOn();return}
    if(this.state==='judge'&&this.judgeT<=0){this.next();return}
  },
  up(){if(this.state==='pour'&&this.hold){this.hold=false;this.state='settle';this.settle=.18;pourOff()}},
  next(){
    this.k++;this.msg=null;
    if(this.k>=5){this.finish();return}
    this.state='ready';banner(this,`第 ${this.k+1} 層`);
  },
  judge(){
    pourOff();
    const T=this.tiers[this.k],lv=T.lv;let r,pts,who;
    if(T.spilled){r='溢出來了';pts=0;who=['蓮','……就說會倒。']}
    else if(Math.abs(lv-.9)<=.035){r='完美';pts=3;who=[['真央','好厲害！一滴都沒灑！'],['牡丹','手很穩嘛。'],['真央','完美！再來！']][this.k%3]}
    else if(lv>=.8){r='不錯';pts=2;who=[['牡丹','不錯嘛。'],['真央','差一點點！']][this.k%2]}
    else{r='太少了';pts=1;who=['牡丹','這杯是要給蓮的吧，少成這樣。']}
    T.res=r;this.score+=pts;this.msg={r,who,pts};this.state='judge';this.judgeT=.5;
    if(pts>=2){clink(.14);burst(W/2,this.pos(this.k,0).y-50,pts*10,['#ffd36e','#fff','#ff7aa8'])}else boo();
  },
  finish(){
    const s=this.score;let r;
    if(s>=13)r={tier:3,title:'全店為妳點燈',lines:[['','燈光暗下來，只剩一盞打在妳身上。'],['牡丹','今晚的主角，是妳。'],['全員','Merry Christmas！']]};
    else if(s>=8)r={tier:2,title:'聖誕香檳 call',lines:[['真央','香檳！香檳！'],['牡丹','今晚的公主，乾杯！'],['蓮','……乾杯。']]};
    else r={tier:1,title:'小小香檳 call',lines:[['牡丹','灑了一地也沒關係，帳我先記著。'],['蓮','……地板我擦。']]};
    if(!best.pour||s>best.pour)best.pour=s;saveBest();
    r.score=`得分 ${s} / 15`;r.best=`最高紀錄 ${best.pour} 分`;
    this.res=r;this.state='end';this.endT=0;
    if(r.tier===3){rain(140);cheer()}else if(r.tier===2){rain(60);cheer()}
    showAgain(true);
  },
  update(dt){
    if(this.state==='count'){if(cdUpdate(this,dt)){this.state='ready';banner(this,'第 1 層')}return}
    const T=this.tiers[this.k];
    if(this.state==='pour'||this.state==='settle'){
      // 酒從頂杯一層層溢流下來：上面的杯子先補滿，流到這一層要一點時間才開始漲
      this.pourT=(this.pourT||0)+dt;
      for(let u=0;u<this.k;u++)this.tiers[u].lv=Math.min(1,this.tiers[u].lv+dt*1.6);
      if(this.pourT>this.k*.15)T.lv+=this.rate()*dt*(this.state==='settle'?.9:1);
      if(this.state==='settle'){this.settle-=dt;if(this.settle<=0)this.judge()}
      if(T.lv>=1){T.lv=1;T.spilled=true;this.hold=false;
        for(let i=0;i<=this.k;i++){const p=this.pos(this.k,i);this.spill.push({x:p.x+rnd(-30,30),y:p.y-60,vy:0,t:1.2})}
        this.judge()}
      if(this.state==='pour'&&AC&&Math.random()<dt*3){const a=AC.currentTime,f=rnd(600,900);tone(f,a,.05,'sine',.012,f*1.6)}
    }
    if(this.state==='judge')this.judgeT-=dt;
    for(let i=this.spill.length-1;i>=0;i--){const d=this.spill[i];d.vy+=600*dt;d.y+=d.vy*dt;d.t-=dt;if(d.y>560||d.t<=0)this.spill.splice(i,1)}
    if(this.state==='end')this.endT+=dt;
  },
  draw(dt){
    const lit=this.state==='end'&&this.res.tier===3?Math.min(1,this.endT):0;
    bg();
    // 托盤
    ctx.fillStyle='#c89a3c';rr(W/2-260,500,520,10,4);ctx.fill();ctx.fillStyle='#8a6420';ctx.fillRect(W/2-250,510,500,6);
    const pouring=this.state==='pour'||(this.state==='settle');
    for(let t=4;t>=0;t--)for(let i=0;i<=t;i++){
      const p=this.pos(t,i),T=this.tiers[t],cur=t===this.k&&this.state!=='end';
      coupe(p.x,p.y,p.s,T.lv,{band:cur&&this.state!=='talk'?[.86,.94]:null});
    }
    // 酒瓶：固定在塔的正中間上方，從頂杯倒下去
    const tg=this.pos(0,0),rimY=tg.y-68,mouth={x:tg.x+16,y:rimY-62};
    ctx.save();ctx.translate(mouth.x,mouth.y);ctx.rotate(pouring&&this.state==='pour'?1.1:.72);
    ctx.fillStyle='#1d4a2c';rr(-16,-150,32,110,10);ctx.fill();ctx.fillStyle='#24603a';ctx.fillRect(-10,-140,6,90);
    ctx.fillStyle='#1d4a2c';ctx.fillRect(-7,-46,14,46);ctx.fillStyle='#d9b24a';ctx.fillRect(-8,-30,16,30);
    ctx.fillStyle='#fff3e6';rr(-14,-120,28,40,4);ctx.fill();ctx.fillStyle='#b8304c';ctx.fillRect(-14,-104,28,8);
    ctx.restore();
    if(pouring&&this.state==='pour'){
      // 一道酒倒進頂杯
      const ex=tg.x+2,ey=rimY+8,wob=Math.sin(performance.now()/60)*1.2;
      ctx.strokeStyle='rgba(255,215,110,.95)';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(mouth.x-4,mouth.y+3);ctx.quadraticCurveTo(ex+4+wob,mouth.y+30,ex,ey);ctx.stroke();
      // 溢流：上面每一杯從杯緣兩邊滿出來，沿著杯身外側流進下一層的杯子，一層一層往下傳
      const now=performance.now();
      for(let u=0;u<this.k;u++){const prog=Math.max(0,Math.min(1,((this.pourT||0)-u*.15)/.15));if(prog<=0)continue;
        for(let i=0;i<=u;i++){const q=this.pos(u,i),ry=q.y-68,ny=q.y+62-68+8;
          for(const sx of[-1,1]){const x0=q.x+sx*43,cx=q.x+sx*52,yEnd=ry+(ny-ry)*prog,cy=ry+(yEnd-ry)*.35;
            ctx.strokeStyle='rgba(255,215,110,.8)';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x0,ry);ctx.quadraticCurveTo(cx,cy,x0,yEnd);ctx.stroke();
            ctx.fillStyle='rgba(255,225,130,.95)';ctx.beginPath();ctx.ellipse(x0,ry,4,2.5,0,0,7);ctx.fill();
            if(prog>=1){ctx.fillStyle='rgba(255,250,220,.95)';const v=((now/350+i*.3+u*.2+(sx>0?.5:0))%1);ctx.fillRect(x0+sx*5*Math.sin(v*Math.PI)-1,ry+(ny-ry)*v,2.5,3)}}}}
      ctx.fillStyle='rgba(255,250,220,.9)';for(let i=0;i<3;i++){const u=((performance.now()/300+i/3)%1);ctx.fillRect(ex-4+rnd(-3,3),ey-6-u*4,2.5,2.5)}
    }
    for(const d of this.spill){ctx.fillStyle='rgba(255,210,90,.9)';ctx.fillRect(d.x,d.y,3,7)}
    if(lit)spotlight(lit);
    drawSparks(dt);
    // 進度
    hud([[`第 ${Math.min(5,this.k+1)} 層 / 5`,20,'#fff'],[`得分 ${this.score}`,20,'#ffe3a3']]);
    if(this.state==='talk')talk(this.line[0],this.line[1],'點一下繼續');
    else if(this.state==='ready')talk('',this.k===0?'按住畫面開始倒，酒到金線就放手。':'下一層，按住倒。',matchMedia('(pointer:fine)').matches?'也可以按住空白鍵':'');
    else if(pouring)talk('','倒酒中……看金線！');
    else if(this.state==='judge'){sticker(this.msg.r,235,190,52,this.msg.pts>=3?'#d98a00':this.msg.pts===2?'#d62f55':'#6a4a9a');talk(this.msg.who[0],this.msg.who[1],this.judgeT<=0?'點一下繼續':'')}
    bannerDraw(this,dt);
    if(this.state==='count')cdDraw(this);
    drawConfetti(dt);
    if(this.state==='end'&&this.endT>.6)result(this.res,dt);
  },
};

// ---------- B. 疊香檳塔 ----------
const Stack={
  name:'疊香檳塔',
  // 像俄羅斯方塊：畫面分成一格一格的直排，放下去時每個杯子各自往下掉，掉到那一排最上面就停
  // 沒疊到上一層的杯子會繼續往下掉，剛好卡進下面的空位也算；只有掉出檯子範圍的才會摔碎
  G:50,TH:40,
  cx(c){return W/2+(c-2.5)*this.G},          // 第 c 排的中心；檯子是第 0..5 排
  start(){
    this.h={};for(let c=0;c<6;c++)this.h[c]=0;
    this.cups=[];this.drops=0;this.cam=0;this.state='talk';this.fall=[];this.splat=[];this.combo=0;this.endT=0;this.count=6;this.lands=[];
    this.queue=[['蓮','……看好。對準了再放。'],['蓮','……杯子會左右跑，點一下放下去。'],['真央','沒疊到上面的杯子會往下掉，剛好卡進下面的空位也可以！'],['牡丹','掉出檯子外面的就碎了，小心喔。']];
    this.line=this.queue.shift();this.msg=null;this.msgT=0;
  },
  top(){let m=0;for(const c in this.h)m=Math.max(m,this.h[c]);return m},
  yOf(i){return 520-(i+1)*this.TH},
  spawn(){const G=this.G,n=this.count,span=(n-1)*G,dir=this.drops%2?1:-1;
    this.mov={n,span,x:dir>0?30+G/2:W-30-G/2-span,dir,speed:170+this.drops*12}},
  down(){
    if(this.state==='talk'){this.line=this.queue.shift();if(!this.line)cdStart(this);return}
    if(this.state==='play'&&this.mov&&!this.lands.length)this.drop();
  },
  up(){},
  say(n,l){this.msg=[n,l];this.msgT=1.8},
  drop(){
    audio();const m=this.mov,G=this.G,prevTop=this.top(),y0=this.yOf(prevTop)-26;
    // 對到最近的一排
    const c0=Math.round((m.x-W/2)/G+2.5),snapDx=m.x-this.cx(c0);
    let kept=0,lost=0,flat=true;const layers=[];
    for(let k=0;k<m.n;k++){const c=c0+k,x=this.cx(c);
      if(this.h[c]==null){lost++;this.fall.push({x:x-G/2,w:G,y:y0,vy:0,vx:(c<0?-1:1)*rnd(60,140),r:0});continue}
      const L=this.h[c]++;layers.push(L);if(L!==prevTop)flat=false;kept++;
      this.cups.push({c,L,y:y0,vy:0,land:false})}
    this.lands=this.cups.filter(u=>!u.land);
    this.mov=null;this.drops++;
    if(lost)swish();
    if(!kept){this.endGame();return}
    this.count=kept;
    // 完美：全部剛好疊在最上層，而且放的位置很準
    if(flat&&!lost&&Math.abs(snapDx)<=14){this.combo++;this.perfect=true;if(this.combo===2)this.say('真央','完美！')}
    else{this.combo=0;this.perfect=false;if(!flat&&!lost&&Math.random()<.5)this.say('蓮','……卡進去了。')}
    const n=this.top();
    if(n>=5&&prevTop<5)this.say('牡丹','有模有樣嘛。');
    if(n>=10&&prevTop<10)this.say('真央','好高！要比蓮疊的高了！');
    if(n>=15&&prevTop<15)this.say('牡丹','這座塔已經比店裡那座高了。');
  },
  endGame(){
    this.state='over';const G=this.G;
    this.cups.forEach(u=>this.fall.push({x:this.cx(u.c)-G/2,w:G,y:this.yOf(u.L),vy:-rnd(50,200),vx:rnd(-160,160),r:0,d:u.L*.04,quiet:1}));
    this.tiersShown=this.top();this.cups=[];shatter(true);
    setTimeout(()=>{if(G===this.G&&this.state==='over')this.finish()},1300);
  },
  finish(){
    const n=this.tiersShown;let r;
    if(n>=12)r={tier:3,title:'比蓮疊的還高',lines:[['牡丹','這座塔比蓮疊的還高喔。'],['蓮','……沒有。'],['真央','明明就有！']]};
    else if(n>=6)r={tier:2,title:'像樣的香檳塔',lines:[['蓮','……還可以。'],['真央','蓮說還可以，就是很厲害的意思喔！']]};
    else r={tier:1,title:'塔倒了',lines:[['蓮','……我再疊一次。'],['牡丹','杯子的錢從妳的帳上扣。開玩笑的。']]};
    if(!best.stack||n>best.stack)best.stack=n;saveBest();
    r.score=`疊了 ${n} 層`;r.best=`最高紀錄 ${best.stack} 層`;this.res=r;this.state='end';this.endT=0;
    if(r.tier===3){rain(140);cheer()}else if(r.tier===2){rain(50);cheer()}
    showAgain(true);
  },
  update(dt){
    if(this.state==='count'){if(cdUpdate(this,dt)){this.state='play';this.spawn()}return}
    const G=this.G;
    if(this.mov&&this.state==='play'){const m=this.mov;m.x+=m.dir*m.speed*dt;
      if(m.x-G/2<30){m.x=30+G/2;m.dir=1}if(m.x+m.span+G/2>W-30){m.x=W-30-G/2-m.span;m.dir=-1}}
    // 杯子往下掉到自己那一排的位置
    if(this.lands.length){let any=false,clunk=0;
      for(const u of this.lands){if(u.land)continue;const ty=this.yOf(u.L);u.vy+=1400*dt;u.y+=u.vy*dt;
        if(u.y>=ty){u.y=ty;u.land=true;clunk++;burst(this.cx(u.c),ty+this.TH-6+this.cam,4,['#ffe08a','#fff'])}else any=true}
      if(clunk)clink(this.perfect?.16:.1);
      if(!any){this.lands=[];if(this.perfect)burst(W/2,this.yOf(this.top()-1)+this.cam,14,['#ffd36e','#fff']);if(this.state==='play')this.spawn()}}
    const want=Math.max(0,(this.top()-6)*this.TH);this.cam+=(want-this.cam)*Math.min(1,dt*4);
    for(let i=this.fall.length-1;i>=0;i--){const f=this.fall[i];if(f.d>0){f.d-=dt;continue}f.vy+=650*dt;f.y+=f.vy*dt;f.x+=f.vx*dt;f.r+=f.vx*.0035*dt*10;
      if(f.y+this.TH+this.cam>=572){if(!f.quiet)shatter(false);const sx=f.x+f.w/2;burst(sx,566,f.quiet?6:16,['#ffffff','#ffe08a','#cfe8ff','#ffd0e2']);
        if(!f.quiet)this.splat.push({x:sx,t:.6});this.fall.splice(i,1)}}
    for(let i=this.splat.length-1;i>=0;i--){this.splat[i].t-=dt;if(this.splat[i].t<=0)this.splat.splice(i,1)}
    if(this.msgT>0)this.msgT-=dt;
    if(this.state==='end')this.endT+=dt;
  },
  // 一個杯子加底下一小段托盤
  cup(x,y,a=1){const G=this.G;ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#c89a3c';rr(x-G/2+3,y+this.TH-7,G-6,6,3);ctx.fill();coupe(x,y+this.TH-7,.66,.88);ctx.restore()},
  draw(dt){
    bg();const G=this.G;
    ctx.save();ctx.translate(0,this.cam);
    const bx0=this.cx(0)-G/2,bw=6*G;
    ctx.fillStyle='#8a6420';ctx.fillRect(bx0-20,520,bw+40,14);ctx.fillStyle='#c89a3c';ctx.fillRect(bx0-20,516,bw+40,6);
    // 每一排的高度提示：最上面空位畫淡淡的框，方便看哪裡有洞
    if(this.state==='play'){ctx.save();ctx.strokeStyle='rgba(255,224,138,.22)';ctx.setLineDash([4,5]);ctx.lineWidth=2;
      for(let c=0;c<6;c++){if(this.h[c]>=this.top())continue;const y=this.yOf(this.h[c]);rr(this.cx(c)-G/2+5,y+4,G-10,this.TH-6,6);ctx.stroke()}ctx.restore()}
    const cups=[...this.cups].sort((a,b)=>b.L-a.L);for(const u of cups)this.cup(this.cx(u.c),u.y);
    for(const f of this.fall){const cx=f.x+f.w/2;if(f.d>0){this.cup(cx,f.y);continue}
      ctx.save();ctx.translate(cx,f.y+this.TH/2);ctx.rotate(f.r);this.cup(0,-this.TH/2);ctx.restore();
      ctx.save();ctx.globalAlpha=.25;this.cup(cx-f.vx*.04,f.y-f.vy*.04);ctx.restore()}
    if(this.mov&&this.state==='play'){const m=this.mov,y=this.yOf(this.top()),bob=-26-Math.sin(performance.now()/180)*3;
      ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(m.x-G/2+6,y+this.TH-4,m.span+G-12,4);
      for(let k=0;k<m.n;k++)this.cup(m.x+k*G,y+bob)}
    ctx.restore();
    for(const s of this.splat){const a=Math.min(1,s.t*2.5);ctx.save();ctx.globalAlpha=a;text('碎了！',s.x,540-(0.6-s.t)*40,22,'#ffd0e2','center',5);ctx.restore()}
    drawSparks(dt);
    const n=this.state==='over'||this.state==='end'?this.tiersShown:this.top();
    hud([[`${n} 層`,26,'#fff'],...(this.combo>=2&&this.state==='play'?[[`連續完美 ×${this.combo}`,18,'#ffe3a3']]:[])]);
    if(this.state==='talk')talk(this.line[0],this.line[1],'點一下繼續');
    else if(this.state==='play'&&this.drops===0)talk('','點畫面或按空白鍵，把杯子放下去。');
    else if(this.msgT>0&&this.state==='play')talk(this.msg[0],this.msg[1]);
    if(this.state==='count')cdDraw(this);
    drawConfetti(dt);
    if(this.state==='end'&&this.endT>.3)result(this.res,dt);
  },
};

// ---------- C. 香檳 call 共用資料 ----------
const LANES=[{who:'牡丹',id:'botan',c:'#ffcf6a',key:['d','arrowleft','1']},{who:'蓮',id:'ren',c:'#9cc7ff',key:['f','arrowdown','2']},{who:'真央',id:'mao',c:'#ff9cc8',key:['j','arrowright','3']}];
// 三段，每段 8 句、每句 2 小節，共 48 小節（約 2 分鐘）
const CALLS=[
  ['牡丹','聖誕夜的公主駕到！'],['全員','香檳！香檳！'],['蓮','……乾杯。'],['真央','今晚最可愛的是誰～'],['全員','是妳！是妳！'],['牡丹','一瓶不夠，那就再開一瓶！'],['真央','拉炮準備，三、二、一！'],['全員','Merry Christmas！'],
  ['蓮','……第二輪。'],['全員','開香檳！開香檳！'],['真央','杯子舉高一點～'],['牡丹','今晚的帳，記在我心上。'],['全員','乾杯！乾杯！'],['蓮','……別喝太快。'],['真央','一起數，一、二、三！'],['全員','聖誕快樂！'],
  ['牡丹','最後一輪，準備好了嗎？'],['全員','香檳！香檳！'],['蓮','……為妳開的。'],['真央','今晚的主角是誰～'],['全員','是妳！是妳！'],['牡丹','把整座塔都倒滿！'],['真央','拉炮準備，三、二、一！'],['全員','Merry Christmas！']];
const PORT={};
// 舞台上的角色用放大 3 倍的高解析版（Real-ESRGAN 動漫模型放大），原圖太小放大會糊
['botan','ren','mao'].forEach(id=>{const i=new Image();i.src=`assets/${id}_idle_hd.png`;PORT[id]=i});
// ---------- C. 香檳 call（osu 式圈圈，照魔法覺醒舞會手感）----------
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const STAGE=[{x:230,id:'botan'},{x:480,id:'ren'},{x:730,id:'mao'}];
// 聲音的時鐘：回答「耳朵現在聽到音訊時間軸的第幾秒」。每一格都重新量，不受喇叭、耳機延遲和電腦卡頓影響
const Clk={
  o:null,h:[],last:0,
  raw(){const p=performance.now()/1000,c=AC.currentTime;let lag=Math.min(.4,(AC.outputLatency||0)+(AC.baseLatency||0)),base=c-p;
    if(AC.getOutputTimestamp){const q=AC.getOutputTimestamp();if(q&&q.contextTime>0&&q.performanceTime>0){const l=c-(q.contextTime-q.performanceTime/1000+p);if(l>-.02&&l<.6&&l>=lag-.015)return base-l}}
    return base-lag},
  tick(){if(!AC||AC.state!=='running'){this.o=null;this.h.length=0;return}
    const r=this.raw();if(this.o!=null&&Math.abs(r-this.o)>.06){this.jump=(this.jump||0)+1;if(this.jump<4)return;this.o=null;this.h.length=0}this.jump=0;
    this.h.push(r);if(this.h.length>40)this.h.shift();const m=[...this.h].sort((a,b)=>a-b)[this.h.length>>1];this.o=this.o==null||this.h.length<12?m:this.o+(m-this.o)*.1;this.last=this.at()},
  // ts：手指按下去的那一刻（事件時間），沒給就是現在
  at(ts){if(this.o==null)return this.last;return this.o+(ts!=null?ts:performance.now())/1000},
};
// 事件時間合理才用（0 到 0.2 秒前）
const evT=e=>{const n=performance.now(),t=e&&e.timeStamp;return t>0&&n-t>=0&&n-t<200?t:n};
const Osu={
  name:'香檳 call',
  BPM:112,R:64,AR:1.45,PW:.1,diff:(()=>{try{const v=localStorage.getItem('mirage_xmas_call_diff_v1');if(v==='easy'||v==='normal'||v==='hard')return v}catch(e){}return 'normal'})(),KEYS:loadKeys(),
  start(){
    this.state='talk';this.pc=matchMedia('(pointer:fine)').matches;
    this.queue=[['真央','香檳 call 要開始了！'],['真央','誰在喊，圈圈就會出現在誰旁邊。'],['牡丹','圈圈一出現就可以點，外面的金框縮到跟圈圈一樣大的時候點，分數最高。'],['蓮','……有一條路的，點下去別放開，自己沿著路滑到終點的杯子。']];
    if(this.pc)this.queue.push(['牡丹','用電腦的話，看圈圈上的字母按鍵盤就好，不用瞄準。'],['蓮','……牡丹是 D，我是 F，真央是 J。'],['真央','用滑鼠也可以喔！點在圈圈上面才算！'],['蓮','……有路的那種，用滑鼠按著沿路拖過去。用鍵盤的話，按住那個鍵等杯子跑完。'],['牡丹','按鍵可以在選單或暫停裡面自己換。']);
    this.line=this.queue.shift();this.notes=[];this.fx=[];this.combo=0;this.maxCombo=0;this.pts=0;this.max=0;this.endT=0;this.jump=[0,0,0];this.bub=[0,0,0];
    this.ptrs=new Map();this.drag=null;this.cnt={3:0,2:0,1:0,0:0};this.flk=null;this.trail=[];this.rings=[];this.shake=0;this.flash=0;this.big=null;this.comboPop=0;this.pop=[];this.bubs=[];this.off=0;
    // 第 0 拍是弱起，每小節第一拍是第 1、5、9、13…拍（大鼓、換和弦都在這裡）。第 5 到 8 拍倒數，第 13 拍起 48 小節有圈圈
    const B=SONG.beats;this.B=B;
    // 每筆拍點見下面的 CHARTS
    // 每筆 [小節, 秒, 種類, 拖曳長度秒, 箭頭方向]；種類 t 點、f 往箭頭方向滑、d 自己沿路滑
    const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];let px=null,py=null,qx=null,qy=null,lastK=-1,j=0,pt=-9;
    const D=DIFF[this.diff]||DIFF.hard;this.AR=spd.ar;this.PW=D.PW;
    for(const [k,tt,type,dur,dir] of CHARTS[this.diff]||CHART){
      if(k!==lastK){lastK=k;j=0}j++;
      const call=CALLS[k>>1],si=LANES.findIndex(l=>l.who===call[0]),R=rng(Math.round(tt*1000));
      const owner=si>=0?si:(j%3),cx=STAGE[owner].x;let x,y,tries=0;
      do{if(px==null||(si<0&&owner!==this.notes[this.notes.length-1].owner)){x=cx+(R()-.5)*240;y=150+R()*230}
         else{const a=R()*6.28,gp=tt-pt,d=gp<.4?142+R()*24:gp<.9?165+R()*50:185+R()*70;x=px+Math.cos(a)*d;y=py+Math.sin(a)*d}
         x=Math.max(80,Math.min(W-80,Math.max(cx-200,Math.min(cx+200,x))));y=Math.max(130,Math.min(420,y));tries++}
      while(px!=null&&(Math.hypot(x-px,y-py)<140||(qx!=null&&Math.hypot(x-qx,y-qy)<130))&&tries<24);
      pt=tt;const n={t:tt,x,y,owner,hit:null,type};this.max+=3;qx=px;qy=py;px=x;py=y;
      if(type==='f')n.dir=DIRS[dir];
      if(type==='d'){// 自己滑的路：往畫面中間方向彎過去，越長越遠
        const dist=Math.min(280,140+dur*130),ang=Math.atan2(300-y,W/2-x)+(R()-.5)*1.6;
        let x2=x+Math.cos(ang)*dist,y2=y+Math.sin(ang)*dist;x2=Math.max(90,Math.min(W-90,x2));y2=Math.max(140,Math.min(430,y2));
        const mx=(x+x2)/2,my=(y+y2)/2,nx=-(y2-y),ny=x2-x,nl=Math.hypot(nx,ny)||1,bend=(R()<.5?-1:1)*(40+R()*50);
        n.path={dur,x0:x,y0:y,x2,y2,cx:mx+nx/nl*bend,cy:my+ny/nl*bend,prog:0};this.max+=3;px=x2;py=y2}
      this.notes.push(n);
    }
    // 滑的時候中間每一拍也有鈴聲，節奏才不會斷
    this.subs=[];for(const n of this.notes)if(n.path)for(const b of B)if(b>n.t+.1&&b<n.t+n.path.dur-.1)this.subs.push({t:b});
    this.endAt=B[209];
  },
  // 對拍：扣掉喇叭／耳機的輸出延遲，再加上自動校正（玩家實際點擊的平均早晚）
  now(ts){return AC?Clk.at(ts)-this.t0-this.off:0},
  // 整首打完顯示平均早晚，只給玩家看，不會自動改時間（自動改會讓習慣早按的人越玩越超前）
  timing(){const s=[...this.cal].sort((a,b)=>a-b),n=s.length;if(n<16)return'';const m=s[n>>1],ms=Math.round(Math.abs(m)*1000);
    let r=ms<5?'拍子很準':`平均${m>0?'早':'晚'} ${ms} 毫秒`;
    return r},
  begin(){
    const a=audio();if(!a){this.state='noaudio';return}
    if(!SONG.buf){this.state='loading';loadSong().then(()=>{if(G===this&&this.state==='loading')this.begin()}).catch(()=>{this.state='noaudio'});return}
    this.t0=a.currentTime+.3;this.state='play';
    this.cal=[];this.off=syncOff.v;
    const src=a.createBufferSource(),g=a.createGain();src.buffer=SONG.buf;g.gain.value=.9;g.gain.value=songVol();this.g=g;src.connect(g).connect(a.destination);src.start(this.t0+Math.max(0,-(SONG.pad||0)),Math.max(0,SONG.pad||0));this.src=src;
    const B=SONG.beats;[5,6,7].forEach(i=>tone(988,this.t0+B[i],.12,'square',.05));tone(1480,this.t0+B[8],.35,'square',.06);tone(1976,this.t0+B[8]+.05,.3,'triangle',.04);
  },
  stop(){cue.clear(this);if(this.src){try{this.src.stop()}catch(e){}this.src=null}},
  sp(s,u){const v=1-u;return{x:v*v*s.x0+2*v*u*s.cx+u*u*s.x2,y:v*v*s.y0+2*v*u*s.cy+u*u*s.y2}},
  down(p){
    if(this.state==='talk'){this.line=this.queue.shift();if(!this.line)this.begin();return}
    if(this.state!=='play')return;
    const id=p.id??'k';if(p.x!=null)this.ptrs.set(id,{x:p.x,y:p.y});const t=this.now(p.ts);
    for(const n of this.notes){if(n.hit)continue;const d=n.t-t;if(d>this.AR)break;
      // 方向鍵只對箭頭圈圈；字母只對點擊和拖曳；滑鼠和手指要點在圈圈範圍內才算
      if(p.arrow){if(n.type!=='f'||n.dir[0]!==p.arrow[0]||n.dir[1]!==p.arrow[1])continue;this.judge(n,d,t);this.flickFx(n);return}
      if(p.key!=null){if(n.type==='f'||this.KEYS[n.owner]!==p.key)continue}
      else if(Math.hypot(p.x-n.x,p.y-n.y)>this.R*(p.mouse?1.15:1.4)*(n.type==='f'?1.2:1))continue;
      if(n.type==='f'){if(d<-.16)continue;this.flk={n,id,x0:p.x,y0:p.y};return}// 箭頭圈圈：等手指滑出去才判定
      if(this.judge(n,d,t)){if(n.type==='d')this.drag={n,id:p.key!=null?'key:'+p.key:id,hold:p.key!=null};return}}
  },
  move(p){
    const id=p.id??'k';if(!this.ptrs.has(id))return;this.ptrs.set(id,{x:p.x,y:p.y});
    if(this.state!=='play')return;
    if(this.flk&&this.flk.id===id){const f=this.flk,dx=p.x-f.x0,dy=p.y-f.y0,L=Math.hypot(dx,dy);
      if(L>=45){this.flk=null;const n=f.n;if(n.hit)return;const t=this.now(p.ts),d=n.t-t;
        if((dx*n.dir[0]+dy*n.dir[1])/L>=.55){if(this.judge(n,d,t))this.flickFx(n)}
        else this.missNote(n,'滑錯方向')}}
    if(this.drag&&this.drag.id===id&&!this.drag.hold)this.trace(p)},
  up(p){
    const id=p&&p.id!=null?p.id:null;
    if(id==null){this.ptrs.clear();this.flk=null;if(this.drag)this.dragFail('放開了');return}
    this.ptrs.delete(id);if(this.flk&&this.flk.id===id)this.flk=null;
    if(this.drag&&this.drag.id===id)this.release()},
  keyUp(k){if(this.drag&&this.drag.id==='key:'+k)this.release()},
  // 按住型：快到終點（85% 以上）放開也算成功
  release(){if(this.drag.hold&&this.drag.n.path.prog>=.85)this.dragDone();else this.dragFail('放開了')},
  // 自己沿路滑：手指在目前進度往前一小段的範圍內，就把進度推到最接近手指的位置
  trace(p){const n=this.drag.n,s=n.path;let best=-1,bd=1e9;
    for(let u=s.prog;u<=Math.min(1,s.prog+.35);u+=.01){const b=this.sp(s,u),dd=Math.hypot(p.x-b.x,p.y-b.y);if(dd<bd){bd=dd;best=u}}
    if(bd<this.R*1.5&&best>s.prog){const was=s.prog;s.prog=best;
      const b=this.sp(s,best);if(Math.random()<.6)this.bubs.push({x:b.x+rnd(-12,12),y:b.y,vy:-rnd(40,110),r:rnd(2,5),t:rnd(.4,.8)});
      if(s.prog>=.95)this.dragDone()}},
  dragDone(){const n=this.drag.n,s=n.path;this.drag=null;s.done=true;s.prog=1;this.cnt[3]++;
    this.pts+=3;this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);this.comboPop=.18;
    if(AC){const w=cue.wait(this,n.t+s.dur);bell(true,.55,1,w);[0,1,2].forEach(i=>chime(laneMidi(n.t+s.dur,i),.09,w+i*.06))}
    burst(s.x2,s.y2,22,['#ffd36e','#fff',LANES[n.owner].c]);this.rings.push({x:s.x2,y:s.y2,t:0,c:'#ffe08a',w:8});this.pop.push({x:s.x2,y:s.y2,t:0,c:'#ffe08a',p:3});
    this.fx.push({x:s.x2,y:s.y2,t:.9,s:'倒好了！',pts:3});if(navigator.vibrate)try{navigator.vibrate(18)}catch(e){}
    if(this.combo%10===0){this.big={s:this.combo+' 連擊！',t:1};cheer()}},
  dragFail(why){const n=this.drag.n,s=n.path;this.drag=null;s.done=true;s.fail=true;this.cnt[0]++;
    if(this.combo>=5)this.flash=.25;this.combo=0;const b=this.sp(s,s.prog);this.fx.push({x:b.x,y:b.y,t:.9,s:why==='放開了'?'灑了':'太慢了',pts:0});if(AC)tone(160,AC.currentTime,.18,'triangle',.07,90)},
  missNote(n,s){n.hit='miss';this.cnt[0]++;n.ht=this.now();this.fx.push({x:n.x,y:n.y,t:.9,s,pts:0});if(this.combo>=5)this.flash=.25;this.combo=0;if(AC)tone(160,AC.currentTime,.14,'triangle',.025,90)},
  flickFx(n){this.trail.push({x:n.x,y:n.y,dx:n.dir[0],dy:n.dir[1],t:.35});swish()},
  // 圈圈一出現就能點，點了一定算；越接近縮好的那一刻分數越高，只有太晚或沒點才是零分
  judge(n,d,t){
    let s,pts;
    const PW=this.PW||.1;if(Math.abs(d)<=PW){s='完美';pts=3}else if(d>PW&&d<=.35+PW-.1){s='很好';pts=2}else if(d>.35&&d<=this.AR){s='早了點';pts=1}
    else if(d<-.1&&d>=-.16){s='晚了點';pts=2}else return false;
    n.hit=pts===3?'perfect':'good';n.ht=t;this.pts+=pts;this.cnt[pts]++;this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);
    if(Math.abs(d)<=.2)this.cal.push(d);
    const el=pts===2?(d>0?'早':'晚'):'';
    if(navigator.vibrate)try{navigator.vibrate(pts===3?18:8)}catch(e){}
    this.pop.push({x:n.x,y:n.y,t:0,c:LANES[n.owner].c,p:pts});
    // 回饋：碰杯聲隨連擊升高、擴散光圈、完美時畫面輕震、每 10 連擊大字
    const up=Math.pow(2,Math.min(12,this.combo-1)/24);
    if(AC){const m=laneMidi(n.t,n.owner),w=this.t0+n.t-AC.currentTime,near=Math.abs(d)<=PW;
      if(near){cue.up(n,pts===3?.8:.6);if(w>0){chime(m,.13,w);chime(m+12,.035,w+.03)}if(this.combo%10===0)bell(true,.4,1,cue.wait(this,n.t))}
      else if(d>.25){cue.up(n,.5);chime(m,.08)}else cue.up(n,.6)}
    burst(n.x,n.y,pts*8,[LANES[n.owner].c,'#fff','#ffe08a']);this.fx.push({x:n.x,y:n.y,t:.9,s,pts,el});
    for(let i=0;i<pts*3;i++)this.bubs.push({x:n.x+rnd(-30,30),y:n.y+rnd(-10,20),vy:-rnd(60,160),r:rnd(3,8),t:rnd(.6,1.1)});if(pts===3)this.stars=(this.stars||[]).concat([{x:n.x,y:n.y,t:.55}]);
    this.rings.push({x:n.x,y:n.y,t:0,c:pts===3?'#ffe08a':LANES[n.owner].c,w:pts===3?8:5});if(pts===3){this.rings.push({x:n.x,y:n.y,t:-.06,c:'#fff',w:3});this.shake=.12}
    this.comboPop=.18;
    if(this.combo%10===0){this.big={s:this.combo+' 連擊！',t:1};cheer();if(navigator.vibrate)try{navigator.vibrate([20,40,20])}catch(e){}}
    this.jump[n.owner]=.25;if(pts===3)this.bub[n.owner]=.8;
    return true;
  },
  update(dt){
    for(let i=0;i<3;i++){this.jump[i]=Math.max(0,this.jump[i]-dt);this.bub[i]=Math.max(0,this.bub[i]-dt)}
    for(let i=this.fx.length-1;i>=0;i--){this.fx[i].t-=dt;if(this.fx[i].t<=0)this.fx.splice(i,1)}
    for(let i=this.rings.length-1;i>=0;i--){this.rings[i].t+=dt;if(this.rings[i].t>.55)this.rings.splice(i,1)}
    if(this.stars)for(let i=this.stars.length-1;i>=0;i--){this.stars[i].t-=dt;if(this.stars[i].t<=0)this.stars.splice(i,1)}
    for(let i=this.pop.length-1;i>=0;i--){this.pop[i].t+=dt;if(this.pop[i].t>.28)this.pop.splice(i,1)}
    for(let i=this.bubs.length-1;i>=0;i--){const b=this.bubs[i];b.t-=dt;b.y+=b.vy*dt;b.x+=Math.sin(b.t*9+b.r)*.6;if(b.t<=0)this.bubs.splice(i,1)}
    this.shake=Math.max(0,this.shake-dt);this.flash=Math.max(0,this.flash-dt);this.comboPop=Math.max(0,this.comboPop-dt);if(this.big){this.big.t-=dt;if(this.big.t<=0)this.big=null}
    if(this.state!=='play')return;
    cue.plan(this);const t=this.now();
    for(let i=this.trail.length-1;i>=0;i--){this.trail[i].t-=dt;if(this.trail[i].t<=0)this.trail.splice(i,1)}
    if(this.drag){const n=this.drag.n,s=n.path;
      if(this.drag.hold){const was=s.prog;s.prog=Math.max(0,Math.min(1,(t-n.t)/s.dur));
        const b=this.sp(s,s.prog);if(Math.random()<.5)this.bubs.push({x:b.x+rnd(-12,12),y:b.y,vy:-rnd(40,110),r:rnd(2,5),t:rnd(.4,.8)});
        if(s.prog>=1)this.dragDone()}
      else if(t>n.t+Math.max(s.dur*1.6,s.dur+.8))this.dragFail('太慢了')}  // 滑鼠拖比較慢，時間放寬
    for(const n of this.notes)if(!n.hit&&t-n.t>.16){if(this.flk&&this.flk.n===n)this.flk=null;this.missNote(n,'沒接到')}
    if(t>this.endAt)this.finish();
  },
  finish(){
    const p=Math.round(this.pts/this.max*100);let r;
    if(p>=85)r={tier:3,title:'全店香檳 call',lines:[['','整間店一起喊，香檳一瓶接一瓶開。'],['牡丹','聽到了嗎？今晚全店都在為妳喊。'],['真央','嗓子都喊啞了啦！']]};
    else if(p>=55)r={tier:2,title:'熱鬧的香檳 call',lines:[['真央','節奏感不錯耶！'],['蓮','……有跟上。']]};
    else r={tier:1,title:'各喊各的',lines:[['牡丹','沒關係，喊得最大聲的就是贏家。'],['蓮','……剛剛那是什麼拍子。']]};
    const bk=this.diff==='hard'?'osu':'osu_'+this.diff;if(!best[bk]||p>best[bk])best[bk]=p;saveBest();
    const c=this.cnt,total=this.pts*100;
    r.big=`總分 ${total.toLocaleString('en-US')}`;r.stats=[['完美',c[3],'#e0a020'],['很好',c[2],'#e0679a'],['普通',c[1],'#9b7aa8'],['沒接到',c[0],'#8a8a9a']];
    r.score=`${DIFF[this.diff].name}　準確度 ${p}%　最高連擊 ${this.maxCombo}　最高紀錄 ${best[bk]}%`;r.best=this.timing();this.res=r;this.state='end';this.endT=0;
    if(r.tier===3){rain(140);cheer()}else if(r.tier===2){rain(50);cheer()}
    showAgain(true);
  },
  draw(dt){
    const lit=this.state==='end'&&this.res.tier===3?Math.min(1,this.endT):0;
    ctx.save();if(this.shake>0){const s=this.shake/.12*2;ctx.translate(rnd(-s,s),rnd(-s,s))}
    bg();
    const t=this.state==='play'?this.now()+.012:(this.state==='end'?this.endAt:0);
    const B=this.B||SONG.beats;let bi=0;while(bi<B.length-1&&B[bi+1]<=t)bi++;
    const k=t<B[13]?-1:Math.floor((bi-13)/4);
    const call=this.state==='play'&&k>=0&&k<48?CALLS[k>>1]:null;
    const speaking=call?LANES.findIndex(l=>l.who===call[0]):-2;
    // 跟著拍子閃：舞台地板每拍亮一下，連擊越高越亮；20 連擊以上畫面金框跟著拍子閃
    const bp=this.state==='play'&&t>=B[0]?Math.max(0,1-(t-B[bi])/.32):0,hot=Math.min(1,this.combo/30);
    ctx.fillStyle=`rgba(255,200,230,${.08+bp*(.1+hot*.18)})`;ctx.beginPath();ctx.ellipse(W/2,565,400+bp*14,40+bp*4,0,0,7);ctx.fill();
    if(this.combo>=20&&this.state==='play'){ctx.save();ctx.globalAlpha=.35+bp*.45;
      ctx.strokeStyle='#ffd36e';ctx.lineWidth=6+bp*6;ctx.shadowColor='#ffb02e';ctx.shadowBlur=24;ctx.strokeRect(4,4,W-8,H-8);ctx.restore()}
    STAGE.forEach((s,i)=>{
      const on=speaking===i||speaking===-1;
      if(on){ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(0,60,0,570);g.addColorStop(0,'rgba(255,240,200,0)');g.addColorStop(1,'rgba(255,220,240,.22)');
        ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(s.x-30,60);ctx.lineTo(s.x+30,60);ctx.lineTo(s.x+110,570);ctx.lineTo(s.x-110,570);ctx.closePath();ctx.fill();ctx.restore()}
      const im=PORT[s.id];if(!im.complete||!im.naturalWidth)return;
      const fw=im.naturalWidth/4,fh=im.naturalHeight,sc=1.45/3,f=Math.floor(performance.now()/360)%4;
      const jy=Math.sin(Math.min(1,this.jump[i]/.25)*Math.PI)*-18;
      ctx.save();ctx.globalAlpha=speaking>=0&&!on?.55:1;
      ctx.fillStyle='rgba(20,0,30,.4)';ctx.beginPath();ctx.ellipse(s.x,568,fw*sc*.32,9,0,0,7);ctx.fill();
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,f*fw,0,fw,fh,Math.round(s.x-fw*sc/2),Math.round(568-fh*sc+jy),fw*sc,fh*sc);ctx.restore();
      if(this.bub[i]>0){ctx.globalAlpha=Math.min(1,this.bub[i]*3);ctx.drawImage(BUB,s.x+20,568-fh*sc-30+jy,44,44);ctx.globalAlpha=1}
      text(LANES[i].who,s.x,600,16,LANES[i].c,'center',4);
    });
    if(this.state==='play'){
      if(call)text(call[0]+'：「'+call[1]+'」',W/2,64,28,NAME_COLOR[call[0]],'center',6);
    }
    // 圈圈：先畫後面的，越早的越上層
    const vis=this.notes.filter(n=>{const d=n.t-t;const sEnd=n.path?n.t+Math.max(n.path.dur*1.6,n.path.dur+.8):n.t;return d<this.AR&&t<sEnd+.25&&!(n.hit&&n.hit!=='miss'&&!n.path&&t>n.ht+.2)&&!(n.path&&n.path.done&&!n.path.fail)});
    const nx=vis.find(n=>!n.hit);
    for(let i=vis.length-1;i>=0;i--){const n=vis[i],d=n.t-t,c=LANES[n.owner].c;n.em=n===nx||n.hit?Math.min(1,(n.em??.45)+(dt||0)*7):(n.em??.45);
      const fade=Math.max(0,Math.min(1,(this.AR-d)/(this.AR*.3)));ctx.save();ctx.globalAlpha=n.hit==='miss'||(n.path&&n.path.fail)?Math.max(0,.4-(t-n.t)*.5):fade*n.em;
      if(n.path){const s=n.path,path=(u1=1)=>{ctx.beginPath();ctx.moveTo(s.x0,s.y0);if(u1>=1){ctx.quadraticCurveTo(s.cx,s.cy,s.x2,s.y2);return}
          for(let u=.02;u<=u1+.001;u+=.02){const b=this.sp(s,Math.min(u,u1));ctx.lineTo(b.x,b.y)}};
        ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=this.R*1.5+8;path();ctx.stroke();
        const ga=ctx.globalAlpha;ctx.globalAlpha=ga*.55;ctx.strokeStyle=c;ctx.lineWidth=this.R*1.5;path();ctx.stroke();ctx.globalAlpha=ga;
        // 路上的小箭頭指出方向
        ctx.fillStyle='rgba(255,255,255,.9)';for(let u=.2;u<.9;u+=.2){const a=this.sp(s,u),b=this.sp(s,u+.02),an=Math.atan2(b.y-a.y,b.x-a.x);
          ctx.save();ctx.translate(a.x,a.y);ctx.rotate(an);ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-8);ctx.lineTo(-6,8);ctx.closePath();ctx.fill();ctx.restore()}
        // 已經滑過的部分變金色
        if(s.prog>0){ctx.save();ctx.globalAlpha=1;ctx.shadowColor='#ffe08a';ctx.shadowBlur=16;ctx.strokeStyle='#ffd36e';ctx.lineWidth=this.R*1.5;path(s.prog);ctx.stroke();ctx.restore()}
        // 終點杯子
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x2,s.y2,this.R*.62,0,7);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=4;ctx.stroke();coupe(s.x2,s.y2+16,.62,s.prog*.9,{});
        if(n.hit&&n.hit!=='miss'){if(this.drag&&this.drag.n===n){const b=this.sp(s,s.prog);ctx.globalAlpha=1;
            ctx.save();ctx.shadowColor='#ffe08a';ctx.shadowBlur=22;ctx.strokeStyle='#ffe08a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(b.x,b.y,this.R*.9+Math.sin(t*30)*2,0,7);ctx.stroke();ctx.restore();
            // 時限：終點外圈慢慢縮
            const lim=Math.max(s.dur*1.6,s.dur+.8),left=Math.max(0,(n.t+lim-t)/lim);ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x2,s.y2,this.R*(.7+left*.9),0,7);ctx.stroke()}
          ctx.restore();continue}
      }
      // 主圈
      const g=ctx.createRadialGradient(n.x,n.y-10,6,n.x,n.y,this.R);g.addColorStop(0,'#fffaf0');g.addColorStop(1,c);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(n.x,n.y,this.R,0,7);ctx.fill();
      ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke();
      if(n.type==='f'){const an=Math.atan2(n.dir[1],n.dir[0]);ctx.save();ctx.translate(n.x,n.y);ctx.rotate(an);ctx.fillStyle='#7a2048';
          ctx.beginPath();ctx.moveTo(34,0);ctx.lineTo(4,-26);ctx.lineTo(4,-11);ctx.lineTo(-28,-11);ctx.lineTo(-28,11);ctx.lineTo(4,11);ctx.lineTo(4,26);ctx.closePath();ctx.fill();
          // 箭頭外面的提示：往外的小三角
          ctx.fillStyle='#fff';ctx.globalAlpha*=.8+.2*Math.sin(t*12);ctx.beginPath();ctx.moveTo(this.R+26,0);ctx.lineTo(this.R+10,-12);ctx.lineTo(this.R+10,12);ctx.closePath();ctx.fill();ctx.restore()}
      else if(this.pc)text(keyName(this.KEYS[n.owner]),n.x,n.y+2,keyName(this.KEYS[n.owner]).length>1?24:40,'#7a2048');
      if(n.path&&!n.hit){const lb='滑',bx=n.x+this.R*.8,by=n.y-this.R*.8;ctx.fillStyle='#7a2048';rr(bx-(lb.length*11+8),by-15,lb.length*22+16,30,15);ctx.fill();text(lb,bx,by+1,18,'#fff','center',0)}
      // 縮小的金框
      if(d>0){const rr2=this.R*(1+2.2*d/this.AR),now=d<.045;ctx.strokeStyle=now?'#fff':'#ffd25a';ctx.lineWidth=now?7:4;
        if(now){ctx.shadowColor='#ffe08a';ctx.shadowBlur=18}ctx.beginPath();ctx.arc(n.x,n.y,rr2,0,7);ctx.stroke();ctx.shadowBlur=0}
      ctx.restore();
    }
    for(const tr of this.trail){const u=1-tr.t/.35;ctx.save();ctx.globalAlpha=1-u;ctx.strokeStyle='#fff6c8';ctx.lineCap='round';ctx.lineWidth=this.R*.9*(1-u)+4;ctx.shadowColor='#ffe08a';ctx.shadowBlur=20;
      ctx.beginPath();ctx.moveTo(tr.x,tr.y);ctx.lineTo(tr.x+tr.dx*(60+u*160),tr.y+tr.dy*(60+u*160));ctx.stroke();ctx.restore()}
    // 打中的圈圈放大淡出、香檳泡泡往上飄
    for(const q of this.pop){const u=q.t/.28;ctx.save();ctx.globalAlpha=(1-u)*.8;ctx.fillStyle=q.p===3?'#fff3c4':q.c;ctx.beginPath();ctx.arc(q.x,q.y,this.R*(1+u*.45),0,7);ctx.fill();ctx.restore()}
    ctx.save();for(const b of this.bubs){ctx.globalAlpha=Math.min(1,b.t*2)*.8;ctx.strokeStyle='#fff6d0';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.stroke();ctx.fillStyle='rgba(255,230,150,.35)';ctx.fill()}ctx.restore();
    for(const r of this.rings){if(r.t<0)continue;const a=1-r.t/.55;ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=r.c;ctx.lineWidth=r.w*a+1;ctx.beginPath();ctx.arc(r.x,r.y,this.R*(1+r.t*1.8),0,7);ctx.stroke();ctx.restore()}
    // 完美：金色光芒放射
    if(this.stars)for(const s of this.stars){const u=1-s.t/.55;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(u*.6);ctx.globalAlpha=1-u;ctx.strokeStyle='#ffe08a';ctx.lineWidth=6*(1-u)+1;ctx.lineCap='round';
      for(let i=0;i<8;i++){const a=i*Math.PI/4,r1=this.R*(.9+u*.6),r2=this.R*(1.3+u*1.2)*(i%2?.8:1);ctx.beginPath();ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);ctx.stroke()}ctx.restore()}
    for(const f of this.fx){const age=.9-f.t,pop=1+Math.max(0,.12-age)*5,base=f.pts===3?46:f.pts===0?22:26,y=f.y-this.R-18-Math.min(age,.3)*60;
      ctx.save();ctx.globalAlpha=Math.min(1,f.t*3);
      if(f.pts===3){ctx.shadowColor='#ffb02e';ctx.shadowBlur=20;text(f.s,f.x,y,Math.round(base*pop),'#fff6c8','center',8);ctx.shadowBlur=0;text(f.s,f.x,y,Math.round(base*pop),'#ffe08a','center',0)}
      else text(f.s,f.x,y,Math.round(base*pop),f.s==='沒接到'||f.s==='灑了'?'#c9b0ff':'#ffd0e2','center',6);
      if(f.el)text(f.el,f.x,y+26,16,f.el==='早'?'#9fd8ff':'#ffb38a','center',4);
      ctx.restore()}
    if(lit)spotlight(lit);
    drawSparks(dt);
    ctx.restore();
    if(this.flash>0){const g=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.8);g.addColorStop(0,'rgba(120,60,160,0)');g.addColorStop(1,`rgba(120,60,160,${this.flash*2})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
    // 倒數：前奏 4 拍「準備好了嗎」，接著 3、2、1、開始！每拍跳出來
    if(this.state==='play'&&t<B[9]){
      ctx.fillStyle='rgba(15,0,25,.35)';ctx.fillRect(0,0,W,H);
      const since=t-B[bi],p=Math.max(0,1-since/.16);
      if(t<B[5]){const pulse=1+.06*Math.max(0,1-since/.3);sticker('準備好了嗎？',W/2,H/2-20,Math.round(56*pulse),'#d62f55')}
      else{const c=['3','2','1','開始！'][bi-5];sticker(c,W/2,H/2-20,Math.round((c.length>1?110:170)*(1+.45*p)),c.length>1?'#d62f55':'#5a1a4a')}
    }
    if(this.big){const a=Math.min(1,this.big.t*2.5),s=1+Math.max(0,this.big.t-.8)*2.5;ctx.save();ctx.globalAlpha=a;sticker(this.big.s,W/2,H/2-40,Math.round(64*s),'#d62f55');ctx.restore()}
    // 左上角：剩餘時間和進度條，下面是連擊
    if(this.state==='play'||this.state==='end'){
      const B=this.B||SONG.beats,start=B[13]-this.AR,end=this.endAt,left=Math.max(0,Math.ceil(end-t)),p=Math.max(0,Math.min(1,(t-start)/(end-start)));
      const mm=Math.floor(left/60),ss=String(left%60).padStart(2,'0');
      slab(24,14,186,60,'rgba(29,10,38,.88)');
      text(`剩 ${mm}:${ss}`,42,36,22,left<=10&&this.state==='play'?'#ffb3cb':'#fff','left',4);text(DIFF[this.diff].name,196,36,16,'#ffe3a3','right');
      ctx.fillStyle='rgba(255,255,255,.18)';rr(42,56,150,7,4);ctx.fill();ctx.fillStyle='#ffe08a';rr(42,56,Math.max(4,150*p),7,4);ctx.fill();
      const cs=1+this.comboPop*2;text(`連擊 ${this.combo}`,42,98,Math.round(20*cs),this.combo>=10?'#ffe08a':'#ffd0e2','left',5)}
    if(this.state==='talk')talk(this.line[0],this.line[1],'點一下繼續');
    if(this.state==='noaudio')talk('','這個瀏覽器沒辦法播聲音，香檳 call 玩不了。');
    if(this.state==='loading')talk('','音樂載入中……');
    drawConfetti(dt);
    if(this.state==='end'&&this.endT>.6)result(this.res,dt);
    if(this.state==='end')this.endT+=dt;
  },
};
const OFFKEY='mirage_xmas_call_offset_v3'; // v1、v2 被自動調過，不能沿用
// 圈圈速度：從出現到縮好要幾秒。歌不會變快，只是圈圈比較晚出現、縮得比較快
const spd={T:[1.45,1.2,1,.85,.72,.6,.5],v:3,get ar(){return this.T[this.v-1]},set(v){this.v=Math.max(1,Math.min(this.T.length,v));try{localStorage.setItem('mirage_xmas_call_speed_v1',this.v)}catch(e){}if(G===Osu)Osu.AR=this.ar;spdShow()}};
try{const v=+localStorage.getItem('mirage_xmas_call_speed_v1');if(v>=1&&v<=7)spd.v=v}catch(e){}
function spdShow(){document.querySelectorAll('.spdv').forEach(e=>e.textContent=spd.v)}
const syncOff={v:0,manual:false,set(v,man){this.v=Math.max(-.2,Math.min(.35,Math.round(v*1000)/1000));this.manual=man;try{localStorage.setItem(OFFKEY,JSON.stringify([this.v,man?1:0]))}catch(e){}}};
try{const q=JSON.parse(localStorage.getItem(OFFKEY)||'null');if(q&&isFinite(q[0])){syncOff.v=q[0];syncOff.manual=!!q[1]}}catch(e){}
const CHART=[[0,7.798,'t',0,0],[0,8.093,'t',0,0],[0,8.381,'t',0,0],[0,8.963,'t',0,0],[0,9.258,'t',0,0],[0,9.545,'t',0,0],[0,9.735,'t',0,0],[1,10.127,'t',0,0],[1,10.422,'t',0,0],[1,10.71,'t',0,0],[1,11.292,'t',0,0],[1,11.587,'t',0,0],[1,11.874,'t',0,0],[1,12.169,'t',0,0],[2,12.456,'t',0,0],[2,12.751,'t',0,0],[2,13.039,'t',0,0],[2,13.228,'t',0,0],[2,13.518,'t',0,0],[2,14.203,'t',0,0],[2,14.498,'t',0,0],[3,14.786,'t',0,0],[3,15.081,'t',0,0],[3,15.368,'t',0,0],[3,15.663,'t',0,0],[3,15.95,'t',0,0],[3,16.245,'t',0,0],[3,16.533,'t',0,0],[3,16.828,'t',0,0],[4,17.115,'t',0,0],[4,17.41,'t',0,0],[4,17.697,'t',0,0],[4,17.887,'t',0,0],[4,18.28,'t',0,0],[4,18.575,'t',0,0],[4,18.862,'t',0,0],[4,19.052,'t',0,0],[5,19.445,'d',1.165,0],[5,20.905,'t',0,0],[5,21.192,'t',0,0],[6,21.775,'t',0,0],[6,22.07,'t',0,0],[6,22.357,'t',0,0],[6,22.837,'t',0,0],[6,23.235,'t',0,0],[6,23.523,'t',0,0],[6,23.712,'t',0,0],[7,24.105,'t',0,0],[7,24.4,'t',0,0],[7,24.688,'t',0,0],[7,25.27,'t',0,0],[7,25.565,'t',0,0],[7,25.853,'t',0,0],[7,26.148,'t',0,0],[8,26.436,'t',0,0],[8,27.018,'t',0,0],[8,27.208,'t',0,0],[8,27.498,'t',0,0],[8,27.79,'t',0,0],[8,28.081,'t',0,0],[8,28.373,'t',0,0],[9,28.766,'d',1.165,0],[9,30.226,'t',0,0],[9,30.513,'t',0,0],[9,30.808,'t',0,0],[10,31.096,'t',0,0],[10,31.678,'t',0,0],[10,31.868,'t',0,0],[10,32.158,'t',0,0],[10,32.45,'t',0,0],[10,32.843,'t',0,0],[10,33.138,'t',0,0],[11,33.425,'t',0,0],[11,34.008,'t',0,0],[11,34.488,'t',0,0],[11,35.172,'t',0,0],[12,35.755,'t',0,0],[12,36.337,'t',0,0],[12,36.526,'t',0,0],[12,36.816,'t',0,0],[12,37.108,'t',0,0],[12,37.501,'t',0,0],[12,37.69,'t',0,0],[13,38.083,'d',1.164,0],[13,39.829,'t',0,0],[13,40.124,'t',0,0],[14,40.411,'t',0,0],[14,40.992,'t',0,0],[14,41.472,'t',0,0],[14,41.763,'t',0,0],[14,42.156,'t',0,0],[14,42.345,'t',0,0],[15,42.737,'t',0,0],[15,43.319,'t',0,0],[15,43.614,'t',0,0],[15,44.09,'t',0,0],[15,44.482,'t',0,0],[15,44.776,'t',0,0],[16,45.063,'d',1.163,0],[16,46.807,'t',0,0],[17,47.388,'t',0,0],[17,47.969,'t',0,0],[17,49.131,'t',0,0],[18,49.712,'t',0,0],[18,50.293,'t',0,0],[18,50.771,'t',0,0],[18,51.454,'t',0,0],[18,51.643,'t',0,0],[19,52.035,'t',0,0],[19,52.329,'t',0,0],[19,52.615,'t',0,0],[19,52.804,'t',0,0],[19,53.196,'t',0,0],[19,53.49,'t',0,0],[19,53.776,'t',0,0],[20,54.357,'t',0,0],[20,54.937,'t',0,0],[20,55.415,'t',0,0],[20,56.098,'t',0,0],[20,56.286,'t',0,0],[21,56.678,'d',1.16,0],[21,58.418,'t',0,0],[22,58.998,'t',0,0],[22,59.578,'t',0,0],[22,60.157,'t',0,0],[22,60.737,'t',0,0],[22,60.926,'t',0,0],[23,61.317,'t',0,0],[23,61.611,'t',0,0],[23,61.897,'t',0,0],[23,62.085,'t',0,0],[23,62.476,'t',0,0],[23,62.77,'t',0,0],[23,63.056,'t',0,0],[23,63.349,'t',0,0],[24,63.635,'d',1.159,0],[24,65.374,'t',0,0],[24,65.562,'t',0,0],[25,65.953,'t',0,0],[25,66.247,'t',0,0],[25,66.532,'t',0,0],[25,66.826,'t',0,0],[25,67.112,'t',0,0],[25,67.405,'t',0,0],[25,67.691,'t',0,0],[25,67.88,'t',0,0],[26,68.27,'t',0,0],[26,68.564,'t',0,0],[26,68.85,'t',0,0],[26,69.038,'t',0,0],[26,69.429,'t',0,0],[26,69.617,'t',0,0],[26,70.008,'t',0,0],[26,70.196,'t',0,0],[27,70.587,'t',0,0],[27,70.88,'t',0,0],[27,71.166,'t',0,0],[27,71.459,'t',0,0],[27,71.745,'t',0,0],[27,72.038,'t',0,0],[27,72.324,'t',0,0],[27,72.513,'t',0,0],[28,72.903,'t',0,0],[28,73.197,'t',0,0],[28,73.482,'t',0,0],[28,73.671,'t',0,0],[28,73.959,'t',0,0],[28,74.25,'t',0,0],[28,74.64,'t',0,0],[28,74.828,'t',0,0],[29,75.219,'d',1.158,0],[29,76.854,'t',0,0],[29,77.144,'t',0,0],[30,77.535,'t',0,0],[30,77.828,'t',0,0],[30,78.113,'t',0,0],[30,78.302,'t',0,0],[30,78.59,'t',0,0],[30,78.88,'t',0,0],[30,79.271,'t',0,0],[30,79.459,'t',0,0],[31,79.85,'t',0,0],[31,80.143,'t',0,0],[31,80.428,'t',0,0],[31,80.617,'t',0,0],[31,80.905,'t',0,0],[31,81.3,'t',0,0],[31,81.586,'t',0,0],[31,81.774,'t',0,0],[32,82.165,'t',0,0],[32,82.353,'t',0,0],[32,82.743,'t',0,0],[32,82.931,'t',0,0],[32,83.322,'t',0,0],[32,83.901,'t',0,0],[32,84.194,'t',0,0],[33,84.479,'t',0,0],[33,85.058,'t',0,0],[33,85.351,'t',0,0],[33,85.636,'t',0,0],[33,85.824,'t',0,0],[33,86.215,'t',0,0],[33,86.403,'t',0,0],[34,86.793,'t',0,0],[34,87.372,'t',0,0],[34,87.56,'t',0,0],[34,87.848,'t',0,0],[34,88.138,'t',0,0],[34,88.529,'t',0,0],[34,88.822,'t',0,0],[35,89.107,'d',1.157,0],[35,90.842,'t',0,0],[35,91.03,'t',0,0],[36,91.42,'t',0,0],[36,91.999,'t',0,0],[36,92.187,'t',0,0],[36,92.577,'t',0,0],[36,92.765,'t',0,0],[36,93.155,'t',0,0],[36,93.448,'t',0,0],[37,93.733,'t',0,0],[37,94.311,'t',0,0],[37,94.604,'t',0,0],[37,94.889,'t',0,0],[37,95.182,'t',0,0],[37,95.467,'t',0,0],[37,95.655,'t',0,0],[38,96.045,'d',1.156,0],[38,97.779,'t',0,0],[38,98.071,'t',0,0],[39,98.357,'t',0,0],[39,98.934,'t',0,0],[39,99.227,'t',0,0],[39,99.512,'t',0,0],[39,99.804,'t',0,0],[39,100.089,'t',0,0],[39,100.277,'t',0,0],[40,100.667,'t',0,0],[40,101.244,'t',0,0],[40,101.537,'t',0,0],[40,101.822,'t',0,0],[40,102.01,'t',0,0],[40,102.399,'t',0,0],[40,102.692,'t',0,0],[41,102.977,'d',1.154,0],[41,104.708,'t',0,0],[42,105.285,'t',0,0],[42,105.862,'t',0,0],[42,106.439,'t',0,0],[42,107.016,'t',0,0],[42,107.203,'t',0,0],[43,107.592,'t',0,0],[43,108.068,'t',0,0],[43,109.322,'t',0,0],[44,109.899,'d',1.153,0],[44,111.628,'t',0,0],[44,111.92,'t',0,0],[45,112.204,'t',0,0],[45,112.78,'t',0,0],[45,112.968,'t',0,0],[45,113.255,'t',0,0],[45,113.648,'t',0,0],[45,113.932,'t',0,0],[45,114.224,'t',0,0],[46,114.508,'t',0,0],[46,114.8,'t',0,0],[46,115.084,'t',0,0],[46,115.376,'t',0,0],[46,115.66,'t',0,0],[46,115.952,'t',0,0],[46,116.236,'t',0,0],[46,116.528,'t',0,0],[47,116.812,'t',0,0],[47,117.388,'t',0,0],[47,117.575,'t',0,0],[47,117.964,'t',0,0],[47,118.151,'t',0,0],[47,118.54,'t',0,0],[47,118.727,'t',0,0],[47,119.014,'t',0,0]];
// 譜面（2026-12-22 重做）：這首歌會從 103.0 慢慢變快到 104.2 BPM，拍點用鼓的起音逐拍擬合（誤差中位數 4.7 毫秒）
// 抹茶用抓拍子工具確認過「每一拍都響」有對上。節奏以穩定的每一拍為底，不跳拍：簡單隔一拍一顆，中等每拍一顆（每 4 小節最後空一拍），困難每拍一顆再加後半拍
const CHARTS={easy:[[0,7.798,'t',0,0],[1,10.127,'t',0,0],[1,10.71,'t',0,0],[1,11.292,'t',0,0],[1,11.874,'t',0,0],[2,12.456,'t',0,0],[2,13.039,'t',0,0],[2,14.203,'t',0,0],[3,14.786,'t',0,0],[3,15.368,'t',0,0],[3,15.95,'t',0,0],[3,16.533,'t',0,0],[4,17.115,'t',0,0],[4,17.697,'t',0,0],[5,19.445,'d',1.165,0],[5,21.192,'t',0,0],[6,21.775,'t',0,0],[6,22.357,'t',0,0],[6,23.523,'t',0,0],[7,24.105,'t',0,0],[7,24.688,'t',0,0],[7,25.27,'t',0,0],[7,25.853,'t',0,0],[8,26.436,'t',0,0],[8,28.081,'t',0,0],[9,28.766,'t',0,0],[9,29.348,'t',0,0],[9,30.513,'t',0,0],[10,31.096,'t',0,0],[10,31.678,'t',0,0],[10,32.843,'t',0,0],[11,33.425,'t',0,0],[11,34.008,'t',0,0],[11,35.172,'t',0,0],[12,35.755,'t',0,0],[12,36.337,'t',0,0],[12,37.501,'t',0,0],[13,38.083,'d',1.164,0],[13,39.829,'t',0,0],[14,40.411,'t',0,0],[14,42.156,'t',0,0],[15,42.737,'t',0,0],[15,44.482,'t',0,0],[16,45.063,'d',1.163,0],[17,47.388,'t',0,0],[17,47.969,'t',0,0],[18,49.712,'t',0,0],[18,50.293,'t',0,0],[18,51.454,'t',0,0],[19,52.035,'t',0,0],[19,52.615,'t',0,0],[19,53.776,'t',0,0],[20,54.357,'t',0,0],[20,54.937,'t',0,0],[20,56.098,'t',0,0],[21,56.678,'d',1.16,0],[22,58.998,'t',0,0],[22,59.578,'t',0,0],[23,61.317,'t',0,0],[23,61.897,'t',0,0],[23,62.476,'t',0,0],[23,63.056,'t',0,0],[24,63.635,'d',1.159,0],[24,65.374,'t',0,0],[25,65.953,'t',0,0],[25,66.532,'t',0,0],[25,67.112,'t',0,0],[25,67.691,'t',0,0],[26,68.27,'t',0,0],[26,68.85,'t',0,0],[26,69.429,'t',0,0],[26,70.008,'t',0,0],[27,70.587,'t',0,0],[27,71.166,'t',0,0],[27,71.745,'t',0,0],[27,72.324,'t',0,0],[28,72.903,'t',0,0],[28,73.482,'t',0,0],[28,74.64,'t',0,0],[29,75.219,'t',0,0],[29,75.798,'t',0,0],[29,76.854,'t',0,0],[30,77.535,'t',0,0],[30,78.113,'t',0,0],[30,78.692,'t',0,0],[30,79.271,'t',0,0],[31,79.85,'t',0,0],[31,80.428,'t',0,0],[31,81.007,'t',0,0],[31,81.586,'t',0,0],[32,82.165,'t',0,0],[32,82.743,'t',0,0],[32,83.322,'t',0,0],[32,83.901,'t',0,0],[33,84.479,'t',0,0],[33,85.058,'t',0,0],[33,85.636,'t',0,0],[33,86.215,'t',0,0],[34,86.793,'t',0,0],[34,87.372,'t',0,0],[34,88.529,'t',0,0],[35,89.107,'d',1.157,0],[36,91.42,'t',0,0],[36,91.999,'t',0,0],[36,92.577,'t',0,0],[36,93.155,'t',0,0],[37,93.733,'t',0,0],[37,94.311,'t',0,0],[37,94.889,'t',0,0],[37,95.467,'t',0,0],[38,96.045,'t',0,0],[38,96.623,'t',0,0],[38,97.201,'t',0,0],[38,97.779,'t',0,0],[39,98.357,'t',0,0],[39,98.934,'t',0,0],[39,100.089,'t',0,0],[40,100.667,'t',0,0],[40,101.244,'t',0,0],[40,102.399,'t',0,0],[41,102.977,'d',1.154,0],[42,105.285,'t',0,0],[43,107.592,'t',0,0],[44,109.899,'d',1.153,0],[44,111.628,'t',0,0],[45,112.204,'t',0,0],[45,112.78,'t',0,0],[45,113.932,'t',0,0],[46,114.508,'t',0,0],[46,115.084,'t',0,0],[46,116.236,'t',0,0],[47,116.812,'t',0,0],[47,117.388,'t',0,0],[47,117.964,'t',0,0],[47,118.54,'t',0,0]],
normal:[[0,7.798,'t',0,0],[0,8.093,'t',0,0],[0,8.381,'t',0,0],[0,8.963,'t',0,0],[0,9.545,'t',0,0],[1,10.127,'t',0,0],[1,10.71,'t',0,0],[1,11.292,'t',0,0],[1,11.874,'t',0,0],[2,12.456,'t',0,0],[2,12.751,'t',0,0],[2,13.039,'t',0,0],[2,13.518,'t',0,0],[2,14.203,'t',0,0],[2,14.498,'t',0,0],[3,14.786,'t',0,0],[3,15.081,'t',0,0],[3,15.368,'t',0,0],[3,15.95,'t',0,0],[3,16.533,'t',0,0],[3,16.828,'t',0,0],[4,17.115,'t',0,0],[4,17.697,'t',0,0],[4,18.28,'t',0,0],[4,18.862,'t',0,0],[5,19.445,'d',1.165,0],[5,21.192,'t',0,0],[6,21.775,'t',0,0],[6,22.357,'t',0,0],[6,22.837,'t',0,0],[6,23.523,'t',0,0],[7,24.105,'t',0,0],[7,24.688,'t',0,0],[7,25.27,'t',0,0],[7,25.853,'t',0,0],[8,26.436,'t',0,0],[8,27.018,'t',0,0],[8,27.498,'t',0,0],[8,27.79,'t',0,0],[8,28.081,'t',0,0],[8,28.373,'t',0,0],[9,28.766,'d',1.165,0],[9,30.513,'t',0,0],[9,30.808,'t',0,0],[10,31.096,'t',0,0],[10,31.678,'t',0,0],[10,32.158,'t',0,0],[10,32.843,'t',0,0],[11,33.425,'t',0,0],[11,34.008,'t',0,0],[11,34.488,'t',0,0],[11,35.172,'t',0,0],[12,35.755,'t',0,0],[12,36.337,'t',0,0],[12,36.816,'t',0,0],[12,37.501,'t',0,0],[13,38.083,'d',1.164,0],[13,39.829,'t',0,0],[14,40.411,'t',0,0],[14,40.992,'t',0,0],[14,41.472,'t',0,0],[14,42.156,'t',0,0],[15,42.737,'t',0,0],[15,43.319,'t',0,0],[15,43.614,'t',0,0],[15,44.482,'t',0,0],[15,44.776,'t',0,0],[16,45.063,'d',1.163,0],[17,47.388,'t',0,0],[17,47.969,'t',0,0],[17,49.131,'t',0,0],[18,49.712,'t',0,0],[18,50.293,'t',0,0],[18,50.771,'t',0,0],[18,51.454,'t',0,0],[19,52.035,'t',0,0],[19,52.329,'t',0,0],[19,52.615,'t',0,0],[19,53.196,'t',0,0],[19,53.776,'t',0,0],[20,54.357,'t',0,0],[20,54.937,'t',0,0],[20,56.098,'t',0,0],[21,56.678,'d',1.16,0],[21,58.418,'t',0,0],[22,58.998,'t',0,0],[22,59.578,'t',0,0],[22,60.737,'t',0,0],[23,61.317,'t',0,0],[23,61.611,'t',0,0],[23,61.897,'t',0,0],[23,62.476,'t',0,0],[23,62.77,'t',0,0],[23,63.056,'t',0,0],[23,63.349,'t',0,0],[24,63.635,'d',1.159,0],[24,65.374,'t',0,0],[25,65.953,'t',0,0],[25,66.247,'t',0,0],[25,66.532,'t',0,0],[25,66.826,'t',0,0],[25,67.112,'t',0,0],[25,67.405,'t',0,0],[25,67.691,'t',0,0],[25,67.984,'t',0,0],[26,68.27,'t',0,0],[26,68.85,'t',0,0],[26,69.429,'t',0,0],[26,69.906,'t',0,0],[26,70.196,'t',0,0],[27,70.587,'t',0,0],[27,70.88,'t',0,0],[27,71.166,'t',0,0],[27,71.459,'t',0,0],[27,71.745,'t',0,0],[27,72.038,'t',0,0],[27,72.324,'t',0,0],[28,72.903,'t',0,0],[28,73.482,'t',0,0],[28,73.959,'t',0,0],[28,74.64,'t',0,0],[29,75.219,'d',1.158,0],[29,76.854,'t',0,0],[30,77.535,'t',0,0],[30,77.828,'t',0,0],[30,78.113,'t',0,0],[30,78.59,'t',0,0],[30,78.88,'t',0,0],[30,79.271,'t',0,0],[31,79.85,'t',0,0],[31,80.143,'t',0,0],[31,80.428,'t',0,0],[31,80.905,'t',0,0],[31,81.3,'t',0,0],[31,81.586,'t',0,0],[31,81.879,'t',0,0],[32,82.165,'t',0,0],[32,82.743,'t',0,0],[32,83.322,'t',0,0],[32,83.901,'t',0,0],[33,84.479,'t',0,0],[33,85.058,'t',0,0],[33,85.636,'t',0,0],[33,86.215,'t',0,0],[34,86.793,'t',0,0],[34,87.372,'t',0,0],[34,87.848,'t',0,0],[34,88.138,'t',0,0],[34,88.529,'t',0,0],[35,89.107,'d',1.157,0],[35,90.842,'t',0,0],[36,91.42,'t',0,0],[36,91.999,'t',0,0],[36,92.577,'t',0,0],[36,93.155,'t',0,0],[36,93.448,'t',0,0],[37,93.733,'t',0,0],[37,94.311,'t',0,0],[37,94.604,'t',0,0],[37,94.889,'t',0,0],[37,95.655,'t',0,0],[38,96.045,'d',1.156,0],[38,97.779,'t',0,0],[39,98.357,'t',0,0],[39,98.934,'t',0,0],[39,99.512,'t',0,0],[39,100.089,'t',0,0],[40,100.667,'t',0,0],[40,101.244,'t',0,0],[40,101.537,'t',0,0],[40,101.822,'t',0,0],[40,102.399,'t',0,0],[40,102.692,'t',0,0],[41,102.977,'d',1.154,0],[42,105.285,'t',0,0],[42,105.862,'t',0,0],[42,106.439,'t',0,0],[42,107.016,'t',0,0],[43,107.592,'t',0,0],[43,109.322,'t',0,0],[44,109.899,'d',1.153,0],[44,111.628,'t',0,0],[45,112.204,'t',0,0],[45,112.78,'t',0,0],[45,113.255,'t',0,0],[45,113.648,'t',0,0],[45,113.932,'t',0,0],[45,114.224,'t',0,0],[46,114.508,'t',0,0],[46,115.084,'t',0,0],[46,115.559,'t',0,0],[46,115.952,'t',0,0],[46,116.236,'t',0,0],[46,116.528,'t',0,0],[47,116.812,'t',0,0],[47,117.388,'t',0,0],[47,117.964,'t',0,0],[47,118.54,'t',0,0]]};
// 三種難度圈圈縮的速度一樣（抹茶說簡單變太慢），只差圈圈多寡和完美判定寬鬆度
const DIFF={easy:{name:'簡單',AR:1.45,PW:.13},normal:{name:'中等',AR:1.45,PW:.115},hard:{name:'困難',AR:1.45,PW:.1}};
const DIFFKEY='mirage_xmas_call_diff_v1';
const songVol=()=>.9*(window.BGM?BGM.vol():1);
window.addEventListener('musicvol',()=>{if(G&&G.g)G.g.gain.value=songVol()});
const SONG={src:'assets/bgm_ginza.mp3',beats:[0.2239, 0.8072, 1.3903, 1.9733, 2.5561, 3.1389, 3.7215, 4.3041, 4.8866, 5.469, 6.0514, 6.6338, 7.2161, 7.7984, 8.3806, 8.9629, 9.5451, 10.1274, 10.7096, 11.2919, 11.8741, 12.4564, 13.0386, 13.6209, 14.2032, 14.7856, 15.3679, 15.9503, 16.5326, 17.115, 17.6975, 18.2799, 18.8624, 19.4448, 20.0273, 20.6099, 21.1924, 21.7749, 22.3575, 22.9401, 23.5226, 24.1052, 24.6878, 25.2704, 25.853, 26.4356, 27.0181, 27.6007, 28.1833, 28.7658, 29.3483, 29.9309, 30.5134, 31.0958, 31.6783, 32.2607, 32.8431, 33.4255, 34.0078, 34.5901, 35.1723, 35.7546, 36.3367, 36.9189, 37.501, 38.083, 38.665, 39.2469, 39.8288, 40.4107, 40.9924, 41.5742, 42.1558, 42.7375, 43.319, 43.9005, 44.4819, 45.0633, 45.6446, 46.2259, 46.8071, 47.3882, 47.9692, 48.5502, 49.1312, 49.712, 50.2928, 50.8736, 51.4543, 52.0349, 52.6154, 53.1959, 53.7764, 54.3568, 54.9371, 55.5173, 56.0975, 56.6777, 57.2578, 57.8378, 58.4178, 58.9977, 59.5776, 60.1574, 60.7372, 61.3169, 61.8966, 62.4762, 63.0558, 63.6354, 64.2149, 64.7943, 65.3738, 65.9531, 66.5325, 67.1118, 67.6911, 68.2703, 68.8495, 69.4287, 70.0079, 70.587, 71.1661, 71.7452, 72.3242, 72.9032, 73.4822, 74.0612, 74.6401, 75.2191, 75.798, 76.3768, 76.9557, 77.5345, 78.1134, 78.6922, 79.271, 79.8497, 80.4285, 81.0072, 81.5859, 82.1646, 82.7432, 83.3219, 83.9005, 84.4791, 85.0577, 85.6363, 86.2148, 86.7933, 87.3718, 87.9502, 88.5287, 89.1071, 89.6855, 90.2638, 90.8421, 91.4204, 91.9986, 92.5768, 93.155, 93.7331, 94.3112, 94.8893, 95.4673, 96.0452, 96.6231, 97.201, 97.7788, 98.3565, 98.9342, 99.5119, 100.0895, 100.667, 101.2445, 101.8219, 102.3992, 102.9765, 103.5537, 104.1309, 104.708, 105.285, 105.8619, 106.4388, 107.0156, 107.5924, 108.169, 108.7457, 109.3222, 109.8987, 110.4751, 111.0514, 111.6277, 112.204, 112.7802, 113.3563, 113.9324, 114.5084, 115.0844, 115.6604, 116.2363, 116.8122, 117.3881, 117.964, 118.5399, 119.1158, 119.6917, 120.2676, 120.8436, 121.4196, 121.9957, 122.5718, 123.148],buf:null,p:null};
// 聖誕鈴：預先合成好的雪橇鈴（一下搖晃好幾顆鈴鐺）；一般點擊用小的，連擊、倒好了用大的
const BELL={};
function loadBells(){const a=audio();if(!a||BELL.p)return BELL.p;BELL.p=Promise.all(['sleigh','sleigh_big'].map(n=>fetch(`assets/${n}.wav`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>a.decodeAudioData(b,ok,ng))).then(buf=>BELL[n]=buf))).catch(()=>{});return BELL.p}
// 圈圈的鈴聲：提前排好，一定準時踩在拍子上（等按了才放會慢一個喇叭延遲，聽起來就不在拍上）
const cue={GHOST:.26,
  plan(g){if(!AC||!BELL.sleigh)return;const now=AC.currentTime;
    for(const q of g.subs){const at=g.t0+q.t;if(at>now+.25)break;if(q.cue||at<now-.005)continue;const s=AC.createBufferSource(),v=AC.createGain();s.buffer=BELL.sleigh;v.gain.value=this.GHOST;s.connect(v).connect(AC.destination);s.start(Math.max(at,now));q.cue={s,v,at}}
    for(const n of g.notes){const at=g.t0+n.t;if(at>now+.25)break;if(n.cue||n.hit||at<now-.005)continue;
    const s=AC.createBufferSource(),v=AC.createGain();s.buffer=BELL.sleigh;v.gain.value=this.GHOST;s.connect(v).connect(AC.destination);s.start(Math.max(at,now));n.cue={s,v,at}}},
  // 按到了：還沒響就調大聲，正在響也補上去
  up(n,vol){if(!n.cue)return false;const now=AC.currentTime;n.cue.v.gain.cancelScheduledValues(now);n.cue.v.gain.setTargetAtTime(vol,now,.004);return now-n.cue.at<.09},
  // 來不及準時響的聲音，排到下一個半拍再響
  wait(g,at){const now=AC.currentTime,x=g.t0+at;if(x>=now-.012)return Math.max(0,x-now);const s=now-g.t0,B=g.B;for(let i=0;i<B.length-1;i++)for(const b of[B[i],(B[i]+B[i+1])/2])if(b>=s)return b-s;return 0},
  clear(g){for(const n of[...(g.notes||[]),...(g.subs||[])])if(n.cue){try{n.cue.s.stop()}catch(e){}n.cue=null}}};
function bell(big=false,vol=.5,rate=1,when=0){const a=AC,buf=BELL[big?'sleigh_big':'sleigh'];if(!a||!buf){jingle(vol*.18,rate,big?5:3);return}
  const s=a.createBufferSource(),g=a.createGain();s.buffer=buf;s.playbackRate.value=rate*(0.97+Math.random()*.06);g.gain.value=vol;s.connect(g).connect(a.destination);s.start(a.currentTime+when)}
// 跟著歌的和弦：每兩拍一個和弦（librosa 從歌裡抓的），三個角色的鍵分別是和弦的根音、三音、五音，怎麼按都和音樂合得起來
const CHORDS=[[7.184,8,0],[8.372,8,0],[9.559,0,0],[10.734,0,0],[11.900,4,1],[13.063,4,1],[14.227,9,1],[15.393,9,1],[16.559,4,1],[17.725,2,1],[18.890,5,0],[20.054,5,0],[21.221,7,0],[22.384,9,1],[23.549,2,1],[24.692,2,1],[25.837,8,0],[26.989,8,0],[28.154,7,0],[29.331,0,0],[30.516,4,1],[31.703,4,1],[32.867,4,0],[34.031,7,0],[35.196,9,1],[36.360,2,1],[37.524,5,0],[38.689,5,0],[39.853,4,1],[41.018,0,0],[42.184,2,1],[43.349,5,0],[44.515,7,0],[45.678,9,1],[46.840,7,0],[48.004,4,1],[49.165,7,0],[50.327,4,1],[51.488,9,1],[52.648,9,1],[53.808,7,0],[54.969,9,1],[56.128,9,0],[57.288,5,0],[58.449,5,0],[59.607,9,1],[60.767,2,1],[61.928,5,0],[63.086,8,0],[64.241,8,0],[65.398,8,0],[66.555,7,0],[67.711,0,0],[68.868,0,0],[70.031,0,0],[71.189,4,0],[72.348,9,0],[73.506,9,1],[74.665,8,0],[75.823,2,1],[76.981,5,0],[78.138,9,1],[79.297,4,1],[80.454,9,1],[81.611,2,1],[82.769,2,1],[83.927,5,1],[85.085,8,0],[86.243,8,0],[87.402,0,0],[88.560,10,0],[89.715,4,0],[90.871,9,1],[92.028,9,1],[93.185,7,1],[94.342,2,1],[95.499,5,0],[96.654,5,0],[97.810,4,1],[98.965,9,1],[100.119,4,1],[101.275,2,1],[102.429,9,1],[103.584,10,0],[104.739,10,1],[105.894,10,1],[107.047,7,1],[108.199,8,0],[109.350,8,0],[110.502,8,0],[111.654,5,1],[112.806,5,1],[113.958,10,1],[115.111,10,1],[116.262,10,1],[117.414,3,0],[118.566,8,0],[119.719,6,0],[120.871,5,1],[122.023,10,1]];
function laneMidi(time,lane){let c=CHORDS[0];for(const x of CHORDS){if(x[0]<=time+.05)c=x;else break}
  const iv=[0,c[2]?3:4,7][lane];let m=72+(c[1]+iv)%12;if(m<76)m+=12;return m}
function chime(midi,vol=.12,when=0){const a=AC;if(!a)return;const f=440*Math.pow(2,(midi-69)/12),t=a.currentTime+when;
  tone(f,t,.8,'sine',vol);tone(f*2.76,t,.22,'sine',vol*.28);tone(f*5.4,t,.09,'sine',vol*.1)}
// 有些瀏覽器（例如 iPhone）解 mp3 會在開頭多出幾十毫秒空白。拿歌裡一小段波形去比對，算出多了幾秒
const SONGFP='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';
function songPad(buf){try{
  const f=Int8Array.from(atob(SONGFP),c=>c.charCodeAt(0)),n=f.length,L=buf.getChannelData(0),Rr=buf.numberOfChannels>1?buf.getChannelData(1):L,k=buf.sampleRate/11025,M=1700,s=new Float32Array(n+2*M),o=9*11025-M,w=Math.max(1,Math.floor(k));
  for(let i=0;i<s.length;i++){const c=Math.round((o+i)*k);let v=0;for(let j=0;j<w;j++)v+=(L[c+j-(w>>1)]||0)+(Rr[c+j-(w>>1)]||0);s[i]=v}
  let best=0,at=M,ff=0;for(const v of f)ff+=v*v;
  for(let d=0;d<=2*M;d++){let a=0,e=1e-9;for(let i=0;i<n;i+=3){const v=s[d+i];a+=v*f[i];e+=v*v}const r=a/Math.sqrt(e*ff/3);if(r>best){best=r;at=d}}
  return best>.6?(at-M)/11025:0}catch(e){return 0}}
function loadSong(){loadBells();const a=audio();if(!a)return Promise.reject();if(!SONG.p)SONG.p=fetch(SONG.src).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,ng)=>a.decodeAudioData(b,ok,ng))).then(buf=>{SONG.buf=buf;SONG.pad=songPad(buf);return buf});return SONG.p}
const BUB=new Image();BUB.src='assets/ui_bubble_heart.png';

// ---------- 外框 ----------

// ---------- 香檳 call 練習：用示範動畫教「點」和「滑」，少用文字 ----------
// 三關：① 點（看示範再自己點 3 下）② 滑（看示範再自己滑 2 次）③ 連續（跟著節拍打一小段）
// 沒有分數、不會失敗，點太早或太晚就再來一次
const Drill={
  R:64,BEAT:.6,
  start(){audio();loadBells();this.pc=matchMedia('(pointer:fine)').matches;this.step=0;this.tries=0;this.state='play';this.fx=[];this.ptrs=new Map();this.drag=null;this.doneT=0;this.setup()},
  stop(){},
  // 時間從聲音的時鐘來；沒有聲音時退回畫面時間
  sync(dt){if(AC&&Clk.o!=null){if(this.c0==null){this.c0=AC.currentTime+.12}this.clock=Clk.at()-this.c0-syncOff.v}else this.clock+=dt},
  now(ts){return AC&&Clk.o!=null&&this.c0!=null?Clk.at(ts)-this.c0-syncOff.v:this.clock},
  setup(){this.clock=0;this.c0=null;this.lastTick=-1;this.notes=[];this.ok=0;this.fx.length=0;this.drag=null;this.phase='demo';this.ghost=null;this.mkDemo()},
  // 一顆圈圈：t 是該點的時間；tick 從 t-4 拍開始響
  note(t,x,y,owner,path){const n={t,x,y,owner,hit:null};if(path){const[x2,y2,bend,beats]=path,mx=(x+x2)/2,my=(y+y2)/2,nx=-(y2-y),ny=x2-x,nl=Math.hypot(nx,ny)||1;
      n.path={dur:beats*this.BEAT,x0:x,y0:y,x2,y2,cx:mx+nx/nl*bend,cy:my+ny/nl*bend,prog:0}}return n},
  mkDemo(){const B=this.BEAT,s=this.step;
    if(s===0)this.notes=[this.note(4*B,W/2,300,1)];
    else if(s===1)this.notes=[this.note(4*B,W/2-170,250,0,[W/2+170,330,70,2])];
    else{// 連續：七顆，第 9 拍是一條滑
      const L=[[4,250,250,0],[5,480,200,1],[6,710,250,2],[7,480,330,1],[9,230,330,0,[520,240,-60,2]],[13,730,260,2],[14,480,330,1]];
      this.notes=L.map(([b,x,y,o,pa])=>this.note(b*B,x,y,o,pa));this.phase='try'}
    this.endT=this.notes[this.notes.length-1].t+(this.notes[this.notes.length-1].path?this.notes[this.notes.length-1].path.dur:0)+.9},
  need(){return this.step===0?3:this.step===1?2:0},
  next(){// 下一顆（練習階段重新出一顆在不同位置）
    const B=this.BEAT,s=this.step,k=this.ok+this.tries;this.clock=0;this.c0=null;this.lastTick=-1;this.drag=null;
    const xs=[W/2-200,W/2+40,W/2+220,W/2-60];const x=xs[k%4],y=[260,320,230,300][k%4];
    this.notes=s===0?[this.note(4*B,x,y,k%3)]:[this.note(4*B,k%2?W/2+180:W/2-180,k%2?320:240,k%3,[k%2?W/2-160:W/2+160,k%2?230:330,(k%2?-1:1)*70,2])];
    this.endT=this.notes[0].t+(this.notes[0].path?this.notes[0].path.dur:0)+1.2},
  down(p){
    if(this.state!=='play'||this.phase==='demo'||this.phase==='wait')return;const t=this.now(p.ts);
    const id=p.id??'k';if(p.x!=null)this.ptrs.set(id,{x:p.x,y:p.y});
    for(const n of this.notes){if(n.hit)continue;const d=n.t-t;if(d>2.4*this.BEAT/1)break;
      if(p.key==null&&Math.hypot(p.x-n.x,p.y-n.y)>this.R*(p.mouse?1.15:1.4))continue;
      if(d>.22){this.say(n,'太早了','#9fd8ff');return}
      n.hit=Math.abs(d)<=.115?'perfect':'good';this.hitFx(n);
      if(n.path){this.drag={n,id:p.key!=null?'key:'+p.key:id,hold:p.key!=null}}
      else this.success(n);return}},
  move(p){const id=p.id??'k';if(!this.ptrs.has(id))return;this.ptrs.set(id,{x:p.x,y:p.y});
    if(this.drag&&!this.drag.hold&&this.drag.id===id){const s=this.drag.n.path;let best=-1,bd=1e9;
      for(let u=s.prog;u<=Math.min(1,s.prog+.35);u+=.01){const b=Osu.sp(s,u),dd=Math.hypot(p.x-b.x,p.y-b.y);if(dd<bd){bd=dd;best=u}}
      if(bd<this.R*1.5&&best>s.prog){const was=s.prog;s.prog=best;if(Math.floor(was*4)!==Math.floor(best*4)&&best<.95)bell(false,.16,1+best*.15);if(s.prog>=.95)this.dragEnd(true)}}},
  up(p){const id=p&&p.id!=null?p.id:null;if(id==null){this.ptrs.clear();if(this.drag)this.dragEnd(false);return}
    this.ptrs.delete(id);if(this.drag&&this.drag.id===id)this.dragEnd(false)},
  keyUp(k){if(this.drag&&this.drag.id==='key:'+k)this.dragEnd(this.drag.n.path.prog>=.85)},
  dragEnd(ok){const n=this.drag.n,s=n.path;this.drag=null;
    if(ok){s.prog=1;s.done=true;bell(true,.5);[0,1,2].forEach(i=>chime(laneMidi(10,i),.09,i*.06));burst(s.x2,s.y2,22,['#ffd36e','#fff']);this.fx.push({x:s.x2,y:s.y2,t:1,s:'倒好了！',c:'#ffe08a'});this.success(n,true)}
    else{s.fail=true;const b=Osu.sp(s,s.prog);this.fx.push({x:b.x,y:b.y,t:1,s:'放開了',c:'#c9b0ff'});this.miss(n,true)}},
  hitFx(n){const c=LANES[n.owner].c,w=AC&&this.c0!=null?Math.max(0,Math.min(.25,this.c0+n.t-AC.currentTime)):0;bell(false,n.hit==='perfect'?.5:.36,1,w);chime(laneMidi(10,n.owner),.12,w);burst(n.x,n.y,n.hit==='perfect'?24:14,[c,'#fff','#ffe08a']);
    this.fx.push({x:n.x,y:n.y,t:1,s:n.hit==='perfect'?'完美':'很好',c:n.hit==='perfect'?'#ffe08a':'#ffd0e2'});if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}},
  say(n,s,c){this.fx.push({x:n.x,y:n.y-this.R-30,t:.9,s,c,small:1})},
  success(n,path){if(this.phase!=='try')return;if(this.step===2)return;this.ok++;
    if(this.ok>=this.need()){this.phase='wait';setTimeout(()=>{if(G===this&&this.state==='play'){this.step++;this.tries=0;this.setup();if(this.step>=3)this.finish()}},900)}
    else{this.phase='wait';setTimeout(()=>{if(G===this&&this.state==='play'&&this.phase==='wait'){this.phase='try';this.next()}},650)}},
  miss(n){if(this.phase!=='try'||this.step===2)return;this.tries++;this.phase='wait';setTimeout(()=>{if(G===this&&this.state==='play'&&this.phase==='wait'){this.phase='try';this.next()}},800)},
  finish(){this.state='end';this.step=3;cheer();rain(80);setTimeout(()=>{if(G===this&&this.state==='end'){fillDiff();document.getElementById('cgdiff').classList.add('show')}},1400)},
  update(dt){if(this.state!=='play')return;this.sync(dt);const t=this.clock,B=this.BEAT;
    // 節拍器：每拍一下，提前 0.2 秒排進音訊時間軸，才會跟圈圈同時到；要點的那拍音高高一點
    if(AC&&this.c0!=null)for(let k=this.lastTick+1;k*B<this.endT-.6&&this.c0+k*B<AC.currentTime+.2;k++){this.lastTick=k;if(this.c0+k*B<AC.currentTime-.02)continue;const on=this.notes.some(n=>Math.abs(n.t-k*B)<.01);tone(on?2093:k%4===0?1568:1175,Math.max(AC.currentTime,this.c0+k*B),.05,'sine',on?.08:.06)}
    // 示範：手指自己點、自己滑
    if(this.phase==='demo'){const n=this.notes[0];
      if(!n.hit&&t>=n.t){n.hit='perfect';this.hitFx(n);if(n.path)this.drag={n,id:'ghost',hold:true}}
      if(this.drag&&this.drag.id==='ghost'){const s=n.path;s.prog=Math.min(1,(t-n.t)/s.dur);if(s.prog>=1){this.drag=null;s.done=true;bell(true,.5);burst(s.x2,s.y2,22,['#ffd36e','#fff']);this.fx.push({x:s.x2,y:s.y2,t:1,s:'倒好了！',c:'#ffe08a'})}}
      if(t>this.endT){this.phase='try';this.tries=0;this.next();return}}
    else if(this.drag&&this.drag.hold&&this.drag.id!=='ghost'){const s=this.drag.n.path;s.prog=Math.min(1,s.prog+dt/s.dur);if(s.prog>=1)this.dragEnd(true)}
    // 沒點到
    for(const n of this.notes)if(!n.hit&&t-n.t>.22){n.hit='miss';this.fx.push({x:n.x,y:n.y-this.R-30,t:.9,s:'太晚了',c:'#ffb38a',small:1});this.miss(n)}
    if(this.step===2&&t>this.endT){this.step=3;this.finish()}
    for(let i=this.fx.length-1;i>=0;i--){this.fx[i].t-=dt;if(this.fx[i].t<=0)this.fx.splice(i,1)}},
  // 示範用的手：白色手指加深色外框，指尖在 (x,y)
  hand(x,y,press){ctx.save();ctx.translate(x,y);ctx.rotate(-.35);const s=press?.9:1;ctx.scale(s,s);ctx.lineWidth=4;ctx.strokeStyle='#5a2a36';ctx.fillStyle='#fff';
    rr(-11,-6,22,58,11);ctx.fill();ctx.stroke();rr(-24,34,58,52,18);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(11,44);ctx.lineTo(11,58);ctx.moveTo(22,44);ctx.lineTo(22,58);ctx.stroke();ctx.restore()},
  drawNote(n,t){const d=n.t-t,c=LANES[n.owner].c,R=this.R;if(n.hit&&!n.path&&t-n.t>.25)return;if(n.path&&n.path.done&&t-n.t-n.path.dur>.3)return;
    ctx.save();if(n.hit==='miss'||(n.path&&n.path.fail))ctx.globalAlpha=.35;
    if(n.path){const s=n.path,path=(u1=1)=>{ctx.beginPath();ctx.moveTo(s.x0,s.y0);if(u1>=1){ctx.quadraticCurveTo(s.cx,s.cy,s.x2,s.y2);return}for(let u=.02;u<=u1+.001;u+=.02){const b=Osu.sp(s,Math.min(u,u1));ctx.lineTo(b.x,b.y)}};
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=R*1.5+8;path();ctx.stroke();
      const ga=ctx.globalAlpha;ctx.globalAlpha=ga*.55;ctx.strokeStyle=c;ctx.lineWidth=R*1.5;path();ctx.stroke();ctx.globalAlpha=ga;
      ctx.fillStyle='rgba(255,255,255,.9)';for(let u=.2;u<.9;u+=.2){const a=Osu.sp(s,u),b=Osu.sp(s,u+.02),an=Math.atan2(b.y-a.y,b.x-a.x);ctx.save();ctx.translate(a.x,a.y);ctx.rotate(an);ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-8);ctx.lineTo(-6,8);ctx.closePath();ctx.fill();ctx.restore()}
      if(s.prog>0){ctx.save();ctx.shadowColor='#ffe08a';ctx.shadowBlur=16;ctx.strokeStyle='#ffd36e';ctx.lineWidth=R*1.5;path(s.prog);ctx.stroke();ctx.restore()}
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x2,s.y2,R*.62,0,7);ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=4;ctx.stroke();coupe(s.x2,s.y2+16,.62,s.prog*.9,{});
      if(n.hit&&n.hit!=='miss'){const b=Osu.sp(s,s.prog);ctx.save();ctx.shadowColor='#ffe08a';ctx.shadowBlur=22;ctx.strokeStyle='#ffe08a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(b.x,b.y,R*.9,0,7);ctx.stroke();ctx.restore();ctx.restore();return}}
    if(n.hit&&n.hit!=='miss'){ctx.restore();return}
    const g=ctx.createRadialGradient(n.x,n.y-10,6,n.x,n.y,R);g.addColorStop(0,'#fffaf0');g.addColorStop(1,c);
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(n.x,n.y,R,0,7);ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke();
    if(this.pc)text(keyName(Osu.KEYS[n.owner]),n.x,n.y+2,keyName(Osu.KEYS[n.owner]).length>1?24:40,'#7a2048');
    if(n.path){const bx=n.x+R*.8,by=n.y-R*.8;ctx.fillStyle='#7a2048';rr(bx-19,by-15,38,30,15);ctx.fill();text('滑',bx,by+1,18,'#fff','center',0)}
    if(d>0&&d<2.4*this.BEAT){const r2=R*(1+2.2*d/(2.4*this.BEAT)),now=d<.045;ctx.strokeStyle=now?'#fff':'#ffd25a';ctx.lineWidth=now?7:4;if(now){ctx.shadowColor='#ffe08a';ctx.shadowBlur=18}ctx.beginPath();ctx.arc(n.x,n.y,r2,0,7);ctx.stroke()}
    ctx.restore()},
  draw(dt){bg();const t=this.clock;
    // 上方三關進度：① 點 ② 滑 ③ 連續
    const ST=['點','滑','連續'];ST.forEach((s,i)=>{const x=W/2+(i-1)*150,on=i===this.step,done=i<this.step;
      ctx.fillStyle=done?'#ffd36e':on?'#ffb3cb':'rgba(255,255,255,.18)';ctx.beginPath();ctx.arc(x-34,66,17,0,7);ctx.fill();
      text(done?'★':String(i+1),x-34,67,18,done||on?'#5a2a36':'#fff','center',0);text(s,x-8,67,22,on?'#fff':done?'#ffd36e':'rgba(255,255,255,.5)','left',on?4:0)});
    if(this.state==='play'){
      for(let i=this.notes.length-1;i>=0;i--)this.drawNote(this.notes[i],t);
      // 示範中的手
      if(this.phase==='demo'){const n=this.notes[0];let hx=n.x,hy=n.y,press=false,a=1;
        if(n.path&&n.hit){const b=Osu.sp(n.path,n.path.prog);hx=b.x;hy=b.y;press=true}
        else if(!n.hit){const d=n.t-t;hy+=Math.min(1,Math.max(0,d-.15)/.6)*50;press=d<.12;a=Math.min(1,t/.4)}
        else press=t-n.t<.15;
        if(press&&!n.path){ctx.save();ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(n.x,n.y,this.R*(1.1+(t-n.t)*2),0,7);ctx.stroke();ctx.restore()}
        ctx.save();ctx.globalAlpha=a;this.hand(hx+10,hy+14,press);ctx.restore()}
      // 練習階段的進度點
      if(this.step<2&&this.phase!=='demo'){const N=this.need();for(let i=0;i<N;i++){ctx.fillStyle=i<this.ok?'#ffd36e':'rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(W/2+(i-(N-1)/2)*30,560,9,0,7);ctx.fill()}}
      // 一行提示：示範時寫「看」，自己來時一句動作
      const tip=this.phase==='demo'?'看一次示範':this.step===0?'金框縮到圈圈上 → 點':this.step===1?'點下去不放 → 沿路滑到杯子':'跟著節拍打打看';
      slab(W/2-230,588,460,44,'rgba(29,10,38,.86)');text(tip,W/2,611,22,'#ffe3a3','center',0);
      if(this.pc&&this.phase!=='demo'&&this.step<2)text('滑鼠點或按圈圈上的字母',W/2,532,14,'rgba(255,255,255,.6)','center',0)}
    for(const f of this.fx){const u=1-f.t;ctx.save();ctx.globalAlpha=Math.min(1,f.t*2);text(f.s,f.x,f.y-u*30,f.small?20:30,f.c,'center',5);ctx.restore()}
    drawSparks(dt);
    if(this.state==='end'){sticker('練習完成！',W/2,H/2-20,64,'#d62f55');text('來選難度吧',W/2,H/2+48,24,'#ffe3a3','center',4)}
    drawConfetti(dt)},
};
const GAMES={pour:Pour,stack:Stack,osu:Osu,drill:Drill};
let G=null,raf=0,last=0,open=false,paused=false,resumeT=0;
const pauseEl=document.getElementById('cgpause'),pauseBtn=document.getElementById('cgpausebtn');
const isRhythm=()=>G===Osu||G===Drill;
const running=()=>G&&G.state!=='end'&&G.state!=='over'&&!menu.classList.contains('show');
// 暫停：節奏遊戲把整個 AudioContext 停住（歌和計時一起停），繼續前倒數 3 秒
function setPause(v){
  if(v){if(!running())return;paused=true;resumeT=0;pauseEl.classList.toggle('osu',G===Osu);pauseEl.classList.add('show');keysHeld.clear();G.up&&G.up();if(AC&&isRhythm()&&AC.state==='running')AC.suspend()}
  else{if(!paused)return;paused=false;pauseEl.classList.remove('show');
    if(isRhythm()&&G.state==='play')resumeT=1.5;else if(AC)AC.resume()}
}
function clearPause(){paused=false;resumeT=0;pauseEl.classList.remove('show');if(AC&&AC.state==='suspended')AC.resume()}
// 畫布照實際顯示大小乘裝置像素比去畫，字和圖才不會糊（座標系統還是 960×640）
function fitCanvas(){const s=Math.max(1,Math.min(2.5,(cv.clientWidth||W)*(window.devicePixelRatio||1)/W)),w=Math.round(W*s),h=Math.round(H*s);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}ctx.setTransform(w/W,0,0,h/H,0,0);ctx.imageSmoothingQuality='high'}
function loop(now){
  fitCanvas();const dt=Math.min(.05,(now-(last||now))/1000);last=now;Clk.tick();
  if(G){
    if(paused){G.draw(0);ctx.fillStyle='rgba(15,0,25,.5)';ctx.fillRect(0,0,W,H)}
    else if(resumeT>0){const n=Math.ceil(resumeT/.5);resumeT-=dt;G.draw(0);ctx.fillStyle='rgba(15,0,25,.35)';ctx.fillRect(0,0,W,H);
      sticker(String(Math.min(3,n)),W/2,H/2-20,150,'#5a1a4a');if(resumeT<=0&&AC)AC.resume()}
    else{G.update(dt);G.draw(dt)}
  }
  drawArt(now);
  pauseBtn.style.display=running()&&!paused?'':'none';
  if(open)raf=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&open&&isRhythm()&&G.state==='play')setPause(true)});
function showAgain(v){if(!v){resEl.classList.remove('show');shown=null}}
function stopG(){pourOff();if(G&&G.stop)G.stop()}
function play(k){
  stopG();clearPause();G=GAMES[k];if(window.BGM)(k==='osu'||k==='drill'?BGM.pause():BGM.resume());if(k==='osu')loadSong().catch(()=>{});sparks.length=0;confetti.length=0;menu.classList.remove('show');showAgain(false);G.start();swap.style.display='';
}
function toPos(e){if(window.mapPt)return mapPt(cv,e,W,H);const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
cv.addEventListener('pointerdown',e=>{if(!G||G.state==='end'||paused||resumeT>0)return;e.preventDefault();G.down({...toPos(e),mouse:e.pointerType==='mouse',id:e.pointerId,ts:evT(e)})});
const upH=e=>{if(!G)return;if(G===Osu||G===Drill){G.up(e&&e.pointerId!=null?{id:e.pointerId}:null);return}if(keysHeld.size)return;G.up()};
// 電腦版：滑鼠移到圈圈上，按 Z、X 打拍子（跟 osu 一樣）
const keysHeld=new Set(),HITKEYS=['z','x','c','v'];let hover={x:W/2,y:H/2};
cv.addEventListener('pointerup',upH);cv.addEventListener('pointercancel',upH);cv.addEventListener('pointerleave',upH);
cv.addEventListener('pointermove',e=>{hover=toPos(e);if(G&&G.move)G.move({...hover,id:e.pointerId})});
window.addEventListener('keydown',e=>{
  if(!open||e.repeat)return;const k=e.key.toLowerCase();
  if(k==='escape'||k==='p'){if(paused)setPause(false);else if(running())setPause(true);else if(k==='escape')CG.close();return}
  if(!G||paused||resumeT>0)return;
  if(G===Drill&&G.state==='play'&&(Osu.KEYS.includes(k)||k===' ')){e.preventDefault();keysHeld.add(k);G.down({key:k,ts:evT(e)});return}
  if(G===Osu&&G.state!=='end'){
    if(G.state==='talk'&&(k===' '||k==='enter'||Osu.KEYS.includes(k))){e.preventDefault();G.down({x:0,y:0});return}
    if(Osu.KEYS.includes(k)){e.preventDefault();keysHeld.add(k);G.down({key:k,ts:evT(e)});return}
  }
  if(k===' '||k==='enter'){e.preventDefault();if(G.state!=='end')G.down({x:W/2,y:H/2})}
});
window.addEventListener('keyup',e=>{if(!open)return;const k=e.key.toLowerCase();
  if(keysHeld.has(k)){keysHeld.delete(k);if(G===Osu||G===Drill){G.keyUp(k);return}if(!keysHeld.size&&G)G.up();return}
  if(k===' '||k==='enter')upH()});
const diffEl=document.getElementById('cgdiff');
document.querySelectorAll('#cgmenu [data-g]').forEach(b=>b.onclick=()=>{audio();if(b.dataset.g==='osu'){fillDiff();diffEl.classList.add('show');return}play(b.dataset.g)});
function fillDiff(){diffEl.querySelectorAll('[data-d]').forEach(b=>{const d=b.dataset.d,v=best[d==='hard'?'osu':'osu_'+d];b.classList.toggle('last',d===Osu.diff);b.querySelector('.cap i').textContent=v!=null?`最高 ${v}%`:''})}
diffEl.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{Osu.diff=b.dataset.d;try{localStorage.setItem(DIFFKEY,Osu.diff)}catch(e){}diffEl.classList.remove('show');play('osu')});
document.getElementById('cgdiffback').onclick=()=>diffEl.classList.remove('show');
document.getElementById('cgdrill').onclick=()=>{diffEl.classList.remove('show');play('drill')};
document.getElementById('cgother').onclick=()=>swap.onclick();
again.onclick=()=>{if(G)play(Object.keys(GAMES).find(k=>GAMES[k]===G))};
swap.onclick=()=>{stopG();clearPause();G=null;if(window.BGM)BGM.resume();menu.classList.add('show');showAgain(false);swap.style.display='none';fillBest();bg();};
document.getElementById('cgclose').onclick=()=>CG.close();
pauseBtn.onclick=()=>setPause(true);
document.getElementById('cgresume').onclick=()=>setPause(false);
document.getElementById('cgrestart').onclick=()=>{const k=Object.keys(GAMES).find(k=>GAMES[k]===G);if(k)play(k)};
document.getElementById('cgquit').onclick=()=>swap.onclick();
// 對拍校正：跟著「答」聲按，算出這台裝置（耳機、喇叭）慢多少
const sy=document.getElementById('cgsync'),syHit=document.getElementById('cgsynchit');let syT0=0,syK=-1,syTap=[],syRaf=0;
function syShow(){const v=Math.round(syncOff.v*1000);document.querySelectorAll('.syv').forEach(e=>e.textContent=(v>0?'+':'')+v)}
document.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>spd.set(spd.v+ +b.dataset.sp));spdShow();syShow();
// 暫停時也能微調：圈圈比聲音早就加、比聲音晚就減
document.querySelectorAll('#cgpause [data-s]').forEach(b=>b.onclick=()=>{syncOff.set(syncOff.v+b.dataset.s/1000,true);if(G===Osu)Osu.off=syncOff.v;syShow()});
function syLoop(){if(!sy.classList.contains('show'))return;syRaf=requestAnimationFrame(syLoop);if(!open)return;const B=.6;if(!syT0){if(Clk.o==null)return;syT0=AC.currentTime+.25}
  for(let k=syK+1;syT0+k*B<AC.currentTime+.2;k++){syK=k;const at=syT0+k*B;if(at>AC.currentTime-.02){tone(1568,Math.max(at,AC.currentTime),.06,'sine',.16);tone(3136,Math.max(at,AC.currentTime),.03,'sine',.05)}}
  const u=((Clk.at()-syT0-syncOff.v)%B+B)%B/B;syHit.style.setProperty('--p',(1-u).toFixed(3))}
function syTapF(e){if(!syT0)return;const d=Clk.at(evT(e))-syT0,B=.6,x=d-Math.round((d-.08)/B)*B;syTap.push(x);if(syTap.length>24)syTap.shift();
  syHit.classList.remove('hit');void syHit.offsetWidth;syHit.classList.add('hit');const n=syTap.length;
  if(n<8){syHit.firstElementChild.textContent=8-n;return}
  const s=syTap.slice(2).sort((a,b)=>a-b),m=s[s.length>>1];syHit.firstElementChild.textContent='好了';syncOff.set(Math.max(0,m),true);syShow()} // 人跟節拍器按會習慣早一點，負的當 0
function openSync(){audio();sy.classList.add('show');syT0=0;syK=-1;syTap=[];syHit.firstElementChild.textContent='8';syShow();if(window.BGM)BGM.pause();cancelAnimationFrame(syRaf);syRaf=requestAnimationFrame(syLoop)}
function closeSync(){sy.classList.remove('show');if(window.BGM)BGM.resume()}
syHit.addEventListener('pointerdown',e=>{e.preventDefault();syTapF(e)});
document.querySelectorAll('.cgsyncbtn').forEach(b=>b.onclick=openSync);
document.getElementById('cgsyncok').onclick=closeSync;
document.querySelectorAll('#cgsync [data-s]').forEach(b=>b.onclick=()=>{syncOff.set(syncOff.v+b.dataset.s/1000,true);syShow()});
document.getElementById('cgsync0').onclick=()=>{syncOff.set(0,false);syTap=[];syHit.firstElementChild.textContent='8';syShow()};
window.addEventListener('keydown',e=>{if(!sy.classList.contains('show'))return;e.stopImmediatePropagation();if(e.repeat)return;if(e.key==='Escape'){closeSync();return}if(e.key===' '||e.key.length===1){e.preventDefault();syTapF(e)}},true);
// 按鍵設定面板：點一個角色的按鈕，再按想用的鍵；重複的會互換
const kp=document.getElementById('cgkeys');let waitKey=-1;
const LANE_NAMES=['牡丹','蓮','真央'];
function drawKeys(){kp.querySelectorAll('[data-k]').forEach(b=>{const i=+b.dataset.k;b.textContent=waitKey===i?'請按一個鍵…':keyName(Osu.KEYS[i]);b.classList.toggle('wait',waitKey===i)})}
function openKeys(){waitKey=-1;drawKeys();kp.classList.add('show')}
kp.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{waitKey=+b.dataset.k;drawKeys()});
document.getElementById('cgkeyreset').onclick=()=>{Osu.KEYS.splice(0,3,...DEFKEYS);saveKeys(Osu.KEYS);waitKey=-1;drawKeys()};
document.getElementById('cgkeyok').onclick=()=>{waitKey=-1;kp.classList.remove('show')};
document.querySelectorAll('.cgkeysbtn').forEach(b=>b.onclick=openKeys);
window.addEventListener('keydown',e=>{if(!kp.classList.contains('show'))return;e.preventDefault();e.stopImmediatePropagation();
  if(waitKey<0){if(e.key==='Escape')kp.classList.remove('show');return}
  const k=e.key.toLowerCase();if(k==='escape'){waitKey=-1;drawKeys();return}
  if(k==='p'||k==='tab'||k==='meta'){return}
  const j=Osu.KEYS.indexOf(k);if(j>=0&&j!==waitKey)Osu.KEYS[j]=Osu.KEYS[waitKey];Osu.KEYS[waitKey]=k;saveKeys(Osu.KEYS);waitKey=-1;drawKeys()},true);
// 選單看板上的插圖：直接用遊戲裡的杯子、酒瓶、圈圈和角色畫
function bottle(x,y,rot,s=1){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s);
  ctx.fillStyle='#0f3a24';rr(-16,-150,32,110,10);ctx.fill();ctx.fillStyle='#24603a';ctx.fillRect(-10,-140,6,90);ctx.fillStyle='#0f3a24';ctx.fillRect(-7,-46,14,46);ctx.fillStyle='#ffd36e';ctx.fillRect(-8,-30,16,30);
  ctx.fillStyle='#fff3e6';rr(-14,-120,28,40,4);ctx.fill();ctx.fillStyle='#d62f55';ctx.fillRect(-14,-104,28,8);ctx.restore()}
function who(id,x,y,h){const im=PORT[id];if(!im.complete||!im.naturalWidth)return;const fw=im.naturalWidth/4,fh=im.naturalHeight,s=h/fh,f=Math.floor(performance.now()/375)%4;ctx.imageSmoothingQuality='high';ctx.drawImage(im,f*fw,0,fw,fh,x-fw*s/2,y-h,fw*s,h)}
function ring(x,y,R,c,u,label){const g=ctx.createRadialGradient(x,y-R*.2,2,x,y,R);g.addColorStop(0,'#fffaf0');g.addColorStop(1,c);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.fill();ctx.lineWidth=R*.12;ctx.strokeStyle='#fff';ctx.stroke();
  if(label)text(label,x,y+1,R*.9,'#7a2048');if(u!=null){ctx.strokeStyle=u<.08?'#fff':'#ffe08a';ctx.lineWidth=R*.12;ctx.beginPath();ctx.arc(x,y,R*(1+1.3*u),0,7);ctx.stroke()}}
const ART={// 座標：寬 300，原點在底部中間
  pour(t){const c=t%3.4,on=c<1.6,lv=on?.9*c/1.6:c<3.1?.9:.9*(1-(c-3.1)/.3);
    coupe(-24,-104,3,lv,{band:[.86,.94]});
    if(on){ctx.strokeStyle='#ffdf80';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(8,-316);ctx.quadraticCurveTo(-22,-300,-24,-250);ctx.lineTo(-24,-188-lv*72+20);ctx.stroke()}
    bottle(12,-322,on?1.05:.7,1.1)},
  stack(t){const s=1.02,G=70,y=k=>-96-k*66;for(let k=2;k>=0;k--)for(let i=0;i<3-k;i++)coupe((i-(2-k)/2)*G-22,y(k),s,.85);
    const x=Math.sin(t*1.7)*62-22;coupe(x,y(3)-18+Math.sin(t*5)*3,s,.85)},
  osu(t){who('ren',-22,-128,250);who('botan',-88,-92,226);who('mao',44,-88,206);const p=(k)=>{const u=((t/1.5+k)%1);return Math.max(0,1-u*1.25)};
    ring(-96,-372,27,'#ffcf6a',p(0));ring(-22,-424,27,'#9cc7ff',p(.34));ring(44,-352,27,'#ff9cc8',p(.67))},
  drill(t){const c=t%1.8,u=Math.max(0,1-c/1.1),press=c>1.05&&c<1.35;ring(-20,-262,54,'#ff9cc8',u);
    if(press){ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(-20,-262,54*(1.15+(c-1.05)*2),0,7);ctx.stroke()}
    ctx.save();ctx.translate(-4,-228+u*34);ctx.scale(1.9,1.9);Drill.hand(0,0,press);ctx.restore()},
};
function drawArt(now){
  const box=diffEl.classList.contains('show')?diffEl:menu.classList.contains('show')?menu:null;if(!box)return;
  for(const c of box.querySelectorAll('canvas[data-art]')){const w=c.clientWidth,h=c.clientHeight;if(!w)continue;const d=Math.min(2,devicePixelRatio||1),pw=Math.round(w*d),ph=Math.round(h*d);
    if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph}
    const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,pw,ph);const s=Math.min(w/300,h/500);x.setTransform(s*d,0,0,s*d,pw/2,ph-h*d*.02);
    ctx=x;try{ART[c.dataset.art](now/1000)}finally{ctx=ctx0}}
}
function fillBest(){
  const s={pour:best.pour!=null?`最高 ${best.pour} 分`:'',stack:best.stack!=null?`最高 ${best.stack} 層`:'',osu:(v=>v.length?`最高 ${Math.max(...v)}%`:'')(['osu_easy','osu_normal','osu'].map(k=>best[k]).filter(v=>v!=null))};
  document.querySelectorAll('#cgmenu [data-best]').forEach(el=>el.textContent=s[el.dataset.best]);
}
window.CG={
  open(){open=true;if(window.BGM)BGM.duck(true);wrap.classList.add('show');G=null;menu.classList.add('show');showAgain(false);swap.style.display='none';fillBest();
    document.fonts&&document.fonts.load('20px MirageRound');fitCanvas();last=0;bg();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)},
  close(){stopG();clearPause();showAgain(false);diffEl.classList.remove('show');open=false;wrap.classList.remove('show');G=null;if(window.BGM){BGM.duck(false);BGM.resume()}cancelAnimationFrame(raf)},
  isOpen:()=>open,
  rhythm:()=>open&&G===Osu,
  _g:()=>G,
};
})();

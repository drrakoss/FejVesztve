'use strict'
const by=id=>document.getElementById(id)
const mpButton=document.createElement('button')
mpButton.textContent='Baráti verseny'
mpButton.className='party'
go.after(mpButton)
document.body.insertAdjacentHTML('beforeend',`
<style>
.party{background:#aaff40;color:#141123;padding:14px 18px;font:bold italic 17px Arial;border:0;margin:4px}
#room{position:fixed;left:4%;top:50%;transform:translateY(-50%);width:min(420px,92vw);max-height:86dvh;overflow:auto;touch-action:pan-y;background:#120f22f5;border:1px solid #625874;padding:21px;border-radius:16px;box-shadow:0 12px 52px #0e06177a}
#room *{touch-action:pan-y}#room h2{margin:8px 0 15px;font:bold italic 27px Arial}#room input{user-select:text;touch-action:auto;width:100%;padding:11px;background:#28213d;color:white;border:1px solid #665b79;border-radius:6px;margin:6px 0;font:16px Arial}
#room button{margin:4px 3px 4px 0;padding:11px}#room p{font:14px/1.45 Arial;color:#dbcfea;margin:8px 0}#room small{color:#aaff40}#roster div{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #fff2}#roster span{color:#ccff92}
#signal{position:fixed;top:31%;left:50%;transform:translateX(-50%);font:900 italic clamp(30px,7vw,98px) Arial;color:#bcff48;text-shadow:0 4px 15px #110d22;pointer-events:none}
#live{position:fixed;top:21%;left:3%;padding:10px;background:#161126bf;white-space:pre;line-height:1.75;border-radius:8px;pointer-events:none}
body.online aside,body.online:not(.racing) #touch{display:none!important}body.online:not(.racing) nav{display:none}
@media(max-width:740px){#live{top:26%;font-size:10px}body.online:not(.racing) #camBox{display:none}}
</style>
<section hidden id="room"><small id="roomKind">FEJVESZTVE　/　2–5 JÁTÉKOS</small><h2 id="roomTitle">Baráti verseny</h2>
<div id="setup"><p>Versenyzőnév</p><input id="nick" autocomplete="off" maxlength="16" placeholder="Becenév"><button id="solo">Egyedül</button><button class="party" id="createRoom">Szoba létrehozása</button><p>Vagy lépj be egy barátodhoz</p><input id="code" maxlength="12" placeholder="Szobakód" autocomplete="off"><button id="joinRoom">Csatlakozás</button><p>Közvetlen kapcsolat a játékosok között. Csak barátokkal oszd meg a meghívót. A házigazda tartsa nyitva és aktívan a játékot.</p></div>
<div hidden id="lobby"><div id="inviteBox"><strong id="roomId"></strong>　<button id="copyInvite">Meghívó másolása</button></div><div id="roster"></div><button id="launch" class="party">Közös rajt</button></div>
<p id="netMsg" role="status"></p><button id="exitRoom">Vissza</button></section>
<div id="signal" hidden></div><div id="live" hidden></div>`)
const room=by('room'),setup=by('setup'),lobby=by('lobby'),nick=by('nick'),code=by('code'),launch=by('launch'),netMsg=by('netMsg'),signal=by('signal'),live=by('live')
const palette=['#b2ff38','#ff426a','#50ceff','#ffae31','#b287ff','#ff66d9','#2ee6b8','#fff04d','#4b5bff','#f2f2f2','#a8743f','#1f9e5a','#ff8a8a','#8f2bd9','#d94a1a']
let onlineCars=null
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')}
function openRoom(free=false){
if(!ready||mp||state==='run'||state==='photo')return
if(tracking&&(!neutral||!face)){camNote.textContent='Előbb állítsd be a középállást.';return}
free=free===true
by('roomKind').textContent='FEJVESZTVE　/　'+(free?'1–15':'2–5')+' JÁTÉKOS'
by('solo').hidden=!free;by('roomTitle').textContent=free?'Szabad autózás':'Baráti verseny'
by('createRoom').textContent=free?'Közös város':'Szoba létrehozása'
mp={free,rx:new Map(),tx:new Map(),camRx:new Map(),camTx:new Map(),retry:new Map(),mode:'setup',links:new Map(),list:[],me:0,host:false,peer:null}
menu.hidden=true;room.hidden=false;setup.hidden=false;lobby.hidden=true;netMsg.textContent='';by('exitRoom').textContent='Vissza'
document.body.classList.add('online');nick.focus()}
mpButton.onclick=openRoom
room.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'){e.stopPropagation();if(e.key==='Enter'&&code.value.trim())connectRoom(false)}})
function disconnect(m){clearTimeout(m.timer);clearInterval(m.pulse);if(m.peer)m.peer.destroy()}
function quit(msg=''){
let m=mp;if(!m)return
stopTalk(m);mp=null;disconnect(m);partyClear();document.body.classList.remove('online','racing');room.hidden=live.hidden=signal.hidden=true;pauseBtn.textContent='Ⅱ'
if(m.mode!=='setup'){state='menu';reset();titleText.innerHTML='FEJ<em>VESZTVE</em>';kicker.textContent='ÉJSZAKAI SPRINT　 /　 4,2 KM';desc.innerHTML='W A S D vagy nyilak　·　Shift – nitró　·　Szóköz – kézifék<br>P – szünet és fotómód　·　R – új verseny';photoBtn.hidden=true;go.textContent='Rajt　▶';audioUpdate()}
menu.hidden=false;camNote.textContent=msg;releaseKeys()
if(location.hash.startsWith('#szoba='))history.replaceState(null,'',location.pathname+location.search)}
function releaseKeys(){for(let k in keys)keys[k]=false}
by('exitRoom').onclick=()=>quit()
function fail(m,s){if(mp!==m)return;quit(s);openRoom(m.free);netMsg.textContent=s}
function player(id,name){return {id,name,d:0,x:0,s:0,n:1,t:0,angle:Math.atan(slope(0)),vx:0,vz:0,w:0,boost:false,done:0,out:false}}
function send(conn,data){if(conn?.open)try{conn.send(data)}catch{}}
function publish(m,data){for(let conn of m.links.values())send(conn,data)}
function standings(m){return [...m.list].sort((a,b)=>Number(a.out)-Number(b.out)||b.d-a.d||a.done-b.done||a.id-b.id)}
function showRoom(m){
room.hidden=false;setup.hidden=true;lobby.hidden=false;signal.hidden=live.hidden=true;document.body.classList.remove('racing')
let end=m.mode==='end'
by('roomTitle').textContent=m.free?'Közös város':end?'Eredmények':'Rajtrács'
by('roomId').textContent=m.code;by('exitRoom').textContent=m.host?'Szoba bezárása':'Kilépés'
by('inviteBox').hidden=end
let rows=by('roster');rows.replaceChildren()
standings(m).forEach((a,i)=>{let row=document.createElement('div'),name=document.createElement('b'),info=document.createElement('span')
name.style.color=palette[a.id];name.textContent=(end?(i+1)+'. ':'')+a.name+(a.id===m.me?' · te':'')
info.textContent=a.out?'Kilépett':end?(a.done?(a.done/1000).toFixed(2)+' mp':'Nem ért célba'):a.id===0?'Házigazda':'Készen áll'
row.append(name,info);rows.append(row)})
launch.hidden=!m.host;launch.disabled=!m.free&&m.list.filter(a=>!a.out).length<2;launch.textContent=m.free?'Autózás indítása':end?'Visszavágó':'Közös rajt'
netMsg.textContent=m.free?(m.host?'Indulhatsz most is. A barátaid később is beléphetnek.':'Várakozás a házigazdára…'):m.host?(launch.disabled?'Várakozás egy barátra…':'Mindenki bent van? Indíthatod a versenyt.'):'A házigazda indítja a futamot.'}
function syncLobby(m){publish(m,{kind:'lobby',free:m.free,list:m.list,mode:m.mode});showRoom(m)}
by('copyInvite').onclick=async()=>{let url=location.href.split('#')[0]+'#szoba='+mp.code;try{await navigator.clipboard.writeText(url);netMsg.textContent='Meghívó a vágólapon.'}catch{prompt('Meghívó linkje',url)}}
function clean(s){return String(s||'').replace(/[\x00-\x1f\u202a-\u202e]/g,'').trim().slice(0,16)}
function accept(m,conn){
let id=-1,deadline=setTimeout(()=>{if(id<0)conn.close()},9000)
conn.on('data',data=>{
if(mp!==m||!data)return
if(id<0){
if(data.kind!=='hello')return
clearTimeout(deadline)
if((m.mode!=='lobby'&&!(m.free&&m.mode==='race'))||m.list.length>=(m.free?15:5)){send(conn,{kind:'no',reason:m.mode==='lobby'||m.free?'A szoba megtelt.':'A verseny már elindult.'});setTimeout(()=>conn.close(),500);return}
id=palette.findIndex((_,n)=>n&&!m.links.has(n));m.links.set(id,conn);m.list.push(player(id,clean(data.name)||'Pilóta '+(id+1)));m.list.at(-1).pid=conn.peer;send(conn,{kind:'welcome',id,free:m.free})
if(m.mode==='lobby')syncLobby(m);else{let a=spawnRide(m.list.at(-1));if(arena)arenaSpawn(m.party,a,Math.random()*2*pi);sendFrame(m,false)}return}
let racer=m.list.find(a=>a.id===id)
if(!racer||racer.out)return
if(data.kind==='control'&&Number.isFinite(data.turn)){m.controls[id]={dir:max(-1,min(1,data.turn)),gas:!!data.gas,brake:!!data.brake,nos:!!data.nos,hb:!!data.hb,auto:!!data.auto,stop:!!data.stop,at:performance.now()}}
})
conn.on('close',()=>{clearTimeout(deadline);if(mp!==m||m.links.get(id)!==conn)return
m.links.delete(id);let a=m.list.find(q=>q.id===id)
if(m.mode==='lobby'){m.list=m.list.filter(q=>q.id!==id);syncLobby(m)}
else if(m.free){m.list=m.list.filter(q=>q.id!==id);delete m.controls[id]}else if(a&&!a.done)a.out=true
if(m.mode==='end')syncLobby(m)})
conn.on('error',()=>conn.close())}
function connectRoom(host){
let m=mp;if(!m||m.mode!=='setup')return
if(typeof Peer==='undefined'){netMsg.textContent='Hiányzik a peerjs.min.js fájl.';return}
m.code=host?token():code.value.trim().toUpperCase()
if(!/^[A-Z2-9]{10}$/.test(m.code)){netMsg.textContent='Írd be a 10 karakteres szobakódot.';return}
audioStart();m.host=host;m.mode='connecting';m.controls={};setup.hidden=true;netMsg.textContent='Kapcsolódás…'
let name=clean(nick.value),addr='fejv4-'+m.code
if(!window.isSecureContext){fail(m,'Nyisd meg a játékot HTTPS-kapcsolattal.');return}
let peer=m.peer=new Peer(host?addr:'fv-'+crypto.randomUUID(),{host:'0.peerjs.com',port:443,secure:true,path:'/',debug:0})
m.timer=setTimeout(()=>fail(m,'Nem jött létre a kapcsolat. Próbáljatok másik hálózatot.'),22000)
peer.on('error',e=>{if(mp!==m)return;if(m.mode==='connecting')fail(m,e.type==='peer-unavailable'?'Nem található a szoba. Ellenőrizd a kódot.':'Kapcsolati hiba. Próbáld újra.');else if(m.mode==='lobby'&&e.type==='network')netMsg.textContent='A szobaközvetítő nem elérhető.'})
peer.on('disconnected',()=>{if(mp===m&&!peer.destroyed)setTimeout(()=>{if(mp===m&&peer.disconnected&&!peer.destroyed)peer.reconnect()},1500)})
peer.on('call',call=>call.metadata?.cam?camEntry(m,call):voiceEntry(m,call))
peer.on('connection',conn=>{if(host&&mp===m)accept(m,conn);else conn.close()})
peer.on('open',()=>{
if(mp!==m)return
if(host){clearTimeout(m.timer);m.mode='lobby';m.list=[player(0,name||'Házigazda')];m.list[0].pid=peer.id;showRoom(m);return}
let conn=m.conn=peer.connect(addr,{reliable:true,serialization:'json'})
conn.on('open',()=>send(conn,{kind:'hello',name}))
conn.on('close',()=>fail(m,'A házigazda bezárta a szobát vagy megszakadt a kapcsolat.'))
conn.on('error',()=>fail(m,'Megszakadt a kapcsolat.'))
conn.on('data',data=>{
if(mp!==m||!data)return
if(data.kind==='no')return fail(m,data.reason)
if(data.kind==='welcome'){m.me=data.id;m.free=!!data.free;clearTimeout(m.timer)}
if(!Array.isArray(data.list)||data.list.length>15||!data.list.some(a=>a.id===m.me))return
m.list=data.list
if(data.kind==='lobby'){m.mode=data.mode;showRoom(m)}
if(data.kind==='frame'){
if(m.free)syncPlay(m,data)
if(m.mode!=='race')begin(m)
m.lastPacket=performance.now();m.elapsed=data.elapsed;displayRace(m)
if(data.end)endRace(m)}
})})}
by('createRoom').onclick=()=>connectRoom(true);by('joinRoom').onclick=()=>connectRoom(false)
function simulate(a,u,dt,ms){
if(a.out||a.done)return
raceStep(a,u,dt)
if(a.d>=finish){a.done=ms-1000*(a.d-finish)/max(1,-a.vz);a.d=finish;a.vx=a.vz=a.w=a.s=0;a.boost=false}}
function begin(m){clearFx()
radar.hidden=!m.free;talk.hidden=!!m.solo;by('shareRide').hidden=!m.free;m.quiet=false;listen.textContent='Hangok némítása';talkInfo.textContent='Beszéd · 65 m';if(!onlineCars)onlineCars=palette.map(col=>vehicle(col,true))
state='run';m.mode='race';m.lastPacket=performance.now();m.elapsed=-3000;m.sent=0;room.hidden=true;menu.hidden=true;pauseBtn.textContent='Kilépés';document.body.classList.add('racing');releaseKeys();audioUpdate()}
launch.onclick=()=>{
let m=mp;if(!m?.host||launch.disabled)return
m.list=m.list.filter(a=>a.id===0||m.links.has(a.id)).map((a,i)=>Object.assign(player(a.id,a.name),{pid:a.pid,x:(i-(m.links.size)/2)*2.65}))
if(m.free){m.list.forEach(spawnRide);playInit(m);m.controls={};begin(m);m.zero=performance.now();m.sim=0;sendFrame(m,false);displayRace(m);return}
if(m.list.length<2){m.mode='lobby';syncLobby(m);return}
m.controls={};begin(m);m.zero=performance.now()+3000;m.sim=0;sendFrame(m,false);displayRace(m)}
// Rounded numbers and no host-only physics fields keep the frame small; the host uploads it to up to 14 guests 20× a second.
const hostOnly=new Set(['t','ax','drift','done','out','s','w'])
const slim=a=>Object.fromEntries(Object.entries(a).flatMap(([k,v])=>mp?.free&&hostOnly.has(k)?[]:[[k,typeof v==='number'?Math.round(v*100)/100:v]]))
function sendFrame(m,end){publish(m,{kind:'frame',elapsed:m.elapsed,list:m.list.map(slim),end,...m.free&&playState(m)})}
function displayRace(m){
let a=m.list.find(q=>q.id===m.me),ordered=standings(m)
if(m.free){rideUI(m,a);return}
D=a.d;X=a.x;v=Math.hypot(a.vx,a.vz);boost=a.boost;nitro=a.n;rank=ordered.indexOf(a)+1;time=max(0,m.elapsed/1000)
signal.hidden=false
signal.textContent=m.elapsed<0?Math.ceil(-m.elapsed/1000):a.done?'CÉL · '+(a.done/1000).toFixed(2)+' mp':m.elapsed<750?'RAJT!':tracking&&!face?'Nincs arckép':''
live.hidden=false;live.textContent=ordered.map((q,i)=>(i+1)+'. '+q.name+(q.id===m.me?' ◀':'')+'  '+(q.out?'kilépett':q.done?(q.done/1000).toFixed(2)+' mp':Math.floor(q.d)+' m')).join('\n')}
function endRace(m){stopTalk(m);m.mode='end';state='finish';audioUpdate();showRoom(m)}
function raceTick(){
let m=mp,now=performance.now();voiceTick(m);camTick(m)
if(!m.host){
if(now-m.lastPacket>12000){fail(m,'A házigazda nem válaszol.');return}
if(now-m.sent>=33){let u=controls();send(m.conn,{kind:'control',turn:u.dir,...u});m.sent=now}
if(m.free){
let lag=min(.065,(now-m.lastPacket)/1000)
for(let q of m.list){q.rawX??=q.x;q.rawZ??=q.z
let x=q.rawX+q.vx*lag,z=q.rawZ+q.vz*lag
if(passable(x,z)){q.x=x;q.z=z}}
return}
let lag=min(.09,(now-m.lastPacket)/1000)
for(let q of m.list)q.predicted=min(finish,q.d-lag*min(0,q.vz))
D=m.list.find(q=>q.id===m.me).predicted
return}
m.elapsed=now-m.zero
if(m.free)m.sim=max(m.sim,m.elapsed-150)
while(m.sim<m.elapsed){
let delta=min(16,m.elapsed-m.sim);m.sim+=delta
for(let a of m.list){let u=a.id===0?controls():m.controls[a.id]
if(!u||now-u.at>900||m.party?.phase==='count')u={dir:0,brake:true,stop:true}
if(m.free)cruise(a,u,delta/1000);else simulate(a,u,delta/1000,m.sim)}
if(m.free){playTick(m,delta/1000);partyTick(m,delta/1000)}}
let end=!m.free&&(m.list.every(a=>a.done||a.out)||m.elapsed>240000||m.list.some(a=>a.done&&m.elapsed-a.done>45000))
if(now-m.sent>=50||end){sendFrame(m,end);m.sent=now}
displayRace(m);if(end)endRace(m)}
function onlineDraw(){
let m=mp
for(let a of m.list)if(!a.out&&!(ghost(m.party,a.id,m.elapsed)&&clock%.24<.12))racer(a.id,a.predicted??a.d,a.x,a)}
function inviteStart(){
if(!ready){setTimeout(inviteStart,200);return}
let k=location.hash.match(/^#szoba=([A-Z2-9]{10})$/i)
if(k){code.value=k[1].toUpperCase();openRoom()}}

const roamButton=document.createElement('button')
roamButton.className='party';roamButton.textContent='Szabad autózás';mpButton.after(roamButton)
roamButton.onclick=()=>openRoom(true)
document.body.insertAdjacentHTML('beforeend',`<style>
#radar{position:fixed;right:3%;top:14%;width:clamp(125px,18vw,215px);height:auto;aspect-ratio:1;border:1px solid #fff6;border-radius:14px;cursor:zoom-in}
#radar.big{width:min(84vw,74vh);left:50%;top:50%;transform:translate(-50%,-50%);cursor:zoom-out;z-index:6}
#talk{position:fixed;left:3%;bottom:6%;background:#141124dc;padding:7px;border-radius:10px;font:12px Arial;max-width:62vw}
#talk button{padding:9px}#talkInfo{display:block;margin:5px}
#mic.active{background:#b6ff40;color:#141123}
#live{top:22%;max-width:45vw;overflow:hidden}
#solo{background:#563dc2}
@media(pointer:coarse){#talk{bottom:17%}}@media(max-width:650px){#talk{max-width:80vw}#radar{top:19%;width:106px}#live{top:30%}#talk button{font-size:11px;padding:6px}}
</style><canvas id="radar" width="600" height="600" hidden></canvas>
<div id="talk" hidden><button id="mic">Mikrofon be · V</button> <button id="camShare">Kamera be</button> <button id="listen">Hangok némítása</button> <button id="shareRide">Meghívó</button><span id="talkInfo"></span></div>`)
const radar=by('radar'),talk=by('talk'),mic=by('mic'),camShare=by('camShare'),listen=by('listen'),talkInfo=by('talkInfo')
radar.onclick=()=>radar.classList.toggle('big')
by('shareRide').onclick=async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#szoba='+mp.code);talkInfo.textContent='Meghívó másolva';setTimeout(()=>{if(mp)talkInfo.textContent=''},1800)}catch{prompt('Szobakód',mp.code)}}
by('solo').onclick=()=>{
let m=mp;m.solo=m.host=true;m.list=[player(0,clean(nick.value)||'Pilóta')];m.controls={};audioStart();m.mode='lobby';launch.disabled=false;launch.click()}
function spawnRide(a){return Object.assign(a,{x:(a.id%5-2)*3.2,z:23+Math.floor(a.id/5)*7,angle:0,d:0,vx:0,vz:0,w:0})}
const isPark=(i,j)=>(i===-1&&j===-1)||(i===2&&j===1)||(i===-3&&j===2)||(i===1&&j===-3)
function passable(x,z){
if(Math.max(abs(x),abs(z))>411||arena&&Math.max(abs(x-arena[0]),abs(z-arena[1]))>35)return false
let i=Math.floor(x/100),j=Math.floor(z/100)
if(isPark(i,j))return !(abs(abs(x-i*100-50)-16)<2.1&&min(abs(z-j*100-50),abs(z-j*100-74))<2.1)
return abs(x-Math.round(x/100)*100)<10.3||abs(z-Math.round(z/100)*100)<10.3}
function cruise(a,u,dt){
if(a.out)return
a.boost=!!(u.nos&&a.n>.015&&a.s>2&&!u.brake)
a.n=cl(a.n+dt*(a.boost?-.22:u.nos?0:.065))
drive(a,u,dt,42)
let dx=a.vx*dt,dz=a.vz*dt,hit=0
if(passable(a.x+dx,a.z))a.x+=dx;else{hit=abs(a.vx);a.vx*=-.3}
if(passable(a.x,a.z+dz))a.z+=dz;else{hit=max(hit,abs(a.vz));a.vz*=-.3}
if(hit){a.w*=.7;if(hit>1.5)a.knock=(a.knock||0)+1}
a.d+=a.s*dt}
const parks=[[-1,-1],[2,1],[-3,2],[1,-3]],R={pin:.4,cone:.4,bin:.6},propDot={pin:'#ff2f55',cone:'#ff6a1a',bin:'#3fd08a'},r2=v=>Math.round(v*100)/100
function layout(){
let list=[],add=(k,x,z)=>list.push({k,hx:x,hz:z,x,z,vx:0,vz:0,h:0,down:false,t:0})
for(let r=0;r<4;r++)for(let k=0;k<=r;k++)add('pin',(k-r/2)*1.3,-55-r*1.15)
for(let k=0;k<8;k++)add('cone',25+k*8,k%2?2.5:-2.5)
for(let [x,z] of [[100,0],[0,-100]])for(let k=0;k<8;k++)add('cone',x+5*cos(k*pi/4),z+5*sin(k*pi/4))
for(let k=0;k<4;k++)for(let s of [-1,1])add('bin',-28-k*14,s*4)
return list}
function playInit(m){
m.balls=parks.map(([i,j])=>({hx:i*100+50,hz:j*100+28,x:i*100+50,z:j*100+28,vx:0,vz:0,h:0,r:0,g:'',gt:0}))
m.props=layout()}
function velo(o){return [o.vx,o.vz]}
function push(o,x,z){o.vx+=x;o.vz+=z}
function nudge(o,x,z){if(passable(o.x+x,o.z+z)){o.x+=x;o.z+=z}}
function collide(a,b,r,ma,mb,e){
let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
if(d>=r||d<1e-3)return 0
let nx=dx/d,nz=dz/d,[ax,az]=velo(a),[bx,bz]=velo(b),rel=(bx-ax)*nx+(bz-az)*nz,wa=mb/(ma+mb)
nudge(a,-nx*(r-d)*wa,-nz*(r-d)*wa);nudge(b,nx*(r-d)*(1-wa),nz*(r-d)*(1-wa))
if(rel>=0)return 0
let j=-(1+e)*rel/(1/ma+1/mb)
push(a,-nx*j/ma,-nz*j/ma);push(b,nx*j/mb,nz*j/mb)
return -rel}
function crash(a,b,kick=0){
let hit=collide(a,b,3.4,1,1,.9);if(!hit)return
let d=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=(b.x-a.x)/d,nz=(b.z-a.z)/d
if(a.boost)push(b,nx*hit*.8,nz*hit*.8)
if(b.boost)push(a,-nx*hit*.8,-nz*hit*.8)
if(kick){push(b,nx*hit*kick,nz*hit*kick);push(a,-nx*hit*kick,-nz*hit*kick)}
a.w-=hit*.05*(nx*cos(a.angle)+nz*sin(a.angle));b.w+=hit*.05*(nx*cos(b.angle)+nz*sin(b.angle))
return hit}
function slide(o,dt,drag,r){
let f=exp(-drag*dt);o.vx*=f;o.vz*=f
if(Math.hypot(o.vx,o.vz)<.05)o.vx=o.vz=0
let dx=o.vx*dt,dz=o.vz*dt
if(passable(o.x+dx+Math.sign(dx)*r,o.z))o.x+=dx;else o.vx*=-.7
if(passable(o.x,o.z+dz+Math.sign(dz)*r))o.z+=dz;else o.vz*=-.7}
function knock(p,hit,now){
if(!hit)return
p.t=now
if(hit>1.5&&!p.down){p.down=true;p.h=Math.atan2(p.vx,-p.vz)}}
function playTick(m,dt){
let cars=m.list.filter(a=>!a.out),now=m.sim,p=m.party,kick=p?.mod==='bump'&&p.phase==='play'?1.5:0
for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){let a=cars[i],b=cars[j]
if(!ghost(p,a.id,now)&&!ghost(p,b.id,now)&&crash(a,b,kick)&&p)partyTouch(p,a,b,now)}
// k scales a ball: 1 for the park balls, 3 for the Óriáslabda modifier.
for(let b of m.balls){
let k=b.k||1,mass=k>1?1.5:.3
slide(b,dt,.5,2.5*k)
let v=Math.hypot(b.vx,b.vz);if(v>.5)b.h=Math.atan2(b.vx,-b.vz);b.r-=v*dt/(2.5*k)
for(let a of cars)if(collide(a,b,1.7+2.5*k,1,mass,.8))b.by=a.id
for(let c of m.balls)if(c!==b)collide(b,c,2.5*(k+(c.k||1)),mass,c.k>1?1.5:.3,.8)
let i=Math.floor(b.x/100),j=Math.floor(b.z/100)
if(isPark(i,j)&&abs(b.x-i*100-50)<14&&b.z>j*100+53&&b.z<j*100+71){
let a=m.list.find(q=>q.id===b.by);if(a)a.goals=(a.goals||0)+1
Object.assign(b,{x:b.hx,z:b.hz,vx:0,vz:0,g:a?a.name:'',gt:now,by:null})}}
for(let p of m.props){
if(p.vx||p.vz)slide(p,dt,2.2,.3)
for(let a of cars)knock(p,collide(a,p,1.7+R[p.k],1,.05,.3),now)
for(let b of m.balls)knock(p,collide(b,p,2.5*(b.k||1)+R[p.k],b.k>1?1.5:.3,.05,.4),now)
if(p.t&&now-p.t>30000)Object.assign(p,{x:p.hx,z:p.hz,vx:0,vz:0,h:0,down:false,t:0})}
for(let p of m.props)if(Math.hypot(p.vx,p.vz)>1.5)for(let q of m.props)if(q!==p)knock(q,collide(p,q,R[p.k]+R[q.k],.05,.05,.5),now)}
function playState(m){return {
balls:m.balls.map(b=>[r2(b.x),r2(b.z),r2(b.vx),r2(b.vz),r2(b.h),r2(b.r),b.g,b.gt,b.k||1]),
props:m.props.flatMap((p,i)=>p.t||p.down||p.x!==p.hx||p.z!==p.hz?[[i,r2(p.x),r2(p.z),r2(p.h),p.down?1:0]]:[]),
party:partyState(m.party)}}
function syncPlay(m,data){
m.party=partyParse(data.party);setArena(m)
if(Array.isArray(data.balls))m.balls=data.balls.slice(0,12).filter(b=>Array.isArray(b)&&b.slice(0,6).every(Number.isFinite)).map(([x,z,vx,vz,h,r,g,gt,k])=>({x,z,vx,vz,h,r,g:clean(g),gt:Number(gt)||0,k:k>1?3:1}))
m.props??=layout()
for(let p of m.props)Object.assign(p,{x:p.hx,z:p.hz,h:0,down:false})
if(Array.isArray(data.props))for(let e of data.props){let p=Array.isArray(e)&&Number.isInteger(e[0])&&m.props[e[0]];if(p&&e.slice(1,4).every(Number.isFinite))Object.assign(p,{x:e[1],z:e[2],h:e[3],down:!!e[4]})}}
let playMesh
function buildPlay(){
playMesh={}
block(0,.05,0,.8,.1,.8,0xff6a1a);block(0,.32,0,.52,.44,.52,0xff6a1a);block(0,.6,0,.38,.12,.38,0xffffff);block(0,.78,0,.24,.26,.24,0xff6a1a);playMesh.cone=upload()
block(0,.65,0,.6,1.3,.6,0xf4f1ff);block(0,1.05,0,.64,.09,.64,0xff2f55);ball(0,1.5,0,.3,.3,.3,0xf4f1ff);playMesh.pin=upload()
block(0,.55,0,1,1.1,1,0x2f8f62);block(0,1.16,0,1.12,.12,1.12,0x1d5c40);playMesh.bin=upload()
let cols=[0xff426a,0xffffff,0x50ceff,0xffffff,0xffae31,0xffffff,0xb2ff38,0xffffff],at=(a,b)=>[2.5*cos(a)*cos(b),2.5*sin(b),2.5*sin(a)*cos(b)]
for(let i=0;i<32;i++)for(let j=-8;j<8;j++){let a=i*pi/16,b=j*pi/16,s=pi/16;quad(cols[i>>2],at(a,b),at(a+s,b),at(a+s,b+s),at(a,b+s),1+.12*sin(b))}
playMesh.ball=upload()
for(let s of [-1,1])for(let k=-6;k<6;k++){let col=k%2?0xff426a:0xf4f1ff;block(k*6+3,.7,s*36.3,6,1.4,.6,col);block(s*36.3,.7,k*6+3,.6,1.4,6,col)}
playMesh.wall=upload()
ball(0,0,0,.8,.8,.8,0x231d33);block(0,.95,0,.22,.4,.22,0xd9c08a);playMesh.bomb=upload()
ball(0,0,0,.9,.9,.9,0xff2f55);playMesh.flash=upload()}
// Szumó kerb: red and white blocks of a ring, built once per radius.
const rings=new Map()
function ringMesh(r){
if(!rings.has(r)){
let at=(d,y,t)=>[d*cos(t),y,d*sin(t)]
for(let i=0;i<64;i++){let a=i*pi/32,b=a+pi/32,col=i%2?0xff426a:0xf4f1ff
quad(col,at(r-.6,.35,a),at(r+.6,.35,a),at(r+.6,.35,b),at(r-.6,.35,b),1.1)
for(let d of [r-.6,r+.6])quad(col,at(d,0,a),at(d,.35,a),at(d,.35,b),at(d,0,b),.75)}
rings.set(r,upload())}
return rings.get(r)}
let districts
function buildTown(){
districts=[]
block(0,-1.15,0,1800,1.9,1800,0x16416a)
block(0,-.12,0,828,.2,828,0x302e45)
for(let i=-4;i<=4;i++){
let x=i*100
for(let k of [-1,1]){
block(x+11.7*k,.015,0,.2,.025,824,0xffddb5)
block(0,.019,x+11.7*k,824,.025,.2,0xffddb5)
if(i===0){block(413*k,.43,0,.4,.95,826,0x50e4df);block(0,.43,413*k,826,.95,.4,0x50e4df)}}
for(let j=-385;j<400;j+=10)if(abs(j%100)>10&&abs(j%100)<90){
block(x,.017,j,.2,.02,4,0xeccdc0);block(j,.017,x,4,.02,.2,0xeccdc0)}
if(i===0)districts.push(upload())}
districts.push(upload())
for(let i=-4;i<4;i++){
for(let j=-4;j<4;j++){
let x=i*100+50,z=j*100+50,n=100*i+23*j
let accent=[0xff557b,0x58efe6,0xffbc53,0xab87ff][(i+2*j+16)%4]
if(isPark(i,j)){
block(x,.002,z,75,.025,75,0x33515a)
for(let k of [-1,1]){
block(x+k*16,6,z,.9,12,.9,accent);block(x+k*16,6,z+24,.9,12,.9,accent)}
block(x,12,z,33,.8,1,accent);block(x,12,z+24,33,.8,1,accent)
for(let k=-3;k<=3;k++)block(x+k*9,.024,z-22,.16,.03,10,0x92cab4)
continue}
block(x,.13,z,76,.32,76,0x695a78)
for(let u of [-1,1])for(let w of [-1,1]){
let px=x+u*18,pz=z+w*18,h=7+Math.pow(rnd(n+u*3+w),2)*51
block(px,h/2,pz,31,h,31,0x383052)
block(px,h,pz,31.4,.65,31.4,accent)
block(px,h+1.6,pz,19,3,20,0x473b60)
for(let y=3;y<h-1;y+=4.5){
let tint=rnd(n+y)>.65?0xffba71:0x7365a8
block(px+15.52*u,y,pz,.1,.78,27,tint)
block(px,y,pz+15.52*w,27,.78,.1,tint)}
block(x+u*36,3.8,z+w*36,.28,7.6,.28,0x392848)
block(x+u*36,7.6,z+w*36,1.2,.65,1.2,0xffcf9a)
block(px+15.6*u,2,pz,.25,1.2,15,accent)}
}
districts.push(upload())}}
function townView(m){
if(!districts)buildTown()
if(!playMesh)buildPlay()
for(let o of districts)draw(o)
onlineDraw()
let lag=m.host?0:min(.065,(performance.now()-m.lastPacket)/1000)
for(let b of m.balls||[]){let k=b.k||1;draw(playMesh.ball,[b.x+b.vx*lag,2.5*k,b.z+b.vz*lag],b.h,k,b.r)}
for(let p of m.props||[])draw(playMesh[p.k],[p.x,p.down?R[p.k]:0,p.z],p.h,1,p.down?-pi/2:0)
let party=m.party
if(arena)draw(playMesh.wall,[arena[0],0,arena[1]])
if(arena&&party.mode==='sumo')draw(ringMesh(party.ring),[party.cx,0,party.cz])
for(let b of party?.bombs||[]){let h=m.list.find(q=>q.id===b.h),per=.12+.8*cl((b.fuse-m.elapsed)/15000)
if(h)draw(clock%per<per/2?playMesh.flash:playMesh.bomb,[h.x,3.3+.15*sin(clock*7),h.z],clock*2,.6)}
for(let f of m.fx||[]){let u=(clock-f.at)/.45;if(u<1)draw(playMesh.flash,[f.x,1.6,f.z],0,1+u*5)}
let a=m.list.find(q=>q.id===m.me),kmh=Math.round(Math.hypot(a.vx,a.vz)*3.6)+' km/h'
hud.hidden=false;stats.textContent=(party?roundName(party)+' · '+(party.phase==='podium'?'vége':clockText(min(90000,party.end-m.elapsed))):'Szabad autózás')+' · '+kmh+driftText();bar.style.width=nitro*100+'%'
nameTags(m)
let q=radar.getContext('2d')
q.fillStyle='#141327ef';q.fillRect(0,0,600,600)
q.save();q.translate(300,300);q.scale(.68,.68)
q.fillStyle='#543f6b'
for(let i=-400;i<=400;i+=100){q.fillRect(i-10,-410,20,820);q.fillRect(-410,i-10,820,20)}
for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)if(isPark(i,j)){q.fillStyle='#318385';q.fillRect(i*100+10,j*100+10,80,80)}
for(let p of m.props||[]){q.fillStyle=propDot[p.k];q.beginPath();q.arc(p.x,p.z,6,0,2*pi);q.fill()}
q.fillStyle='#fff';for(let b of m.balls||[]){q.beginPath();q.arc(b.x,b.z,8*(b.k||1),0,2*pi);q.fill()}
q.strokeStyle='#c2fbce';q.lineWidth=2;q.beginPath();q.arc(a.x,a.z,65,0,2*pi);q.stroke()
if(arena){q.strokeStyle='#ff426a';q.lineWidth=5;q.strokeRect(arena[0]-36,arena[1]-36,72,72)
if(party.mode==='sumo'){q.beginPath();q.arc(party.cx,party.cz,party.ring,0,2*pi);q.stroke()}}
for(let p of m.list)if(!p.out){
q.save();q.translate(p.x,p.z);q.rotate(p.angle);q.fillStyle=palette[p.id];q.strokeStyle='#151226';q.lineWidth=3
q.beginPath();q.moveTo(0,-21);q.lineTo(14,15);q.lineTo(0,9);q.lineTo(-14,15);q.closePath();q.fill();q.stroke()
if(a===p){q.strokeStyle='white';q.stroke()}
if(party?.bombs.some(b=>b.h===p.id)){q.strokeStyle='#ff2f55';q.lineWidth=5;q.beginPath();q.arc(0,0,27,0,2*pi);q.stroke()}
q.restore()}
q.restore()}
function rideUI(m,a){
let p=m.party,goal=(m.balls||[]).find(b=>b.gt>0&&m.elapsed-b.gt<2500),mine=p?.bombs.find(b=>b.h===m.me),now=performance.now(),say=''
if(goal)say='GÓL!'+(goal.g?' · '+goal.g:'')
if(p?.phase==='count')say=String(max(1,Math.ceil((p.go-m.elapsed)/1000)))
else if(p?.phase==='play'&&m.elapsed-p.go<900)say='RAJT!'
else if(m.note&&now<m.note.until)say=m.note.text
else if(mine)say='💣 '+max(0,Math.ceil((mine.fuse-m.elapsed)/1000))
if(say!==m.said&&/^\d$|^RAJT/.test(say))sfx(say==='RAJT!'?880:440,.2,.12)
m.said=say;signal.hidden=!say;signal.textContent=say
if(mine&&!m.hadBomb)sfx(170,.35,.12,'sawtooth')
if(mine&&now>=(m.beepAt||0)){sfx(1250,.06,.08);m.beepAt=now+1000*(.12+.8*cl((mine.fuse-m.elapsed)/15000))}
m.hadBomb=!!mine
for(let [x,z,t] of p?.booms||[])if(t>(m.boomAt??-1e9)){m.boomAt=t;boom(m,x,z,Math.hypot(x-a.x,z-a.z))}
for(let [v,k,t] of p?.outs||[])if(t>(m.outAt??-1e9)){m.outAt=t
if(v===m.me){m.note={text:'KIESTÉL · −1',until:now+1400};sfx(140,.5,.14,'sawtooth')}
else if(k===m.me){m.note={text:'KILÖKTED: '+(m.list.find(q=>q.id===v)?.name||'?')+' · +1',until:now+1400};sfx(990,.15,.1);sfx(1480,.25,.08)}}
m.fx=(m.fx||[]).filter(f=>clock-f.at<.5)
podiumUI(m,p);partyBox.hidden=!m.host||!!p
live.hidden=m.solo
let rows=m.list.filter(q=>!q.out).sort((x,y)=>(y.pp||0)-(x.pp||0)),shown=rows.slice(0,6)
if(!shown.includes(a))shown.push(a)
live.textContent=shown.map(q=>(q.id===m.me?'▶ ':'')+q.name+(q.pp?' · '+q.pp+' p':'')+(p&&p.phase!=='podium'?p.mode==='sumo'?' · 🥊'+(q.sc||0):' · 💥'+(q.bl||0):'')+(q.goals?' · '+q.goals+' gól':'')+'  '+(q===a?'':Math.round(distanceTo(a,q,true))+' m')).join('\n')+(rows.length>shown.length?'\n…':'')
v=Math.hypot(a.vx,a.vz);boost=a.boost;nitro=a.n}

// Party rounds: the host's game owns the round and sends it in every frame; guests only draw it.
document.body.insertAdjacentHTML('beforeend',`<style>
#partyBox{position:fixed;left:50%;top:3%;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:max-content;max-width:94vw}#partyGo{background:#ff426a;border:0;font:bold italic 15px Arial}
#podium{position:fixed;left:50%;top:48%;transform:translate(-50%,-50%);background:#141124e6;padding:12px 18px;border-radius:14px;text-align:center;white-space:pre-line;font:bold italic clamp(15px,2.4vw,28px)/1.4 Arial;max-width:92vw;pointer-events:none}
#podCam{display:block;height:min(36vh,60vw);max-width:86vw;margin:0 auto 9px;border-radius:10px;background:#000}
#tags{position:fixed;inset:0;pointer-events:none;overflow:hidden}#tags div{position:absolute;transform:translate(-50%,-100%);font:bold 13px Arial;text-shadow:0 1px 4px #000;white-space:nowrap}
@media(max-width:740px){#partyBox{top:auto;bottom:34%}}
</style><div id="tags"></div><div id="partyBox" hidden><button id="partyMode">Forró krumpli</button><button id="partyMod">Nincs káosz</button><button id="partyGo">▶ Parti kör</button></div><div id="podium" hidden><video id="podCam" muted playsinline autoplay></video><b id="podText"></b></div>`)
const partyBox=by('partyBox'),podium=by('podium'),podCam=by('podCam'),podText=by('podText'),tagBox=by('tags'),tagEls=new Map()
const modes={bomb:'Forró krumpli',sumo:'Szumó'},mods={ice:'Jég',bump:'Lökhárító',nos:'Végtelen nitró',ball:'Óriáslabda'}
const modeHelp={bomb:'Ne nálad robbanjon! Ütközz, és add tovább a bombát.',sumo:'Lökd ki a többieket a körből!\nKilökés +1 · kiesés −1'}
const modHelp={ice:'Jég: csúszik minden!',bump:'Lökhárító: minden ütközés repít!',nos:'Végtelen nitró: soha nem fogy el!',ball:'Óriáslabda: vigyázz, gurul!'}
const anyOf=l=>l[Math.floor(Math.random()*l.length)],roundName=p=>modes[p.mode]+(p.mod?' + '+mods[p.mod]:'')
let pick={mode:'bomb',mod:''},arena=null
function cycle(e,key,list,text){e.currentTarget.blur();pick[key]=list[(list.indexOf(pick[key])+1)%list.length];e.currentTarget.textContent=text(pick[key])}
by('partyMode').onclick=e=>cycle(e,'mode',['bomb','sumo','rnd'],v=>modes[v]||'🎲 Véletlen játék')
by('partyMod').onclick=e=>cycle(e,'mod',['','ice','bump','nos','ball','rnd'],v=>v==='rnd'?'🎲 Véletlen káosz':v?'Káosz: '+mods[v]:'Nincs káosz')
const ghost=(p,id,now)=>!!p?.gh?.some(g=>g[0]===id&&g[1]>now)
function setArena(m){let p=m.party;arena=p&&p.phase!=='podium'?[p.cx,p.cz]:null}
// Szumó spawns inside the ring but clear of the goal posts 16 m from the centre.
function arenaSpawn(p,a,t){let r=p.mode==='sumo'?min(12,p.ring-3):32;return Object.assign(a,{x:p.cx+r*sin(t),z:p.cz-r*cos(t),angle:t+pi,vx:0,vz:0,w:0,s:0,t:0})}
function clockText(ms){let s=max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
by('partyGo').onclick=e=>{
e.currentTarget.blur();let m=mp;if(!m?.host||!m.free||m.mode!=='race'||m.party)return
// Véletlen picks a game and always adds a modifier.
let mode=pick.mode==='rnd'?anyOf(Object.keys(modes)):pick.mode,mod=pick.mod==='rnd'||pick.mode==='rnd'&&!pick.mod?anyOf(Object.keys(mods)):pick.mod
let park=anyOf(parks),[i,j]=park,cars=m.list.filter(a=>!a.out),t=Math.random()*2*pi
let p=m.party={mode,mod,cx:i*100+50,cz:j*100+50,ring:min(28,12+cars.length),phase:'count',go:m.sim+3000,end:m.sim+93000,bombs:[],wait:[],booms:[],outs:[],gh:[],touch:{},top:[]}
cars.forEach((a,k)=>{a.bl=a.ht=a.sc=a.ro=0;arenaSpawn(p,a,t+2*pi*k/cars.length)})
if(mod==='ball')Object.assign(m.balls[parks.indexOf(park)],{k:3,x:p.cx,z:p.cz,vx:0,vz:0})
setArena(m)}
function dropBomb(p,cars,now){
let free=cars.filter(a=>!p.bombs.some(b=>b.h===a.id))
if(free.length)p.bombs.push({h:free[Math.floor(Math.random()*free.length)].id,fuse:now+12000+Math.random()*8000,prev:-1,pt:now})}
// Forró krumpli: a bump passes the bomb to a car without one; the receiver can't hand it straight back for 1 s.
// Szumó: a bump only remembers who touched whom, for crediting ring-outs.
function partyTouch(p,x,y,now){
if(p.phase!=='play')return
if(p.mode==='sumo'){p.touch[x.id]=[y.id,now];p.touch[y.id]=[x.id,now];return}
for(let [a,b] of [[x,y],[y,x]]){let bomb=p.bombs.find(q=>q.h===a.id)
if(bomb&&!p.bombs.some(q=>q.h===b.id)&&!(bomb.prev===b.id&&now-bomb.pt<1000)){Object.assign(bomb,{h:b.id,prev:a.id,pt:now});return}}}
function bombTick(p,cars,now,dt){
p.bombs=p.bombs.filter(b=>cars.some(a=>a.id===b.h))
while(p.bombs.length+p.wait.length<Math.ceil(cars.length/5))p.wait.push(now)
for(let t of p.wait)if(t<=now)dropBomb(p,cars,now)
p.wait=p.wait.filter(t=>t>now)
for(let b of [...p.bombs]){
let h=cars.find(a=>a.id===b.h);h.ht=(h.ht||0)+dt
if(now<b.fuse)continue
h.bl=(h.bl||0)+1;p.bombs.splice(p.bombs.indexOf(b),1);p.wait.push(now+3000);p.booms.push([r2(h.x),r2(h.z),now])
for(let a of cars){let dx=a.x-h.x,dz=a.z-h.z,d=Math.hypot(dx,dz),t=d>.5?Math.atan2(dz,dx):Math.random()*2*pi
if(d<12){a.vx+=(12-d)*2*cos(t);a.vz+=(12-d)*2*sin(t);a.w+=(Math.random()-.5)*8}}}
p.booms=p.booms.filter(b=>now-b[2]<2000)}
// A car leaving the ring loses a point; whoever touched it in the last 5 s gains one. It respawns near the centre as a 2 s ghost.
function sumoTick(p,cars,now){
p.gh=p.gh.filter(g=>g[1]>now);p.outs=p.outs.filter(o=>now-o[2]<2000)
for(let a of cars){
if(Math.hypot(a.x-p.cx,a.z-p.cz)<=p.ring)continue
let [who,at]=p.touch[a.id]||[],k=now-at<5000&&cars.find(q=>q.id===who)
a.sc=(a.sc||0)-1;a.ro=(a.ro||0)+1;if(k)k.sc=(k.sc||0)+1
p.outs.push([a.id,k?k.id:-1,now]);delete p.touch[a.id]
let t=Math.random()*2*pi,r=Math.random()*p.ring*.4
Object.assign(a,{x:p.cx+r*sin(t),z:p.cz-r*cos(t),angle:Math.random()*2*pi,vx:0,vz:0,w:0,s:0,t:0})
p.gh.push([a.id,now+2000])}}
function partyTick(m,dt){
let p=m.party;if(!p)return
let now=m.sim,cars=m.list.filter(a=>!a.out),on=p.phase!=='podium'
if(p.phase==='count'&&now>=p.go)p.phase='play'
grip=p.mod==='ice'&&on?.35:1
if(p.mod==='nos'&&on)for(let a of cars)a.n=1
if(p.phase==='play'){
if(p.mode==='sumo')sumoTick(p,cars,now);else bombTick(p,cars,now,dt)
if(now>=p.end){
let ranked=[...cars].sort(p.mode==='sumo'?(a,b)=>(b.sc||0)-(a.sc||0)||(a.ro||0)-(b.ro||0):(a,b)=>(a.bl||0)-(b.bl||0)||(a.ht||0)-(b.ht||0))
ranked.slice(0,3).forEach((a,i)=>a.pp=(a.pp||0)+3-i)
Object.assign(p,{phase:'podium',bombs:[],wait:[],gh:[],top:ranked.slice(0,3).map(a=>a.id)})}}
if(p.phase==='podium'&&now>=p.end+6000){
m.party=null;grip=1
for(let b of m.balls)if(b.k>1)Object.assign(b,{k:1,x:b.hx,z:b.hz,vx:0,vz:0})}
setArena(m)}
function partyState(p){return p&&{mode:p.mode,mod:p.mod,cx:p.cx,cz:p.cz,ring:p.ring,phase:p.phase,go:p.go,end:p.end,bombs:p.bombs.map(b=>[b.h,Math.round(b.fuse)]),booms:p.booms,outs:p.outs,gh:p.gh.map(g=>[g[0],Math.round(g[1])]),top:p.top}}
function partyParse(p){
if(!p||!Object.hasOwn(modes,p.mode)||!(p.mod===''||Object.hasOwn(mods,p.mod))||!['count','play','podium'].includes(p.phase)||![p.cx,p.cz,p.go,p.end,p.ring].every(Number.isFinite))return null
let list=v=>Array.isArray(v)?v:[]
return {mode:p.mode,mod:p.mod,cx:p.cx,cz:p.cz,ring:min(28,max(12,Math.round(p.ring))),phase:p.phase,go:p.go,end:p.end,
outs:list(p.outs).slice(0,30).filter(o=>Array.isArray(o)&&o.slice(0,3).every(Number.isFinite)),
gh:list(p.gh).slice(0,15).filter(g=>Array.isArray(g)&&g.slice(0,2).every(Number.isFinite)),
bombs:list(p.bombs).slice(0,3).filter(b=>Array.isArray(b)&&Number.isInteger(b[0])&&Number.isFinite(b[1])).map(([h,fuse])=>({h,fuse})),
booms:list(p.booms).slice(0,9).filter(b=>Array.isArray(b)&&b.slice(0,3).every(Number.isFinite)),
top:list(p.top).slice(0,3).filter(Number.isInteger)}}
// Game sounds go straight to the speakers, so they still play when the music is muted.
function sfx(f,len,amp,type='square'){
if(!ac)return
let t=ac.currentTime,src=type==='noise'?ac.createBufferSource():ac.createOscillator(),vol=ac.createGain()
if(type==='noise'){src.buffer=noise;src.loop=true}else{src.type=type;src.frequency.value=f}
vol.gain.setValueAtTime(amp,t);vol.gain.exponentialRampToValueAtTime(.0001,t+len);src.connect(vol);vol.connect(ac.destination);src.start(t);src.stop(t+len)}
function boom(m,x,z,d){
(m.fx||=[]).push({x,z,at:clock})
for(let k=0;k<28&&puffs.length<160;k++)puffs.push({p:[x+(Math.random()-.5)*9,.4+Math.random()*2.5,z+(Math.random()-.5)*9],t:0,life:.7+Math.random()})
let k=cl(1-d/150);if(k){sfx(0,1,.5*k,'noise');sfx(55,.7,.6*k,'sine')}}
function podiumUI(m,p){
let win=p?.phase==='podium'&&m.list.find(q=>q.id===p.top[0]),own=win&&win.id===m.me
let src=(win&&(own?m.camVideo:m.camRx.get(win.pid)?.video)?.srcObject)||null
if(podCam.srcObject!==src){podCam.srcObject=src;if(src)podCam.play().catch(()=>{})}
podCam.hidden=!src;podCam.style.transform=own?'scaleX(-1)':''
podium.hidden=!(p?.phase==='count'||win)
if(p?.phase==='count')podText.textContent=modes[p.mode]+'\n'+modeHelp[p.mode]+(p.mod?'\n'+modHelp[p.mod]:'')
else if(win)podText.textContent=p.top.map((id,i)=>{let q=m.list.find(q=>q.id===id);return q?['🏆 ','2. ','3. '][i]+q.name+' +'+(3-i):''}).filter(Boolean).join('\n')}
// Labels follow the other cars on screen using the same projection as the vertex shader.
function nameTags(m){
let seen=new Set(),V=camView,dot=(u,w)=>u[0]*w[0]+u[1]*w[1]+u[2]*w[2]
if(V&&!m.solo)for(let q of m.list){
if(q.out||q.id===m.me)continue
let d=[q.x-V.eye[0],4.4-V.eye[1],q.z-V.eye[2]],z=dot(d,V.forward)
if(z<1||z>160)continue
let x=(1+dot(d,V.right)*V.f*V.h/V.w/z)*V.w/2,y=(1-dot(d,V.up)*V.f/z)*V.h/2
if(x<-60||x>V.w+60||y<-30||y>V.h+30)continue
let el=tagEls.get(q.id),bomb=m.party?.bombs.find(b=>b.h===q.id)
if(!el){el=document.createElement('div');tagBox.append(el);tagEls.set(q.id,el)}
el.textContent=(bomb?'💣 '+max(0,Math.ceil((bomb.fuse-m.elapsed)/1000))+' · ':'')+q.name
el.style.color=palette[q.id];el.style.left=x+'px';el.style.top=y+'px';el.hidden=false;seen.add(q.id)}
for(let [id,el] of tagEls)if(!seen.has(id))el.hidden=true}
function partyClear(){arena=null;grip=1;partyBox.hidden=podium.hidden=true;podCam.srcObject=null;tagBox.replaceChildren();tagEls.clear()}

function distanceTo(a,b,free){return free?Math.hypot(a.x-b.x,a.z-b.z):Math.hypot(bend(a.d)+a.x-bend(b.d)-b.x,a.d-b.d)}
function voiceLevel(m,id){
if(mp!==m||m.mode!=='race'||document.hidden||(!m.host&&performance.now()-m.lastPacket>1200))return 0
let a=m.list.find(q=>q.id===m.me),b=m.list.find(q=>q.pid===id)
if(!a||!b||a.out||b.out)return 0
return sm((65-distanceTo(a,b,m.free))/55)}
function closeAudio(entry){
entry.track?.stop()
if(entry.audio){entry.audio.pause();entry.audio.srcObject=null}
entry.call.close()}
function stopMic(m){
m.request=null
m.mic?.getTracks().forEach(t=>t.stop());m.mic=null
for(let item of m.tx?.values()||[])closeAudio(item)
m.tx?.clear();mic.classList.remove('active');mic.textContent='Mikrofon be · V';mic.disabled=false}
function stopTalk(m){
stopMic(m);stopCam(m);for(let item of m.rx?.values()||[])closeAudio(item)
for(let item of [...m.camRx?.values()||[]])item.call.close()
m.rx?.clear();m.camRx?.clear();talk.hidden=radar.hidden=true;radar.classList.remove('big');talkInfo.textContent=''}
// Webcam TVs: each sharer calls every other player with one low-res video stream; muted <video> elements feed tvFeed().
function stopCam(m){
m.camAsk=null
m.cam?.getTracks().forEach(t=>t.stop());m.cam=null
if(m.camVideo){m.camVideo.srcObject=null;m.camVideo=null}
for(let item of [...m.camTx?.values()||[]])closeAudio(item)
m.camTx?.clear();camShare.classList.remove('active');camShare.textContent='Kamera be'}
function camEntry(m,call){
if(mp!==m||m.mode!=='race'||!m.list.some(a=>!a.out&&a.pid===call.peer&&a.id!==m.me)){call.close();return}
let id=call.peer;m.camRx.get(id)?.call.close()
let video=Object.assign(document.createElement('video'),{muted:true,playsInline:true,autoplay:true})
let item={call,video};m.camRx.set(id,item)
let clear=()=>{video.srcObject=null;if(m.camRx.get(id)===item)m.camRx.delete(id)}
call.on('stream',s=>{video.srcObject=s;video.play().catch(()=>{})})
call.on('close',clear);call.on('error',clear);call.answer()}
// Free roam streams a TV only to players who can see it: within 160 m, ahead of their car or within 15 m,
// with no building between (sampled every 4 m), and among their 6 nearest such cars. The round winner streams to all on the podium.
function camSees(v,c){
let dx=c.x-v.x,dz=c.z-v.z,d=Math.hypot(dx,dz),n=Math.floor(d/4)
if(d>160||d>15&&dx*sin(v.angle)-dz*cos(v.angle)<.2*d)return false
for(let k=1;k<n;k++)if(!passable(v.x+dx*k/n,v.z+dz*k/n))return false
return true}
function camWatch(m){
let p=m.party,win=p?.phase==='podium'?p.top[0]:null,cars=m.list.filter(q=>!q.out),gap=(v,c)=>Math.hypot(c.x-v.x,c.z-v.z)
m.camLive=new Map(cars.map(v=>{
let s=new Set(cars.filter(c=>c!==v&&camSees(v,c)).sort((a,b)=>gap(v,a)-gap(v,b)).slice(0,6).map(c=>c.id))
if(win!=null)s.add(win);return [v.id,s]}))}
function camTick(m){
if(m.solo||m.mode!=='race')return
let now=performance.now()
if(m.free&&now>=(m.camAt||0)){m.camAt=now+300;camWatch(m)}
for(let [id,item] of m.camTx){let v=m.list.find(q=>q.pid===id&&!q.out)
if(!v){closeAudio(item);m.camTx.delete(id)}else item.track.enabled=!m.camLive||!!m.camLive.get(v.id)?.has(m.me)}
if(!m.cam)return
for(let q of m.list){
let id=q.pid;if(q.out||!id||q.id===m.me||m.camTx.has(id)||now<(m.retry.get('cam'+id)||0))continue
m.retry.set('cam'+id,now+3000)
// One clone per viewer, so each viewer's stream can be paused on its own.
let track=m.cam.getVideoTracks()[0].clone()
try{
let call=m.peer.call(id,new MediaStream([track]),{metadata:{cam:1}});if(!call){track.stop();continue}
let item={call,track};m.camTx.set(id,item);let clear=()=>{track.stop();if(m.camTx.get(id)===item)m.camTx.delete(id)}
call.on('close',clear);call.on('error',clear)
}catch{track.stop()}}}
camShare.onclick=async()=>{
let m=mp;if(!m||m.solo||m.mode!=='race')return
talkInfo.textContent='';camShare.blur()
if(m.cam||m.camAsk){stopCam(m);return}
let ask=m.camAsk={};camShare.textContent='Mégse'
try{
// Reuse the head-tracking camera when it runs, so phones don't have to open the camera twice.
let live=stream?.getVideoTracks()[0],s=live?.readyState==='live'?new MediaStream([live.clone()]):await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:192},height:{ideal:144},frameRate:{max:15}},audio:false})
if(m.camAsk!==ask||mp!==m||document.hidden){s.getTracks().forEach(t=>t.stop());return}
let t=s.getVideoTracks()[0];t.applyConstraints({width:{ideal:192},height:{ideal:144},frameRate:{max:15}}).catch(()=>{})
m.camAsk=null;m.cam=s;m.retry.clear();m.camVideo=Object.assign(document.createElement('video'),{muted:true,playsInline:true,srcObject:s});m.camVideo.play().catch(()=>{})
camShare.textContent='● Kamera adás';camShare.classList.add('active')
t.onended=()=>{if(m.cam===s)stopCam(m)}
camTick(m)
}catch{if(m.camAsk===ask){stopCam(m);talkInfo.textContent='A kamerához böngészőengedély szükséges.'}}}
function voiceEntry(m,call){
if(mp!==m||m.mode!=='race'||!m.list.some(a=>!a.out&&a.pid===call.peer&&a.id!==m.me)){call.close();return}
let id=call.peer,old=m.rx.get(id);if(old)closeAudio(old)
let audio=new Audio();audio.volume=0;audio.autoplay=true
let item={call,audio};m.rx.set(id,item)
let clear=()=>{audio.pause();audio.srcObject=null;if(m.rx.get(id)===item)m.rx.delete(id)}
call.on('stream',stream=>{audio.srcObject=stream;audio.play().catch(()=>{talkInfo.textContent='Kattints a játékra a beszéd engedélyezéséhez.'})})
call.on('close',clear);call.on('error',clear);call.answer()}
function voiceTick(m){
if(m.solo||m.mode!=='race')return
let now=performance.now()
for(let [id,item] of m.rx)item.audio.volume=m.quiet?0:voiceLevel(m,id)
for(let [id,item] of m.tx){
item.track.enabled=voiceLevel(m,id)>0
if(!m.list.some(q=>q.pid===id&&!q.out)){closeAudio(item);m.tx.delete(id)}}
if(!m.mic||document.hidden)return
for(let q of m.list){
let id=q.pid;if(q.out||!id||q.id===m.me||m.tx.has(id)||now<(m.retry.get(id)||0))continue
m.retry.set(id,now+3000)
let track=m.mic.getAudioTracks()[0].clone();track.enabled=false
try{
let call=m.peer.call(id,new MediaStream([track]))
if(!call){track.stop();continue}
let item={call,track};m.tx.set(id,item)
let clear=()=>{track.stop();if(m.tx.get(id)===item)m.tx.delete(id)}
call.on('close',clear);call.on('error',clear)
}catch{track.stop()}}
}
mic.onclick=async()=>{
let m=mp;if(!m||m.solo||m.mode!=='race')return
talkInfo.textContent=''
if(m.mic||m.request){stopMic(m);return}
let req=m.request={};mic.textContent='Mégse'
try{
let s=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
if(m.request!==req||mp!==m||document.hidden){s.getTracks().forEach(t=>t.stop());return}
m.request=null;m.mic=s;m.retry.clear();mic.textContent='● Adás · 65 m · V';mic.classList.add('active')
s.getAudioTracks()[0].onended=()=>{if(m.mic===s)stopMic(m)}
voiceTick(m)
}catch{if(m.request===req){stopMic(m);talkInfo.textContent='A mikrofonhoz böngészőengedély szükséges.'}}}
listen.onclick=()=>{if(!mp)return;mp.quiet=!mp.quiet;listen.textContent=mp.quiet?'Beszéd be':'Hangok némítása';voiceTick(mp)}
document.addEventListener('pointerdown',()=>{for(let item of mp?.rx?.values()||[])if(item.audio.paused&&item.audio.srcObject)item.audio.play().catch(()=>{})})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mp){stopMic(mp);stopCam(mp);for(let item of mp.rx?.values()||[])item.audio.volume=0}})
window.addEventListener('pagehide',()=>{if(mp)stopTalk(mp)})
window.addEventListener('keydown',e=>{if(mp?.mode!=='race'||e.repeat)return
if(e.code==='KeyV'&&!mp.solo)mic.click()
if(e.code==='KeyM'&&mp.free)radar.click()})

inviteStart()

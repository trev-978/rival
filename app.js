const app=document.getElementById('app'),nav=document.getElementById('nav');
const MODES={price:'Price check',hl:'Higher or lower',who:'Mystery person',math:'Quick math',react:'Reaction time'};
const db=SUPABASE_URL&&SUPABASE_KEY?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
let me=null,mine=[],tab='Play',timer=null;
const dayStr=(back=0)=>{const d=new Date();d.setDate(d.getDate()-back);return d.toLocaleDateString('en-CA')};
let today=dayStr(),dayNo=Math.floor(Date.parse(today)/864e5);
function el(tag,text='',cls,fn){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;if(fn)e.onclick=fn;app.append(e);return e}
function row(a,b){const r=el('div','','row');for(const t of[a,b]){const s=document.createElement('span');s.textContent=t;r.append(s)}return r}
function input(ph,type='text'){const i=el('input');i.placeholder=ph;i.type=type;i.setAttribute('aria-label',ph);return i}
const clear=()=>{app.classList.remove('swiped');clearTimeout(timer);app.textContent=''};
const pick=(a,n)=>Array.from({length:n},(_,i)=>a[(dayNo*n+i)%a.length]);
const mineToday=m=>mine.find(s=>s.day===today&&s.mode===m);
const r2=n=>Math.round(n*100)/100;
const avg=a=>a.length?r2(a.reduce((t,s)=>t+s.score,0)/a.length):0;
// reaction time (ms) to points, straight lines between these marks
const CURVE=[[150,100],[200,90],[300,65],[500,30],[1000,10],[3000,0]];
function reactScore(ms){if(ms<=150)return 100;for(let i=1;i<CURVE.length;i++){const[a,x]=CURVE[i-1],[b,y]=CURVE[i];if(ms<=b)return r2(x+(y-x)*(ms-a)/(b-a))}return 0}
// one correct answer: 12.5 points at 1 s or less, sliding down to 5 at 8 s or more
const mathPoints=sec=>12.5-7.5*Math.max(0,Math.min(1,(sec-1)/7));
const local=()=>{try{return JSON.parse(localStorage.getItem('rival'))||[]}catch(e){return[]}};
function streak(){const d=new Set(mine.map(s=>s.day));let i=d.has(today)?0:1,n=0;while(d.has(dayStr(i))){n++;i++}return n}

const realDay=dayNo;let duel=null;
function review(m,headline){clear();el('h2',MODES[m]);el('p',headline,'big');extras(m);el('hr')}
async function finishDuel(score,m){const{error}=await db.rpc('battle_finish',{b:duel,s:score});
  if(error){clear();el('p','Could not save your battle score. Check your connection.');el('button','Try again','hot',()=>finishDuel(score,m));return}
  try{localStorage.setItem('rival-b-'+me.id+duel,JSON.stringify(temp))}catch(e){}
  review(m,score+' / 100');el('button','Back to duels','teal',()=>go('Duels'))}
async function save(mode,score){
  busy=false;
  if(duel)return finishDuel(score,mode);
  if(practice){review(mode,score+' / 100');el('button','Practice again','hot',()=>startPractice(mode));el('button','Back to practice','teal',()=>go('Practice'));return}
  const r={day:today,mode,score};
  if(me){const{error}=await db.from('scores').insert({...r,user_id:me.id});
    if(error&&error.code!=='23505'){clear();el('p','Could not save your score. Check your connection.');el('button','Try saving again','hot',()=>save(mode,score));return}}
  mine.push(r);if(!me)try{localStorage.setItem('rival',JSON.stringify(mine))}catch(e){}
  result(mode);confetti();
}
const INFO={
price:['Guess the US price of 3 everyday products.','A Stanley tumbler. You type 40.','Each item: 100 minus the percent you are off (never below 0). Your score is the average of the 3.'],
hl:['Pick the bigger number in 5 matchups.','"Moons of Mars" or "Moons of Earth"? Tap Mars.','20 points for each correct pick.'],
who:['Name a famous person from up to 5 clues. Each wrong guess reveals another.','"I was born in Germany." You type a last name.','First clue 100, then 80, 60, 40, 20. Miss all 5 and you get 0.'],
math:['Solve 8 multiplication problems as fast as you can.','7 × 8. You type 56.','Each correct answer is worth 5 to 12.5 points. Answer in 1 second for all 12.5; it drops steadily to 5 at 8 seconds. Wrong answers get 0.'],
react:['3 rounds. Tap to start, wait, then tap the moment you see GO. Your score is the average.','The button says "Wait…", then "GO". Tap!','Every millisecond counts. 150 ms or faster: 100. 200 ms: 90. 300 ms: 65. 500 ms: 30. 1 second: 10. 3 seconds or more, or tapping early: 0. Times in between score in between.']};
function intro(m,seen){clear();const[how,ex,sc]=INFO[m];el('h2',MODES[m],'title');
 for(const[t,x]of[['How it works',how],['Example',ex],['Scoring',sc]]){el('h3',t);el('p',x)}
 if(seen==='practice')return el('button','Start practice','hot',()=>startPractice(m));
 if(seen)return el('button','Back to my result','hot',()=>result(m));
 el('p','You get one try today.','count');el('button','Start','hot',()=>(busy=true,play[m]()));el('button','Back','',()=>go('Play'))}
const dkey=()=>'rival-d-'+today+(me?me.id:'');
const detail=()=>{try{return JSON.parse(localStorage.getItem(dkey()))||{}}catch(e){return{}}};
const memo={};
let practice=false,temp={},busy=false;
function keep(k,v){if(duel||practice){temp[k]=v;return}memo[k]=v;try{localStorage.setItem(dkey(),JSON.stringify({...detail(),...memo}))}catch(e){}}
const WHY={Carrot:'It’s a vegetable; the others are fruits.',Moon:'It orbits Earth; the others are planets that orbit the Sun.',Racket:'It’s for sports like tennis; the others are golf clubs.',Dolphin:'It’s a mammal; the others are fish.',Glass:'It isn’t a metal.','48':'It isn’t a perfect square (16 = 4², 25 = 5², 36 = 6²).','15':'It isn’t prime (3 × 5).',Flute:'It’s a wind instrument; the others have strings.',Sydney:'It isn’t a national capital (Australia’s is Canberra).',HTML:'It’s a markup language, not a programming language.',Meter:'The other units are named after people.',Toronto:'It’s a Canadian city; the others are U.S. states.'};
function mathQs(){let seed=dayNo;const r=()=>(seed=(seed*48271)%2147483647)%18+3;return Array.from({length:8},()=>[r(),r()])}
function card(title,a,b){const c=el('div','','card');const h=document.createElement('strong');h.textContent=title;c.append(h,row(a,b))}
function extras(m){const d=duel||practice?temp:{...detail(),...memo},you=(k,i)=>d[k]?'You: '+d[k][i]:'';
 if(m==='react'){if(d.react===undefined)return;[].concat(d.react).forEach((t,i)=>card('Round '+(i+1),t===null?'Too early':t+' ms',t===null?'0':t<220?'Lightning fast':t<270?'Fast':t<350?'About average':'On the slow side'));return}
 el('h3','Answers');
 if(secure(m)){const box=el('div');db.rpc('quiz_next',{m}).then(({data})=>{for(const x of data?.done?data.log:[]){card(...x);box.append(app.lastChild)}});return}
 if(['mem','odd','trivia','wild','zoom','geo'].includes(m))return(d[m]||[]).forEach(x=>{card(...x);if(m==='odd'&&WHY[x[1]]){const p=document.createElement('p');p.textContent=WHY[x[1]];app.lastChild.append(p)}});
 if(m==='price')pick(PRICES,3).forEach(([n,p],i)=>card(n,'About $'+p,d.price?'You: $'+d.price[i]:''));
 if(m==='hl')pick(PAIRS,5).forEach(([a,x,b,y],i)=>card(x>y?a:b,`${a}: ${x} · ${b}: ${y}`,you('hl',i)));
 if(m==='who')card(pick(PEOPLE,1)[0][0],'Correct answer',d.who?'Your guesses: '+d.who.join(', '):'');
 if(m==='math')mathQs().forEach(([a,b],i)=>{const q=d.math?.[i];card(`${a} × ${b} = ${a*b}`,q?`You: ${q[0]}`:'',q?`Time: ${q[1]} s\nPoints: ${q[2]}`:'')})}
const todays=()=>mix(Object.keys(MODES),rng(realDay*31+5)).slice(0,5);
const dayTotal=(a,day=today)=>r2(a.filter(x=>x.day===day&&(day!==today||todays().includes(x.mode))).reduce((t,x)=>t+x.score,0));
function rank(){if(mine.length<10)return'Rookie';const v=avg(mine);return v>=85?'ZUNO':v>=75?'Diamond':v>=70?'Platinum':v>=60?'Gold':v>=50?'Silver':'Bronze'}
function achievements(){const days=[...new Set(mine.map(x=>x.day))];let run=0,best=0,prev=null;
 for(const d of [...days].sort()){const n=Date.parse(d)/864e5;run=n===prev+1?run+1:1;prev=n;best=Math.max(best,run)}
 const top=Math.max(0,...days.map(d=>dayTotal(mine,d)));
 for(const[title,list]of[['Streaks',[3,7,10,14,21,30,45,60,75,90,100,150,200,270,365].map(n=>[`${n}-day streak`,best>=n])],
  ['Daily score totals',[100,150,250,350,400,450,500].map(n=>[`${n} points in a day`,top>=n])],
  ['Game mastery',Object.keys(MODES).map(m=>[`90+ on ${MODES[m]}`,mine.some(x=>x.mode===m&&x.score>=90)])],
  ['Weekly points',[1000,1500,2000,2500].map(n=>[`${n} points in a week`,days.some(d=>{const t=Date.parse(d);return mine.filter(x=>{const g=(Date.parse(x.day)-t)/864e5;return g>=0&&g<7}).reduce((a,x)=>a+x.score,0)>=n})])],
  ['Dedication',[10,50,100,250,500].map(n=>[`${n} rounds played`,mine.length>=n])]]){
  const d=el('details','','card'),h=document.createElement('summary');h.textContent=`${title} (${list.filter(x=>x[1]).length}/${list.length})`;d.append(h);
  for(const[n,ok]of list)d.append(row((ok?'🏆 ':'🔒 ')+n,ok?'Unlocked':''))}}
async function alertCard(box){if(!me)return;const f=await db.from('friends').select('*').eq('accepted',true);const ids=(f.data||[]).map(x=>x.requester===me.id?x.addressee:x.requester);if(!ids.length)return;
 const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).eq('day',today)]);if(p.error||s.error||!box.isConnected)return;
 const top=p.data.map(u=>[u.username,dayTotal(s.data.filter(x=>x.user_id===u.id)),u.avatar]).sort((a,b)=>b[1]-a[1])[0],you=dayTotal(mine);if(!top)return;
 box.className='card versus';box.onclick=()=>go('Duels');
 const side=(n,v,av)=>{const d=span(box,'side','');paint(span(d,'avatar',''),av,n);span(d,'desc',n);span(d,'num',v)};side(me.username,you,me.avatar);span(box,'vs','VS');side(top[0],top[1],top[2]);
 span(box,'status',top[1]>you?'ZUNO alert: take back the lead ›':top[1]<you?'You’re ahead. Challenge them ›':'Dead even. Settle it in a duel ›')}
function result(m){
  clear();const s=mineToday(m).score;
  el('h2',MODES[m]);el('p',s+' / 100','big');extras(m);el('hr');
  const b=el('button','Challenge a friend','hot',async()=>{
    const text=`I scored ${s} in ${MODES[m]} on ZUNO today. Beat me.`,url=location.origin+location.pathname+(me?'?add='+me.username:'');
    try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);b.textContent='Copied'}}catch(e){}});
  el('button','How it works and scoring','gold',()=>intro(m,true));
  el('button','Play another mode','teal',()=>go('Play'));
  header();
}
function startPractice(m){practice=true;temp={};do{dayNo=1+Math.floor(Math.random()*1e5)}while(dayNo%4===realDay%4||dayNo%5===realDay%5);(busy=true,play[m]())}
const play={
 price(){const items=pick(PRICES,3);let n=0,t=0,g=[];(function ask(){clear();const[name,p]=items[n];el('h2',name);el('p',`${n+1} of 3`,'count');el('p','Guess the US price in dollars.');const i=input('Your guess','number');
  el('button','Lock it in','hot',()=>{if(i.value==='')return;g.push(+i.value);t+=Math.max(0,100*(1-Math.abs(i.value-p)/p));if(++n<3)return ask();keep('price',g);save('price',r2(t/3))})})()},
 hl(){const q=pick(PAIRS,5);let n=0,c=0,g=[];(function ask(){clear();const[a,x,b,y]=q[n];el('h2','Which number is bigger?');el('p',`${n+1} of 5`,'count');
  for(const[t,w]of[[a,x>y],[b,y>x]])el('button',t,'',()=>{c+=w;g.push(t);if(++n<5)return ask();keep('hl',g);save('hl',c*20)})})()},
 who(){const[name,clues]=pick(PEOPLE,1)[0],last=name.split(' ').pop().toLowerCase();let n=1,tries=[];(function ask(){clear();el('h2','Who am I?');el('p',`Clue ${n} of 5`,'count');clues.slice(0,n).forEach(c=>el('p',c));const i=input('Last name');
  el('button','Guess','hot',()=>{const g=i.value.trim().toLowerCase();if(!g)return;tries.push(i.value.trim());keep('who',tries);if(g===last||g===name.toLowerCase())return save('who',120-n*20);if(n===5)return save('who',0);n++;ask()})})()},
 math(){let n=0,total=0,log=[];const qs=mathQs();(function ask(){clear();const[a,b]=qs[n];el('h2',`${a} × ${b}`);el('p',`${n+1} of 8`,'count');const i=input('Answer','number');i.focus();const t0=performance.now();let done=false;
  const next=()=>{if(done||i.value==='')return;done=true;const sec=(performance.now()-t0)/1000,pts=+i.value===a*b?r2(mathPoints(sec)):0;total+=pts;log.push([+i.value,r2(sec),pts]);if(++n<8)return ask();keep('math',log);save('math',r2(total))};
  el('button','Next','hot',next);i.onkeydown=e=>{if(e.key==='Enter')next()}})()},
react(){let n=0,total=0,times=[];(function ask(){clear();el('h2','Tap when it says GO');el('p',`${n+1} of 3`,'count');let t0=0,on=false;
  const b=el('button','Tap to start','hot',()=>{if(!on){on=true;b.textContent='Wait…';timer=setTimeout(()=>{t0=performance.now();b.textContent='GO'},1500+Math.random()*3000);return}
   clearTimeout(timer);const ms=t0?Math.round(performance.now()-t0):null;times.push(ms);total+=ms===null?0:reactScore(ms);
   const end=()=>{keep('react',times);save('react',r2(total/3))};if(++n===3)return end();
   clear();el('p',ms===null?'Too early':ms+' ms','big');el('button','Next round','hot',ask)});b.style.height='240px';b.style.fontSize='2rem'})()}
};
// batch 2 games
Object.assign(MODES,{mem:'Memory master',odd:'Odd one out',trivia:'Five second trivia',wild:'Daily wildcard'});
Object.assign(INFO,{
mem:['Memorize the digits, then type them back. Each level adds one.','See 4 9 1, then type 491.','12.5 points per level, 8 levels. One miss ends the game.'],
odd:['Tap the one that does not belong. 5 rounds.','Apple, Banana, Carrot, Grape: tap Carrot.','20 points per correct answer.'],
trivia:['5 questions, 5 seconds each.','"How many days in a week?" Tap 7.','Correct: 10 points plus up to 10 more for speed. Wrong or too slow: 0.'],
wild:['A twist that rotates daily: backwards memory, smallest number, or addition sprint. 5 rounds.','Backwards: see 123, type 321.','20 points per correct answer.']});
const rng=x=>{let s=(x*7919)%2147483647||1;return n=>(s=(s*48271)%2147483647)%n};
const mix=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// odd one is listed last
const ODD=[['Apple','Banana','Grape','Carrot'],['Mars','Venus','Jupiter','Moon'],['Putter','Wedge','Driver','Racket'],['Shark','Trout','Salmon','Dolphin'],['Copper','Iron','Gold','Glass'],['16','25','36','48'],['7','11','13','15'],['Violin','Cello','Harp','Flute'],['Paris','Tokyo','Cairo','Sydney'],['Python','Java','Ruby','HTML'],['Newton','Joule','Watt','Meter'],['Ohio','Indiana','Michigan','Toronto']];
const TRIVIA=[['Which planet is largest?','Jupiter','Saturn','Neptune'],['Chemical symbol for gold?','Au','Ag','Gd'],['Players per side in basketball?','5','6','7'],['Who painted the Mona Lisa?','Leonardo da Vinci','Michelangelo','Raphael'],['Largest ocean?','Pacific','Atlantic','Indian'],['One under par in golf?','Birdie','Eagle','Bogey'],['Year of the first Moon landing?','1969','1965','1972'],['Capital of Australia?','Canberra','Sydney','Melbourne'],['Gas plants absorb?','Carbon dioxide','Nitrogen','Helium'],['Sides on a hexagon?','6','7','8'],['Unit of electrical resistance?','Ohm','Volt','Amp'],['Who wrote Romeo and Juliet?','Shakespeare','Dickens','Austen']];
function recall(key,rounds,len,back,points){const r=rng(dayNo);let n=0,total=0,log=[];
 (function ask(){clear();const code=Array.from({length:len(n)},()=>r(10)).join(''),want=back?[...code].reverse().join(''):code;
  el('h2',back?'Remember, then type it backwards':'Remember this');el('p',`${n+1} of ${rounds}`,'count');el('p',code,'big');
  timer=setTimeout(()=>{clear();el('p',`${n+1} of ${rounds}`,'count');const i=input('Your answer');i.inputMode='numeric';i.focus();
   el('button','Submit','hot',()=>{const g=i.value.trim();if(!g)return;const ok=g===want;log.push([`Round ${n+1}`,want,'You: '+g]);if(ok)total+=points;
    if(++n<rounds&&(ok||back))return ask();keep(key,log);save(key,total)})},800+len(n)*500)})()}
function quiz(key,qs,seconds){const r=rng(dayNo+99);let n=0,total=0,log=[];
 (function ask(){clear();const[q,answer,opts]=qs[n],t0=performance.now();el('h2',q);el('p',`${n+1} of ${qs.length}`,'count');
  const next=pick_=>{const ok=pick_===answer;if(ok)total+=seconds?10+10*Math.max(0,1-(performance.now()-t0)/(seconds*1000)):20;
   log.push([q,answer,'You: '+(pick_||'out of time')]);if(++n<qs.length)return ask();keep(key,log);save(key,r2(total))};
  for(const o of mix(opts,r))el('button',o,'',()=>next(o));
  if(seconds){const bar=el('div','','timebar');bar.style.animationDuration=seconds+'s';timer=setTimeout(()=>next(null),seconds*1000)}})()}
Object.assign(play,{
 mem(){recall('mem',8,n=>n+3,false,12.5)},
 odd(){quiz('odd',mix(ODD,rng(dayNo)).slice(0,5).map(a=>['Which does not belong?',a[3],a]))},
 trivia(){quiz('trivia',mix(TRIVIA,rng(dayNo)).slice(0,5).map(([q,...o])=>[q,o[0],o]),5)},
 wild(){const kind=dayNo%3,r=rng(dayNo+7);if(kind===0)return recall('wild',5,n=>n+3,true,20);
  quiz('wild',Array.from({length:5},()=>{if(kind===1){const s=new Set();while(s.size<4)s.add(10+r(990));const o=[...s];return['Which is smallest?',String(Math.min(...o)),o.map(String)]}
   const a=10+r(80),b=10+r(80),c=a+b;return[`${a} + ${b}`,String(c),[c,c+1,c-10,c+10].map(String)]}))}
});

// batch 3 picture games
Object.assign(MODES,{zoom:'What am I looking at?',geo:'Flag finder'});
Object.assign(INFO,{
zoom:['Guess a zoomed-in picture. Each wrong tap zooms out. 3 pictures.','A close-up of orange fuzz turns out to be a fox.','First try 100, second 66, third 33, otherwise 0. Your score is the average.'],
geo:['Name the country from its flag. 5 flags.','Green, white, red stripes: tap Italy.','20 points per correct answer.']});
const PICS=[['🦊','Fox'],['🍍','Pineapple'],['🎸','Guitar'],['🚀','Rocket'],['🐙','Octopus'],['⚽','Soccer ball'],['🍕','Pizza'],['🌵','Cactus'],['🦋','Butterfly'],['🎲','Dice'],['🍓','Strawberry'],['🐢','Turtle']];
const bars=(c,flat)=>c.map((f,i)=>flat?`<rect y="${i*40/c.length}" width="60" height="${40/c.length}" fill="${f}"/>`:`<rect x="${i*60/c.length}" width="${60/c.length}" height="40" fill="${f}"/>`).join('');
const rect=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const FLAGS=[['France',bars(['#0055A4','#fff','#EF4135'])],['Italy',bars(['#009246','#fff','#CE2B37'])],['Belgium',bars(['#000','#FDDA24','#EF3340'])],['Ireland',bars(['#169B62','#fff','#FF883E'])],['Nigeria',bars(['#008751','#fff','#008751'])],['Germany',bars(['#000','#D00','#FFCE00'],1)],['Netherlands',bars(['#AE1C28','#fff','#21468B'],1)],['Austria',bars(['#ED2939','#fff','#ED2939'],1)],['Ukraine',bars(['#0057B7','#FFD700'],1)],['Japan',rect(0,0,60,40,'#fff')+'<circle cx="30" cy="20" r="12" fill="#BC002D"/>'],['Sweden',rect(0,0,60,40,'#006AA7')+rect(18,0,8,40,'#FECC00')+rect(0,16,60,8,'#FECC00')]];
function choices(list,item,r){return mix([item,...mix(list.filter(x=>x!==item),r).slice(0,3)],r)}
Object.assign(play,{
zoom(){const r=rng(dayNo+11),set=mix(PICS,r).slice(0,3);let n=0,total=0,log=[];(function round(){const item=set[n],opts=choices(PICS,item,r);let tries=0;clear();el('h2','What am I looking at?');el('p',`${n+1} of 3`,'count');
 const frame=el('div','','frame'),pic=document.createElement('span');pic.textContent=item[0];pic.style.transform='scale(9)';frame.append(pic);
 const done=pts=>{total+=pts;log.push([`Picture ${n+1}`,`${item[0]} ${item[1]}`,pts+' points']);if(++n<3)return round();keep('zoom',log);save('zoom',r2(total/3))};
 for(const o of opts){const b=el('button',o[1],'',()=>{if(o===item)return done([100,66,33][tries]);b.disabled=true;if(++tries>2)return done(0);pic.style.transform=`scale(${[9,4.5,2.2][tries]})`})}})()},
geo(){const r=rng(dayNo+23),set=mix(FLAGS,r).slice(0,5);let n=0,c=0,log=[];(function ask(){const item=set[n];clear();el('h2','Whose flag is this?');el('p',`${n+1} of 5`,'count');
 el('div','','flag').innerHTML=`<svg viewBox="0 0 60 40" width="100%" role="img" aria-label="Mystery flag">${item[1]}</svg>`;
 for(const o of choices(FLAGS,item,r))el('button',o[0],'',()=>{if(o===item)c++;log.push([`Flag ${n+1}`,item[0],'You: '+o[0]]);if(++n<5)return ask();keep('geo',log);save('geo',c*20)})})()}});

// batch 4 social
let section='Friends';
// Keep the current list on screen until the new one is ready, so it only draws once
const loading=()=>{if(!app.querySelector('.sub')){clear();subnav();el('p','Loading…','load')}};
const draw=()=>{const first=app.querySelector('.load');clear();if(first)app.classList.add('swiped');subnav()};
function subnav(){const bar=el('div','','sub');for(const n of['Friends','Groups','Feed']){const b=document.createElement('button');b.textContent=n;if(n===section)b.className='on';b.onclick=()=>{if(section===n)return;section=n;for(const x of bar.children)x.classList.toggle('on',x===b);views.Friends()};bar.append(b)}}
const shown=x=>x.day!==today||mineToday(x.mode)?x.score:'play to reveal';
async function groupsView(){loading();const g=await db.from('groups').select('*');const m=await db.from('members').select('*');
 const ids=[...new Set((m.data||[]).map(x=>x.user_id))];
 const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).eq('day',today)]);
 if(tab!=='Friends'||section!=='Groups')return;draw();if(g.error||m.error||p.error||s.error)return el('p','Could not load groups. Try again.');
 const n=input('New group name');n.maxLength=30;el('button','Create group','hot',async()=>{if(!n.value.trim())return;const r=await db.rpc('create_group',{n:n.value.trim()});r.error?alert('Could not create it.'):go('Friends')});
 const c=input('Invite code');el('button','Join group','teal',async()=>{const r=await db.rpc('join_group',{c:c.value});r.data?go('Friends'):alert('Bad code, or the group is full.')});
 for(const x of g.data){el('h2',x.name);el('p','Invite code: '+x.code,'count');
  m.data.filter(y=>y.group_id===x.id).map(y=>[(u=>face(u)+(u?.username||'player'))(p.data.find(q=>q.id===y.user_id)),dayTotal(s.data.filter(q=>q.user_id===y.user_id))]).sort((a,b)=>b[1]-a[1]).forEach(([name,t],k)=>{const r=row(`${k+1}. ${name}`,t);if(name.endsWith(me.username))r.firstChild.style.fontWeight=800});
  el('button',`Leave ${x.name}`,'',async()=>{if(!confirm('Leave this group?'))return;await db.from('members').delete().match({group_id:x.id,user_id:me.id});go('Friends')})}}
async function feedView(){loading();const f=await db.from('friends').select('*').eq('accepted',true);
 const ids=(f.data||[]).map(x=>x.requester===me.id?x.addressee:x.requester);
 const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).gte('day',dayStr(6)).order('day',{ascending:false})]);
 if(tab!=='Friends'||section!=='Feed')return;draw();if(f.error||p.error||s.error)return el('p','Could not load the feed. Try again.');
 const name=id=>{const u=p.data.find(x=>x.id===id);return face(u)+(u?.username||'player')};
 const top=ids.map(id=>{let n=0,w=0,l=0;for(const t of s.data.filter(x=>x.user_id===id)){const y=mine.find(z=>z.day===t.day&&z.mode===t.mode);if(y){n++;w+=y.score>t.score;l+=y.score<t.score}}return{id,n,w,l}}).sort((a,b)=>b.n-a.n)[0];
 if(top?.n)card('Your weekly ZUNO: '+name(top.id),`${me.username} ${top.w}, ${name(top.id)} ${top.l}`,'');
 el('h2','Activity');const recent=s.data.filter(x=>x.day>=dayStr(2)).slice(0,30);if(!recent.length)el('p','Nothing from friends in the last 3 days.');
 for(const x of recent)card(`${name(x.user_id)} played ${MODES[x.mode]}`,x.day===today?'Today':x.day,shown(x))}
function shareDay(){const c=document.createElement('canvas');c.width=c.height=1080;const g=c.getContext('2d');
 const grad=g.createLinearGradient(0,0,1080,1080);grad.addColorStop(0,'#5b2bd6');grad.addColorStop(1,'#c92a6d');g.fillStyle=grad;g.fillRect(0,0,1080,1080);
 const text=(t,x,y,px,align='left')=>{g.font=`800 ${px}px sans-serif`;g.textAlign=align;g.fillStyle='#fff';g.fillText(t,x,y)};
 text('ZUNO',80,160,110);text(`${me?me.username+' · ':''}${today}`,80,230,40);text(`${dayTotal(mine)} / 500`,80,400,140);
 todays().forEach((m,i)=>{text(MODES[m],80,520+i*85,44);text(String(mineToday(m)?.score??'–'),1000,520+i*85,44,'right')});text('Think you can beat me?',80,1010,48);
 const url=c.toDataURL('image/png'),file=new File([Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0))],'rival.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(()=>{});
 clear();el('p','Press and hold (or right-click) to save your card.');const img=el('img');img.src=url;img.alt='Your score card';img.style.width='100%';el('button','Back','teal',()=>go('Play'))}

// Server-scored daily games: answers and scoring stay in the database
const secure=m=>me&&!duel&&!practice&&['hl','odd','trivia'].includes(m);
async function serverQuiz(m){clear();busy=true;el('p','Loading…');const{data,error}=await db.rpc('quiz_next',{m});clear();
 if(error){busy=false;el('p','Could not reach the server.');return el('button','Try again','hot',()=>serverQuiz(m))}
 if(data.done){busy=false;if(!mineToday(m))mine.push({day:today,mode:m,score:Number(data.score)});return result(m)}
 el('h2',data.q);el('p',`${data.n} of 5`,'count');let sent=false;
 const send=async pick_=>{if(sent)return;sent=true;clearTimeout(timer);const r=await db.rpc('quiz_answer',{m,n:data.n,pick:pick_});
  if(r.error){clear();el('p','Could not send your answer.');return el('button','Try again','hot',()=>serverQuiz(m))}serverQuiz(m)};
 for(const o of data.opts)el('button',o,'',()=>send(o));
 if(m==='trivia'){el('div','','timebar').style.animationDuration='5s';timer=setTimeout(()=>send(null),5000)}}
for(const m of['hl','odd','trivia']){const offline=play[m];play[m]=()=>secure(m)?serverQuiz(m):offline()}
const ART={price:['🏷️','Guess what things cost'],hl:['⚖️','Pick the bigger number'],who:['🕵️','Name them from clues'],math:['✖️','Race through 8 problems'],react:['⚡','How fast are you?'],mem:['🧠','Remember the digits'],odd:['🧩','Spot what doesn’t fit'],trivia:['⏱️','Five seconds a question'],wild:['🎲','A new twist daily'],zoom:['🔍','Name the close-up'],geo:['🚩','Know your flags']};
function span(parent,cls,text){const e=document.createElement('span');e.className=cls;e.textContent=text;parent.append(e);return e}
function gameCard(m,fn,daily){const s=daily&&mineToday(m),best=mine.filter(x=>x.mode===m).map(x=>x.score),b=el('button','','game g'+Object.keys(MODES).indexOf(m)%4,fn);
 span(b,'art',ART[m][0]);const mid=span(b,'info','');span(mid,'cat',({price:'Numbers',hl:'Numbers',math:'Numbers',who:'Knowledge',trivia:'Knowledge',geo:'Knowledge',mem:'Memory',react:'Reflexes'})[m]||'Puzzle');span(mid,'name',MODES[m]);span(mid,'desc',ART[m][1]);if(best.length)span(mid,'desc','Best: '+Math.max(...best));
 span(b,'go',s?s.score+' ✓':'Play ›')}
async function history(){const box=el('div');const b=await db.from('battles').select('*').order('created_at',{ascending:false}).limit(30);const done=(b.data||[]).filter(x=>x.c_score!==null&&x.o_score!==null).slice(0,5);if(!done.length||!box.isConnected)return;
 const p=await db.from('profiles').select('*').in('id',done.map(x=>x.challenger===me.id?x.opponent:x.challenger));const h=document.createElement('h3');h.textContent='Match history';box.append(h);
 for(const x of done){const c=x.challenger===me.id,a=c?x.c_score:x.o_score,o=c?x.o_score:x.c_score,n=p.data?.find(q=>q.id===(c?x.opponent:x.challenger))?.username||'player';box.append(row(`${a>o?'Won':a<o?'Lost':'Tied'} vs ${n} · ${MODES[x.mode]}`,`${a} to ${o}`))}}
function profile(){const top=el('div','','card profile');const pic=span(top,'avatar','');paint(pic,me.avatar,me.username);pic.onclick=picker;const who=span(top,'info','');span(who,'name',me.username);span(who,'desc',rank()+' rank');
 el('button','Choose profile picture','',picker);const grid=el('div','','stats');const stat=(label,v)=>{const d=span(grid,'stat','');const n=span(d,'num',v);span(d,'desc',label);return n};
 stat('Day streak',streak());stat('Rounds played',mine.length);const wins=stat('Duel wins','–'),rate=stat('Duel win rate','–');
 db.from('battles').select('*').then(({data})=>{if(!data)return;let w=0,n=0;for(const x of data){if(x.c_score===null||x.o_score===null)continue;const c=x.challenger===me.id,a=c?x.c_score:x.o_score,o=c?x.o_score:x.c_score;n++;w+=a>o}wins.textContent=w;rate.textContent=n?Math.round(w/n*100)+'%':'–'})}
// Profile pictures, stored as "character|color number"
const COLORS=['#8b5cf6','#22d3ee','#22c55e','#f472b6','#ef4444','#f97316','#facc15','#3b82f6','#14b8a6','#64748b','#111827','#f8fafc'];
const CHARS={'Animals':'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🐝 🦋 🐌 🐞 🐢 🐍 🦎 🐘 🦏 🦒 🦘 🐐 🦌 🐿️ 🦔 🦥',
'Sea creatures':'🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🦈 🦭','Aliens and robots':'👽 👾 🤖 🛸 🚀 🪐','Fantasy':'🦄 🐲 🦖 🦕 🧙 🧛 🧟 🧞 🧜 🧚 🥷 🦸 🦹 👻 💀 🎃 👹 👺 🤡 ⛄','Fun':'😎 🤠 🤓 🥸 🔥 ⚡ 💎 👑 ⛳ 🏀 🏈 ⚽ 🎮 🎸 🍕 🌮'};
const face=(p)=>p?.avatar?p.avatar.split('|')[0]+' ':'';
function paint(node,avatar,fallback){const[c,i]=(avatar||'').split('|');node.textContent=c||fallback[0].toUpperCase();node.style.background=COLORS[i]||''}
function picker(){let[char,color]=(me.avatar||'🦊|0').split('|');modal.textContent='';modal.hidden=false;const box=document.createElement('div');box.setAttribute('role','dialog');box.setAttribute('aria-label','Choose profile picture');modal.append(box);
 const add=(parent,tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
 const view=add(box,'div','avatar huge',''),show=()=>paint(view,char+'|'+color,me.username);show();
 const grid=(title,items,draw,pick_,current)=>{add(box,'h3','',title);const g=add(box,'div','grid','');items.forEach((v,i)=>{const b=add(g,'button','','');draw(b,v,i);if(current(v,i))b.classList.add('sel');
  b.onclick=()=>{g.querySelector('.sel')?.classList.remove('sel');pick_(v,i);b.classList.add('sel');show()}})};
 grid('Background',COLORS,(b,v,i)=>{b.style.background=v;b.setAttribute('aria-label','Color '+(i+1))},(v,i)=>color=i,(v,i)=>i==color);
 for(const[title,list]of Object.entries(CHARS))grid(title,list.split(' '),(b,v)=>b.textContent=v,v=>{box.querySelectorAll('.grid button.sel').forEach(x=>{if(x.textContent)x.classList.remove('sel')});char=v},v=>v===char);
 const bar=add(box,'div','bar','');
 add(bar,'button','done','Save').onclick=async()=>{const avatar=char+'|'+color,{error}=await db.from('profiles').update({avatar}).eq('id',me.id);if(error)return alert('Could not save your picture.');me.avatar=avatar;modal.hidden=true;go('Me')};
 add(bar,'button','','Cancel').onclick=()=>modal.hidden=true}

const xp=()=>Math.round(mine.reduce((t,x)=>t+x.score,0));
function xpBar(){const n=xp(),lv=Math.floor(Math.sqrt(n/100))+1,from=100*(lv-1)**2,to=100*lv**2,c=el('div','','card');span(c,'name',`Level ${lv} · ${rank()}`);const p=document.createElement('progress');p.max=to-from;p.value=n-from;c.append(p);span(c,'desc',`${n} XP · ${to-n} to level ${lv+1}`)}
function goal(){const top=Math.max(0,...[...new Set(mine.filter(x=>x.day!==today).map(x=>x.day))].map(d=>dayTotal(mine,d))),c=el('div','','card');span(c,'cat','Your next goal');span(c,'name',top?`Beat your best day: ${top} points`:'Set your first daily record')}
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<30;i++){const e=document.createElement('i');e.className='confetti';e.style.cssText=`left:${Math.random()*100}vw;background:hsl(${Math.random()*360} 90% 60%);animation-delay:${Math.random()*.4}s`;document.body.append(e);setTimeout(()=>e.remove(),2400)}}
const views={
 Play(){el('p','Version 26','count');el('h2','Ready to compete?','title');el('p',new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}));const done=mine.filter(x=>x.day===today&&todays().includes(x.mode)).length,hero=el('div','','card hero');
  for(const[tag,text]of[['span',`${rank()} · Today’s championship`],['b',`${dayTotal(mine)} / 500`],['span',`${done} of 5 played`]]){const e=document.createElement(tag);e.textContent=text;hero.append(e)}
  const bar=document.createElement('progress');bar.max=5;bar.value=done;hero.append(bar);alertCard(el('div'));if(done)el('button','Share my score card','gold',shareDay);xpBar();el('h2','Today’s games');for(const m of todays())gameCard(m,()=>mineToday(m)?result(m):intro(m),true);goal()},
 Practice(){el('p','Practice any game as often as you like. Nothing here counts.');for(const[title,list]of[['Knowledge',['geo','who','trivia']],['Numbers',['hl','price','math']],['Puzzles',['odd','zoom','wild']],['Reflexes and memory',['mem','react']]]){el('h2',title);
  for(const m of list.sort((a,b)=>MODES[a].localeCompare(MODES[b])))gameCard(m,()=>{clear();intro(m,'practice')})}},
 Duels(){return duels()},
 Stats(){if(!mine.length)return el('p','Play a mode to start your stats.');
  const list=Object.keys(MODES).map(m=>[m,mine.filter(s=>s.mode===m)]).filter(x=>x[1].length).sort((a,b)=>avg(b[1])-avg(a[1]));
  el('h2','Your game');row('Strongest',MODES[list[0][0]]);if(list.length>1)row('Needs work',MODES[list.at(-1)[0]]);
  for(const[m,a]of list)row(MODES[m],`avg ${avg(a)}, best ${Math.max(...a.map(s=>s.score))}`);
  el('h2','Last 3 days');for(let k=0;k<3;k++){const d=dayStr(k),list=mine.filter(x=>x.day===d);if(!list.length)continue;const box=el('details','','card'),h=document.createElement('summary'),[y,mo,da]=d.split('-');h.textContent=`${mo}/${da}/${y}`;box.append(h,row('Day total',dayTotal(mine,d)));list.forEach(x=>box.append(row(MODES[x.mode],x.score)))}},
 async Friends(){
  if(!db)return el('p','Friends need the database. Follow step 1 in the README.');
  if(!me)return el('p','Sign in on the Me tab to add friends.');
  if(section==='Groups')return groupsView();
  if(section==='Feed')return feedView();
  loading();
  const f=await db.from('friends').select('*');if(tab!=='Friends'||section!=='Friends')return;if(f.error){clear();return el('p','Could not load friends. Try again.')}
  const ids=f.data.map(x=>x.requester===me.id?x.addressee:x.requester);
  const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).order('day',{ascending:false}).limit(1000)]);
  if(tab!=='Friends'||section!=='Friends')return;draw();if(p.error||s.error)return el('p','Could not load friends. Try again.');
  const name=id=>{const u=p.data.find(x=>x.id===id);return face(u)+(u?.username||'player')};
  const i=input('Friend’s username');i.value=new URLSearchParams(location.search).get('add')||'';
  el('button','Send friend request','hot',async()=>{const u=await db.from('profiles').select('id').eq('username',i.value.trim().toLowerCase()).maybeSingle();
    if(!u.data||u.data.id===me.id)return alert('No player with that username.');
    const{error}=await db.from('friends').insert({requester:me.id,addressee:u.data.id});alert(error?'Already requested, or it failed.':'Request sent.')});
  const friends=[];
  for(const x of f.data){const other=x.requester===me.id?x.addressee:x.requester;
    if(x.accepted)friends.push(other);
    else if(x.addressee===me.id)el('button',`Accept ${name(other)}`,'hot',async()=>{await db.from('friends').update({accepted:true}).match({requester:other,addressee:me.id});go('Friends')});
    else el('p',`Waiting on ${name(other)}.`)}
  if(!friends.length)return el('p','No friends yet. Add one and start a rivalry.');
  const week=dayStr((new Date().getDay()+6)%7),total=a=>r2(a.filter(x=>x.day>=week).reduce((t,x)=>t+x.score,0));
  const board=(title,from)=>{el('h2',title);const sum=a=>r2(a.filter(x=>x.day>=from).reduce((t,x)=>t+x.score,0));[[face(me)+me.username,sum(mine),true],...friends.map(id=>[name(id),sum(s.data.filter(x=>x.user_id===id))])].sort((a,b)=>b[1]-a[1]).forEach(([n,t,isMe],k)=>{const r=row(`${['🥇','🥈','🥉'][k]||k+1} ${n}`,t);if(isMe)r.firstChild.style.fontWeight=800})};
  board('Today’s championship',today);board('Season: '+new Date().toLocaleDateString('en-US',{month:'long'}),today.slice(0,8)+'01');
  el('h2','Weekly championship');el('p','Monday to Sunday. Highest total wins.');[[face(me)+me.username,total(mine),true],...friends.map(id=>[name(id),total(s.data.filter(x=>x.user_id===id))])].sort((a,b)=>b[1]-a[1]).forEach(([n,t,isMe],k)=>{const r=row(`${k+1}. ${n}`,t);if(isMe)r.firstChild.style.fontWeight=800});
  for(const id of friends){const theirs=s.data.filter(x=>x.user_id===id);let w=0,l=0;
    for(const t of theirs){const y=mine.find(m=>m.day===t.day&&m.mode===t.mode);if(y){w+=y.score>t.score;l+=y.score<t.score}}
    el('h2',`${me.username} ${w}, ${name(id)} ${l}`);
    for(const t of theirs.filter(x=>x.day===today))row(MODES[t.mode],mineToday(t.mode)?`them ${t.score}, ${me.username} ${mineToday(t.mode).score}`:'Play to reveal');
    el('button',`Remove ${name(id)}`,'',async()=>{if(!confirm('Remove this friend?'))return;await db.from('friends').delete().or(`requester.eq.${id},addressee.eq.${id}`);go('Friends')})}
 },
 Me(){
  if(!db){el('p','You are playing as a guest. Scores stay on this device.');return statsButton()}
  if(me){profile();statsButton();xpBar();el('h3','Personal records');for(const m in MODES){const a=mine.filter(x=>x.mode===m).map(x=>x.score);if(a.length)row(MODES[m],Math.max(...a))}history();el('h3','Achievements');achievements();el('button','Sign out','danger',async()=>{await db.auth.signOut();location.reload()});return}
  el('h2','Sign in');const e=input('Email','email'),p=input('Password (6+ characters)','password');
  const auth=fn=>async()=>{const{data,error}=await db.auth[fn]({email:e.value,password:p.value});if(error)return alert(error.message);if(!data.session)return alert('Check your email to confirm, then sign in.');location.reload()};
  const box=document.createElement('div');box.className='pw';p.replaceWith(box);
  const eye=document.createElement('button');eye.type='button';eye.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12q10-13 20 0q-10 13-20 0z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 20L20 4"/></svg>';eye.setAttribute('aria-label','Show password');
  eye.onclick=()=>{const show=p.type==='password';p.type=show?'text':'password';eye.classList.toggle('open',show);eye.setAttribute('aria-label',show?'Hide password':'Show password')};
  box.append(p,eye);
  el('button','Sign in','hot',auth('signInWithPassword'));el('button','Create account','',auth('signUp'));statsButton()}
};
function header(){document.getElementById('streak').textContent=tab==='Play'&&streak()?`🔥 ${streak()} day streak`:''}
async function duels(){
  if(!me)return el('p','Sign in on the Me tab to battle your friends.');
  el('p','Loading…');
  const[f,b]=await Promise.all([db.from('friends').select('*').eq('accepted',true),db.from('battles').select('*').order('created_at',{ascending:false}).limit(50)]);
  const ids=(f.data||[]).map(x=>x.requester===me.id?x.addressee:x.requester);
  const p=await db.from('profiles').select('*').in('id',ids);
  if(tab!=='Duels'||duel)return;clear();
  if(f.error||b.error||p.error)return el('p','Could not load battles. Try again.');
  if(!ids.length)return el('p','Add a friend on the Friends tab, then challenge them here.');
  const name=id=>{const u=p.data.find(x=>x.id===id);return face(u)+(u?.username||'player')};
  const send=async(opponent,mode)=>{const{error}=await db.from('battles').insert({challenger:me.id,opponent,mode});if(error)return alert('Could not send the challenge.');go('Duels')};
  el('h2','New battle');
  const choose=(list,label)=>{const x=el('select');x.setAttribute('aria-label',label);for(const[v,t]of list)x.add(new Option(t,v));return x};
  const who=choose(ids.map(id=>[id,name(id)]),'Friend'),what=choose(Object.entries(MODES),'Game');
  el('button','Send challenge','hot',()=>send(who.value,what.value));
  let w=0,l=0;const rows=b.data.map(x=>{const mineSide=x.challenger===me.id,other=mineSide?x.opponent:x.challenger;
    const me_=mineSide?x.c_score:x.o_score,them=mineSide?x.o_score:x.c_score,started=mineSide?x.c_started:x.o_started;
    const expired=!x.o_started&&Date.now()-Date.parse(x.created_at)>864e5,done=me_!==null&&them!==null;
    if(done){w+=me_>them;l+=me_<them}
    return{x,other,me_,them,done,expired,turn:!started&&!expired}});
  el('h2',`Battle record: ${w} won, ${l} lost`);
  el('h2','Rivalry history');for(const id of ids){const d=rows.filter(r=>r.other===id&&r.done);let a=0,c=0,k=0;for(const r of d){a+=r.me_>r.them;c+=r.me_<r.them}const sign=r=>Math.sign(r.me_-r.them),f=d[0]?sign(d[0]):0;for(const r of d){if(!f||sign(r)!==f)break;k++}
    card(`${me.username} vs ${name(id)}`,`${a} wins to ${c}`,k?`${f>0?me.username:name(id)}: ${k} in a row`:'')}
  el('h2','Battles');
  rows.sort((a,c)=>c.turn-a.turn);
  for(const{x,other,me_,them,done,expired,turn}of rows){
    const status=done?(me_>them?'You won':me_<them?'You lost':'Tie'):expired?'Expired':turn?'Your turn':me_===null?'Not finished':'Waiting on them';
    card(`${MODES[x.mode]} vs ${name(other)}`,status,done?`${me_} to ${them}`:'');
    if(me_!==null)el('button','View answers','gold',()=>{duel=x.id;dayNo=x.seed;try{temp=JSON.parse(localStorage.getItem('rival-b-'+me.id+x.id))||{}}catch(e){temp={}}review(x.mode,me_+' / 100');el('button','Back to duels','teal',()=>go('Duels'))});
    if(turn)el('button','Play this battle','hot',async()=>{const r=await db.rpc('battle_start',{b:x.id});if(r.error||!r.data)return alert('This battle can’t be started.');
      busy=true;duel=x.id;temp={};dayNo=x.seed;clear();el('h2',MODES[x.mode],'title');el('p','One attempt. Leaving or refreshing forfeits your turn.');el('button','Go','hot',()=>(busy=true,play[x.mode]()))});
    if(done||expired)el('button',done&&me_<them?'Revenge':'Rematch','',()=>send(other,x.mode))}
}
const statsButton=()=>el('button','View my stats','teal',()=>{clear();el('button','Back to Me','',()=>go('Me'));views.Stats()});
const tabs=['Friends','Duels','Play','Practice','Me'],bubble=document.createElement('div');bubble.className='bubble';nav.append(bubble);
const btns=tabs.map(n=>{const b=document.createElement('button');const[ic,label]={Friends:['👥','Social'],Duels:['⚔️','Challenges'],Play:['🏠','Home'],Practice:['🎯','Practice'],Me:['👤','Profile']}[n];for(const[c,t]of[['ic',ic],['lb',label]]){const e=document.createElement('span');e.className=c;e.textContent=t;b.append(e)}b.onclick=()=>{if(tab!==n)go(n)};nav.append(b);return b});
const slide=i=>{bubble.style.transform=`translateX(${i*100}%)`;btns.forEach((b,k)=>b.classList.toggle('on',k===Math.round(i)))};
const at=e=>{const r=nav.getBoundingClientRect();return Math.max(0,Math.min(tabs.length-1,(e.clientX-r.left)/r.width*tabs.length-.5))};
let startX=null,moved=false;
const settle=()=>{startX=null;slide(tabs.indexOf(tab))};
nav.onpointerdown=e=>{startX=e.clientX;moved=false};
window.addEventListener('pointermove',e=>{if(startX===null)return;if(Math.abs(e.clientX-startX)>10)moved=true;if(moved)slide(at(e))});
window.addEventListener('pointerup',e=>{if(startX===null)return;startX=null;go(tabs[Math.round(at(e))])});
window.addEventListener('pointercancel',settle);
document.addEventListener('visibilitychange',settle);
const cache={};
// Build a picture of the neighboring tab, then put the current screen back untouched
function peek(n){let view=cache[n]?.cloneNode(true);
 if(!view){const keepNodes=[...app.childNodes],was=tab;app.replaceChildren();tab=n;try{views[n]()}catch(e){console.error(e)}view=app.cloneNode(true);app.replaceChildren(...keepNodes);tab=was}
 view.removeAttribute('id');view.className='swiped';
 Object.assign(view.style,{position:'fixed',top:app.offsetTop+'px',left:app.offsetLeft+'px',width:app.offsetWidth+'px',margin:0,boxSizing:'border-box',pointerEvents:'none'});
 document.body.append(view);return view}
function go(t){if((tab==='Friends'||tab==='Duels')&&!app.querySelector('.big,h2.title'))cache[tab]=app.cloneNode(true);tab=t;busy=false;duel=null;practice=false;temp={};dayNo=realDay;if(dayStr()!==today)return location.reload();clear();slide(tabs.indexOf(t));
  try{views[t]();header()}catch(e){console.error(e);el('p','Something went wrong on this tab. Try another, or reopen the app.')}}
function username(user){clear();el('h2','Pick a username');const i=input('3 to 16 letters, numbers or _');
  el('button','Save username','hot',async()=>{const u=i.value.trim().toLowerCase();if(!/^[a-z0-9_]{3,16}$/.test(u))return alert('Use 3 to 16 letters, numbers or _.');
    const{error}=await db.from('profiles').insert({id:user.id,username:u});error?alert('That name is taken, or saving failed.'):location.reload()})}
(async()=>{
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
  if(db){const{data}=await db.auth.getSession(),user=data.session?.user;
    if(user){const p=await db.from('profiles').select('*').eq('id',user.id).maybeSingle();
      if(p.error)return app.textContent='Could not connect. Reload to try again.';
      if(!p.data)return username(user);me=p.data;
      const s=await db.from('scores').select('*').eq('user_id',me.id).order('day',{ascending:false}).limit(1000);
      if(s.error)return app.textContent='Could not load scores. Reload to try again.';mine=s.data}}
  if(!me)mine=local();
  go(new URLSearchParams(location.search).has('add')?(me?'Friends':'Me'):'Play');
})();

// Offer a refresh when a newer version is online
let version=null;
async function checkUpdate(){try{const files=await Promise.all(['app.js','style.css','index.html'].map(async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw 0;return r.text()}));
 const v=files.join('');if(version===null){version=v;return}
 if(v!==version&&!document.getElementById('update')){const b=document.createElement('button');b.id='update';b.textContent='Update ready. Tap to refresh.';b.onclick=()=>location.reload();document.body.prepend(b)}}catch(e){}}
checkUpdate();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});

// Sound: "Space drift" pads and button taps, generated in code
const pref={music:true,taps:true,track:'lofi'};
try{Object.assign(pref,JSON.parse(localStorage.getItem('rival-sound')))}catch(e){}
let ac=null,musicGain=null,nextChord=0,chordNo=0;
const CHORDS=[[110,164.8,261.6,329.6],[87.3,130.8,220,329.6],[130.8,196,246.9,392],[98,146.8,220,293.7]];
function tone(freq,at,len,vol,type,out,attack){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+attack);g.gain.linearRampToValueAtTime(0,at+len);o.connect(g);g.connect(out);o.start(at);o.stop(at+len)}
const TRACKS={lofi:'Lo-fi chill',space:'Space drift',arcade:'Arcade',show:'Showdown'};
function loop(at){const t=pref.track;
 if(t==='arcade'){[523,659,784,659,587,740,880,740,440,523,659,523,494,587,784,587].forEach((f,i)=>{tone(f,at+i*.18,.16,.035,'square',musicGain,.01);if(i%4===0)tone(f/4,at+i*.18,.5,.09,'triangle',musicGain,.01)});return 2.88}
 if(t==='lofi'){[[174.6,220,261.6,329.6],[164.8,196,246.9,293.7]].forEach((c,k)=>c.forEach((f,i)=>tone(f,at+k*3.2+i*.04,3,.035,'triangle',musicGain,.05)));
  for(let i=0;i<8;i++){tone(i%2?180:65,at+i*.8,.18,i%2?.05:.14,'sine',musicGain,.005);tone(3000,at+i*.8+.4,.04,.008,'square',musicGain,.002)}return 6.4}
 for(let i=0;i<16;i++){const f=[73.4,73.4,87.3,65.4][Math.floor(i/4)];tone(f,at+i*.25,.22,.07,'sawtooth',musicGain,.01);if(i%8===6)tone(f*6,at+i*.25,.45,.03,'square',musicGain,.02)}return 4}
function drift(){if(!ac||ac.state!=='running'||!pref.music||ac.currentTime<nextChord-1)return;
 if(pref.track&&pref.track!=='space'){const at=Math.max(ac.currentTime,nextChord);nextChord=at+loop(at);return}
 const at=Math.max(ac.currentTime,nextChord-3);
 for(const f of CHORDS[chordNo%4]){tone(f,at,11,.05,'sine',musicGain,3);tone(f*1.004,at,11,.02,'triangle',musicGain,4)}
 tone(CHORDS[chordNo%4][3]*2,at+2+Math.random()*4,3,.015,'sine',musicGain,.5);
 chordNo++;nextChord=at+11}
function wake(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();musicGain=ac.createGain();musicGain.gain.value=pref.music?1:0;musicGain.connect(ac.destination);setInterval(drift,500)}
 if(ac.state!=='running'&&!document.hidden)ac.resume().then(drift).catch(()=>{})}
document.addEventListener('pointerdown',e=>{wake();if(ac&&pref.taps&&e.target.closest('button'))tone(520,ac.currentTime,.09,.12,'triangle',ac.destination,.005)},true);
document.addEventListener('click',wake,true);
document.addEventListener('visibilitychange',()=>{if(ac&&document.hidden)ac.suspend()});
const savePref=()=>{try{localStorage.setItem('rival-sound',JSON.stringify(pref))}catch(e){}};
function restart(){wake();if(!ac)return;musicGain.disconnect();musicGain=ac.createGain();musicGain.gain.value=pref.music?1:0;musicGain.connect(ac.destination);nextChord=0;drift()}
const modal=document.createElement('div');modal.id='modal';modal.hidden=true;document.body.append(modal);
function settings(){modal.textContent='';modal.hidden=false;const box=document.createElement('div');box.setAttribute('role','dialog');box.setAttribute('aria-label','Settings');modal.append(box);
 const add=(text,on,fn)=>{const b=document.createElement('button');b.textContent=text;if(on)b.className='on';b.onclick=fn;box.append(b)};
 const head=t=>{const h=document.createElement('h3');h.textContent=t;box.append(h)};
 head('Settings');
 for(const[key,label]of[['music','Music'],['taps','Button sounds']])add(`${label}: ${pref[key]?'on':'off'}`,false,()=>{pref[key]=!pref[key];savePref();if(key==='music')restart();settings()});
 head('Background track');
 for(const[k,n]of Object.entries(TRACKS))add(n,(pref.track||'space')===k,()=>{pref.track=k;pref.music=true;savePref();restart();settings()});
 add('Done',false,()=>modal.hidden=true);box.lastChild.className='done'}
modal.onclick=e=>{if(e.target===modal)modal.hidden=true};
document.addEventListener('keydown',e=>{if(e.key==='Escape')modal.hidden=true});
const gear=document.createElement('button');gear.id='gear';gear.setAttribute('aria-label','Settings');gear.onclick=settings;
gear.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>';
document.querySelector('header').append(gear);

// Swipe between tabs: the screen follows your finger, then slides (off during games)
let swipe=null;
const calm=matchMedia('(prefers-reduced-motion: reduce)'),ease={duration:280,easing:'ease-out'};
function snapBack(){if(!swipe)return;const{dx,view,dir}=swipe;swipe=null;app.style.transform='';
 if(view){if(calm.matches)view.remove();else view.animate([{transform:`translateX(${dx+dir*innerWidth}px)`},{transform:`translateX(${dir*innerWidth}px)`}],{...ease,fill:'forwards'}).onfinish=()=>view.remove()}if(dx&&!calm.matches)app.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],ease)}
document.addEventListener('touchstart',e=>{if(e.touches.length>1)return snapBack();swipe=busy||e.target.closest('nav,input,select,#modal')?null:{x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,side:null}},{passive:true});
document.addEventListener('touchmove',e=>{if(!swipe||busy)return;const dx=e.touches[0].clientX-swipe.x,dy=e.touches[0].clientY-swipe.y;
 if(swipe.side===null&&Math.hypot(dx,dy)>10)swipe.side=Math.abs(dx)>1.5*Math.abs(dy);
 if(!swipe.side)return;const has=tabs[tabs.indexOf(tab)+(dx<0?1:-1)];swipe.dx=has?dx:dx/4;app.style.transform=`translateX(${swipe.dx}px)`;
 const dir=dx<0?1:-1;if(swipe.dir!==dir){swipe.view?.remove();swipe.dir=dir;swipe.view=has?peek(has):null}
 if(swipe.view)swipe.view.style.transform=`translateX(${swipe.dx+dir*innerWidth}px)`},{passive:true});
document.addEventListener('touchcancel',snapBack);
document.addEventListener('touchend',()=>{if(!swipe)return;const{dx}=swipe,next=tabs[tabs.indexOf(tab)+(dx<0?1:-1)];
 if(busy||Math.abs(dx)<70||!next)return snapBack();swipe.view?.remove();swipe=null;app.style.transform='';
 if(calm.matches)return go(next);
 const box=app.getBoundingClientRect(),old=app.cloneNode(true),w=innerWidth,out=dx<0?-w:w;old.removeAttribute('id');
 Object.assign(old.style,{position:'fixed',top:box.top+'px',left:box.left+'px',width:box.width+'px',margin:0,boxSizing:'border-box',pointerEvents:'none'});
 document.body.append(old);scrollTo(0,0);go(next);app.classList.add('swiped');
 old.animate([{transform:`translateX(${dx}px)`},{transform:`translateX(${out}px)`}],{...ease,fill:'forwards'}).onfinish=()=>old.remove();
 app.animate([{transform:`translateX(${dx-out}px)`},{transform:'none'}],ease)},{passive:true});

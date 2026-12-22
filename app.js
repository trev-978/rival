const app=document.getElementById('app'),nav=document.getElementById('nav');
const MODES={price:'Price check',hl:'Higher or lower',who:'Mystery person',math:'Quick math',react:'Reaction time'};
const db=SUPABASE_URL&&SUPABASE_KEY?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
let me=null,mine=[],tab='Play',timer=null;
const dayStr=(back=0)=>{const d=new Date();d.setDate(d.getDate()-back);return d.toLocaleDateString('en-CA')};
let today=dayStr(),dayNo=Math.floor(Date.parse(today)/864e5);
function el(tag,text='',cls,fn){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;if(fn)e.onclick=fn;app.append(e);return e}
function row(a,b){const r=el('div','','row');for(const t of[a,b]){const s=document.createElement('span');s.textContent=t;r.append(s)}return r}
function input(ph,type='text'){const i=el('input');i.placeholder=ph;i.type=type;i.setAttribute('aria-label',ph);return i}
const clear=()=>{clearTimeout(timer);app.textContent=''};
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

async function save(mode,score){
  const r={day:today,mode,score};
  if(me){const{error}=await db.from('scores').insert({...r,user_id:me.id});
    if(error&&error.code!=='23505'){clear();el('p','Could not save your score. Check your connection.');el('button','Try saving again','hot',()=>save(mode,score));return}}
  mine.push(r);if(!me)try{localStorage.setItem('rival',JSON.stringify(mine))}catch(e){}
  result(mode);
}
const INFO={
price:['Guess the US price of 3 everyday products.','A Stanley tumbler. You type 40.','Each item: 100 minus the percent you are off (never below 0). Your score is the average of the 3.'],
hl:['Pick the bigger number in 5 matchups.','"Moons of Mars" or "Moons of Earth"? Tap Mars.','20 points for each correct pick.'],
who:['Name a famous person from up to 5 clues. Each wrong guess reveals another.','"I was born in Germany." You type a last name.','First clue 100, then 80, 60, 40, 20. Miss all 5 and you get 0.'],
math:['Solve 8 multiplication problems as fast as you can.','7 × 8. You type 56.','Each correct answer is worth 5 to 12.5 points. Answer in 1 second for all 12.5; it drops steadily to 5 at 8 seconds. Wrong answers get 0.'],
react:['Tap once to start, wait, then tap the moment you see GO.','The button says "Wait…", then "GO". Tap!','Every millisecond counts. 150 ms or faster: 100. 200 ms: 90. 300 ms: 65. 500 ms: 30. 1 second: 10. 3 seconds or more, or tapping early: 0. Times in between score in between.']};
function intro(m,seen){clear();const[how,ex,sc]=INFO[m];el('h2',MODES[m],'title');
 for(const[t,x]of[['How it works',how],['Example',ex],['Scoring',sc]]){el('h3',t);el('p',x)}
 if(seen)return el('button','Back to my result','hot',()=>result(m));
 el('p','You get one try today.','count');el('button','Start','hot',()=>play[m]());el('button','Back','',()=>go('Play'))}
const dkey=()=>'rival-d-'+today+(me?me.id:'');
const detail=()=>{try{return JSON.parse(localStorage.getItem(dkey()))||{}}catch(e){return{}}};
const memo={};
function keep(k,v){memo[k]=v;try{localStorage.setItem(dkey(),JSON.stringify({...detail(),...memo}))}catch(e){}}
function mathQs(){let seed=dayNo;const r=()=>(seed=(seed*48271)%2147483647)%18+3;return Array.from({length:8},()=>[r(),r()])}
function card(title,a,b){const c=el('div','','card');const h=document.createElement('strong');h.textContent=title;c.append(h,row(a,b))}
function extras(m){const d={...detail(),...memo},you=(k,i)=>d[k]?'You: '+d[k][i]:'';
 if(m==='react'){if(d.react===null)el('p','You tapped too early.');else if(d.react!==undefined){const t=d.react;el('p',t+' ms','big');el('p',t<220?'Lightning fast.':t<270?'Fast.':t<350?'About average.':'On the slow side.')}return}
 el('h3','Answers');
 if(m==='price')pick(PRICES,3).forEach(([n,p],i)=>card(n,'About $'+p,d.price?'You: $'+d.price[i]:''));
 if(m==='hl')pick(PAIRS,5).forEach(([a,x,b,y],i)=>card(x>y?a:b,`${a}: ${x} · ${b}: ${y}`,you('hl',i)));
 if(m==='who')card(pick(PEOPLE,1)[0][0],'Correct answer',d.who?'Your guesses: '+d.who.join(', '):'');
 if(m==='math')mathQs().forEach(([a,b],i)=>{const q=d.math?.[i];card(`${a} × ${b} = ${a*b}`,q?`You: ${q[0]}`:'',q?`${q[1]} s · +${q[2]}`:'')})}
const dayTotal=(a,day=today)=>r2(a.filter(x=>x.day===day).reduce((t,x)=>t+x.score,0));
function rank(){if(mine.length<10)return'Rookie';const v=avg(mine);return v>=85?'RIVAL':v>=75?'Diamond':v>=65?'Gold':v>=50?'Silver':'Bronze'}
function badges(){const days=[...new Set(mine.map(x=>x.day))],has=(m,v)=>mine.some(x=>x.mode===m&&x.score>=v);
 return[['Full House','Play all 5 in one day',days.some(d=>mine.filter(x=>x.day===d).length>=5)],['Perfect Day','Score 500 in a day',days.some(d=>dayTotal(mine,d)>=500)],['Speed Demon','Reaction of 180 ms or faster',has('react',94)],['Brainiac','90+ on Quick math',has('math',90)],['On Fire','7-day streak',streak()>=7],['Dedicated','30-day streak',streak()>=30]]}
async function alertCard(box){if(!me)return;const f=await db.from('friends').select('*').eq('accepted',true);const ids=(f.data||[]).map(x=>x.requester===me.id?x.addressee:x.requester);if(!ids.length)return;
 const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).eq('day',today)]);if(p.error||s.error||!box.isConnected)return;
 const top=p.data.map(u=>[u.username,dayTotal(s.data.filter(x=>x.user_id===u.id))]).sort((a,b)=>b[1]-a[1])[0],you=dayTotal(mine);if(!top||!top[1])return;
 box.className='card alert';box.textContent=top[1]>you?`Rival alert: ${top[0]} leads you ${top[1]} to ${you}. Take it back.`:`You’re ahead of ${top[0]}, ${you} to ${top[1]}.`}
function result(m){
  clear();const s=mineToday(m).score,past=mine.filter(x=>x.mode===m&&x.day!==today);
  el('h2',MODES[m]);const big=el('p',s+' / 100','big'),start=performance.now();(function up(t){const k=Math.max(0,Math.min(1,(t-start)/700));big.textContent=r2(s*k)+' / 100';if(k<1&&big.isConnected)requestAnimationFrame(up)})(start);
  extras(m);el('button','How it works and scoring','',()=>intro(m,true));
  if(past.length)el('p',s>=avg(past)?`Beat your average of ${avg(past)}.`:`Under your average of ${avg(past)}.`);
  const b=el('button','Challenge a friend','hot',async()=>{
    const text=`I scored ${s} in ${MODES[m]} on RIVAL today. Beat me.`,url=location.origin+location.pathname+(me?'?add='+me.username:'');
    try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);b.textContent='Copied'}}catch(e){}});
  el('button','Play another mode','',()=>go('Play'));
  header();
}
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
 react(){clear();el('h2','Tap when it says GO');let t0=0,on=false;const b=el('button','Tap to start','hot',()=>{if(!on){on=true;b.textContent='Wait…';timer=setTimeout(()=>{t0=performance.now();b.textContent='GO'},1500+Math.random()*3000)}
  else{const ms=t0?Math.round(performance.now()-t0):null;keep('react',ms);save('react',ms===null?0:reactScore(ms))}});b.style.height='240px';b.style.fontSize='2rem'}
};
const views={
 Play(){const done=mine.filter(x=>x.day===today).length,hero=el('div','','card hero');
  for(const[tag,text]of[['span',`${rank()} · Today’s championship`],['b',`${dayTotal(mine)} / 500`],['span',`${done} of 5 played`]]){const e=document.createElement(tag);e.textContent=text;hero.append(e)}
  const bar=document.createElement('progress');bar.max=5;bar.value=done;hero.append(bar);alertCard(el('div'));for(const m in MODES){const s=mineToday(m);el('button',MODES[m]+(s?`: ${s.score} points`:''),'',()=>s?result(m):intro(m))}},
 Stats(){if(!mine.length)return el('p','Play a mode to start your stats.');
  const list=Object.keys(MODES).map(m=>[m,mine.filter(s=>s.mode===m)]).filter(x=>x[1].length).sort((a,b)=>avg(b[1])-avg(a[1]));
  el('h2','Your game');row('Strongest',MODES[list[0][0]]);if(list.length>1)row('Needs work',MODES[list.at(-1)[0]]);
  for(const[m,a]of list)row(MODES[m],`avg ${avg(a)}, best ${Math.max(...a.map(s=>s.score))}`);
  el('h2','Past scores');[...mine].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,20).forEach(s=>row(`${s.day} ${MODES[s.mode]}`,s.score))},
 async Friends(){
  if(!db)return el('p','Friends need the database. Follow step 1 in the README.');
  if(!me)return el('p','Sign in on the Me tab to add friends.');
  el('p','Loading…');
  const f=await db.from('friends').select('*');if(tab!=='Friends')return;if(f.error){clear();return el('p','Could not load friends. Try again.')}
  const ids=f.data.map(x=>x.requester===me.id?x.addressee:x.requester);
  const[p,s]=await Promise.all([db.from('profiles').select('*').in('id',ids),db.from('scores').select('*').in('user_id',ids).order('day',{ascending:false}).limit(1000)]);
  if(tab!=='Friends')return;clear();if(p.error||s.error)return el('p','Could not load friends. Try again.');
  const name=id=>p.data.find(x=>x.id===id)?.username||'player';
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
  const week=dayStr(6),total=a=>r2(a.filter(x=>x.day>=week).reduce((t,x)=>t+x.score,0));
  const board=(title,from)=>{el('h2',title);const sum=a=>r2(a.filter(x=>x.day>=from).reduce((t,x)=>t+x.score,0));[['You',sum(mine)],...friends.map(id=>[name(id),sum(s.data.filter(x=>x.user_id===id))])].sort((a,b)=>b[1]-a[1]).forEach(([n,t],k)=>row(`${['🥇','🥈','🥉'][k]||k+1} ${n}`,t))};
  board('Today’s championship',today);board('Last 30 days',dayStr(29));
  el('h2','Last 7 days');[['You',total(mine)],...friends.map(id=>[name(id),total(s.data.filter(x=>x.user_id===id))])].sort((a,b)=>b[1]-a[1]).forEach(([n,t],k)=>row(`${k+1}. ${n}`,t));
  for(const id of friends){const theirs=s.data.filter(x=>x.user_id===id);let w=0,l=0;
    for(const t of theirs){const y=mine.find(m=>m.day===t.day&&m.mode===t.mode);if(y){w+=y.score>t.score;l+=y.score<t.score}}
    el('h2',`You ${w}, ${name(id)} ${l}`);
    for(const t of theirs.filter(x=>x.day===today))row(MODES[t.mode],mineToday(t.mode)?`them ${t.score}, you ${mineToday(t.mode).score}`:'Play to reveal');
    el('button',`Remove ${name(id)}`,'',async()=>{if(!confirm('Remove this friend?'))return;await db.from('friends').delete().or(`requester.eq.${id},addressee.eq.${id}`);go('Friends')})}
 },
 Me(){
  if(!db)return el('p','You are playing as a guest. Scores stay on this device.');
  if(me){el('h2',me.username);row('Rank',rank());row('Day streak',streak());el('h3','Achievements');for(const[n,how,ok]of badges())card((ok?'🏆 ':'🔒 ')+n,how,ok?'Unlocked':'');row('Rounds played',mine.length);el('button','Sign out','',async()=>{await db.auth.signOut();location.reload()});return}
  el('h2','Sign in');const e=input('Email','email'),p=input('Password (6+ characters)','password');
  const auth=fn=>async()=>{const{data,error}=await db.auth[fn]({email:e.value,password:p.value});if(error)return alert(error.message);if(!data.session)return alert('Check your email to confirm, then sign in.');location.reload()};
  const box=document.createElement('div');box.className='pw';p.replaceWith(box);
  const eye=document.createElement('button');eye.type='button';eye.textContent='👁';eye.setAttribute('aria-label','Show password');
  eye.onclick=()=>{const show=p.type==='password';p.type=show?'text':'password';eye.classList.toggle('open',show);eye.setAttribute('aria-label',show?'Hide password':'Show password')};
  box.append(p,eye);
  el('button','Sign in','hot',auth('signInWithPassword'));el('button','Create account','',auth('signUp'))}
};
function header(){document.getElementById('streak').textContent=streak()?`🔥 ${streak()} day streak`:''}
const tabs=Object.keys(views),bubble=document.createElement('div');bubble.className='bubble';nav.append(bubble);
const btns=tabs.map(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=e=>{if(e.detail===0)go(n)};nav.append(b);return b});
const slide=i=>{bubble.style.transform=`translateX(${i*100}%)`;btns.forEach((b,k)=>b.classList.toggle('on',k===Math.round(i)))};
const at=e=>{const r=nav.getBoundingClientRect();return Math.max(0,Math.min(tabs.length-1,(e.clientX-r.left)/r.width*tabs.length-.5))};
let drag=false;
nav.onpointerdown=e=>{drag=true;nav.setPointerCapture(e.pointerId);slide(at(e))};
nav.onpointermove=e=>{if(drag)slide(at(e))};
nav.onpointerup=e=>{if(!drag)return;drag=false;go(tabs[Math.round(at(e))])};
nav.onpointercancel=()=>{drag=false;slide(tabs.indexOf(tab))};
function go(t){tab=t;if(dayStr()!==today)return location.reload();clear();views[t]();header();slide(tabs.indexOf(t))}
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

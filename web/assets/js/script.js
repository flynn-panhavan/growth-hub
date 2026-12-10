const $=s=>document.querySelector(s);
let KEY='growthHubV1';const LEGACY='growthHubV1';
const day=d=>(d||new Date()).toLocaleDateString('en-CA');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hrs=m=>(m/60).toFixed(1);
const QUOTES=['Small steps every day beat big steps once a month.','You do not need to be perfect. You need to show up.','One lab today is one skill tomorrow.','Slow progress is still progress.','Learn it, practice it, write it down.','Your future SOC job is built by today\'s study.','Be patient with your English. It grows every day.'];
const SOURCES=['TryHackMe','Hack The Box','LetsDefend','Cisco NetAcad','YouTube','English practice','Other'];
const CV=['CV updated','LinkedIn profile updated','Lab journal / portfolio online','Ask someone to review my CV'];
const STATUS=['Applied','Interview','Offer','Rejected'];
const ROLES=['SOC Analyst (Tier 1)','SOC Analyst (Tier 2)','Network Administrator','Network Engineer','Security Analyst','Penetration Tester','Other'];
const PROF=()=>({name:'',headline:'',role:'',location:'',bio:'',target:'',photo:''});
let S=null,page='dash',HUB=null;
const blank=()=>({goal:10,profile:PROF(),quote:'',one:{},tasks:[],logs:[],cv:{},apps:[],certs:[{name:'Security+',date:'',done:false},{name:'CCNA',date:'',done:false},{name:'CySA+',date:'',done:false}]});
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d){const o=Object.assign(blank(),d);o.profile=cleanProfile(d.profile);return o}}catch(e){}return blank()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(window.hubPush)window.hubPush(toDb(S))}
/* ---- cloud shape: Realtime Database drops empty arrays and rejects . $ # [ ] / in keys ---- */
const encK=k=>String(k).replace(/[.$#\[\]\/%]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,'0'));
const decK=k=>k.replace(/%([0-9A-F]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
const encMap=m=>Object.fromEntries(Object.entries(m||{}).filter(([,v])=>v).map(([k,v])=>[encK(k),v]));
const decMap=m=>Object.fromEntries(Object.entries(m||{}).map(([k,v])=>[decK(k),v]));
const arr=a=>Array.isArray(a)?a:a?Object.values(a):[];
function toDb(x){return JSON.parse(JSON.stringify({...x,v:1,cv:encMap(x.cv)}))}
function fromDb(d){if(!d)return blank();return{goal:+d.goal||10,profile:cleanProfile(d.profile),quote:typeof d.quote==='string'?d.quote:'',one:d.one||{},tasks:arr(d.tasks),logs:arr(d.logs),cv:decMap(d.cv),apps:arr(d.apps),certs:arr(d.certs),skip:arr(d.skip),sync:d.sync}}
function streak(){const d=new Set(S.logs.map(l=>l.date));for(const k in S.one)if(S.one[k].done)d.add(k);
 let n=0,c=new Date();if(!d.has(day(c)))c.setDate(c.getDate()-1);
 while(d.has(day(c))){n++;c.setDate(c.getDate()-1)}return n}
function week(){const o=[];for(let i=6;i>=0;i--){const c=new Date();c.setDate(c.getDate()-i);const k=day(c);
 o.push({d:c.toLocaleDateString('en',{weekday:'short'}),m:S.logs.filter(l=>l.date===k).reduce((a,l)=>a+l.min,0)})}return o}
const mottoText=()=>(S.quote&&S.quote.trim())||QUOTES[new Date().getDate()%QUOTES.length];
const bar=(p,c)=>`<div class="sg-meter ${c||''}" role="presentation"><span style="--value:${Math.max(0,Math.min(100,p||0))}%"></span></div>`;

const TITLES={dash:'Dashboard',study:'Study',career:'Career',profile:'Profile',settings:'Settings'};
const RANGES={'7d':['7d','Last 7 days'],'4w':['4w','Last 4 weeks'],'12w':['12w','Last 12 weeks']};
const SRC_ICON={'TryHackMe':'laptop-code','Hack The Box':'cube','LetsDefend':'shield-halved','Cisco NetAcad':'network-wired','YouTube':'play','English practice':'language','Other':'ellipsis'};
const STAT_ICON={Applied:'paper-plane',Interview:'comments',Offer:'handshake',Rejected:'circle-xmark'};
const GOALS=[5,10,15,20,25,30];
const empty=(ic,t)=>`<div class="sg-empty sm"><i class="fa-solid ${ic}" aria-hidden="true"></i>${t}</div>`;
const panel=(id,title,body,head)=>`<section class="sg-panel" aria-labelledby="${id}"><div class="sg-panel-head"><h2 id="${id}">${title}</h2>${head||''}</div>${body}</section>`;
const X='<i class="fa-solid fa-xmark" aria-hidden="true"></i>';

/* ---- action feedback: every click or action answers with a toast; risky ones ask first (Soft Glass SGS.toast / SGS.confirm) ---- */
const say=(type,title,message,extra)=>{const o=Object.assign({type,title,message},extra||{});
 if(window.SGS)SGS.toast(o);else document.addEventListener('DOMContentLoaded',()=>window.SGS&&SGS.toast(o),{once:true})};
const ask=o=>window.SGS?SGS.confirm(o):Promise.resolve(window.confirm((o.title||'')+'\n'+(o.message||'')));
const undoOf=snap=>({label:'Undo',onClick:()=>{try{S=JSON.parse(snap);save();render();say('info','Restored','Your change was undone.',{key:'undo'})}catch(e){}}});

function dash(){
 const o=S.one[day()],w=week(),wk=w.reduce((a,x)=>a+x.m,0),goalM=S.goal*60,max=Math.max(60,...w.map(x=>x.m));
 const next=S.certs.filter(c=>!c.done).sort((a,b)=>(a.date||'9')>(b.date||'9')?1:-1)[0];
 const hr=new Date().getHours(),hi=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
 const sd=streak(),td=S.tasks.filter(t=>t.done).length;
 const hero=`<section class="sg-card sg-hero" aria-labelledby="onetitle"><span class="sg-eyebrow"><i class="fa-solid fa-bullseye" aria-hidden="true"></i> Today's focus</span>
  <h2 class="sg-h3" id="onetitle">What is the one thing I must do today?</h2>
  ${o?`<div class="one-big ${o.done?'done':''}">${esc(o.t)}</div>
   <div class="one-actions"><button type="button" class="sg-btn primary sm" data-a="onedone"><i class="fa-solid ${o.done?'fa-rotate-left':'fa-check'}" aria-hidden="true"></i> ${o.done?'Mark as not done':'Mark as done'}</button> <button type="button" class="sg-btn ghost sm" data-a="onedel"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Remove</button></div>`
  :`<form class="hub-form" data-f="one" style="margin-top:10px"><input class="sg-input" name="t" placeholder="Example: Finish 2 TryHackMe rooms" aria-label="Your one thing for today" required><button class="sg-btn primary">Set my goal</button></form>`}</section>`;
 const tasks=panel('tasktitle',"Today's tasks",`<div class="sg-panel-body"><form class="hub-form" data-f="task"><input class="sg-input" name="t" placeholder="Add a task" aria-label="New task" required><button class="sg-btn"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add</button></form></div>
  <div class="sg-rows">${S.tasks.map((t,i)=>`<div class="sg-row"><input type="checkbox" data-a="task" data-i="${i}" ${t.done?'checked':''} aria-label="Done: ${esc(t.t)}"><span class="t ${t.done?'d':''}">${esc(t.t)}</span><button type="button" class="sg-icon-btn" data-a="taskdel" data-i="${i}" aria-label="Delete task">${X}</button></div>`).join('')||empty('fa-list-check','No tasks yet. Add your first one.')}</div>`,S.tasks.length?`<span class="sg-badge ${td===S.tasks.length?'ok':'plain'}">${td}/${S.tasks.length} done</span>`:'');
 const weekP=panel('dweek','This week',`<div class="sg-panel-body"><div class="sg-week hub-chart" role="img" aria-label="Minutes studied per day: ${w.map(x=>x.d+' '+x.m).join(', ')}">${w.map((x,n)=>`<div class="sg-day${n===6?' today':''}"><i style="--h:${Math.round(x.m/max*100)}%" title="${x.m} min"></i><span>${x.d}</span></div>`).join('')}</div></div>`,`<span class="sg-badge plain sg-mono">${hrs(wk)} h</span>`);

 const recent=panel('drecent','Recent study',`<div class="sg-rows">${S.logs.slice(0,4).map(l=>`<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[l.src]||'ellipsis'}" aria-hidden="true"></i></span><span class="t"><strong>${esc(l.src)}</strong><small class="sg-row-sub">${dayLabel(l.date)}${l.note?' · '+esc(l.note):''}</small></span><span class="sg-mono sg-row-val">${dur(l.min)}</span></div>`).join('')||empty('fa-inbox','No sessions yet. Log one in Study.')}</div>`,`<button type="button" class="sg-btn ghost sm" data-a="nav" data-i="study">See all</button>`);
 return`<div class="sg-page-head"><div><h1 class="sg-h1">${hi}${firstName()?', '+esc(firstName()):''}</h1><p class="sg-sub">${new Date().toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})}</p></div></div>
 <div class="sg-grid main-side">
  <div class="sg-stack"><div class="sg-stats is-even cols-2">
   <div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid fa-fire" aria-hidden="true"></i></span><span class="sg-stat-label">Day streak</span></div><div class="sg-metric-value"><b>${sd}</b><span>${sd===1?'day':'days'}</span></div><span class="sg-stat-foot">Study or finish your one thing each day</span></div>
   <div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid fa-clock" aria-hidden="true"></i></span><span class="sg-stat-label">Last 7 days</span></div><div class="sg-metric-value"><b>${hrs(wk)}</b><span>of ${S.goal} h goal</span></div>${bar(wk/goalM*100,wk>=goalM?'ok':'')}</div>
  </div>${hero}${tasks}</div>
  <div class="sg-stack">${weekP}${recent}
${next?`<section class="sg-card dash-cert"><span class="sg-icon-chip"><i class="fa-solid fa-certificate" aria-hidden="true"></i></span><div><span class="sg-cap">Next certificate</span><div class="sg-h3">${esc(next.name)}</div><span class="sg-small">${next.date?'Target '+dayLabel(next.date):'No target date yet'}</span>${next.date&&next.date<day()?' <span class="sg-badge warn">Overdue</span>':''}</div></section>`:''}
   <figure class="hub-motto"><i class="fa-solid fa-quote-left hub-motto-mark" aria-hidden="true"></i><blockquote>${esc(mottoText())}</blockquote><figcaption><i class="fa-solid ${S.quote&&S.quote.trim()?'fa-pen':'fa-bolt'}" aria-hidden="true"></i> ${S.quote&&S.quote.trim()?'Your motto':'Daily push'}</figcaption></figure></div>
 </div>`}

function dayLabel(k){const t=day(),y=new Date();y.setDate(y.getDate()-1);
 if(k===t)return'Today';if(k===day(y))return'Yesterday';
 const d=new Date(k+'T00:00:00');return isNaN(d)?k:d.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'})}
const dur=m=>m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min';
let editIdx=null,range='7d',fSrc='all',fQ='',histN=14;
function series(r){if(r==='7d')return week().map((x,n,a)=>({...x,today:n===a.length-1}));
 const n=r==='4w'?4:12,out=[];for(let b=n-1;b>=0;b--){const end=new Date();end.setDate(end.getDate()-b*7);const st=new Date(end);st.setDate(st.getDate()-6);const a=day(st),z=day(end);
  out.push({d:st.toLocaleDateString('en',{month:'short',day:'numeric'}),m:S.logs.filter(l=>l.date>=a&&l.date<=z).reduce((t,l)=>t+l.min,0),today:b===0})}return out}
function bestStreak(){const d=new Set(S.logs.map(l=>l.date));for(const k in S.one)if(S.one[k].done)d.add(k);
 let best=0,run=0,prev=null;for(const k of [...d].sort()){run=prev&&Math.round((new Date(k+'T00:00:00')-new Date(prev+'T00:00:00'))/864e5)===1?run+1:1;best=Math.max(best,run);prev=k}return best}
function bestWeek(){const m={};S.logs.forEach(l=>{const d=new Date(l.date+'T00:00:00');if(isNaN(d))return;d.setDate(d.getDate()-((d.getDay()+6)%7));const k=day(d);m[k]=(m[k]||0)+l.min});
 let bk=null;for(const k in m)if(!bk||m[k]>m[bk])bk=k;return bk?{start:bk,min:m[bk]}:null}
function filtered(){const q=fQ.trim().toLowerCase();return S.logs.map((l,i)=>[l,i]).filter(([l])=>(fSrc==='all'||l.src===fSrc)&&(!q||(l.src+' '+(l.note||'')).toLowerCase().includes(q)))}
function histBody(){const items=filtered();
 if(!S.logs.length)return empty('fa-inbox','No sessions yet. Log your first one above, or start the tracker extension.');
 if(!items.length)return empty('fa-magnifying-glass','No sessions match your search.')+'<div class="study-more"><button type="button" class="sg-btn sm" data-a="logclear">Clear search</button></div>';
 const groups=[];items.forEach(([l,i])=>{let g=groups[groups.length-1];if(!g||g.date!==l.date){g={date:l.date,items:[],min:0};groups.push(g)}g.items.push([l,i]);g.min+=l.min});
 const shown=groups.slice(0,histN);
 return shown.map(g=>`<div class="sg-daygroup"><div class="sg-daygroup-h"><span>${dayLabel(g.date)}</span><span class="sg-mono">${dur(g.min)}</span></div>
  <div class="sg-rows">${g.items.map(([l,i])=>`<div class="sg-row${editIdx===i?' is-editing':''}"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[l.src]||'ellipsis'}" aria-hidden="true"></i></span><span class="t"><strong>${esc(l.src)}</strong>${l.auto?' <span class="sg-badge plain study-auto">Auto</span>':''}<small class="sg-row-sub">${l.note?esc(l.note):'No notes'}</small></span><span class="sg-mono sg-row-val">${dur(l.min)}</span><button type="button" class="sg-icon-btn" data-a="logedit" data-i="${i}" aria-label="Edit session: ${esc(l.src)}, ${l.min} minutes"><i class="fa-solid fa-pen" aria-hidden="true"></i></button><button type="button" class="sg-icon-btn" data-a="logdel" data-i="${i}" aria-label="Delete session: ${esc(l.src)}, ${l.min} minutes">${X}</button></div>`).join('')}</div></div>`).join('')
  +(groups.length>shown.length?`<div class="study-more"><button type="button" class="sg-btn sm" data-a="histmore">Show older sessions (${groups.length-shown.length} more ${groups.length-shown.length===1?'day':'days'})</button></div>`:'')}
function histCount(){const n=filtered().length,t=S.logs.length;return n===t?t+' '+(t===1?'session':'sessions'):n+' of '+t}
function study(){
 if(editIdx!=null&&!S.logs[editIdx])editIdx=null;
 const w=week(),tot=w.reduce((a,x)=>a+x.m,0),goalM=S.goal*60,pct=Math.round(tot/goalM*100);
 const ser=series(range),max=Math.max(range==='7d'?60:300,...ser.map(x=>x.m)),serTot=ser.reduce((a,x)=>a+x.m,0);
 const bs=bestStreak(),bw=bestWeek(),cur=streak(),ed=editIdx!=null?S.logs[editIdx]:null;
 const from=new Date();from.setDate(from.getDate()-6);const fk=day(from);
 const recent=S.logs.filter(l=>l.date>=fk),n7=recent.length,avg=n7?Math.round(tot/n7):0;
 const allMin=S.logs.reduce((a,l)=>a+l.min,0);
 const bySrc={};recent.forEach(l=>bySrc[l.src]=(bySrc[l.src]||0)+l.min);
 const srcs=Object.entries(bySrc).sort((a,b)=>b[1]-a[1]);
 const stat=(ic,label,val,unit,foot,extra)=>`<div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><span class="sg-stat-label">${label}</span></div><div class="sg-metric-value"><b>${val}</b><span>${unit}</span></div>${extra||''}<span class="sg-stat-foot">${foot}</span></div>`;
 const stats=`<div class="sg-stats is-even cols-4">
  ${stat('fa-clock','This week',hrs(tot),'of '+S.goal+' h goal',pct>=100?'Weekly goal reached':Math.max(0,100-pct)+'% to go',bar(pct,pct>=100?'ok':''))}
  ${stat('fa-fire','Day streak',cur,cur===1?'day':'days','Best: '+bs+(bs===1?' day':' days'))}
  ${stat('fa-trophy','Best week',bw?hrs(bw.min):'0','hours',bw?'Week of '+dayLabel(bw.start):'No sessions yet')}
  ${stat('fa-hourglass-half','Average session',avg,'min',n7+(n7===1?' session':' sessions')+' in the last 7 days')}
 </div>`;
 const lock=ed&&ed.auto?' disabled':'';
 const form=panel('logtitle',ed?'Edit session':'Log a session',`<div class="sg-panel-body"><form class="sg-form-grid" id="logform" data-f="log">
  <div class="sg-field"><label for="lg-src">Source</label><div class="sg-select"><select id="lg-src" name="src"${lock}>${SOURCES.map(x=>`<option data-icon="${SRC_ICON[x]||'ellipsis'}"${ed&&ed.src===x?' selected':''}>${x}</option>`).join('')}</select></div></div>
  <div class="sg-field"><label for="lg-min">Duration (minutes)</label><input class="sg-input" id="lg-min" type="number" name="min" min="1" max="1440" placeholder="e.g. 45" value="${ed?ed.min:''}"${lock} required></div>
  <div class="sg-field"><label for="lg-date">Date</label><input class="sg-input" id="lg-date" type="date" name="date" value="${ed?ed.date:day()}" max="${day()}"${lock}></div>
  <div class="sg-field sg-span-all"><label for="lg-note">Notes <span class="sg-optional">(optional)</span></label><input class="sg-input" id="lg-note" name="note" maxlength="200" placeholder="What did you learn or practise?" value="${ed?esc(ed.note||''):''}"></div>
  ${ed&&ed.auto?'<p class="sg-small sg-span-all" style="margin:0">This session was synced from the tracker, so only the note can be changed.</p>':''}
  <div class="sg-form-actions">${ed?'<button type="button" class="sg-btn ghost" data-a="logcancel">Cancel</button> ':''}<button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> ${ed?'Save changes':'Save session'}</button></div></form></div>`);
 const tools=S.logs.length>3?`<div class="study-tools"><div class="sg-icon-field"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input class="sg-input" id="hq" type="search" placeholder="Search source or notes" aria-label="Search sessions" value="${esc(fQ)}"></div><div class="sg-select sm"><select id="hsrc" aria-label="Filter by source"><option value="all" data-icon="layer-group"${fSrc==='all'?' selected':''}>All sources</option>${SOURCES.map(x=>`<option data-icon="${SRC_ICON[x]||'ellipsis'}"${fSrc===x?' selected':''}>${x}</option>`).join('')}</select></div></div>`:'';
 const hist=panel('histtitle','Session history',tools+`<div id="histbody">${histBody()}</div>`,S.logs.length?`<span class="sg-badge plain" id="histcount">${histCount()}</span>`:'');
 const dense=ser.length>7;
 const chart=panel('weektitle','Study time',`<div class="sg-panel-body">
  <div class="sg-week hub-chart${dense?' dense':''}" style="grid-template-columns:repeat(${ser.length},minmax(0,1fr))" role="img" aria-label="Minutes studied per ${range==='7d'?'day':'week'}: ${ser.map(x=>x.d+' '+x.m).join(', ')}">${ser.map((x,n)=>`<div class="sg-day${x.today?' today':''}"><i style="--h:${Math.round(x.m/max*100)}%" title="${x.d}: ${x.m} min"></i><span>${dense&&n%2?'&nbsp;':x.d}</span></div>`).join('')}</div>
  <p class="sg-small study-total">Total ${hrs(serTot)} h${range==='7d'?'':' · average '+hrs(serTot/ser.length)+' h per week'}</p></div>`,
  `<div class="sg-seg sm" role="group" aria-label="Chart range">${Object.entries(RANGES).map(([k,v])=>`<button type="button" data-a="range" data-i="${k}" aria-pressed="${k===range}" aria-label="${v[1]}">${v[0]}</button>`).join('')}</div>`);
 const goal=panel('goaltitle','Weekly goal',`<div class="sg-panel-body study-goal">
  <div class="study-goal-top"><b>${hrs(tot)} h</b><span>of ${S.goal} h</span><span class="sg-badge ${pct>=100?'ok':'plain'}">${pct}%</span></div>${bar(pct,pct>=100?'ok':'')}
  <form class="study-goal-form" data-f="goal"><div class="sg-field"><label for="gh">Target (hours per week)</label><input class="sg-input" id="gh" type="number" name="h" min="1" max="100" value="${S.goal}"></div><button class="sg-btn">Update</button></form></div>`);
 const mix=panel('mixtitle','Time by source',srcs.length?`<div class="sg-panel-body study-mix">${srcs.map(([k,m])=>`<div><div class="study-mix-h"><span><i class="fa-solid fa-${SRC_ICON[k]||'ellipsis'}" aria-hidden="true"></i> ${esc(k)}</span><span class="sg-mono">${dur(m)}</span></div>${bar(m/tot*100)}</div>`).join('')}</div>`:empty('fa-chart-pie','Sources appear here once you log a session.'),'<span class="sg-badge plain">7 days</span>');
 const backup=`<details class="sg-panel"><summary>Import from tracker (backup)</summary><div class="sg-panel-body"><p class="sg-small" style="margin:0 0 12px">Sessions normally sync automatically. If they do not, copy the data from the extension and paste it here.</p><form class="hub-form" data-f="imp"><textarea class="sg-input" name="j" rows="3" placeholder="Paste tracker data" aria-label="Tracker data" required></textarea><button class="sg-btn"><i class="fa-solid fa-file-import" aria-hidden="true"></i> Import</button></form></div></details>`;
 return`<div class="sg-page-head"><div><h1 class="sg-h1">Study</h1><p class="sg-sub">Time your sessions with the built-in timer and track progress toward your weekly goal. The tracker extension is optional and sends its time here too.</p></div>
  <span class="sg-badge plain hub-sync" role="status"><i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i><span id="syncstat">${esc(syncText())}</span></span></div>
 ${stats}
 <div class="sg-grid main-side"><div class="sg-stack">${timerPanel()}${form}${hist}</div><div class="sg-stack">${chart}${goal}${mix}${backup}</div></div>
 ${insights()}`}

function career(){
 const today=day(),cnt=st=>S.apps.filter(a=>a.s===st).length;
 const certDone=S.certs.filter(c=>c.done).length,cvDone=CV.filter(x=>S.cv[x]).length;
 const active=cnt('Applied')+cnt('Interview'),cvPct=Math.round(cvDone/CV.length*100);
 const stat=(ic,label,val,unit,foot,extra)=>`<div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><span class="sg-stat-label">${label}</span></div><div class="sg-metric-value"><b>${val}</b><span>${unit}</span></div>${extra||''}<span class="sg-stat-foot">${foot}</span></div>`;
 const stats=`<div class="sg-stats is-even cols-4">
  ${stat('fa-briefcase','Applications',S.apps.length,S.apps.length===1?'application':'applications',active+' in progress')}
  ${stat('fa-comments','Interviews',cnt('Interview'),cnt('Interview')===1?'interview':'interviews',cnt('Offer')+(cnt('Offer')===1?' offer':' offers')+' received')}
  ${stat('fa-certificate','Certificates',certDone,'of '+S.certs.length+' passed',S.certs.length-certDone?(S.certs.length-certDone)+' still to go':'All certificates passed',bar(S.certs.length?certDone/S.certs.length*100:0,S.certs.length&&certDone===S.certs.length?'ok':''))}
  ${stat('fa-file-lines','Profile readiness',cvPct+'%','complete',cvDone+' of '+CV.length+' items done',bar(cvPct,cvPct===100?'ok':''))}
 </div>`;
 const apps=panel('apptitle','Job applications',`<div class="sg-panel-body"><form class="sg-form-grid" data-f="app">
  <div class="sg-field"><label for="ap-c">Company</label><input class="sg-input" id="ap-c" name="c" placeholder="e.g. Acme Security" required></div>
  <div class="sg-field"><label for="ap-r">Role</label><input class="sg-input" id="ap-r" name="r" placeholder="e.g. SOC Analyst"></div>
  <div class="sg-field"><label for="ap-d">Date applied</label><input class="sg-input" id="ap-d" type="date" name="d" value="${today}" max="${today}"></div>
  <div class="sg-form-actions"><button class="sg-btn primary"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add application</button></div></form></div>
  <div class="sg-strip" role="group" aria-label="Applications by status">${STATUS.map(s=>`<div><i class="fa-solid fa-${STAT_ICON[s]}" aria-hidden="true"></i><b>${cnt(s)}</b><span>${s}</span></div>`).join('')}</div>
  <div class="sg-rows">${S.apps.map((a,i)=>`<div class="sg-row career-app"><span class="sg-icon-chip sm"><i class="fa-solid fa-building" aria-hidden="true"></i></span><span class="t"><strong>${esc(a.c)}</strong><small class="sg-row-sub">${a.r?esc(a.r)+' · ':''}Applied ${dayLabel(a.d)}</small></span><div class="sg-select sm"><select data-a="appstat" data-i="${i}" aria-label="Status for ${esc(a.c)}">${STATUS.map(s=>`<option data-icon="${STAT_ICON[s]}" ${s===a.s?'selected':''}>${s}</option>`).join('')}</select></div><button type="button" class="sg-icon-btn" data-a="appdel" data-i="${i}" aria-label="Delete application: ${esc(a.c)}">${X}</button></div>`).join('')||empty('fa-briefcase','No applications yet. Add the first one above.')}</div>`,S.apps.length?`<span class="sg-badge plain">${S.apps.length} total</span>`:'');
 const badge=c=>c.done?'<span class="sg-badge ok">Passed</span>':c.date&&c.date<today?'<span class="sg-badge warn">Overdue</span>':c.date?'<span class="sg-badge plain">In progress</span>':'<span class="sg-badge plain">Planned</span>';
 const certs=panel('certtitle','Certificates',`<div class="sg-panel-body"><form class="career-cert" data-f="cert">
  <div class="sg-field"><label for="ce-n">Certificate</label><input class="sg-input" id="ce-n" name="n" placeholder="e.g. Security+" required></div>
  <div class="sg-field"><label for="ce-d">Target date</label><input class="sg-input" id="ce-d" type="date" name="d"></div>
  <button class="sg-btn"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add</button></form></div>
  <div class="sg-rows">${S.certs.map((c,i)=>`<div class="sg-row"><input type="checkbox" data-a="cert" data-i="${i}" ${c.done?'checked':''} aria-label="Passed: ${esc(c.name)}"><span class="t ${c.done?'d':''}">${esc(c.name)}<small class="sg-row-sub">${c.date?'Target '+dayLabel(c.date):'No target date'}</small></span>${badge(c)}<button type="button" class="sg-icon-btn" data-a="certdel" data-i="${i}" aria-label="Delete certificate: ${esc(c.name)}">${X}</button></div>`).join('')||empty('fa-certificate','No certificates yet.')}</div>`);
 const cv=panel('cvtitle','CV and profile',`<div class="sg-panel-body" style="padding-bottom:12px">${bar(cvPct,cvPct===100?'ok':'')}</div>
  <div class="sg-rows">${CV.map(x=>`<label class="sg-row"><input type="checkbox" data-a="cv" data-i="${esc(x)}" ${S.cv[x]?'checked':''}><span class="t ${S.cv[x]?'d':''}">${x}</span></label>`).join('')}</div>`,`<span class="sg-badge ${cvDone===CV.length?'ok':'plain'}">${cvDone}/${CV.length}</span>`);
 return`<div class="sg-page-head"><div><h1 class="sg-h1">Career</h1><p class="sg-sub">Manage your job applications, certification goals and profile readiness in one place.</p></div></div>
 ${stats}
 <div class="sg-grid main-side"><div class="sg-stack">${apps}</div><div class="sg-stack">${certs}${cv}</div></div>`}

const VIEWS={dash,study,career,profile};
function goalSelect(){const g=$('#set-goal');if(!g||!S)return;const list=GOALS.includes(S.goal)?GOALS:[...GOALS,S.goal].sort((a,b)=>a-b);
 if(g.options.length!==list.length||!list.every((n,i)=>+g.options[i].value===n))g.innerHTML=list.map(n=>`<option value="${n}" data-icon="bullseye">${n} hours</option>`).join('');
 g.value=String(S.goal)}
function quoteField(){const q=$('#set-quote');if(!q||!S||document.activeElement===q)return;q.value=S.quote||'';const c=$('#set-quote-n');if(c)c.textContent=q.value.length+' / 140'}
function render(){for(const k in VIEWS){$('#'+k).innerHTML=VIEWS[k]()}
 document.querySelectorAll('.page').forEach(el=>el.classList.toggle('on',el.id===page));goalSelect();quoteField();
 syncNav();
 const t=document.getElementById('pagetitle');if(t)t.textContent=TITLES[page];chrome();if(window.hubAccount)window.hubAccount()}

document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.tagName==='SELECT'||!S)return;const a=b.dataset.a,i=b.dataset.i;
 if(a==='nav'){page=i;render();window.scrollTo(0,0);setTimeout(syncNav,0);return}
 if(a==='range'){range=i;render();return}
 if(a==='histmore'){histN+=14;render();return}
 if(a==='logclear'){fQ='';fSrc='all';histN=14;render();return}
 if(a==='logedit'){editIdx=+i;render();const f=$('#logform');if(f){f.scrollIntoView({block:'center',behavior:'smooth'});const n=$('#lg-note');if(n)n.focus({preventScroll:true})}return}
 if(a==='logcancel'){editIdx=null;render();return}
 if(a==='tstart'){if(T)return;const s=$('#tm-src'),n=Date.now();T={src:s&&SOURCES.includes(s.value)?s.value:SOURCES[0],note:'',startedAt:n,acc:0,since:n};tSave();render();say('ok','Timer started',T.src,{key:'timer'});return}
 if(a==='tpause'){if(!T||!T.since)return;T.acc+=Date.now()-T.since;T.since=0;tSave();render();say('info','Timer paused',tFmt(T.acc)+' so far',{key:'timer'});return}
 if(a==='tresume'){if(!T||T.since)return;T.since=Date.now();tSave();render();say('ok','Timer running',T.src,{key:'timer'});return}
 if(a==='tdiscard'){if(!T)return;if(!await ask({title:'Discard this timer?',message:tFmt(tMs())+' on '+T.src+' will not be saved.',tone:'danger',confirmText:'Discard timer'}))return;T=null;tSave();render();say('info','Timer discarded','Nothing was saved.',{key:'timer'});return}
 if(a==='tstop'){if(!T)return;const ms=tMs(),t0=new Date(T.startedAt),src=T.src,note=T.note.trim();T=null;tSave();
  if(ms<30000){render();say('warn','Too short to save','Timers under 30 seconds are not logged.',{key:'timer'});return}
  const snap0=JSON.stringify(S),min=Math.min(1440,Math.max(1,Math.round(ms/60000)));
  S.logs.push({date:day(t0),src,min,note,h:t0.getHours()});S.logs.sort((x,y)=>x.date<y.date?1:-1);save();render();
  say('ok','Session saved',min+' min on '+src,{action:undoOf(snap0),key:'timer'});return}
 if(a==='photopick'){const f=$('#prof-file');if(f)f.click();return}
 if(a==='profreset'){render();say('info','Changes discarded','Your profile was not changed.',{key:'prof'});return}
 const snap=JSON.stringify(S);let msg=null;
 if(a==='onedone'){const o=S.one[day()];o.done=!o.done;msg=o.done?['ok','Nice work','Today\'s focus is done.',{key:'tog'}]:['info','Marked as not done',null,{key:'tog'}]}
 else if(a==='onedel'){delete S.one[day()];msg=['info','Focus removed','You can set a new one any time.',{action:undoOf(snap)}]}
 else if(a==='task'){const t=S.tasks[i];t.done=!t.done;msg=[t.done?'ok':'info',t.done?'Task completed':'Task reopened',t.t,{key:'tog'}]}
 else if(a==='taskdel'){const t=S.tasks.splice(i,1)[0];msg=['info','Task deleted',t&&t.t,{action:undoOf(snap)}]}
 else if(a==='logdel'){const l=S.logs[i];if(!l)return;
  if(!await ask({title:'Delete this study session?',message:l.min+' min on '+l.src+' ('+l.date+') will be removed from your history and your totals.',tone:'danger',confirmText:'Delete session',details:['It will not come back when the tracker syncs again.']}))return;
  const j=S.logs.indexOf(l);if(j<0)return;if(l.id){S.skip=S.skip||[];S.skip.push(l.id)}S.logs.splice(j,1);editIdx=null;msg=['ok','Session deleted',l.min+' min on '+l.src]}
 else if(a==='cert'){const c=S.certs[i];c.done=!c.done;msg=[c.done?'ok':'info',c.done?'Certificate passed':'Certificate reopened',c.name,{key:'tog'}]}
 else if(a==='certdel'){const c=S.certs[i];if(!c)return;
  if(!await ask({title:'Delete "'+c.name+'"?',message:'This certificate will be removed from your career tracker.',tone:'danger',confirmText:'Delete certificate'}))return;
  const j=S.certs.indexOf(c);if(j<0)return;S.certs.splice(j,1);msg=['ok','Certificate deleted',c.name]}
 else if(a==='appdel'){const p=S.apps[i];if(!p)return;
  if(!await ask({title:'Delete this application?',message:p.c+(p.r?' ('+p.r+')':'')+' will be removed from your job applications.',tone:'danger',confirmText:'Delete application'}))return;
  const j=S.apps.indexOf(p);if(j<0)return;S.apps.splice(j,1);msg=['ok','Application deleted',p.c]}
 else if(a==='cv'){S.cv[i]=!S.cv[i];msg=[S.cv[i]?'ok':'info',S.cv[i]?'Checklist item done':'Checklist item unticked',i,{key:'tog'}]}
 else if(a==='export'){const out={app:'growth-hub',version:1,exported:new Date().toISOString(),data:S};
  const u=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'})),l=document.createElement('a');
  l.href=u;l.download='growth-hub-backup-'+day()+'.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
  say('ok','Backup downloaded','Keep the file somewhere safe.');return}
 else if(a==='importfile'){const f=$('#set-file');if(f)f.click();return}
 else if(a==='wipe'){
  if(!await ask({title:'Delete all your data?',message:'Every study session, task, application, certificate and checklist item will be removed.',tone:'danger',confirmText:'Delete all data',typeToConfirm:'DELETE',details:['Your account, profile and settings stay.','Sessions already sent by the tracker will not come back.','Download a backup first if you may need it.']}))return;
  const ids=S.logs.filter(l=>l.id).map(l=>l.id).concat(S.skip||[]);S=Object.assign(blank(),{profile:S.profile,goal:S.goal,quote:S.quote});S.skip=ids;msg=['ok','All data deleted','You can undo this right now.',{action:undoOf(snap)}]}
 else if(a==='photodel'){draft=profDraft();S.profile.photo='';msg=['info','Photo removed','Your initials are shown instead.',{action:undoOf(snap)}]}
 else if(a==='quotereset'){S.quote='';msg=['info','Daily quotes on','Your dashboard rotates a new line each day.',{key:'quote'}]}
 else return;
 save();render();draft=null;if(msg)say(msg[0],msg[1],msg[2],msg[3])});
document.addEventListener('change',e=>{const b=e.target;if(!S)return;if(b.id==='hsrc'){fSrc=b.value;histN=14;histRefresh();return}
 if(b.dataset.a==='appstat'){const p=S.apps[b.dataset.i];p.s=b.value;save();say('ok','Status updated',p.c+': '+b.value,{key:'tog'})}
 if(b.id==='set-goal'){S.goal=Math.max(1,+b.value||10);save();render();say('ok','Weekly goal updated',S.goal+' hours a week',{key:'goal'})}});
const num=(v,lo,hi,d)=>{v=+v;return v>=lo&&v<=hi?v:d};
const str=(v,n)=>String(v==null?'':v).slice(0,n);
function cleanProfile(p){const o=PROF();if(!p||typeof p!=='object')return o;
 o.name=str(p.name,60).trim();o.headline=str(p.headline,80).trim();o.role=ROLES.includes(p.role)?p.role:'';o.location=str(p.location,80).trim();o.bio=str(p.bio,280).trim();
 o.target=/^\d{4}-\d{2}-\d{2}$/.test(p.target)?p.target:'';
 o.photo=typeof p.photo==='string'&&p.photo.length<60000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)?p.photo:'';return o}
function cleanBackup(raw){const d=raw&&raw.data&&typeof raw.data==='object'?raw.data:raw;if(!d||typeof d!=='object'||Array.isArray(d))return null;
 const arr=x=>Array.isArray(x)?x.slice(0,5000):[],dt=/^\d{4}-\d{2}-\d{2}$/;
 if(!['logs','apps','certs','tasks','goal','one','cv'].some(k=>k in d))return null;
 const o=blank();o.goal=num(d.goal,1,100,10);o.quote=str(d.quote,140);o.profile=cleanProfile(d.profile||(S&&S.profile));
 o.logs=arr(d.logs).filter(l=>l&&dt.test(l.date)&&num(l.min,1,1440,0)).map(l=>{const r={date:l.date,src:str(l.src,40)||'Other',min:Math.round(+l.min),note:str(l.note,200)};if(l.id){r.id=str(l.id,100);r.auto=1}if(l.h!=null&&l.h!==''&&num(l.h,0,23,-1)>=0)r.h=Math.floor(+l.h);return r}).sort((a,b)=>a.date<b.date?1:-1);
 o.tasks=arr(d.tasks).filter(t=>t&&t.t).map(t=>({t:str(t.t,200),done:!!t.done}));
 o.apps=arr(d.apps).filter(a=>a&&a.c).map(a=>({c:str(a.c,100),r:str(a.r,100),d:dt.test(a.d)?a.d:day(),s:STATUS.includes(a.s)?a.s:'Applied'}));
 if(Array.isArray(d.certs))o.certs=arr(d.certs).filter(c=>c&&c.name).map(c=>({name:str(c.name,100),date:dt.test(c.date)?c.date:'',done:!!c.done}));
 o.cv={};CV.forEach(k=>{if(d.cv&&d.cv[k])o.cv[k]=true});
 o.one={};if(d.one&&typeof d.one==='object')Object.keys(d.one).slice(0,400).forEach(k=>{const v=d.one[k];if(dt.test(k)&&v&&v.t)o.one[k]={t:str(v.t,200),done:!!v.done}});
 o.skip=arr(d.skip).map(x=>str(x,100));return o}
document.addEventListener('change',async e=>{const f=e.target;if(f.id!=='set-file'||!S)return;const file=f.files&&f.files[0];f.value='';if(!file)return;
 const bad=()=>say('danger','Could not read that file','Choose a backup you downloaded from Growth Hub.');
 if(file.size>2e6)return bad();let next;try{next=cleanBackup(JSON.parse(await file.text()))}catch(err){}
 if(!next)return bad();
 if(!await ask({title:'Restore this backup?',message:'Your current data will be replaced by the contents of '+file.name+'.',tone:'warn',confirmText:'Restore backup',details:[next.logs.length+' study sessions',next.apps.length+' applications',next.certs.length+' certificates','Download a backup of your current data first if you need it.']}))return;
 const snap=JSON.stringify(S);S=next;save();render();say('ok','Backup restored',next.logs.length+' sessions and '+next.apps.length+' applications loaded.',{action:undoOf(snap)})});
function histRefresh(){const b=$('#histbody');if(b)b.innerHTML=histBody();const c=$('#histcount');if(c)c.textContent=histCount()}
document.addEventListener('input',e=>{if(e.target.id==='tm-note'&&T){T.note=e.target.value.slice(0,200);tSave();return}if(e.target.id==='hq'){fQ=e.target.value;histN=14;histRefresh();return}if(e.target.id==='pf-bio'){const c=$('#pf-bio-n');if(c)c.textContent=e.target.value.length+' / 280'}if(e.target.id==='set-quote'){const c=$('#set-quote-n');if(c)c.textContent=e.target.value.length+' / 140'}});
document.addEventListener('submit',e=>{e.preventDefault();if(!S||!e.target.dataset.f)return;const f=e.target,v=Object.fromEntries(new FormData(f)),k=f.dataset.f;let bad=false,edited=false;
 if(k==='one')S.one[day()]={t:v.t.trim(),done:false};
 if(k==='task')S.tasks.push({t:v.t.trim(),done:false});
 if(k==='log'){const l=editIdx!=null?S.logs[editIdx]:null;
  if(l){l.note=(v.note||'').trim();if(!l.auto){l.src=v.src;l.min=Math.round(+v.min);l.date=v.date||l.date}editIdx=null;edited=true}
  else S.logs.push({date:v.date||day(),src:v.src,min:+v.min,note:v.note.trim()});
  S.logs.sort((a,b)=>a.date<b.date?1:-1)}
 if(k==='imp'){try{importSessions(JSON.parse(v.j).sessions)}catch(err){bad=true}}
 if(k==='goal')S.goal=Math.max(1,+v.h||10);
 if(k==='quote')S.quote=(v.q||'').trim().slice(0,140);
 if(k==='profile'){const nm=(v.name||'').trim();if(!nm){say('warn','Name is required','Enter the name you want shown on your profile.',{key:'prof'});return}
  const p=S.profile;p.name=nm.slice(0,60);p.headline=(v.headline||'').trim().slice(0,80);p.role=ROLES.includes(v.role)?v.role:'';p.location=(v.location||'').trim().slice(0,80);
  p.target=/^\d{4}-\d{2}-\d{2}$/.test(v.target||'')?v.target:'';p.bio=(v.bio||'').trim().slice(0,280);
  if(HUB)HUB.name=p.name;if(window.hubSaveName)window.hubSaveName(p.name)}
 if(k==='cert')S.certs.push({name:v.n.trim(),date:v.d,done:false});
 if(k==='app')S.apps.unshift({c:v.c.trim(),r:v.r.trim(),d:v.d||day(),s:'Applied'});
 const FB={one:['Focus set',v.t],task:['Task added',v.t],log:edited?['Session updated','Your changes were saved.']:['Session saved',(+v.min)+' min on '+v.src],goal:['Weekly goal updated',S.goal+' hours a week'],quote:S.quote?['Motto saved','It now shows on your dashboard.']:['Daily quotes on','Your dashboard rotates a new line each day.'],profile:['Profile saved','Your details are up to date.'],cert:['Certificate added',v.n],app:['Application added',v.c]}[k];
 save();render();
 if(bad){say('danger','Could not read that data','Copy it again from the tracker and paste it here.');const e2=document.getElementById('syncstat');if(e2)e2.textContent='Could not read that data. Copy it again from the tracker.'}
 else if(FB)say('ok',FB[0],FB[1])});
const MAP=[['tryhackme','TryHackMe'],['hackthebox','Hack The Box'],['letsdefend','LetsDefend'],['netacad','Cisco NetAcad'],['youtube','YouTube']];
function srcOf(s){const raw=String(s.domain||s.src||'').trim().slice(0,40),d=raw.toLowerCase();const k=SOURCES.find(x=>x.toLowerCase()===d);if(k)return k;const m=MAP.find(x=>d.includes(x[0]));return m?m[1]:(raw||'Other')}
function syncText(){return S&&S.sync?'Last sync: '+S.sync.t:'Tracker extension: nothing received yet (optional).'}
setInterval(()=>{const e=document.getElementById('syncstat');if(e)e.textContent=syncText()},1500);
function importSessions(list,k){S.skip=S.skip||[];let n=0;const before=JSON.stringify(S.logs),first=!S.sync;
 list.slice(0,2000).forEach(s=>{if(!s||!s.id)return;const min=Math.round(+s.min);
  if(!(min>0)||min>1440||!/^\d{4}-\d{2}-\d{2}$/.test(s.date))return;
  const id='ll:'+String(s.id).slice(0,80);if(S.skip.includes(id))return;
  const row={id,date:s.date,src:srcOf(s),min,note:String(s.note||'').slice(0,200),auto:1};
  const i=S.logs.findIndex(l=>l.id===id);if(i>=0){if(!row.note)row.note=S.logs[i].note||'';S.logs[i]=row}else S.logs.push(row);n++});
 S.logs.sort((a,b)=>a.date<b.date?1:-1);S.sync={t:new Date().toLocaleString()};save();
 document.title='Growth Hub'+(k?' · synced #'+k:'');say('ok','Synced from tracker',n+' study '+(n===1?'entry':'entries'),{key:'sync'});
 if(!first&&JSON.stringify(S.logs)===before)return;
 const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;render()}
window.addEventListener('message',e=>{const d=e.data;
 if(S&&e.source===window&&d&&['learnloop','growthhub-tracker'].includes(d.source)&&d.type==='sessions'&&Array.isArray(d.sessions))importSessions(d.sessions)});
function hashSync(){const m=location.hash.match(/^#sync=([\w-]+)$/);if(!m||!S)return;
 try{const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));const d=JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))));importSessions(Array.isArray(d)?d:d.s,d.k)}catch(e){}
 history.replaceState(null,'',location.pathname+location.search)}
window.addEventListener('hashchange',hashSync);

/* ---- start-up: cloud.js calls hubBoot once the user is known, then hubRemote on every database update ---- */
const uname=()=>((S&&S.profile&&S.profile.name)||(HUB&&HUB.name)||'').trim();
const firstName=()=>uname().split(/\s+/)[0]||'';
const initials=()=>{const n=uname(),src=n||(HUB&&HUB.email?HUB.email.split('@')[0].replace(/[._-]+/g,' '):''),w=src.trim().split(/\s+/).filter(Boolean);
 return w.length?((w[0][0]||'')+(w.length>1?w[w.length-1][0]:'')).toUpperCase():'?'};
const avatar=cls=>{const ph=S&&S.profile&&S.profile.photo;return`<span class="hub-avatar ${cls||''}" aria-hidden="true">${ph?`<img src="${esc(ph)}" alt="">`:esc(initials())}</span>`};
const syncNav=()=>{document.querySelectorAll('#nav [aria-current]').forEach(n=>n.removeAttribute('aria-current'));const b=document.querySelector('#nav .sg-nav-b[data-i="'+page+'"]');if(b)b.setAttribute('aria-current','page')};
/* account state for the sidebar card and the account menu: signed in (verified or not) or local mode */
function acctState(){const A=window.HUBACCT||{};
 if(!HUB||HUB.local)return{k:'local',ic:'hard-drive',t:'Local mode',b:'Local mode'};
 if(A.verified===false)return{k:'warn',ic:'circle-exclamation',t:'Email not verified',b:'Not verified'};
 return{k:'ok',ic:'circle-check',t:'Signed in',b:'Verified'}}
/* ---- built-in study timer: counts by timestamps, so it keeps going if the tab is closed. Kept on this device; the saved session syncs like any other. ---- */
let T=null;
const tKey=()=>KEY+':timer';
function tLoad(){try{const t=JSON.parse(localStorage.getItem(tKey()));T=t&&+t.startedAt&&SOURCES.includes(t.src)?{src:t.src,note:String(t.note||'').slice(0,200),startedAt:+t.startedAt,acc:Math.max(0,+t.acc||0),since:+t.since||0}:null}catch(e){T=null}}
function tSave(){try{if(T)localStorage.setItem(tKey(),JSON.stringify(T));else localStorage.removeItem(tKey())}catch(e){}}
const tMs=()=>T?T.acc+(T.since?Math.max(0,Date.now()-T.since):0):0;
const tFmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function tTick(){const c=$('#timerchip'),d=$('#tm-time');
 if(c){c.hidden=!T;if(T){c.classList.toggle('paused',!T.since);const x=$('#timerchip-t');if(x)x.textContent=tFmt(tMs());
  const l=(T.since?'Timer running':'Timer paused')+' on '+T.src+'. Open Study.';if(c.getAttribute('aria-label')!==l)c.setAttribute('aria-label',l)}}
 if(d)d.textContent=tFmt(tMs());
 if(T&&T.since&&!/synced #/.test(document.title))document.title=tFmt(tMs())+' · Growth Hub';else if(/^\d\d:\d\d:\d\d · /.test(document.title))document.title='Growth Hub'}
setInterval(tTick,1000);
window.addEventListener('storage',e=>{if(S&&e.key===tKey()){tLoad();render()}});
function timerPanel(){
 if(!T)return panel('timertitle','Study timer',`<div class="sg-panel-body"><div class="tm-idle"><div class="sg-field"><label for="tm-src">Source</label><div class="sg-select"><select id="tm-src">${SOURCES.map(x=>`<option data-icon="${SRC_ICON[x]||'ellipsis'}">${x}</option>`).join('')}</select></div></div>
  <button type="button" class="sg-btn primary" data-a="tstart"><i class="fa-solid fa-play" aria-hidden="true"></i> Start timer</button></div>
  <p class="sg-small" style="margin:0">It keeps counting if you close this tab. Press Stop to save the session. The browser extension is optional.</p></div>`);
 const run=!!T.since;
 return panel('timertitle','Study timer',`<div class="sg-panel-body tm-run"><div class="tm-big sg-mono" id="tm-time" role="timer" aria-label="Elapsed time">${tFmt(tMs())}</div>
  <div class="tm-src"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[T.src]||'ellipsis'}" aria-hidden="true"></i></span><strong>${esc(T.src)}</strong><span class="sg-badge ${run?'ok':'warn'}">${run?'Running':'Paused'}</span></div>
  <input class="sg-input" id="tm-note" maxlength="200" placeholder="Notes (optional)" aria-label="Session notes" value="${esc(T.note)}">
  <div class="tm-actions">${run?'<button type="button" class="sg-btn" data-a="tpause"><i class="fa-solid fa-pause" aria-hidden="true"></i> Pause</button>':'<button type="button" class="sg-btn" data-a="tresume"><i class="fa-solid fa-play" aria-hidden="true"></i> Resume</button>'}
  <button type="button" class="sg-btn primary" data-a="tstop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop and save</button>
  <button type="button" class="sg-btn ghost" data-a="tdiscard">Discard</button></div></div>`,run?'<span class="sg-badge ok">Running</span>':'<span class="sg-badge warn">Paused</span>')}

/* ---- insights: best time of day, average per weekday, 12-week trend ---- */
const BUCKETS=[['Morning','5 am to noon','sun'],['Afternoon','noon to 5 pm','cloud-sun'],['Evening','5 pm to 10 pm','moon'],['Night','10 pm to 5 am','star']];
const bucketOf=h=>h>=5&&h<12?0:h>=12&&h<17?1:h>=17&&h<22?2:3;
const WD=[['Sun','Sunday'],['Mon','Monday'],['Tue','Tuesday'],['Wed','Wednesday'],['Thu','Thursday'],['Fri','Friday'],['Sat','Saturday']];
function insights(){
 const from=new Date();from.setDate(from.getDate()-83);const fk=day(from),win=S.logs.filter(l=>l.date>=fk);
 /* time of day: only sessions that have a start time (made with the timer) */
 const timed=S.logs.filter(l=>Number.isInteger(l.h)&&l.h>=0&&l.h<24),tb=BUCKETS.map(b=>({n:b[0],r:b[1],ic:b[2],m:0}));
 timed.forEach(l=>{tb[bucketOf(l.h)].m+=l.min});
 const tt=tb.reduce((a,b)=>a+b.m,0),top=tb.reduce((a,b)=>b.m>a.m?b:a,tb[0]);
 const tod=timed.length>=3&&tt>0?`<div class="sg-panel-body"><p class="ins-lead">You study most in the <b>${top.n.toLowerCase()}</b>: ${Math.round(top.m/tt*100)}% of your timed minutes.</p>
  <div class="study-mix">${tb.map(b=>`<div><div class="study-mix-h"><span><i class="fa-solid fa-${b.ic}" aria-hidden="true"></i> ${b.n} <small class="sg-small">${b.r}</small></span><span class="sg-mono">${dur(b.m)}</span></div>${bar(b.m/tt*100,b===top?'ok':'')}</div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Based on ${timed.length} timed sessions. Sessions without a start time, such as manual or extension entries, are left out.</p></div>`
  :empty('fa-clock','Run the study timer for a few sessions to find your best time of day.');
 /* weekday averages over the last 12 weeks (84 days, so every weekday appears 12 times) */
 const sum=[0,0,0,0,0,0,0];win.forEach(l=>{const d=new Date(l.date+'T00:00:00');if(!isNaN(d))sum[d.getDay()]+=l.min});
 const avg=[1,2,3,4,5,6,0].map(i=>({s:WD[i][0],f:WD[i][1],m:Math.round(sum[i]/12)})),amax=Math.max(30,...avg.map(x=>x.m)),best=avg.reduce((a,b)=>b.m>a.m?b:a,avg[0]);
 const wkd=best.m>0?`<div class="sg-panel-body"><p class="ins-lead">Your strongest day is <b>${best.f}</b>, with <b>${dur(best.m)}</b> on average.</p>
  <div class="sg-week hub-chart" style="grid-template-columns:repeat(7,minmax(0,1fr))" role="img" aria-label="Average minutes per weekday: ${avg.map(x=>x.f+' '+x.m).join(', ')}">${avg.map(x=>`<div class="sg-day${x===best?' today':''}"><i style="--h:${Math.round(x.m/amax*100)}%" title="${x.f}: ${dur(x.m)} on average"></i><span>${x.s}</span></div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Average per day over the last 12 weeks, counting days with no study as zero.</p></div>`
  :empty('fa-calendar-week','Log some study time and your weekday pattern appears here.');
 /* 12-week trend: this 4 weeks against the 4 before */
 const ser=series('12w'),rec=ser.slice(8).reduce((a,x)=>a+x.m,0),prev=ser.slice(4,8).reduce((a,x)=>a+x.m,0),all=ser.reduce((a,x)=>a+x.m,0),mx=Math.max(300,...ser.map(x=>x.m));
 const ch=prev?Math.round((rec-prev)/prev*100):null;
 const says=!all?'':!prev?(rec?'You started logging in the last 4 weeks.':''):Math.abs(ch)<5?'Steady compared with the 4 weeks before.':ch>0?`Up ${ch}% on the 4 weeks before.`:`Down ${Math.abs(ch)}% on the 4 weeks before.`;
 const trend=all?`<div class="sg-panel-body"><p class="ins-lead">Last 4 weeks: <b>${hrs(rec)} h</b>. ${says}</p>
  <div class="sg-week hub-chart dense" style="grid-template-columns:repeat(12,minmax(0,1fr))" role="img" aria-label="Hours per week for the last 12 weeks: ${ser.map(x=>x.d+' '+hrs(x.m)).join(', ')}">${ser.map((x,n)=>`<div class="sg-day${x.today?' today':''}"><i style="--h:${Math.round(x.m/mx*100)}%" title="Week of ${x.d}: ${hrs(x.m)} h"></i><span>${n%2?'&nbsp;':x.d}</span></div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Average ${hrs(all/12)} h per week. Each bar is one week, starting on the date shown.</p></div>`
  :empty('fa-chart-line','Your 12-week trend appears after your first logged session.');
 return`<section class="ins" aria-labelledby="institle"><div class="ins-head"><h2 class="sg-h2" id="institle">Insights</h2><p class="sg-small">Patterns from your last 12 weeks of study.</p></div>
  <div class="ins-grid">${panel('insd','Best time of day',tod)}${panel('insw','Average per weekday',wkd)}${panel('inst','12-week trend',trend)}</div></section>`}

function chrome(){if(!S)return;const f=$('#side-user'),t=$('#top-avatar'),st=acctState(),em=(HUB&&HUB.email)||'';tTick();
 if(f){f.innerHTML=`${avatar('sm')}<span class="hub-user-t"><strong>${esc(uname()||'Set up your profile')}</strong><small class="hub-user-s ${st.k}"><i class="fa-solid fa-${st.ic}" aria-hidden="true"></i> ${st.t}</small></span><i class="fa-solid fa-angle-up hub-user-chev" aria-hidden="true"></i>`;
  f.setAttribute('aria-label','Account menu. '+(uname()||em||'Your account')+', '+st.t);f.title=em||st.t}
 if(t){t.innerHTML=avatar('sm');t.title=em||'Account menu'}
 menuFill()}
window.hubMenu=()=>chrome();

/* ---- account menu: opens from the sidebar card (desktop) or the top-bar avatar (phone) ---- */
let menuFrom=null;
const menuEl=()=>document.getElementById('acct-menu');
const menuItems=()=>[...menuEl().querySelectorAll('[role="menuitem"]')];
function menuFill(){const m=menuEl();if(!m||!S)return;const st=acctState(),em=(HUB&&HUB.email)||'',local=!HUB||HUB.local;
 m.innerHTML=`<div class="acct-head">${avatar('')}<div class="acct-id"><strong>${esc(uname()||'Your account')}</strong>${em?`<span class="acct-mail">${esc(em)}</span>`:''}<span class="sg-badge ${st.k==='local'?'plain':st.k}"><i class="fa-solid fa-${st.ic}" aria-hidden="true"></i> ${st.b}</span></div></div>
  <hr class="sg-menu-sep">
  <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="profile"><i class="fa-solid fa-user" aria-hidden="true"></i> Profile</button>
  <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="settings"><i class="fa-solid fa-gear" aria-hidden="true"></i> Settings</button>
  <hr class="sg-menu-sep">
  ${local?`<p class="acct-note"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i><span>Local mode. Your data stays in this browser, so there is nothing to sign out of.</span></p>`
  :`<button type="button" role="menuitem" class="sg-menu-item danger" data-cloud="signout"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button>`}`}
function menuPlace(btn){const m=menuEl(),r=btn.getBoundingClientRect(),w=Math.min(300,innerWidth-24);
 m.style.width=w+'px';m.style.top=m.style.bottom=m.style.left=m.style.right='auto';
 const up=btn.id==='side-user';m.classList.toggle('up',up);
 if(up){m.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';m.style.bottom=(innerHeight-r.top+8)+'px'}
 else{m.style.top=(r.bottom+8)+'px';m.style.right=Math.max(12,innerWidth-r.right)+'px'}}
function menuOpen(btn,focusFirst){const m=menuEl();if(!m||!S)return;menuFill();menuFrom=btn;m.hidden=false;menuPlace(btn);btn.setAttribute('aria-expanded','true');
 if(focusFirst){const it=menuItems()[0];if(it)it.focus()}}
function menuClose(back){const m=menuEl();if(!m||m.hidden)return;m.hidden=true;
 document.querySelectorAll('[data-acct]').forEach(b=>b.setAttribute('aria-expanded','false'));
 if(back&&menuFrom)menuFrom.focus();menuFrom=null}
document.addEventListener('click',e=>{const m=menuEl(),tg=e.target.closest('[data-acct]');
 if(tg){if(!m.hidden&&menuFrom===tg)menuClose(false);else{menuClose(false);menuOpen(tg,e.detail===0)}return}
 if(!m||m.hidden)return;
 if(m.contains(e.target)){if(e.target.closest('.sg-menu-item'))menuClose(!e.target.closest('[data-a="nav"]'));return}
 menuClose(false)});
document.addEventListener('keydown',e=>{const m=menuEl();if(!m)return;
 const tg=e.target.closest&&e.target.closest('[data-acct]');
 if(tg&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();if(m.hidden)menuOpen(tg,false);const it=menuItems();(e.key==='ArrowUp'?it[it.length-1]:it[0]).focus();return}
 if(m.hidden)return;
 if(e.key==='Escape'){e.preventDefault();menuClose(true);return}
 if(e.key==='Tab'){menuClose(false);return}
 if(!m.contains(document.activeElement))return;
 const it=menuItems(),n=it.indexOf(document.activeElement);
 if(e.key==='ArrowDown'){e.preventDefault();it[(n+1)%it.length].focus()}
 else if(e.key==='ArrowUp'){e.preventDefault();it[(n-1+it.length)%it.length].focus()}
 else if(e.key==='Home'){e.preventDefault();it[0].focus()}
 else if(e.key==='End'){e.preventDefault();it[it.length-1].focus()}});
window.addEventListener('resize',()=>menuClose(false));

/* ---- profile page ---- */
let draft=null;
const profDraft=()=>{const f=$('#profform');return f?Object.fromEntries(new FormData(f)):null};
const profFields=()=>{const p=S.profile;return[['Full name',uname()],['Professional headline',p.headline],['Target role',p.role],['Location',p.location],['About you',p.bio],['Photo',p.photo]]};
function resizePhoto(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);
 img.onload=()=>{try{const n=192,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),m=Math.min(img.width,img.height);
  x.fillStyle='#fff';x.fillRect(0,0,n,n);x.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,n,n);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))}catch(e){rej(e)}};
 img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('image'))};img.src=u})}
function profile(){
 const p=S.profile,d=draft||{},val=(k,x)=>esc(d[k]!==undefined?d[k]:x),role=d.role!==undefined?d.role:p.role;
 const pf=profFields(),done=pf.filter(x=>x[1]).length,pct=Math.round(done/pf.length*100),missing=pf.filter(x=>!x[1]).map(x=>x[0].toLowerCase());
 const allMin=S.logs.reduce((a,l)=>a+l.min,0),certDone=S.certs.filter(c=>c.done).length,iv=S.apps.filter(a=>a.s==='Interview').length;
 const since=HUB&&HUB.created?new Date(HUB.created):null,tgt=p.target?new Date(p.target+'T00:00:00'):null;
 const mo=x=>x.toLocaleDateString('en',{month:'long',year:'numeric'});
 const meta=[p.role?['bullseye',esc(p.role)]:null,p.location?['location-dot',esc(p.location)]:null,tgt&&!isNaN(tgt)?['flag','Job-ready target: '+mo(tgt)]:null,since&&!isNaN(since)?['calendar-check','Member since '+mo(since)]:null].filter(Boolean);
 const hero=`<section class="sg-card sg-hero prof-hero" aria-label="Profile summary">${avatar('xl')}
  <div class="prof-id"><h2 class="prof-name">${esc(uname()||'Your name')}</h2>
   <p class="prof-headline${p.headline?'':' empty'}">${esc(p.headline||'Add a professional headline')}</p>
   ${meta.length?`<div class="prof-meta">${meta.map(m=>`<span><i class="fa-solid fa-${m[0]}" aria-hidden="true"></i>${m[1]}</span>`).join('')}</div>`:''}
   ${p.bio?`<p class="prof-bio">${esc(p.bio)}</p>`:''}</div>
  <div class="prof-complete"><div class="prof-complete-h"><span>Profile completeness</span><b>${pct}%</b></div>${bar(pct,pct===100?'ok':'')}
   <small class="sg-small">${missing.length?'Still to add: '+missing.join(', ')+'.':'Your profile is complete.'}</small></div></section>`;
 const form=panel('pinfo','Personal information',`<div class="sg-panel-body"><form class="prof-form" id="profform" data-f="profile">
  <div class="prof-photo-row">${avatar('lg')}<div><strong>Profile photo</strong><div class="sg-small">JPG, PNG or WebP. It is cropped to a square and saved with your account.</div>
   <div class="prof-photo-actions"><button type="button" class="sg-btn sm" data-a="photopick"><i class="fa-solid fa-camera" aria-hidden="true"></i> ${p.photo?'Change photo':'Upload photo'}</button>${p.photo?'<button type="button" class="sg-btn ghost sm" data-a="photodel">Remove</button>':''}<input type="file" id="prof-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden aria-label="Profile photo"></div></div></div>
  <div class="sg-form-grid prof-grid">
   <div class="sg-field"><label for="pf-name">Full name</label><input class="sg-input" id="pf-name" name="name" maxlength="60" autocomplete="name" value="${val('name',uname())}" required></div>
   <div class="sg-field"><label for="pf-headline">Professional headline <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-headline" name="headline" maxlength="80" placeholder="e.g. Aspiring SOC Analyst" value="${val('headline',p.headline)}"></div>
   <div class="sg-field"><label for="pf-role">Target role</label><div class="sg-select"><select id="pf-role" name="role"><option value="" data-icon="bullseye"${role?'':' selected'}>Not set</option>${ROLES.map(r=>`<option data-icon="bullseye"${role===r?' selected':''}>${r}</option>`).join('')}</select></div></div>
   <div class="sg-field"><label for="pf-target">Job-ready target date <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-target" type="date" name="target" value="${val('target',p.target)}"></div>
   <div class="sg-field sg-span-all"><label for="pf-location">Location <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-location" name="location" maxlength="80" autocomplete="address-level2" placeholder="City, Country" value="${val('location',p.location)}"></div>
   <div class="sg-field sg-span-all"><label for="pf-bio">About you <span class="sg-optional">(optional)</span></label><textarea class="sg-input" id="pf-bio" name="bio" rows="4" maxlength="280" placeholder="A short summary of your background and what you are working towards.">${val('bio',p.bio)}</textarea><div class="prof-count"><span class="sg-small" id="pf-bio-n" aria-live="polite">${(d.bio!==undefined?d.bio:p.bio).length} / 280</span></div></div>
  </div>
  <div class="sg-form-actions"><button type="button" class="sg-btn ghost" data-a="profreset">Discard changes</button> <button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save changes</button></div></form></div>`);
 const row=(ic,label,v)=>`<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-${ic}" aria-hidden="true"></i></span><span class="t">${label}</span><span class="sg-mono sg-row-val">${v}</span></div>`;
 const snap=panel('psnap','Progress snapshot',`<div class="sg-rows">${row('clock','Study time logged',hrs(allMin)+' h')}${row('fire','Current streak',streak()+(streak()===1?' day':' days'))}${row('trophy','Best streak',bestStreak()+(bestStreak()===1?' day':' days'))}${row('certificate','Certificates passed',certDone+' of '+S.certs.length)}${row('briefcase','Applications',S.apps.length+(iv?' · '+iv+(iv===1?' interview':' interviews'):''))}</div>`);
 const acct=panel('pacct','Account',`<div class="sg-rows">
  <div class="sg-row" id="acct-local" hidden><span class="sg-icon-chip sm"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i></span><span class="t"><strong>Local mode</strong><small class="sg-row-sub" id="acct-local-t">Your data is only in this browser. Add your Firebase config in <code>firebase-config.js</code> to turn on sign-in and sync.</small></span></div>
  <div id="acct-rows"><div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-envelope" aria-hidden="true"></i></span><span class="t"><strong>Email</strong><small class="sg-row-sub" id="acct-email">-</small></span><span class="sg-badge plain" id="acct-verified">...</span></div>
  <div class="sg-row" id="acct-verify-btn"><span class="sg-icon-chip sm warn"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></span><span class="t"><strong>Confirm your email</strong><small class="sg-row-sub">We send a link to your inbox.</small></span><button type="button" class="sg-btn sm" data-cloud="verify">Send link</button></div>
  <div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span><span class="t"><strong>Password and sign-out</strong><small class="sg-row-sub">Managed in Settings.</small></span><button type="button" class="sg-btn sm" data-a="nav" data-i="settings">Open Settings</button></div></div></div>`);
 return`<div class="sg-page-head"><div><h1 class="sg-h1">Profile</h1><p class="sg-sub">Your details and career focus. Only you can see them. Password, sign-out and data tools are in <button type="button" class="sg-link" data-a="nav" data-i="settings">Settings</button>.</p></div></div>
 ${hero}<div class="sg-grid main-side"><div class="sg-stack">${form}</div><div class="sg-stack">${snap}${acct}</div></div>`}
document.addEventListener('change',async e=>{const f=e.target;if(f.id!=='prof-file'||!S)return;const file=f.files&&f.files[0];f.value='';if(!file)return;
 if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>8e6)return say('danger','Could not use that photo','Choose a JPG, PNG or WebP image under 8 MB.');
 try{const url=await resizePhoto(file);draft=profDraft();S.profile.photo=url;save();render();draft=null;say('ok','Photo updated','Your profile photo was saved.',{key:'photo'})}
 catch(err){say('danger','Could not read that image','Try a different file.')}});
window.hubBoot=u=>{HUB=u;KEY=u.local?LEGACY:LEGACY+':'+u.uid;
 if(!u.local){try{const old=localStorage.getItem(LEGACY);if(old&&!localStorage.getItem(KEY)){localStorage.setItem(KEY,old);localStorage.removeItem(LEGACY)}}catch(e){}}
 S=load();tLoad();
 try{const ph=sessionStorage.getItem('hubPendingSync');if(ph){sessionStorage.removeItem('hubPendingSync');history.replaceState(null,'',location.pathname+location.search+ph)}}catch(e){}
 render();hashSync();
 try{const w=sessionStorage.getItem('hubWelcome');if(w){sessionStorage.removeItem('hubWelcome');say('ok',w==='new'?'Account created':'Signed in',w==='new'?'Welcome to Growth Hub. Check your inbox to confirm your email.':(firstName()?'Welcome back, '+firstName()+'.':'Welcome back.'),{key:'welcome'})}}catch(e){}};
let firstRemote=true;
window.hubRemote=raw=>{if(!S)return;
 if(raw==null){if(firstRemote){firstRemote=false;if(window.hubPush)window.hubPush(toDb(S))}return}
 firstRemote=false;const next=fromDb(raw);if(JSON.stringify(next)===JSON.stringify(S))return;
 S=next;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
 const a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName)&&a.value)return;render()};
window.hubSignOut=()=>{try{localStorage.removeItem(KEY);localStorage.removeItem(tKey())}catch(e){}};
window.hubStatus=st=>{const b=document.getElementById('cloudstat');if(!b)return;
 const m={synced:['fa-cloud','Synced'],saving:['fa-arrows-rotate','Saving'],offline:['fa-cloud-bolt','Offline'],error:['fa-triangle-exclamation','Not saved']}[st];
 if(st==='error')say('danger','Not saved','Your changes could not be saved to your account. Check your connection.',{key:'cloud',duration:8000});
 if(!m){b.hidden=true;return}b.hidden=false;b.className='sg-badge '+(st==='synced'?'ok':st==='saving'?'plain':st==='offline'?'warn':'danger');
 b.innerHTML='<i class="fa-solid '+m[0]+'" aria-hidden="true"></i> '+m[1]};
/* safety net: if the sign-in code could not load at all, run in local mode instead of a blank page */
setTimeout(()=>{if(!S&&!window.__cloud){window.hubBoot({uid:'local',local:true});const n=document.getElementById('verifybar');
 if(n){n.hidden=false;n.className='sg-note danger';n.querySelector('div').textContent='Sign-in could not load, so Growth Hub is running in local mode. Reload the page to try again.'}}},2500);

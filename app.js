const storageKey = 'corpo-forte-v1';
const emptyState = () => ({version:1,split:'upper',frequency:3,week:1,cycle:0,day:0,results:null,plan:null,sessions:[],upgrades:[],offers:{},drafts:{}});
function loadState() {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey));
    return saved ? {...saved,plan:withABStages(saved.plan)} : emptyState();
  }
  catch { return emptyState(); }
}
let state = loadState();
const view = document.querySelector('#view');
const number = new Intl.NumberFormat('pt-BR');
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const date = value => new Date(value).toLocaleDateString('pt-BR');
let noticeTimeout;
function notify(message) {
  document.querySelector('#notice').textContent = message;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => document.querySelector('#notice').textContent = '',5500);
}
function commit(next) {
  try {
    localStorage.setItem(storageKey,JSON.stringify(next));
    state = next;
    window.dispatchEvent(new Event('corpo-forte-saved'));
    return true;
  }
  catch { notify('Não foi possível salvar neste dispositivo. Verifique o espaço disponível.'); return false; }
}
function options(items, selected) {
  return items.map(([value,label]) => `<option value="${escape(value)}" ${String(value)===String(selected)?'selected':''}>${escape(label)}</option>`).join('');
}
const frequencies = [1,2,3,4,5,6,7];
function controls() {
  return `<div class="controls">
    <label class="field">Divisão<select id="split">${options(Object.entries(splits).map(([id,[label]])=>[id,label]),state.split)}</select></label>
    <label class="field">Sessões por semana<select id="frequency">${options(frequencies.map(n=>[n,n]),state.frequency)}</select></label>
    ${state.plan ? `<label class="field">Semana do ciclo<select id="week">${options(Array.from({length:17},(_,i)=>[i+1,i===16?'17 · Deload':i+1]),state.week)}</select></label>` : ''}
  </div>`;
}
function attachControls() {
  for (const id of ['split','frequency','week']) {
    document.querySelector('#'+id)?.addEventListener('change',event=>{
      const next = {...state,day:0};
      const value = event.target.value;
      if (id==='split') next.split=value;
      else next[id]=Number(value);
      if (commit(next)) render();
    });
  }
}
function startLink() {
  return '<a class="button primary" href="#teste">Abrir teste físico</a>';
}
function renderTest() {
  view.innerHTML = `<h1>Teste físico</h1>
    <p>Registre seu máximo com técnica limpa. Use zero se você tentou e não conseguiu uma repetição ou sustentação. Nos movimentos de um lado só, o plano parte do menor resultado.</p>
    ${state.plan ? '<p>Gerar um novo plano inicia outro ciclo. Seus treinos concluídos continuam no histórico.</p>' : ''}
    <form id="assessment"><div class="grid">${tests.map(([id,label,fields],i)=>`<fieldset><legend>${i+1}. ${label}</legend>
      <div class="stack">${fields.map((field,j)=>`<label class="field">${field}<input name="${id}-${j}" type="number" inputmode="numeric" required min="0" max="999" step="1"></label>`).join('')}</div>
    </fieldset>`).join('')}</div><button class="primary">Gerar plano de 17 semanas</button></form>`;
  document.querySelector('#assessment').onsubmit = event => {
    event.preventDefault();
    if (state.plan && !confirm('Iniciar um novo ciclo com estes resultados?')) return;
    const form = new FormData(event.currentTarget);
    const results = Object.fromEntries(tests.map(([id,,fields])=>[id,fields.map((_,i)=>Number(form.get(id+'-'+i)))]));
    if (commit({...state,results,plan:initialPlan(results),cycle:state.cycle+1,week:1,day:0,drafts:{},offers:{}})) location.hash='treino';
  };
}
const blocks = [
  ['warm','Aquecimento','Polichinelos ou marcha rápida · 3–5 min'],
  ['mobility','Mobilidade','Mobilize punhos, ombros, quadril e tornozelos · 3–5 min'],
  ['drills','Drills','Dead Bug · 2 × 6 por lado com controle'],
  ['cool','Alongamento','Pike Stretch e abertura de ombros em amplitude confortável']
];
function block([id,label,detail], draft) {
  return `<div class="card"><label><input type="checkbox" name="${id}" ${draft[id]?'checked':''}> <strong>${label}</strong></label><p>${detail}</p></div>`;
}
function workoutKey(week=state.week,day=state.day) {
  return [state.cycle,week,state.split,state.frequency,day].join(':');
}
function completedWorkout(week,day) {
  return state.sessions.find(session=>session.key===workoutKey(week,day));
}
function exerciseCard(ex,draft,index) {
  const sides = ex.unilateral ? [' direita',' esquerda'] : [''];
  return `<fieldset><legend>${ex.label?(index+1)+'. '+ex.label:ex.name}</legend>${ex.label?`<h3>${ex.name}</h3>`:''}<p>${ex.group} · ${ex.sets} × ${ex.target} ${ex.unit}${ex.unilateral?' por lado':''}${ex.unit==='reps'?' · '+ex.rir+' RIR':''}</p>
  ${ex.rest?`<button type="button" data-rest="${ex.rest}">Descanso · ${ex.rest} s</button>`:''}
  <div class="grid">${Array.from({length:ex.sets},(_,i)=>sides.map((side,j)=>{
    const name = ex.id+'-'+i+'-'+j;
    return `<label class="field">Série ${i+1}${side}<input type="number" name="${name}" min="0" max="999" step="1" inputmode="numeric" value="${escape(draft[name])}" required></label>`;
  }).join('')).join('')}</div>
  ${ex.unit==='reps'?`<div class="controls"><label class="field">RIR na série mais exigente<select name="${ex.id}-rir">${options([['','Selecionar'],[0,0],[1,1],[2,2],[3,3],[4,'4 ou mais']],draft[ex.id+'-rir']??'')}</select></label><label class="field">Carga externa (kg)<input name="${ex.id}-load" type="number" min="0" max="999" step="0.1" inputmode="decimal" value="${escape(draft[ex.id+'-load'])}"></label></div>`:''}
  <label><input type="checkbox" name="${ex.id}-clean" ${draft[ex.id+'-clean']?'checked':''}> Técnica limpa em todas as séries</label></fieldset>`;
}
function offersMarkup() {
  const offers = Object.entries(state.offers).filter(([id,level])=>state.plan[id].level + 1 === level);
  if (!offers.length) return '';
  return `<section class="card"><h2>Progressões desbloqueadas</h2><div class="actions">${offers.map(([id,level])=>`<button class="primary" data-upgrade="${id}">Avançar para ${tracks[id][2][level]}</button>`).join('')}</div></section>`;
}
function bindOffers() {
  view.querySelectorAll('[data-upgrade]').forEach(button=>button.onclick=()=>{
    const id=button.dataset.upgrade;
    const level=state.offers[id];
    const offers={...state.offers};
    delete offers[id];
    const next={...state,offers,plan:{...state.plan,[id]:{level,since:state.week}},upgrades:[...state.upgrades,{id,level,date:new Date().toISOString(),week:state.week}]};
    // Discard only fields from the exercise whose variation changed.
    next.drafts=Object.fromEntries(Object.entries(state.drafts).map(([key,draft])=>[key,Object.fromEntries(Object.entries(draft).filter(([field])=>!field.startsWith(id+'-')))]));
    if (commit(next)) {render();notify('Nova variação aplicada ao plano.');}
  });
}
function renderWorkout() {
  if (!state.plan) {view.innerHTML=`<h1>Treino</h1><p>Faça a avaliação para gerar seu plano.</p>${startLink()}`;return;}
  const days=workoutDays(state.split,state.frequency,state.week);
  const [plannedTitle]=days[state.day];
  const exercises=sessionExercises(days[state.day],state.plan,state.week,state.day);
  const key=workoutKey();
  const draft=state.drafts[key]||{};
  const completed=completedWorkout(state.week,state.day);
  const title=completed?.title??plannedTitle;
  view.innerHTML=`<h1>Treino</h1>${controls()}${offersMarkup()}
    <label class="field">Sessão<select id="day">${options(days.map(([name],i)=>[i,(i+1)+' · '+(completedWorkout(state.week,i)?.title??name)]),state.day)}</select></label>
    <div class="stack"><h2>${title}</h2><p>Semana ${state.week} · Referência de volume da planilha: ${cycleVolume[state.week-1][state.day%2]}%</p>
    ${completed?`<div class="card"><p>Sessão concluída em ${date(completed.date)}. Os resultados estão no dashboard.</p></div>`:`
    <form id="workout" class="stack">
      ${blocks.slice(0,3).map(item=>block(item,draft)).join('')}
      <h2>Skills</h2>${exercises.filter(ex=>['frog','front','lever'].includes(ex.id)).map(ex=>exerciseCard(ex,draft)).join('')}
      <h2>${plannedTitle==='Upper'?'Puxar e empurrar':plannedTitle==='Lower + Core'?'Inferiores e core':'Força e core'}</h2>${exercises.filter(ex=>!['frog','front','lever'].includes(ex.id)).map((ex,index)=>exerciseCard(ex,draft,index)).join('')}
      ${block(blocks[3],draft)}<button class="primary">Concluir treino</button>
    </form>`}</div>`;
  attachControls();
  bindOffers();
  document.querySelector('#day').onchange=event=>{if(commit({...state,day:Number(event.target.value)}))render();};
  const form=document.querySelector('#workout');
  if (!form) return;
  form.querySelectorAll('[data-rest]').forEach(button=>button.onclick=()=>activateTimer(Number(button.dataset.rest)));
  form.oninput=()=>{
    const fields=Object.fromEntries(new FormData(form));
    commit({...state,drafts:{...state.drafts,[key]:fields}});
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const fields=new FormData(form);
    const records=exercises.map(ex=>({...ex,
      values:Array.from({length:ex.sets},(_,i)=>Array.from({length:ex.unilateral?2:1},(_,j)=>Number(fields.get(ex.id+'-'+i+'-'+j)))),
      clean:fields.has(ex.id+'-clean'),rir:fields.get(ex.id+'-rir') ? Number(fields.get(ex.id+'-rir')) : null,
      load:fields.get(ex.id+'-load') ? Number(fields.get(ex.id+'-load')) : 0
    }));
    const offers={...state.offers};
    records.filter(ex=>unlock(ex,state.week)).forEach(ex=>offers[ex.id]=ex.level+1);
    const drafts={...state.drafts};
    delete drafts[key];
    const session={key,cycle:state.cycle,week:state.week,title,date:new Date().toISOString(),records,checklist:blocks.filter(([id])=>fields.has(id)).map(([id])=>id)};
    if (commit({...state,offers,drafts,sessions:[...state.sessions,session]})) {
      render();
      notify('Treino salvo.');
    }
  };
}
function chart(id) {
  const unit=tracks[id][1];
  const weekly=Array.from({length:17},()=>null);
  state.sessions.filter(s=>s.cycle===state.cycle).forEach(s=>{
    const records=s.records.filter(ex=>ex.id===id);
    if (records.length) weekly[s.week-1]=(weekly[s.week-1]||0)+records.reduce((sum,ex)=>sum+ex.values.flat().reduce((a,b)=>a+b,0),0);
  });
  const max=Math.max(1,...weekly);
  const points=weekly.flatMap((value,i)=>value===null?[]:[{x:36+i*34,y:137-value/max*108,value,week:i+1}]);
  if (!points.length) return '<p>Registre um treino deste padrão para ver a evolução.</p>';
  return `<svg class="chart" viewBox="0 0 610 175" role="img" aria-label="Volume semanal em ${unit}">
    <path d="M36 22V137H580" fill="none" stroke="#64786a"/>
    <polyline points="${points.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#d5fa72" stroke-width="3"/>
    ${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4" fill="#d5fa72"><title>Semana ${p.week}: ${p.value} ${unit}</title></circle>`).join('')}
    ${[1,5,9,13,17].map(w=>`<text x="${36+(w-1)*34}" y="158" text-anchor="middle" fill="#bac9c0" font-size="12">S${w}</text>`).join('')}
    </svg><p>${points.map(p=>`S${p.week} · ${number.format(p.value)} ${unit}`).join(' / ')}</p>`;
}
let chartTrack='push';
function cycleOverview() {
  return `<details class="card"><summary>Ver planejamento das 17 semanas</summary>
    <p>As metas projetadas são recalculadas quando você aceita uma progressão.</p>
    <div class="scroll"><table><thead><tr><th>Semana</th><th>Fase</th><th>Sessões e metas</th></tr></thead><tbody>
    ${cycleVolume.map((_,i)=>{
      const week=i+1;
      const days=workoutDays(state.split,state.frequency,week);
      return `<tr><td>${week}</td><td>${phases[Math.floor(i/4)]}</td><td>${days.map((day,j)=>{
        const completed=completedWorkout(week,j);
        const exercises=completed?.records ?? sessionExercises(day,state.plan,week,j);
        return `<details><summary>${escape(completed?.title??day[0])}${completed?' · concluído':''}</summary><ul>${exercises.map(ex=>`<li>${ex.label?escape(ex.label)+' · ':''}${escape(ex.name)} · ${ex.sets} × ${ex.target} ${ex.unit}${ex.unilateral?' por lado':''}</li>`).join('')}</ul></details>`;
      }).join('')}</td></tr>`;
    }).join('')}</tbody></table></div></details>`;
}
function renderDashboard() {
  if (!state.plan) {
    view.innerHTML=`<section class="hero"><p class="tag">Plano de calistenia · 17 semanas</p><h1>Seu próximo<br>treino começa aqui.</h1><p>Faça a avaliação para receber suas variações de treino e acompanhe a evolução até o deload.</p>${startLink()}</section>${controls()}`;
    attachControls();return;
  }
  const current=state.sessions.filter(s=>s.cycle===state.cycle);
  const weekly=current.filter(s=>s.week===state.week);
  const reps=current.flatMap(s=>s.records).filter(r=>r.unit==='reps').reduce((sum,r)=>sum+r.values.flat().reduce((a,b)=>a+b,0),0);
  const prs=new Map();
  for (const session of state.sessions) for (const record of session.records) {
    const peak=Math.max(...record.values.map(set=>Math.min(...set)));
    const key=record.id+':'+record.level;
    if (!prs.has(key) || peak>prs.get(key).peak) prs.set(key,{...record,peak});
  }
  const history=[...state.sessions].reverse();
  view.innerHTML=`<section class="hero"><p class="tag">Ciclo ${state.cycle} · ${phases[Math.floor((state.week-1)/4)]}</p>
    <h1>Dashboard</h1><p>Semana ${state.week} de 17</p><progress value="${state.week}" max="17" aria-label="Semana do ciclo"></progress>
    <p>${state.week===17?'Recuperação · duas séries por exercício e 3–4 RIR nos movimentos dinâmicos.':'Acompanhe as sessões e os recordes do seu ciclo.'}</p>
    <div class="actions"><a class="button primary" href="#treino">Abrir treino</a>${state.week<17?`<button id="next">Ir para semana ${state.week+1}</button>`:weekly.length>=state.frequency?'<a class="button" href="#teste">Novo teste · semana 18</a>':''}</div>
    </section>${controls()}${offersMarkup()}
    <div class="grid"><article class="card"><strong class="metric">${current.length}</strong><p>Treinos no ciclo</p></article><article class="card"><strong class="metric">${weekly.length}</strong><p>Treinos nesta semana · meta ${state.frequency}</p></article><article class="card"><strong class="metric">${number.format(reps)}</strong><p>Repetições no ciclo</p></article></div>
    <section class="card"><h2>Volume semanal</h2><label class="field">Padrão de movimento<select id="track">${options(Object.entries(tracks).map(([id,[group]])=>[id,group]),chartTrack)}</select></label><div id="plot">${chart(chartTrack)}</div></section>
    <div class="grid"><section class="card"><h2>Recordes por variação</h2>${prs.size?`<ul>${[...prs.values()].map(r=>`<li>${escape(r.name)} · ${r.peak} ${escape(r.unit)}${r.unilateral?' por lado':''}</li>`).join('')}</ul>`:'<p>Os recordes aparecem após o primeiro treino.</p>'}</section>
    <section class="card"><h2>Progressões aceitas</h2>${state.upgrades.length?`<ul>${[...state.upgrades].reverse().map(u=>`<li>${date(u.date)} · ${tracks[u.id][2][u.level]}</li>`).join('')}</ul>`:'<p>Nenhuma progressão aceita.</p>'}</section></div>
    <section class="card"><h2>Histórico</h2>${history.length?`<div class="stack">${history.map(s=>`<details><summary>${date(s.date)} · Ciclo ${s.cycle}, semana ${s.week} · ${escape(s.title)}</summary><ul>${s.records.map(r=>`<li>${escape(r.name)} · ${r.values.map(set=>set.join('/')).join(' + ')} ${escape(r.unit)}${r.load?' · '+r.load+' kg':''}</li>`).join('')}</ul></details>`).join('')}</div>`:'<p>Nenhum treino registrado.</p>'}</section><div class="stack">${cycleOverview()}</div>`;
  attachControls();bindOffers();
  document.querySelector('#next')?.addEventListener('click',()=>{if(commit({...state,week:state.week+1,day:0}))render();});
  document.querySelector('#track').onchange=event=>{chartTrack=event.target.value;document.querySelector('#plot').innerHTML=chart(chartTrack);};
}
function renderTree() {
  const asymmetries=state.results ? [['Afundo reverso',state.results.lunge,'reps'],['Ponte unilateral',state.results.bridge,'reps'],['Prancha lateral',state.results.core.slice(1),'s']] : [];
  view.innerHTML=`<h1>Progressões</h1><p>Trilhas por padrão de movimento. Complete três séries limpas de 15 repetições com 1–3 RIR ou três sustentações limpas de 30 s para liberar o próximo nível.</p>
  ${state.plan?offersMarkup():startLink()}
  ${asymmetries.length?`<div class="card"><h2>Direita e esquerda no teste</h2><ul>${asymmetries.map(([name,[r,l],unit])=>`<li>${name} · ${r} / ${l} ${unit} · diferença de ${Math.abs(r-l)} ${unit}</li>`).join('')}</ul></div>`:''}
  <div class="grid">${Object.entries(tracks).map(([id,[group,,levels]])=>`<article class="card"><h2>${group}</h2><ol>${levels.map((level,i)=>`<li class="${state.plan?.[id].level===i?'tag':''}">${level}${state.plan?.[id].level===i?' · Atual':''}</li>`).join('')}</ol></article>`).join('')}</div>`;
  bindOffers();
}
const routes={dashboard:renderDashboard,teste:renderTest,treino:renderWorkout,progressoes:renderTree};
function render() {
  const hash=location.hash.slice(1);
  const route=Object.hasOwn(routes,hash)?hash:'dashboard';
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.hash==='#'+route) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  document.querySelector('#timer').hidden=route!=='treino'||!state.plan;
  if (route!=='treino' && timerScreen.open) timerScreen.close();
  routes[route]();
}
const timerScreen=document.querySelector('#timer-screen');
const timerTitle=document.querySelector('#timer-title');
const timerStatus=document.querySelector('#timer-status');
const clock=document.querySelector('#clock');
const compactClock=document.querySelector('#expand-timer');
const toggleTimer=document.querySelector('#pause');
const fullscreenTimer=document.querySelector('#fullscreen-timer');
const beepVolume=document.querySelector('#beep-volume');
const beepVolumeLabel=document.querySelector('#beep-volume-label');
const beepVolumeKey='corpo-forte-beep-volume';
let duration=0, elapsed=0, started=null, audio, audioOutput, tones=[], audioRevision=0;
try {
  const saved=localStorage.getItem(beepVolumeKey);
  if (saved!==null && /^\d{1,3}$/.test(saved)) beepVolume.value=clamp(Number(saved),0,100);
} catch {}
function updateBeepVolume() {
  beepVolumeLabel.textContent=beepVolume.value+'%';
  if (audioOutput) audioOutput.gain.setTargetAtTime(Number(beepVolume.value)/100,audio.currentTime,.015);
}
beepVolume.oninput=()=>{
  updateBeepVolume();
  try { localStorage.setItem(beepVolumeKey,beepVolume.value); } catch {}
};
updateBeepVolume();

function stopTones() {
  audioRevision++;
  for (const tone of tones) tone.stop();
  tones=[];
}
function scheduleTones() {
  stopTones();
  const Audio=window.AudioContext||window.webkitAudioContext;
  if (!duration||!Audio) return;
  const revision=audioRevision;
  try {
    if (!audio) {
      audio=new Audio();
      audioOutput=audio.createGain();
      audioOutput.gain.value=Number(beepVolume.value)/100;
      audioOutput.connect(audio.destination);
    }
    const ready=audio.state==='running'?Promise.resolve():audio.resume();
    ready.then(()=>{
      if (revision!==audioRevision||started===null) return;
      const remaining=(duration*1000-elapsed-(Date.now()-started))/1000;
      const cues=[[-3,740],[-2,740],[-1,740],[0,960],[.23,1160],[.46,1380]];
      for (const [offset,frequency] of cues) {
        const delay=remaining+offset;
        if (delay<0) continue;
        const at=audio.currentTime+delay;
        const tone=audio.createOscillator();
        const volume=audio.createGain();
        const final=offset>=0;
        const length=final ? .19 : .10;
        const peak=final ? .58 : .22;
        tone.type=final?'triangle':'sine';
        tone.frequency.value=frequency;
        volume.gain.setValueAtTime(.001,at);
        volume.gain.exponentialRampToValueAtTime(peak,at+.012);
        volume.gain.setValueAtTime(peak,at+length-.04);
        volume.gain.exponentialRampToValueAtTime(.001,at+length);
        tone.connect(volume).connect(audioOutput);
        tones.push(tone);
        tone.onended=()=>{
          tones=tones.filter(active=>active!==tone);
          tone.disconnect();
          volume.disconnect();
        };
        tone.start(at);
        tone.stop(at+length+.01);
      }
    }).catch(()=>{});
  } catch {
    // The visual timer remains available if the device blocks audio.
  }
}
function timeDisplay() {
  const seconds=Math.floor((elapsed+(started===null?0:Date.now()-started))/1000);
  const remaining=duration?Math.max(0,duration-seconds):seconds;
  const text=[Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
  if (clock.textContent!==text) clock.textContent=text;
  if (compactClock.textContent!==text) compactClock.textContent=text;
  if (duration && remaining===0 && started!==null) {
    started=null;
    elapsed=duration*1000;
    timerStatus.textContent='Descanso concluído';
    toggleTimer.textContent='Reiniciar';
    if (timerScreen.open) timerScreen.close();
    notify('Descanso concluído.');
  }
}
function openTimer() {
  if (!timerScreen.open) timerScreen.showModal();
}
function startTimer() {
  started=Date.now();
  timerStatus.textContent='';
  toggleTimer.textContent='Pausar';
  scheduleTones();
  timeDisplay();
}
function activateTimer(seconds) {
  duration=seconds;
  elapsed=0;
  timerTitle.textContent=duration?'Descanso':'Cronômetro';
  openTimer();
  startTimer();
}
document.querySelectorAll('[data-time]').forEach(button=>button.onclick=()=>activateTimer(Number(button.dataset.time)));
compactClock.onclick=openTimer;
document.querySelector('#minimize-timer').onclick=()=>timerScreen.close();
toggleTimer.onclick=()=>{
  if (started===null) {
    if(duration && elapsed>=duration*1000) elapsed=0;
    startTimer();
  } else {
    elapsed+=Date.now()-started;
    started=null;
    stopTones();
    timerStatus.textContent='Pausado';
    toggleTimer.textContent='Retomar';
    timeDisplay();
  }
};
document.querySelector('#reset').onclick=()=>{
  started=null;
  elapsed=0;
  stopTones();
  timerStatus.textContent='';
  toggleTimer.textContent='Iniciar';
  timeDisplay();
};
if (document.fullscreenEnabled && timerScreen.requestFullscreen) {
  fullscreenTimer.hidden=false;
  fullscreenTimer.onclick=async()=>{
    try {
      if (document.fullscreenElement===timerScreen) await document.exitFullscreen();
      else await timerScreen.requestFullscreen();
    } catch { timerStatus.textContent='Tela cheia indisponível neste navegador.'; }
  };
  timerScreen.addEventListener('close',()=>{
    if (document.fullscreenElement===timerScreen) document.exitFullscreen().catch(()=>{});
  });
  document.addEventListener('fullscreenchange',()=>{
    fullscreenTimer.textContent=document.fullscreenElement===timerScreen?'Sair da tela cheia':'Tela cheia';
  });
}
setInterval(timeDisplay,100);
document.querySelector('#export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='corpo-forte-backup.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
const isObject=value=>!!value && typeof value==='object' && !Array.isArray(value);
const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const score=value=>integer(value,0,999);
const validDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
function validBackup(value) {
  if (!isObject(value)||value.version!==1||!Object.hasOwn(splits,value.split)||!frequencies.includes(value.frequency)||
    !integer(value.week,1,17)||!integer(value.cycle,0,Number.MAX_SAFE_INTEGER)||!integer(value.day,0,value.frequency-1)||
    !Array.isArray(value.sessions)||!Array.isArray(value.upgrades)||!isObject(value.drafts)||!isObject(value.offers)) return false;
  const validLevel=(id,level)=>Object.hasOwn(tracks,id)&&integer(level,0,tracks[id][2].length-1);
  if (value.plan===null ? value.results!==null || value.cycle!==0 : !isObject(value.plan)||!isObject(value.results)||!value.cycle||
    !Object.keys(tracks).every(id=>{const s=value.plan[id];return isObject(s)&&validLevel(id,s.level)&&integer(s.since,1,17)&&(s.baseline==null||score(s.baseline));})||
    !tests.every(([id,,fields])=>Array.isArray(value.results[id])&&value.results[id].length===fields.length&&value.results[id].every(score))) return false;
  return Object.entries(value.offers).every(([id,level])=>value.plan&&validLevel(id,level))&&
    Object.values(value.drafts).every(fields=>isObject(fields)&&Object.values(fields).every(field=>typeof field==='string'))&&
    value.upgrades.every(u=>isObject(u)&&validLevel(u.id,u.level)&&validDate(u.date))&&
    value.sessions.every(s=>isObject(s)&&typeof s.key==='string'&&typeof s.title==='string'&&validDate(s.date)&&integer(s.week,1,17)&&integer(s.cycle,1,value.cycle)&&
      Array.isArray(s.records)&&s.records.every(r=>isObject(r)&&validLevel(r.id,r.level)&&typeof r.name==='string'&&r.unit===tracks[r.id][1]&&
        Number.isFinite(r.load)&&r.load>=0&&integer(r.sets,2,3)&&score(r.target)&&Array.isArray(r.values)&&r.values.length===r.sets&&
        r.values.every(set=>Array.isArray(set)&&set.length>=1&&set.length<=2&&set.every(score))));
}
document.querySelector('#import').onchange=async event=>{
  try {
    const file=event.target.files[0];
    if(!file)return;
    let imported=JSON.parse(await file.text());
    if (isObject(imported)&&isObject(imported.plan)&&['row','push','squat','lunge'].every(id=>isObject(imported.plan[id]))) {
      imported={...imported,plan:withABStages(imported.plan)};
    }
    if(!validBackup(imported))throw new Error('Backup inválido.');
    if(confirm('Substituir os dados deste dispositivo pelo conteúdo do backup?')&&commit(imported)) {render();notify('Backup importado.');}
  } catch {notify('Arquivo inválido. Selecione um backup exportado pelo Corpo Forte.');}
  finally {event.target.value='';}
};
window.addEventListener('hashchange',render);
render();
if ('serviceWorker' in navigator && location.protocol!=='file:') {
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    document.querySelector('#offline').textContent='Disponível offline · dados neste dispositivo';
  }).catch(()=>{ document.querySelector('#offline').textContent='Cache offline indisponível'; });
}

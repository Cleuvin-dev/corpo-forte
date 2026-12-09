/* Rotinas pessoais: armazenadas junto com os treinos e o backup JSON. */
function safeText(value){ return String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function routineId(){ return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function getActiveRoutine(){ return (DATA.routines || []).find(r=>r.id===DATA.activeRoutine); }
function routineControls(){
  return `<div class="card"><label for="routineChoice">Seu plano de treino</label><select id="routineChoice" onchange="chooseRoutine(this.value)"><option value="">Treinos A / B com progressão</option>${(DATA.routines||[]).map(r=>`<option value="${safeText(r.id)}" ${r.id===DATA.activeRoutine?'selected':''}>${safeText(r.name)}</option>`).join('')}</select><button class="btn-secondary" onclick="openRoutineEditor()">Criar minha rotina</button><button class="btn-secondary" onclick="useExampleRoutine()">Usar rotina Push / Pull / Legs + corrida</button>${getActiveRoutine()?'<button class="btn-outline" onclick="openRoutineEditor(true)">Editar esta rotina</button>':''}</div>`;
}
function chooseRoutine(id){ dashboardScope=null; DATA.activeRoutine=id; saveData(DATA); renderTreino(); }
function workoutOptions(routine){
  return routine.days.flatMap((day,i)=>[...(day.deleted?[]:[{key:'day:'+i,workout:day}]),...(day.extraWorkouts||[]).map((workout,j)=>({key:'extra:'+i+':'+j,workout})).filter(o=>!o.workout.deleted)]);
}
function selectedWorkout(routine){
  const key=(routine.workoutChoices||{})[DATA.selectedDay];
  return workoutOptions(routine).find(option=>option.key===key);
}
function chooseWorkout(key){
  dashboardScope=null;
  const routine=getActiveRoutine();
  routine.workoutChoices=routine.workoutChoices||{};
  routine.workoutChoices[DATA.selectedDay]=key;saveData(DATA);renderTreino();
}
function workoutPicker(routine){
  const selected=selectedWorkout(routine);
  return `<div class="card"><label for="workoutChoice">Qual treino fazer em ${DIAS_SEMANA[DATA.selectedDay]}?</label><select id="workoutChoice" onchange="chooseWorkout(this.value)"><option value="">Escolha o treino do dia</option>${workoutOptions(routine).map(({key,workout})=>`<option value="${key}" ${selected?.key===key?'selected':''}>${safeText(workout.name)}</option>`).join('')}</select><button class="btn-outline" aria-label="Adicionar treino ao dia selecionado" onclick="openDayWorkoutAdder()"><span style="font-size:22px">+</span> Adicionar treino a ${DIAS_SEMANA[DATA.selectedDay]}</button><div id="dayWorkoutAdder"></div></div>`;
}
function openDayWorkoutAdder(){
  const routine=getActiveRoutine();
  document.getElementById('dayWorkoutAdder').innerHTML=`<label for="addWorkoutChoice">Adicionar um treino existente</label><select id="addWorkoutChoice">${workoutOptions(routine).map(({key,workout})=>`<option value="${key}">${safeText(workout.name)}</option>`).join('')}</select><button class="btn-secondary" onclick="addExistingDayWorkout()">Adicionar ao dia selecionado</button><button class="btn-secondary" onclick="createDayWorkout()">+ Criar um treino novo para este dia</button>`;
}
function addExistingDayWorkout(){
  const routine=getActiveRoutine();
  const source=workoutOptions(routine).find(option=>option.key===document.getElementById('addWorkoutChoice').value);
  if(!source)return;
  const workout=JSON.parse(JSON.stringify(source.workout));delete workout.extraWorkouts;
  workout.exercises.forEach(ex=>ex.id=routineId());
  const day=routine.days[DATA.selectedDay];day.extraWorkouts=day.extraWorkouts||[];
  day.extraWorkouts.push(workout);
  chooseWorkout('extra:'+DATA.selectedDay+':'+(day.extraWorkouts.length-1));
}
function createDayWorkout(){
  if(openRoutineEditor(true)===false)return;
  const day=routineDraft.days[routineEditorDay];day.extraWorkouts=day.extraWorkouts||[];
  day.extraWorkouts.push({name:'Novo treino',kind:'strength',notes:'',exercises:[]});
  routineEditorExtra=day.extraWorkouts.length-1;renderRoutineEditor();
}
function exampleRoutine(){
  const ex=(name,sets,target,rest,group='custom',unit='reps',restLabel='')=>({id:routineId(),name,sets,target,rest,group,unit,restLabel});
  return {id:routineId(),name:'Push / Pull / Legs + corrida',days:[
    {name:'Descanso',kind:'recovery',notes:'Dia livre para descanso.',exercises:[]},
    {name:'Push + Abdômen',kind:'strength',notes:'',exercises:[ex('Flexão tradicional',3,'8–10',90,'push'),ex('Flexão inclinada',2,'10–15',75,'push','reps','60–75s'),ex('Pike Push-up',3,'6–10',90,'push'),ex('Diamond Push-up',2,'6–10',90,'push','reps','75–90s'),ex('Flexão declinada',2,'6–8',90,'push'),ex('Reverse Crunch',3,'10–15',45,'core'),ex('Dead Bug',3,'8/lado',45,'core','reps','30–45s'),ex('Prancha',3,'30–40s',45,'plank','seconds')]},
    {name:'Pull',kind:'strength',notes:'',exercises:[ex('Barra australiana pronada',3,'10–12',90,'pull_A_pronada'),ex('Barra australiana supinada',3,'10–12',90,'pull_A_supinada'),ex('Negativa de barra fixa',3,'3',120,'pull_A_pronada','reps','90–120s'),ex('Isometria na barra',3,'10–15s',90,'pull_A_pronada','seconds'),ex('Barra australiana difícil',2,'8–10',90,'pull_A_pronada'),ex('Hanging Knee Raise',3,'8–12',60,'core')]},
    {name:'Legs + Core',kind:'strength',notes:'',exercises:[ex('Agachamento',3,'12–15',90,'squat'),ex('Bulgarian Split Squat',3,'8/lado',90,'unilateral'),ex('Glute Bridge',3,'12–15',75,'squat','reps','60–75s'),ex('Good Morning',2,'12–15',60,'squat'),ex('Panturrilha em pé',3,'15–20',60,'calf','reps','45–60s'),ex('Prancha lateral',3,'20–30s/lado',45,'plank','seconds','30–45s'),ex('Dead Bug',2,'8/lado',45,'core','reps','30–45s')]},
    {name:'Recuperação',kind:'recovery',notes:'Descanso. Caminhada leve de 20–30 min e mobilidade/alongamento de 5–10 min são opcionais.',exercises:[ex('Caminhada leve (opcional)',1,'20–30 min',0,'custom','minutes'),ex('Mobilidade/alongamento (opcional)',1,'5–10 min',0,'custom','minutes')]},
    {name:'Upper Body',kind:'strength',notes:'',exercises:[ex('Barra assistida com elástico',3,'5–8',120,'pull_A_pronada'),ex('Flexão',3,'8–12',90,'push'),ex('Barra australiana',3,'10–15',90,'pull_A_pronada'),ex('Pike Push-up',3,'6–10',90,'push'),ex('Paralelas',3,'3–5',120,'push'),ex('Face Pull com elástico',3,'12–15',90,'pull_A_pronada','reps','60–90s'),ex('Hanging Knee Raise',2,'8–12',60,'core')]},
    {name:'Corrida',kind:'cardio',notes:'Ritmo confortável/conversacional. Objetivo: não correr até a exaustão.',exercises:[ex('Corrida leve',1,'4 km',0,'custom','km')]}
  ]};
}
function useExampleRoutine(){
  DATA.routines=DATA.routines||[];
  let routine=DATA.routines.find(r=>r.template==='push-pull-legs');
  if(!routine){ routine=exampleRoutine(); routine.template='push-pull-legs'; DATA.routines.push(routine); }
  chooseRoutine(routine.id);
}
const ROUTINE_UNITS={reps:'reps',seconds:'segundos',minutes:'minutos',km:'km'};
function lastExerciseRecord(matches){
  const sessions=[...(DATA.sessions||[])].sort((a,b)=>new Date(b.date)-new Date(a.date));
  for(const session of sessions){const exercise=(session.exercises||[]).find(ex=>matches(ex,session));if(exercise)return {exercise,date:session.date};}
  return null;
}
function previousExerciseText(previous,unit){
  if(!previous)return '';
  const ex=previous.exercise;
  return `<p class="meta">Último registro (${new Date(previous.date).toLocaleDateString('pt-BR')}): ${safeText(ex.reps.join(' / '))} ${safeText(unit)}${ex.loadKg!=null?' • '+safeText(ex.loadKg)+' kg':''}. Ajuste os campos para o treino de hoje.</p>`;
}
function exerciseLoadField(previous,id){
  return `<div class="field"><label for="${id}">Carga utilizada (kg, opcional)</label><input id="${id}" class="loadInput" type="number" min="0" max="100000" step="any" inputmode="decimal" value="${previous?.exercise.loadKg??''}" placeholder="Ex: 10"></div>`;
}
function readExerciseLoad(card){
  const value=card.querySelector('.loadInput')?.value;
  if(value==null || value==='')return null;
  const load=Number(value);return Number.isFinite(load)&&load>=0&&load<=100000?load:NaN;
}
const exerciseOrderDrafts=new Map();
function exerciseOrderKey(){const routine=getActiveRoutine();return routine?JSON.stringify([routine.id,DATA.selectedDay,selectedWorkout(routine)?.key]):'';}
function captureWorkoutEntries(day){
  const entries={};
  document.querySelectorAll('[data-custom]').forEach(card=>{
    const ex=day.exercises[Number(card.dataset.custom)];if(!ex)return;
    entries[ex.id]={values:Array.from(card.querySelectorAll('.setInput'),input=>input.value),load:card.querySelector('.loadInput')?.value??'',done:card.querySelector('.exerciseDone').checked};
  });
  return {entries,notes:document.getElementById('sessionNotes')?.value||''};
}
function changeWorkoutExercise(index,action){
  const selected=selectedWorkout(getActiveRoutine());if(!selected)return;
  const key=exerciseOrderKey();let draft=exerciseOrderDrafts.get(key);
  const current=draft?.workout||selected.workout;
  if(!current.exercises[index])return;
  const session=captureWorkoutEntries(current);
  if(!draft)draft={workout:JSON.parse(JSON.stringify(current))};
  draft.session={...session,entries:{...(draft.session?.entries||{}),...session.entries}};
  const list=draft.workout.exercises;
  if(action==='remove')list.splice(index,1);
  else {const next=index+action;if(next<0||next>=list.length)return;[list[index],list[next]]=[list[next],list[index]];}
  exerciseOrderDrafts.set(key,draft);renderCustomWorkout();
}
function saveWorkoutExerciseOrder(){
  const key=exerciseOrderKey(),draft=exerciseOrderDrafts.get(key);if(!draft)return;
  const selected=selectedWorkout(getActiveRoutine());
  const session=captureWorkoutEntries(draft.workout);
  selected.workout.exercises=JSON.parse(JSON.stringify(draft.workout.exercises));
  saveData(DATA);exerciseOrderDrafts.delete(key);renderCustomWorkout();restoreWorkoutEntries(selected.workout,session);
  alert('Exercícios e ordem salvos na rotina!');
}
function cancelWorkoutExerciseOrder(){
  const key=exerciseOrderKey(),draft=exerciseOrderDrafts.get(key);if(!draft)return;
  const current=captureWorkoutEntries(draft.workout);
  const session={...current,entries:{...(draft.session?.entries||{}),...current.entries}};
  exerciseOrderDrafts.delete(key);const day=selectedWorkout(getActiveRoutine()).workout;
  renderCustomWorkout();restoreWorkoutEntries(day,session);
}
function restoreWorkoutEntries(day,session){
  document.querySelectorAll('[data-custom]').forEach(card=>{
    const values=session.entries[day.exercises[Number(card.dataset.custom)]?.id];if(!values)return;
    Array.from(card.querySelectorAll('.setInput')).forEach((input,i)=>input.value=values.values[i]||'');
    const load=card.querySelector('.loadInput');if(load)load.value=values.load??'';
    card.querySelector('.exerciseDone').checked=values.done;
  });
  document.getElementById('sessionNotes').value=session.notes;
}
function renderCustomWorkout(){
  const routine=getActiveRoutine(), selected=selectedWorkout(routine), draft=exerciseOrderDrafts.get(exerciseOrderKey()), day=draft?.workout||selected?.workout;
  if(!day){
    document.getElementById('todayInfo').textContent=`${routine.name} • ${DIAS_SEMANA[DATA.selectedDay]} • Escolha seu treino`;
    renderHeaderAlerts();
    document.getElementById('tabTreino').innerHTML=routineControls()+renderDaySelector()+workoutPicker(routine)+'<div class="card"><p>Escolha acima o treino que deseja fazer neste dia.</p></div>';return;
  }
  document.getElementById('todayInfo').textContent=`${routine.name} • ${DIAS_SEMANA[DATA.selectedDay]} • ${day.name}`;
  renderHeaderAlerts();
  let html=routineControls()+renderDaySelector()+workoutPicker(routine)+`<div class="card"><h3>${safeText(day.name)}</h3><p class="meta">${day.kind==='recovery'?'Recuperação • atividades opcionais':day.kind==='cardio'?'Cardio':'Treino de força'}</p><p>${safeText(day.notes)}</p><button class="btn-secondary" onclick="editSelectedWorkout(true)">+ Adicionar exercício a este treino</button><button class="btn-secondary" onclick="editSelectedWorkout()">Editar este treino</button></div>`;
  if(draft)html+=`<div class="card"><p>Você alterou a lista de exercícios. Salve para manter essa configuração na rotina.</p><button class="btn-save" onclick="saveWorkoutExerciseOrder()">Salvar exercícios e ordem</button><button class="btn-secondary" onclick="cancelWorkoutExerciseOrder()">Cancelar alterações</button></div>`;
  day.exercises.forEach((ex,i)=>{
    const previous=lastExerciseRecord((old,session)=>session.routineId===routine.id && old.exerciseId===ex.id && old.unit===ex.unit);
    html+=`<div class="card" data-custom="${i}"><h3>${safeText(ex.name)}</h3><p class="meta">${ex.sets} × ${safeText(ex.target)} • Registro em ${ROUTINE_UNITS[ex.unit]||'reps'}${ex.rest?' • Descanso: '+safeText(ex.restLabel||ex.rest+'s'):''}</p>${previousExerciseText(previous,ROUTINE_UNITS[ex.unit]||'reps')}${day.kind==='strength'?exerciseLoadField(previous,'load-custom-'+i):''}<label><input type="checkbox" class="exerciseDone"> Concluído</label><div class="sets" style="flex-wrap:wrap;margin-top:12px">${Array.from({length:ex.sets},(_,s)=>`<div class="set" style="min-width:60px"><label for="custom-${i}-${s}">Série ${s+1}</label><input id="custom-${i}-${s}" value="${previous?.exercise.reps[s]??''}" class="setInput" type="number" min="0" max="100000" step="any" inputmode="decimal" placeholder="${safeText(ex.target)}"></div>`).join('')}</div>${ex.rest?`<div class="rest-row"><label>Descanso:</label><input class="restInput" type="number" min="1" max="3600" value="${ex.rest}"> s <button class="btn btn-rest" onclick="startRest(this)">Iniciar ⏱</button></div>`:''}</div>`;
  });
  html=html.replace(/(<div class="card" data-custom="(\d+)">)/g,(card,indexTag,index)=>{
    const i=Number(index);
    return card+`<div class="export-row" style="margin-bottom:12px"><button class="btn-secondary" onclick="changeWorkoutExercise(${i},-1)" ${i===0?'disabled':''}>↑ Subir</button><button class="btn-secondary" onclick="changeWorkoutExercise(${i},1)" ${i===day.exercises.length-1?'disabled':''}>↓ Descer</button><button class="btn-secondary" onclick="changeWorkoutExercise(${i},'remove')">Remover</button></div>`;
  });
  html+=`<div class="card"><label for="sessionNotes">Notas da sessão</label><textarea id="sessionNotes" rows="3"></textarea></div><button class="btn-save" onclick="saveCustomWorkout()">${day.kind==='recovery'?'Registrar recuperação':'Salvar treino de hoje'}</button>`;
  document.getElementById('tabTreino').innerHTML=html;
  if(draft?.session)restoreWorkoutEntries(day,draft.session);
}
function saveCustomWorkout(){
  if(exerciseOrderDrafts.has(exerciseOrderKey())){alert('Salve os exercícios e a ordem antes de registrar a sessão.');return;}
  const routine=getActiveRoutine(),selected=selectedWorkout(routine),day=selected?.workout;
  if(!day){alert('Escolha o treino que deseja registrar.');return;}
  const exercises=[];
  for(const card of document.querySelectorAll('[data-custom]')){
    const ex=day.exercises[Number(card.dataset.custom)];
    const inputs=Array.from(card.querySelectorAll('.setInput'));
    if(inputs.some(input=>input.value!=='' && (!Number.isFinite(Number(input.value)) || Number(input.value)<0 || Number(input.value)>100000))){alert('Informe valores válidos e positivos nas séries.');return;}
    const loadKg=readExerciseLoad(card);if(Number.isNaN(loadKg)){alert('Informe uma carga válida em kg.');return;}
    const values=inputs.map(input=>input.value===''?null:Number(input.value));
    if(card.querySelector('.exerciseDone').checked || values.some(v=>v!==null)) exercises.push({group:ex.group,phase:ex.name,reps:values.map(v=>v??0),unit:ex.unit,target:ex.target,completed:card.querySelector('.exerciseDone').checked,exerciseId:ex.id,rest:ex.rest,loadKg});
  }
  if(day.kind!=='recovery' && !exercises.length){alert('Marque um exercício como concluído ou registre uma série.');return;}
  if(!confirm('Deseja salvar este treino? Confirme apenas se os valores correspondem ao que você fez hoje.'))return;
  DATA.sessions.push({date:new Date().toISOString(),treino:routine.name+' — '+day.name,workoutName:day.name,routineId:routine.id,workoutKey:selected.key,weekday:DATA.selectedDay,kind:day.kind,exercises,notes:document.getElementById('sessionNotes').value});
  saveData(DATA);alert('Sessão salva!');renderTreino();
}
let routineDraft=null, routineEditorDay=1, routineEditorExtra=null;
function editorWorkout(){const day=routineDraft.days[routineEditorDay];return routineEditorExtra===null?day:day.extraWorkouts[routineEditorExtra];}
function editSelectedWorkout(addExercise=false){
  if(exerciseOrderDrafts.has(exerciseOrderKey())){alert('Salve ou cancele as alterações na lista de exercícios antes de abrir o editor.');return;}
  const selected=selectedWorkout(getActiveRoutine());if(!selected)return;
  openRoutineEditor(true);const parts=selected.key.split(':');routineEditorDay=Number(parts[1]);routineEditorExtra=parts[0]==='extra'?Number(parts[2]):null;
  if(addExercise)editorWorkout().exercises.push({id:routineId(),name:'',sets:3,target:'8–12',rest:60,unit:'reps',group:'custom'});
  renderRoutineEditor();
}
function openRoutineEditor(edit=false){
  if(exerciseOrderDrafts.has(exerciseOrderKey())){alert('Salve ou cancele as alterações na lista de exercícios antes de abrir o editor.');return false;}
  routineDraft=edit?JSON.parse(JSON.stringify(getActiveRoutine())):{id:routineId(),name:'Minha rotina',days:DIAS_SEMANA.map(()=>({name:'Descanso',kind:'recovery',notes:'',exercises:[]}))};
  routineEditorDay=DATA.selectedDay;routineEditorExtra=null; renderRoutineEditor();
}
function captureRoutineEditor(){
  routineDraft.name=document.getElementById('routineName').value.trim();
  const day=editorWorkout();
  day.name=document.getElementById('routineDayName').value.trim();day.kind=document.getElementById('routineKind').value;day.notes=document.getElementById('routineNotes').value;
  document.querySelectorAll('[data-editor-ex]').forEach(row=>{
    const ex=day.exercises[Number(row.dataset.editorEx)];
    ['name','target','unit','group'].forEach(key=>ex[key]=row.querySelector('[data-field="'+key+'"]').value.trim());
    ['sets','rest'].forEach(key=>ex[key]=Number(row.querySelector('[data-field="'+key+'"]').value));
    if(ex.rest!==ex.originalRest) ex.restLabel='';
  });
}
function editorDay(value){captureRoutineEditor();routineEditorDay=Number(value);routineEditorExtra=null;renderRoutineEditor();}
function editorExtra(value){captureRoutineEditor();routineEditorExtra=value===''?null:Number(value);renderRoutineEditor();}
function copyRoutineDay(){
  captureRoutineEditor();const target=Number(document.getElementById('copyDayChoice').value);
  if(target===routineEditorDay)return;
  if(!confirm('Copiar este treino para '+DIAS_SEMANA[target]+'? O treino desse dia será substituído no editor.'))return;
  const extras=routineDraft.days[target].extraWorkouts;
  routineDraft.days[target]=JSON.parse(JSON.stringify(editorWorkout()));
  delete routineDraft.days[target].extraWorkouts;
  if(extras)routineDraft.days[target].extraWorkouts=extras;
  routineDraft.days[target].exercises.forEach(ex=>ex.id=routineId());
  routineEditorDay=target;routineEditorExtra=null;renderRoutineEditor();
}
function addRoutineExercise(){captureRoutineEditor();editorWorkout().exercises.push({id:routineId(),name:'',sets:3,target:'8–12',rest:60,unit:'reps',group:'custom'});renderRoutineEditor();}
function changeRoutineExercise(index,action){
  captureRoutineEditor();const list=editorWorkout().exercises;
  if(action==='remove') list.splice(index,1);
  else {const next=index+action;if(next>=0&&next<list.length)[list[index],list[next]]=[list[next],list[index]];}
  renderRoutineEditor();
}
function renderRoutineEditor(){
  const day=editorWorkout();
  document.getElementById('todayInfo').textContent='Editor de rotina semanal';
  let html=`<div class="card"><h3>Minha rotina semanal</h3><div class="field"><label for="routineName">Nome da rotina</label><input id="routineName" type="text" maxlength="80" value="${safeText(routineDraft.name)}"></div><label for="editorDayChoice">Dia da semana</label><select id="editorDayChoice" onchange="editorDay(this.value)">${DIAS_SEMANA.map((d,i)=>`<option value="${i}" ${i===routineEditorDay?'selected':''}>${d}</option>`).join('')}</select><div class="field"><label for="routineDayName">Nome do treino neste dia</label><input id="routineDayName" type="text" maxlength="80" value="${safeText(day.name)}"></div><label for="routineKind">Tipo de atividade</label><select id="routineKind">${[['strength','Força'],['cardio','Cardio'],['recovery','Descanso / recuperação']].map(([v,l])=>`<option value="${v}" ${day.kind===v?'selected':''}>${l}</option>`).join('')}</select><label for="routineNotes">Orientações / atividades opcionais</label><textarea id="routineNotes">${safeText(day.notes)}</textarea></div>`;
  html+=`<div class="card"><label for="editorWorkoutChoice">Treino que está editando</label><select id="editorWorkoutChoice" onchange="editorExtra(this.value)"><option value="">Treino principal deste dia</option>${(routineDraft.days[routineEditorDay].extraWorkouts||[]).map((w,i)=>`<option value="${i}" ${routineEditorExtra===i?'selected':''}>${safeText(w.name)}</option>`).join('')}</select></div>`;
  day.exercises.forEach((ex,i)=>{

    ex.originalRest=ex.rest;
    html+=`<div class="card" data-editor-ex="${i}"><h3>Exercício ${i+1}</h3><div class="field"><label>Nome do exercício<input type="text" data-field="name" maxlength="120" value="${safeText(ex.name)}" placeholder="Escolha qualquer exercício"></label></div><div class="field-row"><div class="field"><label>Séries<input data-field="sets" type="number" min="1" max="20" value="${ex.sets}"></label></div><div class="field"><label>Meta por série<input data-field="target" type="text" maxlength="80" value="${safeText(ex.target)}" placeholder="8–12, 8/lado, 30–40s"></label></div></div><label>Unidade do registro<select data-field="unit">${Object.entries(ROUTINE_UNITS).map(([k,v])=>`<option value="${k}" ${ex.unit===k?'selected':''}>${v}</option>`).join('')}</select></label><div class="field"><label>Descanso do cronômetro (segundos; 0 = sem descanso)<input data-field="rest" type="number" min="0" max="3600" value="${ex.rest}"></label></div>${ex.restLabel?`<p class="meta">Faixa sugerida: ${safeText(ex.restLabel)}. Cronômetro usa ${ex.rest}s.</p>`:''}<label>Grupo muscular<select data-field="group"><option value="custom">Outro / cardio</option>${Object.entries(GROUPS).map(([k,g])=>`<option value="${k}" ${ex.group===k?'selected':''}>${safeText(g.label)}</option>`).join('')}</select></label><div class="export-row"><button class="btn-secondary" onclick="changeRoutineExercise(${i},-1)" ${i===0?'disabled':''}>↑ Subir</button><button class="btn-secondary" onclick="changeRoutineExercise(${i},1)" ${i===day.exercises.length-1?'disabled':''}>↓ Descer</button><button class="btn-secondary" onclick="changeRoutineExercise(${i},'remove')">Remover</button></div></div>`;
  });
  html+=`<button class="btn-outline" onclick="addRoutineExercise()">+ Adicionar exercício</button><div class="card"><label for="copyDayChoice">Repetir este treino em outro dia</label><select id="copyDayChoice">${DIAS_SEMANA.map((d,i)=>i!==routineEditorDay?`<option value="${i}">${d}</option>`:'').join('')}</select><button class="btn-secondary" onclick="copyRoutineDay()">Copiar treino para esse dia</button></div><p class="meta">Edite os outros dias pelo seletor acima. As alterações serão guardadas ao salvar a rotina.</p><button class="btn-save" onclick="saveRoutineEditor()">Salvar e usar rotina</button><button class="btn-secondary" onclick="routineDraft=null;renderTreino()">Cancelar</button>`;
  document.getElementById('tabTreino').innerHTML=html;
}
function saveRoutineEditor(){
  captureRoutineEditor();
  if(!routineDraft.name){alert('Informe o nome da rotina.');return;}
  for(let i=0;i<7;i++){
    const workouts=[routineDraft.days[i],...(routineDraft.days[i].extraWorkouts||[])];
    for(let j=0;j<workouts.length;j++){
    const day=workouts[j];
    if(!day.deleted && (!day.name || (day.kind!=='recovery'&&!day.exercises.length) || day.exercises.some(ex=>!ex.name||!ex.target||!Number.isInteger(ex.sets)||ex.sets<1||ex.sets>20||!Number.isInteger(ex.rest)||ex.rest<0||ex.rest>3600))){
      routineEditorDay=i;routineEditorExtra=j===0?null:j-1;renderRoutineEditor();alert('Preencha o nome do dia e dos exercícios, a meta, 1–20 séries e descanso de 0–3600 segundos. Dias de força/cardio precisam de um exercício.');return;
    }
    day.exercises.forEach(ex=>delete ex.originalRest);
    }
  }
  DATA.routines=DATA.routines||[];const index=DATA.routines.findIndex(r=>r.id===routineDraft.id);
  if(index<0)DATA.routines.push(routineDraft);else DATA.routines[index]=routineDraft;
  if(routineEditorExtra!==null){routineDraft.workoutChoices=routineDraft.workoutChoices||{};routineDraft.workoutChoices[DATA.selectedDay]='extra:'+routineEditorDay+':'+routineEditorExtra;}
  DATA.activeRoutine=routineDraft.id;routineDraft=null;saveData(DATA);renderTreino();
}
function exerciseHistoryKey(ex){return JSON.stringify([ex.exerciseId||ex.phase,ex.unit||'reps']);}
function dashboardExerciseOptions(){
  const exercises=new Map();
  dashboardSessions().filter(s=>s.routineId).forEach(s=>s.exercises.forEach(ex=>exercises.set(JSON.stringify([sessionScope(s),exerciseHistoryKey(ex)]),{...ex,scopeLabel:s.treino})));
  return Array.from(exercises,([key,ex])=>`<option value="${safeText('exercise:'+key)}">${safeText(ex.scopeLabel)} / ${safeText(ex.phase)} (${safeText(ROUTINE_UNITS[ex.unit]||'reps')})</option>`).join('')+(dashboardScope===null||dashboardScope==='all'||dashboardScope==='ab'?Object.entries(GROUPS):[]).map(([key,g])=>`<option value="${key}">${safeText(g.label)} — A/B</option>`).join('');
}
function dashboardHistoryPoints(key,rangeDays){
  const cutoff=Date.now()-rangeDays*86400000;
  const custom=key.startsWith('exercise:');
  return dashboardSessions().filter(s=>new Date(s.date).getTime()>=cutoff).flatMap(s=>{
    const matches=s.exercises.filter(ex=>custom?(exerciseHistoryKey(ex)===key.slice(9)||JSON.stringify([sessionScope(s),exerciseHistoryKey(ex)])===key.slice(9)):!s.routineId&&ex.group===key);
    return matches.map(ex=>({date:new Date(s.date),value:Math.max(0,...ex.reps),unit:ex.unit||(GROUPS[ex.group]?.type==='time'?'seconds':'reps')}));
  }).sort((a,b)=>a.date-b.date);
}
function dashboardWorkoutDistribution(){
  const counts=new Map();
  dashboardSessions().forEach(s=>{const name=s.treino||s.workoutName;counts.set(name,(counts.get(name)||0)+1);});
  return Array.from(counts,([label,value],i)=>({label,value,color:DONUT_COLORS[i%DONUT_COLORS.length]}));
}
let dashboardScope=null;
function sessionScope(s){return s.routineId?JSON.stringify([s.routineId,s.workoutKey||s.workoutName||s.treino]):'ab';}
function dashboardCatalog(){
  const items=new Map([['ab','Treinos A/B']]);
  (DATA.routines||[]).forEach(r=>workoutOptions(r).forEach(o=>items.set(JSON.stringify([r.id,o.key]),r.name+' — '+o.workout.name)));
  DATA.sessions.forEach(s=>items.set(sessionScope(s),s.treino||s.workoutName||'Treino'));
  return items;
}
function dashboardSessions(){return dashboardScope===null||dashboardScope==='all'?DATA.sessions:DATA.sessions.filter(s=>sessionScope(s)===dashboardScope);}
function dashboardWeeklyCount(){const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-((start.getDay()+6)%7));return dashboardSessions().filter(s=>s.kind!=='recovery'&&new Date(s.date)>=start).length;}
function dashboardFiltersHTML(){
  const catalog=dashboardCatalog();
  if(dashboardScope===null){const r=getActiveRoutine(),w=r&&selectedWorkout(r);dashboardScope=r&&w?JSON.stringify([r.id,w.key]):DATA.sessions.length?sessionScope(DATA.sessions.at(-1)):'all';}
  if(!catalog.has(dashboardScope)&&dashboardScope!=='all')dashboardScope='all';
  return `<div class="card"><h3>Acompanhar meu treino</h3><label for="dashboardWorkout">Treino em foco</label><select id="dashboardWorkout" onchange="dashboardScope=this.value;renderDashboard()"><option value="all" ${dashboardScope==='all'?'selected':''}>Todos os treinos</option>${Array.from(catalog,([key,name])=>`<option value="${safeText(key)}" ${key===dashboardScope?'selected':''}>${safeText(name)}</option>`).join('')}</select><p class="meta">Os indicadores e o histórico abaixo acompanham o treino escolhido. A meta semanal continua sendo a meta geral do perfil.</p></div>`;
}
function dashboardProgressHTML(){
  const catalog=dashboardCatalog(), groups=new Map();
  const add=(scope,ex,definition)=>{const key=JSON.stringify([scope,exerciseHistoryKey(ex)]);if(!groups.has(key))groups.set(key,{scope,ex,definition,rows:[]});if(definition)groups.get(key).definition=definition;return groups.get(key);};
  (DATA.routines||[]).forEach(r=>workoutOptions(r).forEach(({key,workout})=>{const scope=JSON.stringify([r.id,key]);if(dashboardScope==='all'||scope===dashboardScope)workout.exercises.forEach(ex=>add(scope,{exerciseId:ex.id,phase:ex.name,unit:ex.unit},ex));}));
  dashboardSessions().filter(s=>s.routineId).sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(s=>s.exercises.forEach(ex=>add(sessionScope(s),ex).rows.push({ex,date:s.date})));
  let html='<div class="card"><h3>Evolução dos exercícios por treino</h3><p class="meta">Compare todas as séries com a meta atual. A sugestão de dificuldade exige duas sessões atingindo a meta, com a mesma carga. Confirme a técnica antes de ajustar.</p>';
  for(const {scope,ex,definition,rows} of groups.values()){
    const last=rows.at(-1),prev=rows.at(-2),target=definition?.target||last?.ex.target||'',numbers=String(target).match(/\d+(?:[.,]\d+)?/g)||[];
    const simple=/^\s*\d+(?:[.,]\d+)?(?:\s*[–−-]\s*\d+(?:[.,]\d+)?)?\s*(?:s|seg|segundos|reps|repetições|min|minutos|km)?\s*$/i.test(target);
    const threshold=simple?Math.max(...numbers.map(n=>Number(n.replace(',','.')))):null;
    const meets=row=>row&&threshold>0&&row.ex.reps.length===(definition?.sets||row.ex.reps.length)&&row.ex.reps.every(v=>Number.isFinite(v)&&v>=threshold)&&row.ex.target===target;
    const ready=meets(last)&&meets(prev)&&(last.ex.loadKg||0)===(prev.ex.loadKg||0);
    const status=!last?'Ainda sem sessão':ready?'Meta atingida em 2 sessões • avaliar movimento mais difícil':meets(last)?'Meta atingida • repetir com boa técnica':threshold?'Continue até atingir a meta em todas as séries':'Meta livre • avalie a técnica e a evolução';
    html+=`<div class="card"><p class="meta">${safeText(catalog.get(scope)||scope)}</p><h3>${safeText(definition?.name||ex.phase)}</h3><p>Meta: ${safeText(target||'não definida')} ${safeText(ROUTINE_UNITS[ex.unit]||'reps')}</p><p>${safeText(status)}</p>${last?`<p>Última sessão (${new Date(last.date).toLocaleDateString('pt-BR')}): <strong>${last.ex.reps.join(' / ')} ${safeText(ROUTINE_UNITS[ex.unit]||'reps')}</strong>${last.ex.loadKg!=null?' • '+last.ex.loadKg+' kg':''}</p>${prev?`<p class="meta">Anterior: ${prev.ex.reps.join(' / ')}${prev.ex.loadKg!=null?' • '+prev.ex.loadKg+' kg':''}</p>`:''}`:''}</div>`;
  }
  return html+(groups.size?'':'<p class="meta">Selecione um treino personalizado para acompanhar suas metas. A progressão A/B aparece ao selecionar Treinos A/B.</p>')+'</div>';
}
function controlPanelHTML(){
  return `<div class="card"><h3>Painel de controle</h3><p class="meta">Gerencie rotinas, treinos e sessões salvas. Excluir um treino mantém o histórico; limpar sessões remove os registros selecionados.</p><button class="btn-secondary" onclick="switchTab('treino');openRoutineEditor()">Criar rotina</button>${(DATA.routines||[]).map((r,i)=>`<details><summary>${safeText(r.name)}</summary><button class="btn-secondary" onclick="manageRoutine(${i},'edit')">Editar rotina</button><button class="btn-secondary" onclick="manageRoutine(${i},'delete')">Excluir rotina (manter histórico)</button>${workoutOptions(r).map(({key,workout})=>`<div class="card"><strong>${safeText(workout.name)}</strong><button class="btn-secondary" onclick="manageWorkout(${i},'${key}','edit')">Editar treino</button><button class="btn-secondary" onclick="manageWorkout(${i},'${key}','delete')">Excluir treino (manter histórico)</button></div>`).join('')}</details>`).join('')}<label for="sessionCleanup">Sessões a limpar</label><select id="sessionCleanup"><option value="all">Todas as sessões</option>${Array.from(dashboardCatalog(),([key,name])=>`<option value="${safeText(key)}">${safeText(name)}</option>`).join('')}</select><button class="btn-secondary" onclick="clearManagedSessions()">Limpar sessões selecionadas</button><details><summary>Excluir uma sessão específica (${DATA.sessions.length})</summary>${DATA.sessions.map((s,i)=>`<div class="group-row"><span>${safeText(s.treino)} • ${new Date(s.date).toLocaleString('pt-BR')}</span><button class="btn-secondary" onclick="deleteManagedSession(${i})">Excluir sessão</button></div>`).reverse().join('')}</details></div>`;
}
function refreshManagedData(){exerciseOrderDrafts.clear();dashboardScope=null;saveData(DATA);renderTreino();renderPerfil();renderDashboard();}
function manageRoutine(index,action){const r=DATA.routines[index];if(!r)return;if(action==='edit'){DATA.activeRoutine=r.id;saveData(DATA);switchTab('treino');openRoutineEditor(true);return;}if(!confirm('Excluir a rotina '+r.name+'? O histórico será mantido.'))return;DATA.routines.splice(index,1);if(DATA.activeRoutine===r.id)DATA.activeRoutine='';refreshManagedData();}
function manageWorkout(index,key,action){
  const r=DATA.routines[index],option=r&&workoutOptions(r).find(o=>o.key===key);if(!option)return;
  if(action==='edit'){DATA.activeRoutine=r.id;r.workoutChoices=r.workoutChoices||{};r.workoutChoices[DATA.selectedDay]=key;saveData(DATA);switchTab('treino');editSelectedWorkout();return;}
  if(!confirm('Excluir '+option.workout.name+'? As sessões salvas serão mantidas.'))return;
  // Keep extra-workout indexes stable so historical keys still identify the same workout.
  option.workout.deleted=true;
  for(const day in r.workoutChoices||{})if(r.workoutChoices[day]===key)delete r.workoutChoices[day];
  refreshManagedData();
}
function clearManagedSessions(){const scope=document.getElementById('sessionCleanup').value,selected=DATA.sessions.filter(s=>scope==='all'||sessionScope(s)===scope);if(!selected.length){alert('Nenhuma sessão para limpar.');return;}if(!confirm('Excluir permanentemente '+selected.length+' sessão(ões)? Esta ação não pode ser desfeita. As configurações dos treinos serão mantidas.'))return;DATA.sessions=DATA.sessions.filter(s=>!selected.includes(s));refreshManagedData();}
function deleteManagedSession(index){if(!DATA.sessions[index]||!confirm('Excluir permanentemente esta sessão?'))return;DATA.sessions.splice(index,1);refreshManagedData();}

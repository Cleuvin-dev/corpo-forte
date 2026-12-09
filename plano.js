// Each track keeps its identity when the training split changes.
const tracks = {
  push: ['Empurrar horizontal', 'reps', ['Flexão inclinada', 'Flexão tradicional', 'Flexão declinada', 'Flexão diamante', 'Archer Push-up', 'Pseudo Planche Push-up', 'One Arm Push-up']],
  pike: ['Empurrar vertical', 'reps', ['Pike Push-up com mãos elevadas', 'Pike Push-up', 'Pike Push-up com pés elevados', 'Wall Handstand Push-up']],
  dip: ['Mergulhos', 'reps', ['Dips nas paralelas com apoio dos pés', 'Dips nas paralelas', 'Ring Dips']],
  row: ['Puxar horizontal', 'reps', ['Barra australiana inclinada', 'Barra australiana', 'Barra australiana com pés elevados', 'Archer Australian']],
  rowAlt: ['Puxar horizontal · supinada', 'reps', ['Remada australiana supinada inclinada', 'Remada australiana supinada', 'Remada australiana supinada com pés elevados']],
  rowEnd: ['Puxar · endurance', 'reps', ['Remada australiana com tronco mais vertical']],
  pushEnd: ['Empurrar · endurance', 'reps', ['Flexão na parede', 'Flexão inclinada com apoio alto']],
  pull: ['Puxar vertical', 'reps', ['Puxada escapular na barra', 'Barra fixa negativa', 'Barra fixa pronada', 'L-sit Pull-up', 'Archer Pull-up']],
  squat: ['Pernas · anterior', 'reps', ['Agachamento com apoio', 'Agachamento tradicional', 'Agachamento búlgaro', 'Pistol Squat assistido', 'Pistol Squat livre', 'Shrimp Squat']],
  lunge: ['Pernas · unilateral', 'reps', ['Afundo reverso com apoio', 'Afundo reverso', 'Agachamento búlgaro', 'Shrimp Squat']],
  bridge: ['Pernas · posterior', 'reps', ['Ponte bilateral', 'Ponte unilateral', 'Sliding Leg Curl', 'Nordic Curl excêntrico', 'Nordic Curl completo']],
  calf: ['Panturrilhas', 'reps', ['Elevação bilateral', 'Elevação unilateral', 'Elevação unilateral com déficit']],
  squatBilateral: ['Pernas · bilateral', 'reps', ['Agachamento sumô com apoio', 'Agachamento sumô', 'Agachamento sumô com pausa']],
  squatEnd: ['Pernas · endurance bilateral', 'reps', ['Agachamento fechado com apoio', 'Agachamento fechado']],
  stepEnd: ['Pernas · endurance unilateral', 'reps', ['Step-up em degrau baixo com apoio', 'Step-up em degrau baixo']],
  core: ['Core', 's', ['Prancha com apoio elevado', 'Prancha abdominal', 'Hollow Body Hold', 'Tuck L-sit', 'Full L-sit']],
  legsRaise: ['Core · flexão', 'reps', ['Reverse Crunch', 'Hanging Knee Raises', 'Hanging Leg Raises', 'Toes to Bar']],
  coreRotation: ['Core · rotação', 'reps', ['Russian Twist com pés apoiados', 'Russian Twist com pés elevados']],
  frog: ['Equilíbrio', 's', ['Frog Stand com apoio dos pés', 'Frog Stand', 'Elefante', 'Handstand na parede', 'Handstand livre']],
  lever: ['Alavanca', 's', ['Tuck Elbow Lever com apoio', 'Tuck Elbow Lever', 'Elbow Lever', 'Straddle Elbow Lever']],
  front: ['Front Lever', 's', ['Tuck Front Lever com apoio', 'Tuck Front Lever', 'Advanced Tuck Front Lever', 'Straddle Front Lever', 'Front Lever']]
};
const tests = [
  ['push','Flexão tradicional',['Repetições']], ['pike','Pike Push-up',['Repetições']],
  ['dip','Dips nas paralelas',['Repetições']], ['row','Barra australiana',['Repetições']],
  ['pull','Barra fixa pronada',['Repetições']], ['squat','Agachamento tradicional',['Repetições']],
  ['lunge','Afundo reverso',['Perna direita · reps','Perna esquerda · reps']],
  ['bridge','Ponte unilateral',['Perna direita · reps','Perna esquerda · reps']],
  ['core','Prancha',['Abdominal · s','Lateral direita · s','Lateral esquerda · s']],
  ['frog','Frog Stand',['Sustentação · s']]
];
const splits = {
  upper: ['Upper / Lower', [
    ['Upper','frog','pull','push','row','dip','rowAlt','pike','rowEnd','pushEnd'],
    ['Lower + Core','frog','squat','legsRaise','squatBilateral','lunge','core','squatEnd','stepEnd','coreRotation']
  ]],
  full: ['Full Body', [
    ['Full Body A','frog','push','row','squat','core'],
    ['Full Body B','lever','pike','pull','bridge','legsRaise']
  ]],
  ppl: ['Push / Pull e Legs + Core', [
    ['Push / Pull','frog','front','push','pike','dip','row','pull'],
    ['Legs + Core','frog','squat','bridge','lunge','calf','core','legsRaise']
  ]]
};
const phases = ['Adaptação técnica','Acúmulo de volume','Intensificação','Pico de força','Deload'];
const upperBlocks = {
  pull:['Força Puxar','Força',120],
  push:['Força Empurrar','Força',90],
  row:['Hipertrofia P1','Hipertrofia',60],
  dip:['Hipertrofia E1','Hipertrofia',60],
  rowAlt:['Hipertrofia P2','Hipertrofia',60],
  pike:['Hipertrofia E2','Hipertrofia',60],
  rowEnd:['Endurance Puxar','Endurance',30],
  pushEnd:['Endurance Empurrar','Endurance',30]
};
const lowerBlocks = {
  squat:['Força Pernas','Força',120],
  legsRaise:['Core Dinâmico','Core',60],
  squatBilateral:['Hipertrofia Bilateral','Hipertrofia',60],
  lunge:['Hipertrofia Unilateral','Hipertrofia',60],
  core:['Core Isométrico','Core',60],
  squatEnd:['Endurance Bilateral','Endurance',60],
  stepEnd:['Endurance Unilateral','Endurance',60],
  coreRotation:['Core Rotacional','Core',60]
};
const cycleVolume = [[40,45],[50,40],[45,50],[55,45],[50,55],[60,50],[55,60],[65,55],[60,65],[70,75],[65,70],[75,65],[70,75],[80,70],[75,80],[85,75],[50,50]];
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
function initialPlan(results) {
  const derived = ['rowAlt','rowEnd','pushEnd','squatBilateral','squatEnd','stepEnd','coreRotation'];
  const plan = Object.fromEntries(Object.keys(tracks).filter(id=>!derived.includes(id)).map(id => [id,{level:0, since:1}]));
  for (const [id] of tests) {
    const scores = results[id];
    const max = id === 'core' ? scores[0] : Math.min(...scores);
    const testedLevel = id === 'pull' ? 2 : 1;
    const timed = tracks[id][1] === 's';
    const threshold = id === 'core' ? 60 : timed ? 30 : 15;
    let level = max < (id === 'pull' ? 1 : timed ? 5 : 5) ? testedLevel - 1 : testedLevel;
    if (id === 'pull' && max === 0) level = 0;
    if (max >= threshold) level = testedLevel + 1;
    plan[id] = {level,since:1,baseline:level === testedLevel ? max : null};
  }
  return withABStages(plan);
}
function withABStages(plan) {
  if (!plan) return plan;
  return {
    rowAlt:{level:Math.max(0,plan.row.level-1),since:1},
    rowEnd:{level:0,since:1},
    pushEnd:{level:Math.min(1,plan.push.level),since:1},
    squatBilateral:{level:Math.min(1,plan.squat.level),since:1},
    squatEnd:{level:Math.min(1,plan.squat.level),since:1},
    stepEnd:{level:Math.min(1,plan.lunge.level),since:1},
    coreRotation:{level:0,since:1},
    ...plan
  };
}
function workoutDays(split, frequency, week) {
  const days = splits[split][1];
  const offset = (week - 1) * frequency;
  return Array.from({length:frequency}, (_,i) => days[(offset + i) % days.length]);
}
function prescription(id, stage, week, sessionIndex, block) {
  const [group,unit,levels] = tracks[id];
  const timed = unit === 's';
  const age = Math.max(0,week - stage.since);
  const fresh = stage.baseline == null;
  const volume = cycleVolume[week-1][sessionIndex % 2];
  const strengthTarget = fresh ? 5 + Math.min(10,age) : Math.ceil(stage.baseline * 6 * volume / 300);
  const holdTarget = fresh ? 5 + 2 * age : Math.floor(stage.baseline * (.65 + age * .06));
  const [label,focus,rest] = block??[];
  let normalTarget = timed ? clamp(holdTarget,5,30) : clamp(strengthTarget,5,15);
  if (focus==='Força') normalTarget=clamp(normalTarget,5,8);
  if (focus==='Hipertrofia' && (stage.since===1 || age>=4)) {
    normalTarget=clamp(Math.max(normalTarget,8+Math.floor((week-1)/2)),8,15);
  }
  if (focus==='Endurance') normalTarget=clamp(15+Math.floor((week-1)/3),15,20);
  const target = week === 17 ? Math.max(3,Math.round(normalTarget * .8)) : normalTarget;
  return {id,group,label,focus,rest,name:levels[stage.level],level:stage.level,unit,target,sets:week===17?2:3,
    unilateral:['lunge','stepEnd','coreRotation'].includes(id)||(id==='bridge'&&stage.level===1)||id==='calf'&&stage.level>0,
    rir:week===17?'3–4':week>=13?'1–2':'2–3'};
}
function sessionExercises(day,plan,week,index) {
  const [title,...ids]=day;
  const blocks=title==='Upper'?upperBlocks:title==='Lower + Core'?lowerBlocks:null;
  return ids.map(id=>prescription(id,plan[id],week,index,blocks?.[id]));
}
function unlock(record, week) {
  const levels = tracks[record.id][2];
  const limit = record.unit === 's' ? 30 : 15;
  return week < 17 && record.focus !== 'Endurance' && record.level < levels.length - 1 && record.clean &&
    (record.unit === 's' || record.rir >= 1 && record.rir <= 3) &&
    record.values.length === 3 && record.values.every(set => set.every(value => value >= limit));
}

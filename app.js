const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const APP_VERSION='0.7.4';
const mobileCalendarQuery=window.matchMedia?.('(max-width: 760px)')||{matches:false};
const isCompactCalendar=()=>mobileCalendarQuery.matches;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const date=s=>new Date(s+'T12:00:00'), today=()=>iso(new Date()), shift=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return iso(d)}, weekStart=s=>shift(s,-((date(s).getDay()+6)%7));
const format=(s,opts)=>new Intl.DateTimeFormat('es-CL',opts).format(date(s));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0)), percent=(a,b)=>b?Math.round(clamp(a/b*100,0,100)):0;
const areas=['Salud','Familia','Amistades','Trabajo','Estudios','Finanzas','Recreación','Crecimiento'];
const themes=[
 ['Ámbar','#141719','#1e2225','#ff8b45','#f5f0e9','#a2a8ac','#343a3d'],
 ['Bosque','#101b17','#1b2922','#79c59b','#e8f3e9','#a1b7ab','#32463c'],
 ['Marino','#121927','#1d283b','#73aaff','#edf3ff','#a3aec2','#36445b'],
 ['Lavanda','#1b1825','#2a2437','#b9a1ff','#f4efff','#b6a9c8','#463b58'],
 ['Rosa','#21171e','#31232d','#f19bb8','#fff0f5','#bda9b4','#513b49'],
 ['Cobre','#241b17','#33251f','#eeb177','#fff1e5','#c3b2a4','#534035'],
 ['Menta','#101d1e','#1c2b2d','#68d8cf','#e9fffd','#a6bdbc','#355253'],
 ['Piedra clara','#f4f2ee','#fffdfa','#ad5421','#28251f','#6b665f','#ded8cc']
];
const NO_CATEGORY='uncategorized';
const defaultCategories=[
  {id:'studies',name:'Estudios',color:'#4389ef',keywords:'estudio, estudiar, estudios, certamen, examen, prueba, universidad, tesis, tarea universitaria'},
  {id:'work',name:'Trabajo',color:'#a78bfa',keywords:'trabajo, trabajar, preparar clases, planificacion de clases, reunion laboral, corregir, oficina'},
  {id:'health',name:'Salud y deporte',color:'#35b981',keywords:'gimnasio, gym, deporte, entrenar, entrenamiento, caminar, correr, dentista, medico, consulta medica, salud'},
  {id:'personal',name:'Personal',color:'#ec75ad',keywords:'amigos, familia, salir, guitarra, tocar guitarra, mascota'},
  {id:'events',name:'Eventos',color:'#f6ac49',keywords:'cumpleanos, boda, matrimonio, aniversario, fiesta, concierto, evento'},
  {id:'important',name:'Importante',color:'#ef5350',keywords:'urgente, importante, entrega, vencimiento, plazo, fecha limite'},
  {id:NO_CATEGORY,name:'Sin categoría',color:'#90949c',keywords:''}
];
const colorOK=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const categoryIDOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
function cleanCategoryName(name){return String(name||'').trim().slice(0,50)}
function normalizeCategories(input){
  const raw=Array.isArray(input)?input:defaultCategories, seen=new Set(),result=[];
  for(const c of raw){
    if(!c||!categoryIDOK(c.id)||c.id==='auto'||seen.has(c.id)||!cleanCategoryName(c.name)||!colorOK(c.color))continue;
    seen.add(c.id);result.push({id:c.id,name:c.id===NO_CATEGORY?'Sin categoría':cleanCategoryName(c.name),color:c.color.toLowerCase(),keywords:c.id===NO_CATEGORY?'':String(c.keywords||'').slice(0,500)});
  }
  if(!seen.has(NO_CATEGORY))result.push({...defaultCategories.at(-1)});
  return result;
}
function blank(){return {categories:normalizeCategories(defaultCategories),waterUnit:'L',tasks:[],habits:[],records:{},streaks:[],goals:[],notes:[],wheel:Object.fromEntries(areas.map(a=>[a,5])),settings:{name:'',theme:0,accent:'',background:'',panel:'',text:'',muted:'',line:'',accent2:'',radius:18,glass:100,waterGoal:2,pagesGoal:10,readingTitle:'',sleepGoal:8},stamp:0}}
// La V0.1 registraba vasos; el marcador impide convertir los litros más de una vez.
const waterRound=n=>Math.round(Number(n)*100)/100;
const numberES=n=>new Intl.NumberFormat('es-CL',{maximumFractionDigits:2}).format(Number(n)||0);
function normalize(input){
  const b=blank(),next={...b,...input,waterUnit:'L',settings:{...b.settings,...input?.settings},wheel:{...b.wheel,...input?.wheel}};
  if(input&&input.waterUnit!=='L'){
    next.records=Object.fromEntries(Object.entries(input.records||{}).map(([d,r])=>[d,{...r,water:waterRound((r.water||0)*.25)}]));
    if(typeof input.settings?.waterGoal==='number')next.settings.waterGoal=waterRound(input.settings.waterGoal*.25);
  }
  next.categories=normalizeCategories(input?.categories);
  const ids=new Set(next.categories.map(c=>c.id));
  next.tasks=(Array.isArray(next.tasks)?next.tasks:[]).map(t=>({...t,categoryId:ids.has(t.categoryId)?t.categoryId:NO_CATEGORY,customColor:colorOK(t.customColor)?t.customColor.toLowerCase():'',seriesId:categoryIDOK(t.seriesId)?t.seriesId:''}));
  return next;
}
const getJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let config=getJSON('orbita-cloud',{"url":"https://lrbygpmytyuxpsjtavxl.supabase.co","apiKey":"sb_publishable_AkOUhGUIrgxPNrajC1EJLg_CmYc2LI_"}), session=getJSON('orbita-auth',null), key=()=>session?.user?.id?'orbita-data-'+session.user.id:'orbita-guest';
let habitViewMode='calendars',reportMonth=today().slice(0,7)+'-01',reportDay=today();
let st=normalize(getJSON(key(),blank())), view='today', selected=today(), week=weekStart(selected), calendarAnchor=selected, calendarMode='week', year=new Date().getFullYear(), goalYear=2027, dirty=getJSON(key()+'-dirty',false), revision=getJSON(key()+'-rev',0), saving=false, cloudStatus=session?'Conectando…':'En este dispositivo', conflict=null, timer, toastTimer;
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4000)}
function setCloudStatus(s){cloudStatus=s;document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=s)}
function persist(){localStorage.setItem(key(),JSON.stringify(st));localStorage.setItem(key()+'-dirty',JSON.stringify(dirty));localStorage.setItem(key()+'-rev',JSON.stringify(revision))}
function change(fn,rerender=true){fn(st);st.stamp=Date.now();dirty=!!session;persist();if(rerender)render();if(session){setCloudStatus('Cambios pendientes');clearTimeout(timer);timer=setTimeout(sync,650)}}
function applyTheme(){const s=st.settings,t=themes[s.theme]||themes[0], root=document.documentElement;const bg=s.background||t[1], panel=s.panel||t[2],accent=s.accent||t[3];for(const [k,v] of Object.entries({bg,panel,accent,text:s.text||t[4],muted:s.muted||t[5],line:s.line||t[6],panel2:'color-mix(in srgb, '+panel+' 90%, '+t[4]+')',accent2:s.accent2||'color-mix(in srgb, '+accent+' 70%, white)',radius:clamp(s.radius,0,32)+'px',glass:clamp(s.glass,60,100)/100}))root.style.setProperty('--'+k,v);root.style.colorScheme=s.theme===7?'light':'dark';document.querySelector('meta[name=theme-color]').content=bg}
function rec(d=selected){return {water:0,sleep:0,move:0,moveKm:0,pages:0,readingTitle:'',mood:'',energy:'',...st.records[d]}}
function putRec(field,value){change(s=>{s.records[selected]={...rec(),[field]:value,...(field==='sleep'?{sleepLogged:true}:{})}})}
function forDay(d){return st.tasks.filter(t=>t.date===d).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'))}
// Las tareas antiguas sin fecha siguen accesibles en la agenda de hoy sin crear un apartado extra.
function agendaTasks(d){return d===today()?[...forDay(d),...st.tasks.filter(t=>!t.date)]:forDay(d)}
function setCalendarAnchor(d){calendarAnchor=d;week=weekStart(d)}
function captureBase(){
  if(view!=='week')return selected;
  if(isCompactCalendar())return calendarAnchor;
  if(calendarMode==='month')return today().slice(0,7)===calendarAnchor.slice(0,7)?today():calendarAnchor.slice(0,7)+'-01';
  const end=shift(week,6);return today()>=week&&today()<=end?today():week;
}
// Las categorías se guardan con cada tarea; las reglas no modifican tareas antiguas.
const hiddenCategories=new Set();
// Cada clic selecciona/desmarca exclusivamente la jornada pinchada.
const selectedActivityIDs=new Set();
let selectionAnchor='';
function clearActivitySelection(){selectedActivityIDs.clear();selectionAnchor=''}
function activityGroups(){
  const groups=new Map(),legacy=new Map(),byID=new Map();
  for(const t of st.tasks){
    if(t.seriesId){
      const list=groups.get(t.seriesId)||[];list.push(t);groups.set(t.seriesId,list);
    }else if(t.date){
      const key=JSON.stringify([String(t.title||'').normalize('NFC').trim().toLowerCase(),t.time||'']);
      const dates=legacy.get(key)||new Map(),list=dates.get(t.date)||[];
      list.push(t);dates.set(t.date,list);legacy.set(key,dates);
    }else byID.set(t.id,[t]);
  }
  for(const group of groups.values())for(const t of group)byID.set(t.id,group);
  // V0.6 no guardaba identificadores. Coincidencias de nombre y hora durante
  // fechas consecutivas se muestran juntas, sin modificar los datos antiguos.
  for(const dates of legacy.values()){
    let run=[],prev='';
    const flush=()=>{for(const t of run)byID.set(t.id,run);run=[]};
    for(const [day,list] of [...dates.entries()].sort((a,b)=>a[0].localeCompare(b[0]))){
      if(list.length!==1){flush();for(const t of list)byID.set(t.id,[t]);prev='';continue}
      if(prev&&shift(prev,1)!==day)flush();
      run.push(list[0]);prev=day;
    }
    flush();
  }
  return byID;
}
function visibleActivityTasks(){
  if(view==='today')return agendaTasks(selected);
  if(view==='week'&&isCompactCalendar())return visibleCalendarTasks(calendarAnchor);
  const days=calendarMode==='month'?monthDates(calendarAnchor):Array.from({length:7},(_,i)=>shift(week,i));
  return days.flatMap(visibleCalendarTasks);
}
function selectedActivities(){return st.tasks.filter(t=>selectedActivityIDs.has(t.id))}
function selectActivity(id,extend=false){
  const t=st.tasks.find(x=>x.id===id);if(!t||!['week','today'].includes(view))return;
  // No expandir series ni coincidencias de nombre al hacer clic.
  if(extend&&selectionAnchor){
    const visible=visibleActivityTasks(),a=visible.findIndex(x=>x.id===selectionAnchor),b=visible.findIndex(x=>x.id===id);
    if(a>=0&&b>=0)for(const x of visible.slice(Math.min(a,b),Math.max(a,b)+1))selectedActivityIDs.add(x.id);
    else selectedActivityIDs.add(t.id);
  }else if(selectedActivityIDs.has(t.id))selectedActivityIDs.delete(t.id);
  else selectedActivityIDs.add(t.id);
  selectionAnchor=id;
  refreshSelectionUI();
}
// La expansión a todos los días es una acción explícita, independiente del clic normal.
function expandedSelection(tasks=selectedActivities()){
  const groups=activityGroups(),expanded=new Map();
  for(const t of tasks)for(const x of groups.get(t.id)||[t])expanded.set(x.id,x);
  return [...expanded.values()];
}
function refreshSelectionUI(){
  const root=$('#activity-selection-root'),main=$('.main');
  // El entorno de pruebas de lógica no contiene un DOM real.
  if(!root||!main){renderFilteredCalendar();return}
  const tasks=selectedActivities(),active=tasks.length>0;
  for(const target of app.querySelectorAll('[data-action="activity-select"]')){
    const picked=selectedActivityIDs.has(target.dataset.id);
    target.setAttribute('aria-pressed',String(picked));
    const row=target.closest('.calendar-selectable');
    if(row)row.classList.toggle('activity-selected',picked);else target.classList.toggle('activity-selected',picked);
    const marker=target.querySelector('.activity-mark');if(marker)marker.textContent=picked?'✓':'';
  }
  main.classList.toggle('selection-active',active);
  root.innerHTML=activitySelectionDock();
}
function activitySelectionDock(){
  const tasks=selectedActivities();if(!tasks.length)return '';
  const visible=new Set(visibleActivityTasks().map(t=>t.id)),outside=tasks.filter(t=>!visible.has(t.id)).length;
  const expanded=expandedSelection(tasks),single=tasks.length===1,focused=tasks[0];
  const label=tasks.length+' '+(single?'tarea seleccionada':'tareas seleccionadas');
  const detail=single?esc(focused.title+(focused.date?' · '+format(focused.date,{weekday:'long',day:'numeric',month:'short'}):' · Sin fecha')):'Solo se modificarán las tareas seleccionadas.';
  const expandButton=expanded.length>tasks.length?btn('Seleccionar todos sus días ('+expanded.length+')','selected-expand','ghost'):'';
  const deleteLabel=single?'Eliminar tarea':'Eliminar '+tasks.length+' seleccionadas';
  return '<section class="activity-dock" aria-label="Acciones de selección"><div class="activity-dock-inner"><div class="activity-dock-count" aria-live="polite"><strong>'+label+'</strong><small>'+detail+(outside?' · '+outside+' fuera de la vista':'')+'</small></div><div class="activity-dock-actions">'+btn('Categoría y color','selected-color','btn')+btn(deleteLabel,'selected-delete','selection-danger')+(single?btn('Editar tarea','selected-edit-day','ghost','data-id="'+esc(focused.id)+'"'):'')+expandButton+btn('Seleccionar visibles','selected-visible','ghost')+btn('Todo el planner','selected-all','ghost')+btn('✕ Limpiar','selected-clear','ghost')+'</div></div></section>';
}
function selectedColorModal(){
  const tasks=selectedActivities();if(!tasks.length)return;
  const ids=new Set(tasks.map(t=>t.id)),sameCategory=tasks.every(t=>taskCategory(t).id===taskCategory(tasks[0]).id);
  const category=sameCategory?taskCategory(tasks[0]).id:'';
  showModal('Categoría y color · '+tasks.length+' tareas','<p class="muted">Se aplicará a todas las jornadas seleccionadas. No cambiará las fechas, nombres, horas ni el estado de completado.</p><label>Categoría<select name="categoryId"><option value="" '+(!category?'selected':'')+'>Mantener categoría actual</option>'+categoryOptions(category,false)+'</select></label><label>Color<select name="colorMode"><option value="category">Usar color de la categoría</option><option value="keep">Conservar colores propios</option><option value="custom">Asignar un color propio a todas</option></select></label><label>Color propio<input type="color" name="customColor" value="'+taskColor(tasks[0])+'"></label>',v=>{
    const categoryChoice=v.categoryId,custom=v.colorMode==='custom'&&colorOK(v.customColor)?v.customColor.toLowerCase():'';
    change(s=>{for(const t of s.tasks){if(!ids.has(t.id))continue;if(categoryChoice)t.categoryId=classify(t.title,categoryChoice);if(v.colorMode==='category')t.customColor='';else if(v.colorMode==='custom')t.customColor=custom}},false);
    clearActivitySelection();renderFilteredCalendar();toast(tasks.length+' tareas actualizadas');
  });
}
function deleteSelectedActivities(){
  const tasks=selectedActivities();if(!tasks.length)return;
  const visible=new Set(visibleActivityTasks().map(t=>t.id)),outside=tasks.filter(t=>!visible.has(t.id)).length;
  const label=t=>t.title+' — '+(t.date?format(t.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Sin fecha');
  const preview=tasks.slice(0,8).map(label).join('\n')+(tasks.length>8?'\n… y '+(tasks.length-8)+' tareas más.':'');
  const prompt=tasks.length===1?'¿Eliminar únicamente esta tarea?':'¿Eliminar únicamente las '+tasks.length+' tareas seleccionadas?';
  if(!confirm(prompt+'\n'+preview+(outside?'\nIncluye '+outside+' fuera de la vista actual.':'')+'\nLas tareas no seleccionadas se conservarán.'))return;
  // El conjunto de identificadores seleccionados es la única fuente de borrado.
  const ids=new Set(tasks.map(t=>t.id));
  change(s=>{s.tasks=s.tasks.filter(t=>!ids.has(t.id))},false);
  clearActivitySelection();renderFilteredCalendar();toast(tasks.length+' '+(tasks.length===1?'tarea eliminada':'tareas eliminadas'));
}

function categoryByID(id){return st.categories.find(c=>c.id===id)||st.categories.find(c=>c.id===NO_CATEGORY)||defaultCategories.at(-1)}
function taskCategory(t){return categoryByID(t.categoryId)}
function taskColor(t){return colorOK(t.customColor)?t.customColor:taskCategory(t).color}
function matchWords(text){return ' '+String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '}
function autoCategory(title){
  const haystack=matchWords(title);
  // Preferir la frase más específica; en empate, la primera categoría configurada.
  let best=NO_CATEGORY,score=0;
  for(const c of st.categories){
    if(c.id===NO_CATEGORY)continue;
    for(const raw of c.keywords.split(',')){
      const word=matchWords(raw),weight=word.trim().length;
      if(weight>score&&haystack.includes(word)){best=c.id;score=weight}
    }
  }
  return best;
}
function classify(title,choice='auto'){return !choice||choice==='auto'?autoCategory(title):categoryByID(choice).id}
function categoryOptions(selected='auto',includeAuto=true){
  return (includeAuto?'<option value="auto" '+(selected==='auto'?'selected':'')+'>Automática · por palabras clave</option>':'')+st.categories.map(c=>'<option value="'+esc(c.id)+'" '+(selected===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('');
}
function captureCategorySelect(){return '<label class="capture-category">Categoría <select name="categoryId" aria-label="Categoría de la captura">'+categoryOptions()+'</select></label>'}
function visibleCalendarTasks(day){return agendaTasks(day).filter(t=>!hiddenCategories.has(taskCategory(t).id))}
function categoryFilters(){
  const all=st.categories.every(c=>!hiddenCategories.has(c.id));
  return '<section class="card calendar-categories"><div class="category-filter-heading"><h2>Categorías</h2>'+btn('Administrar','categories-manage','category-manage-btn')+'</div><div class="category-filters" aria-label="Filtrar por categoría"><button type="button" class="category-chip all-categories '+(all?'on':'')+'" data-action="category-show-all" aria-pressed="'+all+'">Todas</button>'+st.categories.map(c=>{const active=!hiddenCategories.has(c.id);return '<button type="button" class="category-chip '+(active?'on':'')+'" style="--category-color:'+c.color+'" data-action="category-filter" data-id="'+esc(c.id)+'" aria-pressed="'+active+'"><span class="category-dot" aria-hidden="true"></span>'+esc(c.name)+'</button>'}).join('')+'</div></section>';
}
function renderFilteredCalendar(focusID){
  const scroll=$('.calendar-month-scroll'),offset=scroll?.scrollLeft||0,draft=$('#capture-text')?.value,choice=$('[data-form="capture"] [name="categoryId"]')?.value;
  render();
  const next=$('.calendar-month-scroll');if(next)next.scrollLeft=offset;
  if(draft!==undefined&&$('#capture-text'))$('#capture-text').value=draft;
  const field=$('[data-form="capture"] [name="categoryId"]');if(field&&choice!==undefined)field.value=choice;
  if(focusID){const target=[...app.querySelectorAll('[data-action="activity-select"]')].find(b=>b.dataset.id===focusID);target?.focus?.({preventScroll:true})}
}
function categorySettings(){
  return card('Categorías de tareas','▦','<div class="category-settings-list">'+st.categories.map(c=>'<div class="category-setting-row"><span class="category-setting-swatch" style="--category-color:'+c.color+'"></span><div class="category-setting-info"><strong>'+esc(c.name)+'</strong><small>'+esc(c.id===NO_CATEGORY?'Tareas sin una categoría asignada':c.keywords||'Sin palabras clave')+'</small></div>'+btn('Editar','category-edit','ghost','data-id="'+esc(c.id)+'" aria-label="Editar '+esc(c.name)+'"')+'</div>').join('')+'</div><p class="muted" style="margin-top:12px">La captura rápida usa las palabras clave de cada categoría. Puedes cambiarlas o elegir una categoría manualmente.</p>','span6','category-settings',btn('+ Categoría','category-add','btn'));
}
function categoryModal(id){
  const c=st.categories.find(x=>x.id===id),system=c?.id===NO_CATEGORY;
  showModal(c?'Editar categoría':'Nueva categoría','<label>Nombre<input name="name" value="'+esc(c?.name||'')+'" maxlength="50" required '+(system?'readonly':'')+'></label><label>Color <input type="color" name="color" value="'+esc(c?.color||'#4389ef')+'" required></label>'+(!system?'<label>Palabras clave (separadas por comas)<textarea name="keywords" maxlength="500" placeholder="Ej. bicicleta, ciclismo, paseo">'+esc(c?.keywords||'')+'</textarea></label><p class="muted">Sirven para clasificar automáticamente las nuevas tareas.</p>':'')+(!system&&c?'<p class="muted">Si eliminas esta categoría, sus tareas se mantienen como «Sin categoría».</p>':''),v=>{
    const name=cleanCategoryName(v.name);
    if(!name||!colorOK(v.color)){toast('Indica un nombre y un color válidos.');return false}
    if(st.categories.some(x=>x.id!==id&&matchWords(x.name)===matchWords(name))){toast('Ya existe una categoría con ese nombre.');return false}
    const data={name:system?'Sin categoría':name,color:v.color.toLowerCase(),keywords:system?'':String(v.keywords||'').slice(0,500)};
    change(s=>{if(c)Object.assign(c,data);else s.categories.splice(Math.max(0,s.categories.length-1),0,{id:uid(),...data})});toast('Categoría guardada');
  },c&&!system?()=>change(s=>{s.categories=s.categories.filter(x=>x.id!==id);s.tasks.forEach(t=>{if(t.categoryId===id)t.categoryId=NO_CATEGORY});hiddenCategories.delete(id)}):null);
}
function habitDue(h,d){return (h.days||[0,1,2,3,4,5,6]).includes(date(d).getDay())}
function streakHabit(h,d){let n=0, cursor=d;for(let i=0;i<366;i++,cursor=shift(cursor,-1)){if(!habitDue(h,cursor))continue;if(h.done?.includes(cursor))n++;else if(i!==0)break}return n}
function daysSince(s){return Math.max(0,Math.floor((Date.UTC(...today().split('-').map((v,i)=>i===1?+v-1:+v))-Date.UTC(...s.split('-').map((v,i)=>i===1?+v-1:+v)))/86400000))}
function ring(p,value,label,mini=false){return '<div class="ring '+(mini?'mini':'')+'" style="--p:'+clamp(p,0,100)+'"><div class="ring-inner"><strong>'+esc(value)+'</strong><small>'+esc(label)+'</small></div></div>'}
function card(title,icon,content,span='span4',extra='',action=''){return '<section class="card '+span+' '+extra+'"><div class="card-head"><div><span class="card-icon" aria-hidden="true">'+icon+'</span><h2>'+title+'</h2></div>'+action+'</div>'+content+'</section>'}
function btn(label,action,cls='ghost',ds=''){return '<button type="button" class="'+cls+'" data-action="'+action+'" '+ds+'>'+label+'</button>'}
const nav=[['today','◈','Hoy'],['week','▦','Calendario'],['report','▥','Resumen mensual'],['goals','◎','Metas'],['notes','▤','Notas'],['life','✧','Mi vida'],['settings','⚙','Ajustes']];
function taskRow(t,compact=false){return '<div class="task '+(t.done?'done':'')+'"><input type="checkbox" aria-label="Completar '+esc(t.title)+'" data-action="task-toggle" data-id="'+t.id+'" '+(t.done?'checked':'')+'><div class="task-body"><div class="task-name">'+esc(t.title)+'</div><div class="row wrap"><span class="task-time">'+esc(t.time||(!t.date?'Sin fecha':'Sin hora'))+'</span>'+(t.priority?'<span class="priority">★ Prioridad</span>':'')+'</div></div>'+btn(compact?'⋯':'⋯','task-edit','subtle','data-id="'+t.id+'" aria-label="Editar tarea"')+'</div>'}
function agendaRow(t){
  if(view==='week'||view==='today'){
    const picked=selectedActivityIDs.has(t.id),category=taskCategory(t);
    return '<div class="agenda-item calendar-selectable '+(t.done?'completed ':'')+(picked?'activity-selected':'')+'" data-activity-id="'+esc(t.id)+'" style="--task-color:'+taskColor(t)+'"><input class="agenda-check" type="checkbox" aria-label="Completar '+esc(t.title)+'" data-action="task-toggle" data-id="'+esc(t.id)+'" '+(t.done?'checked':'')+'><button type="button" class="calendar-task-target" data-action="activity-select" data-id="'+esc(t.id)+'" aria-pressed="'+picked+'" aria-label="Seleccionar actividad '+esc(t.title)+'"><span class="agenda-time '+(t.time?'timed':'')+'">'+esc(t.time||(t.date?'Sin hora':'Sin fecha'))+'</span><span class="agenda-task-text"><span class="agenda-task-title">'+esc(t.title)+'</span><span class="agenda-category"><i></i>'+esc(category.name)+'</span>'+(t.priority?'<span class="agenda-priority">★ Prioridad</span>':'')+'</span>'+'<span class="activity-mark" aria-hidden="true">'+(picked?'✓':'')+'</span>'+'</button>'+btn('Editar','task-edit','agenda-edit','data-id="'+esc(t.id)+'" aria-label="Editar tarea '+esc(t.title)+'"')+'</div>';
  }
  const dateLabel=t.date?'Sin hora':'Sin fecha',category=taskCategory(t);
  return '<div class="agenda-item '+(t.done?'completed':'')+'" style="--task-color:'+taskColor(t)+'"><input class="agenda-check" type="checkbox" aria-label="Completar '+esc(t.title)+'" data-action="task-toggle" data-id="'+t.id+'" '+(t.done?'checked':'')+'><div class="agenda-time '+(t.time?'timed':'')+'">'+esc(t.time||dateLabel)+'</div><div class="agenda-task-text"><span class="agenda-task-title">'+esc(t.title)+'</span><span class="agenda-category"><i></i>'+esc(category.name)+'</span>'+(t.priority?'<span class="agenda-priority">★ Prioridad</span>':'')+'</div>'+btn('Editar','task-edit','agenda-edit','data-id="'+t.id+'" aria-label="Editar tarea '+esc(t.title)+'"')+'</div>';
}
function agendaList(tasks,d){
  const count=tasks.filter(t=>t.done).length;
  return (tasks.length?'<p class="agenda-select-hint">Pincha el nombre de una tarea para seleccionar únicamente ese día.</p>':'')+'<div class="agenda-summary"><span>'+tasks.length+' '+(tasks.length===1?'tarea':'tareas')+'</span><span>'+count+' completada'+(count===1?'':'s')+'</span></div><div class="agenda-list">'+(tasks.length?tasks.map(agendaRow).join(''):'<p class="agenda-empty">Aún no tienes tareas para este día.</p>')+'</div>'+quickForm(d);
}
function quickForm(d){return '<form class="quick-form" data-form="quick" data-date="'+esc(d||'')+'"><input name="text" required placeholder="Agregar tarea…" aria-label="Nueva tarea"><button class="btn" type="submit">+</button></form>'}
function progress(n,max){return '<div class="bar-track"><div class="bar-fill" style="width:'+percent(n,max)+'%"></div></div>'}
function activityScore(day){
  const done=forDay(day).filter(t=>t.done).length,habits=st.habits.filter(h=>h.done?.includes(day)).length,r=rec(day);
  return clamp(done+habits+(r.water>=st.settings.waterGoal?1:0)+(r.moveKm>0||r.move>0?1:0)+(r.pages>0?1:0),0,6);
}
const weekdayShort=['L','M','X','J','V','S','D'];
const weekdayNames=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
function monthDates(d){
  const start=d.slice(0,7)+'-01',last=new Date(date(start).getFullYear(),date(start).getMonth()+1,0).getDate();
  return Array.from({length:last},(_,i)=>shift(start,i));
}
function yearMap(y){
  return '<div class="year-months">'+Array.from({length:12},(_,m)=>{
    const start=y+'-'+String(m+1).padStart(2,'0')+'-01',days=monthDates(start),active=days.filter(d=>activityScore(d)>0).length,offset=(date(start).getDay()+6)%7;
    return '<section class="year-month"><header class="year-month-head"><h3>'+esc(format(start,{month:'long'}))+'</h3><span>'+active+' '+(active===1?'día activo':'días activos')+'</span></header><div class="mini-month-grid"><div class="mini-weekdays">'+weekdayShort.map(a=>'<span>'+a+'</span>').join('')+'</div><div class="mini-days">'+Array.from({length:offset},()=>'<span class="mini-day blank" aria-hidden="true"></span>').join('')+days.map(d=>{
      const score=activityScore(d),label=esc(format(d,{weekday:'long',day:'numeric',month:'long'}))+' · '+score+' puntos de actividad';
      return '<button type="button" class="mini-day '+(score?'has-activity':'')+(d===today()?' is-today':'')+'" style="--intensity:'+(score?18+score*13:0)+'%" data-action="day-from-year" data-date="'+d+'" title="'+label+'" aria-label="'+label+'">'+date(d).getDate()+'</button>';
    }).join('')+'</div></div></section>';
  }).join('')+'</div><div class="annual-legend"><span>Menos actividad</span>'+[0,1,2,3,4,5,6].map(n=>'<span class="annual-level" style="--intensity:'+(n?18+n*13:0)+'%" aria-hidden="true"></span>').join('')+'<span>Más actividad</span></div>';
}
function sleepWeek(d){
  const start=weekStart(d), days=Array.from({length:7},(_,i)=>shift(start,i));
  const hours=days.map(day=>clamp(rec(day).sleep,0,24));
  const max=Math.max(1,st.settings.sleepGoal,...hours);
  const labels=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  return '<div class="sleep-week-label"><span>Semana</span><span>'+esc(format(start,{day:'numeric',month:'short'}))+' – '+esc(format(days[6],{day:'numeric',month:'short'}))+'</span></div><div class="sleep-week" aria-label="Gráfico de horas de sueño de lunes a domingo">'+days.map((day,i)=>{
    const logged=!!st.records[day]?.sleepLogged||hours[i]>0;
    const label=logged?numberES(hours[i])+' h':'—';
    return '<button class="sleep-day '+(day===d?'selected':'')+'" data-action="sleep-day" data-date="'+day+'" title="'+esc(format(day,{weekday:'long',day:'numeric',month:'long'}))+' · '+(logged?label:'Sin registro')+'" aria-label="'+esc(format(day,{weekday:'long',day:'numeric',month:'long'}))+' · '+(logged?label:'Sin registro')+'"><span class="sleep-value">'+label+'</span><span class="sleep-column"><span class="sleep-fill" style="height:'+Math.max(0,hours[i]/max*100)+'%"></span></span><span class="sleep-weekday">'+labels[i]+'</span><span class="sleep-date">'+date(day).getDate()+'</span></button>';
  }).join('')+'</div>';
}
function monthShift(d,n){const dt=date(d);const original=dt.getDate();dt.setDate(1);dt.setMonth(dt.getMonth()+n);const last=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();dt.setDate(Math.min(original,last));return iso(dt)}
function habitCell(h,day){
  const done=!!h.done?.includes(day),due=habitDue(h,day),title=esc(h.name+' · '+format(day,{weekday:'long',day:'numeric',month:'long'}));
  if(!due&&!done)return '<td class="habit-cell not-due"><span aria-label="'+title+' · No programado" title="'+title+' · No programado">—</span></td>';
  return '<td class="habit-cell"><button type="button" class="habit-day-box '+(done?'checked':'')+'" data-action="habit-day-toggle" data-id="'+h.id+'" data-date="'+day+'" aria-pressed="'+done+'" title="'+title+' · '+(done?'Cumplido':'No marcado')+'" aria-label="'+title+' · '+(done?'Cumplido':'No marcado')+'">'+(done?'✓':'')+'</button></td>';
}
// Conteos históricos calculados sin modificar ni duplicar los datos guardados.
function elapsedMonthDates(d){return monthDates(d).filter(day=>day<=today())}
function habitMonthStats(h,d){
  const days=elapsedMonthDates(d),done=days.filter(day=>h.done?.includes(day)).length;
  const due=days.filter(day=>habitDue(h,day)||h.done?.includes(day)).length;
  return {done,due,rate:due?percent(done,due):null};
}
function trackingMonthControls(d){
  return '<div class="month-controls row between report-month-controls"><strong class="month-title">'+esc(format(d,{month:'long',year:'numeric'}))+'</strong><div class="row">'+btn('‹','month-prev','icon-btn','aria-label="Mes anterior"')+btn('Hoy','month-now','ghost')+btn('›','month-next','icon-btn','aria-label="Mes siguiente"')+'</div></div>';
}
function habitHeader(h,start,last){
  const {done,due,rate}=habitMonthStats(h,start);
  return '<th scope="col" class="habit-column-header"><button type="button" class="habit-column-btn" data-action="habit-edit" data-id="'+h.id+'" title="Editar '+esc(h.name)+'"><span class="habit-column-name">'+esc(h.name)+' <span class="habit-edit-dots" aria-hidden="true">⋯</span></span><span class="habit-column-stat">'+done+' de '+due+'</span><span class="habit-column-progress" aria-hidden="true"><span style="width:'+(rate??0)+'%"></span></span></button></th>';
}
function habitCalendarCards(d){
  const dates=monthDates(d),start=dates[0],offset=(date(start).getDay()+6)%7;
  const total=Math.ceil((offset+dates.length)/7)*7;
  return '<div class="habit-calendar-cards">'+st.habits.map(h=>{
    const {done,due,rate}=habitMonthStats(h,d);
    const cells=Array.from({length:total},(_,i)=>{
      const day=dates[i-offset];
      if(!day)return '<span class="habit-cal-cell outside" aria-hidden="true"></span>';
      const marked=!!h.done?.includes(day),scheduled=habitDue(h,day),future=day>today();
      const status=marked?'Cumplido':!scheduled?'No programado':future?'Fecha futura':'Sin marcar';
      const label=esc(h.name+' · '+format(day,{weekday:'long',day:'numeric',month:'long'})+' · '+status);
      const classes='habit-cal-cell '+(marked?'complete':!scheduled?'not-scheduled':future?'future':'pending')+(day===today()?' current-day':'');
      if(!scheduled&&!marked)return '<span class="'+classes+'" title="'+label+'" aria-label="'+label+'"><span>'+date(day).getDate()+'</span><small aria-hidden="true">—</small></span>';
      return '<button type="button" class="'+classes+'" data-action="habit-day-toggle" data-id="'+esc(h.id)+'" data-date="'+day+'" aria-pressed="'+marked+'" title="'+label+'" aria-label="'+label+'"><span>'+date(day).getDate()+'</span><small aria-hidden="true">'+(marked?'✓':future?'':'·')+'</small></button>';
    }).join('');
    return '<article class="habit-calendar-card"><header class="habit-cal-head"><div><h3>'+esc(h.name)+'</h3><p class="muted">'+done+' de '+due+' días programados</p></div>'+btn('⋯','habit-edit','icon-btn','data-id="'+esc(h.id)+'" aria-label="Editar '+esc(h.name)+'"')+'</header><div class="habit-cal-rate"><strong>'+(rate===null?'—':rate+'%')+'</strong><div class="habit-cal-progress" role="progressbar" aria-label="Cumplimiento mensual" aria-valuemin="0" aria-valuemax="100" '+(rate===null?'':'aria-valuenow="'+rate+'"')+'><span style="width:'+(rate??0)+'%"></span></div></div><div class="habit-cal-weekdays" aria-hidden="true">'+weekdayShort.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="habit-cal-grid">'+cells+'</div></article>';
  }).join('')+'</div>';
}
function habitMatrix(d){
  const dates=monthDates(d),start=dates[0],last=dates.length,habits=st.habits;
  const minimum=166+Math.max(1,habits.length)*138;
  let out='<div class="habit-matrix-scroll" tabindex="0" aria-label="Seguimiento mensual de hábitos"><table class="habit-matrix" style="min-width:'+minimum+'px"><colgroup><col class="habit-date-col">'+habits.map(()=>'<col class="habit-track-col">').join('')+'</colgroup><thead><tr><th scope="col" class="habit-date-header">Día</th>'+habits.map(h=>habitHeader(h,start,last)).join('')+'</tr></thead><tbody>';
  for(let i=0;i<last;i++){
    const day=dates[i];
    out+='<tr class="habit-date-row '+(day===d?'selected':'')+(day===today()?' is-today':'')+'"><th scope="row" class="habit-date-cell"><button type="button" class="habit-date-btn" data-action="day-from-year" data-date="'+day+'" '+(day===d?'aria-current="date"':'')+'><span class="habit-day-number">'+String(i+1).padStart(2,'0')+'</span><span class="habit-weekday">'+esc(format(day,{weekday:'long'}))+(day===today()?'<span class="habit-today-tag">Hoy</span>':'')+'</span></button></th>'+habits.map(h=>habitCell(h,day)).join('')+'</tr>';
  }
  return out+'</tbody></table></div>';
}
function monthList(d){
  return trackingMonthControls(d)+'<div class="habit-tracker-toolbar"><div class="calendar-switch" aria-label="Vista de hábitos">'+[['calendars','Calendarios'],['matrix','Tabla']].map(([id,label])=>'<button type="button" data-action="habit-view" data-id="'+id+'" class="'+(habitViewMode===id?'active':'')+'" aria-pressed="'+(habitViewMode===id)+'">'+label+'</button>').join('')+'</div>'+btn('Ver resumen','monthly-summary-jump','ghost')+'</div>'+
    (!st.habits.length?'<p class="habit-empty muted">Agrega tu primer hábito para comenzar el seguimiento.</p>':(habitViewMode==='calendars'?habitCalendarCards(d):habitMatrix(d))+
    '<div class="habit-legend" aria-label="Leyenda de hábitos"><span><i class="habit-day-box checked" aria-hidden="true">✓</i>Cumplido</span><span><i class="habit-day-box" aria-hidden="true"></i>Sin marcar</span><span><i class="habit-legend-dash" aria-hidden="true">—</i>No programado</span></div><p class="muted habit-count-note">Los porcentajes cuentan los días programados hasta hoy. Pincha un día para marcarlo o desmarcarlo.</p>');
}
function navigateTrackerMonth(day,source){
  const block=source.closest('.monthly-report,.monthly-card'),selector=block?.classList.contains('monthly-report')?'.monthly-report':'.monthly-card',top=block?.getBoundingClientRect().top;
  selected=day;render();
  if(top!==undefined){const next=$(selector);if(next)window.scrollBy(0,next.getBoundingClientRect().top-top)}
}
function toggleHabitDay(id,d){
  const h=st.habits.find(x=>x.id===id);
  if(!h||!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(date(d))||(!habitDue(h,d)&&!h.done?.includes(d)))return;
  const scroll=$('.habit-matrix-scroll'),left=scroll?.scrollLeft||0,top=scroll?.scrollTop||0,y=window.scrollY||0;
  change(s=>{const a=h.done||[];h.done=a.includes(d)?a.filter(day=>day!==d):[...a,d]});
  const newScroll=$('.habit-matrix-scroll');if(newScroll){newScroll.scrollLeft=left;newScroll.scrollTop=top;}
  window.scrollTo(0,y);
  const button=[...document.querySelectorAll('[data-action="habit-day-toggle"]')].find(el=>el.dataset.id===id&&el.dataset.date===d);button?.focus({preventScroll:true});
}
function bottleMarkup(water,goal){
  const fill=percent(water,goal);
  return '<div class="bottle-visual" role="img" aria-label="Botella al '+fill+' por ciento"><div class="bottle-cap"></div><div class="bottle-neck"></div><div class="bottle-body"><div class="bottle-liquid" style="height:'+fill+'%"></div><div class="bottle-mark mark-top"></div><div class="bottle-mark mark-middle"></div><div class="bottle-mark mark-bottom"></div><div class="bottle-shine"></div></div></div>';
}
function bookMarkup(pages,goal){
  const fill=percent(pages,goal);
  return '<div class="book-visual" role="img" aria-label="Libro al '+fill+' por ciento de la meta"><div class="book-page left"><span class="book-fill" style="height:'+fill+'%"></span><span class="page-lines"></span></div><div class="book-page right"><span class="book-fill" style="height:'+fill+'%"></span><span class="page-lines"></span></div></div>';
}
function readingName(r){
  return r.readingTitle||(selected>=today()&&r.pages===0?st.settings.readingTitle:'')||'';
}
const moodOptions=['Muy bajo','Bajo','Normal','Bien','Excelente'];
const energyOptions=['Muy baja','Baja','Media','Alta','Muy alta'];
function checkinOptions(field,options,value){
  const energy=field==='energy';
  const groupTitle=energy?'Energía':'Estado de ánimo';
  return '<div class="checkin-group" role="radiogroup" aria-label="'+groupTitle+'"><span class="checkin-group-title">'+groupTitle+'</span><div class="checkin-options">'+options.map((opt,i)=>{
    const name=opt,label='<span class="checkin-label">'+esc(name)+'</span>';
    const icon=energy?'<span class="energy-battery" aria-hidden="true" data-bars="'+i+'">'+Array.from({length:i},()=>'<span class="energy-segment"></span>').join('')+'</span>':'<span class="mood-face face-'+i+'" aria-hidden="true"><span class="face-mouth"></span></span>';
    return '<label class="checkin-option"><input type="radio" name="'+field+'" value="'+esc(name)+'" '+(name===value?'checked':'')+'><span class="checkin-choice">'+(energy?icon+label:label+icon)+'</span></label>';
  }).join('')+'</div></div>';
}
// El historial se obtiene de los registros guardados: no crea hábitos
// duplicados ni cambia el formato de datos que se sincroniza en Supabase.
const dailyGoalTypes=[
  {id:'water',name:'Agua',field:'water',target:'waterGoal',color:'#50a9f5',unit:'L'},
  {id:'sleep',name:'Sueño',field:'sleep',target:'sleepGoal',color:'#b59bff',unit:'h'},
  {id:'pages',name:'Lectura',field:'pages',target:'pagesGoal',color:'#54ca91',unit:'pág.'},
  {id:'movement',name:'Movimiento',field:'moveKm',target:null,color:'#f3ad58',unit:'km'}
];
function dailyGoalStatus(day){
  const r=rec(day);
  return dailyGoalTypes.map(g=>{
    const value=Number(r[g.field])||0, target=g.target?Number(st.settings[g.target]):null;
    const legacy=g.id==='movement'&&value===0&&Number(r.move)>0;
    const met=g.target?target>0&&value>=target:value>0||legacy;
    const summary=g.target?(met?'meta cumplida':value>0||(g.id==='sleep'&&st.records[day]?.sleepLogged)?'meta pendiente':'sin registro'):(met?'registrado':'sin registro');
    return {...g,value,target,met,summary,legacy};
  });
}
function dailyGoalCalendar(day){
  const dates=monthDates(day),start=dates[0],offset=(date(start).getDay()+6)%7,total=Math.ceil((offset+dates.length)/7)*7;
  const results=new Map(dates.map(d=>[d,dailyGoalStatus(d)]));
  const counts=dailyGoalTypes.map((g,i)=>dates.filter(d=>results.get(d)[i].met).length);
  const dayCells=Array.from({length:total},(_,i)=>{
    const d=shift(start,i-offset),inMonth=d.slice(0,7)===start.slice(0,7);
    if(!inMonth)return '<span class="goal-calendar-day outside" aria-hidden="true"></span>';
    const marks=results.get(d),goalCount=marks.slice(0,3).filter(g=>g.met).length;
    const labels=marks.map(g=>g.name+': '+(g.legacy?numberES(rec(d).move)+' min (registro anterior)':numberES(g.value)+' '+g.unit)+' · '+g.summary).join('; ');
    const aria=format(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+goalCount+' de 3 metas cumplidas. '+labels;
    return '<button type="button" class="goal-calendar-day '+(d===today()?'is-today ':'')+(d===day?'is-selected ':'')+(goalCount===3?'all-goals':'')+'" data-action="goal-calendar-date" data-date="'+d+'" aria-pressed="'+(d===day)+'" aria-label="'+esc(aria)+'" title="'+esc(aria)+'"><span class="goal-day-number">'+date(d).getDate()+'</span><span class="goal-day-markers" aria-hidden="true">'+marks.map(g=>'<i class="goal-day-dot'+(g.met?' met':'')+'" data-goal="'+g.id+'" style="--goal-color:'+g.color+'"></i>').join('')+'</span></button>';
  }).join('');
  const chosen=results.get(day)||dailyGoalStatus(day);
  return '<aside class="card goal-month-card" aria-label="Metas diarias del mes"><div class="goal-month-title"><div><span class="goal-month-kicker">Seguimiento</span><h2>Metas del mes</h2></div>'+btn('Hoy','goal-calendar-now','ghost','aria-label="Ir al día de hoy"')+'</div><div class="goal-month-navigation">'+btn('‹','goal-calendar-prev','icon-btn','aria-label="Mes de metas anterior"')+'<strong>'+esc(format(day,{month:'long',year:'numeric'}))+'</strong>'+btn('›','goal-calendar-next','icon-btn','aria-label="Mes de metas siguiente"')+'</div><div class="goal-calendar-weekdays" aria-hidden="true">'+['L','M','X','J','V','S','D'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="goal-calendar-grid">'+dayCells+'</div><div class="goal-month-legend" aria-label="Días cumplidos durante el mes">'+dailyGoalTypes.map((g,i)=>'<div class="goal-legend-item" style="--goal-color:'+g.color+'"><span class="goal-legend-dot" aria-hidden="true"></span><span>'+g.name+(g.target?'':'<small>Registro</small>')+'</span><strong>'+counts[i]+' <small>'+(counts[i]===1?'día':'días')+'</small></strong></div>').join('')+'</div><div class="goal-selected-summary"><strong>'+esc(format(day,{day:'numeric',month:'short'}))+' · '+chosen.slice(0,3).filter(g=>g.met).length+'/3 metas</strong><span>'+chosen.filter(g=>g.met).map(g=>g.name).join(' · ')+(chosen.some(g=>g.met)?'':'Sin metas cumplidas')+'</span></div><p class="goal-month-footnote">Según tus metas actuales. Movimiento indica días con registro, no una meta.</p></aside>';
}
function goToGoalCalendarDate(day){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||isNaN(date(day))||iso(date(day))!==day)return;
  const y=window.scrollY||0;
  selected=day;render();window.scrollTo(0,y);
}
// El resumen se deriva del calendario y los registros existentes, incluso de meses anteriores.
function monthlyReportData(d){
  const days=elapsedMonthDates(d),rows=days.map(day=>({day,r:rec(day),goals:dailyGoalStatus(day)}));
  const habitStats=st.habits.map(h=>({id:h.id,name:h.name,...habitMonthStats(h,d)}));
  const done=habitStats.reduce((n,h)=>n+h.done,0),due=habitStats.reduce((n,h)=>n+h.due,0);
  const sum=field=>rows.reduce((n,x)=>n+(Number(x.r[field])||0),0);
  const positive=field=>rows.filter(x=>Number(x.r[field])>0).length;
  const goalsMet=id=>rows.filter(x=>x.goals.some(g=>g.id===id&&g.met)).length;
  const sleepDays=rows.filter(x=>st.records[x.day]?.sleepLogged||Number(x.r.sleep)>0).length;
  const ratings=(field,options)=>options.map(label=>({label,count:rows.filter(x=>x.r[field]===label).length}));
  return {days,habitStats,done,due,water:sum('water'),waterDays:positive('water'),waterMet:goalsMet('water'),
    sleep:sum('sleep'),sleepDays,sleepMet:goalsMet('sleep'),pages:sum('pages'),readingDays:positive('pages'),pagesMet:goalsMet('pages'),
    km:sum('moveKm'),kmDays:positive('moveKm'),legacyMinutes:sum('move'),legacyDays:positive('move'),
    mood:ratings('mood',moodOptions),energy:ratings('energy',energyOptions)};
}
// Gráficos diarios: se calculan desde los registros existentes sin escribir datos nuevos.
const ratingColors=['#e27a8a','#e8ac78','#a3a0bf','#75c4bc','#74c993'];
function reportTimeline(d,id){
  const rating=id==='mood'||id==='energy',options=id==='mood'?moodOptions:energyOptions;
  return monthDates(d).map(day=>{
    const future=day>today(),r=rec(day);
    let value=null,label='Sin registro';
    if(future)return {day,value,label:'Fecha futura',future};
    if(id==='habits'){
      const due=st.habits.filter(h=>habitDue(h,day)||h.done?.includes(day));
      const done=due.filter(h=>h.done?.includes(day)).length;
      if(due.length){value=100*done/due.length;label=done+' de '+due.length+' hábitos · '+Math.round(value)+'%'}
      else label='Sin hábitos programados';
    }else if(rating){
      const index=options.indexOf(r[id]);if(index>=0){value=index;label=options[index]}
    }else{
      const field=id==='movement'?'moveKm':id,n=Number(r[field])||0;
      const logged=n>0||(id==='sleep'&&st.records[day]?.sleepLogged)||(id==='pages'&&!!r.readingTitle);
      if(logged){
        value=n;
        label=numberES(n)+' '+({water:'L',sleep:'h',pages:'pág.',movement:'km'}[id]);
        if(id==='pages'&&r.readingTitle)label+=' · '+r.readingTitle;
      }else if(id==='movement'&&Number(r.move)>0)label=numberES(r.move)+' min · registro antiguo sin distancia';
      else if(id==='water')label='Sin consumo registrado';
      else if(id==='movement')label='Sin distancia registrada';
      else if(id==='pages')label='Sin lectura registrada';
    }
    return {day,value,label,future:false};
  });
}
function chartCeiling(n){
  if(!Number.isFinite(n)||n<=0)return 1;
  const magnitude=10**Math.floor(Math.log10(n));
  return ([1,2,2.5,5,10].find(x=>x*magnitude>=n)||10)*magnitude;
}
function reportPlot(d,id,title,color,target=null){
  const series=reportTimeline(d,id),length=series.length,categorical=id==='mood'||id==='energy';
  const options=id==='mood'?moodOptions:energyOptions;
  const recorded=series.filter(x=>x.value!==null),max=id==='habits'?100:categorical?4:chartCeiling(Math.max(1,target||0,...recorded.map(x=>x.value)));
  const position=v=>categorical?6+(v/4)*88:clamp(v/max*100,0,100);
  const ticks=categorical?options.map((label,i)=>({label,pos:position(i)})):[0,.25,.5,.75,1].map(f=>({label:numberES(max*f)+(id==='habits'?'%':''),pos:100*f}));
  const chosen=series.find(x=>x.day===reportDay)||series[0];
  const goal=target!==null&&target>0&&!categorical?'<span class="trend-goal-line" style="bottom:'+position(target)+'%" aria-hidden="true"></span>':'';
  // Las líneas de ánimo y energía se interrumpen cuando no existe registro.
  const segments=categorical?series.map((x,i)=>{
    const next=series[i+1];if(x.value===null||!next||next.value===null)return '';
    const a=100-position(x.value),b=100-position(next.value);
    return '<span class="trend-link" style="left:'+((i+.5)/length*100)+'%;width:'+(100/length)+'%;--from:'+a+'%;--to:'+b+'%" aria-hidden="true"></span>';
  }).join(''):'';
  const points=series.map(x=>{
    const missing=x.value===null,active=x.day===chosen.day,
      state=(active?' selected':'')+(x.future?' future':missing?' missing':' recorded'),
      label=format(x.day,{day:'numeric',month:'short'})+' · '+x.label;
    const mark=missing?'':categorical?'<i class="trend-dot" style="bottom:'+position(x.value)+'%;--point-color:'+ratingColors[x.value]+'"></i>':
      '<i class="trend-bar'+(target!==null&&x.value>=target?' achieved':'')+'" style="height:'+position(x.value)+'%"></i>';
    return '<button type="button" tabindex="-1" class="trend-day'+state+'" data-action="report-chart-day" data-date="'+x.day+'" title="'+esc(label)+'" aria-label="'+esc(title+' · '+label)+'" aria-pressed="'+active+'">'+mark+'</button>';
  }).join('');
  const axis=series.map((x,i)=>'<span'+((i===0||(i+1)%5===0||i===length-1)?'':' aria-hidden="true"')+'>'+((i===0||(i+1)%5===0||i===length-1)?i+1:'')+'</span>').join('');
  return '<div class="trend-chart '+(categorical?'categorical':'numeric')+'" style="--days:'+length+';--plot-color:'+color+'" aria-label="'+esc(title)+' por día"><div class="trend-yaxis" aria-hidden="true">'+ticks.map(t=>'<span style="bottom:'+t.pos+'%">'+esc(t.label)+'</span>').join('')+'</div><div class="trend-area"><div class="trend-gridlines" aria-hidden="true">'+ticks.map(t=>'<span style="bottom:'+t.pos+'%"></span>').join('')+goal+'</div>'+segments+'<div class="trend-points">'+points+'</div></div><div class="trend-axis-spacer"></div><div class="trend-xaxis" aria-hidden="true">'+axis+'</div></div>'+
    '<div class="trend-detail" aria-live="polite"><span>'+esc(format(chosen.day,{day:'numeric',month:'short'}))+'</span><strong>'+esc(chosen.label)+'</strong></div>';
}
function reportGoalLegend(met,total,goal,unit){
  return '<div class="trend-goal-legend"><span><i aria-hidden="true"></i>Meta diaria: '+numberES(goal)+' '+esc(unit)+'</span><strong>'+met+' de '+total+' días cumplidos</strong></div>';
}
function reportMetricChart(d,{id,title,color,value,unit,detail,target=null,met=0,total=0}){
  return '<article class="card trend-card" style="--report-color:'+color+'"><header class="trend-card-head"><h2><i aria-hidden="true"></i>'+esc(title)+'</h2><div class="trend-stat">'+esc(value)+(unit?'<small>'+esc(unit)+'</small>':'')+'</div><p class="muted">'+esc(detail)+'</p></header>'+reportPlot(d,id,title,color,target)+(target!==null?reportGoalLegend(met,total,target,unit):'')+'</article>';
}
function reportRatingChart(d,id,title,color,counts){
  const total=counts.reduce((n,x)=>n+x.count,0);
  const distribution='<div class="report-rating-distribution">'+counts.map((x,i)=>'<div class="report-rating-row"><span>'+esc(x.label)+'</span><div class="report-rating-track"><span style="width:'+percent(x.count,total)+'%;background:'+ratingColors[i]+'"></span></div><strong>'+x.count+'</strong></div>').join('')+'</div>';
  return '<article class="card trend-card rating-trend-card" style="--report-color:'+color+'"><header class="trend-card-head"><h2><i aria-hidden="true"></i>'+esc(title)+'</h2><div class="trend-stat">'+total+'<small>días registrados</small></div><p class="muted">Evolución diaria</p></header>'+reportPlot(d,id,title,color)+distribution+'</article>';
}
function setReportMonth(day,chosen=null){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||isNaN(date(day))||iso(date(day))!==day)return false;
  reportMonth=day.slice(0,7)+'-01';
  const days=monthDates(reportMonth);
  reportDay=chosen&&days.includes(chosen)?chosen:days.includes(today())?today():days[0]>today()?days[0]:days.at(-1);
  return true;
}
function setReportDay(day){
  if(!monthDates(reportMonth).includes(day))return;
  reportDay=day;const y=window.scrollY||0;render();window.scrollTo(0,y);
}
function reportView(){
  const d=reportMonth,m=monthlyReportData(d),n=m.days.length,settings=st.settings;
  const dates=monthDates(d),current=d.slice(0,7)===today().slice(0,7);
  const period=!n?'Mes futuro':current?'Hasta hoy · '+n+' de '+dates.length+' días':'Mes completo · '+n+' días';
  const habitList=m.habitStats.length?'<div class="report-habits-list">'+m.habitStats.map(h=>'<div class="report-habit-line"><span>'+esc(h.name)+'</span><div class="report-progress-track" aria-hidden="true"><span style="width:'+(h.rate??0)+'%"></span></div><strong>'+h.done+'/'+h.due+'</strong><span class="report-habit-percent">'+(h.rate===null?'—':h.rate+'%')+'</span></div>').join('')+'</div>':'<p class="report-no-data">Todavía no tienes hábitos creados.</p>';
  const monthControl='<div class="report-month-nav">'+btn('‹','report-prev','icon-btn','aria-label="Mes anterior"')+'<strong>'+esc(format(d,{month:'long',year:'numeric'}))+'</strong>'+btn('›','report-next','icon-btn','aria-label="Mes siguiente"')+btn('Este mes','report-now','ghost')+'</div>';
  return '<div class="report-dashboard" id="monthly-summary"><section class="card report-toolbar"><div><p class="report-period muted">'+esc(period)+'</p>'+monthControl+'</div><div class="report-day-control"><label for="report-day-picker">Consultar día</label><input id="report-day-picker" type="date" min="'+dates[0]+'" max="'+dates.at(-1)+'" value="'+reportDay+'"></div></section>'+
    '<section class="card report-habit-chart" style="--report-color:var(--accent)"><div class="trend-card-head"><h2><i aria-hidden="true"></i>Hábitos</h2><div class="trend-stat">'+(m.due?percent(m.done,m.due)+'%':'—')+'<small>cumplimiento mensual</small></div><p class="muted">'+m.done+' de '+m.due+' cumplimientos programados</p></div><div class="report-habit-chart-layout"><div>'+reportPlot(d,'habits','Hábitos','var(--accent)')+'</div><div class="report-habit-breakdown"><h3>Cumplimiento por hábito</h3>'+habitList+'</div></div></section>'+
    '<div class="report-charts-grid">'+
    reportMetricChart(d,{id:'water',title:'Agua',color:'#50a9f5',value:numberES(m.water),unit:'L',detail:'Total del mes · '+m.waterDays+' días con consumo',target:settings.waterGoal,met:m.waterMet,total:n})+
    reportMetricChart(d,{id:'sleep',title:'Sueño',color:'#b59bff',value:m.sleepDays?numberES(m.sleep/m.sleepDays):'—',unit:'h',detail:m.sleepDays?'Promedio de '+m.sleepDays+' días registrados':'Sin registros de sueño',target:settings.sleepGoal,met:m.sleepMet,total:n})+
    reportMetricChart(d,{id:'pages',title:'Lectura',color:'#54ca91',value:numberES(m.pages),unit:'pág.',detail:'Total del mes · '+m.readingDays+' días de lectura',target:settings.pagesGoal,met:m.pagesMet,total:n})+
    reportMetricChart(d,{id:'movement',title:'Movimiento',color:'#f3ad58',value:numberES(m.km),unit:'km',detail:'Total del mes · '+m.kmDays+' días con distancia'+(m.legacyDays?' · '+numberES(m.legacyMinutes)+' min de registros antiguos':'')})+
    reportRatingChart(d,'mood','Estado de ánimo','#f091b7',m.mood)+reportRatingChart(d,'energy','Energía','#ebc36f',m.energy)+'</div>'+
    '<p class="report-footnote muted">Pincha una fecha en cualquier gráfico o elige un día arriba para ver el registro exacto. Los espacios vacíos indican días sin datos, sin hábitos programados o futuros. El resumen usa las metas y los horarios de hábitos actuales; no se cuentan los días futuros. El movimiento no tiene meta y los registros antiguos en minutos no se convierten a kilómetros.</p></div>';
}
function todayView(){const tasks=agendaTasks(selected),done=tasks.filter(t=>t.done).length,pr=tasks.filter(t=>t.priority),r=rec(),s=st.settings;let greeting=selected===today()?(new Date().getHours()<12?'Buenos días':new Date().getHours()<19?'Buenas tardes':'Buenas noches'):'Tu agenda';
return '<div class="grid"><section class="card hero span8"><div><div class="eyebrow">'+esc(format(selected,{weekday:'long',year:'numeric'}))+'</div><div class="date-number">'+date(selected).getDate()+' <span>'+esc(format(selected,{month:'long'}))+'</span></div><p>'+greeting+(s.name?', '+esc(s.name):'')+'.</p><p>'+done+' de '+tasks.length+' tareas completadas</p></div>'+ring(percent(done,tasks.length),percent(done,tasks.length)+'%','del plan')+'</section>'+
card('Enfoque del día','★',(pr.length?pr.slice(0,3).map(t=>taskRow(t)).join(''):'<p class="empty">Marca hasta tres tareas como prioridad para enfocar tu día.</p>')+btn('Elegir prioridades','task-add','ghost'), 'span4 full-mobile')+
card('Mi agenda','▦',agendaList(tasks,selected),'span7 task-card agenda-card','',btn('+ Nueva tarea','task-add','btn agenda-add','aria-label="Nueva tarea"'))+
card('Captura rápida','✎','<form data-form="capture" class="stack"><textarea name="text" id="capture-text" placeholder="Estudio desde el lunes 21 hasta el viernes 25 de diciembre&#10;Cumpleaños de mi perro miércoles 30&#10;Dentista martes 16:00" required></textarea>'+captureCategorySelect()+'<div class="row between">'+btn('♩ Dictar','dictate','ghost')+'<button class="btn">Organizar</button></div><p data-capture-error role="alert" class="muted danger" hidden></p></form><p class="muted" style="margin-top:8px">Una actividad por línea. Usa «desde… hasta…» para varios días. Sin fecha, se agrega al día seleccionado.</p>','span5')+
'<div class="daily-metrics-zone span12"><div class="daily-metric-cards">'+card('Agua','◉','<div class="water-visual-row">'+bottleMarkup(r.water,s.waterGoal)+'<div class="water-summary"><div class="water-value" aria-live="polite"><span class="metric">'+numberES(r.water)+'</span><span class="water-unit">L</span></div><div class="water-counter">'+btn('−','metric','water-step','data-field="water" data-delta="-1" aria-label="Restar un litro" '+(r.water<=0?'disabled':''))+btn('+','metric','water-step water-plus','data-field="water" data-delta="1" aria-label="Sumar un litro"')+'</div><div class="water-caption muted">Meta: '+numberES(s.waterGoal)+' L · '+percent(r.water,s.waterGoal)+'%</div></div></div>'+progress(r.water,s.waterGoal),'span3 water-card metric-card full-mobile')+
card('Sueño','☾','<div class="row between"><div class="metric">'+numberES(r.sleep)+'<small> h</small></div>'+btn('Registrar','sleep-edit','ghost')+'</div>'+sleepWeek(selected),'span3 sleep-card metric-card full-mobile')+
card('Movimiento','↗','<div class="movement-content"><div class="movement-icon" aria-hidden="true"><span class="walk-head"></span><span class="walk-body"></span><span class="walk-arm arm-left"></span><span class="walk-arm arm-right"></span><span class="walk-leg leg-left"></span><span class="walk-leg leg-right"></span></div><div><div class="metric">'+numberES(r.moveKm)+'<small> km</small></div><span class="muted">Distancia recorrida</span></div></div>'+(r.move>0?'<p class="muted legacy-movement">Registro anterior: '+numberES(r.move)+' min</p>':'')+'<div class="metric-footer">'+btn('Registrar','movement-edit','btn')+'</div>','span3 movement-card metric-card full-mobile')+
card('Lectura','▤','<div class="reading-title">'+esc(readingName(r)||'¿Qué estás leyendo?')+'</div><div class="reading-content">'+bookMarkup(r.pages,s.pagesGoal)+'<div><div class="metric">'+numberES(r.pages)+'<small>/'+numberES(s.pagesGoal)+' pág.</small></div><span class="muted">'+percent(r.pages,s.pagesGoal)+'% de la meta</span></div></div>'+progress(r.pages,s.pagesGoal)+'<div class="metric-footer reading-actions">'+btn('Registrar','reading-edit','btn')+btn('Meta','reading-goal','ghost')+'</div>','span3 reading-card metric-card full-mobile')+'</div>'+dailyGoalCalendar(selected)+'</div>'+
card('Chequeo personal','✧','<form data-form="checkin" class="checkin visual-checkin">'+checkinOptions('mood',moodOptions,r.mood)+checkinOptions('energy',energyOptions,r.energy)+'<button class="btn">Guardar chequeo</button></form>','span12 checkin-card')+
card('Tu mes en días · Hábitos','▦',monthList(selected),'span12 monthly-card','',btn('+ Nuevo hábito','habit-add','btn','aria-label="Nuevo hábito"'))+'</div>'}
function calendarToolbar(){
  const anchor=calendarMode==='week'?week:calendarAnchor,days=calendarMode==='week'?Array.from({length:7},(_,i)=>shift(week,i)):monthDates(anchor),tasks=days.flatMap(d=>visibleCalendarTasks(d));
  const label=calendarMode==='week'?format(week,{day:'numeric',month:'short'})+' – '+format(shift(week,6),{day:'numeric',month:'short',year:'numeric'}):format(calendarAnchor,{month:'long',year:'numeric'});
  return '<section class="card calendar-toolbar"><div class="calendar-period"><div class="calendar-period-title">'+esc(label)+'</div><div class="calendar-period-summary">'+tasks.length+' '+(tasks.length===1?'tarea':'tareas')+' · '+tasks.filter(t=>t.done).length+' completadas</div></div><div class="calendar-toolbar-actions"><div class="calendar-nav">'+btn('‹','calendar-prev','icon-btn','aria-label="Período anterior"')+btn('Hoy','calendar-now','ghost')+btn('›','calendar-next','icon-btn','aria-label="Período siguiente"')+'</div><div class="calendar-switch" aria-label="Vista del calendario"><button type="button" data-action="calendar-mode" data-id="week" aria-pressed="'+(calendarMode==='week')+'" class="'+(calendarMode==='week'?'active':'')+'">Semana</button><button type="button" data-action="calendar-mode" data-id="month" aria-pressed="'+(calendarMode==='month')+'" class="'+(calendarMode==='month'?'active':'')+'">Mes</button></div></div></section>';
}
function weeklyCalendar(){
  return '<div class="calendar-week">'+Array.from({length:7},(_,i)=>{
    const d=shift(week,i),tasks=visibleCalendarTasks(d),done=tasks.filter(t=>t.done).length;
    return '<section class="calendar-week-day '+(d===today()?'is-today':'')+'"><div class="calendar-day-label"><button class="calendar-date-link" data-action="day-from-year" data-date="'+d+'" aria-label="Abrir '+esc(format(d,{weekday:'long',day:'numeric',month:'long'}))+'"><span class="calendar-week-number">'+date(d).getDate()+'</span><span class="calendar-week-meta"><strong>'+esc(format(d,{weekday:'long'}))+'</strong><small>'+esc(format(d,{month:'long'}))+'</small></span></button>'+(d===today()?'<span class="calendar-today-pill">Hoy</span>':'')+'</div><div class="calendar-week-tasks">'+(tasks.length?tasks.map(agendaRow).join(''):'<span class="calendar-empty-day">Sin tareas</span>')+'</div><div class="calendar-day-actions"><span class="calendar-day-count">'+(tasks.length?done+'/'+tasks.length:'')+'</span>'+btn('+','task-add','calendar-add-day','data-date="'+d+'" aria-label="Añadir tarea al '+esc(format(d,{day:'numeric',month:'long'}))+'"')+'</div></section>';
  }).join('')+'</div>';
}
function selectableMonthEvent(t){
  const picked=selectedActivityIDs.has(t.id);
  return '<button type="button" class="month-event activity-option '+(t.done?'completed ':'')+(picked?'activity-selected':'')+'" style="--task-color:'+taskColor(t)+'" data-action="activity-select" data-id="'+esc(t.id)+'" aria-pressed="'+picked+'" aria-label="Seleccionar actividad '+esc(t.title)+'" title="'+esc(t.title+' · '+taskCategory(t).name)+'"><span class="month-event-title">'+(t.time?'<span class="month-event-time">'+esc(t.time)+'</span>':'')+esc(t.title)+'</span>'+'<span class="activity-mark" aria-hidden="true">'+(picked?'✓':'')+'</span>'+'</button>';
}
function monthlyCalendar(){
  const days=monthDates(calendarAnchor),start=days[0],offset=(date(start).getDay()+6)%7,total=Math.ceil((offset+days.length)/7)*7,first=shift(start,-offset);
  return '<section class="card calendar-month-card"><p class="month-scroll-hint">Desliza horizontalmente para ver todos los días.</p><div class="calendar-month-scroll" tabindex="0" aria-label="Calendario mensual detallado"><div class="calendar-month-grid"><div class="calendar-month-weekdays">'+weekdayNames.map((name,i)=>'<div><span class="calendar-weekday-full">'+name+'</span><span class="calendar-weekday-mini">'+['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'][i]+'</span></div>').join('')+'</div><div class="calendar-month-days">'+Array.from({length:total},(_,i)=>{
    const d=shift(first,i),inside=d.slice(0,7)===start.slice(0,7),tasks=inside?visibleCalendarTasks(d):[],done=tasks.filter(t=>t.done).length;
    return '<section class="calendar-month-day '+(!inside?'outside':'')+(d===today()?' is-today':'')+'"><div class="month-cell-top"><button class="month-cell-date" type="button" data-action="day-from-year" data-date="'+d+'" aria-label="Abrir '+esc(format(d,{weekday:'long',day:'numeric',month:'long'}))+'">'+date(d).getDate()+'</button>'+(inside?btn('+','task-add','month-cell-add','data-date="'+d+'" aria-label="Nueva tarea para '+esc(format(d,{day:'numeric',month:'long'}))+'"'):'')+'</div>'+(inside&&tasks.length?'<div class="month-event-list">'+tasks.map(selectableMonthEvent).join('')+'</div><button class="month-mobile-count" data-action="day-from-year" data-date="'+d+'" aria-label="'+tasks.length+' tareas, '+done+' completadas"><span></span>'+tasks.length+'</button>':'')+'</section>';
  }).join('')+'</div></div></div></section>';
}
// En pantallas estrechas los días son botones compactos; la agenda de la fecha
// elegida usa las mismas tareas, estados, filtros y operaciones que el PC.
function compactCalendar(){
  const month=calendarMode==='month',anchor=calendarAnchor;
  const days=month?monthDates(anchor):Array.from({length:7},(_,i)=>shift(week,i));
  const start=days[0],offset=month?(date(start).getDay()+6)%7:0,total=month?Math.ceil((offset+days.length)/7)*7:7;
  const cells=Array.from({length:total},(_,i)=>{
    const d=shift(start,i-offset),inside=!month||d.slice(0,7)===anchor.slice(0,7);
    if(!inside)return '<span class="compact-day outside" aria-hidden="true">'+date(d).getDate()+'</span>';
    const tasks=visibleCalendarTasks(d),done=tasks.filter(t=>t.done).length,colors=[...new Set(tasks.map(taskColor))];
    const indicators=colors.slice(0,3).map(c=>'<i style="--dot-color:'+esc(c)+'"></i>').join('')+(colors.length>3?'<i class="compact-more"></i>':'');
    return '<button type="button" class="compact-day '+(d===today()?'is-today ':'')+(d===anchor?'is-selected ':'')+(tasks.length&&done===tasks.length?'all-done':'')+'" data-action="calendar-day-select" data-date="'+d+'" aria-pressed="'+(d===anchor)+'" aria-label="'+esc(format(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+', '+tasks.length+' tareas, '+done+' completadas')+'"><span class="compact-day-top"><strong>'+date(d).getDate()+'</strong>'+(tasks.length?'<small>'+tasks.length+'</small>':'')+'</span><span class="compact-day-indicators" aria-hidden="true">'+indicators+'</span></button>';
  }).join('');
  return '<section class="card compact-calendar-card" aria-label="'+(month?'Calendario mensual':'Calendario semanal')+'"><div class="compact-weekdays">'+['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="compact-days">'+cells+'</div></section>'+compactDayAgenda(anchor);
}
function compactDayAgenda(d){
  const tasks=visibleCalendarTasks(d),done=tasks.filter(t=>t.done).length;
  return '<section class="card compact-agenda" aria-label="Actividades de la fecha seleccionada"><div class="compact-agenda-head"><div><span class="compact-agenda-eyebrow">'+(d===today()?'Hoy · ':'')+esc(format(d,{weekday:'long'}))+'</span><h2>'+esc(format(d,{day:'numeric',month:'long'}))+'</h2><p>'+tasks.length+' '+(tasks.length===1?'actividad':'actividades')+' · '+done+' completadas</p></div><div class="compact-agenda-actions">'+btn('+ Tarea','task-add','btn','data-date="'+d+'" aria-label="Añadir tarea al día seleccionado"')+btn('Abrir día','day-from-year','ghost','data-date="'+d+'"')+'</div></div><div class="compact-agenda-tasks">'+(tasks.length?tasks.map(agendaRow).join(''):'<div class="compact-agenda-empty"><span aria-hidden="true">◷</span><p>Sin actividades para este día.</p></div>')+'</div></section>';
}
function weekView(){
  const compact=isCompactCalendar();
  return '<div class="calendar-view'+(compact?' mobile-calendar-view':'')+'">'+calendarToolbar()+categoryFilters()+(compact?compactCalendar():'<p class="calendar-select-hint">Pincha una tarea para seleccionar solo ese día. Puedes pinchar otras o usar Mayús + clic para seleccionar un tramo.</p>'+(calendarMode==='month'?monthlyCalendar():weeklyCalendar()))+'<div class="grid calendar-capture">'+card('Captura rápida','✎','<form data-form="capture" class="stack"><textarea name="text" id="capture-text" placeholder="Estudio desde el lunes 21 hasta el viernes 25 de diciembre" required></textarea>'+captureCategorySelect()+'<div class="row between">'+btn('♩ Dictar','dictate')+'<button class="btn">Organizar</button></div><p data-capture-error role="alert" class="muted danger" hidden></p></form><p class="muted" style="margin-top:8px">Puedes indicar intervalos con «desde… hasta…». Las tareas sin fecha se agregan al '+esc(format(captureBase(),{day:'numeric',month:'long'}))+'.</p>','span12')+'</div></div>';
}
function goalsView(){let gs=st.goals.filter(g=>+g.year===goalYear);return '<div class="week-control">'+btn('←','goal-prev')+'<strong>'+goalYear+'</strong>'+btn('→','goal-next')+btn('+ Nueva meta','goal-add','btn')+'</div><div class="grid">'+(gs.length?gs.map(g=>{let n=g.steps.filter(s=>s.done).length;return card(esc(g.name),'◎','<div class="row between"><small>'+n+' de '+g.steps.length+' pasos</small><strong>'+percent(n,g.steps.length)+'%</strong></div>'+progress(n,g.steps.length)+'<div style="margin-top:12px">'+g.steps.map(s=>'<div class="task"><input type="checkbox" aria-label="'+esc(s.name)+'" data-action="step-toggle" data-id="'+g.id+'" data-step="'+s.id+'" '+(s.done?'checked':'')+'><div class="task-body" '+(s.done?'style="text-decoration:line-through;color:var(--muted)"':'')+'>'+esc(s.name)+'</div>'+btn('×','step-delete','subtle','data-id="'+g.id+'" data-step="'+s.id+'" aria-label="Eliminar paso"')+'</div>').join('')+'</div><form class="goal-form" data-form="step" data-id="'+g.id+'"><input name="text" placeholder="Nuevo paso" required><button class="btn">+</button></form>','span6 goal','',btn('⋯','goal-edit','icon-btn','data-id="'+g.id+'"'))}).join(''):card('Tus metas para '+goalYear,'◎','<p class="empty">Divide lo que quieres conseguir en pasos pequeños y marca tu avance.</p>'+btn('Crear una meta','goal-add','btn'),'span12'))+'</div>'}
function notesView(){return '<div class="grid">'+card('Nueva nota','✎','<form class="stack" data-form="note"><input name="title" placeholder="Título" required><textarea class="large-note" name="text" placeholder="Escribe lo que quieras recordar…" required></textarea><button class="btn">Guardar nota</button></form>','span5')+'<section class="span7 notes">'+(st.notes.length?st.notes.map(n=>card(esc(n.title),'▤','<small>'+esc(n.date)+'</small><p class="note-text" style="margin-top:9px">'+esc(n.text)+'</p>','', 'note',btn('⋯','note-edit','icon-btn','data-id="'+n.id+'"'))).join(''):'<div class="card empty">Aún no tienes notas.</div>')+'</section></div>'}
function wheelAverage(values=st.wheel){return areas.reduce((sum,a)=>sum+Number(values[a]),0)/areas.length}
function radar(values=st.wheel){
  const cx=200,cy=181,r=116,point=(i,n)=>[cx+Math.sin(i*Math.PI/4)*r*n,cy-Math.cos(i*Math.PI/4)*r*n];
  const poly=areas.map((a,i)=>point(i,clamp(values[a],1,10)/10).join(',')).join(' ');
  return '<svg class="radar radar-modern" viewBox="0 0 400 362" role="img" aria-label="Rueda de la vida con ocho puntuaciones">'+[.2,.4,.6,.8,1].map((n,i)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+(r*n)+'" fill="'+(i===4?'color-mix(in srgb,var(--accent) 3%,transparent)':'none')+'" stroke="var(--line)" stroke-opacity="'+(i===4?1:.65)+'" stroke-width="'+(i===4?1.4:1)+'"/>').join('')+areas.map((a,i)=>{
    const [x,y]=point(i,1),[lx,ly]=point(i,1.39);
    return '<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="var(--line)" stroke-width="1"/><text x="'+lx+'" y="'+(ly-4)+'" fill="var(--text)" font-size="12" font-weight="500" text-anchor="middle">'+a+'</text><text x="'+lx+'" y="'+(ly+12)+'" fill="var(--accent)" font-size="13" font-weight="800" text-anchor="middle">'+clamp(values[a],1,10)+'</text>';
  }).join('')+'<polygon points="'+poly+'" fill="var(--accent)" fill-opacity=".24" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>'+areas.map((a,i)=>{const [x,y]=point(i,clamp(values[a],1,10)/10);return '<circle cx="'+x+'" cy="'+y+'" r="4" stroke="var(--panel)" stroke-width="1.5" fill="var(--accent)"/>'}).join('')+'</svg>';
}
function lifeView(){
  return '<div class="grid life-grid">'+card('Rueda de la vida','✧','<div class="wheel-overview"><div><div class="wheel-average"><strong data-wheel-average>'+numberES(Math.round(wheelAverage()*10)/10)+'</strong><span>/ 10</span></div><p class="muted">Promedio de las ocho áreas</p></div><span class="wheel-scale">Escala de 1 a 10</span></div><div id="radar-preview" class="radar-preview">'+radar()+'</div>','span6 life-wheel-card')+
  card('Tu equilibrio','◎','<form data-form="wheel" class="wheel-form"><div class="wheel-controls">'+areas.map(a=>'<label class="wheel-control"><span class="wheel-area">'+a+'</span><input class="wheel-range" type="range" min="1" max="10" step="1" name="'+a+'" value="'+st.wheel[a]+'" data-wheel="'+a+'" style="--range-fill:'+((st.wheel[a]-1)/9*100)+'%" aria-label="'+a+'"><strong class="wheel-value" data-wheel-label="'+a+'">'+st.wheel[a]+'</strong></label>').join('')+'</div><button class="btn">Guardar evaluación</button></form>','span6 life-balance-card')+
  card('Tu año en días','▦','<div class="year-toolbar"><div><strong>'+year+'</strong><span class="muted">Actividad por mes</span></div><div class="row">'+btn('‹','year-prev','icon-btn','aria-label="Año anterior"')+btn('Este año','year-now','ghost')+btn('›','year-next','icon-btn','aria-label="Año siguiente"')+'</div></div>'+yearMap(year),'span12 life-year-card')+'</div>';
}
function settingsView(){const s=st.settings;return '<div class="grid">'+card('Personalización','◈','<div class="themes">'+themes.map((t,i)=>'<button class="theme-tile '+(i===s.theme?'selected':'')+'" data-action="theme" data-id="'+i+'"><span class="swatch" style="background:linear-gradient(90deg,'+t[1]+' 45%,'+t[2]+' 45% 75%,'+t[3]+' 75%)"></span>'+t[0]+'</button>').join('')+'</div><form data-form="appearance" style="margin-top:15px"><div class="settings-row"><label for="name">Tu nombre</label><input id="name" name="name" value="'+esc(s.name)+'" placeholder="Nombre"></div>'+[['accent','Acento',themes[s.theme][3]],['background','Fondo',themes[s.theme][1]],['panel','Tarjetas',themes[s.theme][2]],['text','Texto',themes[s.theme][4]],['muted','Texto secundario',themes[s.theme][5]],['line','Bordes',themes[s.theme][6]],['accent2','Acento secundario',themes[s.theme][3]]].map(([k,l,v])=>'<div class="settings-row"><label for="'+k+'">'+l+'</label><input id="'+k+'" type="color" name="'+k+'" value="'+esc(s[k]||v)+'"></div>').join('')+'<div class="settings-row"><label>Redondeado</label><input name="radius" type="range" min="0" max="32" value="'+s.radius+'"></div><div class="settings-row"><label>Opacidad de tarjetas</label><input name="glass" type="range" min="60" max="100" value="'+s.glass+'"></div><div class="row wrap" style="margin-top:12px"><button class="btn">Aplicar</button>'+btn('Restablecer colores','reset-colors')+'</div></form>','span6')+
categorySettings()+card('Objetivos diarios','◎','<form data-form="targets" class="stack">'+[['waterGoal','Agua (litros)',.25,100],['sleepGoal','Horas de sueño',1,24],['pagesGoal','Páginas de lectura',1,10000]].map(([k,l,min,max])=>'<div class="settings-row"><label>'+l+'</label><input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='waterGoal'?.25:k==='sleepGoal'?.25:1)+'" value="'+s[k]+'" required></div>').join('')+'<button class="btn">Guardar metas diarias</button></form>','span6')+
card('Sincronización','☁','<p class="muted auth-status">'+(session?'Sesión: '+esc(session.user?.email||'Cuenta conectada'):'Modo local. Configura tu proyecto Supabase para sincronizar la misma cuenta en ambos equipos.')+'</p><p class="muted" style="margin:8px 0">Estado: <span data-cloud-status>'+esc(cloudStatus)+'</span></p>'+(session?'<div class="row wrap">'+btn('Sincronizar','sync-now','btn')+btn('Cerrar sesión','logout')+'</div>':'<form data-form="cloud-config" class="stack"><label class="muted">URL del proyecto<input class="full" type="url" name="url" value="'+esc(config.url||'')+'" placeholder="https://…supabase.co" required></label><label class="muted">Clave pública (publishable o anon)<input class="full" name="apiKey" value="'+esc(config.apiKey||'')+'" required placeholder="sb_publishable_…"></label><button class="btn">Guardar conexión</button></form><form data-form="auth" class="stack" style="margin-top:16px"><input name="email" type="email" placeholder="Correo" required><input name="password" type="password" minlength="6" placeholder="Contraseña" required><div class="row wrap"><button class="btn" name="mode" value="signin">Iniciar sesión</button><button class="ghost" name="mode" value="signup">Crear cuenta</button></div></form>')+'<p class="muted" style="margin-top:12px">No uses claves secretas ni service_role. Consulta el archivo README para instalar la base de datos.</p>','span6')+
card('Datos y respaldo','▤','<div class="stack">'+btn('Exportar respaldo JSON','export','ghost')+'<label class="ghost" style="cursor:pointer">Importar respaldo<input type="file" accept="application/json,.json" id="import-file" hidden></label>'+btn('Cargar datos de ejemplo','demo','ghost')+btn('Borrar datos de este perfil','reset-data','ghost danger')+'<p class="muted">Los datos se almacenan localmente en CopiPlanner. Exporta un respaldo antes de borrar datos o cambiar de equipo. No se envía audio desde esta aplicación; el dictado depende del motor de voz disponible.</p></div>','span6')+'</div>'}
const titles={today:['Hoy','Organiza tus tareas y cuida tus rutinas.'],week:['Calendario','Organiza tus tareas por semana o por mes.'],report:['Resumen mensual','Mira tu progreso durante el mes.'],goals:['Metas','Convierte tus objetivos en pasos concretos.'],notes:['Notas','Un lugar para guardar tus ideas.'],life:['Mi vida','Revisa tu equilibrio personal y tu progreso.'],settings:['Ajustes','Personaliza CopiPlanner y conecta tus dispositivos.']};
function render(){applyTheme();const [title,subtitle]=titles[view];app.innerHTML='<div class="shell"><header class="app-header"><div class="app-header-inner"><button class="logo brand-home" data-action="nav" data-id="today" aria-label="CopiPlanner, ir a Hoy"><span class="logo-mark"><img class="copito-mark" src="logo-copito.png?v=0.7.4" alt="" width="42" height="42" decoding="async" draggable="false"></span><span>CopiPlanner</span><small class="version-label" title="Versión activa">V'+APP_VERSION+'</small></button><nav class="nav top-nav" aria-label="Navegación principal">'+nav.map(([id,ic,label])=>'<button data-action="nav" data-id="'+id+'" class="'+(view===id?'active':'')+'" '+(view===id?'aria-current="page"':'')+'><span class="symbol" aria-hidden="true">'+ic+'</span>'+(id==='report'?'<span class="report-nav-full">Resumen mensual</span><span class="report-nav-short">Resumen</span>':'<span>'+label+'</span>')+'</button>').join('')+'</nav><div class="header-status status"><span class="dot"></span><span data-cloud-status>'+esc(cloudStatus)+'</span></div></div></header><main class="main '+(selectedActivities().length&&['week','today'].includes(view)?'selection-active':'')+'"><header class="topbar"><div><h1>'+title+'</h1><p class="muted">'+subtitle+'</p></div><div class="top-actions">'+(view==='today'?'<div class="date-navigation">'+btn('‹','day-prev','icon-btn','aria-label="Día anterior"')+'<input type="date" id="day-picker" value="'+selected+'" aria-label="Fecha">'+btn('›','day-next','icon-btn','aria-label="Día siguiente"')+'</div>':'')+(view==='report'?'':btn('+ Tarea','task-add','btn'))+'</div></header>'+(conflict?'<div class="banner"><strong>Hay cambios distintos en el PC y el celular.</strong><p>Elige qué versión conservar. Puedes exportar tu versión local antes de decidir.</p><div class="row wrap">'+btn('Usar la nube','conflict-remote')+btn('Conservar este dispositivo','conflict-local','btn')+btn('Exportar local','export')+'</div></div>':'')+({today:todayView,week:weekView,report:reportView,goals:goalsView,notes:notesView,life:lifeView,settings:settingsView}[view]())+'</main><div id="activity-selection-root">'+(['week','today'].includes(view)?activitySelectionDock():'')+'</div></div>';const navBar=$('.top-nav'),activeNav=$('.top-nav button.active');if(navBar&&activeNav&&navBar.scrollWidth>navBar.clientWidth){const offset=activeNav.getBoundingClientRect().left-navBar.getBoundingClientRect().left;navBar.scrollLeft=Math.max(0,offset-(navBar.clientWidth-activeNav.offsetWidth)/2)}}
function showModal(title,body,onSubmit,onDelete){modal.innerHTML='<div class="modal-head"><h2>'+esc(title)+'</h2><button type="button" class="icon-btn" aria-label="Cerrar" data-close>×</button></div><form class="modal-form">'+body+'<div class="row wrap">'+(onDelete?'<button class="ghost danger" type="button" data-delete>Eliminar</button>':'')+'<button class="ghost" type="button" data-close>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>';modal.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>modal.close());modal.querySelector('[data-delete]')?.addEventListener('click',()=>{if(confirm('¿Eliminar este elemento?')){onDelete();modal.close()}});modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(onSubmit(Object.fromEntries(new FormData(e.target)),e.target)!==false)modal.close()};modal.showModal()}
function taskModal(id,d=selected){
  const t=st.tasks.find(t=>t.id===id),category=t?taskCategory(t).id:'auto';
  showModal(t?'Editar tarea':'Nueva tarea','<label>Tarea<input name="title" value="'+esc(t?.title||'')+'" required maxlength="250"></label><div class="task-modal-dates"><label>Fecha<input type="date" name="date" value="'+esc(t?t.date||today():d)+'" required></label><label>Hora (opcional)<input type="time" name="time" value="'+esc(t?.time||'')+'"></label></div><label>Categoría<select name="categoryId">'+categoryOptions(category)+'</select></label><div class="task-custom-color"><label class="custom-color-toggle"><input type="checkbox" name="useCustomColor" '+(colorOK(t?.customColor)?'checked':'')+'> Usar un color propio para esta tarea</label><label class="custom-color-input">Color <input type="color" name="customColor" value="'+(t?taskColor(t):'#4389ef')+'"></label><p class="muted">Si no lo activas, se usa el color de la categoría.</p></div><label class="row" style="display:flex;align-items:center"><input type="checkbox" name="priority" '+(t?.priority?'checked':'')+'> Prioridad del día (máximo 3)</label>',v=>{
    if(!v.date){toast('Selecciona una fecha.');return false}
    if(!v.title.trim()){toast('Escribe el nombre de la tarea.');return false}
    if(v.priority&&v.date&&st.tasks.filter(x=>x.date===v.date&&x.priority&&x.id!==id).length>=3){toast('Ya elegiste tres prioridades para ese día.');return false}
    const data={title:v.title.trim(),date:v.date,time:v.time||'',priority:!!v.priority,done:t?.done||false,id:t?.id||uid(),categoryId:classify(v.title,v.categoryId||category),customColor:v.useCustomColor&&colorOK(v.customColor)?v.customColor.toLowerCase():''};
    change(s=>{if(t)Object.assign(t,data);else s.tasks.push(data)});
  },t?()=>change(s=>s.tasks=s.tasks.filter(x=>x.id!==id)):null);
}
function habitModal(id){const h=st.habits.find(x=>x.id===id);showModal(h?'Editar hábito':'Nuevo hábito','<label>Hábito<input name="name" value="'+esc(h?.name||'')+'" required maxlength="120"></label><label>Días de la semana</label><div class="chips">'+[1,2,3,4,5,6,0].map(i=>'<label class="chip" style="display:flex;align-items:center;gap:4px"><input type="checkbox" name="days" value="'+i+'" '+((h?.days||[0,1,2,3,4,5,6]).includes(i)?'checked':'')+'>'+['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][i]+'</label>').join('')+'</div>',(v,f)=>{let days=new FormData(f).getAll('days').map(Number);if(!days.length){toast('Selecciona al menos un día.');return false}change(s=>{if(h)Object.assign(h,{name:v.name.trim(),days});else s.habits.push({id:uid(),name:v.name.trim(),days,done:[]})})},h?()=>change(s=>s.habits=s.habits.filter(x=>x.id!==id)):null)}
function streakModal(id){const x=st.streaks.find(t=>t.id===id);showModal(x?'Editar racha':'Nueva racha','<label>Nombre<input name="name" value="'+esc(x?.name||'')+'" required maxlength="120" placeholder="Ej. Sin bebidas azucaradas"></label><label>Fecha de inicio<input type="date" name="start" max="'+today()+'" value="'+esc(x?.start||today())+'" required></label>',v=>change(s=>{if(x)Object.assign(x,v);else s.streaks.push({id:uid(),...v})}),x?()=>change(s=>s.streaks=s.streaks.filter(t=>t.id!==id)):null)}
function goalModal(id){const g=st.goals.find(t=>t.id===id);showModal(g?'Editar meta':'Nueva meta','<label>Nombre<input name="name" value="'+esc(g?.name||'')+'" required maxlength="160"></label><label>Año<input name="year" type="number" min="1900" max="2100" value="'+(g?.year||goalYear)+'" required></label>',v=>change(s=>{if(g)Object.assign(g,{name:v.name.trim(),year:+v.year});else s.goals.push({id:uid(),name:v.name.trim(),year:+v.year,steps:[]});goalYear=+v.year}),g?()=>change(s=>s.goals=s.goals.filter(x=>x.id!==id)):null)}
function noteModal(id){let n=st.notes.find(x=>x.id===id);if(!n)return;showModal('Editar nota','<label>Título<input name="title" value="'+esc(n.title)+'" required></label><label>Contenido<textarea name="text" required>'+esc(n.text)+'</textarea></label>',v=>change(()=>Object.assign(n,v)),()=>change(s=>s.notes=s.notes.filter(x=>x.id!==id)))}
function movementModal(){
  showModal('Registrar movimiento','<label>Kilómetros recorridos en el día<input type="number" name="km" min="0" max="10000" step="0.01" value="'+rec().moveKm+'" required></label><p class="muted">Ingresa la distancia total de la fecha seleccionada.</p>',v=>putRec('moveKm',waterRound(v.km)));
}
function saveReading(title,pages){
  const name=String(title).trim();
  change(s=>{
    s.records[selected]={...rec(),readingTitle:name,pages:Math.max(0,Math.round(Number(pages)||0))};
    if(selected===today()||!s.settings.readingTitle)s.settings.readingTitle=name;
  });
}
function readingModal(){
  const r=rec();
  showModal('Registrar lectura','<label>¿Qué estás leyendo?<input name="title" maxlength="200" value="'+esc(readingName(r))+'" placeholder="Título del libro o texto" required></label><label>Páginas leídas en el día<input type="number" name="pages" min="0" max="10000" step="1" value="'+r.pages+'" required></label><p class="muted">Ingresa el total de páginas de la fecha seleccionada.</p>',v=>{if(!v.title.trim()){toast('Escribe el título de la lectura.');return false}saveReading(v.title,v.pages)});
}
function readingGoalModal(){
  showModal('Meta de lectura','<label>Páginas por día<input type="number" name="goal" min="1" max="10000" step="1" value="'+st.settings.pagesGoal+'" required></label>',v=>change(s=>{s.settings.pagesGoal=clamp(Math.round(Number(v.goal)),1,10000)}));
}
function metricModal(field,label,max,step){showModal(label,'<label>Valor<input type="number" name="value" min="0" max="'+max+'" step="'+step+'" value="'+rec()[field]+'" required></label>',v=>putRec(field,+v.value))}
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const taskWeekdays=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const taskMonths=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const taskWeekPattern='domingo|lunes|martes|miercoles|jueves|viernes|sabado|dom|lun|mar|mie|jue|vie|sab';
const taskMonthPattern='enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
const weekIndex=word=>taskWeekdays.findIndex(w=>w.startsWith(word));
function checkedDate(y,m,n){
  if(n<1||n>31||m<1||m>12)return '';
  const d=new Date(y,m-1,n,12);return d.getFullYear()===y&&d.getMonth()===m-1&&d.getDate()===n?iso(d):'';
}
function resolveTaskDate(n,monthWord,yearWord,base,weekday){
  const y=date(base).getFullYear(),m=date(base).getMonth()+1;
  if(n<1||n>31)return {error:'El número del día debe estar entre 1 y 31.'};
  if(monthWord){
    const month=taskMonths.indexOf(monthWord==='setiembre'?'septiembre':monthWord)+1;
    const years=yearWord?[Number(yearWord)]:[y,y+1];
    let candidate='';
    for(const yy of years){
      const d=checkedDate(yy,month,n);
      if(d&&(yearWord||d>=base)){candidate=d;break}
    }
    if(!candidate)return {error:'La fecha indicada no existe. Revisa el día, mes y año.'};
    if(weekday!==undefined&&date(candidate).getDay()!==weekday)return {error:'El '+format(candidate,{day:'numeric',month:'long',year:'numeric'})+' cae '+format(candidate,{weekday:'long'})+'. Corrige el día de la semana o la fecha.'};
    return {date:candidate};
  }
  // Sin mes explícito se busca el próximo día que coincida con ambos datos
  // en el mes del contexto o el siguiente, nunca se descarta el número.
  for(let i=0;i<2;i++){
    const offset=new Date(y,m-1+i,1,12),d=checkedDate(offset.getFullYear(),offset.getMonth()+1,n);
    if(d&&d>=base&&(weekday===undefined||date(d).getDay()===weekday))return {date:d};
  }
  return {error:'No hay una fecha que coincida con ese día y número en este mes o el próximo. Indica también el mes o una fecha completa.'};
}
function parseTask(line,base=today()){
  let title=line.normalize('NFC').trim(),d='',time='',error='';
  const remove=m=>{title=(title.slice(0,m.index)+' '+title.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()};
  // Primero extraer la hora. Así "martes 16:00" no se confunde con el día 16.
  let folded=strip(title);
  let tm=folded.match(/(?:\ba\s+las\s+)?\b([01]?\d|2[0-3]):([0-5]\d)\s*(am|pm)?\b/);
  if(tm){
    let h=Number(tm[1]);if(tm[3])h=h%12+(tm[3]==='pm'?12:0);
    time=String(h).padStart(2,'0')+':'+tm[2];remove(tm);
  }else{
    tm=folded.match(/(?:\ba\s+las\s+)?\b([1-9]|1[0-2])\s*(am|pm)\b/);
    if(tm){time=String(Number(tm[1])%12+(tm[2]==='pm'?12:0)).padStart(2,'0')+':00';remove(tm)}
    else{
      tm=folded.match(/\ba\s+las\s+([01]?\d|2[0-3])\b(?:\s*(?:hrs?|horas?|h)\b)?/);
      if(tm){time=String(Number(tm[1])).padStart(2,'0')+':00';remove(tm)}
    }
  }
  const weekdayRE=new RegExp('\\b(?:el\\s+)?('+taskWeekPattern+')\\b');
  const numberedRE=new RegExp('\\b(?:el\\s+)?('+taskWeekPattern+')\\s+(?:dia\\s+)?(\\d{1,2})(?!\\d|\\s*:)\\b(?:\\s+(?:de\\s+)?('+taskMonthPattern+')(?:\\s+(?:de\\s+)?(20\\d{2}))?)?');
  const namedRE=new RegExp('\\b(?:el\\s+)?(?:dia\\s+)?(\\d{1,2})\\s+(?:de\\s+)?('+taskMonthPattern+')(?:\\s+(?:de\\s+)?(20\\d{2}))?\\b');
  folded=strip(title);
  const exact=folded.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/),numbered=folded.match(numberedRE),named=folded.match(namedRE);
  if(exact){
    const candidate=checkedDate(+exact[1],+exact[2],+exact[3]);
    if(!candidate)error='La fecha indicada no existe. Revisa el día, mes y año.';
    else{
      const wm=folded.match(weekdayRE);
      if(wm&&date(candidate).getDay()!==weekIndex(wm[1]))error='La fecha '+exact[0]+' cae '+format(candidate,{weekday:'long'})+'. Revisa el día indicado.';
      else{d=candidate;remove(exact);const remaining=strip(title).match(weekdayRE);if(remaining)remove(remaining)}
    }
  }else if(numbered){
    const resolved=resolveTaskDate(+numbered[2],numbered[3],numbered[4],base,weekIndex(numbered[1]));
    d=resolved.date||'';error=resolved.error||'';if(!error)remove(numbered);
  }else if(named){
    const wm=folded.match(weekdayRE),resolved=resolveTaskDate(+named[1],named[2],named[3],base,wm?weekIndex(wm[1]):undefined);
    d=resolved.date||'';error=resolved.error||'';if(!error){remove(named);const remaining=strip(title).match(weekdayRE);if(remaining)remove(remaining)}
  }else{
    const m=folded.match(/\b(pasado manana|manana|hoy|tomorrow|today)\b/),wm=folded.match(weekdayRE),plain=folded.match(/\b(?:el\s+dia|dia|el)\s+(\d{1,2})(?!\d|\s*:)\b/);
    if(m){d=shift(base,m[1]==='pasado manana'?2:m[1]==='hoy'||m[1]==='today'?0:1);remove(m)}
    else if(wm){const delta=(weekIndex(wm[1])-date(base).getDay()+7)%7;d=shift(base,delta);remove(wm)}
    else if(plain){const resolved=resolveTaskDate(+plain[1],undefined,undefined,base,undefined);d=resolved.date||'';error=resolved.error||'';if(!error)remove(plain)}
  }
  if(!error&&!d&&time)d=base;
  return {id:uid(),title:title.replace(/\s+/g,' ').trim()||line.trim(),date:d,time,done:false,priority:false,...(error?{error}:{})};
}
// Captura de períodos inclusivos: una tarea independiente por cada fecha del rango.
function rangeEndpoint(raw){
  let text=strip(raw.normalize('NFC')).trim().replace(/[.,;]+$/,'').trim(),time='';
  const tm=text.match(/(?:\ba\s+las\s+)?\b(?:[01]?\d|2[0-3]):[0-5]\d\s*(?:am|pm)?\b|(?:\ba\s+las\s+)?\b(?:[1-9]|1[0-2])\s*(?:am|pm)\b|\ba\s+las\s+(?:[01]?\d|2[0-3])\b(?:\s*(?:hrs?|horas?|h)\b)?/);
  if(tm){time=parseTask('Hora '+tm[0]).time;text=(text.slice(0,tm.index)+' '+text.slice(tm.index+tm[0].length)).trim()}
  const weekdayPrefix='(?:el\\s+)?(?:('+taskWeekPattern+')\\s+)?';
  const exact=text.match(new RegExp('^'+weekdayPrefix+'(20\\d{2})-(\\d{2})-(\\d{2})$'));
  if(exact)return {weekday:exact[1]===undefined?undefined:weekIndex(exact[1]),year:+exact[2],month:+exact[3],day:+exact[4],time};
  const natural=text.match(new RegExp('^'+weekdayPrefix+'(?:dia\\s+)?(\\d{1,2})(?:\\s+(?:de\\s+)?('+taskMonthPattern+')(?:\\s+(?:de\\s+)?(20\\d{2}))?)?$'));
  if(!natural)return null;
  return {weekday:natural[1]===undefined?undefined:weekIndex(natural[1]),day:+natural[2],month:natural[3]?(taskMonths.indexOf(natural[3]==='setiembre'?'septiembre':natural[3])+1):undefined,year:natural[4]?+natural[4]:undefined,time};
}
function rangeDuration(start,end){return Math.round((date(end)-date(start))/86400000)+1}
function resolveTaskRange(a,b,base){
  if(!a||!b||a.day<1||a.day>31||b.day<1||b.day>31)return {error:'Revisa las dos fechas del intervalo. Por ejemplo: estudio desde el lunes 21 hasta el viernes 25 de diciembre.'};
  if(a.time&&b.time&&a.time!==b.time)return {error:'Para repetir una tarea durante varios días, indica una sola hora o deja ambas fechas sin hora.'};
  const baseYear=date(base).getFullYear(),baseMonth=date(base).getMonth()+1,explicitMonth=!!(a.month||b.month),years=new Set([baseYear-1,baseYear,baseYear+1]);
  for(const y of [a.year,b.year])if(y)for(let n=-1;n<=1;n++)years.add(y+n);
  const candidates=[];
  for(const y of years){
    if(a.year&&a.year!==y)continue;
    for(let m=1;m<=12;m++){
      if(a.month&&a.month!==m)continue;
      if(!a.month&&b.month){
        const inferred=b.day>=a.day?b.month:(b.month===1?12:b.month-1);
        if(m!==inferred)continue;
      }
      if(!explicitMonth&&Math.abs((y-baseYear)*12+m-baseMonth)>1)continue;
      const start=checkedDate(y,m,a.day);if(!start)continue;
      const endMonth=b.month||(b.day>=a.day?m:(m===12?1:m+1));
      if(!a.year&&b.year&&y!==b.year-(endMonth<m?1:0))continue;
      const endYear=b.year||(y+(endMonth<m?1:0));
      const end=checkedDate(endYear,endMonth,b.day);if(!end||end<start)continue;
      const distance=base<start?rangeDuration(base,start)-1:base>end?rangeDuration(end,base)-1:0;
      const matches=(a.weekday===undefined||date(start).getDay()===a.weekday)&&(b.weekday===undefined||date(end).getDay()===b.weekday);
      candidates.push({start,end,distance,matches,past:end<base});
    }
  }
  if(!candidates.length)return {error:'El intervalo no es válido. Revisa que ambas fechas existan y que la fecha final no sea anterior a la inicial.'};
  // Si el mes está escrito, elegimos primero el período más próximo al contexto.
  // No cambiamos de año silenciosamente para hacer coincidir un día incorrecto.
  const eligible=explicitMonth?candidates:candidates.filter(c=>c.matches);
  if(!eligible.length)return {error:'Los días de la semana y sus números no coinciden. Agrega el mes a las fechas.'};
  eligible.sort((x,y)=>x.distance-y.distance||Number(x.past)-Number(y.past)||rangeDuration(x.start,x.end)-rangeDuration(y.start,y.end));
  const chosen=eligible[0];
  if(!chosen.matches)return {error:'Los días de la semana no coinciden con las fechas del intervalo: '+format(chosen.start,{weekday:'long',day:'numeric',month:'long'})+' a '+format(chosen.end,{weekday:'long',day:'numeric',month:'long'})+'. Corrige las fechas o indica el año.'};
  if(rangeDuration(chosen.start,chosen.end)>366)return {error:'El intervalo no puede superar los 366 días. Divide un período más extenso en varios intervalos.'};
  return {start:chosen.start,end:chosen.end,time:a.time||b.time||''};
}
function parseCaptureLine(line,base=today()){
  const source=line.normalize('NFC').trim();
  const longForm=source.match(/^(.*?)\s+desde\s+(.+?)\s+hasta\s+(.+)$/i);
  const shortForm=source.match(/^(.*?)\s+del\s+(.+?)\s+al\s+(.+)$/i);
  const range=longForm||(shortForm&&/\d/.test(shortForm[2])&&/\d/.test(shortForm[3])?shortForm:null);
  if(!range){
    if(/\bdesde\b.*\bhasta\b/i.test(source))return {error:'Completa las dos fechas del intervalo.'};
    const t=parseTask(source,base);return t.error?{error:t.error}:{items:[{...t,date:t.date||base}]};
  }
  const title=range[1].trim();
  if(!title)return {error:'Escribe el nombre de la actividad antes de «desde».'};
  const resolved=resolveTaskRange(rangeEndpoint(range[2]),rangeEndpoint(range[3]),base);
  if(resolved.error)return resolved;
  const items=[],seriesId=resolved.start!==resolved.end?uid():'';
  for(let day=resolved.start;day<=resolved.end;day=shift(day,1))items.push({id:uid(),seriesId,title,date:day,time:resolved.time,done:false,priority:false});
  return {items,start:resolved.start,end:resolved.end};
}
let recognition;
function dictate(){const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){toast('El dictado no está disponible en este dispositivo. Puedes escribir o usar el teclado por voz.');return}try{recognition=new Speech();recognition.lang='es-CL';recognition.onresult=e=>{let el=$('#capture-text');if(el)el.value+=(el.value?'\n':'')+e.results[0][0].transcript};recognition.onerror=()=>toast('No se pudo dictar. Revisa el permiso del micrófono.');recognition.start();toast('Escuchando…')}catch{toast('No se pudo iniciar el dictado.')}}
function sample(){let d=today();change(s=>{s.tasks.push(...[['Revisar planificación','09:00'],['Responder mensajes','11:00'],['Organizar escritorio','15:00'],['Preparar mañana','19:00']].map(([title,time],i)=>({id:uid(),title,time,date:d,categoryId:autoCategory(title),customColor:'',priority:i<Math.max(0,3-s.tasks.filter(t=>t.date===d&&t.priority).length),done:i===0})));s.habits.push(...['Leer','Ordenar la agenda','Caminar'].map((name,i)=>({id:uid(),name,days:[0,1,2,3,4,5,6],done:i===0?[d]:[]})));s.records[d]={...rec(d),water:1,sleep:7.5,sleepLogged:true,moveKm:2.4,pages:5,readingTitle:'Lectura de ejemplo'};s.goals.push({id:uid(),name:'Organizar mis proyectos',year:2027,steps:[{id:uid(),name:'Definir prioridades',done:true},{id:uid(),name:'Planificar la semana',done:false}]});s.notes.push({id:uid(),title:'Nota de ejemplo',text:'Puedes editar o eliminar esta nota.',date:d})});toast('Ejemplos añadidos. Puedes editarlos o borrarlos.')}
app.addEventListener('click',async e=>{
const target=e.target?.closest?e.target:e.target?.parentElement;
if(!target?.closest)return;
const el=target.closest('button[data-action]');
if(!el){
  if(target.closest('input,select,textarea,label,a'))return;
  const row=target.closest('[data-activity-id]');
  if(row)selectActivity(row.dataset.activityId,!!e.shiftKey);
  return;
}
const a=el.dataset.action,id=el.dataset.id,d=el.dataset.date;
switch(a){
case 'nav':if(!['week','today'].includes(id))clearActivitySelection();if(id==='week'&&view==='today')setCalendarAnchor(selected);view=id;render();window.scrollTo(0,0);break;
case 'day-prev':selected=shift(selected,-1);render();break;
case 'day-next':selected=shift(selected,1);render();break;
case 'day-from-year':selected=d;view='today';render();window.scrollTo(0,0);break;
case 'month-prev':navigateTrackerMonth(monthShift(selected,-1),el);break;
case 'month-next':navigateTrackerMonth(monthShift(selected,1),el);break;
case 'month-now':navigateTrackerMonth(today(),el);break;
case 'habit-view':if(['calendars','matrix'].includes(id)){habitViewMode=id;const y=window.scrollY;render();window.scrollTo(0,y)}break;
case 'monthly-summary-jump':setReportMonth(selected,selected);clearActivitySelection();view='report';render();window.scrollTo(0,0);break;
case 'report-prev':setReportMonth(monthShift(reportMonth,-1));render();break;
case 'report-next':setReportMonth(monthShift(reportMonth,1));render();break;
case 'report-now':setReportMonth(today());render();break;
case 'report-chart-day':if(view==='report')setReportDay(d);break;
case 'goal-calendar-date':if(d)goToGoalCalendarDate(d);break;
case 'goal-calendar-prev':goToGoalCalendarDate(monthShift(selected,-1));break;
case 'goal-calendar-next':goToGoalCalendarDate(monthShift(selected,1));break;
case 'goal-calendar-now':goToGoalCalendarDate(today());break;

case 'sleep-day':selected=d;render();metricModal('sleep','Registrar sueño · '+format(selected,{weekday:'long',day:'numeric',month:'short'}),24,.25);break;
case 'calendar-prev':setCalendarAnchor(calendarMode==='month'?monthShift(calendarAnchor,-1):shift(calendarAnchor,-7));render();break;
case 'calendar-next':setCalendarAnchor(calendarMode==='month'?monthShift(calendarAnchor,1):shift(calendarAnchor,7));render();break;
case 'calendar-now':setCalendarAnchor(today());render();break;
case 'calendar-day-select':if(isCompactCalendar()&&d&&/^\d{4}-\d{2}-\d{2}$/.test(d)){setCalendarAnchor(d);renderFilteredCalendar()}break;
case 'calendar-mode':if(id==='week'||id==='month'){calendarMode=id;render()}break;
case 'year-prev':year--;render();break;
case 'year-next':year++;render();break;
case 'year-now':year=new Date().getFullYear();render();break;
case 'goal-prev':goalYear--;render();break;
case 'goal-next':goalYear++;render();break;
case 'task-add':taskModal(null,d||captureBase());break;
case 'task-edit':taskModal(id);break;
case 'activity-select':selectActivity(id,!!e.shiftKey);break;
case 'selected-clear':clearActivitySelection();refreshSelectionUI();break;
case 'selected-expand':expandedSelection().forEach(t=>selectedActivityIDs.add(t.id));refreshSelectionUI();break;
case 'selected-edit-day':if(st.tasks.some(t=>t.id===id))taskModal(id);break;
case 'selected-visible':visibleActivityTasks().forEach(t=>selectedActivityIDs.add(t.id));refreshSelectionUI();break;
case 'selected-all':st.tasks.forEach(t=>selectedActivityIDs.add(t.id));refreshSelectionUI();break;
case 'selected-color':selectedColorModal();break;
case 'selected-delete':deleteSelectedActivities();break;
case 'category-filter':if(st.categories.some(c=>c.id===id)){if(hiddenCategories.has(id))hiddenCategories.delete(id);else hiddenCategories.add(id);renderFilteredCalendar()}break;
case 'category-show-all':hiddenCategories.clear();renderFilteredCalendar();break;
case 'categories-manage':clearActivitySelection();view='settings';render();document.querySelector('.category-settings')?.scrollIntoView?.({behavior:'smooth',block:'start'});break;
case 'category-add':categoryModal();break;
case 'category-edit':categoryModal(id);break;
case 'habit-add':habitModal();break;
case 'habit-edit':habitModal(id);break;
case 'habit-day-toggle':toggleHabitDay(id,d);break;
case 'goal-add':goalModal();break;
case 'goal-edit':goalModal(id);break;
case 'note-edit':noteModal(id);break;
case 'step-delete':if(confirm('¿Eliminar este paso?'))change(s=>{let g=s.goals.find(g=>g.id===id);g.steps=g.steps.filter(x=>x.id!==el.dataset.step)});break;
case 'metric':{let f=el.dataset.field;const value=clamp(rec()[f]+Number(el.dataset.delta),0,f==='water'?100:f==='move'?1440:10000);putRec(f,f==='water'?waterRound(value):value);break}
case 'sleep-edit':metricModal('sleep','Registrar sueño',24,.25);break;
case 'movement-edit':movementModal();break;
case 'reading-edit':readingModal();break;
case 'reading-goal':readingGoalModal();break;
case 'dictate':dictate();break;
case 'theme':change(s=>{s.settings.theme=Number(id);for(const k of ['accent','background','panel','text','muted','line','accent2'])s.settings[k]=''});break;
case 'reset-colors':change(s=>{for(const k of ['accent','background','panel','text','muted','line','accent2'])s.settings[k]=''});break;
case 'demo':if(confirm('¿Añadir tareas y hábitos de ejemplo? No se eliminan tus datos.'))sample();break;
case 'reset-data':if(confirm('¿Borrar todos los datos de este perfil? Esta acción se sincronizará si estás conectado.'))change(()=>{st=blank();hiddenCategories.clear();clearActivitySelection()});break;
case 'export':{const blob=new Blob([JSON.stringify(st,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='copiplanner-respaldo-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}
case 'sync-now':await sync();break;
case 'logout':await logout();break;
case 'conflict-remote':if(conflict&&confirm('¿Conservar los datos de la nube? Los cambios locales se descartan.')){st=normalize(conflict.data);clearActivitySelection();revision=conflict.revision;dirty=false;conflict=null;persist();setCloudStatus('Sincronizado');render()}break;
case 'conflict-local':if(conflict&&confirm('¿Enviar los datos locales? Se reemplaza la versión actual de la nube.')){revision=conflict.revision;conflict=null;dirty=true;persist();render();await sync()}break;
}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&['week','today'].includes(view)&&selectedActivityIDs.size&&!modal.open){clearActivitySelection();refreshSelectionUI()}});
app.addEventListener('input',e=>{if(e.target.matches('[data-wheel]')){
  const inputs=[...app.querySelectorAll('[data-wheel]')],values={...st.wheel};
  for(const input of inputs)values[input.dataset.wheel]=clamp(input.value,1,10);
  const label=[...app.querySelectorAll('[data-wheel-label]')].find(x=>x.dataset.wheelLabel===e.target.dataset.wheel);if(label)label.textContent=e.target.value;
  e.target.style.setProperty('--range-fill',((Number(e.target.value)-1)/9*100)+'%');
  const preview=$('#radar-preview');if(preview)preview.innerHTML=radar(values);
  const average=$('[data-wheel-average]');if(average)average.textContent=numberES(Math.round(wheelAverage(values)*10)/10);
}});
app.addEventListener('change',async e=>{const el=e.target,a=el.dataset.action,id=el.dataset.id;if(el.id==='report-day-picker'&&el.value){setReportDay(el.value);return}if(el.id==='day-picker'&&el.value){selected=el.value;render();return}
if(a==='task-toggle')change(s=>{let t=s.tasks.find(t=>t.id===id);if(t)t.done=el.checked});
if(a==='habit-toggle')change(s=>{let h=s.habits.find(h=>h.id===id);h.done=el.checked?[...new Set([...h.done,selected])]:h.done.filter(d=>d!==selected)});
if(a==='step-toggle')change(s=>{let step=s.goals.find(g=>g.id===id)?.steps.find(z=>z.id===el.dataset.step);if(step)step.done=el.checked});
if(el.id==='import-file'&&el.files[0]){try{let v=JSON.parse(await el.files[0].text());if(!validBackup(v))throw Error('Archivo inválido');if(confirm('¿Reemplazar los datos de este perfil por el respaldo?'))change(()=>{st=normalize(v);hiddenCategories.clear();clearActivitySelection()})}catch{toast('No se pudo importar. Usa un respaldo válido de CopiPlanner.')}el.value=''}});
app.addEventListener('submit',async e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const values=Object.fromEntries(new FormData(f)),a=f.dataset.form;
if(a==='quick'){if(values.text.trim())change(s=>s.tasks.push({id:uid(),title:values.text.trim(),date:f.dataset.date||captureBase(),time:'',done:false,priority:false,categoryId:classify(values.text),customColor:''}))}
if(a==='capture'){
  const lines=values.text.split(/\n/).map(t=>t.trim()).filter(Boolean),base=captureBase(),parsed=lines.map(l=>parseCaptureLine(l,base)),bad=parsed.findIndex(t=>t.error),alert=f.querySelector?.('[data-capture-error]');
  if(bad!==-1){const message='Línea '+(bad+1)+': '+parsed[bad].error;if(alert){alert.textContent=message;alert.hidden=false}toast(message);return}
  const items=parsed.flatMap(t=>t.items).map(t=>({...t,categoryId:classify(t.title,values.categoryId),customColor:''}));
  if(items.length>1500){const message='Estas líneas generan demasiadas tareas. Divide la captura en períodos más pequeños.';if(alert){alert.textContent=message;alert.hidden=false}toast(message);return}
  if(items.length){change(s=>s.tasks.push(...items));const range=parsed.length===1&&parsed[0].start?parsed[0]:null;toast(range?items.length+' tareas agendadas: del '+format(range.start,{day:'numeric',month:'long'})+' al '+format(range.end,{day:'numeric',month:'long'})+'.':items.length===1?'Tarea agendada: '+format(items[0].date,{weekday:'long',day:'numeric',month:'long'})+(items[0].time?' a las '+items[0].time:'')+'.':items.length+' tareas organizadas. Revisa las fechas.')}
} 
if(a==='checkin'){change(s=>{s.records[selected]={...rec(),mood:values.mood||'',energy:values.energy||''}});toast('Chequeo guardado')}
if(a==='step'){if(values.text.trim())change(s=>s.goals.find(g=>g.id===f.dataset.id).steps.push({id:uid(),name:values.text.trim(),done:false}))}
if(a==='note'){change(s=>s.notes.unshift({id:uid(),title:values.title.trim(),text:values.text,date:today()}))}
if(a==='wheel'){change(s=>areas.forEach(a=>s.wheel[a]=clamp(values[a],1,10)));toast('Evaluación guardada')}
if(a==='appearance'){change(s=>{Object.assign(s.settings,values,{radius:+values.radius,glass:+values.glass})});toast('Apariencia guardada')}
if(a==='targets'){change(s=>{for(const k of ['waterGoal','sleepGoal','pagesGoal'])s.settings[k]=+values[k]});toast('Objetivos guardados')}
if(a==='cloud-config'){try{const u=new URL(values.url.trim());if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.pathname!=='/'||u.search||u.hash)throw Error();const k=values.apiKey.trim();if(k.startsWith('sb_secret_'))throw Error();if(!k.startsWith('sb_publishable_')){try{let payload=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.role!=='anon')throw Error()}catch{throw Error()}}config={url:u.origin,apiKey:k};localStorage.setItem('orbita-cloud',JSON.stringify(config));toast('Conexión guardada. Inicia sesión.')}catch{toast('Usa una URL oficial de Supabase y una clave pública válida.')}} 
if(a==='auth'){await auth(values.email,values.password,e.submitter?.value||'signin')}
});
function validBackup(v){const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),safeID=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x),str=x=>typeof x==='string',dateStr=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(date(x))&&iso(date(x))===x,num=x=>typeof x==='number'&&Number.isFinite(x),list=(x,fn)=>Array.isArray(x)&&x.every(fn);if(!obj(v)||!obj(v.settings)||!obj(v.records)||!obj(v.wheel)||(v.waterUnit!==undefined&&v.waterUnit!=='L'))return false;let s=v.settings;
if(v.categories!==undefined&&(!list(v.categories,c=>obj(c)&&safeID(c.id)&&c.id!=='auto'&&str(c.name)&&c.name.trim().length>0&&c.name.length<=50&&colorOK(c.color)&&str(c.keywords)&&c.keywords.length<=500)||new Set(v.categories.map(c=>c.id)).size!==v.categories.length))return false;
return ['name','accent','background','panel','text','muted','line','accent2'].every(k=>str(s[k]))&&['accent','background','panel','text','muted','line','accent2'].every(k=>!s[k]||/^#[0-9a-f]{6}$/i.test(s[k]))&&['theme','radius','glass','waterGoal','sleepGoal','pagesGoal'].every(k=>num(s[k]))&&(s.readingTitle===undefined||str(s.readingTitle))&&s.theme>=0&&s.theme<=7&&Number.isInteger(s.theme)&&s.waterGoal>0&&s.sleepGoal>0&&s.pagesGoal>0&&list(v.tasks,t=>obj(t)&&safeID(t.id)&&str(t.title)&&(!t.date||dateStr(t.date))&&str(t.time)&&typeof t.done==='boolean'&&typeof t.priority==='boolean'&&(t.categoryId===undefined||safeID(t.categoryId))&&(t.customColor===undefined||t.customColor===''||colorOK(t.customColor))&&(t.seriesId===undefined||t.seriesId===''||safeID(t.seriesId)))&&list(v.habits,h=>obj(h)&&safeID(h.id)&&str(h.name)&&list(h.days,d=>num(d)&&d>=0&&d<=6)&&list(h.done,dateStr))&&list(v.streaks,t=>obj(t)&&safeID(t.id)&&str(t.name)&&dateStr(t.start))&&list(v.goals,g=>obj(g)&&safeID(g.id)&&str(g.name)&&num(g.year)&&list(g.steps,t=>obj(t)&&safeID(t.id)&&str(t.name)&&typeof t.done==='boolean'))&&list(v.notes,n=>obj(n)&&safeID(n.id)&&str(n.title)&&str(n.text)&&dateStr(n.date))&&areas.every(a=>num(v.wheel[a])&&v.wheel[a]>=1&&v.wheel[a]<=10)&&Object.entries(v.records).every(([d,r])=>dateStr(d)&&obj(r)&&['water','sleep','move','pages'].every(k=>num(r[k])&&r[k]>=0)&&str(r.mood)&&str(r.energy)&&(r.moveKm===undefined||(num(r.moveKm)&&r.moveKm>=0))&&(r.readingTitle===undefined||str(r.readingTitle)))}
let refreshPromise=null;
async function request(path,opts={},token=''){if(!config.url||!config.apiKey)throw Error('Configura primero Supabase en Ajustes.');const headers={apikey:config.apiKey,'Content-Type':'application/json',...opts.headers};if(token)headers.Authorization='Bearer '+token;const response=await fetch(config.url+path,{...opts,headers});let body;const raw=await response.text();try{body=raw?JSON.parse(raw):null}catch{body=raw}if(!response.ok){const error=new Error(body?.msg||body?.message||body?.error_description||'No se pudo conectar ('+response.status+')');error.status=response.status;throw error}return body}
function saveSession(token){session={...token,expires_at:token.expires_at||Math.floor(Date.now()/1000)+(token.expires_in||3600)};localStorage.setItem('orbita-auth',JSON.stringify(session))}
async function accessToken(){if(!session)throw Error('Inicia sesión.');if(session.expires_at>Math.floor(Date.now()/1000)+60)return session.access_token;if(!refreshPromise)refreshPromise=(async()=>{let token=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});saveSession(token);return token.access_token})().finally(()=>refreshPromise=null);return refreshPromise}
async function auth(email,password,mode){if(saving)return;setCloudStatus('Conectando…');try{let token=await request(mode==='signup'?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});if(!token.access_token){toast('Cuenta creada. Revisa tu correo de confirmación y luego inicia sesión.');setCloudStatus('Confirma tu correo');return}saveSession(token);hiddenCategories.clear();clearActivitySelection();const existing=getJSON(key(),null);st=normalize(existing||blank());dirty=getJSON(key()+'-dirty',false);revision=getJSON(key()+'-rev',0);conflict=null;render();await sync(true);toast('Sesión iniciada.')}catch(error){setCloudStatus('No conectado');toast(error.message)}}
async function logout(){if(dirty||saving){await sync();if(dirty||saving){toast('Sin resolver los cambios pendientes. Exporta un respaldo y resuelve la sincronización antes de cerrar sesión.');return}}
try{await request('/auth/v1/logout',{method:'POST'},await accessToken())}catch{/* Local logout still works offline. */}session=null;hiddenCategories.clear();clearActivitySelection();localStorage.removeItem('orbita-auth');st=normalize(getJSON(key(),blank()));dirty=false;revision=0;conflict=null;setCloudStatus('En este dispositivo');render();toast('Sesión cerrada en este dispositivo.')}
async function sync(firstLogin=false){if(!session||saving||conflict)return;if(!navigator.onLine){setCloudStatus('Sin conexión · cambios locales');return}saving=true;setCloudStatus('Sincronizando…');let rerender=false;
try{const token=await accessToken(),userId=session.user.id,path='/rest/v1/planner_state',filter='?user_id=eq.'+encodeURIComponent(userId),remote=(await request(path+filter+'&select=data,revision',{method:'GET'},token))?.[0];
if(remote&&!validBackup(remote.data))throw Error('Los datos de la nube no son compatibles. No se sobrescribieron.');
if(!remote){if(firstLogin&&!dirty){let guest=getJSON('orbita-guest',null);if(guest&&validBackup(guest)&&(guest.tasks.length||guest.habits.length||guest.notes.length||guest.goals.length||guest.streaks.length||Object.keys(guest.records).length||JSON.stringify(normalizeCategories(guest.categories))!==JSON.stringify(normalizeCategories(defaultCategories)))&&confirm('No hay datos en esta cuenta. ¿Copiar tu Planner local a la nube?')){st=normalize(guest);dirty=true;rerender=true}}
const snapshot=JSON.stringify(st);try{await request(path,{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:userId,data:JSON.parse(snapshot),revision:1})},token);revision=1;dirty=JSON.stringify(st)!==snapshot;persist();}catch(err){if(err.status===409){setCloudStatus('Reintentando');setTimeout(sync,700);return}throw err}}
else if(dirty){if(remote.revision!==revision){conflict=remote;setCloudStatus('Resolver conflicto');rerender=true;return}const snapshot=JSON.stringify(st),next=revision+1,result=await request(path+filter+'&revision=eq.'+revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data:JSON.parse(snapshot),revision:next})},token);if(!result?.length){setCloudStatus('Reintentando');setTimeout(sync,700);return}revision=next;dirty=JSON.stringify(st)!==snapshot;persist()}
else if(remote.revision!==revision){st=normalize(remote.data);clearActivitySelection();revision=remote.revision;dirty=false;persist();rerender=true}
setCloudStatus(dirty?'Cambios pendientes':'Sincronizado');if(dirty)setTimeout(sync,700);
}catch(err){setCloudStatus('Sin sincronizar');if(firstLogin)toast(err.message);console.warn('Sincronización:',err.message)}
finally{saving=false;if(rerender)render()}
}
window.addEventListener('online',()=>sync());window.addEventListener('offline',()=>setCloudStatus(session?'Sin conexión · cambios locales':'En este dispositivo'));document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});setInterval(()=>{if(!document.hidden)sync()},15000);
const storedBeforeUpdate=getJSON(key(),null);
if(storedBeforeUpdate&&!storedBeforeUpdate.waterUnit&&!session){
  if(!localStorage.getItem(key()+'-v01-backup'))localStorage.setItem(key()+'-v01-backup',JSON.stringify(storedBeforeUpdate));
  persist();
}
mobileCalendarQuery.addEventListener?.('change',()=>{if(view==='week')renderFilteredCalendar()});
render();if(session)sync();
if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js?v='+APP_VERSION,{updateViaCache:'none'}).catch(console.warn);

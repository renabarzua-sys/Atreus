const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const APP_VERSION='0.9.0';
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
 ['Bosque · Aurora','#091611','#14271e','#81edaf','#f0fbf4','#afc6b7','#36564a'],
 ['Marino','#121927','#1d283b','#73aaff','#edf3ff','#a3aec2','#36445b'],
 ['Lavanda','#1b1825','#2a2437','#b9a1ff','#f4efff','#b6a9c8','#463b58'],
 ['Rosa','#21171e','#31232d','#f19bb8','#fff0f5','#bda9b4','#513b49'],
 ['Cobre','#241b17','#33251f','#eeb177','#fff1e5','#c3b2a4','#534035'],
 ['Menta','#101d1e','#1c2b2d','#68d8cf','#e9fffd','#a6bdbc','#355253'],
 ['Piedra clara','#f4f2ee','#fffdfa','#ad5421','#28251f','#6b665f','#ded8cc']
];
// Paletas de las referencias. Se conservan los ocho índices originales;
// los colores nuevos también viajan en los campos personalizados anteriores,
// así que un teléfono con una versión anterior puede seguir sincronizando.
const paletteFields=['accent','background','panel','text','muted','line','accent2'];
const reelPalettes=[
  // Colección propia: neutros por capas y dos acentos coordinados.
  {id:'eclipse',name:'Eclipse',base:3,recommended:true,colors:{background:'#10131E',panel:'#1D2333',text:'#F2F0FC',muted:'#B9C0D5',line:'#3C4560',accent:'#B3A2FF',accent2:'#68DCD6'}},
  {id:'boreal',name:'Boreal',base:1,recommended:true,colors:{background:'#0A1C1A',panel:'#142E2B',text:'#EEF9F4',muted:'#ADCBC3',line:'#38534F',accent:'#78DFBD',accent2:'#98B9F4'}},
  {id:'matcha',name:'Matcha',base:1,recommended:true,colors:{background:'#181D14',panel:'#292F24',text:'#F3F5E9',muted:'#C1C9B3',line:'#47543E',accent:'#CBE39C',accent2:'#E2B58A'}},
  {id:'brasa',name:'Brasa',base:5,recommended:true,colors:{background:'#201716',panel:'#302320',text:'#FFF1E8',muted:'#D2BEB5',line:'#513B36',accent:'#F6B38C',accent2:'#D995AC'}},
  {id:'niebla',name:'Niebla',base:7,recommended:true,colors:{background:'#E6EDF4',panel:'#F8FAFE',text:'#23364E',muted:'#4F6279',line:'#C9D5E2',accent:'#A5B4FC',accent2:'#266E72'}},
  {id:'papiro',name:'Papiro',base:7,recommended:true,colors:{background:'#F1EBDD',panel:'#FFFAF1',text:'#28372C',muted:'#566255',line:'#D5CEBA',accent:'#86BDA7',accent2:'#A34830'}},
  {id:'lino-marino-ambar',name:'Lino · Marino · Ámbar',base:7,swatches:['#EFE7D9','#192C48','#FFAD2C'],colors:{background:'#EFE7D9',panel:'#FFF9EF',text:'#192C48',muted:'#506078',line:'#D5CABB',accent:'#FFAD2C',accent2:'#192C48'}},
  {id:'carbon-pizarra-menta',name:'Carbón · Pizarra · Menta',base:6,swatches:['#1E2427','#48535B','#50D0A6'],colors:{background:'#1E2427',panel:'#39434A',text:'#F3FBF9',muted:'#C0CBCD',line:'#59666E',accent:'#50D0A6',accent2:'#48535B'}},
  {id:'cielo-oceano-coral',name:'Cielo · Océano · Coral',base:7,swatches:['#E3EFF8','#294B63','#FF795E'],colors:{background:'#E3EFF8',panel:'#F7FBFF',text:'#294B63',muted:'#4C6678',line:'#C3D5E3',accent:'#FF795E',accent2:'#294B63'}},
  {id:'morado-negro-neon',name:'Morado · Negro · Naranja neón',base:3,swatches:['#A77CF9','#111112','#FF4B24'],colors:{background:'#111112',panel:'#221A2B',text:'#F8F3FF',muted:'#C7B7DF',line:'#493858',accent:'#FF4B24',accent2:'#A77CF9'}},
  {id:'coral-crema-ultramar',name:'Coral · Crema · Ultramar',base:2,swatches:['#FF4741','#F5E5CC','#2D368B'],colors:{background:'#202A70',panel:'#2D368B',text:'#F5E5CC',muted:'#D3CBE1',line:'#525BA5',accent:'#FF4741',accent2:'#F5E5CC'}}
];
// El identificador heredado reelPalette se conserva exclusivamente por compatibilidad
// con las versiones instaladas y la sincronización de los colores personalizados.
function activeReelPalette(s){
  const p=reelPalettes.find(p=>p.id===s.reelPalette);
  if(p&&s.theme===p.base&&paletteFields.some(k=>!!s[k]))return p;
  // Un dispositivo anterior puede conservar los colores pero no reconocer
  // el identificador nuevo. Recuperar la selección si la paleta coincide.
  return reelPalettes.find(p=>s.theme===p.base&&paletteFields.every(k=>String(s[k]||'').toLowerCase()===p.colors[k].toLowerCase()))||null;
}
function applyReelPalette(s,p){
  s.theme=p.base;s.reelPalette=p.id;Object.assign(s,p.colors);
}
function appearanceThemes(s){
  const active=activeReelPalette(s);
  const preview=c=>'<span class="theme-preview" aria-hidden="true" style="--preview-bg:'+c.background+';--preview-card:'+c.panel+';--preview-text:'+c.text+';--preview-accent:'+c.accent+';--preview-secondary:'+c.accent2+'"><span class="theme-preview-panel"><i></i><i></i></span><span class="theme-preview-colors"><i></i><i></i></span></span>';
  const tile=(label,colors,action,id,selected)=>'<button type="button" class="theme-tile palette-tile'+(selected?' selected':'')+'" data-action="'+action+'" data-id="'+id+'" aria-pressed="'+selected+'">'+preview(colors)+'<span class="theme-name">'+esc(label)+'</span><span class="theme-tile-check" aria-hidden="true">✓</span></button>';
  const customTile=p=>tile(p.name,p.colors,'theme-reel',p.id,active?.id===p.id);
  const recommended=reelPalettes.filter(p=>p.recommended),others=reelPalettes.filter(p=>!p.recommended);
  const classic=themes.map((t,i)=>tile(t[0],{background:t[1],panel:t[2],text:t[4],accent:t[3],accent2:'color-mix(in srgb, '+t[3]+' 65%, white)'},'theme',i,!active&&i===s.theme)).join('');
  return '<h3 class="theme-group-label">Paletas recomendadas</h3><div class="themes palette-grid">'+recommended.map(customTile).join('')+'</div><details class="theme-more" '+(!active?.recommended?'open':'')+'><summary>Más temas <span class="muted">'+(others.length+themes.length)+'</span></summary><div class="themes palette-grid">'+others.map(customTile).join('')+classic+'</div></details>';
}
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
// Mapas mentales: rama raíz y ramas hijas. Los datos anteriores siguen siendo válidos.
const STUDY_MAP_LIMIT=100,STUDY_NODE_LIMIT=500,STUDY_PAGE_SIZE=48,STUDY_POSITION_LIMIT=2400;
const validStudyPosition=p=>p&&typeof p==='object'&&!Array.isArray(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=STUDY_POSITION_LIMIT&&Math.abs(p.y)<=STUDY_POSITION_LIMIT;
const studyPalette=['#b9a1ff','#6dc9ad','#6faeff','#e4a875','#ea8fb7','#d2c66f'];
function validStudyMap(m){
  if(!m||!categoryIDOK(m.id)||!categoryIDOK(m.rootId)||!Array.isArray(m.nodes)||!m.nodes.length||m.nodes.length>STUDY_NODE_LIMIT)return false;
  const nodes=new Map();
  for(const n of m.nodes){
    if(!n||!categoryIDOK(n.id)||nodes.has(n.id)||typeof n.title!=='string'||!n.title.trim()||n.title.length>160||typeof n.note!=='string'||n.note.length>6000||!colorOK(n.color)||(n.parentId!==null&&!categoryIDOK(n.parentId))||(n.position!==undefined&&!validStudyPosition(n.position)))return false;
    nodes.set(n.id,n);
  }
  if(nodes.get(m.rootId)?.parentId!==null||m.nodes.filter(n=>n.parentId===null).length!==1)return false;
  // Comprueba conexiones a la raíz y evita ciclos u objetos huérfanos al importar.
  const connected=new Set([m.rootId]);
  for(const n of m.nodes){
    const chain=new Set();let cur=n;
    while(!connected.has(cur.id)){
      if(chain.has(cur.id)||!nodes.has(cur.parentId))return false;
      chain.add(cur.id);cur=nodes.get(cur.parentId);
    }
    chain.forEach(id=>connected.add(id));
  }
  return true;
}
function validStudyMaps(maps){
  return Array.isArray(maps)&&maps.length<=STUDY_MAP_LIMIT&&maps.every(validStudyMap)&&new Set(maps.map(m=>m.id)).size===maps.length;
}
function normalizeStudyMaps(maps){
  if(!Array.isArray(maps))return [];
  const seen=new Set();
  return maps.filter(m=>{if(!validStudyMap(m)||seen.has(m.id))return false;seen.add(m.id);return true}).slice(0,STUDY_MAP_LIMIT);
}
function blank(){return {categories:normalizeCategories(defaultCategories),waterUnit:'L',tasks:[],habits:[],records:{},streaks:[],goals:[],notes:[],studyMaps:[],wheel:Object.fromEntries(areas.map(a=>[a,5])),settings:{name:'',theme:0,reelPalette:'',accent:'',background:'',panel:'',text:'',muted:'',line:'',accent2:'',radius:18,glass:100,motionMode:'dynamic',waterGoal:2,pagesGoal:10,readingTitle:'',sleepGoal:8},stamp:0}}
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
  next.studyMaps=normalizeStudyMaps(input?.studyMaps);
  if(!Number.isInteger(next.settings.theme)||!themes[next.settings.theme])next.settings.theme=0;
  next.settings.reelPalette=activeReelPalette(next.settings)?.id||'';
  if(!['auto','dynamic','reduced'].includes(next.settings.motionMode))next.settings.motionMode='dynamic';
  const ids=new Set(next.categories.map(c=>c.id));
  next.tasks=(Array.isArray(next.tasks)?next.tasks:[]).map(t=>({...t,categoryId:ids.has(t.categoryId)?t.categoryId:NO_CATEGORY,customColor:colorOK(t.customColor)?t.customColor.toLowerCase():'',seriesId:categoryIDOK(t.seriesId)?t.seriesId:''}));
  return next;
}
const getJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let config=getJSON('orbita-cloud',{"url":"https://lrbygpmytyuxpsjtavxl.supabase.co","apiKey":"sb_publishable_AkOUhGUIrgxPNrajC1EJLg_CmYc2LI_"}), session=getJSON('orbita-auth',null), key=()=>session?.user?.id?'orbita-data-'+session.user.id:'orbita-guest';
let studyMapID='',studyFocusID='',studyPage=0,studyExpanded=false;
const studyOpenNodes=new Set(),studyPages=new Map();
let habitViewMode='calendars',reportMonth=today().slice(0,7)+'-01',reportDay=today();
let st=normalize(getJSON(key(),blank())), view='today', selected=today(), week=weekStart(selected), calendarAnchor=selected, calendarMode='week', year=new Date().getFullYear(), goalYear=2027, dirty=getJSON(key()+'-dirty',false), revision=getJSON(key()+'-rev',0), saving=false, cloudStatus=session?'Conectando…':'En este dispositivo', conflict=null, timer, toastTimer;
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4000)}
function setCloudStatus(s){cloudStatus=s;document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=s)}
function persist(){localStorage.setItem(key(),JSON.stringify(st));localStorage.setItem(key()+'-dirty',JSON.stringify(dirty));localStorage.setItem(key()+'-rev',JSON.stringify(revision))}
function change(fn,rerender=true){fn(st);st.stamp=Date.now();dirty=!!session;persist();if(rerender)render();if(session){setCloudStatus('Cambios pendientes');clearTimeout(timer);timer=setTimeout(sync,650)}}
function applyTheme(){const s=st.settings,t=themes[s.theme]||themes[0], root=document.documentElement;const bg=s.background||t[1], panel=s.panel||t[2],accent=s.accent||t[3];for(const [k,v] of Object.entries({bg,panel,accent,text:s.text||t[4],muted:s.muted||t[5],line:s.line||t[6],panel2:'color-mix(in srgb, '+panel+' 90%, '+(s.text||t[4])+')',accent2:s.accent2||'color-mix(in srgb, '+accent+' 70%, white)',radius:clamp(s.radius,0,32)+'px',glass:clamp(s.glass,60,100)/100}))root.style.setProperty('--'+k,v);root.style.colorScheme=s.theme===7?'light':'dark';root.setAttribute?.('data-palette',s.theme===7?'light':'dark');root.setAttribute?.('data-reel-palette',activeReelPalette(s)?.id||'');root.setAttribute?.('data-palette-curated',activeReelPalette(s)?.recommended?'true':'false');root.setAttribute?.('data-motion',motionEnabled()?'full':'reduced');document.querySelector('meta[name=theme-color]').content=bg}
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
const nav=[['today','◈','Hoy'],['week','▦','Calendario'],['report','▥','Resumen mensual'],['goals','◎','Metas'],['study','✳','Estudio'],['notes','▤','Notas'],['life','✧','Mi vida'],['settings','⚙','Ajustes']];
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
function settingsView(){const s=st.settings;return '<div class="grid">'+card('Personalización','◈',appearanceThemes(s)+'<form data-form="appearance" style="margin-top:15px"><div class="settings-row"><label for="name">Tu nombre</label><input id="name" name="name" value="'+esc(s.name)+'" placeholder="Nombre"></div>'+[['accent','Acento',themes[s.theme][3]],['background','Fondo',themes[s.theme][1]],['panel','Tarjetas',themes[s.theme][2]],['text','Texto',themes[s.theme][4]],['muted','Texto secundario',themes[s.theme][5]],['line','Bordes',themes[s.theme][6]],['accent2','Acento secundario',themes[s.theme][3]]].map(([k,l,v])=>'<div class="settings-row"><label for="'+k+'">'+l+'</label><input id="'+k+'" type="color" name="'+k+'" value="'+esc(s[k]||v)+'"></div>').join('')+'<div class="settings-row"><label>Redondeado</label><input name="radius" type="range" min="0" max="32" value="'+s.radius+'"></div><div class="settings-row"><label>Opacidad de tarjetas</label><input name="glass" type="range" min="60" max="100" value="'+s.glass+'"></div><div class="settings-row"><label for="motion-mode">Animaciones</label><select id="motion-mode" name="motionMode">'+[['auto','Según el dispositivo'],['dynamic','Dinámicas'],['reduced','Reducidas']].map(([v,l])=>'<option value="'+v+'" '+(effectiveMotionMode()===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div class="row wrap" style="margin-top:12px"><button class="btn">Aplicar</button>'+btn('Restablecer colores','reset-colors')+'</div></form>','span6')+
categorySettings()+card('Objetivos diarios','◎','<form data-form="targets" class="stack">'+[['waterGoal','Agua (litros)',.25,100],['sleepGoal','Horas de sueño',1,24],['pagesGoal','Páginas de lectura',1,10000]].map(([k,l,min,max])=>'<div class="settings-row"><label>'+l+'</label><input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='waterGoal'?.25:k==='sleepGoal'?.25:1)+'" value="'+s[k]+'" required></div>').join('')+'<button class="btn">Guardar metas diarias</button></form>','span6')+
card('Sincronización','☁','<p class="muted auth-status">'+(session?'Sesión: '+esc(session.user?.email||'Cuenta conectada'):'Modo local. Configura tu proyecto Supabase para sincronizar la misma cuenta en ambos equipos.')+'</p><p class="muted" style="margin:8px 0">Estado: <span data-cloud-status>'+esc(cloudStatus)+'</span></p>'+(session?'<div class="row wrap">'+btn('Sincronizar','sync-now','btn')+btn('Cerrar sesión','logout')+'</div>':'<form data-form="cloud-config" class="stack"><label class="muted">URL del proyecto<input class="full" type="url" name="url" value="'+esc(config.url||'')+'" placeholder="https://…supabase.co" required></label><label class="muted">Clave pública (publishable o anon)<input class="full" name="apiKey" value="'+esc(config.apiKey||'')+'" required placeholder="sb_publishable_…"></label><button class="btn">Guardar conexión</button></form><form data-form="auth" class="stack" style="margin-top:16px"><input name="email" type="email" placeholder="Correo" required><input name="password" type="password" minlength="6" placeholder="Contraseña" required><div class="row wrap"><button class="btn" name="mode" value="signin">Iniciar sesión</button><button class="ghost" name="mode" value="signup">Crear cuenta</button></div></form>')+'<p class="muted" style="margin-top:12px">No uses claves secretas ni service_role. Consulta el archivo README para instalar la base de datos.</p>','span6')+
card('Datos y respaldo','▤','<div class="stack">'+btn('Exportar respaldo JSON','export','ghost')+'<label class="ghost" style="cursor:pointer">Importar respaldo<input type="file" accept="application/json,.json" id="import-file" hidden></label>'+btn('Cargar datos de ejemplo','demo','ghost')+btn('Borrar datos de este perfil','reset-data','ghost danger')+'<p class="muted">Los datos se almacenan localmente en CopiPlanner. Exporta un respaldo antes de borrar datos o cambiar de equipo. No se envía audio desde esta aplicación; el dictado depende del motor de voz disponible.</p></div>','span6')+'</div>'}
function resetStudyExpansion(){studyPage=0;studyExpanded=false;studyOpenNodes.clear();studyPages.clear()}
function currentStudyMap(){
  const map=st.studyMaps.find(m=>m.id===studyMapID)||st.studyMaps[0]||null;
  if(!map){studyMapID='';studyFocusID='';resetStudyExpansion();return null}
  if(map.id!==studyMapID){studyMapID=map.id;studyFocusID=map.rootId;resetStudyExpansion()}
  if(!map.nodes.some(n=>n.id===studyFocusID))studyFocusID=map.rootId;
  return map;
}
const studyChildren=(m,id)=>m.nodes.filter(n=>n.parentId===id);
const studyNode=(m,id)=>m.nodes.find(n=>n.id===id);
function studyPath(m,id){
  const path=[];let node=studyNode(m,id);
  while(node){path.unshift(node);node=node.parentId?studyNode(m,node.parentId):null}
  return path;
}
function studySubtree(m,id){
  const out=new Set([id]),pending=[id];
  while(pending.length){const parent=pending.pop();for(const child of studyChildren(m,parent)){out.add(child.id);pending.push(child.id)}}
  return out;
}
function studySelectMap(id){
  const m=st.studyMaps.find(m=>m.id===id);if(!m)return;
  studyMapID=m.id;studyFocusID=m.rootId;resetStudyExpansion();render();revealStudyEditor();
}
const studyIsOpen=(m,id)=>id===m.rootId?studyExpanded:studyOpenNodes.has(id);
function studySetOpen(m,id,open){if(id===m.rootId)studyExpanded=open;else if(open)studyOpenNodes.add(id);else studyOpenNodes.delete(id)}
function studyGetPage(m,id){return Math.round(clamp(id===m.rootId?studyPage:(studyPages.get(id)||0),0,Math.max(0,Math.ceil(studyChildren(m,id).length/STUDY_PAGE_SIZE)-1)))}
function studySetPage(m,id,page){if(id===m.rootId)studyPage=page;else studyPages.set(id,page)}
function studyRevealPath(m,id){
  const path=studyPath(m,id);
  for(let i=0;i<path.length-1;i++){
    const parent=path[i].id,child=path[i+1].id;
    studySetOpen(m,parent,true);
    studySetPage(m,parent,Math.floor(studyChildren(m,parent).findIndex(n=>n.id===child)/STUDY_PAGE_SIZE));
  }
}
function studyVisibleNodes(m){
  const result=[{node:studyNode(m,m.rootId),depth:0}];
  for(let i=0;i<result.length;i++){
    const {node,depth}=result[i];if(!studyIsOpen(m,node.id))continue;
    const page=studyGetPage(m,node.id);
    for(const child of studyChildren(m,node.id).slice(page*STUDY_PAGE_SIZE,(page+1)*STUDY_PAGE_SIZE))result.push({node:child,depth:depth+1});
  }
  return result;
}
function studySelectNode(id){
  const m=currentStudyMap();if(!m||!studyNode(m,id))return;
  const prior=motionEnabled()?studySceneSnapshot():null;
  studyFocusID=id;studyRevealPath(m,id);renderStudyFocus(prior);
}
function studyFocus(id){
  const m=currentStudyMap();if(!m||!studyNode(m,id))return;
  const prior=motionEnabled()?studySceneSnapshot():null;
  studyFocusID=id;studyRevealPath(m,id);
  if(studyChildren(m,id).length)studySetOpen(m,id,!studyIsOpen(m,id));
  renderStudyFocus(prior);
}
function studyToggle(id){
  const m=currentStudyMap();if(!m||id!==m.rootId)return;
  if(!studyChildren(m,id).length){studyEditModal(id,true);return}
  studyFocus(id);
}
function studyChangePage(delta){
  const m=currentStudyMap();if(!m||!studyIsOpen(m,studyFocusID))return;
  const p=studyGetPage(m,studyFocusID),next=p+delta;
  if(next<0||next*STUDY_PAGE_SIZE>=studyChildren(m,studyFocusID).length)return;
  const prior=motionEnabled()?studySceneSnapshot():null;
  studySetPage(m,studyFocusID,next);renderStudyFocus(prior);
}
function openStudySection(){
  const m=currentStudyMap();if(m){studyFocusID=m.rootId;resetStudyExpansion()}
}
function revealStudyEditor(){
  const editor=$('.study-editor');if(!editor)return;
  const top=editor.getBoundingClientRect().top,header=$('.app-header')?.getBoundingClientRect().height||0;
  if(top<header||top>(window.innerHeight||800)*.55)editor.scrollIntoView({block:'start',behavior:motionEnabled()?'smooth':'auto'});
}
function studyMapModal(){
  if(st.studyMaps.length>=STUDY_MAP_LIMIT){toast('Alcanzaste el límite de mapas.');return}
  const defaultColor=st.settings.accent||themes[st.settings.theme][3];
  showModal('Nuevo mapa mental','<label>Tema central<input name="title" placeholder="Ej. Ingeniería en Construcción" maxlength="160" required></label><label>Notas del tema (opcional)<textarea name="note" maxlength="6000" placeholder="Ideas, preguntas o apuntes…"></textarea></label><label class="study-color-label">Color del tema<input name="color" type="color" value="'+esc(defaultColor)+'"></label>',v=>{
    if(!v.title.trim()){toast('Escribe el tema central.');return false}
    if(st.studyMaps.length>=STUDY_MAP_LIMIT)return false;
    const rootId=uid(),map={id:uid(),rootId,nodes:[{id:rootId,parentId:null,title:v.title.trim().slice(0,160),note:String(v.note||'').slice(0,6000),color:colorOK(v.color)?v.color:defaultColor}]};
    change(s=>{s.studyMaps.unshift(map);studyMapID=map.id;studyFocusID=rootId;resetStudyExpansion()});
    revealStudyEditor();
  });
}
function studyEditModal(id,adding=false){
  const map=currentStudyMap(),node=map&&studyNode(map,id);if(!node)return;
  if(adding&&map.nodes.length>=STUDY_NODE_LIMIT){toast('Alcanzaste el límite de ramas de este mapa.');return}
  const defaultColor=adding?studyPalette[studyChildren(map,id).length%studyPalette.length]:node.color;
  const heading=adding?(id===map.rootId?'Nuevo subtema de ':'Nueva rama de ')+node.title:(id===map.rootId?'Editar tema central':node.parentId===map.rootId?'Editar subtema':'Editar rama');
  showModal(heading,'<label>Nombre<input name="title" value="'+esc(adding?'':node.title)+'" maxlength="160" placeholder="Nombre del concepto" required></label><label>Notas (opcional)<textarea name="note" maxlength="6000" placeholder="Desarrolla esta idea…">'+esc(adding?'':node.note)+'</textarea></label><label class="study-color-label">Color<input name="color" type="color" value="'+esc(defaultColor)+'"></label>',v=>{
    if(!v.title.trim()){toast('Escribe un nombre.');return false}
    const current=st.studyMaps.find(m=>m.id===map.id),target=current&&studyNode(current,id);
    if(!target){toast('La rama ya no existe.');return false}
    const data={title:v.title.trim().slice(0,160),note:String(v.note||'').slice(0,6000),color:colorOK(v.color)?v.color:defaultColor};
    if(adding&&current.nodes.length>=STUDY_NODE_LIMIT)return false;
    change(()=>{
      if(adding){current.nodes.push({id:uid(),parentId:id,...data});studyMapID=current.id;studyFocusID=id;studyRevealPath(current,id);studySetOpen(current,id,true);studySetPage(current,id,Math.floor((studyChildren(current,id).length-1)/STUDY_PAGE_SIZE))}
      else Object.assign(target,data);
    });
    if(adding)revealStudyEditor();
  });
}
function deleteStudyNode(id){
  const map=currentStudyMap(),n=map&&studyNode(map,id);if(!n)return;
  const subtree=studySubtree(map,id),whole=id===map.rootId;
  const message=whole?'¿Eliminar el mapa «'+n.title+'» y todas sus ramas?':('¿Eliminar «'+n.title+'»'+(subtree.size>1?' y sus '+(subtree.size-1)+' subramas':'')+'?');
  if(!confirm(message+' Esta acción no se puede deshacer.'))return;
  change(s=>{
    if(whole){s.studyMaps=s.studyMaps.filter(m=>m.id!==map.id);studyMapID='';studyFocusID='';resetStudyExpansion()}
    else{map.nodes=map.nodes.filter(n=>!subtree.has(n.id));for(const key of subtree){studyOpenNodes.delete(key);studyPages.delete(key)}if(subtree.has(studyFocusID)){studyFocusID=n.parentId;studyRevealPath(map,studyFocusID)}}
  });
}
function studyNodeMarkup(map,n,depth,index){
  const center=depth===0,count=studyChildren(map,n.id).length,expanded=studyIsOpen(map,n.id)&&count>0,selected=n.id===studyFocusID;
  const action=center?(count?'study-toggle':'study-add-branch'):'study-focus';
  const label=count?(expanded?'Plegar ramas de ':'Desplegar ramas de '):center?'Añadir subtema a ':'Seleccionar ';
  return '<div class="study-node '+(center?'study-node-center':'study-node-branch'+(depth>=2?' study-node-detail':''))+'" style="--node-color:'+esc(n.color)+';--node-delay:'+Math.min(index,8)*30+'ms" data-study-node="'+esc(n.id)+'" data-study-parent="'+esc(n.parentId||'')+'" data-study-depth="'+depth+'" data-study-selected="'+selected+'" data-study-title="'+esc(n.title)+'" '+(!center&&validStudyPosition(n.position)?'data-study-x="'+n.position.x+'" data-study-y="'+n.position.y+'"':'')+'><button type="button" class="study-node-open" data-action="'+action+'" data-id="'+esc(n.id)+'" title="'+esc(n.title)+'" aria-label="'+esc(label+n.title)+'" '+(count?'aria-expanded="'+expanded+'"':'')+(selected?' aria-current="true"':'')+'><span class="study-node-title">'+esc(n.title)+'</span></button>'+btn('+','study-add-branch','study-node-add','data-id="'+esc(n.id)+'" title="'+(center?'Añadir subtema':'Añadir rama')+'" aria-label="Añadir a '+esc(n.title)+'"')+'</div>';
}
function studyToolbar(children){
  const custom=children.some(n=>validStudyPosition(n.position));
  return '<div class="study-map-toolbar" aria-label="Controles del mapa"><div class="study-zoom-group" role="group" aria-label="Zoom">'+btn('−','study-zoom-out','study-tool','aria-label="Alejar mapa" title="Alejar"')+'<span class="study-zoom-level" data-study-zoom-label aria-live="polite">100%</span>'+btn('+','study-zoom-in','study-tool','aria-label="Acercar mapa" title="Acercar"')+'</div><div class="study-map-tools">'+btn('Encajar','study-fit','study-tool','title="Mostrar el mapa completo"')+btn('Ordenar','study-reset-layout','study-tool','title="Restablecer posiciones automáticas" '+(custom?'':'disabled'))+'</div></div>';
}
function studyView(){
  const map=currentStudyMap(),list=st.studyMaps;
  const sidebar='<aside class="card study-library"><div class="study-library-head"><h2>Mis mapas</h2>'+btn('+ Nuevo','study-map-create','btn')+'</div>'+(list.length?'<div class="study-map-list">'+list.map(m=>{
    const root=studyNode(m,m.rootId),active=m.id===studyMapID;
    return '<button type="button" class="study-map-item '+(active?'active':'')+'" data-action="study-map-select" data-id="'+esc(m.id)+'" aria-pressed="'+active+'"><span class="study-map-symbol" style="--map-color:'+esc(root.color)+'" aria-hidden="true">✳</span><span class="study-map-description"><strong>'+esc(root.title)+'</strong><small>'+ (m.nodes.length-1)+' '+(m.nodes.length===2?'rama':'ramas')+'</small></span><span class="study-map-arrow" aria-hidden="true">›</span></button>';
  }).join('')+'</div>':'<p class="muted study-library-empty">Tus mapas aparecerán aquí.</p>')+'</aside>';
  if(!map)return '<div class="study-workspace">'+sidebar+'<section class="card study-empty"><div class="study-empty-visual" aria-hidden="true"><i></i><b></b><i></i><i></i></div><h2>Tu espacio de ideas</h2><p class="muted">Crea un tema central y conecta conceptos en las ramas. Desarrolla cada idea sin perder de vista el tema central.</p>'+btn('Crear mi primer mapa','study-map-create','btn')+'</section></div>';
  const focus=studyNode(map,studyFocusID),children=studyChildren(map,focus.id),pages=Math.max(1,Math.ceil(children.length/STUDY_PAGE_SIZE)),page=studyGetPage(map,focus.id);
  const visible=studyVisibleNodes(map),path=studyPath(map,focus.id),isRoot=focus.id===map.rootId;
  const breadcrumbs='<nav class="study-breadcrumb" aria-label="Ubicación en el mapa">'+path.map((n,i)=>(i?'<span aria-hidden="true">›</span>':'')+'<button type="button" data-action="study-select-node" data-id="'+esc(n.id)+'" '+(i===path.length-1?'aria-current="page"':'')+' title="'+esc(n.title)+'">'+esc(n.title)+'</button>').join('')+'</nav>';
  const pagination=studyIsOpen(map,focus.id)&&pages>1?'<div class="study-map-pages">'+btn('‹','study-page-prev','icon-btn','aria-label="Ramas anteriores" '+(page===0?'disabled':''))+'<span>'+(page*STUDY_PAGE_SIZE+1)+'–'+Math.min(children.length,(page+1)*STUDY_PAGE_SIZE)+' de '+children.length+' ramas</span>'+btn('›','study-page-next','icon-btn','aria-label="Ramas siguientes" '+(page===pages-1?'disabled':''))+'</div>':'';
  return '<div class="study-workspace">'+sidebar+'<section class="card study-editor" style="--study-root-color:'+esc(studyNode(map,map.rootId).color)+'"><div class="study-board" style="--study-root-color:'+esc(studyNode(map,map.rootId).color)+'" aria-label="Mapa mental interactivo" data-study-focus="'+esc(focus.id)+'" data-study-map="'+esc(map.id)+'" data-study-expanded="'+studyExpanded+'"><div class="study-stage"><canvas class="study-connections" aria-hidden="true"></canvas>'+visible.map(({node,depth},i)=>studyNodeMarkup(map,node,depth,i)).join('')+'</div></div><div class="study-editor-head">'+breadcrumbs+'<div class="study-editor-actions">'+btn('Editar','study-edit','ghost','data-id="'+esc(focus.id)+'"')+btn(isRoot?'+ Subtema':'+ Rama','study-add-branch','btn','data-id="'+esc(focus.id)+'"')+btn('Eliminar','study-delete','ghost danger','data-id="'+esc(focus.id)+'" aria-label="'+(isRoot?'Eliminar mapa':'Eliminar rama')+'"')+'</div></div>'+studyToolbar(visible.map(v=>v.node))+'<div class="study-editor-footer"><p class="muted">'+(studyExpanded?'Pincha para desplegar o plegar · Arrastra los nodos para moverlos.':'Pincha el tema central para desplegar sus subtemas.')+'</p>'+pagination+'</div>'+(focus.note?'<div class="study-node-notes"><div class="row between"><h3>Apuntes · '+esc(focus.title)+'</h3>'+btn('Editar','study-edit','ghost','data-id="'+esc(focus.id)+'"')+'</div><p>'+esc(focus.note)+'</p></div>':'')+'</section></div>';
}
// Las ramas se ordenan automáticamente: órbita de hasta ocho, columnas
// para grupos grandes y disposición vertical legible en pantallas pequeñas.
function studyLayout(width,n){
  const w=Math.max(240,Math.floor(Number(width)||800));
  if(w<690){
    const two=w>=360,cols=two?2:1,nodeW=two?Math.floor((w-42)/2):Math.min(245,w-58),nodeH=76,rootSize=142;
    const root={x:w/2,y:n?91:138,w:rootSize,h:rootSize};
    const rows=Math.ceil(n/cols),height=n?224+(rows-1)*112+nodeH/2+35:276;
    return {width:w,height,kind:'mobile',root,points:Array.from({length:n},(_,i)=>({x:two?(i%2?w-12-nodeW/2:12+nodeW/2):w-16-nodeW/2,y:224+Math.floor(i/cols)*112,w:nodeW,h:nodeH}))};
  }
  const rootSize=156,nodeW=160,nodeH=86;
  const height=n<=8?(n>=6?565:500):Math.max(520,Math.ceil(n/2)*110+30);
  const root={x:w/2,y:height/2,w:rootSize,h:rootSize};
  if(n<=8){
    const rx=Math.min(w/2-nodeW/2-30,365),ry=height/2-nodeH/2-28;
    return {width:w,height,kind:'orbit',root,points:Array.from({length:n},(_,i)=>{
      const angle=n===1?0:n===2?i*Math.PI:-Math.PI/2+i*2*Math.PI/n;
      return {x:root.x+Math.cos(angle)*rx,y:root.y+Math.sin(angle)*ry,w:nodeW,h:nodeH};
    })};
  }
  const left=Math.ceil(n/2),right=n-left;
  return {width:w,height,kind:'columns',root,points:Array.from({length:n},(_,i)=>{
    const l=i<left,index=l?i:i-left,count=l?left:right;
    return {x:l?nodeW/2+30:w-nodeW/2-30,y:height*(index+1)/(count+1),w:nodeW,h:nodeH};
  })};
}
// Coordenadas independientes del tamaño de pantalla: las posiciones
// personalizadas son desplazamientos respecto al nodo padre, en unidades del lienzo.
const STUDY_ROOT_SIZE=196,STUDY_BRANCH_SIZE=144;
function studyWorkspaceLayout(branches){
  const size=STUDY_BRANCH_SIZE,rootSize=STUDY_ROOT_SIZE,offsets=[],gap=18;
  const manual=branches.filter(validStudyPosition),occupied=[...manual];
  const radiusFor=ring=>240+(ring-1)*210;
  const pointFor=(ring,j,count)=>{const angle= count===1?0:count===2?j*Math.PI:-Math.PI/2+j*2*Math.PI/count+(ring%2===0 ? Math.PI/(ring*8) : 0);return {x:Math.cos(angle)*radiusFor(ring),y:Math.sin(angle)*radiusFor(ring)}};
  const free=p=>occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=size+gap-1e-5);
  // Los círculos automáticos respetan los que el usuario ya colocó a mano.
  // Si un lugar está ocupado, buscar el hueco libre más cercano al ideal.
  const alternatives=[];
  for(let ring=1;ring<=10;ring++)for(let j=0;j<ring*8;j++)alternatives.push(pointFor(ring,j,ring*8));
  let index=0;
  for(let ring=1;index<branches.length;ring++){
    const capacity=ring*8,count=Math.min(capacity,branches.length-index);
    for(let j=0;j<count;j++,index++){
      const custom=branches[index],ideal=pointFor(ring,j,count);
      let p=validStudyPosition(custom)?custom:ideal;
      if(!validStudyPosition(custom)){
        if(!free(p)){
          let nearest=null,distance=Infinity;
          for(const candidate of alternatives){const d=Math.hypot(candidate.x-ideal.x,candidate.y-ideal.y);if(d<distance&&free(candidate)){nearest=candidate;distance=d}}
          if(nearest)p=nearest;
        }
        occupied.push(p);
      }
      offsets.push({x:p.x,y:p.y,w:size,h:size});
    }
  }
  // Margen para los botones + y la iluminación exterior.
  const rx=Math.max(660,...offsets.map(p=>Math.abs(p.x)+p.w/2+100)),ry=Math.max(480,...offsets.map(p=>Math.abs(p.y)+p.h/2+100));
  const width=Math.ceil(rx*2),height=Math.ceil(ry*2),root={x:width/2,y:height/2,w:rootSize,h:rootSize};
  return {width,height,kind:'orbit',root,points:offsets.map(p=>({...p,x:root.x+p.x,y:root.y+p.y}))};
}
const STUDY_DETAIL_W=166,STUDY_DETAIL_H=66;
// Coordenadas lógicas: cada posición personalizada es relativa a su padre.
// Los satélites no se recolocan al desplegar otras ramas.
function studyTreeLayout(descriptors){
  const root={x:0,y:0,w:STUDY_ROOT_SIZE,h:STUDY_ROOT_SIZE,depth:0,parentIndex:-1};
  const all=[root],ids=new Map(descriptors.map((d,i)=>[d.id,i])),parents=descriptors.map((d,i)=>i===0?-1:(ids.get(d.parentId)??0));
  const direct=descriptors.map((d,i)=>i&&parents[i]===0?i:-1).filter(i=>i>0);
  const orbit=studyWorkspaceLayout(direct.map(i=>descriptors[i].position));
  direct.forEach((i,j)=>{const p=orbit.points[j];all[i]={...p,x:p.x-orbit.root.x,y:p.y-orbit.root.y,depth:1,parentIndex:0}});
  const occupied=all.filter(Boolean);
  const free=p=>occupied.every(q=>Math.abs(q.x-p.x)>=(q.w+p.w)/2+14||Math.abs(q.y-p.y)>=(q.h+p.h)/2+14);
  // BFS: un padre ya está situado cuando se colocan sus hijos.
  for(let parent=1;parent<descriptors.length;parent++){
    const base=all[parent];if(!base)continue;
    const children=parents.map((p,i)=>p===parent?i:-1).filter(i=>i>0);
    if(!children.length)continue;
    const size={w:STUDY_DETAIL_W,h:STUDY_DETAIL_H,depth:base.depth+1,parentIndex:parent};
    const angle=Math.hypot(base.x,base.y)>1?Math.atan2(base.y,base.x):0;
    const ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
    const distance=Math.abs(ux)*(base.w+size.w)/2+Math.abs(uy)*(base.h+size.h)/2+45;
    const step=Math.abs(vx)*size.w+Math.abs(vy)*size.h+26;
    const outward=Math.abs(ux)*size.w+Math.abs(uy)*size.h+34;
    // Priorizar las posiciones que ya guardó el usuario.
    for(const i of children){
      const p=descriptors[i].position;
      if(validStudyPosition(p)){all[i]={...size,x:base.x+p.x,y:base.y+p.y};occupied.push(all[i])}
    }
    children.forEach((i,j)=>{
      if(all[i])return;
      const rows=Math.ceil(children.length/5),count=Math.min(5,children.length-Math.floor(j/5)*5);
      const row=Math.floor(j/5),slot=j%5-(count-1)/2;
      const make=(r,l)=>({...size,x:base.x+ux*(distance+r*outward)+vx*l*step,y:base.y+uy*(distance+r*outward)+vy*l*step});
      let chosen=make(row,slot);
      if(!free(chosen)){
        let best=null,cost=Infinity;
        for(let r=0;r<Math.max(12,rows+7);r++)for(let l=-10;l<=10;l++){
          const candidate=make(r,slot+l);
          const c=(r-row)**2*outward**2+(l*step)**2;
          if(c<cost&&Math.abs(candidate.x-base.x)<=STUDY_POSITION_LIMIT&&Math.abs(candidate.y-base.y)<=STUDY_POSITION_LIMIT&&free(candidate)){best=candidate;cost=c}
        }
        if(!best){for(let r=0;r<24&&!best;r++)for(let l=-16;l<=16;l++){const candidate=make(r,l);if(free(candidate)){best=candidate;break}}}
        if(best)chosen=best;
      }
      all[i]=chosen;occupied.push(chosen);
    });
  }
  const rx=Math.max(660,...all.map(p=>Math.abs(p.x)+p.w/2+100)),ry=Math.max(480,...all.map(p=>Math.abs(p.y)+p.h/2+100));
  const width=Math.ceil(rx*2),height=Math.ceil(ry*2),points=all.map(p=>({...p,x:p.x+width/2,y:p.y+height/2}));
  return {width,height,kind:'orbit',root:points[0],points:points.slice(1),parents};
}
function studyLayoutDescriptors(nodes){return nodes.map((el,i)=>({id:el.dataset.studyNode,parentId:el.dataset.studyParent||(i?nodes[0].dataset.studyNode:''),position:studyNodePosition(el)}))}
function studyNodePosition(el){
  const x=el.dataset?.studyX,y=el.dataset?.studyY;
  if(x===undefined||y===undefined)return null;
  const p={x:Number(x),y:Number(y)};return validStudyPosition(p)?p:null;
}
function studyBounds(layout){
  const all=[layout.root,...layout.points];
  return {left:Math.min(...all.map(p=>p.x-p.w/2)),right:Math.max(...all.map(p=>p.x+p.w/2)),top:Math.min(...all.map(p=>p.y-p.h/2)),bottom:Math.max(...all.map(p=>p.y+p.h/2))};
}
// El feedback sobrevive a los repintados del HTML: se compara el estado anterior
// con el nuevo y se animan únicamente los elementos que realmente cambiaron.
const motionUpgradeKey='copiplanner-motion-082';
if(!localStorage.getItem(motionUpgradeKey))localStorage.setItem(motionUpgradeKey,'intense');
function effectiveMotionMode(){
  const mode=st.settings.motionMode||'dynamic';
  return mode==='auto'&&localStorage.getItem(motionUpgradeKey)==='intense'?'dynamic':mode;
}
const motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)')||{matches:false};
function motionEnabled(){
  const mode=effectiveMotionMode();
  return mode==='dynamic'||(mode!=='reduced'&&!motionPreference.matches);
}
const motionEase='cubic-bezier(.2,.75,.24,1)';
function playMotion(el,frames,options={}){
  if(!el||!motionEnabled()||typeof el.animate!=='function')return null;
  try{return el.animate(frames,{duration:480,easing:motionEase,fill:'none',...options})}catch{return null}
}
function motionElements(sel){return Array.from(app.querySelectorAll?.(sel)||[])}
const motionFills=[
  ['.bottle-liquid','height'],['.book-fill','height'],['.sleep-fill','height'],['.bar-fill','width'],
  ['.habit-cal-progress>span','width'],['.habit-column-progress>span','width'],['.report-progress-track>span','width'],
  ['.trend-bar','height'],['.ring','--p']
];
function motionValue(el,prop){
  return el.style?.getPropertyValue?.(prop)||el.style?.[prop]||'';
}
function motionContext(){
  return view==='today'?'today:'+selected:view==='week'?'week:'+calendarMode+':'+(calendarMode==='month'?calendarAnchor.slice(0,7):week):view==='report'?'report:'+reportMonth:view;
}
let previousMotionContext='';
function captureAppMotion(){
  if(!motionEnabled())return null;
  const fills=motionFills.map(([sel,prop])=>motionElements(sel).map(el=>{
    const target=motionValue(el,prop);let current=target;
    // Si llega un segundo toque durante la animación, continuar desde la altura visible.
    if(prop!=='--p'&&el.getAnimations?.().some(a=>a.playState==='running')){
      const parent=el.parentElement,rect=el.getBoundingClientRect?.(),pr=parent?.getBoundingClientRect?.();
      if(rect&&pr&&pr[prop]>0)current=clamp(rect[prop]/pr[prop]*100,0,100)+'%';
    }else if(prop==='--p'&&el.getAnimations?.().some(a=>a.playState==='running')){
      current=getComputedStyle(el).getPropertyValue('--p').trim()||target;
    }
    return {target,current};
  }));
  const metrics=motionElements('.metric,.habit-cal-rate>strong,.trend-stat,.wheel-average strong,.trend-detail>strong').map(el=>el.textContent);
  const habits=new Map(motionElements('[data-action="habit-day-toggle"]').map(el=>[el.dataset.id+':'+el.dataset.date,el.getAttribute('aria-pressed')]));
  const rows=new Map();
  for(const el of motionElements('[data-activity-id],.month-event[data-id]')){
    const key=el.dataset.activityId||el.dataset.id;
    const r=el.getBoundingClientRect?.(),visible=r&&r.height>0&&r.bottom>0&&r.top<(window.innerHeight||900);
    const old={done:el.classList.contains('completed'),color:motionValue(el,'--task-color'),title:el.textContent,rect:visible?{left:r.left,top:r.top,width:r.width,height:r.height}:null,clone:visible?el.cloneNode?.(true):null};
    rows.set(key,old);
  }
  const goals=new Map(motionElements('[data-action="step-toggle"]').map(el=>[el.dataset.id+':'+el.dataset.step,el.hasAttribute('checked')]));
  const goalDots=motionElements('.goal-day-dot').map(el=>el.classList.contains('met'));
  const checkin=motionElements('.checkin-option input').map(el=>el.hasAttribute('checked'));
  return {view:previousRenderedView,context:previousMotionContext,fills,metrics,habits,rows,goals,goalDots,checkin};
}
function pulseMotion(el,strong=false){
  playMotion(el,[{transform:'scale(.94)',opacity:.83},{transform:'scale('+(strong?1.045:1.018)+')',opacity:1,offset:.50},{transform:'scale(1)',opacity:1}],{duration:strong?500:380,easing:'cubic-bezier(.18,.84,.22,1)'});
}
function lightChangedPanel(el){
  const panel=el?.closest?.('.metric-card,.hero,.habit-calendar-card,.card');
  panel?.classList.add('aurora-changed');
}
function applyAppMotion(old){
  if(!motionEnabled()||!old||old.view!==view)return;
  // Las barras y los anillos mantienen el valor anterior al recrear el DOM.
  motionFills.forEach(([sel,prop],i)=>motionElements(sel).forEach((el,j)=>{
    const prev=old.fills[i]?.[j],now=motionValue(el,prop);
    if(prev?.target&&now&&prev.target!==now){
      playMotion(el,[{[prop]:prev.current},{[prop]:now}],{duration:sel==='.bottle-liquid'?860:680,easing:'cubic-bezier(.16,.74,.25,1)'});
      lightChangedPanel(el);
      if(sel==='.bottle-liquid')el.parentElement?.classList.add('water-in-motion');
    }
  }));
  motionElements('.metric,.habit-cal-rate>strong,.trend-stat,.wheel-average strong,.trend-detail>strong').forEach((el,i)=>{
    if(old.metrics[i]!==undefined&&old.metrics[i]!==el.textContent){
      playMotion(el,[{opacity:.38,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.19,.78,.25,1)'});
      lightChangedPanel(el);
    }
  });
  motionElements('[data-action="habit-day-toggle"]').forEach(el=>{
    const was=old.habits.get(el.dataset.id+':'+el.dataset.date),now=el.getAttribute('aria-pressed');
    if(was!==undefined&&was!==now){pulseMotion(el,true);el.classList.add('motion-commit')}
  });
  motionElements('.goal-day-dot').forEach((el,i)=>{if(old.goalDots[i]!==undefined&&old.goalDots[i]!==el.classList.contains('met'))pulseMotion(el,true)});
  if(old.context!==motionContext()){
    const partition=view==='today'?'.hero':view==='week'?'.calendar-week,.calendar-month-card,.compact-calendar':view==='report'?'.report-charts-grid':'';
    if(partition)motionElements(partition).forEach(el=>playMotion(el,[{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:430}));
    if(view==='today')pulseMotion($('.goal-calendar-day.is-selected'));
  }
  if(old.context===motionContext()){
    const liveRows=motionElements('[data-activity-id],.month-event[data-id]'),liveIDs=new Set(liveRows.map(el=>el.dataset.activityId||el.dataset.id));
    for(const [id,was] of old.rows){
      if(liveIDs.has(id)||!was.rect||!was.clone||!document.body?.append)continue;
      const g=was.clone,r=was.rect;g.classList.add('copi-exit-ghost');g.setAttribute('inert','');g.setAttribute('aria-hidden','true');
      Object.assign(g.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
      document.body.append(g);
      const a=playMotion(g,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(25px) scale(.96)'}],{duration:370,fill:'forwards'});
      a?.finished?.then(()=>g.remove(),()=>g.remove());setTimeout(()=>g.remove(),480);
    }
    for(const el of liveRows){
      const key=el.dataset.activityId||el.dataset.id,was=old.rows.get(key);
      if(!was){playMotion(el,[{opacity:0,transform:'translateX(-15px) scale(.98)'},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:510});el.classList.add('motion-commit')}
      else{
        const r=el.getBoundingClientRect?.(),dx=was.rect&&r?was.rect.left-r.left:0,dy=was.rect&&r?was.rect.top-r.top:0;
        if(Math.abs(dx)+Math.abs(dy)>3)playMotion(el,[{transform:'translate3d('+dx+'px,'+dy+'px,0)'},{transform:'translate3d(0,0,0)'}],{duration:510});
        if(was.done!==el.classList.contains('completed')||was.color!==motionValue(el,'--task-color')||was.title!==el.textContent){el.classList.add('motion-commit');playMotion(el,[{filter:'brightness(1.4)'},{filter:'brightness(1)'}],{duration:650})}
      }
    }
  }
  motionElements('[data-action="step-toggle"]').forEach(el=>{const was=old.goals.get(el.dataset.id+':'+el.dataset.step);if(was!==undefined&&was!==el.hasAttribute('checked'))pulseMotion(el,true)});
  motionElements('.checkin-option input').forEach((el,i)=>{if(old.checkin[i]===false&&el.hasAttribute('checked'))pulseMotion(el.nextElementSibling,true)});
}
let lastFeedbackTime=0,lastFeedbackElement=null;
function tapFeedback(e){
  if(!motionEnabled()||!document.body?.append||!document.createElement)return;
  const el=e.target?.closest?.('button,input[type="checkbox"],.checkin-option,[data-activity-id],.month-event[data-id]');
  if(!el||el.disabled||el.getAttribute('aria-disabled')==='true'||el.closest?.('.study-node-open[data-action="study-focus"],.study-node-open[data-action="study-toggle"]'))return;
  // La ventana modal es de la capa superior de Chromium; el efecto permanece allí.
  const rect=el.getBoundingClientRect();if(rect.width<3||rect.height<3)return;
  const now=Date.now();if(el===lastFeedbackElement&&now-lastFeedbackTime<90)return;
  lastFeedbackElement=el;lastFeedbackTime=now;
  if(modal?.open&&modal.contains(el)){pulseMotion(el,true);return}
  const flash=document.createElement('span');flash.className='copi-tap-light';flash.setAttribute('aria-hidden','true');
  const localX=e.detail&&Number.isFinite(e.clientX)?clamp(e.clientX-rect.left,0,rect.width):rect.width/2;
  const localY=e.detail&&Number.isFinite(e.clientY)?clamp(e.clientY-rect.top,0,rect.height):rect.height/2;
  Object.assign(flash.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',borderRadius:getComputedStyle(el).borderRadius});
  flash.style.setProperty('--tap-x',localX+'px');flash.style.setProperty('--tap-y',localY+'px');
  const accent=getComputedStyle(el).getPropertyValue('--accent').trim();
  if(accent)flash.style.setProperty('--tap-accent',accent);
  document.body.append(flash);flash.addEventListener('animationend',()=>flash.remove(),{once:true});setTimeout(()=>flash.remove(),850);
}
document.addEventListener('click',tapFeedback,true);
// Curvas y luces de estudio. El lienzo se anima solamente al estar visible.
function studyCurve(layout,root,p){
  if(layout.kind==='mobile'){
    const trunk=p.x<=root.x?12:layout.width-12;
    return [root,{x:trunk,y:root.y+70},{x:trunk,y:p.y},p];
  }
  const dx=p.x-root.x,dy=p.y-root.y;
  return Math.abs(dx)>Math.abs(dy)*.8?[root,{x:root.x+dx*.58,y:root.y},{x:p.x-dx*.32,y:p.y},p]:[root,{x:root.x,y:root.y+dy*.55},{x:p.x,y:p.y-dy*.35},p];
}
function studyVisibleCurve(layout,root,end){
  const curve=studyCurve(layout,root,end);
  const dx=end.x-root.x,dy=end.y-root.y,len=Math.hypot(dx,dy);
  if(len<1)return null;
  // Recortar las curvas al borde de los círculos y de las cápsulas.
  const direction=(a,b,fallback)=>{
    const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);
    return d>1e-6?{x:x/d,y:y/d}:fallback;
  };
  const u=direction(root,curve[1],{x:dx/len,y:dy/len});
  const v=direction(end,curve[2],{x:-dx/len,y:-dy/len});
  function radius(p,d,ellipse){
    const w=Math.max(1,p.w/2),h=Math.max(1,p.h/2);
    return ellipse?1/Math.sqrt((d.x/w)**2+(d.y/h)**2):Math.min(w/Math.max(1e-6,Math.abs(d.x)),h/Math.max(1e-6,Math.abs(d.y)));
  }
  const a=radius(root,u,!(root.depth>=2)),b=radius(end,v,!(end.depth>=2));
  if(!Number.isFinite(a+b)||len<a+b+5)return null;
  const start={x:root.x+u.x*a,y:root.y+u.y*a},finish={x:end.x+v.x*b,y:end.y+v.y*b};
  const span=Math.hypot(finish.x-start.x,finish.y-start.y);
  const handle=Math.min(span*.45,130);
  return [start,{x:start.x+u.x*handle,y:start.y+u.y*handle},{x:finish.x+v.x*handle,y:finish.y+v.y*handle},finish];
}
function studyCurvePoint(curve,t){
  const q=1-t,a=q*q*q,b=3*q*q*t,c=3*q*t*t,d=t*t*t;
  return {x:a*curve[0].x+b*curve[1].x+c*curve[2].x+d*curve[3].x,y:a*curve[0].y+b*curve[1].y+c*curve[2].y+d*curve[3].y};
}
// Una escena continua: el mismo lienzo dibuja posiciones, curvas y luz al mismo tiempo.
const STUDY_MORPH_MS=900;
const studySmooth=t=>{t=clamp(t,0,1);return t*t*t*(t*(6*t-15)+10)};
const studyFade=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const studyMix=(a,b,t)=>a+(b-a)*t;
function studyRealNodes(stage){return [...stage.querySelectorAll('[data-study-node]')].filter(n=>!n.classList?.contains('study-ghost'))}
function studySceneSnapshot(){
  const board=$('.study-board'),stage=board?.querySelector('.study-stage');
  const nodes=new Map();if(!stage)return {map:'',nodes};
  const r=stage.getBoundingClientRect(),zoom=Number(stage.dataset?.studyZoom)||1;
  // Incluir las ramas que se están plegando para poder invertir el movimiento
  // sin salto si se pulsa el centro dos veces seguidas.
  for(const el of stage.querySelectorAll('[data-study-node],[data-study-ghost-id]')){
    const id=el.dataset.studyNode||el.dataset.studyGhostId;
    if(!id||nodes.has(id))continue;
    const rect=el.getBoundingClientRect(),center=el.classList.contains('study-node-center');
    const alpha=el.style.opacity===''||el.style.opacity===undefined?1:clamp(Number(el.style.opacity),0,1);
    if(!el.dataset.studyNode&&alpha<.01)continue;
    nodes.set(id,{x:(rect.left-r.left+rect.width/2)/zoom,y:(rect.top-r.top+rect.height/2)/zoom,w:rect.width/zoom,h:rect.height/zoom,center,depth:Number(el.dataset.studyDepth)||0,parentId:el.dataset.studyParent||'',alpha,text:el.textContent,color:motionValue(el,'--node-color'),clone:el.cloneNode?.(true)});
  }
  return {map:board.dataset.studyMap||'',focus:board.dataset.studyFocus||'',expanded:board.dataset.studyExpanded==='true',nodes,zoom,width:r.width/zoom,height:r.height/zoom,left:r.left,top:r.top};
}
function studyTrace(ctx,curve,reveal){
  ctx.beginPath();ctx.moveTo(curve[0].x,curve[0].y);
  if(reveal>=.999){ctx.bezierCurveTo(curve[1].x,curve[1].y,curve[2].x,curve[2].y,curve[3].x,curve[3].y);return}
  const mix=(a,b)=>({x:studyMix(a.x,b.x,reveal),y:studyMix(a.y,b.y,reveal)});
  const ab=mix(curve[0],curve[1]),bc=mix(curve[1],curve[2]),cd=mix(curve[2],curve[3]),abc=mix(ab,bc),bcd=mix(bc,cd),end=mix(abc,bcd);
  ctx.bezierCurveTo(ab.x,ab.y,abc.x,abc.y,end.x,end.y);
}
function paintNeonLink(ctx,layout,root,end,color,opacity,time,index,moving=true){
  if(opacity<.015||Math.hypot(root.x-end.x,root.y-end.y)<5)return;
  const curve=studyVisibleCurve(layout,root,end);if(!curve)return;studyTrace(ctx,curve,1);
  // Contorno limpio y un halo corto, sin resplandor encima del texto.
  ctx.strokeStyle=color;
  for(const [width,alpha] of [[9,.075],[4.5,.21],[2.0,.92]]){
    ctx.lineWidth=width;ctx.globalAlpha=alpha*opacity;ctx.stroke();
  }
  ctx.strokeStyle='#f6fff9';ctx.lineWidth=1;ctx.globalAlpha=.84*opacity;ctx.stroke();
  if(moving){
    const t=((time/2600+index*.217)%1+1)%1;
    const point=studyCurvePoint(curve,t),edge=Math.min(1,t*12,(1-t)*12)*opacity;
    for(let k=6;k>=0;k--){
      const q=studyCurvePoint(curve,Math.max(0,t-k*.012));
      ctx.fillStyle=color;ctx.globalAlpha=edge*(.13+(6-k)*.065);
      ctx.beginPath();ctx.arc(q.x,q.y,1.25+(6-k)*.17,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle=color;ctx.globalAlpha=.19*edge;ctx.beginPath();ctx.arc(point.x,point.y,6.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f3fff8';ctx.globalAlpha=.98*edge;ctx.beginPath();ctx.arc(point.x,point.y,2.0,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function studyPose(from,to,p){
  return {x:studyMix(from.x,to.x,p),y:studyMix(from.y,to.y,p),w:studyMix(from.w,to.w,p),h:studyMix(from.h,to.h,p)};
}
// Se calcula la trayectoria una sola vez por cuadro. La línea y la tarjeta
// utilizan exactamente esas coordenadas; no hay dos relojes de animación.
function studyMorphFrame(scene,elapsed){
  const {all,from,existing,ghosts,reveal}=scene;
  const t=reveal?clamp(elapsed/(scene.duration||STUDY_MORPH_MS),0,1):1;
  const positions=[];
  all.forEach((p,i)=>{
    const q=studySmooth(t/.94),depth=p.depth??(i?1:0);
    if(i===0||existing[i]){
      positions.push({...studyPose(from[i],p,q),depth,alpha:existing[i]?studyMix(from[i].alpha??1,1,studyFade(t/.60)):studyFade(t/.42),shape:q});return;
    }
    const parent=positions[scene.parents?.[i]??0]||positions[0];
    const delay=.045+Math.min(i-1,8)*.015+Math.min(depth-1,4)*.035;
    const progress=studySmooth((t-delay)/(.99-delay)),alpha=studyFade((t-delay)/.30);
    const base={x:parent.x,y:parent.y,w:p.w*.48,h:p.h*.48};
    const point=studyCurvePoint(studyCurve(scene.layout||{kind:'orbit'},parent,p),progress);
    positions.push({...studyPose(base,p,progress),...point,depth,alpha,shape:1});
  });
  const leaving=[],gone=new Map();
  for(const g of ghosts){
    const parent=positions[scene.idToIndex?.get(g.p.parentId)]||gone.get(g.p.parentId)||positions[0];
    const q=studySmooth(t/.84),to={x:parent.x,y:parent.y,w:g.p.w*.38,h:g.p.h*.38};
    const pose={...studyPose(g.p,to,q),depth:g.p.depth,alpha:(g.p.alpha??1)*(1-studyFade(t/.79))};
    leaving.push(pose);gone.set(g.id,pose);
  }
  return {positions,leaving,t};
}
// Ajuste de tipografía a un círculo, con medida real de la fuente.
const studyLabelCache=new Map();
let studyFontContext=null,studyFontsRequested=false,studyFontGeneration=0;
function studyMeasureLabel(text,size,family){
  if(!studyFontContext){
    try{studyFontContext=document.createElement?.('canvas')?.getContext?.('2d')||null}catch{}
  }
  if(studyFontContext){
    studyFontContext.font='700 '+size+'px "'+family+'","Arial Narrow","Segoe UI",sans-serif';
    return studyFontContext.measureText(text).width;
  }
  // Estimación conservadora si el navegador aún no dispone de Canvas.
  return Array.from(text).length*size*.69;
}
function studyFitLabel(text,diameter,preferred,family,measure=studyMeasureLabel){
  const words=String(text).trim().replace(/\s+/gu,' ').split(' ').filter(Boolean);
  if(!words.length)return {size:preferred,lines:['']};
  const radius=diameter*.5-10,lineHeight=1.13,minSize=8;
  const results=new Map();
  const width=(label,size)=>{const k=size+'|'+label;if(!results.has(k))results.set(k,measure(label,size,family));return results.get(k)};
  // Se permite envolver únicamente entre palabras. Cada línea debe quedar
  // dentro de la cuerda del círculo a su altura, con margen para los caracteres.
  for(let size=preferred;size>=minSize;size-=.5){
    for(let count=1;count<=Math.min(words.length,7);count++){
      const lh=size*lineHeight;if(count*lh/2>radius)break;
      const limits=Array.from({length:count},(_,i)=>{
        const y=Math.abs((i-(count-1)/2)*lh)+lh/2;
        return 2*Math.sqrt(Math.max(0,radius*radius-y*y))-4;
      });
      const memo=new Map();
      function partition(start,row){
        if(row===count)return start===words.length?{cost:0,lines:[]}:null;
        const key=start+':'+row;if(memo.has(key))return memo.get(key);
        let best=null;
        for(let end=start+1;end<=words.length-(count-row-1);end++){
          const line=words.slice(start,end).join(' '),w=width(line,size);if(w>limits[row])break;
          const rest=partition(end,row+1);if(!rest)continue;
          const cost=(limits[row]-w)**2+rest.cost;
          if(!best||cost<best.cost)best={cost,lines:[line,...rest.lines]};
        }
        memo.set(key,best);return best;
      }
      const fit=partition(0,0);if(fit)return {size,lines:fit.lines};
    }
  }
  // Un nombre excepcionalmente extenso puede necesitar una fuente menor;
  // se conserva la palabra entera. El nombre completo permanece en el editor.
  const whole=words.join(' '),available=diameter-24;
  let size=Math.min(minSize,available/Math.max(1,width(whole,minSize))*minSize);
  size=Math.max(.2,Math.floor(size*100)/100);
  return {size,lines:[whole]};
}
function studyFitDetailLabel(text,family){
  const words=String(text).trim().replace(/\s+/gu,' ').split(' ');
  const width=STUDY_DETAIL_W-22,height=STUDY_DETAIL_H-12;
  for(let size=19;size>=8;size-=.5){
    const lines=[];let line='',ok=true;
    for(const word of words){
      if(studyMeasureLabel(word,size,family)>width){ok=false;break}
      const next=line?line+' '+word:word;
      if(line&&studyMeasureLabel(next,size,family)>width){lines.push(line);line=word}else line=next;
    }
    if(line)lines.push(line);
    if(ok&&lines.length*size*1.13<=height)return {size,lines};
  }
  const whole=words.join(' ');return {size:Math.max(.2,Math.min(8,width/Math.max(1,studyMeasureLabel(whole,8,family))*8)),lines:[whole]};
}
function studyFitNodeLabel(el,p,zoom){
  const raw=el.dataset?.studyTitle,title=el.querySelector?.('.study-node-title');if(raw===undefined||!title)return;
  const center=!!el.classList?.contains('study-node-center'),family=center?'Copi Study Display':'Copi Study Branch';
  const detail=!!el.classList?.contains('study-node-detail');
  const diameter=center?STUDY_ROOT_SIZE:STUDY_BRANCH_SIZE,preferred=center?27:detail?19:21;
  const text=center?raw.toLocaleUpperCase('es'):raw;
  const cacheKey=studyFontGeneration+'|'+family+'|'+detail+'|'+text;
  let fitted=studyLabelCache.get(cacheKey);
  if(!fitted){fitted=detail?studyFitDetailLabel(text,family):studyFitLabel(text,diameter,preferred,family);if(studyLabelCache.size>2000)studyLabelCache.clear();studyLabelCache.set(cacheKey,fitted)}
  const value=fitted.lines.join('\n');
  if(title.textContent!==value)title.textContent=value;
  const fontSize=Math.round(fitted.size*(detail?Math.min(p.w/STUDY_DETAIL_W,p.h/STUDY_DETAIL_H):Math.min(p.w,p.h)/diameter)*zoom*1000)/1000+'px';
  if(title.style.fontSize!==fontSize)title.style.fontSize=fontSize;
}
function studyLoadFonts(){
  if(studyFontsRequested||!document.fonts?.load)return;
  studyFontsRequested=true;
  Promise.allSettled([document.fonts.load('700 27px "Copi Study Display"'),document.fonts.load('700 21px "Copi Study Branch"')]).then(()=>{
    studyFontGeneration++;studyLabelCache.clear();
    // No reiniciar ni mover el mapa: solo recalcular los rótulos con la fuente definitiva.
    const scene=studyLiveScene;if(!scene?.board?.isConnected)return;
    scene.refitLabels?.();
  });
}
// Proyección directa a píxeles de pantalla, sin escalar una capa de texto.
function studyPlaceNode(el,p,camera=studyCamera){
  const z=camera.zoom;
  const css=v=>Math.round(v*1000)/1000+'px';
  Object.assign(el.style,{
    left:css((p.x-p.w/2)*z),top:css((p.y-p.h/2)*z),
    width:css(p.w*z),height:css(p.h*z),transform:'none'
  });
  studyFitNodeLabel(el,p,z);
}
function applyStudyPose(el,p,base,startCenter,endCenter){
  const roleChange=startCenter!==endCenter,q=p.shape||0;
  studyPlaceNode(el,p);
  el.style.opacity=p.alpha;
  el.style.pointerEvents=p.alpha<.74?'none':'';
  if(roleChange){
    const open=el.querySelector?.('.study-node-open');
    const core=studyMix(startCenter?1:0,endCenter?1:0,q);
    if(open){
      open.style.borderRadius='50%';
      open.style.setProperty('--study-core-mix',Math.round(core*1000)/10+'%');
      open.style.color=core>.51?'#14202a':'#f1f5f5';
    }
  }
}
// Cámara independiente de la geometría y de los datos sincronizados.
const STUDY_ZOOM_MIN=.035,STUDY_ZOOM_MAX=2.6;
let studyCamera={key:'',zoom:1,x:0,y:0,width:0,height:0},studyLiveScene=null,studyCameraTween=0,studyCameraTarget=null;
const studyViewportSize=board=>({w:Math.max(240,board.clientWidth||800),h:Math.max(220,board.clientHeight||500)});
function studyFitCamera(layout,board){
  const b=studyBounds(layout),{w,h}=studyViewportSize(board),pad=Math.min(35,w*.08,h*.08);
  const zoom=clamp(Math.min(1.05,(w-pad*2)/Math.max(1,b.right-b.left),(h-pad*2)/Math.max(1,b.bottom-b.top)),STUDY_ZOOM_MIN,STUDY_ZOOM_MAX);
  return {zoom,x:w/2-(b.left+b.right)/2*zoom,y:h/2-(b.top+b.bottom)/2*zoom};
}
function studyClampCamera(camera,layout,board){
  const {w,h}=studyViewportSize(board),zoom=clamp(camera.zoom,STUDY_ZOOM_MIN,STUDY_ZOOM_MAX);
  const reach=110;
  return {...camera,zoom,x:clamp(camera.x,w/2-(layout.width+reach)*zoom,w/2+reach*zoom),y:clamp(camera.y,h/2-(layout.height+reach)*zoom,h/2+reach*zoom)};
}
function studyApplyCamera(board,stage,camera){
  // El mundo mantiene sus coordenadas originales. La cámara cambia tamaños
  // de layout, no una imagen ampliada por GPU. La letra se rasteriza de nuevo.
  const scene=studyLiveScene?.stage===stage?studyLiveScene:null;
  const {worldW,worldH}=camera;
  Object.assign(stage.style,{left:camera.x+'px',top:camera.y+'px',width:(worldW*camera.zoom)+'px',height:(worldH*camera.zoom)+'px',transform:'none'});
  stage.style.setProperty?.('--study-px',camera.zoom+'px');
  if(stage.dataset)stage.dataset.studyZoom=String(camera.zoom);
  scene?.drawNow?.();
  const label=$('[data-study-zoom-label]');if(label)label.textContent=Math.round(camera.zoom*100)+'%';
  const minus=$('[data-action="study-zoom-out"]'),plus=$('[data-action="study-zoom-in"]');
  if(minus)minus.disabled=camera.zoom<=STUDY_ZOOM_MIN+.00001;if(plus)plus.disabled=camera.zoom>=STUDY_ZOOM_MAX-.00001;
}
function studySetCamera(camera,scene=studyLiveScene){
  if(!scene?.board?.isConnected)return;
  studyCamera=studyClampCamera({...studyCamera,...camera},scene.layout,scene.board);
  studyApplyCamera(scene.board,scene.stage,studyCamera);
}
function studyZoomAt(camera,zoom,x,y){
  const z=clamp(zoom,STUDY_ZOOM_MIN,STUDY_ZOOM_MAX),factor=z/camera.zoom;
  return {...camera,zoom:z,x:x-(x-camera.x)*factor,y:y-(y-camera.y)*factor};
}
function studyAnimateCamera(target){
  const scene=studyLiveScene;if(!scene)return;
  const token=++studyCameraTween,start={...studyCamera};
  studyCameraTarget={...target};
  if(!motionEnabled()||!window.requestAnimationFrame){studySetCamera(target,scene);studyCameraTarget=null;return}
  let first=null;
  function frame(time){
    if(token!==studyCameraTween||scene!==studyLiveScene||!scene.board.isConnected)return;
    if(first===null)first=time;
    const t=studySmooth((time-first)/230);
    studySetCamera({zoom:studyMix(start.zoom,target.zoom,t),x:studyMix(start.x,target.x,t),y:studyMix(start.y,target.y,t)},scene);
    if(t<1)window.requestAnimationFrame(frame);else studyCameraTarget=null;
  }
  window.requestAnimationFrame(frame);
}
function studyZoomBy(factor){
  const scene=studyLiveScene;if(!scene)return;
  const {w,h}=studyViewportSize(scene.board);
  const cam=studyCameraTarget||studyCamera;studyAnimateCamera(studyZoomAt(cam,cam.zoom*factor,w/2,h/2));
}
function studyFit(){if(studyLiveScene)studyAnimateCamera(studyFitCamera(studyLiveScene.layout,studyLiveScene.board))}
function studyResetLayout(){
  const m=currentStudyMap();if(!m)return;
  const list=studyVisibleNodes(m).map(v=>v.node).filter(n=>validStudyPosition(n.position));if(!list.length)return;
  if(!confirm('¿Restablecer la posición automática de los nodos visibles? No se eliminará ningún contenido.'))return;
  studyCamera.key='';change(()=>list.forEach(n=>delete n.position));
}
function studySavePosition(scene,index){
  if(!scene||index<=0)return;
  const m=st.studyMaps.find(m=>m.id===scene.board.dataset.studyMap),id=scene.nodes[index]?.dataset.studyNode,n=m&&studyNode(m,id);
  const parent=scene.layout.parents?.[index]??0;
  if(!n||n.parentId!==scene.nodes[parent]?.dataset.studyNode)return;
  const p=scene.all[index],r=scene.all[parent];
  const position={x:Math.round(clamp(p.x-r.x,-STUDY_POSITION_LIMIT,STUDY_POSITION_LIMIT)*10)/10,y:Math.round(clamp(p.y-r.y,-STUDY_POSITION_LIMIT,STUDY_POSITION_LIMIT)*10)/10};
  if(!validStudyPosition(position))return;
  change(()=>{n.position=position},false);
  const node=scene.nodes[index];if(node?.dataset){node.dataset.studyX=String(position.x);node.dataset.studyY=String(position.y)}
  const order=$('[data-action="study-reset-layout"]');if(order)order.disabled=false;
  const next=studyTreeLayout(studyLayoutDescriptors(scene.nodes));
  if(scene===studyLiveScene&&(next.width>scene.layout.width||next.height>scene.layout.height)){
    studyCamera={...studyCamera,x:studyCamera.x+(scene.layout.root.x-next.root.x)*studyCamera.zoom,y:studyCamera.y+(scene.layout.root.y-next.root.y)*studyCamera.zoom,worldW:next.width,worldH:next.height};
    drawStudyBoard(scene.board,null,false);
  }
}
function studyMoveBranch(scene,index,x,y){
  if(!scene||scene.active||index<=0||!scene.all[index])return false;
  const parents=scene.layout.parents||scene.all.map((_,i)=>i?0:-1),p=scene.all[index],r=scene.all[parents[index]],m=12;
  const moving=new Set([index]);
  for(let i=index+1;i<scene.all.length;i++)if(moving.has(parents[i]))moving.add(i);
  let minX=r.x-STUDY_POSITION_LIMIT-p.x,maxX=r.x+STUDY_POSITION_LIMIT-p.x,minY=r.y-STUDY_POSITION_LIMIT-p.y,maxY=r.y+STUDY_POSITION_LIMIT-p.y;
  for(const i of moving){const q=scene.all[i];minX=Math.max(minX,q.w/2+m-q.x);maxX=Math.min(maxX,scene.layout.width-q.w/2-m-q.x);minY=Math.max(minY,q.h/2+m-q.y);maxY=Math.min(maxY,scene.layout.height-q.h/2-m-q.y)}
  const dx=clamp(x-p.x,minX,maxX),dy=clamp(y-p.y,minY,maxY);
  for(const i of moving){const q=scene.all[i];q.x+=dx;q.y+=dy;studyPlaceNode(scene.nodes[i],q)}
  scene.drawNow?.();return true;
}
// Gestos táctiles y de ratón en el mismo lienzo. Un toque corto abre,
// un desplazamiento de seis píxeles activa arrastre y cancela el clic.
function installStudyGestures(board){
  if(!board.addEventListener||board.dataset.studyGestures==='1')return;
  board.dataset.studyGestures='1';
  const pointers=new Map();let gesture=null,suppressUntil=0;
  const current=()=>studyLiveScene?.board===board?studyLiveScene:null;
  const local=p=>{const r=board.getBoundingClientRect();return {x:p.x-r.left,y:p.y-r.top}};
  const mark=()=>{suppressUntil=Date.now()+450};
  const capture=id=>{try{board.setPointerCapture?.(id)}catch{}};
  const release=id=>{try{if(board.hasPointerCapture?.(id))board.releasePointerCapture(id)}catch{}};
  function clearDecoration(){
    board.classList?.remove('study-panning');
    const s=current();s?.nodes.forEach(n=>n.classList?.remove('study-dragging'));
  }
  function finishDrag(){
    if(gesture?.kind==='drag'&&gesture.changed&&gesture.scene?.board===board){studySavePosition(gesture.scene,gesture.index);mark()}
    clearDecoration();
  }
  function startPinch(){
    finishDrag();const a=[...pointers.values()];if(a.length<2)return;
    const p=local({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2});
    gesture={kind:'pinch',distance:Math.max(10,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)),camera:{...studyCamera},anchor:p,moved:true};
    pointers.forEach((p,id)=>capture(id));mark();
  }
  board.addEventListener('pointerdown',e=>{
    const s=current();if(!s||e.button!==0&&e.pointerType==='mouse'||e.target?.closest?.('.study-node-add'))return;
    studyCameraTween++;studyCameraTarget=null;
    if(!pointers.size)suppressUntil=0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    try{e.target?.setPointerCapture?.(e.pointerId)}catch{}
    if(pointers.size>=2){startPinch();return}
    const el=e.target?.closest?.('.study-node-branch[data-study-node]'),index=el?s.nodes.indexOf(el):-1;
    gesture={kind:index>0?'drag':'pan',index,scene:s,x:e.clientX,y:e.clientY,camera:{...studyCamera},point:index>0?{...s.all[index]}:null,moved:false};
  });
  board.addEventListener('pointermove',e=>{
    const s=current();if(!s||!pointers.has(e.pointerId)||!gesture)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>=2){
      if(gesture.kind!=='pinch')startPinch();
      const a=[...pointers.values()],p=local({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2});
      const zoom=clamp(gesture.camera.zoom*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/gesture.distance,STUDY_ZOOM_MIN,STUDY_ZOOM_MAX);
      const cam=studyZoomAt(gesture.camera,zoom,gesture.anchor.x,gesture.anchor.y);
      studySetCamera({...cam,x:cam.x+p.x-gesture.anchor.x,y:cam.y+p.y-gesture.anchor.y},s);
      mark();if(e.cancelable)e.preventDefault();return;
    }
    if(gesture.kind==='pinch')return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.moved&&Math.hypot(dx,dy)<6)return;
    if(!gesture.moved){gesture.moved=true;capture(e.pointerId);mark();if(gesture.kind==='pan')board.classList?.add('study-panning');else if(!s.active)s.nodes[gesture.index]?.classList.add('study-dragging')}
    if(gesture.kind==='drag'){
      if(!s.active&&s===gesture.scene&&studyMoveBranch(s,gesture.index,gesture.point.x+dx/gesture.camera.zoom,gesture.point.y+dy/gesture.camera.zoom))gesture.changed=true;
    }else studySetCamera({...gesture.camera,x:gesture.camera.x+dx,y:gesture.camera.y+dy},s);
    mark();if(e.cancelable)e.preventDefault();
  });
  function pointerEnd(e){
    if(!pointers.has(e.pointerId))return;const wasPinch=gesture?.kind==='pinch';
    pointers.delete(e.pointerId);release(e.pointerId);
    if(wasPinch){
      mark();
      if(pointers.size>=2){startPinch();return}
      if(pointers.size===1){const p=[...pointers.values()][0];gesture={kind:'pan',scene:current(),x:p.x,y:p.y,camera:{...studyCamera},moved:true};return}
    }
    if(gesture?.moved)mark();
    if(gesture?.kind==='drag'&&!gesture.scene.active&&gesture.scene===current())finishDrag();else clearDecoration();
    gesture=null;if(pointers.size===0)pointers.clear();
  }
  board.addEventListener('pointerup',pointerEnd);board.addEventListener('pointercancel',pointerEnd);
  board.addEventListener('lostpointercapture',e=>{if(e.target===board)pointerEnd(e)});
  board.addEventListener('click',e=>{if(e.detail!==0&&Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
  board.addEventListener('contextmenu',e=>{if(e.target?.closest?.('.study-node'))e.preventDefault()});
  board.addEventListener('wheel',e=>{
    const s=current();if(!s)return;
    if(e.cancelable)e.preventDefault();studyCameraTween++;studyCameraTarget=null;
    const p=local({x:e.clientX,y:e.clientY}),d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
    studySetCamera(studyZoomAt(studyCamera,studyCamera.zoom*Math.exp(-clamp(d,-220,220)*.0022),p.x,p.y),s);
  },{passive:false});
  board.addEventListener('keydown',e=>{
    const s=current();if(!s||s.active||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const el=e.target?.closest?.('.study-node-branch[data-study-node]'),i=el?s.nodes.indexOf(el):-1;if(i<=0)return;
    e.preventDefault();const d=e.shiftKey?50:15,p=s.all[i];
    if(studyMoveBranch(s,i,p.x+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0),p.y+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)))studySavePosition(s,i);
  });
}
let studyLightFrame=0,studyLightGeneration=0,studyObserver=null,previousRenderedView='',previousStudyScene='';
let studyFocusAnimating=false,studyMotionBoard=null;
function stopStudyLights(){
  studyLightGeneration++;
  if(studyLightFrame&&window.cancelAnimationFrame)window.cancelAnimationFrame(studyLightFrame);
  studyLightFrame=0;studyFocusAnimating=false;studyCameraTween++;studyCameraTarget=null;studyLiveScene=null;
  if(studyMotionBoard){studyMotionBoard.classList?.remove('study-morphing');studyMotionBoard=null}
}
function drawStudyBoard(board,prior=null,animateScene=false){
  if(!board?.isConnected)return;
  stopStudyLights();
  const stage=board.querySelector('.study-stage'),canvas=board.querySelector('canvas');
  // Si la ventana cambia de tamaño a mitad del viaje, quitar los restos anteriores.
  stage.querySelectorAll('.study-ghost').forEach(g=>{if(g.classList?.contains('study-ghost'))g.remove()});
  const nodes=studyRealNodes(stage);if(!nodes.length)return;
  const layout=studyTreeLayout(studyLayoutDescriptors(nodes)),all=[layout.root,...layout.points],parents=layout.parents,idToIndex=new Map(nodes.map((n,i)=>[n.dataset.studyNode,i]));
  const vp=studyViewportSize(board),cameraKey=[board.dataset?.studyMap,...nodes.map(n=>n.dataset?.studyNode)].join(':');
  const refit=studyCamera.key!==cameraKey||studyCamera.width!==vp.w||studyCamera.height!==vp.h||studyCamera.worldW!==layout.width||studyCamera.worldH!==layout.height;
  studyCamera=studyClampCamera({...studyCamera,...(refit?studyFitCamera(layout,board):{}),key:cameraKey,width:vp.w,height:vp.h,worldW:layout.width,worldH:layout.height},layout,board);
  studyApplyCamera(board,stage,studyCamera);
  const canAnimate=motionEnabled()&&typeof window.requestAnimationFrame==='function';
  const reveal=canAnimate&&animateScene;
  const same=reveal&&prior?.map===board.dataset?.studyMap;
  const focusChanged=false;
  const currentIDs=new Set(nodes.map(n=>n.dataset.studyNode));
  const folding=!!(same&&[...prior.nodes.keys()].some(id=>!currentIDs.has(id)));
  const opening=!!(same&&nodes.some(n=>!prior.nodes.has(n.dataset.studyNode)));
  const currentRect=stage.getBoundingClientRect?.();
  const ratio=(prior?.zoom||1)/studyCamera.zoom,offsetX=same&&currentRect?(prior.left-currentRect.left)/studyCamera.zoom:0,offsetY=same&&currentRect?(prior.top-currentRect.top)/studyCamera.zoom:0;
  // Proyectar la pose anterior en la cámara nueva: el nodo que se ha
  // pulsado inicia el viaje desde el mismo píxel visible.
  const old=same?new Map([...prior.nodes].map(([id,p])=>[id,{...p,x:p.x*ratio+(Number.isFinite(offsetX)?offsetX:0),y:p.y*ratio+(Number.isFinite(offsetY)?offsetY:0),w:p.w*ratio,h:p.h*ratio}])):new Map();
  const rootID=nodes[0].dataset?.studyNode,oldRoot=old.get(rootID);
  const anchor=old.get(rootID)||oldRoot||layout.root;
  const existing=nodes.map(n=>old.has(n.dataset?.studyNode));
  const from=all.map((p,i)=>reveal?(old.get(nodes[i].dataset?.studyNode)||{x:anchor.x,y:anchor.y,w:p.w*(i ? .55 : .72),h:p.h*(i ? .55 : .72),center:i===0}):p);
  nodes.forEach((node,i)=>{studyPlaceNode(node,all[i]);Object.assign(node.style,{opacity:'1',pointerEvents:''});node.classList?.remove('study-focus-arrival')});
  const ghosts=[],newIDs=new Set(nodes.map(n=>n.dataset?.studyNode));
  if(reveal&&same&&stage.append){
    for(const [id,p] of old){
      if(newIDs.has(id)||!p.clone)continue;
      const ghost=p.clone;
      ghost.classList.add('study-ghost');ghost.removeAttribute('data-study-node');ghost.setAttribute('data-study-ghost-id',id);ghost.setAttribute('aria-hidden','true');ghost.setAttribute('inert','');ghost.querySelectorAll('button').forEach(b=>{b.disabled=true;b.tabIndex=-1});
      studyPlaceNode(ghost,p);Object.assign(ghost.style,{opacity:String(p.alpha??1),pointerEvents:'none'});
      stage.append(ghost);ghosts.push({id,p,el:ghost});
    }
  }
  // Canvas limitado al área visible: resolución física independiente del tamaño
  // del mapa y del zoom. Las líneas no se amplían como un bitmap antiguo.
  const ctx=canvas.getContext('2d');
  if(!ctx){ghosts.forEach(g=>g.el.remove());return}
  function prepareStudyCanvas(){
    const cam=studyCamera,dpr=Math.min(window.devicePixelRatio||1,3,Math.sqrt(8e6/(vp.w*vp.h)),8192/vp.w,8192/vp.h);
    const w=Math.max(1,Math.round(vp.w*dpr)),h=Math.max(1,Math.round(vp.h*dpr));
    if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
    const css=canvas.style;
    css.left=-cam.x+'px';css.top=-cam.y+'px';css.right='auto';css.bottom='auto';
    css.width=vp.w+'px';css.height=vp.h+'px';
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    const dx=w/vp.w,dy=h/vp.h;
    ctx.setTransform(dx*cam.zoom,0,0,dy*cam.zoom,dx*cam.x,dy*cam.y);
    ctx.lineCap='round';ctx.lineJoin='round';
  }
  const colors=nodes.map(n=>getComputedStyle(n).getPropertyValue('--node-color').trim()||'#b9a1ff');
  const duration=focusChanged?900:folding?650:opening?790:730;
  const scene={layout,all,from,existing,focusChanged,folding,ghosts,reveal,duration,parents,idToIndex};
  let active=reveal,first=null,last=-1000,lastElapsed=reveal?0:duration,lastTime=0;
  if(active){board.classList?.add('study-morphing');studyMotionBoard=board;studyFocusAnimating=true}
  let lastPaintZoom=NaN;
  function draw(elapsed,time,moving){
    lastElapsed=elapsed;lastTime=time;
    const f=studyMorphFrame(scene,elapsed),pos=f.positions;
    if(active){
      nodes.forEach((el,i)=>applyStudyPose(el,pos[i],all[i],!!from[i].center,i===0));
      ghosts.forEach((g,i)=>applyStudyPose(g.el,{...f.leaving[i],shape:1},g.p,!!g.p.center,!!g.p.center));
    }else if(lastPaintZoom!==studyCamera.zoom){
      nodes.forEach((el,i)=>studyPlaceNode(el,all[i]));
    }
    lastPaintZoom=studyCamera.zoom;
    prepareStudyCanvas();
    // Conservar las conexiones antiguas mientras la escena se disuelve.
    if(active&&same&&oldRoot){
      const oldPos=new Map(ghosts.map((g,i)=>[g.id,f.leaving[i]]));
      nodes.forEach((node,i)=>{if(existing[i])oldPos.set(node.dataset?.studyNode,pos[i])});
      const alpha=1-studySmooth(f.t/.80);
      for(const [id,p] of old){if(id!==rootID&&!newIDs.has(id)){const end=oldPos.get(id)||p,parent=oldPos.get(p.parentId)||old.get(p.parentId)||oldRoot;paintNeonLink(ctx,layout,parent,end,p.color||'#b9a1ff',Math.min(alpha,end.alpha??1),time,0,moving)}}
    }
    for(let i=1;i<pos.length;i++)paintNeonLink(ctx,layout,pos[parents[i]],pos[i],colors[i],Math.min(pos[parents[i]].alpha,pos[i].alpha),time,i,moving&&studyCamera.zoom>=.20&&(nodes.length<=24||i%3===0));
    if(active&&f.t>=1){
      active=false;studyFocusAnimating=false;board.classList?.remove('study-morphing');studyMotionBoard=null;
      nodes.forEach((n,i)=>{studyPlaceNode(n,all[i]);n.style.opacity='1';n.style.pointerEvents='';const open=n.querySelector?.('.study-node-open');if(open){open.style.borderRadius='';open.style.padding='';open.style.removeProperty('--study-core-mix');open.style.color=''}});
      if(Math.abs(board.clientWidth-vp.w)>1||Math.abs((board.clientHeight||vp.h)-vp.h)>1){const gen=studyLightGeneration;setTimeout(()=>{if(gen===studyLightGeneration&&board.isConnected)drawStudyBoard(board,null,false)},0)}
      ghosts.forEach(g=>g.el.remove());
      if(focusChanged)nodes[0].classList?.add('study-focus-arrival');
    }
  }
  studyLiveScene={board,stage,layout,nodes,all,get active(){return active},
    drawNow:()=>draw(active?lastElapsed:duration,active?lastTime:(typeof performance!=='undefined'?performance.now():Date.now()),canAnimate),
    refitLabels:()=>{if(active)draw(lastElapsed,lastTime,canAnimate);else nodes.forEach((el,i)=>studyFitNodeLabel(el,all[i],studyCamera.zoom))}};
  studyLoadFonts();
  installStudyGestures(board);
  if(!canAnimate){draw(duration,0,false);return}
  const generation=studyLightGeneration;
  function frame(time){
    if(generation!==studyLightGeneration||!board.isConnected||view!=='study')return;
    if(first===null)first=time;
    // Frecuencia del dispositivo durante el cambio (60 Hz o más), sin límite de 30 fps.
    const elapsed=time-first;
    if(active||time-last>= (nodes.length>24?32:15)){
      last=time;
      const rect=board.getBoundingClientRect();
      if(!document.hidden&&(active||(rect.bottom>0&&rect.top<(window.innerHeight||900))))draw(elapsed,time,true);
    }
    if(active||nodes.length>1)studyLightFrame=window.requestAnimationFrame(frame);else studyLightFrame=0;
  }
  draw(reveal?0:duration,0,true);
  if(active||nodes.length>1)studyLightFrame=window.requestAnimationFrame(frame);
}
function refreshStudyBoard(prior,force=false){
  if(studyObserver){studyObserver.disconnect();studyObserver=null}
  const board=$('.study-board');if(!board){stopStudyLights();previousStudyScene='';return}
  const scene=studyMapID+':'+studyFocusID+':'+studyExpanded+':'+studyPage+':'+studyRealNodes(board.querySelector('.study-stage')).map(n=>n.dataset.studyNode+':'+n.textContent+':'+motionValue(n,'--node-color')+':'+(n.dataset.studyX||'')+':'+(n.dataset.studyY||'')).join('|');
  drawStudyBoard(board,prior,force||previousStudyScene!==scene);previousStudyScene=scene;
  if(typeof ResizeObserver!=='undefined'){
    let lastWidth=board.clientWidth,lastHeight=board.clientHeight;
    studyObserver=new ResizeObserver(()=>{if((board.clientWidth!==lastWidth||board.clientHeight!==lastHeight)&&!studyFocusAnimating){lastWidth=board.clientWidth;lastHeight=board.clientHeight;drawStudyBoard(board,null,false)}});
    studyObserver.observe(board);
  }
}
// En la navegación interna se conserva el contenedor real, y con él el scroll.
// Solo se sustituyen los nodos y los controles de la rama, no toda la app.
function renderStudyFocus(prior){
  const editor=$('.study-editor'),board=$('.study-board');
  if(!editor||!board||!document.createElement||!board.replaceChildren){render();return false}
  const template=document.createElement('template');template.innerHTML=studyView();
  const fresh=template.content.querySelector('.study-editor'),next=fresh?.querySelector('.study-board');
  if(!next){render();return false}
  if(studyObserver){studyObserver.disconnect();studyObserver=null}stopStudyLights();
  const nextStage=next.querySelector('.study-stage');
  
  editor.querySelector('.study-editor-head').replaceWith(fresh.querySelector('.study-editor-head'));
  board.dataset.studyFocus=next.dataset.studyFocus;board.dataset.studyMap=next.dataset.studyMap;board.dataset.studyExpanded=next.dataset.studyExpanded;const color=next.style?.getPropertyValue('--study-root-color');if(color)board.style.setProperty('--study-root-color',color);
  board.replaceChildren(nextStage);
  const tools=editor.querySelector('.study-map-toolbar'),nextTools=fresh.querySelector('.study-map-toolbar');if(tools&&nextTools)tools.replaceWith(nextTools);
  editor.querySelector('.study-editor-footer').replaceWith(fresh.querySelector('.study-editor-footer'));
  editor.querySelector('.study-node-notes')?.remove();
  const notes=fresh.querySelector('.study-node-notes');if(notes)editor.append(notes);
  refreshStudyBoard(prior,true);
  if(prior?.focus===board.dataset.studyFocus)board.querySelector('[data-study-selected="true"] .study-node-open')?.focus?.({preventScroll:true});
  return true;
}
function finishRender(oldMotion,oldStudy){
  if(studyObserver){studyObserver.disconnect();studyObserver=null}stopStudyLights();
  const main=$('.main');
  if(previousRenderedView!==view){
    if(motionEnabled()){main?.classList.add('view-enter');pulseMotion($('.top-nav button.active'))}
    previousRenderedView=view;
  }
  applyAppMotion(oldMotion);previousMotionContext=motionContext();
  if(view!=='study'){previousStudyScene='';return}
  refreshStudyBoard(oldStudy);
}
let navigationGeneration=0;
async function navigateView(id){
  if(!Object.hasOwn(titles,id))return;
  if(id===view){window.scrollTo(0,0);return;}
  const generation=++navigationGeneration,oldMain=$('.main');
  const departure=playMotion(oldMain,[{opacity:1,transform:'translate3d(0,0,0)'},{opacity:.10,transform:'translate3d(0,-9px,0)'}],{duration:140,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  if(departure?.finished)try{await departure.finished}catch{}
  if(generation!==navigationGeneration)return;
  if(!['week','today'].includes(id))clearActivitySelection();
  if(id==='week'&&view==='today')setCalendarAnchor(selected);
  if(id==='study')openStudySection();
  view=id;render();window.scrollTo(0,0);
}
const titles={today:['Hoy','Organiza tus tareas y cuida tus rutinas.'],week:['Calendario','Organiza tus tareas por semana o por mes.'],report:['Resumen mensual','Mira tu progreso durante el mes.'],goals:['Metas','Convierte tus objetivos en pasos concretos.'],notes:['Notas','Un lugar para guardar tus ideas.'],study:['Estudio','Conecta tus ideas y organiza lo que aprendes.'],life:['Mi vida','Revisa tu equilibrio personal y tu progreso.'],settings:['Ajustes','Personaliza CopiPlanner y conecta tus dispositivos.']};
function render(){const oldMotion=captureAppMotion(),oldStudy=motionEnabled()?studySceneSnapshot():null;applyTheme();const [title,subtitle]=titles[view];app.innerHTML='<div class="shell"><header class="app-header"><div class="app-header-inner"><button class="logo brand-home" data-action="nav" data-id="today" aria-label="CopiPlanner, ir a Hoy"><span class="logo-mark"><img class="copito-mark" src="logo-copito.png?v=0.9.0" alt="" width="42" height="42" decoding="async" draggable="false"></span><span>CopiPlanner</span><small class="version-label" title="Versión activa">V'+APP_VERSION+'</small></button><nav class="nav top-nav" aria-label="Navegación principal">'+nav.map(([id,ic,label])=>'<button data-action="nav" data-id="'+id+'" class="'+(view===id?'active':'')+'" '+(view===id?'aria-current="page"':'')+'><span class="symbol" aria-hidden="true">'+ic+'</span>'+(id==='report'?'<span class="report-nav-full">Resumen mensual</span><span class="report-nav-short">Resumen</span>':'<span>'+label+'</span>')+'</button>').join('')+'</nav><div class="header-status status"><span class="dot"></span><span data-cloud-status>'+esc(cloudStatus)+'</span></div></div></header><main class="main '+(selectedActivities().length&&['week','today'].includes(view)?'selection-active':'')+'"><header class="topbar"><div><h1>'+title+'</h1><p class="muted">'+subtitle+'</p></div><div class="top-actions">'+(view==='today'?'<div class="date-navigation">'+btn('‹','day-prev','icon-btn','aria-label="Día anterior"')+'<input type="date" id="day-picker" value="'+selected+'" aria-label="Fecha">'+btn('›','day-next','icon-btn','aria-label="Día siguiente"')+'</div>':'')+(['report','study'].includes(view)?'':btn('+ Tarea','task-add','btn'))+'</div></header>'+(conflict?'<div class="banner"><strong>Hay cambios distintos en el PC y el celular.</strong><p>Elige qué versión conservar. Puedes exportar tu versión local antes de decidir.</p><div class="row wrap">'+btn('Usar la nube','conflict-remote')+btn('Conservar este dispositivo','conflict-local','btn')+btn('Exportar local','export')+'</div></div>':'')+({today:todayView,week:weekView,report:reportView,goals:goalsView,study:studyView,notes:notesView,life:lifeView,settings:settingsView}[view]())+'</main><div id="activity-selection-root">'+(['week','today'].includes(view)?activitySelectionDock():'')+'</div></div>';const navBar=$('.top-nav'),activeNav=$('.top-nav button.active');if(navBar&&activeNav&&navBar.scrollWidth>navBar.clientWidth){const offset=activeNav.getBoundingClientRect().left-navBar.getBoundingClientRect().left;navBar.scrollLeft=Math.max(0,offset-(navBar.clientWidth-activeNav.offsetWidth)/2)}finishRender(oldMotion,oldStudy)}
let modalClosing=false;
function closePlannerModal(){
  if(!modal?.open||modalClosing)return;
  const exit=playMotion(modal,[{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(10px) scale(.975)'}],{duration:185,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  if(!exit?.finished){modal.close();return}
  modalClosing=true;modal.classList.add('is-closing');
  const done=()=>{if(!modalClosing)return;modalClosing=false;modal.classList.remove('is-closing');try{exit.cancel()}catch{};if(modal.open)modal.close()};
  exit.finished.then(done,done);setTimeout(done,260);
}
modal?.addEventListener('cancel',e=>{if(motionEnabled()){e.preventDefault();closePlannerModal()}});
function showModal(title,body,onSubmit,onDelete){modal.innerHTML='<div class="modal-head"><h2>'+esc(title)+'</h2><button type="button" class="icon-btn" aria-label="Cerrar" data-close>×</button></div><form class="modal-form">'+body+'<div class="row wrap">'+(onDelete?'<button class="ghost danger" type="button" data-delete>Eliminar</button>':'')+'<button class="ghost" type="button" data-close>Cancelar</button><button type="submit" class="btn">Guardar</button></div></form>';modal.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closePlannerModal());modal.querySelector('[data-delete]')?.addEventListener('click',()=>{if(confirm('¿Eliminar este elemento?')){onDelete();closePlannerModal()}});modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(modalClosing)return;if(onSubmit(Object.fromEntries(new FormData(e.target)),e.target)!==false)closePlannerModal()};modal.showModal()}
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
case 'study-map-create':studyMapModal();break;
case 'study-map-select':studySelectMap(id);break;
case 'study-focus':studyFocus(id);break;
case 'study-select-node':studySelectNode(id);break;
case 'study-toggle':studyToggle(id);break;
case 'study-zoom-in':studyZoomBy(1.23);break;
case 'study-zoom-out':studyZoomBy(1/1.23);break;
case 'study-fit':studyFit();break;
case 'study-reset-layout':studyResetLayout();break;
case 'study-edit':studyEditModal(id,false);break;
case 'study-add-branch':studyEditModal(id,true);break;
case 'study-delete':deleteStudyNode(id);break;
case 'study-page-prev':studyChangePage(-1);break;
case 'study-page-next':studyChangePage(1);break;
case 'nav':await navigateView(id);break;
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
case 'theme':if(themes[Number(id)])change(s=>{s.settings.theme=Number(id);s.settings.reelPalette='';for(const k of paletteFields)s.settings[k]=''});break;
case 'theme-reel':{const p=reelPalettes.find(p=>p.id===id);if(p)change(s=>applyReelPalette(s.settings,p));break}
case 'reset-colors':change(s=>{const p=activeReelPalette(s.settings);if(p)applyReelPalette(s.settings,p);else{for(const k of paletteFields)s.settings[k]='';s.settings.reelPalette=''}});break;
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
app.addEventListener('change',async e=>{const el=e.target,a=el.dataset.action,id=el.dataset.id;if(el.matches?.('.checkin-option input[type=radio]'))pulseMotion(el.nextElementSibling,true);if(el.id==='report-day-picker'&&el.value){setReportDay(el.value);return}if(el.id==='day-picker'&&el.value){selected=el.value;render();return}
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
if(a==='appearance'){localStorage.setItem(motionUpgradeKey,'chosen');change(s=>{Object.assign(s.settings,values,{radius:+values.radius,glass:+values.glass})});toast('Apariencia guardada')}
if(a==='targets'){change(s=>{for(const k of ['waterGoal','sleepGoal','pagesGoal'])s.settings[k]=+values[k]});toast('Objetivos guardados')}
if(a==='cloud-config'){try{const u=new URL(values.url.trim());if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.pathname!=='/'||u.search||u.hash)throw Error();const k=values.apiKey.trim();if(k.startsWith('sb_secret_'))throw Error();if(!k.startsWith('sb_publishable_')){try{let payload=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.role!=='anon')throw Error()}catch{throw Error()}}config={url:u.origin,apiKey:k};localStorage.setItem('orbita-cloud',JSON.stringify(config));toast('Conexión guardada. Inicia sesión.')}catch{toast('Usa una URL oficial de Supabase y una clave pública válida.')}} 
if(a==='auth'){await auth(values.email,values.password,e.submitter?.value||'signin')}
});
function validBackup(v){const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),safeID=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x),str=x=>typeof x==='string',dateStr=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(date(x))&&iso(date(x))===x,num=x=>typeof x==='number'&&Number.isFinite(x),list=(x,fn)=>Array.isArray(x)&&x.every(fn);if(!obj(v)||!obj(v.settings)||!obj(v.records)||!obj(v.wheel)||(v.waterUnit!==undefined&&v.waterUnit!=='L'))return false;let s=v.settings;
if(s.motionMode!==undefined&&!['auto','dynamic','reduced'].includes(s.motionMode))return false;
if(v.studyMaps!==undefined&&!validStudyMaps(v.studyMaps))return false;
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
if(!remote){if(firstLogin&&!dirty){let guest=getJSON('orbita-guest',null);if(guest&&validBackup(guest)&&(guest.tasks.length||guest.habits.length||guest.notes.length||guest.studyMaps?.length||guest.goals.length||guest.streaks.length||Object.keys(guest.records).length||JSON.stringify(normalizeCategories(guest.categories))!==JSON.stringify(normalizeCategories(defaultCategories)))&&confirm('No hay datos en esta cuenta. ¿Copiar tu Planner local a la nube?')){st=normalize(guest);dirty=true;rerender=true}}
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
motionPreference.addEventListener?.('change',()=>{if(effectiveMotionMode()==='auto')render()});
mobileCalendarQuery.addEventListener?.('change',()=>{if(view==='week')renderFilteredCalendar()});
render();if(session)sync();
if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol)){
  const sw=navigator.serviceWorker;let hadController=!!sw.controller,refreshing=false;
  sw.addEventListener('controllerchange',()=>{if(hadController&&!refreshing){refreshing=true;if(modal?.open||document.activeElement?.matches?.('input,textarea,select'))toast('Actualización lista. Cierra y vuelve a abrir la app al terminar.');else location.reload()}hadController=true});
  sw.register('./sw.js?v='+APP_VERSION,{updateViaCache:'none'}).then(reg=>reg.update()).catch(console.warn);
}

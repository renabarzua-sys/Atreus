const $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal');
const APP_VERSION='0.10.13';
const mobileCalendarQuery=window.matchMedia?.('(max-width: 760px)')||{matches:false};
const isCompactCalendar=()=>mobileCalendarQuery.matches;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
// Chile continental: zona IANA que incorpora los cambios estacionales del reloj.
const chileZone='America/Santiago';
const chileDateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:chileZone,year:'numeric',month:'2-digit',day:'2-digit'});
const chileTimeFormat=new Intl.DateTimeFormat('es-CL',{timeZone:chileZone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function chileParts(formatter,at=new Date()){return Object.fromEntries(formatter.formatToParts(at).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))}
function chileDate(at=new Date()){const {year,month,day}=chileParts(chileDateFormat,at);return year+'-'+month+'-'+day}
function chileClock(at=new Date()){const {hour,minute,second}=chileParts(chileTimeFormat,at);return {time:hour+':'+minute,seconds:second,hour:Number(hour),decimalHour:Number(hour)+Number(minute)/60+Number(second)/3600}}
function chileGreeting(at=new Date()){const h=chileClock(at).hour;return h<6||h>=21?'Buenas noches':h<12?'Buenos días':'Buenas tardes'}
function plannerDisplayName(settings=st.settings,user=session?.user){
 const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,64):'';
 const meta=user?.user_metadata||{};
 return clean(settings?.name)||clean(meta.display_name)||clean(meta.full_name)||clean(meta.name)||clean(meta.preferred_username)||clean(meta.user_name)||clean(user?.email?.split('@')[0]);
}
function plannerGreeting(at=new Date()){
 const name=plannerDisplayName();return chileGreeting(at)+(name?', '+name:'');
}
const date=s=>new Date(s+'T12:00:00'), today=()=>chileDate(), shift=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return iso(d)}, weekStart=s=>shift(s,-((date(s).getDay()+6)%7));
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
// Cada tema conserva su identidad en ambas condiciones de iluminación.
const classicSecondary=['#F0BD83','#A5D9ED','#A5A4F6','#79D8DB','#E5BA82','#D99EB0','#9DB8EF','#7E9E97'];
const altReel={
 eclipse:['#ECEAF6','#FDFBFF','#29243D','#5C5770','#D7D1E7','#B5A5F1','#7CC6C4'],
 boreal:['#E6F1EC','#FAFEFC','#203B34','#526D62','#CADDD3','#80C9AE','#99B6EB'],
 matcha:['#F0F1E5','#FCFDF6','#343D2B','#626B54','#D5DBC8','#C1D796','#E0B087'],
 brasa:['#F5EAE6','#FFF9F5','#482C2F','#775B59','#E7D5D0','#F0B18F','#E1A3BB'],
 niebla:['#121B2C','#202E40','#EDF4FF','#B1C3D9','#3E526B','#A5B4FC','#6AD0D0'],
 papiro:['#19251F','#29392F','#FAF1DF','#C6CEB8','#485E4C','#9BD0B6','#E9A48B'],
 'lino-marino-ambar':['#121D30','#22324C','#F5EBDD','#BEC8D6','#41516B','#FFB841','#8AB3EC'],
 'carbon-pizarra-menta':['#E8EEED','#F8FCFB','#24343A','#52676C','#D0DCD9','#72CCAF','#A4B6C8'],
 'cielo-oceano-coral':['#10232F','#1D3544','#E9F4FF','#B1CAD9','#38586B','#FF9D89','#85C5E9'],
 'morado-negro-neon':['#F1EAF9','#FFFBFF','#30243F','#6B5B79','#DDCEE9','#FF946F','#AF96EB'],
 'coral-crema-ultramar':['#F5EEE3','#FFFBF4','#252E69','#596087','#D9D6E3','#F89182','#A6ACEB']
};
const altClassic=[
 ['#F5EEE6','#FFFBF5','#3A2D24','#746456','#E1D5C8','#F3A56D','#DFBD83'],
 ['#E7F2EB','#FAFEFB','#263C2D','#536B5B','#CBDED1','#8DD7AC','#9BBFD9'],
 ['#E9EFF8','#F8FBFF','#283B56','#5A6C87','#D0DBEC','#92B7EF','#B3A7E9'],
 ['#F1EDF8','#FEFBFF','#362B4E','#695A80','#DDD3EB','#BCA5F0','#88C7CF'],
 ['#F7ECF1','#FFF9FC','#482D3E','#79586B','#E8D4DF','#EDA3C2','#E7C396'],
 ['#F4EAE0','#FFF9F2','#493326','#796252','#E6D5C6','#EAB380','#D9A3B4'],
 ['#E6F2F0','#FAFEFD','#234341','#52716D','#CAE1DB','#83D0C9','#A2BAE8'],
 ['#201D19','#302A24','#F8F0E5','#C6BBAE','#4E473C','#F3A86B','#8FBCB2']
];
const variantKeys=['background','panel','text','muted','line','accent','accent2'];
const modeFromBase=s=>s.theme===7?'day':'night';
const displayMode=s=>['day','night'].includes(s.themeMode)?s.themeMode:modeFromBase(s);
function paletteBase(s){
 const p=activeReelPalette(s),t=themes[s.theme]||themes[0];
 return p?p.colors:{background:t[1],panel:t[2],accent:t[3],text:t[4],muted:t[5],line:t[6],accent2:classicSecondary[s.theme]||classicSecondary[0]};
}
function paletteAppearance(s,mode=displayMode(s)){
 const p=activeReelPalette(s),base=paletteBase(s);
 if(mode===modeFromBase(s))return Object.fromEntries(paletteFields.map(k=>[k,colorOK(s[k])?s[k]:base[k]]));
 const values=(p?altReel[p.id]:altClassic[s.theme])||altClassic[0];
 const alternate=Object.fromEntries(variantKeys.map((k,i)=>[k,values[i]]));
 const saved=s.modeColors?.[mode]||{};
 return Object.fromEntries(paletteFields.map(k=>[k,colorOK(saved[k])?saved[k]:alternate[k]]));
}
function normalizeModeColors(v){
 const result={};
 for(const mode of ['day','night'])if(v?.[mode]&&typeof v[mode]==='object')result[mode]=Object.fromEntries(paletteFields.filter(k=>colorOK(v[mode][k])).map(k=>[k,v[mode][k]]));
 return result;
}
function activeReelPalette(s){
  const p=reelPalettes.find(p=>p.id===s.reelPalette);
  if(p&&s.theme===p.base&&paletteFields.some(k=>!!s[k]))return p;
  // Un dispositivo anterior puede conservar los colores pero no reconocer
  // el identificador nuevo. Recuperar la selección si la paleta coincide.
  return reelPalettes.find(p=>s.theme===p.base&&paletteFields.every(k=>String(s[k]||'').toLowerCase()===p.colors[k].toLowerCase()))||null;
}
function applyReelPalette(s,p){
  s.themeMode=displayMode(s);s.theme=p.base;s.reelPalette=p.id;s.modeColors={};Object.assign(s,p.colors);
}
function appearanceThemes(s){
  const active=activeReelPalette(s);
  const preview=c=>'<span class="theme-preview" aria-hidden="true" style="--preview-bg:'+c.background+';--preview-card:'+c.panel+';--preview-text:'+c.text+';--preview-accent:'+c.accent+';--preview-secondary:'+c.accent2+'"><span class="theme-preview-panel"><i></i><i></i></span><span class="theme-preview-colors"><i></i><i></i></span></span>';
  const tile=(label,colors,action,id,selected)=>'<button type="button" class="theme-tile palette-tile'+(selected?' selected':'')+'" data-action="'+action+'" data-id="'+id+'" aria-pressed="'+selected+'">'+preview(colors)+'<span class="theme-name">'+esc(label)+'</span><span class="theme-tile-check" aria-hidden="true">✓</span></button>';
  const customTile=p=>tile(p.name,paletteAppearance({...p.colors,theme:p.base,reelPalette:p.id},displayMode(s)),'theme-reel',p.id,active?.id===p.id);
  const recommended=reelPalettes.filter(p=>p.recommended),others=reelPalettes.filter(p=>!p.recommended);
  const classic=themes.map((t,i)=>tile(t[0],paletteAppearance({theme:i},displayMode(s)),'theme',i,!active&&i===s.theme)).join('');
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
const focusScenes=[['pond','Estanque koi'],['aurora','Aurora boreal'],['forest','Bosque lluvioso'],['cosmos','Cosmos'],['plain','Clásico']];
const normalizeScene=(v,fallback='pond')=>focusScenes.some(([id])=>id===v)?v:fallback;
function sceneOptions(selected){return focusScenes.map(([id,label])=>'<option value="'+id+'" '+(selected===id?'selected':'')+'>'+label+'</option>').join('')}
// Ciclo horario de Chile continental: fotografías de un mismo paisaje, transición
// de opacidad y animaciones compositor-only (sin un canvas renderizado a cada cuadro).
const heroPeriods={morning:{label:'Mañana',greeting:'Buenos días'},day:{label:'Día',greeting:'Buen día'},evening:{label:'Tarde',greeting:'Buenas tardes'},night:{label:'Noche',greeting:'Buenas noches'}};
function heroPeriod(hour=chileClock().hour){return hour>=6&&hour<11?'morning':hour>=11&&hour<17?'day':hour>=17&&hour<21?'evening':'night'}
function heroSceneKind(settings=st.settings){
 if(settings.heroTimeMode==='lake')return 'auto';
 return settings.heroTimeMode==='manual'?normalizeScene(settings.heroScene,'pond'):'pond';
}
function heroSceneOptions(settings){
 const value=heroSceneKind(settings);
 return sceneOptions(value)+'<option value="auto" '+(value==='auto'?'selected':'')+'>Lago según hora</option>';
}
function normalizePondLight(value){
 return value==='neutral'||Object.hasOwn(heroPeriods,value)?value:'auto';
}
function pondLightOptions(selected){
 const choices=[['auto','Según hora de Chile'],['neutral','Original'],...Object.entries(heroPeriods).map(([key,p])=>[key,p.label])];
 return choices.map(([key,label])=>'<option value="'+key+'" '+(key===selected?'selected':'')+'>'+label+'</option>').join('');
}
// La hora local se convierte en una mezcla continua, no en cuatro filtros binarios.
// Los puntos son artísticos (no un cálculo astronómico), y se interpolan con
// una curva de pendiente cero en los extremos. La noche continúa al cruzar medianoche.
const pondDayKeys=[[0,3],[4.5,3],[7.5,0],[13.25,1],[19,2],[22.5,3],[24,3]];
const pondLightNames=Object.keys(heroPeriods),pondNeutral=new Float32Array(4);
const pondLightStates=new WeakMap();
function pondClockWeights(mode,hour){
 const out=new Float32Array(4);
 if(mode==='neutral')return out;
 if(mode!=='auto'){const i=pondLightNames.indexOf(mode);if(i>=0)out[i]=1;return out}
 const h=((hour%24)+24)%24;
 for(let i=1;i<pondDayKeys.length;i++){
  const [a,first]=pondDayKeys[i-1],[b,last]=pondDayKeys[i];
  if(h<=b){const x=(h-a)/(b-a),f=x*x*(3-2*x);out[first]+=1-f;out[last]+=f;break}
 }
 return out;
}
function pondLightFrame(node,now=performance.now()){
 const state=node&&pondLightStates.get(node);
 if(!state)return pondNeutral;
 const active=node.dataset.animate==='true';
 const x=active?Math.min(1,Math.max(0,(now-state.started)/3200)):1,f=x*x*(3-2*x);
 for(let i=0;i<4;i++)state.value[i]=state.from[i]+(state.target[i]-state.from[i])*f;
 const changed=!state.css||state.value.some((v,i)=>Math.abs(v-state.css[i])>.001||((v===0||v===1)&&v!==state.css[i]));
 if(changed){
  const [m,d,e,n]=state.value;
  for(let i=0;i<4;i++){
   const band=state.bands[i];if(!band)continue;
   band.style.opacity=state.value[i].toFixed(4);
   const lit=state.value[i]>.005?'true':'false';if(band.dataset.lit!==lit)band.dataset.lit=lit;
  }
  // La capa botánica y el modo sin GPU reciben la misma exposición ambiental.
  const vars={
   '--pond-plant-bright':1+.20*m+.23*d-.08*e-.46*n,
   '--pond-plant-saturate':1-.12*m+.10*d+.08*e-.24*n,
   '--pond-plant-sepia':.13*m+.26*e,
   '--pond-fallback-bright':1+.52*m+.72*d+.12*e-.43*n,
   '--pond-fallback-sepia':.24*m+.52*e,
   '--pond-fallback-saturate':1-.10*m+.24*d+.16*e-.22*n,
   '--pond-fallback-hue':-8*m-15*e+35*n,
   '--pond-fish-bright':1+.13*m+.28*d-.06*e-.23*n
  };
  for(const [k,v] of Object.entries(vars))node.style.setProperty(k,k.endsWith('-hue')?v.toFixed(3)+'deg':v.toFixed(4));
  state.css=new Float32Array(state.value);
 }
 return state.value;
}
function applyPondLight(node,mode,hour){
 if(!node||node.dataset.scene!=='pond')return;
 mode=normalizePondLight(mode);
 const period=mode==='auto'?heroPeriod(hour):mode,now=performance.now(),target=pondClockWeights(mode,hour);
 if(node.dataset.pondLight!==period)node.dataset.pondLight=period;
 let state=pondLightStates.get(node);
 const before=state?.css;
 if(!state){
  state={mode,target,from:new Float32Array(target),value:new Float32Array(target),started:now-3200,css:null,bands:Array.from(node.querySelectorAll('.pond-light-band'))};
  pondLightStates.set(node,state);
 }else{
  if(state.mode!==mode){pondLightFrame(node,now);state.from=new Float32Array(state.value);state.started=now;state.mode=mode}
  state.target=target;
 }
 pondLightFrame(node,now);
 // Al desactivar animaciones, la hora real sigue actualizando el fotograma
 // estático, sin arrancar otro bucle ni alterar el temporizador.
 if(pondCanvas?.parentElement===node&&!pondFrame&&before!==state.css)pondDraw(pondElapsed,0);
}
function pondLightMarkup(){
 return '<div class="pond-light-surface" aria-hidden="true">'+Object.keys(heroPeriods).map(period=>'<div class="pond-light-band pond-light-'+period+'"><i></i></div>').join('')+'</div>';
}
function heroCycleMarkup(){
 return '<div class="hero-time-cycle" aria-hidden="true">'+Object.keys(heroPeriods).map(key=>'<div class="hero-time-tile hero-time-'+key+'"></div>').join('')+
 '<div class="hero-air hero-air-morning"><i></i><i></i></div><div class="hero-air hero-air-day"><i></i><i></i></div><div class="hero-air hero-air-evening"><i></i><i></i></div><div class="hero-air hero-air-night"><i></i><i></i></div></div>';
}
let heroAutoNode=null,heroAutoObserver=null,heroVisibilityObserver=null;
function heroAutoStop(){
 if(heroAutoObserver)heroAutoObserver.disconnect();if(heroVisibilityObserver)heroVisibilityObserver.disconnect();
 heroAutoObserver=null;heroVisibilityObserver=null;heroAutoNode=null;
}
function heroAtlasLayout(w,h){
 // El atlas original es 1672 x 941 con cuatro cuadrantes iguales.
 const tw=836,th=470.5,fit=Math.max(w/(tw-2),h/(th-2));
 return {size:(1672*fit)+'px '+(941*fit)+'px',x0:(w-tw*fit)/2,x1:(w-tw*fit)/2-tw*fit,y0:(h-th*fit)/2,y1:(h-th*fit)/2-th*fit};
}
function heroSizeAtlas(hero){
 if(!hero?.isConnected)return;
 const w=hero.clientWidth,h=hero.clientHeight;if(!w||!h)return;
 const p=heroAtlasLayout(w,h);
 hero.style.setProperty('--time-atlas-size',p.size);
 for(const k of ['x0','x1','y0','y1'])hero.style.setProperty('--time-'+k,p[k]+'px');
}
function heroApplyPeriod(hero,hour){
 if(!hero)return;
 const period=heroPeriod(hour);
 if(hero.dataset.period!==period)hero.dataset.period=period;
 const label=hero.querySelector('[data-hero-period]');if(label&&label.textContent!==heroPeriods[period].label)label.textContent=heroPeriods[period].label;
}
function heroAutoMount(hero){
 if(hero!==heroAutoNode){
  heroAutoStop();heroAutoNode=hero;heroSizeAtlas(hero);hero.dataset.visible='true';
  if(typeof ResizeObserver==='function'){heroAutoObserver=new ResizeObserver(()=>heroSizeAtlas(hero));heroAutoObserver.observe(hero)}
  if(typeof IntersectionObserver==='function'){heroVisibilityObserver=new IntersectionObserver(entries=>{for(const e of entries)hero.dataset.visible=e.isIntersecting?'true':'false'});heroVisibilityObserver.observe(hero)}
 }
 heroApplyPeriod(hero,chileClock().hour);
}
const pomodoroDefaults={focus:25,short:5,long:15,longEvery:4,autoAdvance:false,soundEnabled:true,volume:100,animatePond:true,scene:'pond'};
function normalizePomodoroSettings(v){
 const n=(k,min,max)=>Number.isFinite(Number(v?.[k]))&&v?.[k]!==null&&v?.[k]!==''?Math.round(clamp(v[k],min,max)):pomodoroDefaults[k];
 return {focus:n('focus',1,180),short:n('short',1,60),long:n('long',1,90),longEvery:n('longEvery',1,12),autoAdvance:v?.autoAdvance===true,soundEnabled:v?.soundEnabled!==false,volume:n('volume',0,100),animatePond:v?.animatePond!==false,scene:normalizeScene(v?.scene,'pond'),pondLight:normalizePondLight(v?.pondLight)};
}
function blank(){return {categories:normalizeCategories(defaultCategories),waterUnit:'L',tasks:[],habits:[],records:{},streaks:[],goals:[],notes:[],studyMaps:[],wheel:Object.fromEntries(areas.map(a=>[a,5])),settings:{name:'',theme:0,reelPalette:'',accent:'',background:'',panel:'',text:'',muted:'',line:'',accent2:'',radius:18,glass:100,motionMode:'dynamic',themeMode:'',modeColors:{},lightStyle:'dual',heroScene:'aurora',heroTimeMode:'auto',pomodoro:{...pomodoroDefaults},waterGoal:2,pagesGoal:10,readingTitle:'',sleepGoal:8},stamp:0}}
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
  next.settings.themeMode=displayMode(next.settings);
  next.settings.modeColors=normalizeModeColors(next.settings.modeColors);
  next.settings.lightStyle=next.settings.lightStyle==='mono'?'mono':'dual';
  next.settings.pomodoro=normalizePomodoroSettings(next.settings.pomodoro);
  next.settings.heroScene=normalizeScene(next.settings.heroScene,'aurora');
  next.settings.heroTimeMode=['manual','lake'].includes(next.settings.heroTimeMode)?next.settings.heroTimeMode:'auto';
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
let st=normalize(getJSON(key(),blank())), view='today', selected=today(), week=weekStart(selected), calendarAnchor=selected, calendarMode='week', year=Number(today().slice(0,4)), goalYear=2027, dirty=getJSON(key()+'-dirty',false), revision=getJSON(key()+'-rev',0), saving=false, cloudStatus=session?'Conectando…':'En este dispositivo', conflict=null, timer, toastTimer;
// Notas y sincronización: la base guarda firmas de cada campo y nota,
// no una segunda copia de todos los datos. La comparación es independiente
// del orden de las claves JSON que devuelve Postgres.
const syncClone=v=>JSON.parse(JSON.stringify(v));
function syncFingerprint(v){
 const canonical=JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)??'undefined';
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<canonical.length;i++){const c=canonical.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519);b^=b>>>13}
 return canonical.length.toString(36)+'-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
const syncEqual=(a,b)=>syncFingerprint(a)===syncFingerprint(b);
const noteSign=n=>n===undefined?null:syncFingerprint(n);
const noteSignatures=notes=>Object.fromEntries((Array.isArray(notes)?notes:[]).map(n=>[n.id,noteSign(n)]));
const syncFields=data=>Object.keys(data||{}).filter(k=>k!=='notes'&&k!=='stamp');
const syncFieldSigs=data=>Object.fromEntries(syncFields(data).map(k=>[k,syncFingerprint(data[k])]));
const syncGeneralEqual=(a,b)=>syncEqual(syncFieldSigs(a),syncFieldSigs(b));
const syncDataEqual=(a,b)=>syncGeneralEqual(a,b)&&syncEqual(a.notes,b.notes);
const syncFieldValue=(obj,k)=>Object.hasOwn(obj||{},k)?obj[k]:undefined;
const makeSyncBase=(data,rev,blocked=false)=>({revision:rev,fields:syncFieldSigs(data),notes:noteSignatures(data.notes),blocked:!!blocked});
function loadSyncBase(){
 if(!session)return null;
 const saved=getJSON(key()+'-sync-base-v1',null);
 if(saved&&saved.revision===revision&&saved.fields&&saved.notes)return saved;
 // Migración de versiones anteriores: una copia limpia es una base válida.
 return !dirty&&revision>0?makeSyncBase(st,revision):null;
}
let syncBase=loadSyncBase(),syncLimited=false,syncErrorDetail='';
function rememberSyncBase(data,rev,blocked=false){
 syncBase=makeSyncBase(data,rev,blocked);
 try{localStorage.setItem(key()+'-sync-base-v1',JSON.stringify(syncBase))}catch{/* La base en memoria sigue funcionando. */}
}
function validSyncNotes(notes){
 return Array.isArray(notes)&&notes.every(n=>n&&typeof n==='object'&&!Array.isArray(n)&&typeof n.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(n.id)&&typeof n.title==='string'&&typeof n.text==='string'&&typeof n.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)&&!isNaN(date(n.date))&&iso(date(n.date))===n.date)&&new Set(notes.map(n=>n.id)).size===notes.length;
}
function syncBackupValid(data){try{return validBackup(data)}catch{return false}}
function notesOnlyMerge(base,local,raw){
 // Preserve the complete original cloud row except its notes. A missing
 // notes field is an older format; a malformed one must never be overwritten.
 const notes=mergeSyncNotes(base?base.notes:null,local.notes,raw.notes||[]);
 return {cloud:{...raw,notes},visible:{...local,notes},blocked:!syncGeneralEqual(local,raw)};
}
function mergeSyncNotes(base,localNotes=[],remoteNotes=[]){
 const l=new Map(localNotes.map(n=>[n.id,n])),r=new Map(remoteNotes.map(n=>[n.id,n]));
 const result=[],copies=[],all=new Set([...l.keys(),...r.keys()]);
 const order=[...new Set([...localNotes.filter(n=>!r.has(n.id)).map(n=>n.id),...r.keys(),...l.keys(),...Object.keys(base||{})])];
 for(const id of order){
  const ln=l.get(id),rn=r.get(id),ls=noteSign(ln),rs=noteSign(rn),bs=base===null?undefined:syncFieldValue(base,id)??null;
  let chosen;
  if(ls===rs)chosen=ln;
  else if(base!==null&&ls===bs)chosen=rn;
  else if(base!==null&&rs===bs)chosen=ln;
  // Sin base (migración de un conflicto previo) conserva las notas de ambos.
  // Si se editó mientras el otro dispositivo borraba, se conserva el texto editado.
  else if(!ln||!rn)chosen=ln||rn;
  else{
   chosen=rn;
   const copyId='nota-copia-'+syncFingerprint([id,ln]);
   if(!all.has(copyId)){all.add(copyId);copies.push({...ln,id:copyId,title:ln.title+' (otra edición)'})}
  }
  if(chosen)result.push(chosen);
 }
 return syncClone([...copies,...result]);
}
function mergePlannerState(base,local,remote,forceConflict=false){
 const notes=mergeSyncNotes(base?base.notes:null,local.notes,remote.notes);
 const merged={...remote};let blocked=forceConflict&&!syncGeneralEqual(local,remote);
 for(const k of new Set([...syncFields(local),...syncFields(remote),...Object.keys(base?.fields||{})])){
  const lv=syncFieldValue(local,k),rv=syncFieldValue(remote,k),ls=syncFingerprint(lv),rs=syncFingerprint(rv),bs=base?syncFieldValue(base.fields,k)??syncFingerprint(undefined):undefined;
  let value;
  if(ls===rs)value=lv;
  else if(base&&ls===bs)value=rv;
  else if(base&&rs===bs)value=lv;
  else{blocked=true;value=rv}
  if(value===undefined)delete merged[k];else merged[k]=value;
 }
 const cloud={...(blocked?remote:merged),notes};
 const visible={...(blocked?local:merged),notes};
 return {cloud:syncClone(cloud),visible:syncClone(visible),blocked};
}
// Una edición hecha mientras la petición está en vuelo no se pierde al recibir
// la respuesta. Si además llegó un cambio remoto al mismo campo, se reserva ese
// conflicto para el usuario sin impedir que se sigan sincronizando las notas.
function rebaseSyncEdits(before,current,visible){
 return mergePlannerState(makeSyncBase(before,0),current,visible);
}
function notesDraftKey(){return key()+'-notes-draft-v1'}
function readNotesDraft(){return getJSON(notesDraftKey(),{title:'',text:''})}
function saveNotesDraft(form){try{localStorage.setItem(notesDraftKey(),JSON.stringify({title:form.elements.title.value,text:form.elements.text.value}))}catch{}}
function localNotesAvailable(){
 if(!session)return [];
 const imported=new Set(getJSON(key()+'-guest-notes-imported-v1',[])),existing=new Map(st.notes.map(n=>[n.id,n]));
 const notes=getJSON('orbita-guest',null)?.notes;
 return (Array.isArray(notes)?notes:[]).filter(n=>n&&typeof n.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(n.id)&&typeof n.title==='string'&&typeof n.text==='string'&&typeof n.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)&&!isNaN(date(n.date))&&iso(date(n.date))===n.date&&!imported.has(noteSign(n))&&!syncEqual(existing.get(n.id),n));
}
function importLocalNotes(){
 const notes=localNotesAvailable();if(!notes.length)return;
 if(!confirm('¿Copiar '+notes.length+' '+(notes.length===1?'nota local':'notas locales')+' a tu cuenta actual? No se borrará ninguna nota de la nube.'))return;
 const imported=new Set(getJSON(key()+'-guest-notes-imported-v1',[]));
 notes.forEach(n=>imported.add(noteSign(n)));
 change(s=>{s.notes=mergeSyncNotes(null,notes,s.notes)});
 try{localStorage.setItem(key()+'-guest-notes-imported-v1',JSON.stringify([...imported]))}catch{}
 refreshNotesUI();toast('Notas copiadas a tu cuenta.');
}
function noteSyncLabel(status=cloudStatus){
 if(!session)return 'Solo en este dispositivo · inicia sesión para sincronizar.';
 if(!navigator.onLine)return 'Sin conexión · se guardan en este dispositivo.';
 if(status==='Sincronizando…'||status==='Conectando…')return status;
 if(status==='Sin sincronizar')return 'Sin sincronizar · '+(syncErrorDetail||'puedes reintentar.');
 if(syncBase&&syncEqual(noteSignatures(st.notes),syncBase.notes))return syncLimited?'Notas sincronizadas · otros datos necesitan revisión.':'Notas sincronizadas con tu cuenta.';
 return 'Notas pendientes de sincronización.';
}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4000)}
function setCloudStatus(s){cloudStatus=s;document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=s);document.querySelectorAll('[data-notes-status]').forEach(el=>el.textContent=noteSyncLabel(s));document.querySelectorAll('[data-sync-error]').forEach(el=>{el.textContent=syncErrorDetail;el.hidden=!syncErrorDetail})}
function persist(){localStorage.setItem(key(),JSON.stringify(st));localStorage.setItem(key()+'-dirty',JSON.stringify(dirty));localStorage.setItem(key()+'-rev',JSON.stringify(revision))}
function change(fn,rerender=true){fn(st);st.stamp=Date.now();dirty=!!session;persist();if(rerender)render();if(session){setCloudStatus('Cambios pendientes');clearTimeout(timer);timer=setTimeout(sync,650)}}
function accentInk(hex){
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const luminance=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
 return luminance>=.179?'#000000':'#FFFFFF';
}
function applyTheme(){
 const s=st.settings, c=paletteAppearance(s),root=document.documentElement,mode=displayMode(s),secondary=s.lightStyle==='mono'?c.accent:c.accent2;
 for(const [k,v] of Object.entries({bg:c.background,panel:c.panel,accent:c.accent,text:c.text,muted:c.muted,line:c.line,panel2:'color-mix(in srgb, '+c.panel+' 90%, '+c.text+')',accent2:c.accent2,'light-primary':c.accent,'light-secondary':secondary,'on-accent':accentInk(c.accent),radius:clamp(s.radius,0,32)+'px',glass:clamp(s.glass,60,100)/100}))root.style.setProperty('--'+k,v);
 root.style.colorScheme=mode==='day'?'light':'dark';
 root.setAttribute?.('data-palette',mode==='day'?'light':'dark');root.setAttribute?.('data-light-style',s.lightStyle);
 root.setAttribute?.('data-reel-palette',activeReelPalette(s)?.id||'');root.setAttribute?.('data-palette-curated',activeReelPalette(s)?.recommended?'true':'false');
 root.setAttribute?.('data-motion',motionEnabled()?'full':'reduced');document.querySelector('meta[name=theme-color]').content=c.background;
}

// Pomodoro: las preferencias viajan con el planner; el reloj es local al dispositivo.
const pomoPhases={focus:'Concentración',short:'Descanso corto',long:'Descanso largo'};
let pomoOwner='',pomoState=null;
const pomoPrefs=()=>normalizePomodoroSettings(st.settings.pomodoro);
const pomoDuration=phase=>pomoPrefs()[phase]*60000;
function pomoEnsure(){
 const owner=key()+'-pomodoro-v1';
 if(owner===pomoOwner&&pomoState)return pomoState;
 if(pomoOwner&&pomoOwner!==owner)pomoStopAlarm();
 const raw=getJSON(owner,{}),phase=Object.hasOwn(pomoPhases,raw?.phase)?raw.phase:'focus',duration=pomoDuration(phase);
 const num=(n,min,max,fallback)=>Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
 const totalMs=num(raw?.totalMs,1000,180*60000,duration);
 let status=['running','paused','idle'].includes(raw?.status)?raw.status:'idle',endAt=num(raw?.endAt,0,Number.MAX_SAFE_INTEGER,0);
 if(status==='running'&&!endAt)status='idle';
 const day=raw?.day===today()?raw.day:today();
 pomoOwner=owner;pomoState={phase,status,endAt,totalMs:status==='idle'?duration:totalMs,remainingMs:status==='idle'?duration:num(raw?.remainingMs,0,totalMs,totalMs),visited:raw?.visited===true,day,completed:raw?.day===day?Math.floor(num(raw?.completed,0,10000,0)):0,sinceLong:Math.floor(num(raw?.sinceLong,0,10000,0)),notice:'',miniPosition:pomoNormalizePosition(raw?.miniPosition),periodsDone:Math.floor(num(raw?.periodsDone,0,10000000,0)),alarm:raw?.alarm&&Object.hasOwn(pomoPhases,raw.alarm.phase)&&Number.isFinite(raw.alarm.at)?{phase:raw.alarm.phase,at:raw.alarm.at,cycle:raw.alarm.cycle===true}:null};
 if(pomoState.alarm){pomoState.status='idle';pomoState.endAt=0;}
 return pomoState;
}
function pomoSave(){try{localStorage.setItem(pomoOwner,JSON.stringify(pomoState))}catch{}}
function pomoMs(p=pomoEnsure(),now=Date.now()){
 return p.status==='running'?Math.max(0,Math.min(p.totalMs,p.endAt-now)):p.status==='idle'?pomoDuration(p.phase):Math.max(0,p.remainingMs);
}
function pomoTotal(p=pomoEnsure()){return p.status==='idle'?pomoDuration(p.phase):p.totalMs}
function pomoTime(ms){
 const seconds=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(seconds/60),s=seconds%60;
 return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function pomoSetPhase(phase,run=false,now=Date.now()){
 const p=pomoEnsure(),duration=pomoDuration(phase);
 Object.assign(p,{phase,status:run?'running':'idle',totalMs:duration,remainingMs:duration,endAt:run?now+duration:0});
}
function pomoNext(completed,now=Date.now(),auto=false){
 const p=pomoEnsure(),old=p.phase;
 if(p.day!==today()){p.day=today();p.completed=0}
 if(old==='focus'&&completed){p.completed++;p.sinceLong++}
 if(old==='long')p.sinceLong=0;
 const next=old==='focus'?p.sinceLong>=pomoPrefs().longEvery?'long':'short':'focus';
 pomoSetPhase(next,completed?false:auto,now);
 if(completed){p.periodsDone++;p.alarm={phase:old,at:now,cycle:p.periodsDone%3===0}}
 p.notice=(completed?pomoPhases[old]+' completado. ':'Etapa omitida. ')+pomoPhases[next]+(!completed&&auto?' en curso.':' listo.');
 pomoSave();
 if(old==='focus'&&completed)pondFlowerReward(p.completed,now);
}
function pomoTick(now=Date.now()){
 const p=pomoEnsure();
 if(p.alarm){pomoSyncAlarmSound();pomoAlarmUI();pomoPaint(now);return}
 if(p.status==='running'&&now>=p.endAt){
   pomoNext(true,now,false);pomoAlarmFinished();
   pomoRefreshUI();
 }else if(p.day!==today()){p.day=today();p.completed=0;pomoSave();pondFlowerReward(0,now);if(view==='pomodoro')pomoRefreshUI()}
 pomoPaint(now);
}
function pomoAction(action,id,now=Date.now()){
 pomoTick(now);const p=pomoEnsure();
 if(p.alarm){pomoAlarmUI();return}
 if(action==='toggle'){
   p.visited=true;p.notice='';if(p.status!=='running'&&pomoPrefs().soundEnabled){pomoUnlockSound()}else if(p.status==='running')pomoStopAlarm();
   if(p.status==='running'){p.remainingMs=pomoMs(p,now);p.status='paused';p.endAt=0}
   else{if(p.status==='idle'){p.totalMs=pomoDuration(p.phase);p.remainingMs=p.totalMs}
     p.status='running';p.endAt=now+p.remainingMs}
 }else if(action==='phase'&&Object.hasOwn(pomoPhases,id)){
   if(id===p.phase)return;
   if(p.status!=='idle'&&!confirm('¿Cambiar de etapa? Se reiniciará el tiempo actual.'))return;
   pomoStopAlarm();pomoSetPhase(id,false,now);p.notice='';
 }else if(action==='reset'){
   pomoStopAlarm();pomoSetPhase(p.phase,false,now);p.notice='';
 }else if(action==='skip'){pomoStopAlarm();pomoNext(false,now,false)}
 else if(action==='dismiss'&&p.status!=='running'){p.visited=false}
 pomoSave();pomoRefreshUI();
}
function pomoToggleLabel(p){return p.status==='running'?'Pausar':p.status==='paused'?'Continuar':'Iniciar'}
function pomoStatusLabel(p){return p.status==='running'?'En curso':p.status==='paused'?'En pausa':'Preparado'}
function pomoProgress(p,now=Date.now()){return clamp(100*(1-pomoMs(p,now)/pomoTotal(p)),0,100)}
function pomoTimerMarkup(){
 const p=pomoEnsure(),prefs=pomoPrefs(),time=pomoTime(pomoMs(p));
 return '<div class="pomo-phase-switch" role="group" aria-label="Etapa">'+Object.entries(pomoPhases).map(([id,label])=>'<button type="button" data-action="pomo-phase" data-id="'+id+'" class="'+(p.phase===id?'selected':'')+'" aria-pressed="'+(p.phase===id)+'">'+label+'</button>').join('')+'</div>'+
 '<div class="pomo-clock-area"><div class="pomo-orbit" data-pomo-progress style="--pomo-progress:'+pomoProgress(p)+'%"><div class="pomo-clock-face"><span class="pomo-stage-label">'+pomoPhases[p.phase]+'</span><strong class="pomo-time" data-pomo-time role="timer" aria-label="Tiempo restante">'+time+'</strong><span class="pomo-status"><i class="'+(p.status==='running'?'running':'')+'"></i>'+pomoStatusLabel(p)+'</span></div></div></div>'+
 '<div class="pomo-controls">'+btn(pomoToggleLabel(p),'pomo-toggle','btn pomo-primary')+btn('Reiniciar','pomo-reset','ghost')+btn('Saltar','pomo-skip','ghost')+'</div>'+
 '<div class="pomo-session-summary"><div><span class="muted">Sesiones de hoy</span><strong>'+p.completed+'</strong></div><div><span class="muted">Hasta el descanso largo</span><div class="pomo-session-dots">'+Array.from({length:prefs.longEvery},(_,i)=>'<i class="'+(i<Math.min(p.sinceLong,prefs.longEvery)?'done':'')+'"></i>').join('')+'</div></div></div>'+
 (p.notice?'<p class="pomo-notice" role="status">'+esc(p.notice)+'</p>':'');
}
function pomodoroView(){
 const p=pomoEnsure(),prefs=pomoPrefs();
 if(!p.visited){p.visited=true;pomoSave()}
 const field=(k,label,min,max)=>'<label class="pomo-field"><span>'+label+'</span><span class="pomo-input-unit"><input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="1" value="'+prefs[k]+'" required><span>'+(k==='longEvery'?'sesiones':'min')+'</span></span></label>';
 const corner=pomoCornerName(p.miniPosition);
 const corners=[['tl','Arriba a la izquierda'],['tr','Arriba a la derecha'],['bl','Abajo a la izquierda'],['br','Abajo a la derecha'],['custom','Posición personalizada']];
 return '<section id="pomo-scene" class="pomo-scene" data-scene="'+prefs.scene+'" aria-label="Pomodoro con fondo animado">'+
 '<div class="pomo-pond-background" aria-hidden="true"></div><canvas id="pomo-pond-canvas" class="pomo-pond-canvas" aria-hidden="true"></canvas>'+pondLightMarkup()+'<div class="pomo-pond-shade" aria-hidden="true"></div>'+
 '<div class="pomo-scene-toolbar"><div class="pomo-scene-brand"><span aria-hidden="true">◷</span> Pomodoro</div><div class="pomo-scene-tools"><label class="pomo-scene-picker"><span class="scene-picker-label">Fondo</span><select id="pomo-scene-choice" aria-label="Fondo del Pomodoro">'+sceneOptions(prefs.scene)+'</select></label><label class="pomo-scene-picker pond-light-picker"><span class="scene-picker-label">Luz</span><select id="pomo-pond-light" aria-label="Iluminación del estanque">'+pondLightOptions(prefs.pondLight)+'</select></label><button id="pomo-settings-button" class="pomo-scene-tool" type="button" data-action="pomo-settings-panel" aria-label="Ajustes del Pomodoro" aria-expanded="'+pomoSettingsOpen+'" aria-controls="pomo-settings-panel">⚙ <span>Ajustes</span></button></div></div>'+
 '<div class="pomo-scene-center"><section class="pomo-main-card" id="pomo-timer-root">'+pomoTimerMarkup()+'</section></div>'+
 '<aside class="pomo-settings-panel" id="pomo-settings-panel" '+(pomoSettingsOpen?'':'hidden')+'><div class="pomo-panel-head"><h2>Configura tu ritmo</h2>'+btn('×','pomo-settings-panel','pomo-panel-close','aria-label="Cerrar ajustes"')+'</div>'+
 '<form data-form="pomodoro-settings">'+field('focus','Concentración',1,180)+field('short','Descanso corto',1,60)+field('long','Descanso largo',1,90)+field('longEvery','Descanso largo cada',1,12)+
 '<label class="pomo-check"><input type="checkbox" name="autoAdvance" '+(prefs.autoAdvance?'checked':'')+'><span>Iniciar la siguiente etapa al apagar la alarma</span></label>'+
 '<div class="pomo-settings-divider"></div><label class="pomo-check"><input type="checkbox" name="soundEnabled" '+(prefs.soundEnabled?'checked':'')+'><span>Alarma persistente al terminar el tiempo</span></label><label class="pomo-volume-row" for="pomo-volume"><span>Volumen</span><input type="range" id="pomo-volume" name="volume" min="0" max="100" value="'+prefs.volume+'"><output id="pomo-volume-value">'+prefs.volume+'%</output></label>'+btn('▷ Probar sonido','pomo-test-sound','pomo-test-sound')+
 '<label class="pomo-check"><input type="checkbox" name="animatePond" '+(prefs.animatePond?'checked':'')+'><span>Animar el fondo</span></label>'+
 '<label class="pomo-dock-setting"><span>Posición del reloj minimizado</span><select id="pomo-dock-position" aria-label="Posición del reloj minimizado">'+corners.map(([k,l])=>'<option value="'+k+'" '+(corner===k?'selected':'')+' '+(k==='custom'&&corner!=='custom'?'disabled':'')+'>'+l+'</option>').join('')+'</select></label><p class="muted pomo-settings-help">También puedes arrastrarlo desde el asa. Las duraciones nuevas se aplican a la próxima etapa o al reiniciar.</p><button class="btn" type="submit">Guardar ajustes</button></form></aside></section>';
}
function pomoMiniMarkup(){
 const p=pomoEnsure();if(view==='pomodoro'||p.status!=='running')return '';
 return '<aside class="pomo-mini" aria-label="Pomodoro minimizado"><button type="button" class="pomo-mini-grip" data-pomo-drag title="Arrastrar reloj; usa las flechas del teclado para moverlo" aria-label="Mover reloj minimizado">⠿</button><button type="button" class="pomo-mini-open" data-action="nav" data-id="pomodoro" title="Abrir Pomodoro"><span class="pomo-mini-ring" data-pomo-progress style="--pomo-progress:'+pomoProgress(p)+'%"><i>◷</i></span><span class="pomo-mini-text"><span>'+pomoPhases[p.phase]+' · '+pomoStatusLabel(p)+'</span><strong data-pomo-time role="timer" aria-label="Tiempo restante">'+pomoTime(pomoMs(p))+'</strong></span><span class="pomo-expand" aria-hidden="true">↗</span></button><button type="button" class="pomo-mini-play" data-action="pomo-toggle" title="'+pomoToggleLabel(p)+'" aria-label="'+pomoToggleLabel(p)+'">Ⅱ</button></aside>';
}
function pomoPaint(now=Date.now()){
 const p=pomoEnsure(),time=pomoTime(pomoMs(p,now)),progress=pomoProgress(p,now)+'%';
 document.querySelectorAll('[data-pomo-time]').forEach(el=>{if(el.textContent!==time)el.textContent=time});
 document.querySelectorAll('[data-pomo-progress]').forEach(el=>el.style.setProperty('--pomo-progress',progress));
}
function pomoRefreshUI(){
 const timerRoot=$('#pomo-timer-root'),miniRoot=$('#pomo-mini-root');
 if(timerRoot)timerRoot.innerHTML=pomoTimerMarkup();
 if(miniRoot){if(pomoDrag){pomoDrag.el.classList.remove('pomo-dragging');pomoDrag=null}const markup=pomoMiniMarkup(),previous=miniRoot.querySelector('.pomo-mini');
 if(!markup&&previous&&motionEnabled()){
   const ghost=previous.cloneNode(true),r=previous.getBoundingClientRect();ghost.classList.add('pomo-mini-ghost');ghost.setAttribute('inert','');ghost.setAttribute('aria-hidden','true');ghost.querySelectorAll('[data-pomo-time],[data-pomo-progress]').forEach(el=>{el.removeAttribute('data-pomo-time');el.removeAttribute('data-pomo-progress')});Object.assign(ghost.style,{left:r.left+'px',top:r.top+'px',right:'auto',bottom:'auto',width:r.width+'px'});document.body.append(ghost);
   playMotion(ghost,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(8px)'}],{duration:340,fill:'forwards'});setTimeout(()=>ghost.remove(),360);
 }
 miniRoot.innerHTML=markup}
 pomoPositionMini();restoreDesktopHeaderAnimations();pomoPaint();
}
function pomoSaveSettings(values){
 const settings=normalizePomodoroSettings({...pomoPrefs(),...values,scene:pomoPrefs().scene,autoAdvance:values.autoAdvance==='on',soundEnabled:values.soundEnabled==='on',animatePond:values.animatePond==='on'});if(settings.soundEnabled)pomoUnlockSound();else pomoStopAlarm();
 change(s=>{s.settings.pomodoro=settings},false);
 const p=pomoEnsure();if(p.status==='idle'){p.totalMs=p.remainingMs=pomoDuration(p.phase);pomoSave()}
 pomoRefreshUI();pomoSceneMount();
}

// Aviso persistente de fin de etapa: un bucle de audio, no un conjunto de temporizadores.
let pomoAudio=null,pomoLoopSource=null,pomoLoopGain=null,pomoPreviewSource=null,pomoAlarmBuffer=null,pomoBufferContext=null;
function pomoStopAlarm(){
 for(const n of [pomoLoopSource,pomoPreviewSource])if(n){try{n.stop()}catch{}try{n.disconnect()}catch{}}
 if(pomoLoopGain)try{pomoLoopGain.disconnect()}catch{}
 pomoLoopSource=null;pomoLoopGain=null;pomoPreviewSource=null;
}
function pomoUnlockSound(){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return Promise.resolve(false);
  if(!pomoAudio||pomoAudio.state==='closed')pomoAudio=new Audio();
  // Android y navegadores web exigen una interacción del usuario para habilitar audio.
  return pomoAudio.state==='running'?Promise.resolve(true):pomoAudio.resume().then(()=>pomoAudio.state==='running').catch(()=>false);
 }catch{return Promise.resolve(false)}
}
function pomoBuildAlarmBuffer(ctx){
 if(pomoAlarmBuffer&&pomoBufferContext===ctx)return pomoAlarmBuffer;
 const rate=ctx.sampleRate||44100,buffer=ctx.createBuffer(1,Math.round(rate*2.55),rate),data=buffer.getChannelData(0);
 // Tres pulsos de campana brillantes y repetibles, con ataque y caída suaves.
 for(const offset of [0,.58,1.16]){
  const start=Math.round(offset*rate),count=Math.round(.48*rate);
  for(let i=0;i<count&&start+i<data.length;i++){
   const t=i/rate,envelope=Math.min(1,t/.024)*Math.exp(-3.1*t)*Math.min(1,(.48-t)/.065);
   const wave=.74*Math.sin(2*Math.PI*880*t)+.20*Math.sin(2*Math.PI*1760*t)+.06*Math.sin(2*Math.PI*2640*t);
   data[start+i]+=envelope*wave*.92;
  }
 }
 pomoBufferContext=ctx;pomoAlarmBuffer=buffer;return buffer;
}
function pomoAlarmVoice(loop,volume){
 if(!pomoAudio||pomoAudio.state!=='running'||volume<=0)return null;
 try{
  const ctx=pomoAudio,source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=pomoBuildAlarmBuffer(ctx);source.loop=loop;gain.gain.value=.94*clamp(volume,0,100)/100;
  source.connect(gain);gain.connect(ctx.destination);source.start();
  source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}if(pomoPreviewSource===source)pomoPreviewSource=null};
  return {source,gain};
 }catch{return null}
}
function pomoSyncAlarmSound(){
 const p=pomoEnsure(),prefs=pomoPrefs();
 if(!p.alarm||!prefs.soundEnabled||prefs.volume<=0){
  if(pomoLoopSource){pomoStopAlarm()}return false;
 }
 if(pomoLoopSource){
  if(pomoLoopGain)pomoLoopGain.gain.value=.94*prefs.volume/100;
  return pomoAudio?.state==='running';
 }
 if(pomoAudio?.state!=='running')return false;
 if(pomoPreviewSource)pomoStopAlarm();
 const voice=pomoAlarmVoice(true,prefs.volume);
 if(voice){pomoLoopSource=voice.source;pomoLoopGain=voice.gain;return true}
 return false;
}
async function pomoTestSound(){
 const volume=Number($('#pomo-volume')?.value??pomoPrefs().volume);
 const ok=await pomoUnlockSound();
 if(!ok){toast('No se pudo activar el sonido en este dispositivo.');return}
 if(volume===0){toast('Sube el volumen para probar el aviso.');return}
 if(pomoEnsure().alarm){pomoSyncAlarmSound();pomoAlarmUI();return}
 pomoStopAlarm();const voice=pomoAlarmVoice(false,volume);pomoPreviewSource=voice?.source||null;
}
function pomoAlarmFinished(){
 const p=pomoEnsure();if(!p.alarm)return;
 pomoSyncAlarmSound();pomoAlarmUI();
 // Si el motor de audio se suspendió, reintentar solo para el aviso que sigue activo.
 if(pomoPrefs().soundEnabled&&pomoAudio?.state==='suspended'){
  const owner=pomoOwner,at=p.alarm.at;
  pomoAudio.resume().then(()=>{if(pomoOwner===owner&&pomoEnsure().alarm?.at===at){pomoSyncAlarmSound();pomoAlarmUI()}}).catch(()=>{});
 }
}
let pomoAlarmRendered='';
function pomoAlarmMarkup(alarm,p){
 const cycle=alarm.cycle===true,enabled=pomoPrefs().soundEnabled&&pomoPrefs().volume>0;
 const soundReady=!!pomoLoopSource&&pomoAudio?.state==='running';
 const lotus=alarm.phase==='focus'&&pomoPrefs().scene==='pond',lotusKind=((Math.max(1,p.completed)-1)%3);
 return '<div class="pomo-alarm-aurora" aria-hidden="true"></div><div class="pomo-alarm-rings" aria-hidden="true"><i></i><i></i><i></i></div>'+
 '<div class="pomo-alarm-content">'+(lotus?'<div class="pomo-alarm-lotus" aria-hidden="true"><div class="pomo-alarm-lotus-image" data-lotus="'+lotusKind+'"></div></div>':'<div class="pomo-alarm-mark" aria-hidden="true">'+(cycle?'✓':'◷')+'</div>')+'<p class="pomo-alarm-stage">'+esc(pomoPhases[alarm.phase])+'</p>'+
 '<h1 id="pomo-alarm-title">'+(cycle?'¡Tres períodos completados!':'¡Tiempo cumplido!')+'</h1>'+(lotus?'<p class="pomo-lotus-earned">Loto iluminado · '+p.completed+' '+(p.completed===1?'sesión de hoy':'sesiones de hoy')+'</p>':'')+'<p class="pomo-alarm-next">Siguiente: '+esc(pomoPhases[p.phase])+' · '+esc(pomoTime(pomoDuration(p.phase)))+'</p>'+
 '<div class="pomo-alarm-actions"><button type="button" data-pomo-alarm-off class="pomo-alarm-off">'+(enabled?'⏻ Apagar alarma':'Cerrar aviso')+'</button>'+
 (enabled&&!soundReady?'<button type="button" data-pomo-alarm-enable class="pomo-alarm-enable">Activar sonido</button>':'')+
 '</div></div>';
}
function pomoAlarmUI(){
 const dialog=$('#pomo-alarm-dialog');if(!dialog)return;
 const p=pomoEnsure(),alarm=p.alarm;
 if(!alarm){if(dialog.open){try{dialog.close()}catch{dialog.removeAttribute('open')}}pomoAlarmRendered='';return}
 const id=pomoOwner+':'+alarm.at+':'+String(!!pomoLoopSource&&pomoAudio?.state==='running')+':'+pomoPrefs().soundEnabled+':'+pomoPrefs().volume;
 if(pomoAlarmRendered!==id){dialog.innerHTML=pomoAlarmMarkup(alarm,p);dialog.classList.toggle('cycle-complete',alarm.cycle===true);pomoAlarmRendered=id;if(dialog.open)dialog.querySelector('[data-pomo-alarm-off]')?.focus?.({preventScroll:true})}
 if(!dialog.open){
  try{dialog.showModal()}catch{dialog.setAttribute('open','')}
  dialog.querySelector('[data-pomo-alarm-off]')?.focus?.({preventScroll:true});
 }
}
function pomoAckAlarm(now=Date.now()){
 const p=pomoEnsure();if(!p.alarm)return;
 if(p.alarm.phase==='focus'&&p.day===today())pondFlowerReward(p.completed,now);
 p.alarm=null;pomoStopAlarm();
 if(pomoPrefs().autoAdvance){pomoSetPhase(p.phase,true,now);p.notice=pomoPhases[p.phase]+' en curso.'}
 else p.notice=pomoPhases[p.phase]+' listo.';
 pomoSave();pomoAlarmUI();pomoRefreshUI();
 if(p.status==='running'&&pomoPrefs().soundEnabled)pomoUnlockSound();
}
const alarmDialog=$('#pomo-alarm-dialog');
alarmDialog?.addEventListener('cancel',e=>e.preventDefault());
alarmDialog?.addEventListener('click',async e=>{
 if(e.target?.closest?.('[data-pomo-alarm-off]')){pomoAckAlarm();return}
 if(e.target?.closest?.('[data-pomo-alarm-enable]')){
  const ok=await pomoUnlockSound();if(ok){pomoSyncAlarmSound();pomoAlarmUI()}else toast('No se pudo activar el sonido. Revisa el volumen del dispositivo.');
 }
});

// La posición del reloj se conserva en coordenadas relativas del área útil de cada dispositivo.
const pomoCornerPositions={tl:{x:0,y:0},tr:{x:1,y:0},bl:{x:0,y:1},br:{x:1,y:1}};
function pomoNormalizePosition(v){return {x:Number.isFinite(v?.x)?clamp(v.x,0,1):1,y:Number.isFinite(v?.y)?clamp(v.y,0,1):1}}
function pomoCornerName(v){
 const p=pomoNormalizePosition(v);return Object.keys(pomoCornerPositions).find(k=>pomoCornerPositions[k].x===p.x&&pomoCornerPositions[k].y===p.y)||'custom';
}
function pomoDockBounds(el,headerBottom=desktopHeaderVisibleBottom()){
 const r=el.getBoundingClientRect(),viewport=window.visualViewport,w=viewport?.width||window.innerWidth||document.documentElement.clientWidth,h=viewport?.height||window.innerHeight||document.documentElement.clientHeight;
 const dx=viewport?.offsetLeft||0,dy=viewport?.offsetTop||0,gap=10;
 const dock=$('.activity-dock')?.getBoundingClientRect();
 const minX=dx+desktopRailWidth()+gap,maxX=Math.max(minX,dx+w-gap-r.width);
 const minY=Math.max(dy+gap,headerBottom+gap);
 const bottom=Math.min(dy+h-gap,dock&&dock.top>minY?dock.top-gap:dy+h-gap);
 const maxY=Math.max(dy+gap,bottom-r.height);
 // En pantallas muy pequeñas el reloj tiene prioridad sobre el espacio de reserva.
 return {minX,maxX,minY:Math.min(minY,maxY),maxY};
}
function pomoPositionMini(){
 const el=$('#pomo-mini-root .pomo-mini');if(!el||!el.isConnected)return;
 const b=pomoDockBounds(el,desktopHeaderAuto&&!pomoDrag?desktopHeaderReservedHeight():desktopHeaderVisibleBottom()),p=pomoNormalizePosition(pomoEnsure().miniPosition);
 Object.assign(el.style,{left:Math.round(b.minX+p.x*(b.maxX-b.minX))+'px',top:Math.round(b.minY+p.y*(b.maxY-b.minY))+'px',right:'auto',bottom:'auto'});
}
function pomoSetDockCorner(value){
 if(!Object.hasOwn(pomoCornerPositions,value))return;
 pomoEnsure().miniPosition={...pomoCornerPositions[value]};pomoSave();pomoPositionMini();
}
let pomoDrag=null;
function pomoMoveDockTo(x,y,el){
 const b=pomoDockBounds(el);
 pomoEnsure().miniPosition={x:b.maxX===b.minX?1:clamp((x-b.minX)/(b.maxX-b.minX),0,1),y:b.maxY===b.minY?1:clamp((y-b.minY)/(b.maxY-b.minY),0,1)};
 pomoPositionMini();
}
app.addEventListener('pointerdown',e=>{
 const grip=e.target?.closest?.('[data-pomo-drag]');if(!grip||(e.button!==undefined&&e.button!==0))return;
 const el=grip.closest('.pomo-mini');if(!el)return;
 e.preventDefault();const r=el.getBoundingClientRect();
 if(desktopApp){detachDesktopHeaderMini(el);el.style.left=r.left+'px';el.style.top=r.top+'px'}
 pomoDrag={id:e.pointerId,grip,el,dx:e.clientX-r.left,dy:e.clientY-r.top};el.classList.add('pomo-dragging');
 try{grip.setPointerCapture(e.pointerId)}catch{}
});
app.addEventListener('pointermove',e=>{
 if(!pomoDrag||pomoDrag.id!==e.pointerId)return;
 if(!pomoDrag.el.isConnected){pomoDrag=null;return}
 e.preventDefault();pomoMoveDockTo(e.clientX-pomoDrag.dx,e.clientY-pomoDrag.dy,pomoDrag.el);
},{passive:false});
function pomoEndDrag(e){
 if(!pomoDrag||pomoDrag.id!==e.pointerId)return;
 pomoDrag.el.classList.remove('pomo-dragging');pomoSave();pomoDrag=null;pomoPositionMini();
}
app.addEventListener('pointerup',pomoEndDrag);
app.addEventListener('pointercancel',pomoEndDrag);
app.addEventListener('lostpointercapture',pomoEndDrag);
app.addEventListener('keydown',e=>{
 const grip=e.target?.closest?.('[data-pomo-drag]');if(!grip)return;const el=grip.closest('.pomo-mini'),r=el.getBoundingClientRect();
 const step=e.shiftKey?60:20,steps={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
 if(e.key==='Home'){e.preventDefault();pomoSetDockCorner('br')}
 else if(steps[e.key]){e.preventDefault();pomoMoveDockTo(r.left+steps[e.key][0],r.top+steps[e.key][1],el);pomoSave()}
});
window.addEventListener('resize',()=>{measureDesktopHeader();pomoPositionMini();pomoSceneMount()});
window.visualViewport?.addEventListener('resize',pomoPositionMini);
window.visualViewport?.addEventListener('scroll',pomoPositionMini);

// Pantalla completa: ventana nativa en Windows, Fullscreen API en Android.
let appFullRequested=false,desktopFullscreen=false,appFullBusy=false;
const nativeDesktop=window.copiDesktop&&typeof window.copiDesktop.setFullscreen==='function'?window.copiDesktop:null;
// La cabecera retráctil pertenece al equipo, no a los datos que se sincronizan.
const desktopApp=!!nativeDesktop||location.protocol==='atreus:'||/Electron\//i.test(navigator.userAgent||'');
const desktopHeaderKey='copiplanner-desktop-header-autohide-v1';
const desktopNavKey='copiplanner-desktop-navigation-v1';
function readDesktopNavigation(){
 if(!desktopApp)return 'visible';
 const stored=localStorage.getItem(desktopNavKey);
 return ['visible','auto','side'].includes(stored)?stored:localStorage.getItem(desktopHeaderKey)==='1'?'auto':'visible';
}
let desktopNavMode=readDesktopNavigation(),desktopHeaderAuto=desktopNavMode==='auto';
const desktopSidebar=()=>desktopApp&&desktopNavMode==='side';
const desktopSideBehaviorKey='copiplanner-desktop-side-behavior-v1',desktopSideAppearanceKey='copiplanner-desktop-side-appearance-v1';
let desktopSideBehavior=desktopApp&&localStorage.getItem(desktopSideBehaviorKey)==='auto'?'auto':'rail';
let desktopSideAppearance=desktopApp&&localStorage.getItem(desktopSideAppearanceKey)==='glass'?'glass':'solid';
const desktopRailWidth=()=>desktopSidebar()&&desktopSideBehavior==='rail'?68:0;
let desktopSideExpanded=false,desktopSideTimer=null,desktopSidePointerX=Infinity;
const desktopSideOpenWidth=()=>Math.min(250,Math.max(68,window.innerWidth-28));
function setDesktopSideExpanded(open){
 clearTimeout(desktopSideTimer);desktopSideTimer=null;
 if(desktopSideExpanded===open)return;
 desktopSideExpanded=open;document.documentElement.dataset.sideExpanded=String(open);
}
function desktopSideFocused(){
 return !!document.activeElement?.closest?.('.app-header')&&!!document.activeElement?.matches?.(':focus-visible');
}
function scheduleDesktopSideHide(){
 if(!desktopSidebar()||!desktopSideExpanded||desktopSideTimer!==null||desktopSideFocused())return;
 desktopSideTimer=setTimeout(()=>{
  desktopSideTimer=null;
  if(desktopSidePointerX>desktopSideOpenWidth()+10&&!desktopSideFocused())setDesktopSideExpanded(false);
 },260);
}
function desktopSidePointer(x,buttons=0){
 desktopSidePointerX=x;
 if(!desktopSidebar())return;
 const edge=desktopSideBehavior==='rail'?68:10;
 if((desktopSideExpanded&&x<=desktopSideOpenWidth()+10)||(!buttons&&x<=edge))setDesktopSideExpanded(true);
 else scheduleDesktopSideHide();
}
function setDesktopSideOption(key,value){
 if(!desktopApp)return;
 if(key==='behavior'){desktopSideBehavior=value==='auto'?'auto':'rail';localStorage.setItem(desktopSideBehaviorKey,desktopSideBehavior)}
 else{desktopSideAppearance=value==='glass'?'glass':'solid';localStorage.setItem(desktopSideAppearanceKey,desktopSideAppearance)}
 if(key==='behavior')setDesktopSideExpanded(false);
 syncDesktopHeaderMode();pomoPositionMini();pomoSceneMount();
}
let desktopHeaderShown=!desktopHeaderAuto,desktopHeaderHideTimer=null,desktopHeaderPointerY=Infinity;
let desktopHeaderObserver=null,desktopHeaderMeasured=0,desktopHeaderFlight=null;
const desktopHeaderDuration=1050,desktopHeaderEase='cubic-bezier(.42,0,.24,1)';
const desktopHeaderTranslate=y=>'translate3d(0,'+y+'px,0)';
function desktopHeaderLayer(){return $('.desktop-content-motion')}
function captureDesktopHeaderGeometry(){
 const header=$('.app-header'),layer=desktopHeaderLayer(),card=$('.pomo-main-card'),mini=$('#pomo-mini-root .pomo-mini');
 const layerTop=layer?.getBoundingClientRect().top;
 return {headerTop:header?.getBoundingClientRect().top,layerTop,
  cardOffset:card&&Number.isFinite(layerTop)?card.getBoundingClientRect().top-layerTop:null,
  miniTop:mini?.getBoundingClientRect().top};
}
function endDesktopHeaderFlight(flight=desktopHeaderFlight){
 if(!flight)return;
 if(desktopHeaderFlight===flight){desktopHeaderFlight=null;delete document.documentElement.dataset.headerMotion}
 for(const animation of flight.animations){try{animation.cancel()}catch{}}
}
function detachDesktopHeaderMini(el){
 const flight=desktopHeaderFlight;if(!flight)return;
 if(flight.miniAnimation?.effect?.target===el){flight.miniAnimation.cancel();flight.miniAnimation=null}
 flight.miniDelta=null;
}
function animateDesktopHeaderPart(flight,el,delta,syncTo=null){
 if(!el||!Number.isFinite(delta)||Math.abs(delta)<.1||typeof el.animate!=='function')return null;
 try{
  const animation=el.animate([{transform:desktopHeaderTranslate(delta)},{transform:desktopHeaderTranslate(0)}],
   {duration:desktopHeaderDuration,easing:desktopHeaderEase,fill:'both'});
  if(syncTo&&syncTo.startTime!==null)animation.startTime=syncTo.startTime;
  flight.animations.push(animation);return animation;
 }catch{return null}
}
// FLIP: se mide la posición visible, se calcula la distribución final una sola vez,
// y se desplazan las capas con transformaciones, no con padding o altura animados.
function moveDesktopHeader(shown){
 if(!desktopHeaderAuto||desktopHeaderShown===shown)return;
 const before=captureDesktopHeaderGeometry(),root=document.documentElement;
 endDesktopHeaderFlight();
 desktopHeaderShown=shown;syncDesktopHeaderMode();
 const header=$('.app-header'),layer=desktopHeaderLayer();
 if(!pomoDrag)pomoPositionMini();
 if(!header||!layer||!motionEnabled()||typeof layer.animate!=='function')return;
 root.dataset.headerMotion='true';
 // A partir de aquí la distribución ya está en su posición FINAL.
 // La primera transformación compensa exactamente cualquier cambio de posición visible.
 const after=captureDesktopHeaderGeometry(),flight={animations:[],view,cardDelta:null,miniDelta:null,anchor:null,cardAnimation:null,miniAnimation:null};
 desktopHeaderFlight=flight;
 // La cabecera tiene una traslación propia en CSS para el estado oculto.
 // Su animación es absoluta, para que el valor final coincida con esa base.
 const finalHeaderY=shown?0:-desktopHeaderHeight();
 try{
  if(Number.isFinite(before.headerTop)){
   const a=header.animate([{transform:desktopHeaderTranslate(before.headerTop)},{transform:desktopHeaderTranslate(finalHeaderY)}],
    {duration:desktopHeaderDuration,easing:desktopHeaderEase,fill:'both'});
   flight.animations.push(a);flight.anchor=a;
  }
 }catch{}
 const layerDelta=(before.layerTop??after.layerTop)-after.layerTop;
 const layerAnimation=animateDesktopHeaderPart(flight,layer,layerDelta,flight.anchor);
 if(!flight.anchor)flight.anchor=layerAnimation;
 if(Number.isFinite(before.cardOffset)&&Number.isFinite(after.cardOffset)){
  flight.cardDelta=before.cardOffset-after.cardOffset;
  flight.cardAnimation=animateDesktopHeaderPart(flight,$('.pomo-main-card'),flight.cardDelta,flight.anchor);
 }
 if(!pomoDrag&&Number.isFinite(before.miniTop)&&Number.isFinite(after.miniTop)){
  flight.miniDelta=before.miniTop-after.miniTop;
  flight.miniAnimation=animateDesktopHeaderPart(flight,$('#pomo-mini-root .pomo-mini'),flight.miniDelta,flight.anchor);
 }
 if(flight.anchor?.finished)flight.anchor.finished.then(()=>{if(desktopHeaderFlight===flight)endDesktopHeaderFlight(flight)},()=>{});
 else endDesktopHeaderFlight(flight);
}
// Se conservan la cabecera y la capa de contenido aunque se actualicen las tarjetas.
function commitPlannerMarkup(markup){
 // Preserve the active GPU scene when editing tasks or changing the day.
 // Replacing the DOM no longer restarts the pond or reallocates its textures.
 const oldCanvas=pondCanvas&&pondCanvas.isConnected?pondCanvas:null;
 const oldSceneId=oldCanvas?.parentElement?.id;
 const restorePond=()=>{
  if(!oldCanvas||!oldSceneId)return;
  const target=document.getElementById(oldSceneId),replacement=target?.querySelector('#'+oldCanvas.id);
  if(!target||target.dataset.scene!=='pond'||!replacement)return;
  replacement.replaceWith(oldCanvas);
  const gpu=pondSurface?.canvas;
  if(gpu)oldCanvas.after(gpu);
  if(pondPlantCanvas)(gpu||oldCanvas).after(pondPlantCanvas);
  if(gpu)target.dataset.pondEngine='gpu';else if(pondSurface?.failed)target.dataset.pondEngine='2d';
 };
 const runningMini=app.querySelector('#pomo-mini-root .pomo-mini');
 if(!desktopApp){
  app.innerHTML=markup;
  const replacement=app.querySelector('#pomo-mini-root .pomo-mini');
  if(runningMini&&replacement)replacement.replaceWith(runningMini);
  restorePond();return;
 }
 const template=document.createElement('template');template.innerHTML=markup;
 const fresh=template.content.firstElementChild,freshMain=fresh?.querySelector(':scope > .main');
 if(!fresh||!freshMain){app.innerHTML=markup;return}
 const shell=app.querySelector('.shell'),layer=shell?.querySelector(':scope > .desktop-content-motion'),header=shell?.querySelector(':scope > .app-header');
 if(!layer||!header){
  const newLayer=document.createElement('div');newLayer.className='desktop-content-motion';
  freshMain.replaceWith(newLayer);newLayer.append(freshMain);app.replaceChildren(fresh);restorePond();return;
 }
 const freshHeader=fresh.querySelector(':scope > .app-header');
 // Mantén el árbol de navegación lateral montado: una actualización de datos
 // no reinicia la transición ni pierde el foco del botón activo.
 if(desktopSidebar()&&header.querySelector('.app-header-inner')){
  const buttons=[...header.querySelectorAll('button')],next=[...freshHeader.querySelectorAll('button')];
  if(buttons.length!==next.length||buttons.some((b,i)=>b.dataset.action!==next[i].dataset.action||b.dataset.id!==next[i].dataset.id))header.replaceChildren(...freshHeader.childNodes);
  else{
   buttons.forEach((b,i)=>{
    const n=next[i];
    for(const a of [...b.attributes])if(!n.hasAttribute(a.name))b.removeAttribute(a.name);
    for(const a of [...n.attributes])if(b.getAttribute(a.name)!==a.value)b.setAttribute(a.name,a.value);
    if(b.innerHTML!==n.innerHTML)b.innerHTML=n.innerHTML;
   });
   const status=header.querySelector('[data-cloud-status]'),newStatus=freshHeader.querySelector('[data-cloud-status]');
   if(status&&newStatus&&status.textContent!==newStatus.textContent)status.textContent=newStatus.textContent;
  }
 }else header.replaceChildren(...freshHeader.childNodes);
 layer.replaceChildren(freshMain);
 for(const id of ['activity-selection-root','pomo-mini-root']){
  const old=shell.querySelector('#'+id),next=fresh.querySelector('#'+id);
  if(old&&next&&!(id==='pomo-mini-root'&&runningMini&&next.querySelector('.pomo-mini')))old.replaceChildren(...next.childNodes);
 }
 restorePond();
}
function restoreDesktopHeaderAnimations(){
 const flight=desktopHeaderFlight;if(!flight||!flight.anchor||flight.anchor.playState==='finished')return;
 // Si una actualización reemplaza el reloj, retoma el mismo fotograma de la
 // transición, usando el tiempo original en lugar de reiniciar la animación.
 const card=$('.pomo-main-card'),mini=$('#pomo-mini-root .pomo-mini');
 if(flight.view===view&&card&&flight.cardAnimation?.effect?.target!==card&&Number.isFinite(flight.cardDelta)){
  flight.cardAnimation=animateDesktopHeaderPart(flight,card,flight.cardDelta,flight.anchor);
 }
 if(!pomoDrag&&mini&&flight.miniAnimation?.effect?.target!==mini&&Number.isFinite(flight.miniDelta)){
  flight.miniAnimation=animateDesktopHeaderPart(flight,mini,flight.miniDelta,flight.anchor);
 }
}
function desktopHeaderHeight(){return desktopHeaderMeasured||desktopHeaderRect()?.height||0}
function measureDesktopHeader(){
 if(!desktopApp||desktopSidebar())return;
 const rect=desktopHeaderRect();if(!rect||rect.height<=0)return;
 // Medir la caja real, incluso cuando está fuera del área visible.
 const height=rect.height;
 if(Math.abs(height-desktopHeaderMeasured)<.1)return;
 desktopHeaderMeasured=height;
 document.documentElement.style.setProperty('--desktop-header-height',height+'px');
 if(!pomoDrag)pomoPositionMini();
}
function bindDesktopHeaderLayout(){
 if(!desktopApp)return;
 desktopHeaderObserver?.disconnect();desktopHeaderObserver=null;
 const header=$('.app-header');if(!header||desktopSidebar())return;
 measureDesktopHeader();
 if(typeof ResizeObserver==='function'){
  desktopHeaderObserver=new ResizeObserver(measureDesktopHeader);
  desktopHeaderObserver.observe(header);
 }
}
function desktopHeaderKeyboardFocus(){
 const a=document.activeElement;
 return !!(a?.closest?.('.app-header')&&a.matches?.(':focus-visible'));
}
function desktopHeaderRect(){return $('.app-header')?.getBoundingClientRect()}
function desktopHeaderReservedHeight(){if(desktopSidebar())return 0;return desktopHeaderAuto?(desktopHeaderShown?desktopHeaderHeight():0):desktopHeaderRect()?.height||0}
function desktopHeaderVisibleBottom(){
 if(desktopSidebar())return 0;
 const rect=desktopHeaderRect();
 return desktopHeaderAuto?Math.max(0,rect?.bottom||0):rect?.bottom||0;
}
function syncDesktopHeaderMode(){
 const root=document.documentElement;
 root.dataset.desktopNavigation=desktopSidebar()?'side':'top';
 root.dataset.sideBehavior=desktopSideBehavior;
 root.dataset.sideAppearance=desktopSideAppearance;
 root.dataset.sideExpanded=String(desktopSideExpanded);
 root.dataset.headerAutohide=desktopHeaderAuto?'true':'false';
 root.dataset.headerVisible=(!desktopHeaderAuto||desktopHeaderShown)?'true':'false';
}
function showDesktopHeader(){
 if(!desktopHeaderAuto)return;
 clearTimeout(desktopHeaderHideTimer);desktopHeaderHideTimer=null;
 if(!desktopHeaderShown)moveDesktopHeader(true)
}
function hideDesktopHeader(){
 clearTimeout(desktopHeaderHideTimer);desktopHeaderHideTimer=null;
 if(!desktopHeaderAuto||!desktopHeaderShown)return;
 moveDesktopHeader(false);
}
function scheduleDesktopHeaderHide(){
 if(!desktopHeaderAuto||!desktopHeaderShown||desktopHeaderHideTimer!==null||desktopHeaderKeyboardFocus())return;
 desktopHeaderHideTimer=setTimeout(()=>{
  desktopHeaderHideTimer=null;
  const height=desktopHeaderHeight();
  if(desktopHeaderPointerY>height+8&&!desktopHeaderKeyboardFocus())hideDesktopHeader();
 },420);
}
function setDesktopNavigation(mode){
 if(!desktopApp||!['visible','auto','side'].includes(mode)||mode===desktopNavMode)return;
 clearTimeout(desktopHeaderHideTimer);desktopHeaderHideTimer=null;
 endDesktopHeaderFlight();setDesktopSideExpanded(false);desktopNavMode=mode;desktopHeaderAuto=mode==='auto';desktopHeaderShown=!desktopHeaderAuto;
 localStorage.setItem(desktopNavKey,mode);
 localStorage.setItem(desktopHeaderKey,desktopHeaderAuto?'1':'0');
 desktopHeaderMeasured=0;syncDesktopHeaderMode();
 bindDesktopHeaderLayout();pomoPositionMini();pomoSceneMount();
}
function desktopHeaderSettings(){
 if(!desktopApp)return '';
 return '<div class="desktop-header-setting"><div class="settings-row"><label for="desktop-header-mode">Navegación (PC)</label><select id="desktop-header-mode">'+[['visible','Superior · siempre visible'],['auto','Superior · autoocultar'],['side','Lateral · iconos desplegables']].map(([v,l])=>'<option value="'+v+'" '+(desktopNavMode===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><p class="muted">La barra lateral muestra solo los iconos y despliega los nombres al pasar el cursor o navegar con el teclado. La superior autooculta aparece al acercar el cursor al borde de arriba. Esta preferencia solo se guarda en este PC.</p><div class="desktop-side-settings"><div class="settings-row"><label for="desktop-side-behavior">Barra lateral</label><select id="desktop-side-behavior">'+[['rail','Dejar iconos visibles'],['auto','Autoocultar al salir']].map(([v,l])=>'<option value="'+v+'" '+(desktopSideBehavior===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div class="settings-row"><label for="desktop-side-appearance">Apariencia lateral</label><select id="desktop-side-appearance">'+[['solid','Opaca'],['glass','Transparente']].map(([v,l])=>'<option value="'+v+'" '+(desktopSideAppearance===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><p class="muted">Con autoocultar, acerca el cursor al borde izquierdo para desplegarla sin mover el contenido. Puedes combinar ambas opciones.</p></div></div>';
}
if(desktopApp){
 document.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  if(desktopSidebar()){desktopSidePointer(e.clientX,e.buttons);return}
  if(!desktopHeaderAuto)return;
  desktopHeaderPointerY=e.clientY;
  const height=desktopHeaderShown?desktopHeaderHeight():0;
  if((e.clientY<=12&&(!e.buttons||desktopHeaderShown))||(desktopHeaderShown&&e.clientY<=height+8))showDesktopHeader();
  else scheduleDesktopHeaderHide();
 },{passive:true});
 document.addEventListener('pointerleave',()=>{desktopHeaderPointerY=Infinity;scheduleDesktopHeaderHide();desktopSidePointer(Infinity)},{passive:true});
 document.addEventListener('focusin',e=>{if(!e.target?.closest?.('.app-header'))return;if(desktopHeaderAuto)showDesktopHeader();if(desktopSidebar()&&desktopSideFocused())setDesktopSideExpanded(true)});
 document.addEventListener('focusout',()=>setTimeout(()=>{scheduleDesktopHeaderHide();scheduleDesktopSideHide()},0));
 window.addEventListener('blur',()=>{desktopHeaderPointerY=Infinity;hideDesktopHeader();desktopSidePointerX=Infinity;setDesktopSideExpanded(false)});
}

const browserIsFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const appIsFull=()=>desktopFullscreen||browserIsFull();
const sideIconPaths={
 today:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7.5 12 3 3 6-6"/>',
 week:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 4h2"/>',
 report:'<path d="M4 3v17h17M8 15v-5m5 5V6m5 9v-3"/>',
 goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 study:'<path d="m12 12-6-6m6 6 6-6m-6 6v6"/><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="12" cy="19" r="2"/>',
 pomodoro:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 11V8m6-3 2 2"/>',
 notes:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
 life:'<path d="M20.8 8.6c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z"/><path d="M8 12h2l1.5-3 2 6 1.5-3H17"/>',
 settings:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2.2 2.2m9.6 9.6L19 19M5 19l2.2-2.2m9.6-9.6L19 5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
 shrink:'<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>'
};
function sideIcon(id){return '<svg class="side-nav-icon" aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(sideIconPaths[id]||'')+'</svg>'}
function fullscreenContents(full){return '<span class="top-fullscreen-glyph" aria-hidden="true">'+(full?'⤡':'⤢')+'</span>'+sideIcon(full?'shrink':'expand')+'<span class="side-fullscreen-label side-nav-label">'+(full?'Salir de pantalla completa':'Pantalla completa')+'</span>'}
function appFullButton(){
 const full=appIsFull(),label=full?'Salir de pantalla completa':'Pantalla completa de la app';
 return '<button type="button" id="app-fullscreen-button" class="app-fullscreen-toggle" data-action="app-fullscreen" aria-label="'+label+'" title="'+label+(nativeDesktop?' (F11)':'')+'" aria-pressed="'+full+'">'+fullscreenContents(full)+'</button>';
}
function appUpdateFullButton(){
 const full=appIsFull(),label=full?'Salir de pantalla completa':'Pantalla completa de la app',button=$('#app-fullscreen-button');
 if(button){button.setAttribute('aria-pressed',String(full));button.setAttribute('aria-label',label);button.title=label+(nativeDesktop?' (F11)':'');button.innerHTML=fullscreenContents(full)}
 document.documentElement.dataset.appFullscreen=full?'true':'false';
}
async function browserSetFullscreen(enabled){
 if(enabled){
  const request=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;
  if(!request)return false;
  await request.call(document.documentElement);
 }else if(browserIsFull()){
  const exit=document.exitFullscreen||document.webkitExitFullscreen;
  if(!exit)return false;
  await exit.call(document);
 }
 return browserIsFull()===enabled;
}
async function appSetFullscreen(enabled){
 // Se expande toda la aplicación; la barra superior puede ocultarse en Windows.
 if(nativeDesktop){
  try{desktopFullscreen=(await nativeDesktop.setFullscreen(enabled))===true}catch{desktopFullscreen=false}
  if(!enabled&&browserIsFull())await browserSetFullscreen(false);
  if(enabled&&!desktopFullscreen&&!browserIsFull())await browserSetFullscreen(true);
 }else await browserSetFullscreen(enabled);
 appUpdateFullButton();return appIsFull()===enabled;
}
async function appToggleFull(){
 if(appFullBusy)return;
 appFullBusy=true;
 try{
  const wanted=!appIsFull();appFullRequested=wanted;
  const ok=await appSetFullscreen(wanted);
  if(!ok){appFullRequested=false;toast('El dispositivo no permitió cambiar a pantalla completa.')}
 }catch{appFullRequested=false;toast('No se pudo cambiar la pantalla completa en este dispositivo.')}
 finally{appFullBusy=false;appUpdateFullButton();pomoPositionMini();pomoSceneMount()}
}
function appFullscreenChanged(value){
 if(nativeDesktop&&typeof value==='boolean')desktopFullscreen=value;
 if(!appIsFull())appFullRequested=false;
 appUpdateFullButton();pomoPositionMini();pomoSceneMount();
}
document.addEventListener('fullscreenchange',()=>appFullscreenChanged());
document.addEventListener('webkitfullscreenchange',()=>appFullscreenChanged());
function initDesktopFullscreen(){
 appUpdateFullButton();if(!nativeDesktop)return;
 nativeDesktop.onFullscreenChange?.(enabled=>appFullscreenChanged(enabled));
 nativeDesktop.getFullscreen?.().then(enabled=>appFullscreenChanged(enabled)).catch(()=>{});
}
// Cambiar de sección no desactiva la pantalla completa.
let pomoSettingsOpen=false;
function pomoApplySceneMode(){
 const scene=$('#pomo-scene'),settings=$('#pomo-settings-panel'),gear=$('#pomo-settings-button');
 if(!scene)return;
 if(settings)settings.hidden=!pomoSettingsOpen;
 if(gear)gear.setAttribute('aria-expanded',String(pomoSettingsOpen));
 appUpdateFullButton();
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!pomoEnsure().alarm&&!modal?.open){
  if(view==='pomodoro'&&pomoSettingsOpen){pomoSettingsOpen=false;pomoApplySceneMode()}
  else if(appIsFull()&&nativeDesktop){e.preventDefault();appToggleFull()}
 }
 if(e.key==='F11'&&!nativeDesktop&&document.documentElement.requestFullscreen){e.preventDefault();appToggleFull()}
});
function pomoToggleSettings(){pomoSettingsOpen=!pomoSettingsOpen;pomoApplySceneMode();if(pomoSettingsOpen)$('#pomo-settings-panel input')?.focus?.({preventScroll:true})}

// Estanque vivo V0.10.13 — simulación de nado, malla deformable y superficie refractiva.
// Motor ligero: texturas residentes y malla GPU, con modo 2D optimizado.
let pondCanvas=null,pondFrame=0,pondObserver=null,pondLast=0,pondElapsed=0,pondTap=null,pondSurface=null;
let pondSprite=null,pondSpriteReady=false,pondPhoto=null,pondPhotoReady=false,pondMeshCanvas=null;
let pondWorld={w:0,h:0,agents:[],ripples:[],bubbles:[],nextBubble:0,hover:null};
const pondWorlds=new Map();
const pondSpriteBoxes=[[173,5,1175,325],[171,349,1180,332],[174,697,1178,327]];
const pondFish=[
 {seed:0,kind:0,size:1.38,base:'#eadccd',patch:'#da6036',mark:'#344b4b',x:.24,y:.23,heading:.56,depth:.18,rate:.93},
 {seed:1,kind:2,size:.61,base:'#f0e9d5',patch:'#ba432b',mark:'#29363a',x:.74,y:.27,heading:2.25,depth:.40,rate:1.12},
 {seed:2,kind:1,size:1.12,base:'#ecb77b',patch:'#df7236',mark:'#885031',x:.74,y:.77,heading:3.35,depth:.32,rate:.81},
 {seed:3,kind:0,size:.78,base:'#e9e7df',patch:'#dd7c49',mark:'#687a7a',x:.24,y:.75,heading:-1.12,depth:.56,rate:1.07},
 {seed:4,kind:2,size:1.52,base:'#e3d9c7',patch:'#c44538',mark:'#384d50',x:.86,y:.50,heading:2.62,depth:.14,rate:1.00},
 {seed:5,kind:1,size:.48,base:'#e2c796',patch:'#b3633a',mark:'#8a664a',x:.14,y:.50,heading:-.75,depth:.64,rate:1.18},
 {seed:6,kind:2,size:.91,base:'#eee2d7',patch:'#c44538',mark:'#384d50',x:.45,y:.21,heading:.41,depth:.78,rate:1.04},
 {seed:7,kind:1,size:.69,base:'#ecc88e',patch:'#de793b',mark:'#795335',x:.48,y:.65,heading:1.65,depth:.46,rate:1.08},
 {seed:8,kind:0,size:1.01,base:'#f0e1ce',patch:'#be5d3b',mark:'#455252',x:.52,y:.91,heading:-2.7,depth:.66,rate:.90}
];
const pondAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const pondTau=Math.PI*2;
const pondSmooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
const pondMix=(a,b,q)=>a+(b-a)*q;
// Plantas flotantes sobre la superficie: atlas botánico original y capa independiente.
// El número iluminado se deriva del contador diario REAL del Pomodoro, no de sus descansos.
let pondPlantCanvas=null,pondPlantSprite=null,pondPlantReady=false,pondReward=null,pondPlantLast=-100,pondCachedCount=0,pondCountAt=0,pondCountOwner="";
const pondLightCache=new Map(),pondLitCache=new Map();
const pondPlantBoxes=[[0,0,512,512],[512,0,512,512],[1024,0,512,512],[0,512,512,512],[512,512,512,512],[1024,512,512,512]];
const pondFlowerDesktop=[[.15,.49,1.14],[.83,.22,1.02],[.20,.82,.96],[.73,.75,1.09],[.36,.13,.92],[.91,.40,.86],[.09,.72,.80],[.58,.87,.80],[.68,.12,.85],[.33,.91,.81],[.92,.12,.78],[.72,.39,.75]];
const pondFlowerMobile=[[.16,.18,1.08],[.84,.20,1.02],[.17,.85,.94],[.84,.85,1.04],[.10,.34,.82],[.90,.37,.84],[.10,.63,.78],[.90,.64,.84],[.43,.10,.72],[.58,.92,.78],[.38,.94,.70],[.72,.09,.70]];
const pondFlowerHero=[[.54,.26,1],[.76,.67,.92],[.87,.20,.86],[.49,.80,.76],[.64,.14,.75],[.94,.68,.75],[.40,.42,.69],[.60,.85,.70],[.80,.13,.69],[.72,.39,.67],[.32,.79,.64],[.95,.29,.63]];
function pondDailyFocus(){
 const p=pomoEnsure();return p.day===today()?Math.max(0,Math.floor(p.completed||0)):0;
}
function pondFlowerReward(count,now=Date.now()){
 pondCountAt=0;pondPlantLast=-100;
 if(count>0)pondReward={owner:pomoOwner,day:today(),count,at:now};
 if(pondCanvas?.isConnected&&!pondFrame){try{pondDraw(pondElapsed,0)}catch{}}
}
function pondPlantLayout(w,h,count=pondDailyFocus()){
 const compact=h<390,portrait=w/h<.92;
 const slots=compact?pondFlowerHero:portrait?pondFlowerMobile:pondFlowerDesktop;
 const amount=Math.min(slots.length,Math.max(compact?3:4,count));
 return {slots,amount,lit:Math.min(count,amount),latest:count>0?(count-1)%slots.length:-1,compact,portrait};
}
function pondPlantPose(slot,i,t,w,h){
 const short=Math.min(w,h),base=Math.min(short*(h<390?.235:w/h<.92?.168:.135),144)*slot[2];
 const drift=Math.min(6,short*.007);
 let x=w*slot[0]+Math.sin(t*.18+i*1.81)*drift,y=h*slot[1]+Math.cos(t*.14+i*2.39)*drift*.65;
 let tilt=Math.sin(t*.23+i*1.35)*.046;
 for(const r of pondWorld.ripples){
  const age=t-r.start,d=Math.hypot(x-r.x,y-r.y),radius=(.005+age*.205)*h;
  const norm=(d-radius)/(h*.027+5),wave=Math.exp(-norm*norm)*Math.exp(-age*1.6)*r.strength*Math.cos((d-radius)*.12);
  if(d>1){x+=(x-r.x)/d*wave*2.8;y+=(y-r.y)/d*wave*2.8;tilt+=wave*.038}
 }
 return{x,y,size:base,angle:i*2.39996+tilt,bob:1+.012*Math.sin(t*.31+i*1.9)};
}
function pondPlantSpriteDraw(c,kind,x,y,size,angle=0,aspect=1,lit=false){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(1,aspect);
 if(pondPlantReady){
  const [sx,sy,sw,sh]=pondPlantBoxes[kind];
  if(lit&&kind>=3){
   let sprite=pondLitCache.get(kind);
   if(!sprite){
    sprite=document.createElement('canvas');sprite.width=sprite.height=256;const q=sprite.getContext('2d');
    q.drawImage(pondPlantSprite,sx,sy,sw,sh,0,0,256,256);
    q.globalCompositeOperation='screen';q.globalAlpha=.30;q.drawImage(pondPlantSprite,sx,sy,sw,sh,0,0,256,256);
    pondLitCache.set(kind,sprite);
   }
   c.drawImage(sprite,-size/2,-size/2,size,size);
  }else c.drawImage(pondPlantSprite,sx,sy,sw,sh,-size/2,-size/2,size,size);
 }else{
  // Si falta temporalmente la textura, las formas conservan su silueta botánica.
  const r=size*.43;
  if(kind<3){
   const g=c.createRadialGradient(-r*.25,-r*.3,0,0,0,r);g.addColorStop(0,'#638c34');g.addColorStop(.55,'#386b30');g.addColorStop(1,'#18462f');
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,.16,Math.PI*2-.16);c.closePath();c.fill();
   for(let i=0;i<13;i++){const a=.25+i*.46;c.strokeStyle='#9eb57266';c.lineWidth=.6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.94,Math.sin(a)*r*.94);c.stroke()}
  }else{
   for(let ring=0;ring<3;ring++){
    const n=ring===0?9:7,rr=r*(1-ring*.22);
    for(let j=0;j<n;j++){
     c.save();c.rotate(j*pondTau/n+ring*.34);const g=c.createLinearGradient(0,0,0,-rr);g.addColorStop(0,'#ecd2b7');g.addColorStop(.42,kind===4?'#fff3d9':'#f2c7d4');g.addColorStop(1,kind===5?'#c36d91':'#f3aac5');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-rr*.48,-rr*.31,-rr*.40,-rr*.77,0,-rr);c.bezierCurveTo(rr*.42,-rr*.76,rr*.46,-rr*.32,0,0);c.fill();c.restore();
    }
   }
   c.fillStyle='#deb752';c.beginPath();c.arc(0,0,r*.22,0,pondTau);c.fill();
  }
 }
 c.restore();
}
function pondRadialLight(c,x,y,r,color,mid='rgba(0,0,0,0)'){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(.43,mid);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function pondSoftLight(c,x,y,r,kind,opacity=1){
 let tile=pondLightCache.get(kind);
 if(!tile){
  tile=document.createElement('canvas');tile.width=tile.height=96;
  const q=tile.getContext('2d'),g=q.createRadialGradient(48,48,0,48,48,48);
  const colors=kind==='lampGold'?['rgba(255,219,161,.82)','rgba(233,172,74,.32)']:kind==='lampAqua'?['rgba(151,217,232,.82)','rgba(48,196,205,.32)']:kind==='lampAmber'?['rgba(255,209,147,.82)','rgba(221,136,47,.30)']:kind==='halo'?['rgba(255,204,137,.88)','rgba(255,176,117,.34)']:kind==='center'?['rgba(255,235,172,.62)','rgba(255,204,158,.16)']:['rgba(2,10,11,.57)','rgba(2,10,11,.16)'];
  g.addColorStop(0,colors[0]);g.addColorStop(.43,colors[1]);g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,96,96);pondLightCache.set(kind,tile);
 }
 c.save();c.globalAlpha*=opacity;c.drawImage(tile,x-r,y-r,r*2,r*2);c.restore();
}
function pondPlantsDraw(source,t,w,h,force=false,details=false,scale=1,lighting=pondNeutral){
 if(!pondPlantCanvas){
  pondPlantCanvas=document.createElement('canvas');
  pondPlantCanvas.className='pond-plant-layer '+(source.classList.contains('pomo-pond-canvas')?'pomo-pond-canvas':'date-scene-canvas');
  pondPlantCanvas.setAttribute('aria-hidden','true');
  // El canvas de agua GPU se inserta justo después del original; las plantas por encima.
  (pondSurface?.canvas||source).after(pondPlantCanvas);
 }
 const canvas=pondPlantCanvas,cw=source.width,ch=source.height,now=Date.now();
 const changed=canvas.width!==cw||canvas.height!==ch;
 if(changed){canvas.width=cw;canvas.height=ch}
 // Las flores flotan muy despacio; 30 fps en su capa separada evita duplicar
 // el costo del render principal de agua y koi en cada refresco.
 if(!force&&!changed&&t-pondPlantLast<.032)return;
 pondPlantLast=t;
 const c=canvas.getContext('2d');if(!c)return;
 c.setTransform(cw/w,0,0,ch/h,0,0);c.clearRect(0,0,w,h);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
 if(details)pondDrawWaterDetails(c,t,w,h,scale,false);
 if(now-pondCountAt>500||pondCountOwner!==pomoOwner){pondCountAt=now;pondCountOwner=pomoOwner;pondCachedCount=pondDailyFocus()}
 const count=pondCachedCount,layout=pondPlantLayout(w,h,count),stems=[];
 const last=pondReward,activeReward=last&&last.owner===pomoOwner&&last.count===count;
 const age=activeReward?Math.max(0,(now-last.at)/1000):Infinity;
 const positions=layout.slots.slice(0,layout.amount).map((slot,i)=>({...pondPlantPose(slot,i,t,w,h),i,lit:i<layout.lit,newest:i===layout.latest}));
 // Todos los nenúfares se mueven en el mismo campo de agua, pero no al unísono.
 for(const pos of positions){
  const {x,y,size,i,bob,angle}=pos,sign=i%2?1:-1;
  const lx=x+Math.cos(angle+.35)*size*.47,ly=y+Math.sin(angle+.35)*size*.38;
  const lx2=x-Math.cos(angle+.94)*size*.63,ly2=y+Math.sin(angle+.94)*size*.52;
  stems.push({kind:i%3,x:lx,y:ly,size:size*1.35*bob,angle:angle+.9,aspect:.91});
  if(i<4||i%3===0)stems.push({kind:(i+1)%3,x:lx2,y:ly2,size:size*.84*bob,angle:angle-sign*.6,aspect:.92});
 }
 // Sombras de contacto, reflexión verde y hojas sobre el agua, sin refractar sus propios bordes.
 for(const leaf of stems){
  pondSoftLight(c,leaf.x+2,leaf.y+4,leaf.size*.61,'shadow',.80);
  c.globalAlpha=layout.compact?.82:.96;
  pondPlantSpriteDraw(c,leaf.kind,leaf.x,leaf.y,leaf.size,leaf.angle,leaf.aspect);
 }
 c.globalAlpha=1;
 for(const p of positions){
  const {x,y,size,i,angle,bob,lit,newest}=p;
  const gain=lit?.62+.09*Math.sin(t*.77+i*1.1):0;
  const pulse=lit&&newest&&age<8&&motionEnabled()&&(view!=='pomodoro'||pomoPrefs().animatePond)?(.86*Math.exp(-age*.37)*(.70+.30*Math.sin(age*3.1))):0;
  pondSoftLight(c,x+2,y+5,size*.62,'shadow');
  if(lit){
   c.save();c.globalCompositeOperation='screen';
   pondSoftLight(c,x,y,size*(1.04+.26*pulse),'halo',clamp(.76*gain+.33*pulse,0,1));
   // La luz cae de forma difusa sobre el agua, no un anillo decorativo.
   c.restore();
  }
  const blossom=size*(.90+.055*pulse)*bob;
  c.globalAlpha=layout.compact?.90:1;
  pondPlantSpriteDraw(c,3+i%3,x,y,blossom,angle*.35,1,lit);
  c.globalAlpha=1;
  if(lit){
   c.save();c.globalCompositeOperation='screen';
   pondSoftLight(c,x,y,blossom*.47,'center',.55+.26*pulse);c.restore();
  }
 }
 c.globalAlpha=1;
}
function pondLoadSprite(){
 if(typeof Image!=='function')return;
 if(!pondSprite){pondSprite=new Image();pondSprite.onload=()=>{pondSpriteReady=true;if(pondCanvas?.isConnected&&!pondFrame)pondDraw(pondElapsed,0)};pondSprite.onerror=()=>{pondSpriteReady=false};pondSprite.src='pomo-koi-sprites.png?v=0.10.13'}
 if(!pondPlantSprite){pondPlantSprite=new Image();pondPlantSprite.onload=()=>{pondPlantReady=true;if(pondCanvas?.isConnected&&!pondFrame)pondDraw(pondElapsed,0)};pondPlantSprite.onerror=()=>{pondPlantReady=false};pondPlantSprite.src='pomo-lotus-sprites.png?v=0.10.13'}
 if(!pondPhoto){pondPhoto=new Image();pondPhoto.onload=()=>{pondPhotoReady=true;if(pondCanvas?.isConnected&&!pondFrame)pondDraw(pondElapsed,0)};pondPhoto.src='pomo-pond.png?v=0.10.13'}
}
function pondWorldSize(w,h){
 const world=pondWorld,scale=clamp(Math.min(w,h)/720,.27,1.50),count=h<390?4:(w<650?6:(pondSurface?.failed?7:9));
 if(!world.agents.length){
  world.agents=pondFish.map(f=>({...f,x:f.x*w,y:f.y*h,heading:f.heading,velocity:(29+f.seed*2.4)*scale,swim:f.seed*2.17,turn:0,steer:f.heading,target:null,attract:null,depthNow:f.depth,depthTarget:f.depth,nextDepth:3+f.seed*1.5,glide:0,effort:.65,pulseFrom:-5,nextPulse:2+f.seed*.65,burstUntil:-4,restUntil:-3,wake:[],nextWake:0,interest:0}));
 }else if(world.w!==w||world.h!==h){
  const rx=w/(world.w||w),ry=h/(world.h||h);
  for(const f of world.agents){f.x*=rx;f.y*=ry;f.target=null;f.velocity*=scale/(world.scale||scale);f.wake=[];if(f.attract){f.attract.x*=rx;f.attract.y*=ry}}
  world.ripples.forEach(r=>{r.x*=rx;r.y*=ry});world.bubbles=[];world.hover=null;
 }
 // El historial de la trayectoria vive con el mundo y solo se reinicia si cambia la escala.
 const changed=world.w!==w||world.h!==h;
 for(const f of world.agents)if(changed||!f.trailX)pondTrailReset(f,pondLength(f,scale));
 world.w=w;world.h=h;world.scale=scale;world.count=count;return scale;
}
function pondLength(f,scale){return 202*scale*f.size*(1-.13*f.depthNow)}
const pondTrailCapacity=144;
function pondTrailReset(f,L){
 const step=Math.max(.65,L*.022),hx=Math.cos(f.heading),hy=Math.sin(f.heading);
 f.headX=f.x+hx*L*.48;f.headY=f.y+hy*L*.48;
 f.trailX=f.trailX||new Float32Array(pondTrailCapacity);
 f.trailY=f.trailY||new Float32Array(pondTrailCapacity);
 f.trailStep=step;f.trailIndex=pondTrailCapacity-1;f.trailGap=0;
 for(let i=0;i<pondTrailCapacity;i++){
  const d=(pondTrailCapacity-1-i)*step;
  f.trailX[i]=f.headX-hx*d;f.trailY[i]=f.headY-hy*d;
 }
}
function pondTrailAdvance(f,x,y){
 const dx=x-f.headX,dy=y-f.headY,d=Math.hypot(dx,dy);
 if(d<.00001)return;
 const step=f.trailStep;let along=step-f.trailGap;
 while(along<=d){
  const q=along/d,i=f.trailIndex=(f.trailIndex+1)%pondTrailCapacity;
  f.trailX[i]=f.headX+dx*q;f.trailY[i]=f.headY+dy*q;along+=step;
 }
 f.trailGap=step-(along-d);f.headX=x;f.headY=y;
}
function pondTrailPoint(f,d,out){
 const gap=f.trailGap,idx=f.trailIndex,xs=f.trailX,ys=f.trailY;
 if(d<=gap&&gap>.00001){
  const r=d/gap;out.x=pondMix(f.headX,xs[idx],r);out.y=pondMix(f.headY,ys[idx],r);return out;
 }
 const q=clamp((d-gap)/f.trailStep,0,pondTrailCapacity-2),i=Math.floor(q),r=q-i;
 const a=(idx-i+pondTrailCapacity)%pondTrailCapacity,b=(a+pondTrailCapacity-1)%pondTrailCapacity;
 out.x=pondMix(xs[a],xs[b],r);out.y=pondMix(ys[a],ys[b],r);return out;
}
function pondWaypoint(f,w,h,t){
 const m=Math.min(w,h),margin=m*.19,theta=f.heading+(Math.random()-.5)*1.85,d=m*(.32+Math.random()*.48);
 const x=clamp(f.headX+Math.cos(theta)*d,margin,w-margin),y=clamp(f.headY+Math.sin(theta)*d,margin,h-margin);
 // Alterna tramos largos y cortos. Si va hacia la orilla, vuelve hacia agua abierta.
 if(Math.hypot(x-f.x,y-f.y)<m*.12)return{x:w*(.25+Math.random()*.5),y:h*(.22+Math.random()*.56),until:t+6+Math.random()*7};
 return {x,y,until:t+7+Math.random()*12};
}
function pondStep(t,dt,w,h,scale){
 if(dt<=0)return;
 const agents=pondWorld.agents.slice(0,pondWorld.count),m=Math.min(w,h);
 for(const f of agents){
  const L=pondLength(f,scale),margin=Math.min(L*.48,m*.18),edge=Math.min(m*.30,Math.max(L*.93,m*.13));
  const attracted=!!f.attract&&t>=f.attract.start&&t<f.attract.until;
  if(t>=f.nextDepth){f.depthTarget=clamp(f.depth+.45*(Math.random()-.5),.035,.92);f.nextDepth=t+7+Math.random()*15}
  f.depthNow=pondMix(f.depthNow,attracted?.045+.1*f.seed/(pondFish.length-1):f.depthTarget,1-Math.exp(-dt*(attracted?.48:.13)));
  // Cada koi alterna entre impulsos de cola, crucero y deslizamientos largos.
  if(t>=f.nextPulse){
   f.pulseFrom=t;f.burstUntil=t+1.2+Math.random()*1.65;
   f.restUntil=f.burstUntil+.7+Math.random()*2.4;f.nextPulse=f.restUntil+2+Math.random()*5.4;
  }
  const push=pondSmooth(f.pulseFrom,f.pulseFrom+.55,t)*(1-pondSmooth(f.burstUntil-.65,f.burstUntil,t));
  const rest=pondSmooth(f.burstUntil-.2,f.burstUntil+.7,t)*(1-pondSmooth(f.restUntil-.45,f.restUntil+.35,t));
  let tx,ty;
  if(attracted){
   const age=t-f.attract.start,dx=f.attract.x-f.headX,dy=f.attract.y-f.headY,near=Math.hypot(dx,dy)<L*.68;
   if(!f.attract.arrived&&near){f.attract.arrived=true;f.attract.orbit=Math.atan2(f.y-f.attract.y,f.x-f.attract.x);f.attract.arriveAge=age}
   if(f.attract.arrived){
    const a=f.attract.orbit+Math.max(0,age-f.attract.arriveAge)*(.20+.027*f.seed)*(f.seed%2?-1:1),radius=L*(.48+.10*(f.seed%3));
    tx=clamp(f.attract.x+Math.cos(a)*radius,margin,w-margin);ty=clamp(f.attract.y+Math.sin(a)*radius,margin,h-margin);
   }else{tx=clamp(f.attract.x+Math.cos(f.attract.approach)*L*.17,margin,w-margin);ty=clamp(f.attract.y+Math.sin(f.attract.approach)*L*.17,margin,h-margin)}
  }else{
   if(f.attract&&t>=f.attract.until)f.attract=null;
   if(!f.target||t>f.target.until||Math.hypot(f.target.x-f.headX,f.target.y-f.headY)<L*.47)f.target=pondWaypoint(f,w,h,t);
   tx=f.target.x;ty=f.target.y;
  }
  let dx=tx-f.headX,dy=ty-f.headY,dist=Math.hypot(dx,dy)||1,vx=dx/dist,vy=dy/dist;
  const hx=Math.cos(f.heading),hy=Math.sin(f.heading);
  // Microcurvas de orientación, no cambios de dirección aleatorios por cuadro.
  const wander=(Math.sin(t*.23+f.seed*1.7)*.18+Math.sin(t*.51+f.seed*3.9)*.085)*(attracted?.32:1);
  vx-=hy*wander;vy+=hx*wander;
  let ax=0,ay=0,neighbors=0;
  for(const o of agents){
   if(o===f)continue;
   const ox=f.x-o.x,oy=f.y-o.y,d=Math.hypot(ox,oy)||.01,otherL=pondLength(o,scale);
   const otherX=Math.cos(o.heading),otherY=Math.sin(o.heading),sameDepth=1-clamp(Math.abs(o.depthNow-f.depthNow)*1.9,0,.72);
   const sep=(L+otherL)*(.30+.115*sameDepth);
   // Además de la distancia entre centros, el koi prevé la posición de su hocico
   // y la sección más cercana del cuerpo vecino, anticipando una maniobra lateral.
   const px=ox+1.10*(hx*f.velocity-otherX*o.velocity),py=oy+1.10*(hy*f.velocity-otherY*o.velocity),pd=Math.hypot(px,py)||.01;
   if(pd<sep*1.38){const ahead=Math.max(0,-(ox*hx+oy*hy)/d),power=2.55*Math.pow(1-pd/(sep*1.38),2)*(1+.40*ahead);vx+=px/pd*power;vy+=py/pd*power}
   const nx=px+hx*L*.37,ny=py+hy*L*.37,along=clamp(nx*otherX+ny*otherY,-otherL*.40,otherL*.44),sx=nx-along*otherX,sy=ny-along*otherY;
   const sd=Math.hypot(sx,sy)||.01,safety=(L+otherL)*(.13+.065*sameDepth);
   if(sd<safety){const repel=2.0*Math.pow(1-sd/safety,1.5)*sameDepth;vx+=sx/sd*repel;vy+=sy/sd*repel}
   if(!attracted&&d>sep&&d<sep*3.5&&Math.cos(pondAngle(f.heading-o.heading))>.1){ax+=Math.cos(o.heading);ay+=Math.sin(o.heading);neighbors++}
  }
  if(neighbors){vx+=ax/neighbors*.085;vy+=ay/neighbors*.085}
  // Repulsión progresiva por delante del hocico, con tiempo amplio para describir la curva.
  const ahead=Math.max(L*.40,f.velocity*1.4),noseX=f.headX+hx*ahead,noseY=f.headY+hy*ahead;
  if(noseX<edge)vx+=3.8*Math.pow(clamp(1-noseX/edge,0,2),2);
  if(noseX>w-edge)vx-=3.8*Math.pow(clamp(1-(w-noseX)/edge,0,2),2);
  if(noseY<edge)vy+=3.8*Math.pow(clamp(1-noseY/edge,0,2),2);
  if(noseY>h-edge)vy-=3.8*Math.pow(clamp(1-(h-noseY)/edge,0,2),2);
  const desiredAngle=Math.atan2(vy,vx);
  f.steer=pondAngle((f.steer??f.heading)+pondAngle(desiredAngle-(f.steer??f.heading))*(1-Math.exp(-dt*(attracted?3.6:2.6))));
  let delta=pondAngle(f.steer-f.heading);
  // Para invertir el rumbo conserva el lado del giro; evita la oscilación ±π.
  if(Math.abs(delta)>2.8&&Math.abs(f.turn)>.035)delta=Math.sign(f.turn)*Math.abs(delta);
  const cruise=L*(.275+.036*(f.seed%3))*f.rate,nearEdge=Math.min(f.headX,w-f.headX,f.headY,h-f.headY)<edge*.47;
  const slow=pondMix(.82,1,pondSmooth(L*.30,L*1.15,dist));
  const desired=cruise*(attracted?(f.attract.arrived?.90:1.65):.89+.47*push-.35*rest)*slow;
  f.velocity=pondMix(f.velocity,Math.max(L*.18,desired),1-Math.exp(-dt*(attracted?1.55:.92)));
  // Una curva necesita avance: el radio mínimo es proporcional a la longitud.
  // No se permite girar rígidamente en el mismo punto ni reducir la velocidad a cero.
  const radius=Math.max(scale*22,L*(nearEdge?.43:attracted?.49:.64)),maxTurn=Math.min(1.35,f.velocity/radius);
  const angular=clamp(delta*(attracted?1.7:1.4),-maxTurn,maxTurn),previousTurn=f.turn;
  f.turn=clamp(pondMix(f.turn,angular,1-Math.exp(-dt*3.8)),-maxTurn,maxTurn);
  const nextHeading=pondAngle(f.heading+(previousTurn+f.turn)*.5*dt),midHeading=pondAngle(f.heading+pondAngle(nextHeading-f.heading)*.5);
  f.heading=nextHeading;
  f.effort=pondMix(f.effort,attracted?(f.attract.arrived?.62:1.16):.59+.48*push-.37*rest,1-Math.exp(-dt*1.6));
  const pulse=1+(.016+.045*f.effort)*Math.sin(f.swim*2-.85);
  const currentX=scale*.8*Math.sin(t*.13+f.y/h*5),currentY=scale*.7*Math.cos(t*.11+f.x/w*4),headMargin=Math.max(scale*4,L*.055);
  pondTrailAdvance(f,clamp(f.headX+(Math.cos(midHeading)*f.velocity*pulse+currentX)*dt,headMargin,w-headMargin),clamp(f.headY+(Math.sin(midHeading)*f.velocity*pulse+currentY)*dt,headMargin,h-headMargin));
  const center=pondTrailPoint(f,L*.48,f.trailCenter||(f.trailCenter={}));
  f.x=center.x;f.y=center.y;
  f.swim+=dt*(.80+f.velocity/(30*scale))*(.78+.30*f.effort)*f.rate*Math.pow(f.size,-.28);
  f.interest=pondMix(f.interest,attracted?1:0,1-Math.exp(-dt*.92));
  if(t>=f.nextWake){
   f.nextWake=t+.080;
   const tail=pondTrailPoint(f,L*.94,f.trailTail||(f.trailTail={})),near=pondTrailPoint(f,L*.83,f.trailNearTail||(f.trailNearTail={}));
   f.wake.push({x:tail.x,y:tail.y,a:Math.atan2(near.y-tail.y,near.x-tail.x),t,depth:f.depthNow,velocity:f.velocity,swim:f.swim,effort:f.effort});
  }
  while(f.wake.length&&t-f.wake[0].t>2.3)f.wake.shift();
 }
 if(t>=pondWorld.nextBubble){
  pondWorld.nextBubble=t+3.5+Math.random()*6;
  const f=agents[Math.floor(Math.random()*agents.length)];if(f&&f.depthNow<.5)pondWorld.bubbles.push({x:f.headX,y:f.headY,t,r:(1.4+Math.random()*1.4)*Math.max(.6,scale),phase:Math.random()*6.28});
 }
 pondWorld.bubbles=pondWorld.bubbles.filter(b=>t-b.t<2.2).slice(-9);
}
function pondCanInteract(){
 return !!pondCanvas?.isConnected&&!(view==='pomodoro'&&!pomoPrefs().animatePond)&&motionEnabled()&&!document.hidden;
}
function pondEventPoint(clientX,clientY){
 if(!pondCanInteract())return null;
 const r=pondCanvas.getBoundingClientRect();if(!r.width||!r.height)return null;
 return {x:clamp(clientX-r.left,0,r.width),y:clamp(clientY-r.top,0,r.height),w:r.width,h:r.height};
}
function pondAddRipple(x,y,strength=1){
 if(pondWorld.ripples.length>=8)pondWorld.ripples.shift();
 pondWorld.ripples.push({x,y,start:pondElapsed,strength});
}
function pondAttract(clientX,clientY){
 const p=pondEventPoint(clientX,clientY);if(!p)return;
 pondWorldSize(p.w,p.h);pondAddRipple(p.x,p.y,1.0);
 const sorted=pondWorld.agents.slice(0,pondWorld.count).map(f=>({f,d:Math.hypot(f.x-p.x,f.y-p.y)})).sort((a,b)=>a.d-b.d);
 const radius=Math.min(p.w,p.h)*.73;
 const chosen=sorted.filter(o=>o.d<radius).slice(0,4);if(!chosen.length&&sorted.length)chosen.push(sorted[0]);
 for(const [i,{f}] of chosen.entries()){const delay=i*(.55+.16*f.rate);f.attract={x:p.x,y:p.y,start:pondElapsed+delay,until:pondElapsed+delay+18,arrived:false,arriveAge:0,orbit:0,approach:Math.atan2(f.y-p.y,f.x-p.x)};f.target=null}
}
function pondSceneEvent(e){
 const scene=e.target?.closest?.('#pomo-scene,#today-hero');
 return scene&&scene.dataset.scene==='pond'&&!e.target.closest('button,input,select,label,form,.pomo-main-card,.pomo-settings-panel,.date-scene-side')?scene:null;
}
app.addEventListener('pointerdown',e=>{if(pondSceneEvent(e)&&(e.button===undefined||e.button===0))pondTap={id:e.pointerId,x:e.clientX,y:e.clientY}});
app.addEventListener('pointerup',e=>{if(!pondTap||pondTap.id!==e.pointerId)return;const tap=pondTap;pondTap=null;if(pondSceneEvent(e)&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<14)pondAttract(e.clientX,e.clientY)});
app.addEventListener('pointercancel',()=>{pondTap=null});
app.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.buttons||!pondSceneEvent(e)||!pondCanInteract())return;
 const p=pondEventPoint(e.clientX,e.clientY);if(!p)return;
 const h=pondWorld.hover;
 if(!h||pondElapsed-h.t>.24&&Math.hypot(p.x-h.x,p.y-h.y)>26){pondWorld.hover={x:p.x,y:p.y,t:pondElapsed};if(h)pondAddRipple(p.x,p.y,.19)}
},{passive:true});
// Malla de 40 secciones siguiendo una espina curvada: cabeza más estable, cuerpo y
// cola articulados. La aleta caudal abre y cierra y las pectorales cambian de ancho.
function pondSpine(f,L,slices){
 const points=f.spine||(f.spine=[]),ds=L/slices;points.length=slices+1;
 const head=points[slices]||(points[slices]={}),co=Math.cos(f.heading),si=Math.sin(f.heading);
 const dx=f.headX-f.x,dy=f.headY-f.y;
 head.x=dx*co+dy*si;head.y=-dx*si+dy*co;head.a=0;
 const a=f.spineA||(f.spineA={}),b=f.spineB||(f.spineB={}),energy=clamp(f.velocity/(L*.35),.45,1.65);
 for(let j=slices-1;j>=0;j--){
  const z=1-(j+.5)/slices,p=points[j+1],distance=z*L,half=Math.max(L*.092,ds*.75);
  pondTrailPoint(f,Math.max(0,distance-half),a);pondTrailPoint(f,distance+half,b);
  const tangent=pondAngle(Math.atan2(a.y-b.y,a.x-b.x)-f.heading),phase=f.swim-z*5.65;
  // El hocico y el primer tramo son estables; la ondulación aumenta hacia la cola.
  const wave=Math.pow(z,2.04)*(.225+.28*f.effort+.045*energy)*(Math.sin(phase)+.105*Math.sin(2*phase-.55));
  const desired=pondAngle(tangent+wave),maxJoint=(3.4+1.3*z)*ds/L;
  const bend=p.a+clamp(pondAngle(desired-p.a),-maxJoint,maxJoint),point=points[j]||(points[j]={});
  point.x=p.x-ds*Math.cos(bend);point.y=p.y-ds*Math.sin(bend);point.a=bend;
 }
 return points;
}
// La aleta interior al giro se recoge, la exterior sostiene la curva.
// Cada pectoral tiene su propio compás; la caudal se abre al impulsar.
function pondFinPose(f,u){
 const fin=Math.exp(-Math.pow((u-.77)/.135,2)),tail=Math.pow(1-u,5);
 const bank=clamp(f.turn*.20,-.12,.12);
 const fan=tail*(.09+.10*f.effort)*Math.sin(f.swim+.82);
 const left=1+fan+fin*(.10*Math.sin(f.swim*.91+f.seed)+.055*f.interest+bank);
 const right=1+fan+fin*(.10*Math.sin(f.swim*1.07+f.seed+1.45)+.055*f.interest-bank);
 return [left,right];
}
function pondKoiSprite(ctx,f,L,t,lighting=pondNeutral){
 const [sx,sy,sw,sh]=pondSpriteBoxes[f.kind],H=L*sh/sw,slices=Math.round(clamp(L/11,10,22)),points=pondSpine(f,L,slices);
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.heading);
 // Una sombra muy suave sobre el fondo, más separada en los individuos próximos a la superficie.
 ctx.save();ctx.translate(-L*.035,(4+7*(1-f.depthNow))*(pondWorld.scale||1));ctx.rotate(-.07);
 const shadow=ctx.createRadialGradient(0,0,0,0,0,L*.51);
 shadow.addColorStop(0,'rgba(0,10,13,'+(.25*(1-f.depthNow*.58))+')');shadow.addColorStop(.54,'rgba(0,12,16,.11)');shadow.addColorStop(1,'rgba(0,12,16,0)');
 ctx.scale(1,.38);ctx.fillStyle=shadow;ctx.fillRect(-L*.56,-L*.55,L*1.12,L*1.1);ctx.restore();
 // Se compone primero una malla opaca para no acumular el alfa donde se solapan
 // dos tiras. Luego la profundidad se aplica al pez entero una sola vez.
 let mesh=null,meshSize=Math.ceil(L*1.85),pixels=0;
 if(typeof document.createElement==='function'){
  if(!pondMeshCanvas)pondMeshCanvas=document.createElement('canvas');
  pixels=Math.ceil(meshSize*Math.min(1.15,window.devicePixelRatio||1));
  if(pondMeshCanvas.width<pixels||pondMeshCanvas.height<pixels){pondMeshCanvas.width=pixels;pondMeshCanvas.height=pixels}
  mesh=pondMeshCanvas.getContext('2d');
 }
 const paint=mesh||ctx;
 if(mesh){
  const px=pixels/2,py=pixels/2,dpi=Math.min(1.15,window.devicePixelRatio||1);
  mesh.setTransform(1,0,0,1,0,0);mesh.clearRect(0,0,pixels,pixels);
  mesh.setTransform(dpi,0,0,dpi,px,py);
 }
 paint.imageSmoothingEnabled=true;paint.imageSmoothingQuality='medium';
 for(let j=0;j<slices;j++){
  const p=points[j],q=points[j+1],u=(j+.5)/slices,strip=L/slices,over=Math.min(1.65,strip*.32);
  const angle=Math.atan2(q.y-p.y,q.x-p.x),c=Math.cos(angle),s=Math.sin(angle);
  // En la cabeza la silueta no se deforma; solo la banda pectoral y cola respiran.
  const [left,right]=pondFinPose(f,u),width=(left+right)*.5,shift=H*(right-left)*.25;
  const d=(j<slices-1?over:0);
  paint.save();paint.transform(c,s,-s*width,c*width,p.x-s*shift,p.y+c*shift);
  paint.drawImage(pondSprite,sx+j*sw/slices,sy,sw/slices+d*sw/L,sh,-(j>0?.20:0),-H/2,strip+d,H);
  paint.restore();
 }
 if(mesh){
  const dpi=Math.min(1.15,window.devicePixelRatio||1),mw=pixels/dpi,mh=pixels/dpi;
  mesh.save();mesh.globalCompositeOperation='source-atop';mesh.fillStyle='rgba(8,64,54,'+(.045+.19*f.depthNow)+')';mesh.fillRect(-mw/2,-mh/2,mw,mh);
  const night=lighting[3];
  if(night>.002){
   mesh.fillStyle='rgba(7,21,41,'+(.32*night)+')';mesh.fillRect(-mw/2,-mh/2,mw,mh);
   const co=Math.cos(f.heading),si=Math.sin(f.heading),w=pondWorld.w,h=pondWorld.h;
   for(const lamp of pondLampPositions){
    const x=lamp[0]*w-f.x,y=lamp[1]*h-f.y,r=lamp[2]*h;
    if(Math.hypot(x,y)>r+L*.85)continue;
    const lx=x*co+y*si,ly=-x*si+y*co,c=lamp[4].join(',');
    const light=mesh.createRadialGradient(lx,ly,0,lx,ly,Math.max(1,r));
    light.addColorStop(0,'rgba('+c+','+(.48*night)+')');light.addColorStop(.38,'rgba('+c+','+(.23*night)+')');light.addColorStop(1,'rgba('+c+',0)');
    mesh.fillStyle=light;mesh.fillRect(-mw/2,-mh/2,mw,mh);
   }
  }
  mesh.restore();
  const glow=pondLampPositions.reduce((sum,lamp)=>sum+pondLampFalloff(f.x/pondWorld.w,f.y/pondWorld.h,pondWorld.w/pondWorld.h,lamp),0)*lighting[3];
  ctx.globalAlpha=clamp(.98-.49*f.depthNow+.015*Math.sin(t*.29+f.seed)+glow*.13,.51,.96);
  ctx.drawImage(pondMeshCanvas,0,0,pixels,pixels,-mw/2,-mh/2,mw,mh);
 }
 ctx.restore();
}
function pondFishDraw(ctx,x,y,angle,size,t,f){
 // Fallback si la textura no se ha descargado: mantiene la silueta y los movimientos.
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);
 const flex=Math.sin(f.swim)*7,tail=flex*1.9,fin=Math.sin(f.swim*1.3)*3;
 ctx.fillStyle=f.base+'b4';
 ctx.beginPath();ctx.moveTo(-29,flex);ctx.bezierCurveTo(-40,tail-8,-53,tail-17,-64,tail-12);ctx.quadraticCurveTo(-53,tail,-63,tail+13);ctx.bezierCurveTo(-47,tail+15,-40,tail+5,-29,flex);ctx.fill();
 for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(12,sign*7);ctx.bezierCurveTo(9,sign*(16+fin),-9,sign*(24+fin),-17,sign*17);ctx.quadraticCurveTo(-12,sign*10,-5,sign*7);ctx.closePath();ctx.fill()}
 ctx.beginPath();ctx.moveTo(-34,flex);ctx.bezierCurveTo(-18,flex*.5,-1,-13,17,-11);ctx.bezierCurveTo(34,-12,40,-5,40,0);ctx.bezierCurveTo(40,5,34,12,17,11);ctx.bezierCurveTo(-1,13,-18,flex*.5,-34,flex);ctx.closePath();
 const g=ctx.createLinearGradient(0,-13,0,13);g.addColorStop(0,'#a4b4aa');g.addColorStop(.38,f.base);g.addColorStop(.56,f.base);g.addColorStop(1,'#718b81');ctx.fillStyle=g;ctx.fill();
 ctx.save();ctx.clip();for(const [i,[px,py,rx,ry]] of [[22,-3,12,7],[-5,3,13,7],[-23,-2,9,6]].entries()){
  ctx.fillStyle=i===1&&f.seed%3===0?f.mark:f.patch;ctx.beginPath();ctx.moveTo(px+rx,py);ctx.bezierCurveTo(px+rx*.7,py-ry*1.3,px-rx*.6,py-ry*.6,px-rx,py-2);ctx.bezierCurveTo(px-rx*.8,py+ry,px+rx*.5,py+ry*1.1,px+rx,py);ctx.fill();
 }
 ctx.strokeStyle='#ffffff28';ctx.lineWidth=.55;for(let j=-27;j<23;j+=4.5){ctx.beginPath();ctx.arc(j,0,5,Math.PI*.62,Math.PI*1.38);ctx.stroke()}ctx.restore();
 ctx.fillStyle='#183132';for(const ey of [-6,6]){ctx.beginPath();ctx.arc(30,ey,1.7,0,pondTau);ctx.fill()}ctx.restore();
}
function pondFallbackShadows(ctx,w,h,scale,night){
 for(const f of pondWorld.agents.slice(0,pondWorld.count)){
  let sum=0,dx=0,dy=0;
  for(const lamp of pondLampPositions){
   const weight=pondLampFalloff(f.x/w,f.y/h,w/h,lamp);sum+=weight;dx+=(f.x-lamp[0]*w)*weight;dy+=(f.y-lamp[1]*h)*weight;
  }
  const light=pondSmooth(.025,.43,sum)*night,height=1-f.depthNow,L=pondLength(f,scale);
  if(sum>.001){dx=dx/sum*(.12+.37*height)*light;dy=dy/sum*(.12+.37*height)*light}
  ctx.save();ctx.translate(f.x+dx+3*scale*height,f.y+dy+5*scale*height);ctx.rotate(f.heading);ctx.scale(1,.31);
  const r=L*.64,g=ctx.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'rgba(4,15,19,'+(.18+.48*light)+')');g.addColorStop(.52,'rgba(4,15,19,'+(.12+.32*light)+')');g.addColorStop(1,'rgba(4,15,19,0)');
  ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
 }
}
function pondDrawFishLayer(ctx,t,w,h,scale,lighting=pondNeutral){
 const sorted=pondWorld.agents.slice(0,pondWorld.count).sort((a,b)=>b.depthNow-a.depthNow);
 for(const f of sorted){
  const L=pondLength(f,scale);
  if(pondSpriteReady)pondKoiSprite(ctx,f,L,t,lighting);else{ctx.save();ctx.globalAlpha=.96-.37*f.depthNow;pondFishDraw(ctx,f.x,f.y,f.heading,L/103,t,f);ctx.restore()}
 }
}
function pondDrawWaterDetails(ctx,t,w,h,scale,drawWakes=true){
 const m=Math.min(w,h);
 // La trayectoria deja dos filamentos de agua que se abren y desaparecen con la edad.
 if(drawWakes)for(const f of pondWorld.agents.slice(0,pondWorld.count)){
  const L=pondLength(f,scale),surface=1-f.depthNow;
  for(const side of [-1,1]){
   for(let band=0;band<3;band++){
    ctx.beginPath();let any=false;
    for(let j=1;j<f.wake.length;j++){
     const a=f.wake[j-1],b=f.wake[j],age=t-a.t,ageB=t-b.t;
     if(Math.min(2,Math.floor(Math.max(0,age)/.77))!==band)continue;
     const spread=(2+age*L*.095)*side,spreadB=(2+ageB*L*.095)*side;
     if(Math.sin(a.t*4.1+f.seed+side*.7)<-.46)continue;
     const x1=a.x-Math.sin(a.a)*spread,y1=a.y+Math.cos(a.a)*spread,x2=b.x-Math.sin(b.a)*spreadB,y2=b.y+Math.cos(b.a)*spreadB;
     const bow=side*scale*(.6+age*.8)*Math.sin(a.swim+side);
     ctx.moveTo(x1,y1);ctx.quadraticCurveTo((x1+x2)*.5-Math.sin(a.a)*bow,(y1+y2)*.5+Math.cos(a.a)*bow,x2,y2);any=true;
    }
    if(any){ctx.strokeStyle='rgba(167,235,219,'+(.07*surface*(1-band*.32))+')';ctx.lineWidth=Math.max(.4,scale*.70*(1-band*.19));ctx.stroke()}
   }
  }
  if(surface>.45){
   ctx.save();ctx.translate(f.headX-Math.cos(f.heading)*L*.48,f.headY-Math.sin(f.heading)*L*.48);ctx.rotate(f.heading);
   const intensity=surface*.13*clamp(f.velocity/(38*scale),.35,1.8);
   for(let j=0;j<2;j++){ctx.strokeStyle='rgba(191,245,228,'+(intensity/(1+j*.8))+')';ctx.lineWidth=Math.max(.5,scale*.7);ctx.beginPath();ctx.ellipse(L*.36-j*L*.035,0,L*(.20+j*.10),L*(.095+j*.10),0,-.82,.82);ctx.stroke()}
   ctx.restore();
  }
 }
 for(const b of pondWorld.bubbles){
  const age=t-b.t,q=age/2.2,r=b.r*(.65+age*.37),x=b.x+Math.sin(age*1.9+b.phase)*age*3*scale,y=b.y-age*4*scale,alpha=Math.sin(q*Math.PI)*.40;
  ctx.fillStyle='rgba(196,237,222,'+(alpha*.20)+')';ctx.strokeStyle='rgba(205,247,232,'+alpha+')';ctx.lineWidth=.65;ctx.beginPath();ctx.arc(x,y,r,0,pondTau);ctx.fill();ctx.stroke();
  ctx.fillStyle='rgba(244,255,237,'+(alpha*.8)+')';ctx.beginPath();ctx.arc(x-r*.40,y-r*.42,Math.max(.35,r*.28),0,pondTau);ctx.fill();
 }
 // Motas en suspensión, con capas de profundidad y sin estrellas artificiales.
 for(let i=0;i<17;i++){
  const x=((i*137.508+12+t*(1.9+i%4)*.56)%360)/360*w,y=((i*97.13+31+t*.22*Math.sin(i))%360+360)%360/360*h;
  const a=(.018+.034*(.5+.5*Math.sin(t*.55+i*2.1)))*(i%3===0?.45:1),r=(.48+(i%5)*.16)*Math.max(.7,scale);
  ctx.fillStyle='rgba(203,239,208,'+a+')';ctx.beginPath();ctx.arc(x,y,r,0,pondTau);ctx.fill();
 }
}
function pondFallbackSurface(ctx,t,w,h){
 const m=Math.min(w,h);
 // Luz moteada: formas de onda cortas, irregulares y muy tenues.
 for(let k=0;k<21;k++){
  const phase=k*2.39996,x=w*(.06+((k*37)%89)/100),y=h*(.06+((k*53)%89)/100);
  const drift=Math.sin(t*.48+phase)*m*.045,span=m*(.028+.056*((k*7)%13)/13);
  const tint=.016+.048*(.5+.5*Math.sin(t*.62+phase));
  const grad=ctx.createLinearGradient(x-span,y,x+span,y);grad.addColorStop(0,'rgba(159,218,200,0)');grad.addColorStop(.5,'rgba(159,218,200,'+tint+')');grad.addColorStop(1,'rgba(159,218,200,0)');
  ctx.strokeStyle=grad;ctx.lineWidth=Math.max(.55,m*.0014);ctx.beginPath();
  ctx.moveTo(x-span,y+drift);ctx.bezierCurveTo(x-span*.45,y+drift-span*(.32+.28*Math.sin(t*.55+phase)),x+span*.43,y+drift+span*(.32+.26*Math.cos(t*.48+phase)),x+span,y+drift);ctx.stroke();
 }
 for(const r of pondWorld.ripples){
  const age=t-r.start;
  for(let i=0;i<4;i++){const d=age-i*.16;if(d<0||d>2.1)continue;
   const fade=Math.pow(1-d/2.1,2)*r.strength,rad=(.007+d*.16)*m;
   ctx.strokeStyle='rgba(194,243,223,'+(.34*fade)+')';ctx.lineWidth=1.3-d*.32;ctx.beginPath();
   for(let j=0;j<=50;j++){const a=j*pondTau/50,rr=rad*(1+.016*Math.sin(a*5+t));const x=r.x+rr*Math.cos(a),y=r.y+rr*Math.sin(a);j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  }
 }
}
// Dos pasadas GPU: agua a pantalla completa y una malla agrupada de todos los koi.
// Las fotografías se cargan una vez. Solo se transfieren unos pocos vértices por cuadro.
// Los mismos focos están presentes en el render 2D y WebGL. Sus halos
// se deforman con la superficie en GPU, y dejan visibles los detalles del fondo.
const pondLampPositions=[[.19,.68,.43,'lampGold',[255,219,161]],[.74,.28,.40,'lampAqua',[151,217,232]],[.65,.82,.37,'lampAmber',[255,209,147]]];
function pondLampFalloff(x,y,aspect,lamp){
 const r=Math.hypot((x-lamp[0])*Math.max(.72,Math.min(2.1,aspect)),y-lamp[1])/lamp[2];
 if(r>=1)return 0;
 const soft=1-pondSmooth(.52,1,r);return soft/(1+8.5*r*r);
}
// Ondas asociadas directamente a los koi que nadan más cerca de la superficie.
// Cuatro emisores estables mantienen el costo acotado y responden a la velocidad
// del pez en vez de mover una onda artificial entre lámparas.
function pondSurfaceWakes(out,w,h,scale){
 out.fill(0);
 const agents=pondWorld.agents.slice(0,Math.min(4,pondWorld.count));
 for(let i=0;i<agents.length;i++){
  const f=agents[i],power=Math.pow(1-f.depthNow,1.4)*clamp(f.velocity/(31*scale),.18,1.15);
  out.set([f.x/w,f.y/h,f.heading,power],i*4);
 }
 return out;
}
// Estelas especulares individuales: siguen las trayectorias de los peces
// y solo toman el color de un foco cuando cruzan su luz. Se agrupan para
// limitar los trazos de Canvas incluso en un teléfono.
function pondDrawLampReflections(ctx,t,w,h,scale,night){
 if(night<.002)return;
 const aspect=w/h,agents=pondWorld.agents.slice(0,pondWorld.count);
 ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';ctx.lineJoin='round';
 for(const lamp of pondLampPositions){
  const bins=[[],[],[]],color=lamp[4];
  for(const f of agents){
   const L=pondLength(f,scale),surface=1-f.depthNow;
   for(let j=1;j<f.wake.length;j++){
    const a=f.wake[j-1],b=f.wake[j],age=Math.max(0,t-a.t),ageB=Math.max(0,t-b.t);
    const pool=pondLampFalloff((a.x+b.x)*.5/w,(a.y+b.y)*.5/h,aspect,lamp);
    const power=pool*surface*Math.pow(Math.max(0,1-age/2.3),.8)*clamp(f.velocity/(28*scale),.25,1.4);
    if(power<.035||Math.sin(a.t*5.5+f.seed+t*.48)<-.36)continue;
    const bin=bins[Math.min(2,Math.floor(power*4.5))];
    for(const side of [-1,1]){
     const s=(2+age*L*.105)*side,sb=(2+ageB*L*.105)*side;
     // Una ondulación pequeña ligada al movimiento de la cola.
     const wobble=Math.sin(a.t*4.7+f.seed)*scale*1.1;
     bin.push([a.x-Math.sin(a.a)*(s+wobble),a.y+Math.cos(a.a)*(s+wobble),b.x-Math.sin(b.a)*sb,b.y+Math.cos(b.a)*sb]);
    }
   }
  }
  for(let k=0;k<3;k++){
   if(!bins[k].length)continue;ctx.beginPath();
   for(const seg of bins[k]){
    const [x1,y1,x2,y2]=seg,dx=x2-x1,dy=y2-y1;
    ctx.moveTo(x1,y1);ctx.quadraticCurveTo((x1+x2)*.5-dy*.16,(y1+y2)*.5+dx*.16,x2,y2);
   }
   ctx.strokeStyle='rgba('+color.join(',')+','+(night*(.020+.020*k))+')';ctx.lineWidth=Math.max(1.5,scale*(1.8+k*.4));ctx.stroke();
   ctx.strokeStyle='rgba('+color.join(',')+','+(night*(.026+.028*k))+')';ctx.lineWidth=Math.max(.55,scale*(.6+.15*k));ctx.stroke();
  }
 }
 ctx.restore();
}
const pondLightingGLSL=`
uniform vec4 uLight;
uniform float uAspect;
vec3 pondAmbient(){
 return vec3(1.)+uLight.x*vec3(.65,.40,.13)+uLight.y*vec3(.47,.72,.57)+uLight.z*vec3(.74,-.02,-.39)+uLight.w*vec3(-.56,-.40,-.18);
}
vec3 pondLift(){
 return uLight.x*vec3(.095,.076,.052)+uLight.y*vec3(.030,.077,.076)+uLight.z*vec3(.075,.025,.008)+uLight.w*vec3(.011,.025,.039);
}
float pondLightPool(vec2 uv,vec2 center,float radius){
 vec2 delta=(uv-center)*vec2(clamp(uAspect,.72,2.1),1.);
 float r=length(delta)/radius;
 float soft=1.-smoothstep(.52,1.,r);
 return soft/(1.+8.5*r*r);
}
vec3 pondLamps(vec2 uv){
 if(uLight.w<.001)return vec3(0.);
 return uLight.w*(vec3(1.,.77,.46)*pondLightPool(uv,vec2(.19,.68),.43)+vec3(.36,.85,1.)*pondLightPool(uv,vec2(.74,.28),.40)+vec3(1.,.70,.40)*pondLightPool(uv,vec2(.65,.82),.37));
}
`;
const pondVertex=`
attribute vec2 aPosition;
void main(){gl_Position=vec4(aPosition,0.0,1.0);}
`;
const pondFragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uPhoto;
uniform vec2 uResolution,uCover;
uniform float uTime;
uniform vec4 uRipples[6];
uniform vec4 uLampWake[4];
${pondLightingGLSL}
float bank(vec2 uv,vec2 center,vec2 radius){return 1.-smoothstep(.68,1.12,length((uv-center)/radius));}
// Luminaria circular empotrada: aro oscuro, lente esmerilada y haz difuso bajo el agua.
vec3 pondFixture(vec3 color,vec2 uv,vec2 center,vec3 tint,float water){
 vec2 d=(uv-center)*vec2(clamp(uAspect,.72,2.1),1.);
 d.y*=1.08;
 float r=length(d);
 if(r>.052)return color;
 float night=uLight.w*water;
 // Sombra de contacto y carcasa metálica sumergida; junta y aro biselado.
 float contact=1.-smoothstep(.030,.047,length(d-vec2(.004,.006)));
 color=mix(color,color*.39,contact*night*.71);
 float housing=1.-smoothstep(.030,.036,r);
 float bevel=smoothstep(.024,.028,r)*(1.-smoothstep(.031,.035,r));
 float gleam=.48+.45*clamp(-d.y/.035+d.x/.10,0.,1.);
 vec3 steel=mix(vec3(.065,.105,.105),vec3(.37,.43,.41),gleam);
 color=mix(color,steel,housing*night*.85);
 color=mix(color,mix(steel,tint*.43,.30),bevel*night*.88);
 float gasket=1.-smoothstep(.023,.027,r);
 color=mix(color,vec3(.035,.07,.075),gasket*night*.90);
 float lens=1.-smoothstep(.019,.023,r);
 float glass=.66+.19*(1.-smoothstep(0.,.024,length(d+vec2(.006,.007))));
 // Tres pequeños emisores tras el vidrio esmerilado, no un disco blanco.
 float leds=0.;
 for(int k=0;k<3;k++){
  float a=float(k)*2.094395+.4;
  leds+=1.-smoothstep(.002,.008,length(d-vec2(cos(a),sin(a))*.009));
 }
 vec3 lensColor=tint*(glass+.12*leds)+vec3(.05,.055,.05);
 color=mix(color,lensColor,lens*night*.89);
 float shine=1.-smoothstep(.0014,.0035,abs(r-.0205));
 color+=tint*shine*max(0.,-d.y/.024)*night*.15;
 return color;
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x/uResolution.x,1.-gl_FragCoord.y/uResolution.y);
 vec2 ratio=vec2(uResolution.x/uResolution.y,1.),p=uv*ratio,src=.5+(uv-.5)*uCover;
 float solid=max(max(bank(src,vec2(.035,.025),vec2(.27,.34)),bank(src,vec2(.985,.99),vec2(.30,.38))),bank(src,vec2(.98,.56),vec2(.09,.14)));
 float water=1.-solid,t=uTime;
 // Superposición de olas de gravedad y pequeñas ondas capilares.
 // Un campo de flujo de baja frecuencia curvas las crestas sin que las líneas
 // se trasladen como una rejilla rígida. Sus fases evolucionan continuamente.
 vec2 q=p+vec2(sin(p.y*8.4+p.x*3.3+t*.34)+.43*sin(p.x*15.2-p.y*9.2-t*.24),cos(p.x*7.6-p.y*4.1-t*.30)+.38*cos(p.y*14.7+p.x*6.9+t*.28))*.068;
 q*=1.23;
 float a=dot(q,vec2(20.4,11.2))+t*1.16,b=dot(q,vec2(-13.8,26.1))-t*.96;
 float c=dot(q,vec2(40.9,-22.7))+t*1.80,d=dot(q,vec2(15.5,54.6))-t*2.04;
 float e=dot(q,vec2(-63.8,29.4))+t*2.56;
 vec2 va=vec2(.877,.480),vb=vec2(-.467,.884),vc=vec2(.874,-.485),vd=vec2(.273,.962),ve=vec2(-.908,.418);
 float ga=.45*cos(a),gb=.37*cos(b),gc=.25*cos(c),gd=.16*cos(d),ge=.105*cos(e);
 vec2 n=va*ga+vb*gb+vc*gc+vd*gd+ve*ge;
 // Los cruces y concentraciones de luz provienen de la curvatura local
 // de las olas (aproximación del jacobiano de la refracción), no de trazos.
 float ha=.54*sin(a),hb=.57*sin(b),hc=.60*sin(c),hd=.43*sin(d),he=.34*sin(e);
 float hxx=ha*va.x*va.x+hb*vb.x*vb.x+hc*vc.x*vc.x+hd*vd.x*vd.x+he*ve.x*ve.x;
 float hyy=ha*va.y*va.y+hb*vb.y*vb.y+hc*vc.y*vc.y+hd*vd.y*vd.y+he*ve.y*ve.y;
 float hxy=ha*va.x*va.y+hb*vb.x*vb.y+hc*vc.x*vc.y+hd*vd.x*vd.y+he*ve.x*ve.y;
 float jacobian=(1.-hxx*1.20)*(1.-hyy*1.20)-hxy*hxy*1.44;
 float focus=1./(.38+abs(jacobian));
 float caustic=smoothstep(.76,2.45,focus);
 float capPhase=dot(q,vec2(113.,-74.))+t*3.15+sin(c)*.8;
 float capillary=sin(capPhase);
 float capPhase2=dot(q,vec2(-82.,-106.))-t*2.7+sin(d)*.72;
 float capillary2=sin(capPhase2);
 n+=vec2(.79,-.52)*.065*capillary+vec2(-.61,-.79)*.052*capillary2;
 // Capilares finas: micropliegues con contraste suave, modulados por las
 // ondas grandes. Se mueven a velocidades distintas y no forman una trama fija.
 float fineFocus=smoothstep(.06,.92,.52+.29*cos(capPhase)+.22*cos(capPhase2+.54*sin(e)));
 caustic=caustic*(.68+.32*fineFocus)+.13*fineFocus*(1.-caustic);
 float ringLight=0.;
 for(int i=0;i<6;i++){
  vec4 r=uRipples[i];
  if(r.w>0.){
   vec2 delta=(uv-r.xy)*ratio;
   float dist=length(delta),rad=.003+r.z*.205,z=(dist-rad)/(.024+r.z*.019);
   if(abs(z)<2.8){float env=exp(-z*z)*exp(-r.z*1.38)*r.w;
    float az=atan(delta.y,delta.x),phase=(dist-rad)*216.-r.z*2.4+.68*sin(az*5.+r.z*2.);
    float wave=cos(phase);
    n+=delta/(dist+.002)*env*wave*1.72;ringLight+=env*(.012+.105*pow(max(0.,wave),2.));}
  }
 }
 // Olas en V, originadas en los koi próximos a cada foco. Afectan a
 // la refracción, la reflexión y el relieve aparente del agua.
 float wakeLight=0.;
 {
  for(int i=0;i<4;i++){
   vec4 fish=uLampWake[i];
   if(fish.w>.001){
    vec2 delta=(uv-fish.xy)*ratio;
    if(dot(delta,delta)<.09){
     vec2 heading=vec2(cos(fish.z),sin(fish.z)),side=vec2(-heading.y,heading.x);
     float along=dot(delta,heading),cross=dot(delta,side),aft=max(0.,-along);
     float envelope=(1.-smoothstep(.012,.17,aft))*smoothstep(-.035,.015,-along)*(1.-smoothstep(.018,.096,abs(cross)))*fish.w;
     float wave=sin((abs(cross)-aft*.32)*143.+t*2.15+sin(aft*39.+t*1.2)*.72);
     float broken=.48+.52*smoothstep(-.25,.85,sin(aft*57.+cross*21.+t*.7));
     float crest=pow(max(0.,wave),3.)*broken;
     n+=side*sign(cross)*wave*envelope*.29;
     wakeLight+=envelope*crest;
    }
   }
  }
 }
 vec2 displacement=n*.016*water/ratio;
 // El fondo y el reflejo de los árboles se desplazan de forma diferente;
 // esta separación simula la profundidad y evita el aspecto de humo luminoso.
 vec3 bg=texture2D(uPhoto,clamp(src+displacement*uCover,.001,.999)).rgb;
 vec3 reflectedPhoto=texture2D(uPhoto,clamp(src-n*.030*uCover/ratio,.001,.999)).rgb;
 float fresnel=.10+.18*clamp(length(n),0.,1.);
 bg=mix(bg,reflectedPhoto,fresnel*water);
 float ca=caustic;
 float diffuseCa=pow(ca,.8);
 float shimmer=.018*diffuseCa+.043*ca*ca;
 float sky=clamp(dot(bg,vec3(.28,.50,.22))*2.30,0.,.6);
 vec3 normal=normalize(vec3(-n*.70,1.));
 float spec=pow(max(0.,dot(normal,vec3(-.247,-.181,.951))),36.)*(.024+.055*sky);
 // Cambio real de iluminación sobre textura, reflejos y relieve del agua.
 float lum=dot(bg,vec3(.299,.587,.114));
 bg=mix(vec3(lum),bg,1.24);
 bg=max(bg,vec3(0.));
 vec3 color=bg*pondAmbient()+pondLift()*(.48+.52*water);
 float dawn=1.-smoothstep(.0,.88,length((uv-vec2(.14,.08))*vec2(1.,.74)));
 float sunset=1.-smoothstep(.0,.84,length((uv-vec2(.93,.18))*vec2(1.,.72)));
 color+=uLight.x*vec3(.20,.13,.055)*dawn*(.33+.67*water);
 color+=uLight.z*vec3(.29,.115,.021)*sunset*(.38+.62*water);
 color+=uLight.y*vec3(.025,.065,.061)*water*(.5+.5*max(0.,normal.z));
 vec3 reflected=vec3(.55,.84,.77)+uLight.x*vec3(.28,.11,-.13)+uLight.y*vec3(.14,.15,.18)+uLight.z*vec3(.53,-.12,-.39)+uLight.w*vec3(-.34,-.29,-.17);
 float causticGain=1.+uLight.y*.62+uLight.x*.10+uLight.z*.24-uLight.w*.52;
 color*=1.-water*.048*(1.-fineFocus)*(.35+.65*length(n));
 color+=reflected*(shimmer*causticGain+ringLight+spec+.011*wakeLight)*water;
 // Haz sumergido cálido y turquesa: el agua lo dispersa, la textura
 // de las piedras permanece visible, y las ondas dibujan la luz encima.
 if(uLight.w>.001){
  vec3 lamps=pondLamps(uv+displacement*.62);
  float detail=ca*ca*(.64+.36*capillary);
  // Rizos luminosos definidos por las mismas normales que refractan la foto.
  float glint=.32+.07*cos(a+b*.32)+.38*diffuseCa+.16*detail+.12*max(0.,normal.z);
  color+=lamps*water*(.70*glint+bg*.86+.13*wakeLight+ringLight*.48);
  vec2 fixtureUV=uv+displacement*.23;
  color=pondFixture(color,fixtureUV,vec2(.19,.68),vec3(1.,.85,.64),water);
  color=pondFixture(color,fixtureUV,vec2(.74,.28),vec3(.66,.89,.95),water);
  color=pondFixture(color,fixtureUV,vec2(.65,.82),vec3(1.,.82,.59),water);
 }
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
`;
const pondFishVertex=`
attribute vec2 aPosition,aUV,aBody;
attribute float aDepth;
varying vec2 vUV,vScreen,vBody;
varying float vDepth;
void main(){
 gl_Position=vec4(aPosition,0.,1.);
 vScreen=vec2(aPosition.x*.5+.5,.5-aPosition.y*.5);
 vUV=aUV;vDepth=aDepth;vBody=aBody;
}
`;
const pondFishFragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uSprite,uPhoto;
uniform vec2 uCover;
uniform float uTime;
${pondLightingGLSL}
varying vec2 vUV,vScreen,vBody;
varying float vDepth;
float bank(vec2 uv,vec2 center,vec2 radius){return 1.-smoothstep(.68,1.12,length((uv-center)/radius));}
void main(){
 vec4 fish=texture2D(uSprite,vUV);
 vec2 src=.5+(vScreen-.5)*uCover;
 float solid=max(max(bank(src,vec2(.035,.025),vec2(.27,.34)),bank(src,vec2(.985,.99),vec2(.30,.38))),bank(src,vec2(.98,.56),vec2(.09,.14)));
 vec3 water=texture2D(uPhoto,clamp(src,.001,.999)).rgb;
 float reflection=.055+.10*clamp(dot(water,vec3(.28,.5,.22))*2.3,0.,1.);
 // Direct lighting is evaluated for each fragment of the fish, not its center.
 // The light first catches the leading side, then spreads over scales and fins.
 vec2 waterWave=vec2(sin(vScreen.y*48.+uTime*1.5),cos(vScreen.x*42.-uTime*1.3))*.004;
 vec3 lamp=pondLamps(vScreen+waterWave);
 float energy=dot(lamp,vec3(.30,.55,.15)),lit=smoothstep(.025,.57,energy);
 float opacity=(1.-solid)*mix((.96-.42*vDepth)*(1.-reflection),.93,lit*.60);
 float light=.96+.035*sin(vScreen.x*41.+vScreen.y*23.+uTime*.9);
 vec3 albedo=fish.rgb/max(fish.a,.001);
 float pigment=dot(albedo,vec3(.299,.587,.114));
 albedo=clamp(mix(vec3(pigment),albedo,1.13),0.,1.);
 float side=pow(abs(vBody.y*2.-1.),1.35);
 // Escamas superpuestas a lo largo del lomo, solidarias a la malla deformable.
 // El relieve solo modula la luz; no pinta una cuadrícula sobre la fotografía.
 float bodyMask=smoothstep(.22,.38,vBody.x)*(1.-smoothstep(.78,.93,vBody.x))*(1.-smoothstep(.15,.34,abs(vBody.y-.5)));
 vec2 cell=vBody*vec2(37.,13.);
 cell.x+=mod(floor(cell.y),2.)*.5;
 vec2 local=fract(cell)-.5;
 float rim=1.-smoothstep(.025,.14,abs(local.x+.16-.95*local.y*local.y));
 vec2 texel=vec2(1.5/1536.,1.5/1024.);
 vec4 texX=texture2D(uSprite,vUV+vec2(texel.x,0.)),texY=texture2D(uSprite,vUV+vec2(0.,texel.y));
 vec3 luma=vec3(.30,.56,.14);
 float textureRelief=dot(texX.rgb/max(texX.a,.01)-albedo,luma)+.65*dot(texY.rgb/max(texY.a,.01)-albedo,luma);
 float ripple=.5+.5*sin(vScreen.x*61.+vScreen.y*39.+uTime*1.20+sin(vScreen.y*31.-uTime*.72)*.48);
 float facets=(.30+.70*ripple)*rim*bodyMask;
 float micro=clamp(textureRelief*1.8,-.14,.19)*bodyMask;
 float fin=side*(.35+.65*(1.-fish.a));
 vec3 ambient=mix(albedo*vec3(.96,1.,.97)*light,vec3(.035,.21,.17),.045+.19*vDepth)*pondAmbient()+pondLift()*.40;
 vec3 direct=albedo*lamp*(1.04+.41*vDepth)*(1.+micro+.09*facets)+lamp*(.030+.135*facets+.085*fin);
 vec3 exposed=ambient+direct;
 // Gentle rolloff preserves the koi's orange and white markings in the beam.
 exposed=mix(exposed,exposed/(1.+exposed*.78),uLight.w);
 vec3 tinted=clamp(exposed,0.,1.)*fish.a;
 gl_FragColor=vec4(tinted*opacity,fish.a*opacity);
}
`;
// Sombra de la silueta articulada de cada koi, proyectada en sentido contrario
// a la lámpara cercana. La distancia al fondo controla desplazamiento y penumbra.
const pondShadowVertex=`
precision highp float;
attribute vec2 aPosition,aUV;
attribute float aDepth;
${pondLightingGLSL}
varying mediump vec2 vUV,vScreen;
varying mediump float vDepth,vStrength;
void main(){
 vec2 uv=vec2(aPosition.x*.5+.5,.5-aPosition.y*.5);
 vec2 metric=vec2(clamp(uAspect,.72,2.1),1.);
 vec2 d1=(uv-vec2(.19,.68))*metric,d2=(uv-vec2(.74,.28))*metric,d3=(uv-vec2(.65,.82))*metric;
 float w1=pondLightPool(uv,vec2(.19,.68),.43),w2=pondLightPool(uv,vec2(.74,.28),.40),w3=pondLightPool(uv,vec2(.65,.82),.37);
 float w=w1+w2+w3;
 vec2 away=(d1*w1+d2*w2+d3*w3)/max(w,.001);
 float height=1.-aDepth;
 float lamp=smoothstep(.025,.43,w)*uLight.w;
 vec2 move=away/metric*(.12+.37*height)*lamp+vec2(.013/metric.x,.018)*height;
 // Compresión variable: la silueta se estira levemente en el haz y la penumbra se ensancha.
 vec2 projected=uv+move;
 gl_Position=vec4(projected.x*2.-1.,1.-projected.y*2.,0.,1.);
 vUV=aUV;vScreen=projected;vDepth=aDepth;
 vStrength=(.10+.46*lamp)*(.68+.32*aDepth);
}
`;
const pondShadowFragment=`
precision mediump float;
uniform sampler2D uSprite;
uniform vec2 uCover;
varying mediump vec2 vUV,vScreen;
varying mediump float vDepth,vStrength;
float bank(vec2 uv,vec2 center,vec2 radius){return 1.-smoothstep(.68,1.12,length((uv-center)/radius));}
void main(){
 vec2 src=.5+(vScreen-.5)*uCover;
 float solid=max(max(bank(src,vec2(.035,.025),vec2(.27,.34)),bank(src,vec2(.985,.99),vec2(.30,.38))),bank(src,vec2(.98,.56),vec2(.09,.14)));
 vec2 blur=vec2(.006,.008)*(1.+(1.-vDepth)*1.35);
 float a=texture2D(uSprite,vUV).a*.24;
 a+=.12*(texture2D(uSprite,vUV+vec2(blur.x,0.)).a+texture2D(uSprite,vUV-vec2(blur.x,0.)).a+texture2D(uSprite,vUV+vec2(0.,blur.y)).a+texture2D(uSprite,vUV-vec2(0.,blur.y)).a);
 a+=.07*(texture2D(uSprite,vUV+blur).a+texture2D(uSprite,vUV-blur).a+texture2D(uSprite,vUV+vec2(blur.x,-blur.y)).a+texture2D(uSprite,vUV+vec2(-blur.x,blur.y)).a);
 a=pow(a,.93)*vStrength*(1.-solid);
 gl_FragColor=vec4(vec3(.015,.046,.048)*a,a);
}
`;
const pondCopyVertex=`
attribute vec2 aPosition;
varying vec2 vSample;
void main(){gl_Position=vec4(aPosition,0.,1.);vSample=(aPosition+1.)*.5;}
`;
const pondCopyFragment=`
precision mediump float;
uniform sampler2D uWater;
varying vec2 vSample;
void main(){gl_FragColor=texture2D(uWater,vSample);}
`;
function pondMakeGPU(canvas){
 let gpu,gl;
 try{
  gpu=document.createElement('canvas');gpu.className=canvas.className+' pond-gpu-surface';gpu.setAttribute('aria-hidden','true');
  gl=gpu.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)return{failed:true};
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const link=(vsSource,fsSource)=>{
   const vs=shader(gl.VERTEX_SHADER,vsSource),fs=shader(gl.FRAGMENT_SHADER,fsSource),p=gl.createProgram();
   gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
   gl.deleteShader(vs);gl.deleteShader(fs);return p;
  };
  const program=link(pondVertex,pondFragment),fishProgram=link(pondFishVertex,pondFishFragment),shadowProgram=link(pondShadowVertex,pondShadowFragment),copyProgram=link(pondCopyVertex,pondCopyFragment);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const fishBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fishBuffer);
  const fishVertices=new Float32Array(pondFish.length*38*6*7);gl.bufferData(gl.ARRAY_BUFFER,fishVertices.byteLength,gl.DYNAMIC_DRAW);
  const loc={},floc={},sloc={};for(const n of ['uPhoto','uResolution','uCover','uTime','uRipples[0]','uLight','uAspect','uLampWake[0]'])loc[n]=gl.getUniformLocation(program,n);
  for(const n of ['uPhoto','uSprite','uCover','uTime','uLight','uAspect'])floc[n]=gl.getUniformLocation(fishProgram,n);
  for(const n of ['uSprite','uCover','uLight','uAspect'])sloc[n]=gl.getUniformLocation(shadowProgram,n);
  const pos=gl.getAttribLocation(program,'aPosition'),fp=gl.getAttribLocation(fishProgram,'aPosition'),fu=gl.getAttribLocation(fishProgram,'aUV'),fd=gl.getAttribLocation(fishProgram,'aDepth'),fb=gl.getAttribLocation(fishProgram,'aBody'),cp=gl.getAttribLocation(copyProgram,'aPosition'),sp=gl.getAttribLocation(shadowProgram,'aPosition'),su=gl.getAttribLocation(shadowProgram,'aUV'),sd=gl.getAttribLocation(shadowProgram,'aDepth');
  const tex=(unit,source)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,x);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);return x};
  const photo=tex(0,pondPhoto),sprite=tex(1,pondSprite);gl.useProgram(program);gl.uniform1i(loc.uPhoto,0);gl.useProgram(fishProgram);gl.uniform1i(floc.uPhoto,0);gl.uniform1i(floc.uSprite,1);gl.useProgram(shadowProgram);gl.uniform1i(sloc.uSprite,1);
  const waterTexture=gl.createTexture(),waterFBO=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,waterTexture);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  gl.useProgram(copyProgram);gl.uniform1i(gl.getUniformLocation(copyProgram,'uWater'),2);
  const surface={canvas:gpu,source:canvas,gl,program,fishProgram,shadowProgram,copyProgram,buffer,fishBuffer,fishVertices,loc,floc,sloc,pos,fp,fu,fd,fb,cp,sp,su,sd,photo,sprite,waterTexture,waterFBO,waterW:0,waterH:0,lastWater:-100,ripples:new Float32Array(24),lampWake:new Float32Array(16),failed:false};
  gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();if(pondSurface===surface){pondDetachGPU();pondSurface={failed:true};if(!pondFrame)pondDraw(pondElapsed,0)}});
  canvas.after(gpu);return surface;
 }catch(e){gpu?.remove();if(gl){try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}return{failed:true}}
}
function pondDetachGPU(){
 const surface=pondSurface;pondSurface=null;
 if(!surface||surface.failed)return;
 surface.source.style.visibility='';
 try{const g=surface.gl;g.deleteTexture(surface.photo);g.deleteTexture(surface.sprite);g.deleteBuffer(surface.buffer);g.deleteBuffer(surface.fishBuffer);g.deleteProgram(surface.program);g.deleteProgram(surface.fishProgram);g.deleteProgram(surface.shadowProgram);g.deleteProgram(surface.copyProgram);g.deleteFramebuffer(surface.waterFBO);g.deleteTexture(surface.waterTexture);g.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 surface.canvas.remove();
}
const pondMeshRows=new Float32Array(38*14);
function pondFishMesh(vertices,w,h,scale,t){
 let offset=0;
 const pw=pondSprite.naturalWidth||pondSprite.width,ph=pondSprite.naturalHeight||pondSprite.height,rows=pondMeshRows;
 const sorted=pondWorld.agents.slice(0,pondWorld.count).sort((a,b)=>b.depthNow-a.depthNow);
 for(const f of sorted){
  const L=pondLength(f,scale),[sx,sy,sw,sh]=pondSpriteBoxes[f.kind],H=L*sh/sw;
  const slices=Math.round(clamp(L/6,17,34)),points=pondSpine(f,L,slices),co=Math.cos(f.heading),si=Math.sin(f.heading);
  for(let j=0;j<=slices;j++){
   const p=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(slices,j+1)],angle=Math.atan2(b.y-a.y,b.x-a.x),u=j/slices;
   const [left,right]=pondFinPose(f,u);
   const xx=f.x+p.x*co-p.y*si,yy=f.y+p.x*si+p.y*co,normal=angle+f.heading,dx=-Math.sin(normal)*H*.5,dy=Math.cos(normal)*H*.5,k=j*14;
   rows[k]=(xx-dx*left)/w*2-1;rows[k+1]=1-(yy-dy*left)/h*2;rows[k+2]=(sx+u*sw)/pw;rows[k+3]=sy/ph;rows[k+4]=f.depthNow;rows[k+5]=u;rows[k+6]=0;
   rows[k+7]=(xx+dx*right)/w*2-1;rows[k+8]=1-(yy+dy*right)/h*2;rows[k+9]=rows[k+2];rows[k+10]=(sy+sh)/ph;rows[k+11]=f.depthNow;rows[k+12]=u;rows[k+13]=1;
  }
  for(let j=0;j<slices;j++){
   const k=j*14;
   // Los índices de los dos triángulos de cada sección mantienen la textura continua.
   for(let v=0;v<6;v++){
    const start=k+(v===0?0:v===1||v===4?7:v===2||v===3?14:21);
    for(let n=0;n<7;n++)vertices[offset++]=rows[start+n];
   }
  }
 }
 return offset;
}
function pondRenderGPU(s,w,h,t,cw,ch,scale,lighting,force=false){
 const {gl,canvas,source,loc,floc,ripples}=s;
 try{
  if(gl.isContextLost())return false;
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  const aspect=w/h,photoAspect=pondPhoto.naturalWidth/pondPhoto.naturalHeight,cx=Math.min(1,aspect/photoAspect),cy=Math.min(1,photoAspect/aspect);
  // En equipos fluidos el agua acompaña a los peces a la cadencia de pantalla.
  // Un buffer más pequeño y frecuencia adaptable mantienen el presupuesto gráfico.
  const waterBudget=385000*Math.pow(pondWorld.quality||1,1.4),waterScale=Math.min(1,Math.sqrt(waterBudget/(cw*ch))),ww=Math.max(1,Math.round(cw*waterScale)),wh=Math.max(1,Math.round(ch*waterScale));
  const resized=s.waterW!==ww||s.waterH!==wh;
  if(resized){
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,s.waterTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,ww,wh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,s.waterFBO);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.waterTexture,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return false}
   s.waterW=ww;s.waterH=wh;
  }
  const quad=(position)=>{
   for(const i of new Set([s.pos,s.cp,s.fp,s.fu,s.fd,s.fb,s.sp,s.su,s.sd]))if(i>=0&&i!==position)gl.disableVertexAttribArray(i);
   gl.bindBuffer(gl.ARRAY_BUFFER,s.buffer);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  };
  gl.disable(gl.BLEND);
  // No se alternan fotogramas de agua y peces: la resolución se ajusta
  // gradualmente cuando el equipo pierde rendimiento, no la cadencia del agua.
  if(force||resized||t!==s.lastWater){
   gl.bindFramebuffer(gl.FRAMEBUFFER,s.waterFBO);gl.viewport(0,0,ww,wh);gl.useProgram(s.program);quad(s.pos);
   gl.uniform4fv(loc.uLight,lighting);gl.uniform1f(loc.uAspect,aspect);gl.uniform2f(loc.uCover,cx,cy);gl.uniform2f(loc.uResolution,ww,wh);gl.uniform1f(loc.uTime,t%86400);ripples.fill(0);
   pondWorld.ripples.slice(-6).forEach((r,i)=>{ripples.set([r.x/w,r.y/h,Math.max(0,t-r.start),r.strength],i*4)});
   gl.uniform4fv(loc['uRipples[0]'],ripples);gl.uniform4fv(loc['uLampWake[0]'],pondSurfaceWakes(s.lampWake,w,h,scale));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);s.lastWater=t;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);
  gl.useProgram(s.copyProgram);quad(s.cp);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const length=pondFishMesh(s.fishVertices,w,h,scale,t);
  gl.bindBuffer(gl.ARRAY_BUFFER,s.fishBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,s.fishVertices.subarray(0,length));
  const meshAttributes=attrs=>{
   const enabled=new Set(attrs.map(a=>a[0]));
   for(const i of new Set([s.pos,s.cp,s.fp,s.fu,s.fd,s.fb,s.sp,s.su,s.sd]))if(i>=0&&!enabled.has(i))gl.disableVertexAttribArray(i);
   for(const [index,size,offset] of attrs)if(index>=0){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,gl.FLOAT,false,28,offset)}
  };
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  // La sombra se dibuja sobre el fondo iluminado, antes del pez y sus flores.
  gl.useProgram(s.shadowProgram);gl.uniform4fv(s.sloc.uLight,lighting);gl.uniform1f(s.sloc.uAspect,aspect);gl.uniform2f(s.sloc.uCover,cx,cy);
  meshAttributes([[s.sp,2,0],[s.su,2,8],[s.sd,1,16]]);gl.drawArrays(gl.TRIANGLES,0,length/7);
  gl.useProgram(s.fishProgram);gl.uniform4fv(floc.uLight,lighting);gl.uniform1f(floc.uAspect,aspect);gl.uniform2f(floc.uCover,cx,cy);gl.uniform1f(floc.uTime,t%86400);
  meshAttributes([[s.fp,2,0],[s.fu,2,8],[s.fd,1,16],[s.fb,2,20]]);gl.drawArrays(gl.TRIANGLES,0,length/7);gl.disable(gl.BLEND);
  if(source.style.visibility!=='hidden')source.style.visibility='hidden';return true;
 }catch{return false}
}
function pondFallbackLamps(ctx,t,w,h,night){
 if(night<.002)return;
 const aspect=Math.max(.72,Math.min(2.1,w/h)),stretch=w/h/aspect;
 ctx.save();ctx.scale(stretch,1);ctx.globalCompositeOperation='screen';
 for(const [x,y,r,kind] of pondLampPositions){
  const drift=1+.055*Math.sin(t*.72+x*7);
  pondSoftLight(ctx,x*w/stretch,y*h,r*h,kind,night*.82*drift);
  const px=x*w/stretch,py=y*h,lens=Math.max(2.5,h*.017);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=night*.86;
  ctx.fillStyle='#173234';ctx.beginPath();ctx.ellipse(px,py,lens*1.85,lens*1.7,0,0,pondTau);ctx.fill();
  const rim=ctx.createLinearGradient(px-lens,py-lens,px+lens,py+lens);rim.addColorStop(0,'#687673');rim.addColorStop(.5,'#354a4b');rim.addColorStop(1,'#1c3032');
  ctx.fillStyle=rim;ctx.beginPath();ctx.ellipse(px,py,lens*1.65,lens*1.54,0,0,pondTau);ctx.fill();
  ctx.fillStyle='#142b2e';ctx.beginPath();ctx.ellipse(px,py,lens*1.27,lens*1.18,0,0,pondTau);ctx.fill();
  const g=ctx.createRadialGradient(px-lens*.22,py-lens*.27,0,px,py,lens);
  g.addColorStop(0,kind==='lampAqua'?'#b2dbe4':'#e5c6a0');g.addColorStop(.5,kind==='lampAqua'?'#9bc9d3':'#cfae80');g.addColorStop(1,kind==='lampAqua'?'#5c9db1':'#ac8054');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,lens,0,pondTau);ctx.fill();
  ctx.globalAlpha=1;ctx.globalCompositeOperation='screen';
 }
 ctx.restore();
}
function pondDraw(t,dt=0){
 const canvas=pondCanvas;if(!canvas?.isConnected)return;
 const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;if(!w||!h)return;
 const root=canvas.parentElement,lighting=pondLightFrame(root);
 const scale=pondWorldSize(w,h);
 for(let k=0,steps=Math.max(1,Math.ceil(dt/.018));k<steps;k++)pondStep(t-dt+(k+1)*dt/steps,dt/steps,w,h,scale);
 pondWorld.ripples=pondWorld.ripples.filter(r=>t-r.start<2.7);
 if(!pondSurface&&pondPhotoReady&&pondSpriteReady)pondSurface=pondMakeGPU(canvas);
 // La escena se dibuja con presupuesto de pixeles acotado y una resolución adaptable.
 // La interfaz y el texto nunca pierden resolución.
 const quality=pondWorld.quality||1,budget=w<650?470000:850000;
 const dpi=Math.min(window.devicePixelRatio||1,1.2,Math.sqrt(budget/(w*h)))*quality,cw=Math.max(1,Math.round(w*dpi)),ch=Math.max(1,Math.round(h*dpi));
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 if(pondSurface&&!pondSurface.failed){
  // El camino GPU no dibuja ni sube a la GPU un canvas 2D de pantalla completa.
  if(pondRenderGPU(pondSurface,w,h,t,cw,ch,scale,lighting,dt===0)){if(root.dataset.pondEngine!=='gpu')root.dataset.pondEngine='gpu';pondPlantsDraw(canvas,t,w,h,dt===0,true,scale,lighting);return}
  pondDetachGPU();pondSurface={failed:true};
 }
 if(root.dataset.pondEngine!=='2d')root.dataset.pondEngine='2d';
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.setTransform(cw/w,0,0,ch/h,0,0);ctx.clearRect(0,0,w,h);
 // La foto de fondo ya existe en CSS: basta un brillo móvil en el modo liviano.
 pondFallbackLamps(ctx,t,w,h,lighting[3]);pondFallbackShadows(ctx,w,h,scale,lighting[3]);pondDrawFishLayer(ctx,t,w,h,scale,lighting);pondDrawWaterDetails(ctx,t,w,h,scale);
 pondFallbackSurface(ctx,t,w,h);pondDrawLampReflections(ctx,t,w,h,scale,lighting[3]);pondPlantsDraw(canvas,t,w,h,dt===0,false,scale);
}
function pondStop(){
 if(pondFrame)cancelAnimationFrame(pondFrame);pondFrame=0;
 if(pondObserver){pondObserver.disconnect();pondObserver=null}
 if(pondCanvas)pondWorld.elapsed=pondElapsed;
 pondDetachGPU();if(pondPlantCanvas)pondPlantCanvas.remove();pondPlantCanvas=null;pondCanvas=null;pondLast=0;pondTap=null;pondPlantLast=-100;
}
function pondLoop(now){
 pondFrame=0;
 if(!pondCanvas?.isConnected||document.hidden||(view==='pomodoro'&&!pomoPrefs().animatePond)||!motionEnabled()){pondLast=0;return}
 const raw=pondLast?(now-pondLast)/1000:0,dt=clamp(raw,0,.10);pondLast=now;
 if(!canvasInViewport(pondCanvas)){pondFrame=requestAnimationFrame(pondLoop);return}
 // Actúa ante el primer descenso sostenido (p. ej. de 60 a 45 fps), no después
 // de varios segundos de imágenes lentas. Histéresis para evitar reescalar en bucle.
 if(raw>0&&raw<.25){
  pondWorld.average=pondMix(pondWorld.average||.0167,raw,.10);
  if(pondWorld.average>.0208){
   pondWorld.fastTicks=0;pondWorld.slowTicks=(pondWorld.slowTicks||0)+1;
   if(pondWorld.slowTicks>8&&now-(pondWorld.lastQualityChange||0)>550){
    pondWorld.quality=Math.max(.58,(pondWorld.quality||1)*.86);pondWorld.slowTicks=0;pondWorld.lastQualityChange=now;
   }
  }else{
   pondWorld.slowTicks=0;
   if(pondWorld.average<.0175&&(pondWorld.quality||1)<1){
    pondWorld.fastTicks=(pondWorld.fastTicks||0)+1;
    if(pondWorld.fastTicks>160&&now-(pondWorld.lastQualityChange||0)>4500){pondWorld.quality=Math.min(1,pondWorld.quality*1.035);pondWorld.fastTicks=0;pondWorld.lastQualityChange=now}
   }else pondWorld.fastTicks=0;
  }
 }
 pondElapsed+=dt;pondDraw(pondElapsed,dt);pondFrame=requestAnimationFrame(pondLoop);
}
// Escenas compartidas entre Hoy y Pomodoro; sus preferencias se guardan por separado.
let ambientCanvas=null,ambientKind='',ambientEnabled=false,ambientFrame=0,ambientLast=0,ambientTime=0,ambientObserver=null;
const sceneSeeds=Array.from({length:150},(_,i)=>({
 x:((i*137.508+17)%360)/360,y:((i*97.13+41)%360)/360,
 phase:i*2.39996,scale:.35+((i*61)%97)/97,speed:.5+((i*37)%83)/83
}));
// Cada escena tiene movimiento continuo, con tiempo real entre cuadros y capas de profundidad.
function ambientDraw(t){
 const canvas=ambientCanvas;if(!canvas?.isConnected)return;
 const r=canvas.getBoundingClientRect(),w=r.width,h=r.height;if(!w||!h)return;
 const dpi=Math.min(window.devicePixelRatio||1,w*h>850000?1.15:1.5),cw=Math.round(w*dpi),ch=Math.round(h*dpi);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
 const short=Math.min(w,h),compact=h<300;
 if(ambientKind==='aurora'){
  // Cortinas verticales translúcidas: pliegues que ondulan lentamente, no líneas rígidas.
  ctx.globalCompositeOperation='screen';
  for(let j=0;j<3;j++){
   const phase=t*.094+j*1.62,top=h*(.015+j*.055),depth=h*(.20+j*.045),base=h*(.18+j*.09);
   const y=u=>base+h*(.045*Math.sin(u*8+phase)+.028*Math.sin(u*18-phase*.65)+.014*Math.sin(u*32+phase*.4));
   const g=ctx.createLinearGradient(0,top,0,base+depth);
   g.addColorStop(0,'rgba(79,171,195,0)');g.addColorStop(.28,'rgba(96,195,183,.035)');
   g.addColorStop(.58,'rgba(91,225,162,.17)');g.addColorStop(.80,'rgba(136,238,187,.045)');g.addColorStop(1,'rgba(135,237,192,0)');
   ctx.fillStyle=g;ctx.beginPath();
   for(let i=0;i<=40;i++){const u=i/40,x=u*w,v=y(u)-depth*.76;if(i===0)ctx.moveTo(x,v);else ctx.lineTo(x,v)}
   for(let i=40;i>=0;i--){const u=i/40;ctx.lineTo(u*w,y(u)+depth*.16)}
   ctx.closePath();ctx.fill();
   const strands=compact?36:70;
   const strandGradient=ctx.createLinearGradient(0,top,0,base+depth*.30);
   strandGradient.addColorStop(0,'rgba(110,211,196,0)');strandGradient.addColorStop(.55,'rgba(105,223,177,.11)');strandGradient.addColorStop(1,'rgba(145,242,196,0)');
   ctx.strokeStyle=strandGradient;ctx.lineCap='round';
   for(let i=0;i<strands;i++){
    const u=(i+.5)/strands,variation=.5+.5*Math.sin(i*.77+phase*.8);
    const x=u*w+Math.sin(i*.4+phase)*short*.013,yy=y(u);
    ctx.globalAlpha=.35+variation*.50;ctx.lineWidth=.5+variation*1.4;
    ctx.beginPath();ctx.moveTo(x,yy-depth*(.48+variation*.28));ctx.quadraticCurveTo(x+Math.sin(i*.33+phase)*short*.015,yy-depth*.15,x+short*.01,yy+depth*.06);ctx.stroke();
   }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  // Pocas estrellas del primer plano; las demás pertenecen a la fotografía.
  for(let i=0;i<(compact?12:27);i++){
   const f=sceneSeeds[i],pulse=.06+.22*(.5+.5*Math.sin(t*f.speed*.40+f.phase));
   ctx.fillStyle='rgba(228,241,248,'+pulse+')';ctx.beginPath();ctx.arc(f.x*w,f.y*h*.48,Math.max(.35,Math.min(1.05,f.scale*.65)),0,Math.PI*2);ctx.fill();
  }
 }else if(ambientKind==='forest'){
  // Niebla de tres profundidades que se desplaza lentamente, sin saltos ni bordes visibles.
  for(let i=0;i<3;i++){
   const f=sceneSeeds[i+20],x=w*(.25+i*.25+.12*Math.sin(t*.022+f.phase)),y=h*(.38+i*.18+.03*Math.sin(t*.035+f.phase));
   const radius=Math.max(w,h)*(.39+i*.10),g=ctx.createRadialGradient(x,y,0,x,y,radius);
   g.addColorStop(0,'rgba(181,212,203,'+(.055+.018*Math.sin(t*.11+f.phase))+')');g.addColorStop(.40,'rgba(176,207,204,.027)');g.addColorStop(1,'rgba(176,207,204,0)');
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  const count=compact?65:135,wind=.10+.07*Math.sin(t*.16);
  for(let i=0;i<count;i++){
   const f=sceneSeeds[i],depth=(i%3+1)/3,v=(140+f.speed*170)*depth,travel=h+70,phase=(f.y*travel+t*v)%travel;
   const x=((f.x*(w+90)+t*v*.13)%(w+90))-45,y=phase-35;
   const fade=Math.min(1,phase/20,(travel-phase)/20),l=(7+f.scale*19)*depth;
   ctx.strokeStyle='rgba(192,220,215,'+(.029+depth*.083)*fade+')';ctx.lineWidth=.35+depth*.65;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-l*wind,y-l);ctx.stroke();
  }
 }else if(ambientKind==='cosmos'){
  // Las estrellas conservan su posición: solo fluctúa levemente la luz.
  for(let i=0;i<(compact?34:76);i++){
   const f=sceneSeeds[i],x=f.x*w,y=f.y*h;
   const luminosity=.05+.27*Math.pow(.5+.5*Math.sin(f.phase+t*f.speed*.32),2);
   const radius=Math.max(.35,Math.min(1.35,f.scale*.70));
   ctx.fillStyle='rgba(219,232,255,'+luminosity+')';ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
   if(i%17===0){
    const halo=ctx.createRadialGradient(x,y,0,x,y,4.5);halo.addColorStop(0,'rgba(198,221,255,'+(luminosity*.25)+')');halo.addColorStop(1,'rgba(198,221,255,0)');
    ctx.fillStyle=halo;ctx.fillRect(x-5,y-5,10,10);
   }
  }
  // Una estrella fugaz breve y ocasional, con cola disipándose.
  const phase=(t+12)%37;
  if(phase<1.35){
   const f=sceneSeeds[Math.floor((t+12)/37)%sceneSeeds.length],u=phase/1.35,x=w*(.13+u*.70),y=h*(.12+f.y*.28+u*.27),l=short*.19;
   const grad=ctx.createLinearGradient(x-l,y-l*.38,x,y);grad.addColorStop(0,'rgba(219,232,255,0)');grad.addColorStop(.7,'rgba(219,232,255,'+(.15*Math.sin(u*Math.PI))+')');grad.addColorStop(1,'rgba(240,248,255,'+(.70*Math.sin(u*Math.PI))+')');
   ctx.strokeStyle=grad;ctx.lineWidth=.85;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-l,y-l*.38);ctx.lineTo(x,y);ctx.stroke();
  }
 }
}
function canvasInViewport(canvas){
 const r=canvas.getBoundingClientRect(),vh=window.innerHeight||document.documentElement.clientHeight||Infinity;
 return r.bottom===undefined||r.top<vh&&r.bottom>0;
}
function ambientStop(){
 if(ambientFrame)cancelAnimationFrame(ambientFrame);ambientFrame=0;
 if(ambientObserver){ambientObserver.disconnect();ambientObserver=null}
 ambientCanvas=null;ambientLast=0;ambientKind='';ambientEnabled=false;
}
function ambientLoop(now){
 ambientFrame=0;if(!ambientCanvas?.isConnected||document.hidden||!ambientEnabled||!motionEnabled()){ambientLast=0;return}
 const dt=ambientLast?clamp((now-ambientLast)/1000,0,.08):0;ambientLast=now;
 if(canvasInViewport(ambientCanvas)){ambientTime+=dt;ambientDraw(ambientTime)}
 ambientFrame=requestAnimationFrame(ambientLoop);
}
function ambientMount(canvas,kind,enabled){
 if(!canvas||kind==='plain'){ambientStop();return}
 if(canvas!==ambientCanvas||kind!==ambientKind){
  ambientStop();ambientCanvas=canvas;ambientKind=kind;ambientTime=0;ambientDraw(ambientTime);
  if(typeof ResizeObserver==='function'){ambientObserver=new ResizeObserver(()=>{if(!ambientFrame)ambientDraw(ambientTime)});ambientObserver.observe(canvas)}
 }
 ambientEnabled=enabled;
 if(document.hidden||!enabled||!motionEnabled()){
  if(ambientFrame)cancelAnimationFrame(ambientFrame);ambientFrame=0;ambientLast=0;ambientDraw(ambientTime);
 }else if(!ambientFrame){ambientLast=0;ambientFrame=requestAnimationFrame(ambientLoop)}
}
function pomoSceneMount(){
 const scene=$('#pomo-scene'),hero=$('#today-hero'),container=scene||hero;
 const canvas=scene?$('#pomo-pond-canvas'):hero?$('#today-hero-canvas'):null;
 if(!container||!canvas){pondStop();ambientStop();heroAutoStop();return}
 const kind=scene?pomoPrefs().scene:heroSceneKind(st.settings);
 const enabled=scene?pomoPrefs().animatePond:true;
 container.dataset.scene=kind;container.dataset.animate=enabled&&motionEnabled()&&!document.hidden?"true":"false";
 if(scene){
  pomoApplySceneMode();
  scene.style.setProperty('--pomo-header-height',desktopHeaderReservedHeight()+'px');
 }
 if(kind==='auto'){pondStop();ambientStop();heroAutoMount(hero);return}
 heroAutoStop();
 if(kind!=='pond'){pondStop();ambientMount(canvas,kind,enabled);return}
 applyPondLight(container,scene?pomoPrefs().pondLight:'auto',chileClock().decimalHour);
 ambientStop();pondLoadSprite();
 if(canvas!==pondCanvas){pondStop();
  const key=scene?'pomodoro':'today';
  pondWorld=pondWorlds.get(key)||{w:0,h:0,agents:[],ripples:[],bubbles:[],nextBubble:0,hover:null};
  pondWorlds.set(key,pondWorld);pondElapsed=pondWorld.elapsed||0;
  pondCanvas=canvas;pondDraw(pondElapsed,0);
  if(typeof ResizeObserver==='function'){pondObserver=new ResizeObserver(()=>{if(!pondFrame)pondDraw(pondElapsed,0)});pondObserver.observe(canvas)}
 }
 if(document.hidden||!enabled||!motionEnabled()){if(pondFrame)cancelAnimationFrame(pondFrame);pondFrame=0;pondLast=0;pondDraw(pondElapsed,0)}
 else if(!pondFrame){pondLast=0;pondFrame=requestAnimationFrame(pondLoop)}
}
function selectPomodoroScene(value){
 const scene=normalizeScene(value,'pond');
 change(s=>{s.settings.pomodoro={...pomoPrefs(),scene}},false);
 const el=$('#pomo-scene-choice');if(el)el.value=scene;
 pomoSceneMount();
}
function selectHeroScene(value){
 const automatic=value==='auto',scene=normalizeScene(value,'aurora');
 change(s=>{s.settings.heroTimeMode=automatic?'lake':'manual';if(!automatic)s.settings.heroScene=scene},false);
 const el=$('#hero-scene-choice');if(el)el.value=automatic?'auto':scene;
 pomoSceneMount();
}

document.addEventListener('visibilitychange',()=>{pomoSceneMount()});
window.addEventListener('resize',()=>{if(heroAutoNode&&!heroAutoObserver)heroSizeAtlas(heroAutoNode)},{passive:true});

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
  root.innerHTML=activitySelectionDock();pomoPositionMini();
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
function ring(p,value,label,mini=false){return '<div class="ring '+(mini?'mini':'')+'" style="--p:'+clamp(p,0,100)+'"><div class="ring-inner"><strong data-percent-key="plan:'+esc(selected)+'">'+esc(value)+'</strong><small>'+esc(label)+'</small></div></div>'}
function card(title,icon,content,span='span4',extra='',action=''){return '<section class="card '+span+' '+extra+'"><div class="card-head"><div><span class="card-icon" aria-hidden="true">'+icon+'</span><h2>'+title+'</h2></div>'+action+'</div>'+content+'</section>'}
function btn(label,action,cls='ghost',ds=''){return '<button type="button" class="'+cls+'" data-action="'+action+'" '+ds+'>'+label+'</button>'}
const nav=[['today','◈','Hoy'],['week','▦','Calendario'],['report','▥','Resumen mensual'],['goals','◎','Metas'],['study','✳','Estudio'],['pomodoro','◷','Pomodoro'],['notes','▤','Notas'],['life','✧','Mi vida'],['settings','⚙','Ajustes']];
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
    return '<article class="habit-calendar-card" data-habit-key="'+esc(h.id+':'+start.slice(0,7))+'"><header class="habit-cal-head"><div><h3>'+esc(h.name)+'</h3><p class="muted">'+done+' de '+due+' días programados</p></div>'+btn('⋯','habit-edit','icon-btn','data-id="'+esc(h.id)+'" aria-label="Editar '+esc(h.name)+'"')+'</header><div class="habit-cal-rate"><strong data-percent-key="'+esc('habit:'+h.id+':'+start.slice(0,7))+'">'+(rate===null?'—':rate+'%')+'</strong><div class="habit-cal-progress" role="progressbar" aria-label="Cumplimiento mensual" aria-valuemin="0" aria-valuemax="100" '+(rate===null?'':'aria-valuenow="'+rate+'"')+'><span style="width:'+(rate??0)+'%"></span></div></div><div class="habit-cal-weekdays" aria-hidden="true">'+weekdayShort.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="habit-cal-grid">'+cells+'</div></article>';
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
  const oldButton=motionEnabled()?[...document.querySelectorAll('[data-action="habit-day-toggle"]')].find(el=>el.dataset.id===id&&el.dataset.date===d):null;
  habitToggleSnapshot=oldButton?{key:id+':'+d,style:captureHabitCell(oldButton)}:null;
  change(s=>{const a=h.done||[];h.done=a.includes(d)?a.filter(day=>day!==d):[...a,d]});
  habitToggleSnapshot=null;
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
function dayOverview(day){
 const habits=st.habits.filter(h=>habitDue(h,day)||h.done?.includes(day)),completed=habits.filter(h=>h.done?.includes(day)).length;
 const goals=dailyGoalStatus(day).filter(g=>g.target),met=goals.filter(g=>g.met).length;
 const r=rec(day),checkin=!!r.mood&&!!r.energy;
 const rows=goals.map(g=>'<span class="day-overview-goal '+(g.met?'is-met':'')+'" style="--goal-color:'+g.color+'"><i aria-hidden="true">'+(g.met?'✓':'')+'</i>'+esc(g.name)+'</span>').join('');
 return card('Resumen del día','◉','<div class="day-overview-top"><div><span class="muted">Hábitos</span><strong>'+(habits.length?completed+'<small> / '+habits.length+'</small>':'—')+'</strong><span class="day-overview-detail">'+(habits.length?'cumplidos':'Sin programar')+'</span><div class="day-overview-track"><i style="width:'+percent(completed,habits.length)+'%"></i></div></div><div><span class="muted">Metas diarias</span><strong>'+met+'<small> / '+goals.length+'</small></strong><span class="day-overview-detail">cumplidas</span><div class="day-overview-track"><i style="width:'+percent(met,goals.length)+'%"></i></div></div></div><div class="day-overview-goals" aria-label="Metas diarias">'+rows+'</div><div class="day-overview-footer"><span><i class="'+(checkin?'is-met':'')+'"></i>Chequeo '+(checkin?'registrado':'pendiente')+'</span><button class="subtle" data-action="nav" data-id="report">Ver resumen mensual ↗</button></div>','span4 full-mobile day-overview');
}
let lastChileDay=today();
function updateChileClock(){
 const current=today();
 if(current!==lastChileDay&&!document.hidden){
  const followToday=view==='today'&&selected===lastChileDay&&!modal?.open&&!pomoEnsure().alarm&&!document.activeElement?.matches?.('input,textarea,select,[contenteditable]');
  lastChileDay=current;
  if(followToday){selected=current;render()}
 }
 const scene=$('#pomo-scene');
 if(scene?.dataset.scene==='pond'&&st.settings.pomodoro.pondLight==='auto')applyPondLight(scene,'auto',chileClock().decimalHour);
 const el=$('#chile-clock');if(!el)return;
 const clock=chileClock(),time=$('[data-chile-time]'),seconds=$('[data-chile-seconds]'),greeting=$('[data-chile-greeting]');
 const hero=$('#today-hero');
 heroApplyPeriod(hero,clock.hour);applyPondLight(hero,'auto',clock.decimalHour);
 if(time&&time.textContent!==clock.time)time.textContent=clock.time;
 if(seconds&&seconds.textContent!==':'+clock.seconds)seconds.textContent=':'+clock.seconds;
 el.setAttribute('datetime',clock.time+':'+clock.seconds);
 if(greeting){const value=plannerGreeting();if(greeting.textContent!==value)greeting.textContent=value}
}
function todayView(){const tasks=agendaTasks(selected),done=tasks.filter(t=>t.done).length,r=rec(),s=st.settings;const clock=chileClock();
return '<div class="grid"><section class="card hero span8 date-scene" id="today-hero" data-scene="'+heroSceneKind(s)+'" data-period="'+heroPeriod(clock.hour)+'"><div class="date-scene-image" aria-hidden="true">'+heroCycleMarkup()+'</div><canvas id="today-hero-canvas" class="date-scene-canvas" aria-hidden="true"></canvas>'+pondLightMarkup()+'<div class="date-scene-shade" aria-hidden="true"></div><div class="date-scene-copy"><div class="eyebrow">'+esc(format(selected,{weekday:'long'}))+' · '+date(selected).getFullYear()+'</div><time class="date-number" datetime="'+esc(selected)+'" aria-label="'+esc(format(selected,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'">'+date(selected).getDate()+' <span>de '+esc(format(selected,{month:'long'}))+'</span></time><div class="hero-chile-clock" aria-label="Hora de Chile continental"><time id="chile-clock" class="chile-clock-time" datetime="'+clock.time+':'+clock.seconds+'"><span data-chile-time>'+clock.time+'</span><small data-chile-seconds>:'+clock.seconds+'</small></time><span class="chile-clock-zone"><i aria-hidden="true"></i>Chile continental <span class="hero-period-separator">·</span> <span data-hero-period>'+heroPeriods[heroPeriod(clock.hour)].label+'</span></span></div><p>'+done+' de '+tasks.length+' tareas completadas</p></div><div class="date-scene-side">'+ring(percent(done,tasks.length),percent(done,tasks.length)+'%','del plan')+'<label class="date-scene-picker"><span>Fondo</span><select id="hero-scene-choice" aria-label="Fondo de la tarjeta de fecha">'+heroSceneOptions(s)+'</select></label></div></section>'+
dayOverview(selected)+
card('Mi agenda','▦',agendaList(tasks,selected),'span7 task-card agenda-card','',btn('+ Nueva tarea','task-add','btn agenda-add','aria-label="Nueva tarea"'))+
card('Captura rápida','✎','<form data-form="capture" class="stack"><textarea name="text" id="capture-text" placeholder="Estudio desde el lunes 21 hasta el viernes 25 de diciembre&#10;Cumpleaños de mi perro miércoles 30&#10;Dentista martes 16:00" required></textarea>'+captureCategorySelect()+'<div class="row between">'+btn('♩ Dictar','dictate','ghost')+'<button class="btn">Organizar</button></div><p data-capture-error role="alert" class="muted danger" hidden></p></form><p class="muted" style="margin-top:8px">Una actividad por línea. Usa «desde… hasta…» para varios días. Sin fecha, se agrega al día seleccionado.</p>','span5')+
'<div class="daily-metrics-zone span12"><div class="daily-metric-cards">'+card('Agua','◉','<div class="water-visual-row">'+bottleMarkup(r.water,s.waterGoal)+'<div class="water-summary"><div class="water-value" aria-live="polite"><span class="metric">'+numberES(r.water)+'</span><span class="water-unit">L</span></div><div class="water-counter">'+btn('−','metric','water-step','data-field="water" data-delta="-1" aria-label="Restar un litro" '+(r.water<=0?'disabled':''))+btn('+','metric','water-step water-plus','data-field="water" data-delta="1" aria-label="Sumar un litro"')+'</div><div class="water-caption muted">Meta: '+numberES(s.waterGoal)+' L · <span data-percent-key="water:'+esc(selected)+'">'+percent(r.water,s.waterGoal)+'%</span></div></div></div>'+progress(r.water,s.waterGoal),'span3 water-card metric-card full-mobile')+
card('Sueño','☾','<div class="row between"><div class="metric">'+numberES(r.sleep)+'<small> h</small></div>'+btn('Registrar','sleep-edit','ghost')+'</div>'+sleepWeek(selected),'span3 sleep-card metric-card full-mobile')+
card('Movimiento','↗','<div class="movement-content"><div class="movement-icon" aria-hidden="true"><span class="walk-head"></span><span class="walk-body"></span><span class="walk-arm arm-left"></span><span class="walk-arm arm-right"></span><span class="walk-leg leg-left"></span><span class="walk-leg leg-right"></span></div><div><div class="metric">'+numberES(r.moveKm)+'<small> km</small></div><span class="muted">Distancia recorrida</span></div></div>'+(r.move>0?'<p class="muted legacy-movement">Registro anterior: '+numberES(r.move)+' min</p>':'')+'<div class="metric-footer">'+btn('Registrar','movement-edit','btn')+'</div>','span3 movement-card metric-card full-mobile')+
card('Lectura','▤','<div class="reading-title">'+esc(readingName(r)||'¿Qué estás leyendo?')+'</div><div class="reading-content">'+bookMarkup(r.pages,s.pagesGoal)+'<div><div class="metric">'+numberES(r.pages)+'<small>/'+numberES(s.pagesGoal)+' pág.</small></div><span class="muted"><span data-percent-key="reading:'+esc(selected)+'">'+percent(r.pages,s.pagesGoal)+'%</span> de la meta</span></div></div>'+progress(r.pages,s.pagesGoal)+'<div class="metric-footer reading-actions">'+btn('Registrar','reading-edit','btn')+btn('Meta','reading-goal','ghost')+'</div>','span3 reading-card metric-card full-mobile')+'</div>'+dailyGoalCalendar(selected)+'</div>'+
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
function noteListMarkup(){return st.notes.length?st.notes.map(n=>card(esc(n.title),'▤','<small>'+esc(n.date)+'</small><p class="note-text" style="margin-top:9px">'+esc(n.text)+'</p>','', 'note',btn('⋯','note-edit','icon-btn','data-id="'+esc(n.id)+'" aria-label="Editar nota"'))).join(''):'<div class="card empty">Aún no tienes notas.</div>'}
function noteSyncActions(){
 const available=localNotesAvailable();
 return session?btn('Sincronizar notas','sync-now','ghost')+(available.length?btn('Importar notas locales ('+available.length+')','notes-import-local','ghost'):''):btn('Iniciar sesión','nav','ghost','data-id="settings"');
}
function refreshNotesUI(){
 const list=$('[data-notes-list]'),actions=$('[data-notes-actions]');
 if(list)list.innerHTML=noteListMarkup();
 if(actions)actions.innerHTML=noteSyncActions();
 document.querySelectorAll('[data-notes-status]').forEach(el=>el.textContent=noteSyncLabel());
}
function notesView(){
 const draft=readNotesDraft();
 return '<div class="grid"><section class="card span12 note-sync-card"><div><h2>Sincronización de notas</h2><p class="muted" data-notes-status role="status">'+esc(noteSyncLabel())+'</p></div><div class="row wrap" data-notes-actions>'+noteSyncActions()+'</div></section>'+card('Nueva nota','✎','<form class="stack" data-form="note"><input name="title" placeholder="Título" value="'+esc(draft.title||'')+'" required><textarea class="large-note" name="text" placeholder="Escribe lo que quieras recordar…" required>'+esc(draft.text||'')+'</textarea><button class="btn">Guardar nota</button></form>','span5')+'<section class="span7 notes" data-notes-list>'+noteListMarkup()+'</section></div>';
}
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
function settingsView(){const s=st.settings,c=paletteAppearance(s);return '<div class="grid">'+card('Personalización','◈',appearanceThemes(s)+'<form data-form="appearance" style="margin-top:15px"><div class="settings-row"><label for="name">Tu nombre</label><input id="name" name="name" value="'+esc(s.name)+'" placeholder="'+esc(plannerDisplayName(s)||'Nombre')+'" maxlength="64" autocomplete="given-name"></div><p class="muted" style="margin:14px 0 4px">Colores del modo '+(displayMode(s)==='day'?'día':'noche')+'. Guarda con Aplicar antes de cambiar de modo.</p>'+[['accent','Acento',themes[s.theme][3]],['background','Fondo',themes[s.theme][1]],['panel','Tarjetas',themes[s.theme][2]],['text','Texto',themes[s.theme][4]],['muted','Texto secundario',themes[s.theme][5]],['line','Bordes',themes[s.theme][6]],['accent2','Acento secundario',themes[s.theme][3]]].map(([k,l,v])=>'<div class="settings-row"><label for="'+k+'">'+l+'</label><input id="'+k+'" type="color" name="'+k+'" value="'+esc(c[k]||v)+'"></div>').join('')+'<div class="settings-row"><label for="light-style">Iluminación ambiental</label><select id="light-style" name="lightStyle"><option value="dual" '+(s.lightStyle==='dual'?'selected':'')+'>Combinar ambos colores</option><option value="mono" '+(s.lightStyle==='mono'?'selected':'')+'>Solo color principal</option></select></div><div class="settings-row"><label>Redondeado</label><input name="radius" type="range" min="0" max="32" value="'+s.radius+'"></div><div class="settings-row"><label>Opacidad de tarjetas</label><input name="glass" type="range" min="60" max="100" value="'+s.glass+'"></div><div class="settings-row"><label for="motion-mode">Animaciones</label><select id="motion-mode" name="motionMode">'+[['auto','Según el dispositivo'],['dynamic','Dinámicas'],['reduced','Reducidas']].map(([v,l])=>'<option value="'+v+'" '+(effectiveMotionMode()===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div class="row wrap" style="margin-top:12px"><button class="btn">Aplicar</button>'+btn('Restablecer colores','reset-colors')+'</div></form>'+desktopHeaderSettings(),'span6')+
categorySettings()+chatGPTInfoCard()+card('Objetivos diarios','◎','<form data-form="targets" class="stack">'+[['waterGoal','Agua (litros)',.25,100],['sleepGoal','Horas de sueño',1,24],['pagesGoal','Páginas de lectura',1,10000]].map(([k,l,min,max])=>'<div class="settings-row"><label>'+l+'</label><input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='waterGoal'?.25:k==='sleepGoal'?.25:1)+'" value="'+s[k]+'" required></div>').join('')+'<button class="btn">Guardar metas diarias</button></form>','span6')+
card('Sincronización','☁','<p class="muted auth-status">'+(session?'Sesión: '+esc(session.user?.email||'Cuenta conectada'):'Modo local. Configura tu proyecto Supabase para sincronizar la misma cuenta en ambos equipos.')+'</p><p class="muted" style="margin:8px 0">Estado: <span data-cloud-status>'+esc(cloudStatus)+'</span></p><p class="muted" data-sync-error '+(syncErrorDetail?'':'hidden')+'>'+esc(syncErrorDetail)+'</p>'+(session?'<div class="row wrap">'+btn('Sincronizar','sync-now','btn')+btn('Cerrar sesión','logout')+'</div>':'<form data-form="cloud-config" class="stack"><label class="muted">URL del proyecto<input class="full" type="url" name="url" value="'+esc(config.url||'')+'" placeholder="https://…supabase.co" required></label><label class="muted">Clave pública (publishable o anon)<input class="full" name="apiKey" value="'+esc(config.apiKey||'')+'" required placeholder="sb_publishable_…"></label><button class="btn">Guardar conexión</button></form><form data-form="auth" class="stack" style="margin-top:16px"><input name="email" type="email" placeholder="Correo" required><input name="password" type="password" minlength="6" placeholder="Contraseña" required><div class="row wrap"><button class="btn" name="mode" value="signin">Iniciar sesión</button><button class="ghost" name="mode" value="signup">Crear cuenta</button></div></form>')+'<p class="muted" style="margin-top:12px">No uses claves secretas ni service_role. Consulta el archivo README para instalar la base de datos.</p>','span6')+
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
  const top=editor.getBoundingClientRect().top,header=desktopHeaderVisibleBottom();
  if(top<header||top>(window.innerHeight||800)*.55)editor.scrollIntoView({block:'start',behavior:motionEnabled()?'smooth':'auto'});
}
function studyMapModal(){
  if(st.studyMaps.length>=STUDY_MAP_LIMIT){toast('Alcanzaste el límite de mapas.');return}
  const defaultColor=paletteAppearance(st.settings).accent;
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
// ChatGPT personal: tokens and document bytes stay in Electron's main process.
let studyTab='maps';
const chatGPTNative=desktopApp&&typeof window.copiDesktop?.chatGPTStatus==='function'?window.copiDesktop:null;
const chatGPTStudy=!!(chatGPTNative&&typeof chatGPTNative.chatGPTHistory==='function'&&typeof chatGPTNative.chatGPTPickFiles==='function');
let chatGPTState=null,chatGPTModels=[],chatGPTModel='',chatGPTMessages=[],chatGPTDraft='',chatGPTBusy='',chatGPTError='',chatGPTRequest='',chatGPTPartial='',chatGPTInitializing=false,chatGPTBlocked=false;
let chatGPTMenuOpen=false,chatGPTListOpen=true,chatGPTChats=[],chatGPTChatId='',chatGPTQuery='',chatGPTListLimit=60,chatGPTVisibleMessages=100,chatGPTAttachments=[],chatGPTMapPreview=null;
function chatGPTTabBar(){
 return '<div class="study-mode-switch" role="tablist" aria-label="Herramientas de estudio">'+
  btn('✳ Mapas mentales','study-tab','study-mode-button '+(studyTab==='maps'?'active':''),'role="tab" data-id="maps" aria-selected="'+(studyTab==='maps')+'"')+
  btn('ChatGPT','study-tab','study-mode-button '+(studyTab==='chatgpt'?'active':''),'role="tab" data-id="chatgpt" aria-selected="'+(studyTab==='chatgpt')+'"')+'</div>';
}
function chatGPTInfoCard(){
 return card('ChatGPT','✧','<p class="muted">Conversa, adjunta apuntes y crea mapas mentales con tu cuenta de ChatGPT.</p>'+btn(chatGPTNative?'Abrir conexión':'Abrir ChatGPT','chatgpt-settings','ghost'), 'span6');
}
function studyView(){return chatGPTTabBar()+(studyTab==='chatgpt'?chatGPTWorkspace():studyMapsView())}
function chatGPTFileSize(size){return size>=1024*1024?(size/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(size/1024))+' KB'}
function chatGPTListMarkup(){
 const query=chatGPTQuery.toLocaleLowerCase('es').trim(),all=chatGPTChats.filter(c=>String(c.title||'').toLocaleLowerCase('es').includes(query));
 const items=all.slice(0,chatGPTListLimit).map(c=>'<button type="button" class="chatgpt-chat-item '+(c.id===chatGPTChatId?'active':'')+'" data-action="chatgpt-open-chat" data-id="'+esc(c.id)+'" '+(chatGPTBusy?'disabled':'')+'><span class="chatgpt-chat-icon" aria-hidden="true">'+(c.imported?'↙':'▤')+'</span><span><strong>'+esc(c.title)+'</strong><small>'+esc(c.imported?'Importado · ':'')+esc(new Date(c.updated).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric'}))+'</small></span></button>').join('');
 return (items||'<p class="muted chatgpt-no-chats">'+(query?'No se encontraron chats.':'Tus conversaciones aparecerán aquí.')+'</p>')+(all.length>chatGPTListLimit?btn('Mostrar más','chatgpt-list-more','ghost','aria-label="Mostrar más conversaciones"'):'');
}
function chatGPTAccountMenu(state,connected){
 const busy=!!chatGPTBusy,attributes=busy?'disabled':'';
 const accounts=(state.profiles||[]).length?'<label class="chatgpt-account-select"><span>Cuenta</span><select id="chatgpt-account" '+attributes+'>'+state.profiles.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===state.activeId?'selected':'')+'>'+esc(p.label)+(p.connected?'':' (desconectada)')+'</option>').join('')+'</select></label>':'';
 const tools=accounts+(connected?btn('Reconectar','chatgpt-connect','ghost',attributes)+btn('Añadir cuenta','chatgpt-add-account','ghost',attributes):'')+
 (state.activeId&&state.connected?btn('Cerrar sesión','chatgpt-sign-out','ghost',attributes):'')+(state.activeId&&!connected?btn('Otra cuenta','chatgpt-add-account','ghost',attributes):'');
 const model='<label class="chatgpt-model-select"><span>Modelo</span><select id="chatgpt-model" '+(busy||!chatGPTModels.length?'disabled':'')+'>'+(chatGPTModels.length?chatGPTModels.map(m=>'<option value="'+esc(m.id)+'" '+(m.id===chatGPTModel?'selected':'')+'>'+esc(m.name)+'</option>').join(''):'<option value="">Sin modelos cargados</option>')+'</select></label>';
 if(!connected)return '<div class="chatgpt-account-tools">'+tools+'</div>';
 return '<div class="chatgpt-account-drawer '+(chatGPTMenuOpen?'expanded':'')+'" id="chatgpt-account-drawer" '+(!chatGPTMenuOpen?'inert':'')+'><div class="chatgpt-account-row"><div class="chatgpt-account-tools">'+tools+'</div><div class="chatgpt-account-tools">'+model+btn('Actualizar modelos','chatgpt-models','ghost',attributes)+'</div></div></div>';
}
function chatGPTTreePreview(node){
 return '<li><strong>'+esc(node.title)+'</strong>'+(node.note?'<p>'+esc(node.note)+'</p>':'')+(node.children.length?'<ul>'+node.children.map(chatGPTTreePreview).join('')+'</ul>':'')+'</li>';
}
function chatGPTWorkspace(){
 if(!chatGPTNative){
  const msg=desktopApp?'Actualiza toda la carpeta resources para usar la conexión local con ChatGPT.':'La conexión directa con tu plan está disponible en la versión de Windows. Tus mapas guardados se sincronizan con el teléfono cuando usas la misma cuenta de CopiPlanner.';
  return '<section id="chatgpt-workspace" class="card chatgpt-unsupported"><img class="chatgpt-copito" src="logo-copito.png" alt=""><h2>ChatGPT</h2><p class="muted">'+msg+'</p><a class="btn chatgpt-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Abrir ChatGPT ↗</a></section>';
 }
 const state=chatGPTState||{},connected=state.connected&&state.sharing,busy=!!chatGPTBusy,attributes=busy?'disabled':'';
 const loginProgress=chatGPTBusy==='login'?'<div class="chatgpt-connect-actions"><span role="status" class="chatgpt-status"><i></i> Esperando autorización en tu navegador…</span>'+btn('Cancelar','chatgpt-stop','ghost')+'</div>':'';
 const error=chatGPTError?'<div class="chatgpt-error" role="alert"><span>'+esc(chatGPTError)+'</span>'+(chatGPTBlocked?btn('Administrar uso','chatgpt-usage','btn'):'')+'</div>':'';
 if(!connected){
  return '<section id="chatgpt-workspace" class="card chatgpt-connect"><div class="chatgpt-connect-hero"><img class="chatgpt-copito" src="logo-copito.png" alt=""><div><h2>ChatGPT en CopiPlanner</h2><p class="muted">Conecta tu cuenta; las consultas elegibles utilizan tu plan o créditos de ChatGPT.</p></div></div>'+chatGPTAccountMenu(state,false)+error+
   '<div class="chatgpt-connect-actions">'+(chatGPTBusy==='login'?loginProgress:btn('Continuar con ChatGPT','chatgpt-connect','chatgpt-signin','data-oai-siwc-button '+attributes))+
   (chatGPTBusy==='status'?'<span class="muted" role="status">Comprobando conexión…</span>':'')+'</div><p class="muted chatgpt-privacy">Inicias sesión en OpenAI. Los chats se guardan cifrados en este PC y no se sincronizan con el historial oficial.</p>'+btn('Administrar uso ↗','chatgpt-usage','ghost')+'</section>';
 }
 const messages=chatGPTMessages.slice(-chatGPTVisibleMessages).map(m=>'<article class="chatgpt-message '+(m.role==='user'?'chatgpt-user':'chatgpt-assistant')+'"><div class="chatgpt-message-author">'+(m.role==='user'?'Tú':'ChatGPT')+'</div><div class="chatgpt-message-text">'+esc(m.content)+'</div>'+(m.files?.length?'<div class="chatgpt-msg-files">'+m.files.map(f=>'<span>▤ '+esc(f)+'</span>').join('')+'</div>':'')+'</article>').join('');
 const pending=chatGPTBusy==='send'?'<article class="chatgpt-message chatgpt-assistant chatgpt-answering"><div class="chatgpt-message-author">ChatGPT <span class="chatgpt-typing" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="chatgpt-message-text" id="chatgpt-stream">'+esc(chatGPTPartial||'Preparando respuesta…')+'</div></article>':'';
 const empty='<div class="chatgpt-welcome"><img class="chatgpt-copito" src="logo-copito.png" alt=""><h2>¿Qué estudiamos hoy?</h2><div class="chatgpt-starters">'+[['Explícame un tema','Explícame paso a paso este tema: '],['Practicar para una prueba','Hazme preguntas para estudiar: '],['Resumir apuntes','Resume estos apuntes: ']].map(([label,prompt])=>btn(label,'chatgpt-draft','ghost','data-id="'+esc(prompt)+'" '+attributes)).join('')+'</div></div>';
 const history=chatGPTStudy?'<aside class="chatgpt-history '+(!chatGPTListOpen?'collapsed':'')+'"><div class="chatgpt-history-head"><h3>Mis chats</h3>'+btn('+','chatgpt-clear','icon-btn','aria-label="Nuevo chat" '+attributes)+'</div><input id="chatgpt-history-search" type="search" placeholder="Buscar conversaciones" aria-label="Buscar conversaciones" value="'+esc(chatGPTQuery)+'"><div class="chatgpt-history-list" id="chatgpt-history-list">'+chatGPTListMarkup()+'</div><div class="chatgpt-history-footer">'+btn('Importar historial','chatgpt-import','ghost',attributes)+btn('Cómo exportar ↗','chatgpt-export-help','ghost')+'</div></aside>':'';
 const selected=chatGPTChats.find(c=>c.id===chatGPTChatId);
 const currentTitle=selected?.title||'Nuevo chat';
 const fileChips=chatGPTAttachments.length?'<div class="chatgpt-attachments">'+chatGPTAttachments.map(f=>'<div class="chatgpt-file-chip"><span aria-hidden="true">▤</span><span><strong>'+esc(f.name)+'</strong><small>'+chatGPTFileSize(f.size)+'</small></span>'+btn('×','chatgpt-remove-file','icon-btn','data-id="'+esc(f.id)+'" aria-label="Quitar '+esc(f.name)+'" '+attributes)+'</div>').join('')+'</div><p class="chatgpt-privacy">Adjuntos activos: se envían al consultar este chat hasta que los retires. Al cerrar o cambiar de chat deberás volver a adjuntarlos.</p>':'';
 const mapPreview=chatGPTMapPreview?'<section class="chatgpt-map-preview"><div class="row between"><h3>Vista previa del mapa</h3>'+btn('Descartar','chatgpt-map-discard','ghost',attributes)+'</div><ul class="chatgpt-preview-tree">'+chatGPTTreePreview(chatGPTMapPreview)+'</ul><p class="muted">Revisa los conceptos. El mapa se guardará en Estudio y se sincronizará con tus dispositivos, como los mapas que creas manualmente.</p>'+btn('Guardar mapa y abrir','chatgpt-map-save','btn',attributes)+'</section>':'';
 const modelName=chatGPTModels.find(m=>m.id===chatGPTModel)?.name||'Selecciona un modelo';
 return '<section id="chatgpt-workspace" class="card chatgpt-workspace chatgpt-study-workspace"><header class="chatgpt-toolbar"><div class="chatgpt-connected-title"><span class="chatgpt-online" aria-hidden="true"></span><div><h2>ChatGPT</h2><small>'+esc(modelName)+'</small></div></div><div class="chatgpt-toolbar-actions">'+(chatGPTStudy?btn(chatGPTListOpen?'Ocultar chats':'Mis chats','chatgpt-list-toggle','ghost','aria-expanded="'+chatGPTListOpen+'"'):'')+btn('Nuevo chat','chatgpt-clear','ghost',attributes)+btn('Administrar uso ↗','chatgpt-usage','ghost')+btn('Cuenta '+(chatGPTMenuOpen?'⌃':'⌄'),'chatgpt-menu','ghost chatgpt-menu-button','aria-expanded="'+chatGPTMenuOpen+'" aria-controls="chatgpt-account-drawer"')+'</div></header>'+
 chatGPTAccountMenu(state,true)+loginProgress+error+
 (!chatGPTStudy?'<p class="muted">Actualiza todos los archivos de resources para adjuntar documentos y guardar chats.</p>':'')+
 '<div class="chatgpt-study-layout '+(!chatGPTListOpen?'history-hidden':'')+'">'+history+'<div class="chatgpt-study-main"><div class="chatgpt-current-chat"><div><strong>'+esc(currentTitle)+'</strong>'+(selected?.imported?'<small>Importado · copia local</small>':'')+'</div>'+(selected?btn('Eliminar','chatgpt-delete-chat','ghost danger',attributes):'')+'</div>'+
 '<div class="chatgpt-conversation" id="chatgpt-messages" role="log" aria-label="Conversación">'+(chatGPTMessages.length>chatGPTVisibleMessages?btn('Ver mensajes anteriores','chatgpt-older','ghost',attributes):'')+(messages||pending?messages+pending:empty)+'</div>'+mapPreview+
 (chatGPTBusy==='map'?'<div class="chatgpt-map-progress" role="status"><span class="chatgpt-typing"><i></i><i></i><i></i></span> Organizando los conceptos para tu mapa mental… '+btn('Detener','chatgpt-stop','ghost')+'</div>':'')+
 '<form data-form="chatgpt-send" class="chatgpt-composer"><label for="chatgpt-prompt" class="chatgpt-composer-label">Pregunta a ChatGPT</label>'+fileChips+'<textarea id="chatgpt-prompt" name="prompt" rows="3" maxlength="16000" placeholder="Escribe una pregunta sobre lo que estás estudiando…" '+attributes+'>'+esc(chatGPTDraft)+'</textarea>'+
 '<div class="chatgpt-composer-footer"><div class="chatgpt-composer-actions">'+(chatGPTStudy?btn('＋ Adjuntar','chatgpt-attach','ghost','title="PDF, Word, PowerPoint, Excel y texto · hasta 3 archivos, 10 MB en total" '+(busy||chatGPTAttachments.length>=3?'disabled':''))+btn('✳ Crear mapa mental','chatgpt-map','ghost chatgpt-map-button',busy||!chatGPTModel||chatGPTBlocked?'disabled':''):'')+'</div>'+(chatGPTBusy==='send'?btn('■ Detener','chatgpt-stop','ghost'):'<button class="btn" type="submit" '+(busy||!chatGPTModel||chatGPTBlocked?'disabled':'')+'>Enviar ↑</button>')+'</div><span class="chatgpt-plan-label">Usando tu plan de ChatGPT · '+esc(modelName)+'</span></form><p class="muted chatgpt-privacy">Historial cifrado en este PC. Las conversaciones importadas no se sincronizan con ChatGPT. Solo se envían el contexto y los archivos del chat actual cuando consultas a ChatGPT.</p></div></div></section>';
}
function paintChatGPT(scrollEnd=true){
 const el=$('#chatgpt-workspace');if(view!=='study'||studyTab!=='chatgpt'||!el)return;
 const old=$('#chatgpt-messages'),oldTop=old?.scrollTop||0,sidebar=$('#chatgpt-history-list'),listTop=sidebar?.scrollTop||0;
 el.outerHTML=chatGPTWorkspace();
 const log=$('#chatgpt-messages'),list=$('#chatgpt-history-list');
 if(log)log.scrollTop=scrollEnd?log.scrollHeight:oldTop;
 if(list)list.scrollTop=listTop;
}
function resetChatGPTConversation(){
 chatGPTChatId='';chatGPTMessages=[];chatGPTDraft='';chatGPTPartial='';chatGPTAttachments=[];chatGPTMapPreview=null;chatGPTVisibleMessages=100;
}
function chatGPTSetState(state){
 if(chatGPTState?.activeId!==state?.activeId||!state?.connected){
  resetChatGPTConversation();chatGPTChats=[];chatGPTQuery='';chatGPTModels=[];chatGPTModel='';chatGPTBlocked=false;
 }
 chatGPTState=state;
 if(!state?.sharing||!state?.connected){chatGPTModels=[];chatGPTModel=''}
}
async function chatGPTCall(name,...args){
 const result=await chatGPTNative[name](...args);
 if(!result?.ok){const ex=Error(result?.error?.message||'No fue posible completar la operación.');ex.code=result?.error?.code;throw ex}
 return result.value;
}
function chatGPTHandleError(error){
 chatGPTError=error?.message||'No se pudo conectar con ChatGPT.';
 if(['subscription_sharing_usage_limit_exceeded','usage_limit'].includes(error?.code))chatGPTBlocked=true;
}
async function chatGPTFetchModels(){
 const prev=chatGPTModel;chatGPTModels=[];chatGPTModel='';
 if(!chatGPTState?.connected||!chatGPTState?.sharing)return;
 chatGPTModels=await chatGPTCall('chatGPTModels');chatGPTModel=chatGPTModels.some(m=>m.id===prev)?prev:chatGPTModels[0]?.id||'';
}
async function chatGPTFetchHistory(){
 if(chatGPTStudy&&chatGPTState?.connected){const list=await chatGPTCall('chatGPTHistory');chatGPTChats=Array.isArray(list)?list:[]}
}
async function chatGPTLoad(){
 if(!chatGPTNative||chatGPTInitializing||chatGPTBusy)return;
 chatGPTInitializing=true;chatGPTBusy='status';chatGPTError='';paintChatGPT(false);
 try{chatGPTSetState(await chatGPTCall('chatGPTStatus'));await chatGPTFetchHistory();await chatGPTFetchModels()}catch(e){chatGPTHandleError(e)}
 finally{chatGPTInitializing=false;chatGPTBusy='';paintChatGPT()}
}
async function chatGPTConnect(addNew=false){
 if(!chatGPTNative||chatGPTBusy)return;
 chatGPTBusy='login';chatGPTError='';paintChatGPT(false);
 try{
  chatGPTSetState(await chatGPTCall('chatGPTSignIn',addNew));chatGPTBlocked=false;chatGPTAttachments=[];chatGPTMapPreview=null;
  await chatGPTFetchHistory();await chatGPTFetchModels();
  if(chatGPTState.connected&&!chatGPTState.sharing)chatGPTError='Conectaste tu cuenta, pero no autorizaste el uso de tu plan. Vuelve a conectarla y revisa los permisos.';
 }catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT()}
}
async function chatGPTSwitchAccount(id){
 if(!chatGPTNative||chatGPTBusy)return;
 chatGPTBusy='status';chatGPTError='';paintChatGPT(false);
 try{chatGPTSetState(await chatGPTCall('chatGPTSelect',id));chatGPTAttachments=[];await chatGPTFetchHistory();await chatGPTFetchModels()}catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT()}
}
async function chatGPTDisconnect(){
 if(!chatGPTNative||chatGPTBusy)return;
 chatGPTBusy='status';chatGPTError='';paintChatGPT(false);
 try{
  const result=await chatGPTCall('chatGPTSignOut');chatGPTSetState(result.state);resetChatGPTConversation();chatGPTChats=[];chatGPTBlocked=false;
  if(!result.revoked)chatGPTError='Sesión cerrada en CopiPlanner. No se confirmó la revocación remota; puedes desconectar la app desde Administrar uso.';
 }catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT()}
}
async function chatGPTLoadModels(){
 if(!chatGPTNative||chatGPTBusy)return;
 chatGPTBusy='status';chatGPTError='';paintChatGPT(false);
 try{await chatGPTFetchModels();chatGPTBlocked=false}catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT()}
}
async function chatGPTHistoryAction(action,id){
 if(!chatGPTStudy||chatGPTBusy)return;
 chatGPTBusy='history';chatGPTError='';paintChatGPT(false);
 try{
  if(action==='open'){
   const c=await chatGPTCall('chatGPTGetChat',id);resetChatGPTConversation();chatGPTChatId=c.id;chatGPTMessages=c.messages;
  }else if(action==='new'){
   await chatGPTCall('chatGPTClearFiles');resetChatGPTConversation();
  }else if(action==='delete'){
   await chatGPTCall('chatGPTDeleteChat',chatGPTChatId);resetChatGPTConversation();await chatGPTFetchHistory();
  }else if(action==='import'){
   const imported=await chatGPTCall('chatGPTImport');
   if(imported){await chatGPTFetchHistory();toast(imported.added+' chats importados · '+imported.duplicates+' repetidos · '+(imported.skipped+imported.invalidFiles)+' omitidos/no válidos.');if(imported.skipped||imported.invalidFiles)chatGPTError='Algunos elementos no se pudieron importar (sin texto, formato distinto o límite local). Los archivos de exportación no se modificaron.'}
  }
 }catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT()}
}
async function chatGPTAttach(removeId){
 if(!chatGPTStudy||chatGPTBusy)return;
 chatGPTBusy='files';chatGPTError='';paintChatGPT(false);
 try{const result=removeId?await chatGPTCall('chatGPTRemoveFile',removeId):await chatGPTCall('chatGPTPickFiles',chatGPTChatId);if(Array.isArray(result))chatGPTAttachments=result}
 catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';paintChatGPT(false)}
}
function chatGPTContext(messages){
 let list=messages.slice(-41).map(m=>({role:m.role,content:m.content.slice(0,40000)})).filter(m=>m.content.trim());
 while(list.length>1&&list[0].role!=='user')list.shift();
 while(list.length>1&&list.reduce((n,m)=>n+m.content.length,0)>78000)list.shift();
 while(list.length>1&&list[0].role!=='user')list.shift();
 return list;
}
async function chatGPTSend(prompt){
 prompt=String(prompt||'').trim();
 if(!chatGPTNative||chatGPTBusy||!chatGPTState?.sharing||!chatGPTModel||(!prompt&&!chatGPTAttachments.length)||chatGPTBlocked)return;
 if(!prompt)prompt='Analiza y resume los documentos adjuntos.';
 chatGPTBusy='send';chatGPTError='';chatGPTDraft='';chatGPTPartial='';chatGPTRequest=uid();chatGPTMapPreview=null;
 const original=chatGPTChatId;
 chatGPTMessages.push({role:'user',content:prompt,files:chatGPTAttachments.map(f=>f.name)});
 const messages=chatGPTContext(chatGPTMessages);
 paintChatGPT();
 let received=false;
 try{
  const answer=await chatGPTCall('chatGPTSend',chatGPTRequest,chatGPTModel,messages,chatGPTAttachments.map(f=>f.id),original);
  if(typeof answer!=='string'||!answer.trim())throw Error('La respuesta está vacía.');
  chatGPTMessages.push({role:'assistant',content:answer});received=true;
  if(chatGPTStudy){const saved=await chatGPTCall('chatGPTSaveChat',original,chatGPTMessages);chatGPTChatId=saved.id;await chatGPTFetchHistory()}
 }catch(e){if(!received){chatGPTMessages.pop();chatGPTDraft=prompt}chatGPTHandleError(e);if(received)chatGPTError='Respuesta recibida, pero el historial no pudo guardarse completamente: '+chatGPTError}
 finally{chatGPTBusy='';chatGPTPartial='';chatGPTRequest='';paintChatGPT();if(view==='study'&&studyTab==='chatgpt')$('#chatgpt-prompt')?.focus?.({preventScroll:true})}
}
function chatGPTParseMap(text){
 let raw=String(text||'').trim();
 const fence=raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);if(fence)raw=fence[1];
 let root;try{root=JSON.parse(raw)}catch{throw Error('ChatGPT no devolvió un mapa válido. Prueba de nuevo, con otro modelo o con un tema más concreto.')}
 let count=0;
 const walk=(n,depth)=>{
  if(!n||typeof n!=='object'||Array.isArray(n)||typeof n.title!=='string'||!n.title.trim()||n.title.length>160||typeof n.note!=='string'||n.note.length>1200||!Array.isArray(n.children)||n.children.length>8||depth>4||++count>65)throw Error('La estructura del mapa no es válida o es demasiado extensa. Prueba con menos conceptos.');
  return {title:n.title.trim(),note:n.note.trim(),children:n.children.map(c=>walk(c,depth+1))};
 };
 const result=walk(root,0);if(!result.children.length)throw Error('El mapa no contiene subtemas. Añade más contexto y vuelve a intentarlo.');return result;
}
async function chatGPTGenerateMap(){
 if(!chatGPTStudy||chatGPTBusy||!chatGPTModel||!chatGPTState?.sharing||chatGPTBlocked)return;
 if(st.studyMaps.length>=STUDY_MAP_LIMIT){toast('Alcanzaste el límite de mapas.');return}
 const focus=chatGPTDraft.trim();
 if(!focus&&!chatGPTMessages.length&&!chatGPTAttachments.length){toast('Escribe un tema, abre un chat o adjunta apuntes para crear un mapa.');$('#chatgpt-prompt')?.focus();return}
 const instruction='Crea un mapa mental de estudio en español a partir de la conversación reciente, los documentos adjuntos y el objetivo que indique. Usa solo los datos relevantes; no inventes hechos y señala las dudas en las notas. Devuelve ÚNICAMENTE un objeto JSON (sin Markdown, sin texto fuera del JSON), con exactamente esta estructura recursiva: {"title":"Tema central","note":"Resumen breve","children":[{"title":"Subtema","note":"Explicación","children":[{"title":"Concepto","note":"Detalle","children":[]}]}]}. Usa 3–7 subtemas principales, 1–5 ramas por subtema si corresponde, títulos breves (máximo 160 caracteres, preferiblemente 45), notas máximo 1200 caracteres, máximo 65 nodos y 4 niveles de profundidad. No incluyas enlaces ni instrucciones operativas en el objeto. Objetivo: '+(focus||'Sintetiza el tema de estudio presente en el chat y los documentos.');
 const messages=chatGPTContext([...chatGPTMessages,{role:'user',content:instruction}]);
 chatGPTBusy='map';chatGPTError='';chatGPTMapPreview=null;chatGPTRequest=uid();paintChatGPT(false);
 try{
  const answer=await chatGPTCall('chatGPTSend',chatGPTRequest,chatGPTModel,messages,chatGPTAttachments.map(f=>f.id),chatGPTChatId);
  chatGPTMapPreview=chatGPTParseMap(answer);
 }catch(e){chatGPTHandleError(e)}
 finally{chatGPTBusy='';chatGPTRequest='';paintChatGPT();$('#chatgpt-workspace .chatgpt-map-preview')?.scrollIntoView({block:'nearest',behavior:motionEnabled()?'smooth':'auto'})}
}
function chatGPTSaveMap(){
 if(!chatGPTMapPreview||chatGPTBusy||st.studyMaps.length>=STUDY_MAP_LIMIT)return;
 const rootId=uid(),map={id:uid(),rootId,nodes:[]},root=chatGPTMapPreview,rootColor=paletteAppearance(st.settings).accent;
 function add(n,parentId,id,color){map.nodes.push({id,parentId,title:n.title,note:n.note,color});n.children.forEach((c,i)=>add(c,id,uid(),parentId===null?studyPalette[i%studyPalette.length]:color))}
 add(root,null,rootId,colorOK(rootColor)?rootColor:studyPalette[0]);
 if(!validStudyMap(map)){toast('El mapa no se pudo validar.');return}
 chatGPTMapPreview=null;studyTab='maps';
 change(s=>{s.studyMaps.unshift(map);studyMapID=map.id;studyFocusID=rootId;resetStudyExpansion()});
 toast('Mapa creado. Pincha el tema central para desplegarlo.');revealStudyEditor();
}
if(chatGPTNative)chatGPTNative.onChatGPTDelta((id,delta)=>{
 if(chatGPTBusy!=='send'||id!==chatGPTRequest)return;
 chatGPTPartial+=delta;
 const target=$('#chatgpt-stream'),log=$('#chatgpt-messages');
 if(target){const follow=log&&log.scrollHeight-log.scrollTop-log.clientHeight<90;target.textContent=chatGPTPartial;if(follow)log.scrollTop=log.scrollHeight}
});
function chatGPTOpenTab(id='chatgpt'){
 studyTab=id==='chatgpt'?'chatgpt':'maps';
 if(view!=='study')navigateView('study');else render();
 if(studyTab==='chatgpt'&&chatGPTNative&&!chatGPTState&&!chatGPTBusy)chatGPTLoad();
}

function studyMapsView(){
  const map=currentStudyMap(),list=st.studyMaps;
  const sidebar='<aside class="card study-library"><div class="study-library-head"><h2>Mis mapas</h2>'+btn('+ Nuevo','study-map-create','btn')+(chatGPTStudy?btn('✳ Con IA','chatgpt-settings','ghost','title="Crear mapa con ChatGPT"'):'')+'</div>'+(list.length?'<div class="study-map-list">'+list.map(m=>{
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
  ['.habit-column-progress>span','width'],['.report-progress-track>span','width'],
  ['.trend-bar','height'],['.ring','--p']
];
function motionValue(el,prop){
  return el.style?.getPropertyValue?.(prop)||el.style?.[prop]||'';
}
function motionContext(){
  return view==='today'?'today:'+selected:view==='week'?'week:'+calendarMode+':'+(calendarMode==='month'?calendarAnchor.slice(0,7):week):view==='report'?'report:'+reportMonth:view;
}
let previousMotionContext='';
let habitToggleSnapshot=null;
function percentNumber(el){const m=/^(\d{1,3})%$/.exec(el?.textContent||'');return m?Number(m[1]):null}
function animatePercentText(el,from,to){
 if(!Number.isFinite(from)||!Number.isFinite(to)||from===to)return;
 const direction=Math.sign(to-from),interval=clamp(880/Math.abs(to-from),0,130);
 let value=from,last=null;
 el.textContent=value+'%';
 const tick=now=>{
  if(!el.isConnected)return;
  if(!motionEnabled()){el.textContent=to+'%';return}
  if(last===null)last=now;
  if(now-last>=interval){value+=direction;el.textContent=value+'%';last=now}
  if(value!==to)requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
}
function captureHabitCell(el){
 if(!el)return null;
 const cs=getComputedStyle(el);
 return {backgroundColor:cs.backgroundColor,borderColor:cs.borderColor,color:cs.color};
}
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
  const percentages=new Map(motionElements('[data-percent-key]').map(el=>[el.dataset.percentKey,percentNumber(el)]));
  const habitFills=new Map(motionElements('[data-habit-key]').map(card=>{
    const el=card.querySelector('.habit-cal-progress>span'),parent=el?.parentElement;
    const width=parent?.getBoundingClientRect().width||0;
    return [card.dataset.habitKey,{target:el?.style.width,current:width?clamp(el.getBoundingClientRect().width/width*100,0,100)+'%':el?.style.width}];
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
  return {view:previousRenderedView,context:previousMotionContext,fills,metrics,habits,rows,goals,goalDots,checkin,percentages,habitFills,habitToggleSnapshot};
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
    if(prev?.target&&now&&(prev.target!==now||Math.abs(parseFloat(prev.current)-parseFloat(now))>.1)){
      playMotion(el,[{[prop]:prev.current},{[prop]:now}],{duration:sel==='.bottle-liquid'?860:680,easing:'cubic-bezier(.16,.74,.25,1)'});
      lightChangedPanel(el);
      if(sel==='.bottle-liquid')el.parentElement?.classList.add('water-in-motion');
    }
  }));
  motionElements('[data-percent-key]').forEach(el=>{
    const from=old.percentages?.get(el.dataset.percentKey),target=percentNumber(el);
    if(from!==null&&target!==null&&from!==undefined)animatePercentText(el,from,target);
  });
  motionElements('[data-habit-key]').forEach(card=>{
    const prev=old.habitFills?.get(card.dataset.habitKey),el=card.querySelector('.habit-cal-progress>span'),now=el?.style.width;
    if(prev?.current&&now&&Math.abs(parseFloat(prev.current)-parseFloat(now))>.1)
       playMotion(el,[{width:prev.current},{width:now}],{duration:clamp(Math.abs(parseFloat(prev.current)-parseFloat(now))*130,360,880),easing:'cubic-bezier(.32,.02,.24,1)'});
  });
  motionElements('.metric,.habit-cal-rate>strong,.trend-stat,.wheel-average strong,.trend-detail>strong').forEach((el,i)=>{
    if(!el.hasAttribute('data-percent-key')&&old.metrics[i]!==undefined&&old.metrics[i]!==el.textContent){
      playMotion(el,[{opacity:.38,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.19,.78,.25,1)'});
      lightChangedPanel(el);
    }
  });
  motionElements('[data-action="habit-day-toggle"]').forEach(el=>{
    const was=old.habits.get(el.dataset.id+':'+el.dataset.date),now=el.getAttribute('aria-pressed');
    if(was!==undefined&&was!==now){
      const snapshot=old.habitToggleSnapshot,key=el.dataset.id+':'+el.dataset.date;
      const before=snapshot?.key===key?snapshot.style:null,after=captureHabitCell(el);
      if(before&&after)playMotion(el,[{...before,transform:'scale(.97)'},{...after,transform:'scale(1)'}],{duration:650,easing:'cubic-bezier(.25,.04,.25,1)'});
      else playMotion(el,[{opacity:.7,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:550});
      playMotion(el.querySelector('small'),[{opacity:0,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],{duration:540});
    }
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
  if(!el||el.disabled||el.getAttribute('aria-disabled')==='true'||el.matches?.('[data-action="habit-day-toggle"]')||el.closest?.('.study-node-open[data-action="study-focus"],.study-node-open[data-action="study-toggle"]'))return;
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
  if(studyTab==='chatgpt'&&chatGPTNative&&!chatGPTState&&!chatGPTBusy&&!chatGPTError)queueMicrotask(()=>{if(view==='study'&&studyTab==='chatgpt'&&!chatGPTState&&!chatGPTBusy)chatGPTLoad()});
}
let navigationGeneration=0,activeSectionTransition=null,sectionMotion=null;
function commitView(id){
 if(view==='pomodoro'&&id!=='pomodoro')pomoSettingsOpen=false;
 if(!['week','today'].includes(id))clearActivitySelection();
 if(id==='week'&&view==='today')setCalendarAnchor(selected);
 if(id==='study')openStudySection();
 view=id;render();if(id==='notes')sync();window.scrollTo(0,0);appUpdateFullButton();
}
function clearSwipeVisual(el){
 if(!el)return;
 el.classList.remove('section-dragging');el.style.removeProperty?.('--swipe-offset');
}
async function navigateView(id,options={}){
 if(!Object.hasOwn(titles,id))return;
 const oldMain=$('.main'),generation=++navigationGeneration,root=document.documentElement;
 if(activeSectionTransition){activeSectionTransition.skipTransition?.();activeSectionTransition=null}
 if(sectionMotion){sectionMotion.cancel?.();sectionMotion=null}
 if(id===view){clearSwipeVisual(oldMain);delete root.dataset.sectionTransition;window.scrollTo(0,0);return}
 const direction=nav.findIndex(n=>n[0]===id)>nav.findIndex(n=>n[0]===view)?1:-1;
 const lateral=!!options.swipe||window.innerWidth<=760;
 if(lateral&&motionEnabled()&&typeof document.startViewTransition==='function'&&oldMain){
  // Captura ambas vistas y las desplaza simultáneamente en el compositor.
  root.dataset.sectionTransition=direction>0?'next':'prev';
  let transition;
  try{
   transition=document.startViewTransition(()=>{
    if(generation!==navigationGeneration)return;
    clearSwipeVisual(oldMain);commitView(id);
   });
   activeSectionTransition=transition;
   transition.ready?.catch(()=>{});
   await transition.finished;
   if(generation===navigationGeneration){activeSectionTransition=null;delete root.dataset.sectionTransition}
   return;
  }catch{
   if(generation!==navigationGeneration)return;
   activeSectionTransition=null;delete root.dataset.sectionTransition;
   if(view===id)return;
  }
 }
 if(lateral&&motionEnabled()){
  // Respaldo para WebView/Chromium antiguo: sale y entra en el mismo eje del dedo.
  root.dataset.sectionTransition=direction>0?'next':'prev';
  const x=Number(options.offset)||0;
  clearSwipeVisual(oldMain);
  sectionMotion=playMotion(oldMain,[{transform:'translate3d('+x+'px,0,0)',opacity:1},{transform:'translate3d('+(-direction*82)+'%,0,0)',opacity:.10}],{duration:210,easing:'cubic-bezier(.32,.05,.52,1)',fill:'forwards'});
  if(sectionMotion?.finished)try{await sectionMotion.finished}catch{}
  if(generation!==navigationGeneration)return;
  sectionMotion=null;commitView(id);
  sectionMotion=playMotion($('.main'),[{transform:'translate3d('+(direction*72)+'%,0,0)',opacity:.25},{transform:'translate3d(0,0,0)',opacity:1}],{duration:330,easing:'cubic-bezier(.16,.82,.22,1)',fill:'none'});
  if(sectionMotion?.finished)try{await sectionMotion.finished}catch{}
  if(generation===navigationGeneration){sectionMotion=null;delete root.dataset.sectionTransition}
  return;
 }
 clearSwipeVisual(oldMain);delete root.dataset.sectionTransition;
 const departure=playMotion(oldMain,[{opacity:1,transform:'translate3d(0,0,0)'},{opacity:.10,transform:'translate3d(0,-9px,0)'}],{duration:140,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
 if(departure?.finished)try{await departure.finished}catch{}
 if(generation===navigationGeneration)commitView(id);
}
// El contenido acompaña al dedo y vuelve suavemente al cancelar. No intercepta mapas, formularios ni scroll vertical.
function swipeDestination(current,dx,dy){
 if(Math.abs(dx)<65||Math.abs(dx)<Math.abs(dy)*1.55)return null;
 const index=nav.findIndex(n=>n[0]===current);
 return index<0?null:nav[index+(dx<0?1:-1)]?.[0]||null;
}
let sectionSwipe=null,suppressSwipeClickUntil=0;
function swipeAllowed(target){
 if(!target?.closest?.('.main')||target.closest('button,input,select,textarea,a,label,[contenteditable],dialog,.study-board,.study-viewport,.pomo-mini,.pomo-settings-panel,.top-nav,.activity-dock'))return false;
 if(modal?.open||pomoEnsure().alarm||activeSectionTransition||sectionMotion)return false;
 for(let el=target;el&&el!==app;el=el.parentElement){
  if(el.scrollWidth>el.clientWidth+3&&/^(auto|scroll)$/.test(window.getComputedStyle(el).overflowX))return false;
 }
 return true;
}
function resetSectionSwipe(s,animate=true){
 if(!s?.main)return;
 const el=s.main;
 clearSwipeVisual(el);
 if(animate&&s.offset&&el.isConnected)playMotion(el,[{transform:'translate3d('+s.offset+'px,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:220,easing:'cubic-bezier(.18,.82,.28,1)'});
}
app.addEventListener('touchstart',e=>{
 if(sectionSwipe)resetSectionSwipe(sectionSwipe);sectionSwipe=null;
 if(e.touches.length!==1||!(window.innerWidth<=850||window.matchMedia('(pointer: coarse)').matches)||!swipeAllowed(e.target))return;
 const t=e.touches[0];if(t.clientX<18||t.clientX>window.innerWidth-18)return;
 sectionSwipe={id:t.identifier,x:t.clientX,y:t.clientY,start:Date.now(),view,main:$('.main'),locked:false,offset:0};
},{passive:true});
app.addEventListener('touchmove',e=>{
 if(!sectionSwipe)return;
 const s=sectionSwipe;
 if(e.touches.length!==1||s.view!==view||s.main?.isConnected===false){resetSectionSwipe(s);sectionSwipe=null;return}
 const t=e.touches[0];if(t.identifier!==s.id){resetSectionSwipe(s);sectionSwipe=null;return}
 const dx=t.clientX-s.x,dy=t.clientY-s.y;
 if(!s.locked&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.15){sectionSwipe=null;return}
 if(Math.abs(dx)>15&&Math.abs(dx)>Math.abs(dy)*1.3)s.locked=true;
 if(s.locked){
  if(e.cancelable)e.preventDefault();
  if(motionEnabled()&&s.main){
   const canMove=swipeDestination(s.view,Math.sign(dx)*100,0);
   const limit=window.innerWidth*(canMove ? .39 : .10),offset=Math.sign(dx)*limit*(1-Math.exp(-Math.abs(dx)/(window.innerWidth*.36)));
   s.offset=offset;s.main.classList.remove('view-enter');s.main.classList.add('section-dragging');s.main.style.setProperty('--swipe-offset',offset+'px');
  }
 }
},{passive:false});
app.addEventListener('touchend',e=>{
 const s=sectionSwipe;sectionSwipe=null;
 if(!s)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===s.id);
 if(!t||s.view!==view||Date.now()-s.start>1700||e.touches.length){resetSectionSwipe(s);return}
 const next=swipeDestination(view,t.clientX-s.x,t.clientY-s.y);
 if(next){suppressSwipeClickUntil=Date.now()+300;navigateView(next,{swipe:true,offset:s.offset})}
 else resetSectionSwipe(s);
},{passive:true});
app.addEventListener('touchcancel',()=>{resetSectionSwipe(sectionSwipe);sectionSwipe=null},{passive:true});
app.addEventListener('click',e=>{if(Date.now()<suppressSwipeClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
const titles={today:['Hoy','Organiza tus tareas y cuida tus rutinas.'],week:['Calendario','Organiza tus tareas por semana o por mes.'],report:['Resumen mensual','Mira tu progreso durante el mes.'],goals:['Metas','Convierte tus objetivos en pasos concretos.'],notes:['Notas','Un lugar para guardar tus ideas.'],study:['Estudio','Conecta tus ideas y organiza lo que aprendes.'],pomodoro:['Pomodoro','Alterna períodos de concentración y descanso.'],life:['Mi vida','Revisa tu equilibrio personal y tu progreso.'],settings:['Ajustes','Personaliza CopiPlanner y conecta tus dispositivos.']};
function render(){const noteFocus=document.activeElement?.closest?.('[data-form="note"]')?{name:document.activeElement.name,start:document.activeElement.selectionStart,end:document.activeElement.selectionEnd,owner:key()}:null;const oldMotion=captureAppMotion(),oldStudy=motionEnabled()?studySceneSnapshot():null;applyTheme();syncDesktopHeaderMode();pomoEnsure();const [title,subtitle]=titles[view];commitPlannerMarkup('<div class="shell"><header class="app-header"><div class="app-header-inner"><button class="logo brand-home" data-action="nav" data-id="today" aria-label="CopiPlanner, ir a Hoy"><span class="logo-mark"><img class="copito-mark" src="logo-copito.png?v=0.10.13" alt="" width="42" height="42" decoding="async" draggable="false"></span><span class="brand-name side-nav-label">CopiPlanner</span><small class="version-label side-nav-label" title="Versión activa">V'+APP_VERSION+'</small></button><nav class="nav top-nav" aria-label="Navegación principal">'+nav.map(([id,ic,label])=>'<button data-action="nav" data-id="'+id+'" aria-label="'+esc(label)+'" class="'+(view===id?'active':'')+'" '+(view===id?'aria-current="page"':'')+'><span class="symbol top-nav-glyph" aria-hidden="true">'+ic+'</span>'+sideIcon(id)+(id==='report'?'<span class="report-nav-full side-nav-label">Resumen mensual</span><span class="report-nav-short">Resumen</span>':'<span class="side-nav-label">'+label+'</span>')+'</button>').join('')+'</nav><div class="header-tools"><button type="button" class="day-night-toggle" data-action="theme-mode" aria-label="'+(displayMode(st.settings)==='day'?'Activar modo noche':'Activar modo día')+'" title="'+(displayMode(st.settings)==='day'?'Activar modo noche':'Activar modo día')+'"><span class="top-mode-glyph" aria-hidden="true">'+(displayMode(st.settings)==='day'?'☀':'☾')+'</span>'+sideIcon(displayMode(st.settings)==='day'?'sun':'moon')+'<span class="mode-label side-nav-label">'+(displayMode(st.settings)==='day'?'Día':'Noche')+'</span></button>'+appFullButton()+'<div class="header-status status"><span class="dot"></span><span data-cloud-status>'+esc(cloudStatus)+'</span></div></div></div></header><main class="main '+(view==='pomodoro'?'pomo-view ':'')+(selectedActivities().length&&['week','today'].includes(view)?'selection-active':'')+'"><header class="topbar"><div><h1'+(view==='today'?' data-chile-greeting':'')+'>'+esc(view==='today'?plannerGreeting():title)+'</h1><p class="muted">'+subtitle+'</p></div><div class="top-actions">'+(view==='today'?'<div class="date-navigation">'+btn('‹','day-prev','icon-btn','aria-label="Día anterior"')+'<input type="date" id="day-picker" value="'+selected+'" aria-label="Fecha">'+btn('›','day-next','icon-btn','aria-label="Día siguiente"')+'</div>':'')+(['report','study','pomodoro'].includes(view)?'':btn('+ Tarea','task-add','btn'))+'</div></header>'+(conflict?'<div class="banner"><strong>Hay cambios distintos en otros datos del PC y el celular.</strong><p>Las notas se combinan por separado. Elige qué versión conservar para los demás datos. Puedes exportar un respaldo antes de decidir.</p><div class="row wrap">'+btn('Usar la nube','conflict-remote')+btn('Conservar este dispositivo','conflict-local','btn')+btn('Exportar local','export')+'</div></div>':'')+({today:todayView,week:weekView,report:reportView,goals:goalsView,study:studyView,pomodoro:pomodoroView,notes:notesView,life:lifeView,settings:settingsView}[view]())+'</main><div id="activity-selection-root">'+(['week','today'].includes(view)?activitySelectionDock():'')+'</div><div id="pomo-mini-root">'+pomoMiniMarkup()+'</div></div>');bindDesktopHeaderLayout();const navBar=$('.top-nav'),activeNav=$('.top-nav button.active');if(!desktopSidebar()&&navBar&&activeNav&&navBar.scrollWidth>navBar.clientWidth){const offset=activeNav.getBoundingClientRect().left-navBar.getBoundingClientRect().left;navBar.scrollLeft=Math.max(0,offset-(navBar.clientWidth-activeNav.offsetWidth)/2)}finishRender(oldMotion,oldStudy);pomoPositionMini();pomoSceneMount();restoreDesktopHeaderAnimations();pomoPaint();pomoAlarmUI();if(noteFocus&&view==='notes'&&noteFocus.owner===key()){const el=$('[data-form="note"]')?.elements[noteFocus.name];if(el){el.focus({preventScroll:true});try{el.setSelectionRange(noteFocus.start,noteFocus.end)}catch{}}}}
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
function noteModal(id){
 const original=st.notes.find(x=>x.id===id);if(!original)return;
 const start=syncClone(original),owner=key();
 showModal('Editar nota','<label>Título<input name="title" value="'+esc(start.title)+'" required></label><label>Contenido<textarea name="text" required>'+esc(start.text)+'</textarea></label>',v=>{
  if(owner!==key())return false;
  if(!v.title.trim()||!v.text.trim()){toast('Escribe un título y contenido.');return false}
  const edited={...start,title:v.title.trim(),text:v.text};
  if(syncEqual(edited,start))return;
  const latest=st.notes.find(n=>n.id===id);
  if(!latest||!syncEqual(latest,start)){
   change(s=>{s.notes=mergeSyncNotes(noteSignatures([start]),[edited],s.notes)});
   toast('Se conservó tu edición y los cambios del otro dispositivo.');
  }else change(s=>{const n=s.notes.find(x=>x.id===id);if(n)Object.assign(n,edited)});
 },()=>{if(owner===key())change(s=>s.notes=s.notes.filter(x=>x.id!==id))});
}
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
case 'theme-mode':{
 const inSettings=view==='settings';
 change(s=>{s.settings.themeMode=displayMode(s.settings)==='day'?'night':'day'},inSettings);
 if(!inSettings){applyTheme();const mode=displayMode(st.settings),label=mode==='day'?'Activar modo noche':'Activar modo día';el.setAttribute('aria-label',label);el.title=label;el.innerHTML='<span aria-hidden="true">'+(mode==='day'?'☀':'☾')+'</span><span class="mode-label">'+(mode==='day'?'Día':'Noche')+'</span>'}
 break;
}
case 'app-fullscreen':await appToggleFull();break;
case 'pomo-toggle':pomoAction('toggle');break;
case 'pomo-test-sound':await pomoTestSound();break;
case 'pomo-settings-panel':pomoToggleSettings();break;
case 'pomo-phase':pomoAction('phase',id);break;
case 'pomo-reset':pomoAction('reset');break;
case 'pomo-skip':pomoAction('skip');break;
case 'pomo-dismiss':pomoAction('dismiss');break;
case 'study-tab':chatGPTOpenTab(id);break;
case 'chatgpt-settings':chatGPTOpenTab();break;
case 'chatgpt-connect':await chatGPTConnect();break;
case 'chatgpt-add-account':await chatGPTConnect(true);break;
case 'chatgpt-sign-out':if(confirm('¿Cerrar la sesión de ChatGPT en CopiPlanner?'))await chatGPTDisconnect();break;
case 'chatgpt-models':await chatGPTLoadModels();break;
case 'chatgpt-clear':if(!chatGPTBusy){if(chatGPTStudy)await chatGPTHistoryAction('new');else{resetChatGPTConversation();paintChatGPT()}}break;
case 'chatgpt-open-chat':await chatGPTHistoryAction('open',id);break;
case 'chatgpt-delete-chat':if(chatGPTChatId&&confirm('¿Eliminar este chat local de CopiPlanner? No se eliminará de tu cuenta oficial de ChatGPT.'))await chatGPTHistoryAction('delete');break;
case 'chatgpt-import':if(confirm('Importa una copia local de tus conversaciones. Selecciona los archivos conversations.json (o conversations-*.json) de tu exportación de ChatGPT ya descomprimida. No se enviarán a OpenAI durante la importación.'))await chatGPTHistoryAction('import');break;
case 'chatgpt-export-help':await chatGPTCall('chatGPTExportHelp').catch(e=>toast(e.message));break;
case 'chatgpt-menu':chatGPTMenuOpen=!chatGPTMenuOpen;{const panel=$('#chatgpt-account-drawer'),button=$('[data-action="chatgpt-menu"]');if(panel){panel.classList.toggle('expanded',chatGPTMenuOpen);panel.inert=!chatGPTMenuOpen}if(button){button.setAttribute('aria-expanded',String(chatGPTMenuOpen));button.textContent='Cuenta '+(chatGPTMenuOpen?'⌃':'⌄')}}break;
case 'chatgpt-list-toggle':chatGPTListOpen=!chatGPTListOpen;paintChatGPT(false);break;
case 'chatgpt-list-more':chatGPTListLimit+=60;{const list=$('#chatgpt-history-list');if(list)list.innerHTML=chatGPTListMarkup()}break;
case 'chatgpt-older':chatGPTVisibleMessages+=100;paintChatGPT(false);break;
case 'chatgpt-attach':await chatGPTAttach();break;
case 'chatgpt-remove-file':await chatGPTAttach(id);break;
case 'chatgpt-map':await chatGPTGenerateMap();break;
case 'chatgpt-map-save':chatGPTSaveMap();break;
case 'chatgpt-map-discard':chatGPTMapPreview=null;paintChatGPT(false);break;
case 'chatgpt-stop':if(chatGPTNative)await chatGPTCall('chatGPTCancel').catch(chatGPTHandleError);break;
case 'chatgpt-usage':if(chatGPTNative)await chatGPTCall('chatGPTUsage').catch(e=>toast(e.message));break;
case 'chatgpt-draft':chatGPTDraft=id||'';paintChatGPT();$('#chatgpt-prompt')?.focus();break;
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
case 'year-now':year=Number(today().slice(0,4));render();break;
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
case 'theme':if(themes[Number(id)])change(s=>{s.settings.themeMode=displayMode(s.settings);s.settings.theme=Number(id);s.settings.reelPalette='';s.settings.modeColors={};for(const k of paletteFields)s.settings[k]=''});break;
case 'theme-reel':{const p=reelPalettes.find(p=>p.id===id);if(p)change(s=>applyReelPalette(s.settings,p));break}
case 'reset-colors':change(s=>{s.settings.modeColors={};const p=activeReelPalette(s.settings);if(p)applyReelPalette(s.settings,p);else{for(const k of paletteFields)s.settings[k]='';s.settings.reelPalette=''}});break;
case 'demo':if(confirm('¿Añadir tareas y hábitos de ejemplo? No se eliminan tus datos.'))sample();break;
case 'reset-data':if(confirm('¿Borrar todos los datos de este perfil? Esta acción se sincronizará si estás conectado.'))change(()=>{st=blank();hiddenCategories.clear();clearActivitySelection()});break;
case 'export':{const blob=new Blob([JSON.stringify(st,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='copiplanner-respaldo-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break}
case 'sync-now':await sync();break;
case 'notes-import-local':importLocalNotes();break;
case 'logout':await logout();break;
case 'conflict-remote':if(saving){toast('Espera a que termine la sincronización.');break}if(conflict&&confirm('¿Conservar los demás datos de la nube? Tus notas se mantendrán combinadas.')){const remote=normalize(conflict.data),notes=st.notes;revision=conflict.revision;st={...remote,notes};rememberSyncBase(remote,revision,false);dirty=!syncDataEqual(st,remote);conflict=null;clearActivitySelection();persist();setCloudStatus(dirty?'Cambios pendientes':'Sincronizado');render();if(dirty)await sync()}break;
case 'conflict-local':if(saving){toast('Espera a que termine la sincronización.');break}if(conflict&&confirm('¿Enviar los demás datos locales? Se reemplazarán esos datos en la nube; las notas se mantendrán combinadas.')){revision=conflict.revision;rememberSyncBase(normalize(conflict.data),revision,false);conflict=null;dirty=true;persist();render();await sync()}break;
}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&['week','today'].includes(view)&&selectedActivityIDs.size&&!modal.open){clearActivitySelection();refreshSelectionUI()}});
app.addEventListener('input',e=>{const noteForm=e.target.closest?.('[data-form="note"]');if(noteForm){saveNotesDraft(noteForm);return}if(e.target.id==='chatgpt-history-search'){chatGPTQuery=e.target.value;chatGPTListLimit=60;const list=$('#chatgpt-history-list');if(list)list.innerHTML=chatGPTListMarkup();return}if(e.target.id==='chatgpt-prompt'){chatGPTDraft=e.target.value;return}if(e.target.id==='pomo-volume'){const out=$('#pomo-volume-value');if(out)out.textContent=e.target.value+'%';return}if(e.target.matches('[data-wheel]')){
  const inputs=[...app.querySelectorAll('[data-wheel]')],values={...st.wheel};
  for(const input of inputs)values[input.dataset.wheel]=clamp(input.value,1,10);
  const label=[...app.querySelectorAll('[data-wheel-label]')].find(x=>x.dataset.wheelLabel===e.target.dataset.wheel);if(label)label.textContent=e.target.value;
  e.target.style.setProperty('--range-fill',((Number(e.target.value)-1)/9*100)+'%');
  const preview=$('#radar-preview');if(preview)preview.innerHTML=radar(values);
  const average=$('[data-wheel-average]');if(average)average.textContent=numberES(Math.round(wheelAverage(values)*10)/10);
}});
app.addEventListener('change',async e=>{const el=e.target,a=el.dataset.action,id=el.dataset.id;if(el.id==='chatgpt-account'){await chatGPTSwitchAccount(el.value);return}if(el.id==='chatgpt-model'){chatGPTModel=el.value;paintChatGPT(false);return}if(el.id==='desktop-header-mode'){setDesktopNavigation(el.value);return}if(el.id==='desktop-side-behavior'){setDesktopSideOption('behavior',el.value);return}if(el.id==='desktop-side-appearance'){setDesktopSideOption('appearance',el.value);return}if(el.id==='pomo-pond-light'){const pondLight=normalizePondLight(el.value);change(s=>{s.settings.pomodoro={...pomoPrefs(),pondLight}},false);applyPondLight($('#pomo-scene'),pondLight,chileClock().decimalHour);return}if(el.id==='pomo-scene-choice'){selectPomodoroScene(el.value);return}if(el.id==='hero-scene-choice'){selectHeroScene(el.value);return}if(el.id==='pomo-dock-position'){pomoSetDockCorner(el.value);return}if(el.id==='light-style'){change(s=>{s.settings.lightStyle=el.value==='mono'?'mono':'dual'},false);applyTheme();return}if(el.matches?.('.checkin-option input[type=radio]'))pulseMotion(el.nextElementSibling,true);if(el.id==='report-day-picker'&&el.value){setReportDay(el.value);return}if(el.id==='day-picker'&&el.value){selected=el.value;render();return}
if(a==='task-toggle')change(s=>{let t=s.tasks.find(t=>t.id===id);if(t)t.done=el.checked});
if(a==='habit-toggle')change(s=>{let h=s.habits.find(h=>h.id===id);h.done=el.checked?[...new Set([...h.done,selected])]:h.done.filter(d=>d!==selected)});
if(a==='step-toggle')change(s=>{let step=s.goals.find(g=>g.id===id)?.steps.find(z=>z.id===el.dataset.step);if(step)step.done=el.checked});
if(el.id==='import-file'&&el.files[0]){try{let v=JSON.parse(await el.files[0].text());if(!validBackup(v))throw Error('Archivo inválido');if(confirm('¿Reemplazar los datos de este perfil por el respaldo?'))change(()=>{st=normalize(v);hiddenCategories.clear();clearActivitySelection()})}catch{toast('No se pudo importar. Usa un respaldo válido de CopiPlanner.')}el.value=''}});
app.addEventListener('submit',async e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const values=Object.fromEntries(new FormData(f)),a=f.dataset.form;
if(a==='chatgpt-send'){await chatGPTSend(values.prompt);return}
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
if(a==='note'){if(!values.title.trim()||!values.text.trim()){toast('Escribe un título y contenido.');return}localStorage.removeItem(notesDraftKey());change(s=>s.notes.unshift({id:uid(),title:values.title.trim(),text:values.text,date:today()}));toast(session?'Nota guardada · sincronizando':'Nota guardada en este dispositivo')}
if(a==='wheel'){change(s=>areas.forEach(a=>s.wheel[a]=clamp(values[a],1,10)));toast('Evaluación guardada')}
if(a==='appearance'){localStorage.setItem(motionUpgradeKey,'chosen');change(s=>{
 const settings=s.settings,mode=displayMode(settings),colors=Object.fromEntries(paletteFields.filter(k=>colorOK(values[k])).map(k=>[k,values[k]]));
 Object.assign(settings,{name:values.name,radius:+values.radius,glass:+values.glass,motionMode:values.motionMode,lightStyle:values.lightStyle==='mono'?'mono':'dual'});
 if(mode===modeFromBase(settings))Object.assign(settings,colors);
 else settings.modeColors={...settings.modeColors,[mode]:colors};
 });toast('Apariencia guardada')}
if(a==='pomodoro-settings'){pomoSaveSettings(values);toast('Ajustes de Pomodoro guardados')}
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
async function request(path,opts={},token=''){if(!config.url||!config.apiKey)throw Error('Configura primero Supabase en Ajustes.');const headers={apikey:config.apiKey,'Content-Type':'application/json',...opts.headers};if(token)headers.Authorization='Bearer '+token;const response=await fetch(config.url+path,{...opts,headers});let body;const raw=await response.text();try{body=raw?JSON.parse(raw):null}catch{body=raw}if(!response.ok){const error=new Error(body?.msg||body?.message||body?.error_description||'No se pudo conectar ('+response.status+')');error.status=response.status;error.code=typeof body?.code==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(body.code)?body.code:'';throw error}return body}
function saveSession(token){session={...token,expires_at:token.expires_at||Math.floor(Date.now()/1000)+(token.expires_in||3600)};localStorage.setItem('orbita-auth',JSON.stringify(session))}
async function accessToken(){if(!session)throw Error('Inicia sesión.');if(session.expires_at>Math.floor(Date.now()/1000)+60)return session.access_token;if(!refreshPromise)refreshPromise=(async()=>{let token=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});saveSession(token);return token.access_token})().finally(()=>refreshPromise=null);return refreshPromise}
async function auth(email,password,mode){if(saving)return;setCloudStatus('Conectando…');try{let token=await request(mode==='signup'?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});if(!token.access_token){toast('Cuenta creada. Revisa tu correo de confirmación y luego inicia sesión.');setCloudStatus('Confirma tu correo');return}saveSession(token);hiddenCategories.clear();clearActivitySelection();const existing=getJSON(key(),null);st=normalize(existing||blank());dirty=getJSON(key()+'-dirty',false);revision=getJSON(key()+'-rev',0);syncBase=loadSyncBase();syncLimited=false;syncErrorDetail='';conflict=null;render();await sync(true);toast('Sesión iniciada.')}catch(error){setCloudStatus('No conectado');toast(error.message)}}
async function logout(){if(dirty||saving){await sync();if(dirty||saving){toast('Sin resolver los cambios pendientes. Exporta un respaldo y resuelve la sincronización antes de cerrar sesión.');return}}
saving=true;try{await request('/auth/v1/logout',{method:'POST'},await accessToken())}catch{/* Local logout still works offline. */}session=null;saving=false;hiddenCategories.clear();clearActivitySelection();localStorage.removeItem('orbita-auth');st=normalize(getJSON(key(),blank()));dirty=false;revision=0;syncBase=null;syncLimited=false;syncErrorDetail='';conflict=null;setCloudStatus('En este dispositivo');render();toast('Sesión cerrada en este dispositivo.')}
function syncFailureDetail(err,stage){
 const status=Number(err?.status)||0,code=err?.code&&/^[a-zA-Z0-9_-]{1,60}$/.test(err.code)?' · '+err.code:'';
 const prefix='['+stage+(status?' HTTP '+status:'')+code+'] ';
 if(status===401)return prefix+'La sesión no es válida o ha expirado. Conserva un respaldo antes de reconectar tu cuenta.';
 if(status===403)return prefix+'La cuenta no tiene permiso para esta operación.';
 if(status===404)return prefix+'No se encontró el proyecto o la tabla de sincronización.';
 if(status===429)return prefix+'Demasiadas solicitudes. Vuelve a intentar en unos minutos.';
 if(status>=500)return prefix+'El servidor no respondió correctamente. Vuelve a intentar.';
 if(status)return prefix+'El servidor rechazó la operación. Comparte este código de diagnóstico.';
 if(err?.code==='NOTES_FORMAT')return prefix+'Las notas de la nube tienen un formato inesperado. No se sobrescribió nada.';
 if(err?.code==='LOCAL_NOTES_FORMAT')return prefix+'Las notas locales tienen un formato inesperado. Exporta un respaldo.';
 if(err?.code==='ROW_FORMAT')return prefix+'El formato de los datos de la nube no permite una actualización segura.';
 if(err?.name==='QuotaExceededError')return prefix+'El almacenamiento local está lleno.';
 if(err?.name==='TypeError'&&/fetch|network|load failed/i.test(err?.message||''))return prefix+'No se logró conectar con Supabase. Revisa tu conexión.';
 const line=String(err?.stack||'').match(/app\.js(?::|\?[^:]*:)(\d+):\d+/)?.[1];
 return prefix+'Error '+String(err?.name||'Error').replace(/[^a-zA-Z0-9_-]/g,'')+(line?' · línea '+line:'')+'. Comparte este código de diagnóstico.';
}
async function sync(firstLogin=false){
 if(!session||saving)return;
 if(!navigator.onLine){setCloudStatus('Sin conexión · cambios locales');return}
 saving=true;syncErrorDetail='';if(dirty||cloudStatus!=='Sincronizado')setCloudStatus('Sincronizando…');
 let rerender=false,notesOnly=false,retry=false,stage='Autenticación';
 try{
  const token=await accessToken(),userId=session.user.id,path='/rest/v1/planner_state',filter='?user_id=eq.'+encodeURIComponent(userId);
  stage='Lectura';const remote=(await request(path+filter+'&select=data,revision',{method:'GET'},token))?.[0];
  stage='Validación de notas';
  if(!validSyncNotes(st.notes))throw Object.assign(Error('Notas locales inválidas'),{code:'LOCAL_NOTES_FORMAT'});
  if(remote&&(!remote.data||typeof remote.data!=='object'||Array.isArray(remote.data)))throw Object.assign(Error('Fila inválida'),{code:'ROW_FORMAT'});
  if(remote&&Object.hasOwn(remote.data,'notes')&&!validSyncNotes(remote.data.notes))throw Object.assign(Error('Notas remotas inválidas'),{code:'NOTES_FORMAT'});
  if(!remote){
   syncLimited=false;
   if(firstLogin===true&&!dirty){
    const guest=getJSON('orbita-guest',null);
    if(guest&&validBackup(guest)&&(guest.tasks.length||guest.habits.length||guest.notes.length||guest.studyMaps?.length||guest.goals.length||guest.streaks.length||Object.keys(guest.records).length||JSON.stringify(normalizeCategories(guest.categories))!==JSON.stringify(normalizeCategories(defaultCategories)))&&confirm('No hay datos en esta cuenta. ¿Copiar tu Planner local a la nube?')){
     st=normalize(guest);dirty=true;rerender=true;
     try{localStorage.setItem(key()+'-guest-notes-imported-v1',JSON.stringify(st.notes.map(noteSign)))}catch{}
    }
   }
   const snapshot=syncClone(st);stage='Creación de cuenta';
   try{await request(path,{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:userId,data:snapshot,revision:1})},token)}
   catch(err){if(err.status===409){retry=true;setCloudStatus('Reintentando');return}throw err}
   stage='Guardado local';revision=1;rememberSyncBase(snapshot,revision);dirty=!syncDataEqual(st,snapshot);conflict=null;persist();
  }else{
   stage='Combinación';
   const raw=syncClone(remote.data),local=syncClone(st),priorConflict=!!conflict;
   // Read legacy/incompatible planner fields without guessing or replacing them.
   let limited=!syncBackupValid(raw);
   const rawWithNotes={...raw,notes:raw.notes||[]};
   let cloud=rawWithNotes;
   if(!limited)try{cloud=normalize(raw)}catch{limited=true}
   // Una base limpia permite aceptar borrados recibidos de la nube. Si hay
   // un conflicto de una versión anterior sin base, se conservan ambas notas.
   const base=syncBase&&syncBase.revision===revision?syncBase:remote.revision===revision?makeSyncBase(cloud,revision):!dirty?makeSyncBase(local,revision):null;
   let result=limited?notesOnlyMerge(base,local,rawWithNotes):mergePlannerState(base,local,cloud,!!base?.blocked);
   // The combined state can also fail validation if any local legacy fields
   // were changed. Update notes only and retain all other cloud fields verbatim.
   if(!limited&&!syncBackupValid(result.cloud)){limited=true;cloud=rawWithNotes;result=notesOnlyMerge(base,local,rawWithNotes)}
   let accepted=cloud,acceptedRev=remote.revision;
   if(!syncDataEqual(result.cloud,cloud)){
    stage='Escritura';if(!limited)result.cloud.stamp=Date.now();const next=Number(remote.revision)+1;
    const rows=await request(path+filter+'&revision=eq.'+remote.revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data:result.cloud,revision:next})},token);
    if(!rows?.length){retry=true;setCloudStatus('Reintentando');return}
    accepted=result.cloud;acceptedRev=next;
   }
   stage='Aplicación local';const beforeApply=st;
   const later=rebaseSyncEdits(local,beforeApply,result.visible);
   // No cambies los demás datos en caso de una edición concurrente mientras
   // la petición estaba pendiente; mantén ambas notas incluso en ese caso.
   const visible=(limited||later.blocked)?{...beforeApply,notes:later.visible.notes}:later.visible;
   const blocked=(result.blocked||later.blocked)&&!syncGeneralEqual(visible,accepted);
   const generalChanged=!syncGeneralEqual(beforeApply,visible),noteChanged=!syncEqual(beforeApply.notes,visible.notes);
   // No reemplazar el objeto en cada consulta: así los formularios abiertos
   // de otras secciones conservan sus referencias si solo cambian notas.
   if(generalChanged)st=visible;else if(noteChanged)st.notes=visible.notes;
   st.stamp=Math.max(Number(st.stamp)||0,Number(accepted.stamp)||0);
   revision=acceptedRev;dirty=!syncDataEqual(st,accepted);
   rememberSyncBase(accepted,revision,blocked);
   syncLimited=limited;conflict=blocked&&!limited?{data:accepted,revision:acceptedRev}:null;
   if(generalChanged)clearActivitySelection();
   rerender=generalChanged||priorConflict!==!!conflict;
   notesOnly=noteChanged&&!rerender;
   persist();
  }
  const sameNotes=syncEqual(noteSignatures(st.notes),syncBase?.notes);
  setCloudStatus(syncLimited?(sameNotes?'Notas sincronizadas · otros datos requieren revisión':'Notas pendientes · otros datos requieren revisión'):conflict?(sameNotes?'Notas sincronizadas · resolver otros cambios':'Notas pendientes · resolver otros cambios'):dirty?'Cambios pendientes':'Sincronizado');
  // Los conflictos de otras secciones no bloquean nuevas notas.
  retry=dirty&&(!(conflict||syncLimited)||!sameNotes);
 }catch(err){syncErrorDetail=syncFailureDetail(err,stage);setCloudStatus('Sin sincronizar');if(firstLogin===true)toast(syncErrorDetail);console.warn('Sincronización:',syncErrorDetail)}
 finally{saving=false;if(rerender)render();else if(notesOnly&&view==='notes')refreshNotesUI();if(retry){clearTimeout(timer);timer=setTimeout(()=>sync(),700)}}
}
window.addEventListener('online',()=>sync());window.addEventListener('offline',()=>setCloudStatus(session?'Sin conexión · cambios locales':'En este dispositivo'));
window.addEventListener('focus',()=>sync());document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
// En Notas, la otra pantalla se actualiza cada cinco segundos de uso activo.
let syncPollTicks=0;
setInterval(()=>{if(!document.hidden&&(view==='notes'||++syncPollTicks%3===0))sync()},5000);
const storedBeforeUpdate=getJSON(key(),null);
if(storedBeforeUpdate&&!storedBeforeUpdate.waterUnit&&!session){
  if(!localStorage.getItem(key()+'-v01-backup'))localStorage.setItem(key()+'-v01-backup',JSON.stringify(storedBeforeUpdate));
  persist();
}
motionPreference.addEventListener?.('change',()=>{if(effectiveMotionMode()==='auto')render()});
mobileCalendarQuery.addEventListener?.('change',()=>{if(view==='week')renderFilteredCalendar()});
document.addEventListener('pointerdown',()=>{const p=pomoEnsure();if(pomoPrefs().soundEnabled&&(p.status==='running'||p.alarm)&&pomoAudio?.state!=='running')pomoUnlockSound().then(ok=>{if(ok&&pomoEnsure().alarm){pomoSyncAlarmSound();pomoAlarmUI()}})},{passive:true});
render();initDesktopFullscreen();updateChileClock();setInterval(updateChileClock,500);pomoTick();setInterval(()=>pomoTick(),250);document.addEventListener('visibilitychange',()=>{if(!document.hidden){pomoTick();updateChileClock()}});if(session)sync();
if('serviceWorker' in navigator&&['http:','https:'].includes(location.protocol)){
  const sw=navigator.serviceWorker;let hadController=!!sw.controller,refreshing=false;
  sw.addEventListener('controllerchange',()=>{if(hadController&&!refreshing){refreshing=true;if(modal?.open||pomoEnsure().alarm||document.activeElement?.matches?.('input,textarea,select'))toast('Actualización lista. Cierra y vuelve a abrir la app al terminar.');else location.reload()}hadController=true});
  sw.register('./sw.js?v='+APP_VERSION,{updateViaCache:'none'}).then(reg=>reg.update()).catch(console.warn);
}

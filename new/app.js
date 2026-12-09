(()=>{
"use strict";
const KEY="peredышka.new.v1", DAY=86400000;
const CATS={
 breaks:{label:"Перерывы и отдых",icon:"☕",color:"#ffb36b",desc:"Небольшие паузы, чтобы выдохнуть."},
 water:{label:"Вода и гидратация",icon:"💧",color:"#77b7ff",desc:"Пей воду понемногу в течение дня."},
 eyes:{label:"Отдых для глаз",icon:"👀",color:"#a78bfa",desc:"Отведи взгляд от экрана."},
 exercise:{label:"Разминка и упражнения",icon:"🏃",color:"#68dfc0",desc:"Разомнись и дай телу движение."},
 focus:{label:"Работа и концентрация",icon:"🎯",color:"#f3d477",desc:"Помогает держать комфортный фокус."},
 habits:{label:"Полезные привычки",icon:"🌱",color:"#8edb91",desc:"Маленькие действия каждый день."},
 food:{label:"Питание и приёмы пищи",icon:"🍎",color:"#f58bb7",desc:"Вовремя позаботься о себе."},
 walk:{label:"Прогулки",icon:"🚶",color:"#79d6c6",desc:"Немного свежего воздуха."},
 breathing:{label:"Дыхание и расслабление",icon:"🧘",color:"#bd9bfa",desc:"Спокойное дыхание и перезагрузка."}
};
const SEEDS=[
["Мягкая передышка","breaks",55,"Пора немного отдохнуть. Встань, потянись и выдохни."],
["Стакан воды","water",45,"Самое время выпить немного воды."],
["Глазам нужен отдых","eyes",20,"Посмотри вдаль и дай глазам передышку."],
["Разомнись","exercise",60,"Пора подвигаться. Несколько простых движений — уже хорошо."],
["Фокус-сессия","focus",45,"Сделай короткую паузу между задачами."],
["Маленькая привычка","habits",1440,"Найди минутку для полезного действия."],
["Время поесть","food",240,"Проверь, не пора ли сделать перерыв на еду."],
["Небольшая прогулка","walk",90,"Выйди ненадолго на свежий воздух."],
["Спокойный вдох","breathing",30,"Сделай несколько спокойных вдохов и выдохов."]
];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fresh=()=>({scenarios:[],events:[],settings:{signal:65,voice:75,bg:25,font:1,motion:false,compact:false},pausedUntil:0,paused:false,dnd:false});
let state=load(),activeCategory="all",editingId=null,currentEvent=null,toastTimer=null;
function load(){try{let raw=localStorage.getItem(KEY);if(raw)return {...fresh(),...JSON.parse(raw)};let base=fresh();const legacy=JSON.parse(localStorage.getItem("perekur.plus.v3")||"null");if(legacy&&Array.isArray(legacy.reminders)){base.scenarios=legacy.reminders.map((r,i)=>({id:"migrated-"+(r.id||i),title:String(r.name||"Напоминание").slice(0,48),category:({smoke:"breaks",lunch:"food",warmup:"exercise",water:"water",eyes:"eyes"})[r.preset]||"breaks",interval:r.mode==="daily"?1440:r.mode==="hourly"?60:Math.max(1,Number(r.intervalMinutes)||45),message:String(r.text||"Пора сделать небольшую паузу."),active:!!r.enabled,nextAt:0,legacy:true}));base.settings.signal=Math.round((legacy.settings?.volume??.65)*100);base.settings.voice=75;base.settings.bg=25;}return base}catch{return fresh()}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function id(){return Math.random().toString(36).slice(2,10)}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function dateText(){return new Date().toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"})}
function fmt(ms){let n=Math.max(0,Math.floor(ms/1000)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"):String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}
function toast(s){let el=$("#toast");el.textContent=s;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function cat(k){return CATS[k]||CATS.breaks}
function seed(){return SEEDS.map((x,i)=>({id:"seed"+i,title:x[0],category:x[1],interval:x[2],message:x[3],active:false,seed:true,nextAt:0}))}
function allTemplates(){return seed()}
function startScenario(s){s.active=true;s.nextAt=Date.now()+s.interval*60000;s.lastStarted=Date.now();save();render();toast("Сценарий «"+s.title+"» запущен ✨")}
function stopScenario(s){s.active=false;s.nextAt=0;save();render();toast("Сценарий остановлен")}
function eventRecord(s,when=Date.now()){return {id:id(),scenarioId:s.id,title:s.title,category:s.category,message:s.message||cat(s.category).desc,at:when,status:"pending"}}
function ensureEvent(s){if(!state.events.some(e=>e.scenarioId===s.id&&e.status==="pending"))state.events.push(eventRecord(s,s.nextAt))}
function tick(){
 const now=Date.now();
 state.events.filter(e=>e.snooze&&e.status==="pending"&&e.at<=now).forEach(e=>{if(now-e.at>60000){e.status="missed";e.reason="Отложенное напоминание пропущено"}else if(state.paused||state.dnd){e.status="missed";e.reason=state.paused?"Пауза":"Не беспокоить"}else{e.status="shown";showReminder(e)}});
 if(state.paused&&state.pausedUntil&&now>=state.pausedUntil){state.paused=false;state.pausedUntil=0;save();toast("Пауза закончилась — продолжаем ✨") }
 state.scenarios.filter(s=>s.active).forEach(s=>{
   if(!s.nextAt)s.nextAt=now+s.interval*60000;
   if(now>=s.nextAt){
     let due=s.nextAt,missed=Math.floor((now-due)/(s.interval*60000));
     if(state.paused){s.nextAt=now+s.interval*60000}else if(state.dnd){state.events.push({...eventRecord(s,due),status:"missed",reason:"Не беспокоить"});s.nextAt=now+s.interval*60000}
     else if(missed>0){state.events.push({...eventRecord(s,due),status:"missed",reason:"Пропущено, пока вкладка была неактивна"});s.nextAt=now+s.interval*60000}
     else {let e=eventRecord(s,due);state.events.push(e);s.nextAt=now+s.interval*60000;showReminder(e)}
     save();
   }
 });
 renderHome();
}
function showReminder(e){currentEvent=e;$("#reminderArt").textContent=cat(e.category).icon;$("#reminderArt").style.background=cat(e.category).color+"22";$("#reminderTitle").textContent=e.title;$("#reminderText").textContent=e.message;$("#snoozeOptions").classList.remove("show");if(!$("#reminderDialog").open)$("#reminderDialog").showModal();beep();if(state.settings.voice>0&&"speechSynthesis"in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(e.message||e.title);u.lang="ru-RU";u.volume=Math.max(0,Math.min(1,state.settings.voice/100));speechSynthesis.speak(u)}if(!state.dnd&&"Notification"in window&&Notification.permission==="granted")new Notification(e.title,{body:e.message,tag:e.id});}
function beep(){let v=state.settings.signal/100;if(!v)return;try{let c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=740;g.gain.value=.07*v;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.22);o.onended=()=>c.close()}catch{}}
function complete(){if(!currentEvent)return;let e=state.events.find(x=>x.id===currentEvent.id);if(e)e.status="done";$("#reminderDialog").close();if("speechSynthesis"in window)speechSynthesis.cancel();save();render();toast("Отмечено. Молодец! ✨");currentEvent=null}
function snooze(min){if(!currentEvent)return;let s=state.scenarios.find(x=>x.id===currentEvent.scenarioId);let e=state.events.find(x=>x.id===currentEvent.id);if(e)e.status="snoozed";let copy={...currentEvent,id:id(),at:Date.now()+min*60000,status:"pending",snooze:true};state.events.push(copy);if(s)s.nextAt=Math.max(s.nextAt||0,copy.at+1000);$("#reminderDialog").close();save();render();toast("Напомним через "+min+" минут.");currentEvent=null}
function closeReminder(){if(currentEvent){let e=state.events.find(x=>x.id===currentEvent.id);if(e)e.status="dismissed"}$("#reminderDialog").close();if("speechSynthesis"in window)speechSynthesis.cancel();save();render();currentEvent=null}
function dayEvents(){return state.events.filter(e=>{const d=new Date(e.at),key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");return key===today()})}
function nav(view){$$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));$$(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));let names={home:"Хорошего ритма ✨",scenarios:"Найди свой ритм",schedule:"Всё по порядку",journal:"Твои маленькие победы",settings:"Настройки"};$("#pageTitle").textContent=names[view]||"Передышка";if(view==="schedule")renderSchedule();if(view==="journal")renderJournal();if(view==="scenarios")renderScenarios();if(view==="settings")renderSettings();window.scrollTo({top:0,behavior:"smooth"})}
function renderHome(){
 let active=state.scenarios.filter(s=>s.active),next=active.reduce((a,s)=>!a||s.nextAt<a.nextAt?s:a,null),now=Date.now();
 $("#runState").textContent=state.paused?"ПАУЗА":state.dnd?"ТИШИНА":active.length?"В РИТМЕ":"ГОТОВО";
 $("#sideStatus").textContent=state.paused?"Пауза включена":state.dnd?"Не беспокоить":active.length?"Ритм под контролем":"Готово к старту";
 $("#timerText").textContent=next?fmt(next.nextAt-now):"--:--";
 $("#nextTitle").textContent=next?next.title:"Пока свободное время";
 $("#nextMeta").textContent=next?"Следующий сигнал через "+fmt(next.nextAt-now):"Выбери сценарий, чтобы задать комфортный ритм";
 $("#timerCaption").textContent=next?"до следующего события":"до следующего события";
 $("#timerHint").textContent=state.paused?"Можно выдохнуть. Таймеры на паузе.":state.dnd?"Сценарии идут тихо, без уведомлений.":"Найди свой темп — остальное подождёт.";
 let circumference=2*Math.PI*119,ratio=next?Math.max(0,Math.min(1,(next.nextAt-now)/(next.interval*60000))):0;
 let prog=$("#timerProgress");prog.style.strokeDasharray=circumference;prog.style.strokeDashoffset=circumference*(1-ratio);prog.style.stroke=next?cat(next.category).color:"#8b7da8";
 $("#nextEvent").innerHTML=next?'<span class="event-symbol" style="background:'+cat(next.category).color+'22">'+cat(next.category).icon+'</span><div><b>'+esc(next.title)+'</b><small>Через '+fmt(next.nextAt-now)+' · '+cat(next.category).label+'</small></div>':'<span class="event-symbol">☕</span><div><b>Пока ничего не запланировано</b><small>Запусти сценарий — и мы напомним</small></div>';
 $("#pauseBtn").textContent=state.paused?"▶ Продолжить":"Ⅱ Пауза";$("#dndState").textContent=state.dnd?"Включено":"Выключено";$("#dndBtn").classList.toggle("dnd-on",state.dnd);
 let ev=dayEvents(),done=ev.filter(e=>e.status==="done").length,miss=ev.filter(e=>e.status==="missed").length;
 $("#doneCount").textContent=done;$("#missCount").textContent=miss;$("#dayCount").textContent=done+" выполнено";$("#dayProgress").style.width=(done+miss?done/(done+miss)*100:0)+"%";$("#progressCaption").textContent=done? "Уже "+done+" маленьких "+(done===1?"победа": "побед")+" за сегодня. Так держать.":"Каждый маленький шаг имеет значение.";
 $("#activeList").innerHTML=active.length?active.map(s=>'<div class="active-row"><span class="scenario-icon" style="background:'+cat(s.category).color+'22">'+cat(s.category).icon+'</span><div><b>'+esc(s.title)+'</b><small>Следующий сигнал '+fmt(s.nextAt-now)+'</small></div><span class="row-spacer"></span><button class="btn btn-small stop-scenario" data-id="'+s.id+'">Стоп</button></div>').join(""):'<p class="empty-note">Здесь появятся запущенные сценарии.</p>';
}
function renderQuick(){let items=allTemplates().slice(0,4);$("#quickScenarios").innerHTML=items.map(s=>'<button class="scenario-card" data-seed="'+s.id+'"><span class="scenario-icon" style="background:'+cat(s.category).color+'22">'+cat(s.category).icon+'</span><b>'+esc(s.title)+'</b><small>Каждые '+s.interval+' мин</small></button>').join("")}
function renderScenarios(){
 let categories=[["all","Все"],...Object.entries(CATS).map(([k,v])=>[k,v.icon+" "+v.label])];
 $("#categoryTabs").innerHTML=categories.map(([k,v])=>'<button class="category-tab '+(activeCategory===k?"active":"")+'" data-cat="'+k+'">'+v+'</button>').join("");
 let items=[...allTemplates(),...state.scenarios].filter(s=>activeCategory==="all"||s.category===activeCategory);
 $("#scenarioGrid").innerHTML=items.map(s=>{let c=cat(s.category),isActive=state.scenarios.find(x=>x.id===s.id)?.active;return '<article class="library-card"><span class="scenario-icon" style="background:'+c.color+'22">'+c.icon+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.message||c.desc)+'<br>Интервал: '+s.interval+' мин</p><div class="card-actions"><button class="btn btn-primary" data-launch="'+s.id+'">'+(isActive?"Запущен":"Запустить")+'</button><button class="btn btn-ghost" data-edit="'+s.id+'">Настроить</button></div></article>'}).join("")||'<p class="empty-note">В этой категории пока нет сценариев.</p>';
}
function renderSchedule(){let list=state.scenarios.filter(s=>s.active).sort((a,b)=>a.nextAt-b.nextAt);$("#scheduleDate").textContent=dateText();$("#scheduleList").innerHTML=list.length?list.map(s=>'<div class="list-row"><span class="scenario-icon" style="background:'+cat(s.category).color+'22">'+cat(s.category).icon+'</span><div><b>'+esc(s.title)+'</b><small>'+cat(s.category).label+' · каждые '+s.interval+' мин</small></div><span class="row-spacer"></span><b>'+new Date(s.nextAt).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+'</b></div>').join(""):'<p class="empty-note">Нет активных сценариев. Выбери что-нибудь в библиотеке.</p>'}
function renderJournal(){let ev=dayEvents().sort((a,b)=>b.at-a.at),done=ev.filter(e=>e.status==="done").length,miss=ev.filter(e=>e.status==="missed").length;$("#journalDate").textContent=dateText();$("#journalDone").textContent=done;$("#journalMiss").textContent=miss;$("#journalList").innerHTML=ev.length?ev.map(e=>'<div class="list-row"><span class="scenario-icon" style="background:'+cat(e.category).color+'22">'+cat(e.category).icon+'</span><div><b>'+esc(e.title)+'</b><small>'+new Date(e.at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+' · '+(e.status==="done"?"Выполнено":e.status==="missed"?"Пропущено":e.status==="snoozed"?"Отложено":e.status==="dismissed"?"Закрыто":"Ожидает")+'</small></div><span class="row-spacer"></span>'+(e.status==="missed"?'<button class="btn btn-small" data-mark="'+e.id+'">Выполнено</button>':'')+'</div>').join(""):'<p class="empty-note">Журнал пока пуст. Здесь будут твои маленькие победы.</p>'}
function renderSettings(){let s=state.settings;$("#signalVolume").value=s.signal;$("#voiceVolume").value=s.voice;$("#bgVolume").value=s.bg;$("#fontScale").value=s.font;$("#reduceMotion").checked=s.motion;$("#compactMode").checked=s.compact;$("#diagnostic").textContent="Локальное хранилище: доступно · Service Worker: "+("serviceWorker"in navigator?"поддерживается":"не поддерживается")+" · Уведомления: "+("Notification"in window?Notification.permission:"не поддерживаются")+" · Сценариев: "+state.scenarios.length}
function render(){renderHome();renderQuick();if($("#view-scenarios").classList.contains("active"))renderScenarios();if($("#view-schedule").classList.contains("active"))renderSchedule();if($("#view-journal").classList.contains("active"))renderJournal()}
function esc(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function editScenario(s){editingId=s?.id||null;let f=$("#scenarioForm");f.elements.title.value=s?.title||"";f.elements.category.value=s?.category||"breaks";f.elements.interval.value=s?.interval||45;f.elements.message.value=s?.message||"";$("#formTitle").textContent=s?"Настроить сценарий":"Новый сценарий";$("#scenarioDialog").showModal()}
function saveScenario(ev){ev.preventDefault();let f=ev.currentTarget,old=state.scenarios.find(s=>s.id===editingId),data={id:editingId||id(),title:f.elements.title.value.trim(),category:f.elements.category.value,interval:Math.max(1,Math.min(1440,Number(f.elements.interval.value))),message:f.elements.message.value.trim()||cat(f.elements.category.value).desc,active:old?.active||false,nextAt:old?.nextAt||0};if(old)Object.assign(old,data);else state.scenarios.push(data);save();$("#scenarioDialog").close();render();toast(old?"Сценарий обновлён":"Сценарий сохранён")}
function handleClick(e){
 let b=e.target.closest("button");if(!b)return;
 if(b.dataset.view)nav(b.dataset.view);if(b.dataset.go)nav(b.dataset.go);
 if(b.dataset.cat){activeCategory=b.dataset.cat;renderScenarios()}
 if(b.dataset.seed){let s=allTemplates().find(x=>x.id===b.dataset.seed);editScenario(s)}
 if(b.dataset.launch){let s=state.scenarios.find(x=>x.id===b.dataset.launch);if(!s){let t=allTemplates().find(x=>x.id===b.dataset.launch);s={...t,id:id(),active:false};state.scenarios.push(s)}if(s.active)stopScenario(s);else startScenario(s)}
 if(b.dataset.edit){let s=state.scenarios.find(x=>x.id===b.dataset.edit)||allTemplates().find(x=>x.id===b.dataset.edit);editScenario(s)}
 if(b.dataset.mark){let ev=state.events.find(x=>x.id===b.dataset.mark);if(ev)ev.status="done";save();renderJournal();renderHome();toast("Отмечено как выполненное")}
 if(b.classList.contains("stop-scenario")){let s=state.scenarios.find(x=>x.id===b.dataset.id);if(s)stopScenario(s)}
}
function exportData(){let data={format:"peredышка-backup-v1",exportedAt:new Date().toISOString(),scenarios:state.scenarios,settings:state.settings};let blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="peredышка-backup.json";a.click();URL.revokeObjectURL(a.href);toast("Резервная копия подготовлена")}
async function importData(file){try{let data=JSON.parse(await file.text());if(data.format!=="peredышка-backup-v1"||!Array.isArray(data.scenarios))throw Error("Неверный формат");if(!confirm("Заменить текущие сценарии и настройки данными из файла?"))return;state.scenarios=data.scenarios.map(s=>({...s,active:false,nextAt:0}));state.settings={...state.settings,...data.settings};save();render();renderSettings();toast("Данные импортированы")}catch{toast("Не удалось прочитать файл резервной копии")}}
function init(){
 $("#todayLabel").textContent=dateText().toUpperCase();$("#scheduleDate").textContent=dateText();$("#journalDate").textContent=dateText();
 $("#dailyQuote").textContent=["Маленькая пауза — тоже часть большого дела.","Не нужно успевать всё. Достаточно заботиться о своём ритме.","Ты можешь двигаться в своём темпе.","Вдох. Выдох. И дальше — спокойно."][new Date().getDate()%4];
 document.addEventListener("click",handleClick);$$("[data-go]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.go)));
 $("#pauseBtn").addEventListener("click",()=>{if(state.paused){state.paused=false;state.pausedUntil=0;save();render();toast("Продолжаем ✨")}else $("#pauseDialog").showModal()});$("#closePause").addEventListener("click",()=>$("#pauseDialog").close());
 $$("#pauseDialog [data-pause]").forEach(b=>b.addEventListener("click",()=>{let choice=b.dataset.pause,mins=choice==="day"?Math.max(1,Math.ceil((new Date().setHours(23,59,59,999)-Date.now())/60000)):Number(choice);state.paused=true;state.pausedUntil=mins?Date.now()+mins*60000:0;save();$("#pauseDialog").close();render();toast(state.pausedUntil?"Пауза включена":"Пауза до ручного продолжения")}));
 $("#dndBtn").addEventListener("click",()=>{state.dnd=!state.dnd;save();render();toast(state.dnd?"Режим «Не беспокоить» включён":"Уведомления снова включены")});
 $("#completeReminder").addEventListener("click",complete);$("#closeReminder").addEventListener("click",closeReminder);
 $("#snoozeReminder").addEventListener("click",()=>$("#snoozeOptions").classList.toggle("show"));
 $$("#snoozeOptions button").forEach(b=>b.addEventListener("click",()=>snooze(Number(b.dataset.snooze))));
 $("#createScenario").addEventListener("click",()=>editScenario(null));$("#scenarioForm").addEventListener("submit",saveScenario);
 $("#signalVolume").addEventListener("input",e=>{state.settings.signal=+e.target.value;save()});$("#voiceVolume").addEventListener("input",e=>{state.settings.voice=+e.target.value;save()});$("#bgVolume").addEventListener("input",e=>{state.settings.bg=+e.target.value;save()});
 $("#fontScale").addEventListener("change",e=>{state.settings.font=+e.target.value;document.documentElement.style.setProperty("--scale",state.settings.font);save()});
 $("#reduceMotion").addEventListener("change",e=>{state.settings.motion=e.target.checked;document.body.classList.toggle("reduce-motion",e.target.checked);save()});
 $("#compactMode").addEventListener("change",e=>{state.settings.compact=e.target.checked;document.body.classList.toggle("compact-mode",e.target.checked);save()});
 $("#permissionBtn").addEventListener("click",async()=>{if(!("Notification"in window)){toast("Системные уведомления не поддерживаются");return}let p=await Notification.requestPermission();renderSettings();toast("Разрешение: "+p)});
 $("#testVoice").addEventListener("click",()=>{if(!("speechSynthesis"in window)){toast("Системный синтез речи недоступен");return}let u=new SpeechSynthesisUtterance("Привет! Самое время немного передохнуть.");u.lang="ru-RU";u.volume=state.settings.voice/100;speechSynthesis.speak(u)});
 $("#exportBtn").addEventListener("click",exportData);$("#importFile").addEventListener("change",e=>e.target.files[0]&&importData(e.target.files[0]));
 document.documentElement.style.setProperty("--scale",state.settings.font);document.body.classList.toggle("reduce-motion",state.settings.motion);document.body.classList.toggle("compact-mode",state.settings.compact);
 if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").then(()=>$("#diagnostic").textContent="Service Worker зарегистрирован · офлайн-кеш готов после загрузки ресурсов.").catch(()=>{});
 render();setInterval(tick,1000);tick();
}
init();
})();
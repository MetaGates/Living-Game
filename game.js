"use strict";
(() => {
  const M=Market,A=MarketArt,$=id=>document.getElementById(id);
  const canvas=$("world"),keys=new Set(),storeKey="lantern-market-v1";
  let save,canSave=true,storageWarning="";
  try{save=M.load(localStorage);localStorage.setItem(storeKey,JSON.stringify(save));}
  catch{save=M.newTown();canSave=false;storageWarning="This journal is temporary because browser storage is unavailable or unreadable.";}
  let live=false,creditHold=false,uploading=false,nextUpload=0,serviceNote="";
  function status(){const pending=save.meetings.filter(m=>m.pending).length;
    $("sync").textContent=[storageWarning,creditHold?"Sync paused. Open AI & memory to retry after topping up.":serviceNote,live&&pending?pending+" conversation"+(pending===1?"":"s")+" waiting to sync.":""].filter(Boolean).join(" ");}
  async function commit(change){
    const write=()=>{
      if(canSave)try{save=M.load(localStorage);}catch{canSave=false;storageWarning="Browser storage is unavailable. Playing in this tab.";}
      const result=change(save);
      if(canSave&&result)try{localStorage.setItem(storeKey,JSON.stringify(save));}
      catch{canSave=false;storageWarning="Your journal is temporary until browser storage is available.";}
      journal();return result;
    };
    return canSave&&navigator.locks?navigator.locks.request(storeKey,write):write();
  }
  const actor=(id,x,y,phase)=>({id,x,y,phase,path:[],moving:false,dir:"down",idle:phase});
  const actors=[actor("you",115,163,0),actor("nell",135,155,1),actor("pip",178,143,2),actor("ash",345,145,3)];
  const byId=Object.fromEntries(actors.map(p=>[p.id,p])),player=byId.you;
  let clock=0,paused=false,session=null,encounter=null;
  let finishedPhase="";
  const dayKey="lantern-market-day-"+save.town;
  try{
    const last=JSON.parse(sessionStorage.getItem(dayKey)||"null");
    if(last&&Number.isFinite(last.clock)&&last.clock>=0){clock=last.clock;finishedPhase=last.finishedPhase||"";}
  }catch{/* A fresh clock also works when browser storage is unavailable. */}
  let dayPart=MarketDay.phase(clock);
  function rememberClock(){try{sessionStorage.setItem(dayKey,JSON.stringify({clock,finishedPhase}));}catch{}}
  window.addEventListener("pagehide",rememberClock);
  let selected=M.pairKey("you","nell"),journalPinned=false,near=null,lastNear="",destination=null,seeking=null;
  let frameTime=performance.now();
  const lastDeparture=new Map(),arrivalCounts=new Map();
  A.drawMark($("mark"));
  A.item($("coinIcon"),"coin");

  const options=[["you","nell"],["you","pip"],["you","ash"],...M.routes.map(r=>r.ids)];
  const pairLabel=ids=>ids.map(M.name).join(" & ");
  for(const ids of options){const o=document.createElement("option");o.value=M.pairKey(...ids);o.textContent=pairLabel(ids);$("pair").append(o);}
  for(const [id,p] of Object.entries(M.people)){if(id==="you")continue;
    const row=document.createElement("button"),badge=document.createElement("span"),pic=document.createElement("canvas");
    const facts=document.createElement("span"),name=document.createElement("strong"),role=document.createElement("small"),action=document.createElement("span");
    row.className="resident";row.dataset.resident=id;row.setAttribute("aria-label","Visit "+p.name);
    badge.className="portrait";pic.width=32;pic.height=34;A.portrait(pic,id);badge.append(pic);
    facts.className="facts";name.textContent=p.name;role.textContent=p.role;facts.append(name,role);
    action.className="tag";action.textContent="Visit";row.append(badge,facts,action);
    row.onclick=()=>visit(id);$("roster").append(row);}
  function itemIcon(id){
    const icon=document.createElement("canvas");icon.width=14;icon.height=14;icon.setAttribute("aria-hidden","true");A.item(icon,id);return icon;
  }
  function satchel(){
    const bag=M.pocket(save);
    $("balance").textContent=$("bagCoins").textContent=bag.coins+" coins";
    $("inventory").replaceChildren();
    for(const [id,count] of Object.entries(bag.items)){
      if(!count)continue;
      const li=document.createElement("li");li.className="item-line";li.append(itemIcon(id),M.items[id]+(count>1?" ×"+count:""));$("inventory").append(li);
    }
  }
  function journal(){
    $("pair").value=selected;
    const records=M.history(save,...selected.split("|")),n=M.visits(records);
    $("memoryCount").textContent=n+" conversation"+(n===1?"":"s");
    $("memoryHint").textContent=n?"Most recent first.":"Their first conversation will appear here.";
    const total=M.visits(save.meetings);$("journalTotal").textContent=total+" visit"+(total===1?"":"s");
    $("history").replaceChildren();
    const visitNumbers=new Map();
    for(const e of records){const id=e.visit||e.id;if(!visitNumbers.has(id))visitNumbers.set(id,visitNumbers.size+1);}
    for(const e of records.slice(-60).reverse()){const li=document.createElement("li"),title=document.createElement("strong"),line=document.createElement("span");
      title.textContent="Visit "+visitNumbers.get(e.visit||e.id)+" · "+e.title;line.textContent=e.lines.join(" ");li.append(title,line);
      $("history").append(li);}
    player.haircut=M.lastCut(save)?.haircut||null;
    satchel();status();
  }
  function selectPair(ids,force=false){if(!journalPinned||force){selected=M.pairKey(...ids);journal();}}
  $("pair").onchange=()=>{selected=$("pair").value;journalPinned=true;journal();};
  function record(ids,topic,title,lines,extra={}){
    const event={id:crypto.randomUUID(),at:Date.now(),ids:[...ids],topic,title,lines:[...lines],pending:live,sourceId:null,...extra};
    return commit(town=>{
      const deal=event.deal;
      if(deal&&deal.kind!=="quote"&&M.tradeIssue(M.pocket(town),deal.seller,deal.kind))return false;
      if(event.haircut){
        if(town.meetings.some(e=>e.visit===event.visit&&e.haircut))return false;
        const previous=M.lastCut(town);
        event.lookId=previous?.haircut===event.haircut?(previous.lookId||previous.id):event.id;
      }
      town.meetings.push(event);return true;
    });
  }
  window.addEventListener("storage",e=>{if(e.key===storeKey&&e.newValue&&canSave)try{
    save=M.load(localStorage);journal();if(session&&!session.busy)renderChoices();
  }catch{/* Retain the current playable town. */}});
  async function api(path,data){
    const response=await fetch("/memory/"+path,{method:"POST",headers:{"Content-Type":"application/json","X-Lantern-Game":"1"},
      body:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
    const result=await response.json();
    if(!response.ok)throw Object.assign(Error(result.error||"Memory service unavailable"),{statusCode:response.status});
    return result;
  }
  async function upload(){
    if(!live||creditHold||uploading||performance.now()<nextUpload)return;
    const e=save.meetings.find(m=>m.pending);
    if(!e)return;
    uploading=true;
    try{
      const reply=await api("capture",{town:save.town,event:e.id,ids:e.ids,topic:e.title,lines:e.lines});
      if(typeof reply.sourceId!=="string"||!reply.sourceId)throw Error("Missing receipt");
      await commit(town=>{const entry=town.meetings.find(m=>m.id===e.id);if(!entry)return false;
        entry.sourceId=reply.sourceId;entry.pending=false;return true;});
      serviceNote="Living Brain accepted a conversation.";
    }catch(err){
      if(err.statusCode===402){creditHold=true;void MarketConnections.refresh();}
      else{serviceNote="Couldn’t reach Living Brain. This conversation is queued.";nextUpload=performance.now()+20000;}
    }
    finally{uploading=false;status();}
  }
  async function recall(owner,ids){
    const records=M.history(save,...ids);
    if(!live||creditHold)return;
    try{
      const r=await api("recall",{town:save.town,ids,sourceIds:records.filter(e=>e.sourceId).slice(-80).map(e=>e.sourceId)});
      if(owner!==session&&owner!==encounter)return;
      if(r.receipt){
        const hit=records.find(e=>e.sourceId===r.sourceId);
        if(hit)owner.recalled=hit;
        owner.cloud=true;
        serviceNote="Living Brain recalled “"+r.receipt.title+"” for "+pairLabel(ids)+".";status();
      }
    }catch(err){if(err.statusCode===402){creditHold=true;void MarketConnections.refresh();}serviceNote="Using the local journal for recall.";status();}
  }
  document.addEventListener("market-connections",e=>{
    const resume=e.detail.enabled&&!e.detail.needsCredit&&(!live||creditHold);
    live=e.detail.enabled;creditHold=!!e.detail.needsCredit;
    if(!live||resume)serviceNote="";
    if(resume){nextUpload=0;void upload();}
    status();
  });
  MarketConnections.start(()=>save.town);

  function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function canWalkLine(x,y,tx,ty){
    const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/3));
    for(let i=1;i<=steps;i++)if(!A.walkable(x+(tx-x)*i/steps,y+(ty-y)*i/steps))return false;
    return true;
  }
  function setGoal(p,x,y){
    // Four corners are enough to route around the square's single well.
    const nodes=[[p.x,p.y],[x,y],[215,169],[256,169],[215,196],[256,196]],queue=[[0,[]]],seen=new Set([0]);
    while(queue.length){const [at,path]=queue.shift();
      if(at===1){p.path=path;return;}
      for(let j=1;j<nodes.length;j++){if(!seen.has(j)&&canWalkLine(...nodes[at],...nodes[j])){seen.add(j);queue.push([j,[...path,nodes[j]]]);}}
    }p.path=[];
  }
  function face(p,dx,dy){if(Math.abs(dx)>Math.abs(dy))p.dir=dx>0?"right":"left";else if(dy)p.dir=dy>0?"down":"up";}
  function walkPath(p,dt,speed){
    p.moving=false;
    if(!p.path.length)return;
    const [x,y]=p.path[0],dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy),step=dt*speed;
    if(len){face(p,dx,dy);p.moving=true;}
    if(len<=step){p.x=x;p.y=y;p.path.shift();return;}
    p.x+=step*dx/len;p.y+=step*dy/len;
  }
  function ambient(title,line){$("ambientTitle").textContent=title;$("ambientLine").textContent=line;}
  const ambientToggle=$("ambientAI");
  let aiChatsUsed=0,nextAIChatAt=0;
  try{
    aiChatsUsed=Number(sessionStorage.getItem("lantern-ambient-count"))||0;
    if(ambientToggle)ambientToggle.checked=sessionStorage.getItem("lantern-ambient-enabled")!=="off";
  }catch{/* Session storage is optional. */}
  function showChatAllowance(){$("moreChats").hidden=aiChatsUsed<3||!ambientToggle.checked;}
  showChatAllowance();
  $("moreChats").onclick=()=>{
    aiChatsUsed=0;nextAIChatAt=0;
    try{sessionStorage.setItem("lantern-ambient-count","0");}catch{}
    showChatAllowance();$("setupResult").textContent="Your neighbors can start three more AI chats.";
  };
  ambientToggle?.addEventListener("change",()=>{
    if(!ambientToggle.checked)encounter?.controller?.abort();
    showChatAllowance();
    try{sessionStorage.setItem("lantern-ambient-enabled",ambientToggle.checked?"on":"off");}catch{}
  });
  function canStartResidentChat(){
    return !!MarketConnections.state.google&&ambientToggle?.checked&&!document.hidden&&
      !$("settings").open&&aiChatsUsed<3&&clock>=nextAIChatAt;
  }
  async function askResidents(e,history){
    aiChatsUsed++;nextAIChatAt=clock+50;
    showChatAllowance();
    try{sessionStorage.setItem("lantern-ambient-count",String(aiChatsUsed));}catch{}
    const controller=new AbortController();e.controller=controller;
    const timeout=setTimeout(()=>controller.abort(),30000);
    const body={town:save.town,ids:e.r.ids,topic:e.r.title,reason:e.r.reason,location:e.r.location,
      phase:dayPart.label,visits:M.visits(history),tradeNews:null,
      history:history.slice(-6).map(m=>({title:m.title,lines:m.lines,sourceId:m.sourceId||null}))};
    try{
      const res=await fetch("/memory/encounter",{method:"POST",headers:{"Content-Type":"application/json","X-Lantern-Game":"1"},
        body:JSON.stringify(body),signal:controller.signal});
      if(!res.ok)throw Error("AI conversation unavailable");
      const answer=await res.json();
      if(encounter===e&&ambientToggle.checked&&Array.isArray(answer.lines)&&answer.lines.length===3&&
        answer.lines.every(l=>typeof l==="string"&&l.trim())&&typeof answer.topic==="string"&&answer.topic.trim())e.generated=answer;
    }catch{/* Use the authored scene when a resident is interrupted or the model cannot answer. */}
    finally{clearTimeout(timeout);e.controller=null;}
  }
  function jobFor(id){
    return MarketDay.routine(id,dayPart,finishedPhase===dayPart.key,busyWithPlayer("ash")&&!encounter);
  }
  function atJob(p,job){return Math.hypot(p.x-job.spot[0],p.y-job.spot[1])<1;}
  function busyWithPlayer(id){return session?.id===id||seeking===id;}
  function actualTask(p,job){
    if(!atJob(p,job))return {...job,prop:"",label:"Walking to "+job.location,
      description:M.name(p.id)+" is on the way to "+job.location+". Next task: "+job.description,
      opener:"Walk with me? I'm on my way to "+job.location+".",
      question:"Where are you headed?",answer:"I'm headed to "+job.location+"."};
    if(encounter?.r.id==="pip-haircut"&&finishedPhase!==dayPart.key&&encounter.r.ids.includes(p.id)){
      if(encounter.r.ids.some(busyWithPlayer))return {...job,prop:p.id==="pip"?"cape":"comb",
        label:"Taking a moment",description:"Pip’s haircut is paused while a neighbor speaks to the traveler.",
        opener:p.id==="ash"?"Let me put the scissors down. What's up?":"Hang on, I've still got the cape on."};
      return p.id==="ash"?{...job,prop:"scissors",label:"Trimming Pip’s fringe",
        description:"Ash is trimming Pip's fringe so it clears the brim of his mail cap.",
        opener:"One second, Pip. Keep your chin there. What can I do for you?",
        question:"How short does Pip want it?",answer:"Just clear of his eyebrows. He still wants a bit under that cap."}:
        {...job,prop:"cape",label:"Getting a haircut",description:"Pip is in the barber chair getting his fringe trimmed before his next mail round.",
        opener:"I'd turn around, but Ash has just got my fringe straight."};
    }
    return job;
  }
  function currentActivity(id){
    const p=byId[id];
    if(p.interruptedActivity)return p.interruptedActivity;
    const job=jobFor(id),task=actualTask(p,job);
    return {...task,phase:dayPart.label,phaseId:dayPart.id,
      canCutHair:id==="ash"&&atJob(p,job)&&job.location==="Ash’s barbershop"&&
        !(dayPart.meeting?.id==="pip-haircut"&&finishedPhase!==dayPart.key)};
  }
  function updateResident(p,dt){
    if(!busyWithPlayer(p.id)){
      p.interruptedActivity=null;
      const job=jobFor(p.id);
      if(p.destinationJob!==job.id||(!p.path.length&&!atJob(p,job))){
        setGoal(p,...job.spot);p.destinationJob=job.id;
      }
      walkPath(p,dt,p.id==="pip"?36:27);
      if(!p.path.length){
        if(encounter?.r.ids.includes(p.id)&&encounter.stage<2){
          const partner=byId[encounter.r.ids.find(id=>id!==p.id)];
          face(p,partner.x-p.x,partner.y-p.y);
        }else p.dir=job.direction;
      }
    }
    const activity=currentActivity(p.id);
    p.prop=activity.prop;
    if(p.activityLabel!==activity.label){
      p.activityLabel=activity.label;
      const row=$("roster").querySelector('[data-resident="'+p.id+'"] .facts small');
      if(row)row.textContent=M.people[p.id].role+" · "+p.activityLabel;
    }
  }
  function setDayScene(){
    const chip=$("dayPhase");if(chip)chip.textContent=dayPart.label;
    ambient(dayPart.label,dayPart.description);
  }
  function prepareNPC(){
    const r=dayPart.meeting;
    if(!r||finishedPhase===dayPart.key||r.ids.some(busyWithPlayer))return;
    if(!r.ids.every(id=>atJob(byId[id],jobFor(id))))return;
    encounter={r,stage:-1,until:clock+.5,lines:[]};
    const [a,b]=r.ids.map(id=>byId[id]);face(a,b.x-a.x,b.y-a.y);face(b,a.x-b.x,a.y-b.y);
    if(canStartResidentChat())void askResidents(encounter,M.history(save,...r.ids));
  }
  function advanceNPC(){
    const e=encounter;
    if(e.r.ids.some(busyWithPlayer)||clock<e.until)return;
    if(e.stage===2){finishedPhase=dayPart.key;encounter=null;rememberClock();return;}
    if(e.controller){
      if(!e.waiting){e.waiting=true;ambient(e.r.location,e.r.title+".");}
      return;
    }
    if(e.stage===-1&&!session)selectPair(e.r.ids);
    e.speakerIndex=e.stage===0?1:0;
    const speaker=M.name(e.r.ids[e.speakerIndex]);
    const line=(e.generated?.lines||e.r.lines)[e.stage+1];
    e.lines.push(speaker+": "+line);
    ambient(pairLabel(e.r.ids),speaker+" · “"+line+"”");
    e.stage++;e.until=clock+Math.max(3.15,Math.min(6,line.length/17));
    if(e.stage===2){
      void record(e.r.ids,"day."+e.r.id,e.generated?.topic||e.r.title,e.lines,{townDay:dayPart.day,errand:e.r.title});
      // An interruption after the last line must not replay the completed appointment.
      finishedPhase=dayPart.key;rememberClock();
    }
  }
  function interruptResident(id){
    const p=byId[id];
    if(!p.interruptedActivity){
      const prior=currentActivity(id);
      p.interruptedActivity={...prior,prop:""};
      if(encounter?.r.id==="pip-haircut"&&finishedPhase!==dayPart.key&&encounter.r.ids.includes(id)){
        p.interruptedActivity={...prior,prop:id==="pip"?"cape":"comb",label:"Pausing Pip’s trim",
          description:id==="ash"?"Ash set the scissors down midway through Pip's fringe to speak to the traveler.":"Pip has just paused his trim to talk. He is still in Ash's chair.",
          opener:id==="ash"?"Let me put these down a second. What's up?":"Hang on, I've still got the cape on."};
      }
    }
    if(encounter?.r.ids.includes(id))encounter.controller?.abort();
    p.path=[];p.moving=false;
  }
  function visit(id){
    if(paused||session)return;
    interruptResident(id);keys.clear();seeking=id;
    const p=byId[id];const side=player.x<=p.x?-1:1;
    const stop=[[p.x+side*18,p.y+3],[p.x-side*18,p.y+3],[p.x,p.y+18],[p.x,p.y-18]].find(([x,y])=>A.walkable(x,y));
    if(dist(player,p)<=34){openTalk(id);return;}
    if(!stop){cancelWalk();return;}
    setGoal(player,...stop);destination={x:stop[0],y:stop[1]};canvas.focus({preventScroll:true});updateTalk();
  }
  function cancelWalk(){if(seeking)byId[seeking].idle=clock+.7;seeking=null;destination=null;player.path=[];player.moving=false;}
  function lineView(text,said=""){
    const s=session;
    if(s){
      if(said)s.turns.push({speaker:"player",text:said});
      else if(!s.interacted)s.turns=[];
      s.turns.push({speaker:"resident",text});
      const earlier=s.turns.slice(0,said?-2:-1).slice(-12);
      const log=$("chatLog");log.replaceChildren();
      for(const turn of earlier){
        const row=document.createElement("p"),speaker=document.createElement("b");
        speaker.textContent=(turn.speaker==="player"?"You":M.name(s.id))+" · ";
        row.append(speaker,turn.text);log.append(row);
      }
      log.scrollTop=log.scrollHeight;
    }
    $("speech").textContent=text;$("said").textContent=said?"You · "+said:"";$("said").hidden=!said;
  }
  function greeting(s){
    const previous=s.recalled,cut=M.lastCut(save);
    if(s.noticeHaircut){
      if(s.id==="pip")return cut.haircut==="crop"?"Hey, you went short! It suits you.":"Hang on, did you get your hair cut? Looks good.";
      return cut.haircut==="crop"?"Oh, I like your hair short like that!":"You’ve had a trim! It looks lovely around your face.";
    }
    if(s.returnTiming==="quick"){
      if(previous?.haircut)return "Want me to check the back? Here, take the mirror.";
      if(previous?.deal?.kind==="quote")return M.stalls[s.id].again;
      const replies={nell:["Oh, hello again. Did you need something else?","Go on, I’ve got a minute.","Yes, love?"],
        pip:["Still here. What’s up?","Oh, hey. What is it?","I’ve got a minute."],
        ash:["Yes? Take your time.","Something else on your mind?","Go on."]};
      return replies[s.id][s.arrival%3];
    }
    if(previous?.haircut||previous?.deal)return M.callback(previous);
    return s.activity.opener;
  }
  function endOpening(s){
    s.opening?.abort();
    if(s.waitingForHello){s.waitingForHello=false;lineView(greeting(s));}
  }
  function openTalk(id=near){
    if(paused||session||!id||dist(player,byId[id])>39)return;
    cancelWalk();interruptResident(id);const p=byId[id];face(p,player.x-p.x,player.y-p.y);face(player,p.x-player.x,p.y-player.y);
    const h=M.history(save,"you",id),cut=M.lastCut(save),lookId=cut?.lookId||cut?.id;
    const recent=Date.now()-(lastDeparture.get(id)||h.at(-1)?.at||0)<90000;
    const arrival=arrivalCounts.get(id)||0;arrivalCounts.set(id,arrival+1);
    const s=session={id,arrival,visit:crypto.randomUUID(),recalled:h.at(-1),interacted:false,busy:false,view:"main",follow:null,turns:[],suggestions:[],
      returnTiming:recent?"quick":h.length?"later":"first",activity:currentActivity(id),
      noticeHaircut:id!=="ash"&&!!lookId&&save.seenHair?.[id]!==lookId};
    $("replyState").textContent="";
    keys.clear();$("directory").hidden=true;$("conversation").hidden=false;
    $("role").textContent=M.people[id].role+" · Visit "+(M.visits(h)+1);$("sceneTitle").textContent=M.name(id);A.portrait($("portrait"),id);
    $("activity").textContent=s.activity.label;
    $("words").value="";selectPair(["you",id],true);
    $("chatLog").replaceChildren();$("said").hidden=true;$("said").textContent="";
    if(s.noticeHaircut){
      s.firstObservation=greeting(s);lineView(s.firstObservation);
      void commit(town=>{town.seenHair={...town.seenHair,[id]:lookId};return true;});
    }else if(s.returnTiming==="later"&&MarketConnections.state.google){
      s.waitingForHello=true;$("speech").textContent="";$("replyState").textContent=M.name(id)+" looks up…";
      void welcomeBack(s);
    }else lineView(greeting(s));
    renderChoices();updateTalk();
    if(matchMedia("(max-width:710px)").matches)$("conversation").scrollIntoView({block:"nearest"});
    $("choices").querySelector("button")?.focus({preventScroll:true});
  }
  function closeTalk(){
    if(!session)return;
    lastDeparture.set(session.id,Date.now());session.opening?.abort();session.request?.abort();
    if(session.seating){player.path=[];player.moving=false;player.serviceProp=null;byId.ash.serviceProp=null;}
    byId[session.id].idle=clock+1;session=null;
    $("conversation").hidden=true;$("directory").hidden=false;$("choices").replaceChildren();$("words").blur();keys.clear();
    canvas.focus({preventScroll:true});if(matchMedia("(max-width:710px)").matches)canvas.scrollIntoView({block:"nearest"});
    updateTalk();
  }
  function choice(label,run,{primary=false,disabled=false}={}){
    const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled||paused||session.busy;
    if(primary)b.className="primary";b.onclick=()=>{endOpening(session);session.interacted=true;$("replyState").textContent="";run();};$("choices").append(b);
  }
  function offerCard(id,completed){
    const stall=M.stalls[id],row=document.createElement("div"),facts=document.createElement("div"),title=document.createElement("strong"),cost=document.createElement("small");
    row.className="offer-line";title.textContent=M.items[stall.item];cost.textContent=completed?"Trade completed":stall.price+" coins or 1 "+M.items[stall.wants].toLowerCase();
    facts.append(title,cost);row.append(itemIcon(stall.item),facts);$("offer").replaceChildren(row);$("offer").hidden=false;
  }
  function showMemories(){
    const s=session,events=M.history(save,"you",s.id);
    const prior=events.filter(e=>e.visit!==s.visit);
    const entry=s.recalled||prior.at(-1)||events.at(-1);
    const previousWords=entry?.lines.find(line=>line.startsWith("You: "))?.slice(5);
    const detail=entry?.deal?M.merchantMemory(save,s.id):entry&&M.callback(entry);
    lineView(detail||(previousWords?"You "+(previousWords.endsWith("?")?"asked me":"said")+", “"+previousWords+"”":"We’ve only just met."),"What do you remember about us?");
    s.view="main";s.receipt=null;s.interacted=true;renderChoices();
  }
  function renderChoices(){
    const s=session;if(!s)return;
    const id=s.id,stall=M.stalls[id],bag=M.pocket(save),item=M.items[stall.item];
    const previous=document.activeElement;
    if($("choices").contains(previous)&&previous.matches(":focus-visible"))s.refocus=previous.textContent;
    $("choices").replaceChildren();$("offer").hidden=true;
    $("words").disabled=$("send").disabled=s.busy||paused;
    if(s.view==="barber"){
      if(player.haircut!=="crop")choice("Just a trim",()=>startCut(s,"trim"),{primary:true});
      choice(player.haircut==="crop"?"Tidy the edges":"A short crop",()=>startCut(s,"crop"),{primary:player.haircut==="crop"});
      choice("Maybe another time",()=>{s.view="main";lineView("Of course. The chair’s here when you want it.","Maybe another time.");renderChoices();});restoreChoiceFocus(s);return;
    }
    if(s.view==="quote"){
      offerCard(id,bag.deals[id]);
      if(!bag.deals[id]){
        const buyIssue=M.tradeIssue(bag,id,"buy"),swapIssue=M.tradeIssue(bag,id,"swap");
        choice(buyIssue||"Buy for "+stall.price+" coins",()=>trade("buy"),{primary:!buyIssue,disabled:!!buyIssue});
        choice(swapIssue||"Swap my "+M.items[stall.wants].toLowerCase(),()=>trade("swap"),{disabled:!!swapIssue});
      }
      choice("Maybe later",()=>say("Maybe later."));restoreChoiceFocus(s);return;
    }
    if(id==="ash"&&!s.cutThisVisit)choice("Ask for a haircut",()=>askForCut(s),{primary:true});
    for(const hint of s.suggestions)choice(hint,()=>say(hint));
    if(s.receipt){
      offerCard(id,true);
      $("offer").querySelector("small").textContent=s.receipt==="buy"?"Paid "+stall.price+" coins · Added to satchel":"Gave 1 "+M.items[stall.wants].toLowerCase()+" · Added to satchel";
    }
    if(s.follow){const k=s.follow;choice(M.followups[k][0],()=>story(k,null,true),{primary:true});}
    if(!bag.deals[id])choice("Ask about the "+item.toLowerCase(),()=>MarketConnections.state.google?say("How much for the "+item.toLowerCase()+"?"):trade("quote"),{primary:!s.follow});
    else choice("Any advice on the "+item.toLowerCase()+"?",async()=>{
      const q="Any advice on the "+item.toLowerCase()+"?";
      if(await rememberExchange(s,"advice."+id,"Advice about the "+item.toLowerCase(),q,stall.tip)){
        s.receipt=null;s.follow=null;renderChoices();}
    });
    if(!s.suggestions.length)choice(s.activity.question,()=>say(s.activity.question));
    restoreChoiceFocus(s);
  }
  function restoreChoiceFocus(s){
    if(!s.refocus||s.busy||paused)return;
    const enabled=[...$("choices").querySelectorAll("button:not(:disabled)")];
    (enabled.find(b=>b.textContent===s.refocus)||enabled[0])?.focus({preventScroll:true});
    s.refocus=null;
  }
  async function rememberExchange(s,topic,title,question,reply,deal){
    if(!s||s!==session||s.busy||paused)return false;
    s.busy=true;s.interacted=true;renderChoices();
    let ok=false;
    const lines=["You: "+question,M.name(s.id)+": "+reply];
    if(s.firstObservation)lines.unshift(M.name(s.id)+": "+s.firstObservation);
    try{ok=await record(["you",s.id],topic,title,lines,
      deal?{visit:s.visit,deal}:{visit:s.visit});}
    finally{s.busy=false;if(session===s)renderChoices();}
    if(session!==s)return false;
    if(!ok){lineView("Let’s check what we’ve already traded.",question);renderChoices();return false;}
    s.firstObservation=null;lineView(reply,question);$("words").value="";return true;
  }
  function askForCut(s){
    if(s.busy||paused)return;
    s.interacted=true;s.receipt=null;s.suggestions=[];
    if(!s.activity.canCutHair){
      lineView(s.activity.id==="trim"?"Pip’s next. Catch me here when I’ve finished his fringe.":"Catch me by the barber chair when I’m back there. I keep my scissors at the shop.","Could I get a haircut?");
    }else if(s.cutThisVisit){
      lineView("Have a look in the mirror. How does that feel?","How’s it looking?");
    }else{
      s.view="barber";lineView(player.haircut==="crop"?"Want the edges tidied up? Take a seat.":"Take a seat. Just a trim, or do you want to go short?","Could I get a haircut?");
    }
    $("words").value="";renderChoices();
  }
  function startCut(s,style){
    if(s!==session||s.busy||!s.activity.canCutHair||s.cutThisVisit)return;
    s.seating={style,seconds:0};s.busy=true;s.suggestions=[];s.receipt=null;
    setGoal(player,366,145);lineView("Let me get the cape around you.",style==="crop"?"Keep it short, please.":"Just a trim, please.");
    $("words").value="";renderChoices();
  }
  function sitForCut(s,dt){
    const seat=s.seating;if(!seat||seat.finishing)return;
    if(player.path.length){walkPath(player,dt,85);return;}
    player.dir="down";byId.ash.dir="right";player.serviceProp="cape";byId.ash.serviceProp="scissors";
    seat.seconds+=dt;if(seat.seconds<1.6)return;
    seat.finishing=true;
    const style=seat.style,reply=style==="crop"?"There. Short at the sides, a little length on top. Here’s the mirror.":"That’s the ends evened up. Run your fingers through it. How’s the length?";
    void record(["you","ash"],"barber."+style,style==="crop"?"A short crop at Ash’s":"A trim at Ash’s",
      [style==="crop"?"You: I’d like a short crop, please.":"You: Just a trim, please.","Ash: "+reply],{visit:s.visit,haircut:style}).then(ok=>{
      if(session!==s)return;
      player.serviceProp=null;byId.ash.serviceProp=null;s.seating=null;s.busy=false;s.cutThisVisit=true;s.view="main";
      lineView(ok?reply:"Have another look in the mirror.");s.suggestions=["Thanks, I like it.","How should I wear it?"];renderChoices();
    });
  }
  async function trade(kind,words=""){
    const s=session;if(!s||s.busy||paused)return;
    const id=s.id,stall=M.stalls[id],bag=M.pocket(save),item=M.items[stall.item].toLowerCase(),want=M.items[stall.wants].toLowerCase();
    s.follow=null;s.suggestions=[];s.view="quote";s.interacted=true;
    if(bag.deals[id]){lineView(stall.repeat);renderChoices();return;}
    if(kind!=="quote"&&M.tradeIssue(bag,id,kind)){lineView(M.tradeIssue(bag,id,kind)+".");renderChoices();return;}
    const quotes=M.history(save,"you",id).filter(e=>e.deal?.kind==="quote");
    const question=words||({quote:"What are you asking for the "+item+"?",buy:"I’ll take it for "+stall.price+" coins.",swap:"My "+want+" for your "+item+"?"})[kind];
    const reply=kind==="quote"?(quotes.length?stall.again:stall.quote):kind==="buy"?stall.sale:stall.swap;
    // Asking again to reopen the offer during this visit is browsing, not a second event.
    if(kind==="quote"&&quotes.some(e=>e.visit===s.visit)){lineView(reply,question);renderChoices();return;}
    const title=kind==="quote"?"Price of "+item:kind==="buy"?"Bought "+item:"Traded "+want+" for "+item;
    if(await rememberExchange(s,"market."+kind,title,question,reply,{seller:id,kind,price:stall.price})){
      if(kind!=="quote"){s.view="main";s.receipt=kind;ambient("Trade with "+M.name(id),title+".");}
      renderChoices();
    }
  }
  async function story(key,words=null,follow=false){
    const s=session;if(!s||s.busy||paused)return;
    const id=s.id,entry=words?M.typed(id,words):{topic:key,title:M.catalog[key][0],question:M.catalog[key][1],reply:M.catalog[key][2]};
    if(!entry)return;
    const prior=M.history(save,"you",id).filter(e=>e.topic===entry.topic&&(entry.topic!=="custom"||e.title===entry.title));
    if(follow){entry.question=M.followups[key][0];entry.reply=M.followups[key][1];}
    else if(prior.length&&M.followups[entry.topic])entry.reply=M.followups[entry.topic][1];
    if(await rememberExchange(s,entry.topic,entry.title,entry.question,entry.reply)){
      s.view="main";s.receipt=null;s.follow=!follow&&Object.hasOwn(M.followups,entry.topic)?entry.topic:null;renderChoices();
    }
  }
  async function askResident(s,words,intent,signal){
    const events=M.history(save,"you",s.id),bag=M.pocket(save);
    const errands=save.meetings.filter(e=>e.townDay===dayPart.day&&e.errand&&e.ids.includes(s.id)).slice(-2);
    const activity={...s.activity};
    if(errands.length)activity.description=(activity.description+" Earlier today you took part in: "+errands.map(e=>e.errand).join("; ")+".").slice(0,480);
    const payload={id:s.id,town:save.town,words,intent,returnTiming:s.returnTiming,activity,
      haircut:player.haircut||null,noticeHaircut:false,transcript:s.turns.slice(-14),
      memories:events.slice(-24).map(e=>({sourceId:e.sourceId||null,title:e.title,lines:e.lines})),
      coins:bag.coins,bag:Object.keys(bag.items).filter(k=>bag.items[k]>0),visits:M.visits(events),
      deal:bag.deals[s.id]||null,quoted:events.some(e=>e.deal?.kind==="quote")};
    if(intent==="say"&&MarketConnections.vision)payload.scene=A.sceneImage(canvas);
    const res=await fetch("/memory/turn",{method:"POST",headers:{"Content-Type":"application/json","X-Lantern-Game":"1"},body:JSON.stringify(payload),signal});
    const answer=await res.json();if(!res.ok)throw Error(answer.error||"Dialogue unavailable.");return answer;
  }
  async function welcomeBack(s){
    const controller=new AbortController();s.opening=controller;
    let opening;
    try{
      const answer=await askResident(s,"","greet",AbortSignal.any([controller.signal,AbortSignal.timeout(7500)]));
      opening=answer.reply;
    }catch{/* Open with a line from the current scene if the neighbor's reply is delayed. */}
    if(session!==s||!s.waitingForHello)return;
    s.waitingForHello=false;s.opening=null;$("replyState").textContent="";lineView(opening||greeting(s));
  }
  async function agentTalk(words){
    const s=session,controller=new AbortController();
    s.request=controller;s.interacted=true;s.busy=true;s.suggestions=[];
    $("replyState").textContent=M.name(s.id)+" is thinking…";renderChoices();
    try{
      const answer=await askResident(s,words,"say",AbortSignal.any([controller.signal,AbortSignal.timeout(55000)]));
      if(session!==s)return;
      s.busy=false;
      const quote=answer.offer&&!M.pocket(save).deals[s.id];
      const deal=quote?{kind:"quote",seller:s.id,price:M.stalls[s.id].price}:undefined;
      if(await rememberExchange(s,quote?"market.quote":"ai.dialogue",answer.topic,words,answer.reply,deal)){
        s.view=quote?"quote":s.view==="barber"?"barber":"main";s.receipt=null;s.follow=null;s.suggestions=answer.suggestions;
        $("replyState").textContent="";renderChoices();$("words").focus({preventScroll:true});
      }
    }catch(e){
      if(session!==s||controller.signal.aborted)return;
      s.busy=false;$("replyState").textContent="";renderChoices();sayLocally(words);
      serviceNote=e.message||"Dialogue service unavailable.";status();
    }finally{if(session===s)s.request=null;}
  }
  function say(words){
    if(!session||!words||paused||session.busy)return;
    const s=session;
    endOpening(s);s.interacted=true;$("replyState").textContent="";
    if(s.id==="ash"){
      if(s.view==="barber"){
        const order=words.toLowerCase().replace(/[.,!]/g,"").trim();
        if(/^(no(?: thanks)?|not now|maybe later|another time|never mind)$/.test(order)){
          s.view="main";lineView("No hurry. Let me know if you change your mind.",words);$("words").value="";renderChoices();return;
        }
        if(/^(?:just |i’d like |i'd like |i want )?(?:a |the )?(?:trim|ends|fringe)(?: please)?$/.test(order)){
          startCut(s,player.haircut==="crop"?"crop":"trim");return;
        }
        if(/^(?:i’d like |i'd like |i want |go |keep it )?(?:a |the )?(?:short crop|crop|short)(?: please)?$/.test(order)){
          startCut(s,"crop");return;
        }
      }
      if(/\b(?:can|could|would|will) you (?:please )?(?:cut|trim) my hair\b|\b(?:i(?:’d|'d| would)? (?:like|want|need)|(?:can|could) i (?:get|have)) (?:a |my )?(?:haircut|hair cut|trim|short crop)\b|^(?:a )?haircut(?: please)?[?.!]?$/i.test(words)){
        askForCut(s);return;
      }
    }
    if(MarketConnections.state.google){void agentTalk(words);return;}
    sayLocally(words);
  }
  function sayLocally(words){
    if(!session||!words||paused||session.busy)return;
    const id=session.id,stall=M.stalls[id],tokens=words.toLowerCase();
    if(words===session.activity.question||/\b(what are you (doing|up to)|how.?s (work|your day)|what.?s keeping you busy)\b/i.test(words)){
      void rememberExchange(session,"town.work",session.activity.label,words,session.activity.answer);return;
    }
    if(player.haircut&&/\b(hair(?:cut)?|fringe|sides|barber|trim|crop)\b/i.test(words)&&id!=="ash"){
      const reply=/\b(who|where|when)\b/.test(tokens)?"I couldn’t tell from here. Who did you go to?":"It suits you. A little lighter around your face.";
      void rememberExchange(session,"town.hair","The traveler’s haircut",words,reply);return;
    }
    if(session.view==="quote"){
      if(/\b(no thanks|maybe later|not now|just looking|pass|never mind|nevermind)\b/.test(tokens)){
        session.view="main";session.interacted=true;session.suggestions=[];
        lineView({nell:"Of course. I’ll put the cloth back over it.",pip:"Sure. I’ll tuck it back in my bag.",ash:"Of course. Have a think."}[id],words);
        session.follow=null;$("words").value="";renderChoices();return;
      }
      if(/^(yes|sure|ok(?:ay)?|deal|i['’]?ll take it|i will take it|i['’]?ll buy it|take it|i want it)\b/.test(tokens)){
        lineView("Would you like to pay "+stall.price+" coins, or trade your "+M.items[stall.wants].toLowerCase()+"?",words);
        $("words").value="";return;
      }
    }
    if(session.storyHook&&/^(yes|sure|tell me|what|go on)\b/.test(tokens)){const k=session.storyHook;session.storyHook=null;void story(k);return;}
    if(/\b(did i|have i|last time|already)\b/.test(tokens)&&/\b(pay|paid|buy|bought|give|swap|swapped|trade|traded)\b/.test(tokens)){
      const kind=M.pocket(save).deals[id],item=M.items[stall.item].toLowerCase();
      const detail=kind==="buy"?"You paid "+stall.price+" coins for my "+item+".":kind==="swap"?"You gave me your "+M.items[stall.wants].toLowerCase()+" for my "+item+".":"We haven’t traded yet.";
      lineView(detail+" "+(M.merchantMemory(save,id)||stall.quote),words);session.interacted=true;$("words").value="";return;
    }
    if(/\b(remember|last time|last visit)\b/.test(tokens)&&M.history(save,"you",id).length){showMemories();$("words").value="";return;}
    const other=Object.entries(M.stalls).find(([seller,o])=>seller!==id&&tokens.includes(M.items[o.item].split(" ").at(-1).toLowerCase()));
    const price=/\b(price|cost|sell|selling|swap|trade|buy|purchase)\b|how much|i.ll take it/i.test(words);
    if(price&&other&&!tokens.includes(M.items[stall.wants].toLowerCase())&&!tokens.includes(M.items[stall.item].toLowerCase())){
      session.interacted=true;lineView("Try "+M.name(other[0])+" for the "+M.items[other[1].item].toLowerCase()+". I have the "+M.items[stall.item].toLowerCase()+".",words);$("words").value="";return;}
    if(price||tokens.includes(M.items[stall.item].toLowerCase())){void trade("quote",words);$("words").value="";return;}
    if(session.follow&&/^(why|what happened|then what|tell me more|what next)\b/.test(tokens)){void story(session.follow,null,true);return;}
    void story(null,words);
  }
  function updateTalk(){
    near=null;let best=37;
    for(const p of actors.slice(1)){const d=dist(player,p);if(d<best){best=d;near=p.id;}}
    const state=[near,seeking,!!session,paused].join(":");if(state===lastNear)return;lastNear=state;
    $("talk").disabled=paused||(!session&&!near&&!seeking);
    $("talk").textContent=session?"Back to square":seeking?"Cancel walk":near?"Talk to "+M.name(near):"Walk up to talk";
    for(const b of $("roster").querySelectorAll("button"))b.disabled=paused;
  }
  function tick(dt){
    clock+=dt;player.moving=false;
    if(!session){
      const dx=Number(keys.has("right"))-Number(keys.has("left")),dy=Number(keys.has("down"))-Number(keys.has("up")),len=Math.hypot(dx,dy);
      if(len){if(destination||seeking)cancelWalk();face(player,dx,dy);
        const speed=keys.has("shift")?127:79,nx=player.x+speed*dt*dx/len,ny=player.y+speed*dt*dy/len;
        if(A.walkable(nx,player.y)){player.moving||=nx!==player.x;player.x=nx;}
        if(A.walkable(player.x,ny)){player.moving||=ny!==player.y;player.y=ny;}
      }else if(destination){
        walkPath(player,dt,91);
        if(seeking&&dist(player,byId[seeking])<=21)openTalk(seeking);
        else if(!player.path.length){if(seeking&&dist(player,byId[seeking])<39)openTalk(seeking);else cancelWalk();}
      }
    }
    if(clock>=dayPart.endsAt&&(!encounter||encounter.stage===2||encounter.r.ids.some(busyWithPlayer))){
      encounter?.controller?.abort();encounter=null;
      dayPart=MarketDay.phase(clock);setDayScene();rememberClock();
    }
    for(const p of actors.slice(1))updateResident(p,dt);
    if(!encounter)prepareNPC();
    if(encounter)advanceNPC();updateTalk();void upload();
  }
  function frame(ts){
    const dt=Math.min((ts-frameTime)/1000,.08);frameTime=ts;if(!paused)tick(dt);
    if(!paused&&session?.seating)sitForCut(session,dt);
    const speaking=session?[session.id]:encounter&&encounter.stage>=0?[encounter.r.ids[encounter.speakerIndex??0]]:[];
    A.draw(canvas,actors,clock,speaking,seeking||near,destination);requestAnimationFrame(frame);
  }
  const keymap={w:"up",arrowup:"up",s:"down",arrowdown:"down",a:"left",arrowleft:"left",d:"right",arrowright:"right",shift:"shift"};
  window.addEventListener("keydown",e=>{
    if($("settings").open)return;
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key==="Escape"){if(session)closeTalk();else cancelWalk();return;}
    if(["INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName))return;
    const k=e.key.toLowerCase();
    if(keymap[k]&&!session&&!paused){if(k!=="shift")e.preventDefault();keys.add(keymap[k]);}
    if(k==="e"&&!e.repeat&&!paused){e.preventDefault();if(session)closeTalk();else openTalk();}
  });
  window.addEventListener("keyup",e=>keys.delete(keymap[e.key.toLowerCase()]));
  window.addEventListener("blur",()=>keys.clear());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)keys.clear();});
  $("pause").onclick=()=>{
    paused=!paused;keys.clear();$("pause").textContent=paused?"Resume":"Pause";$("pause").setAttribute("aria-pressed",String(paused));
    $("pauseCover").hidden=!paused;renderChoices();updateTalk();
  };
  $("bagJump").onclick=()=>{$("satchel").focus({preventScroll:true});$("satchel").scrollIntoView({block:"nearest"});};
  $("talk").onclick=()=>{if(session)closeTalk();else if(seeking)cancelWalk();else openTalk();updateTalk();};$("leave").onclick=closeTalk;
  $("sayForm").onsubmit=e=>{e.preventDefault();say($("words").value.trim());};
  function mapPoint(e){
    const box=canvas.getBoundingClientRect();return {x:(e.clientX-box.left)*(A.W||480)/box.width,y:(e.clientY-box.top)*(A.H||304)/box.height};
  }
  function residentAt(pos){
    // Pick the closest sprite centre when nameplates overlap.
    return actors.slice(1).filter(p=>Math.abs(pos.x-p.x)<=15&&pos.y>=p.y-43&&pos.y<=p.y+5)
      .sort((a,b)=>Math.hypot(a.x-pos.x,a.y-18-pos.y)-Math.hypot(b.x-pos.x,b.y-18-pos.y))[0];
  }
  canvas.addEventListener("pointermove",e=>{canvas.style.cursor=residentAt(mapPoint(e))?"pointer":"crosshair";});
  canvas.addEventListener("click",e=>{
    if(paused)return;
    const pos=mapPoint(e),person=residentAt(pos);
    if(session){if(person?.id===session.id)return;closeTalk();}
    if(person){visit(person.id);return;}
    cancelWalk();canvas.focus({preventScroll:true});
    if(A.walkable(pos.x,pos.y)){destination=pos;setGoal(player,pos.x,pos.y);}
  });
  setDayScene();
  journal();updateTalk();A.draw(canvas,actors,clock,[],near);requestAnimationFrame(frame);
})();

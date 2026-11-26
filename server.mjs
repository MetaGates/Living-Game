import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { basename } from "node:path";
import { recallFromBrain } from "./living-memory.mjs";

const assets=new Map(Object.entries({"/":"index.html","/index.html":"index.html","/market.css":"market.css","/stories.js":"stories.js","/art.js":"art.js","/game.js":"game.js","/connections.js":"connections.js"}));
assets.set("/market-square.webp","market-square.webp");
assets.set("/town-day.js","town-day.js");
const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",webp:"image/webp"};
const people=new Set(["you","nell","pip","ash"]);
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const text=(s,max)=>typeof s==="string" && s.trim().length>0 && s.length<=max;

// Exported so the bridge can be exercised against a simulated provider.
export function makeServer(config=null,fetchUpstream=fetch,{googleConfig=null}={}){
  let google=googleConfig,connecting=false,turns=0;
  const vertex=googleConfig?.provider==="vertex"?googleConfig:null;
  let creditHold=false;
  const creditMessage="Living Brain needs prepaid credit. Memory sync is paused.";
  const state=()=>({enabled:!!config,needsCredit:creditHold,google:google?.model||null,project:google?.project||null,vertexProject:vertex?.project||null});
  async function upstream(path,body){
    if(creditHold)throw Object.assign(Error(creditMessage),{statusCode:402});
    const active=config;
    const result=await fetchUpstream("https://api.livingbrain.com/v1/brains/"+encodeURIComponent(config.brain)+path,{
      method:body?"POST":"GET",headers:{"Content-Type":"application/json","x-api-key":config.key,"x-subject-id":config.subject},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6500)
    });
    if(!result.ok){
      if(result.status===402&&config===active)creditHold=true;
      throw Object.assign(Error("Provider returned "+result.status),{statusCode:result.status});
    }
    return result.json();
  }
  async function dialogueMemory(body){
    if(!config||creditHold)return {memory:null,label:creditHold?"Local journal · Living Brain credit needed":"Local journal"};
    try{
      const memory=await recallFromBrain(upstream,body);
      return {memory,label:memory?"Living Brain":"Local journal"};
    }catch{return {memory:null,label:creditHold?"Local journal · Living Brain credit needed":"Local journal (recall unavailable)"};}
  }
  return http.createServer(async(req,res)=>{
    const send=(status,value,type="application/json")=>{
      res.writeHead(status,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
        "Content-Security-Policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'"});
      res.end(type==="application/json"?JSON.stringify(value):value);
    };
    const host=req.headers.host||"";
    if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host))return send(403,{error:"Loopback hosts only"});
    const path=(req.url||"").split("?")[0];
    if(req.method==="GET"&&assets.has(path)){
      const file=assets.get(path);
      try{return send(200,await readFile(new URL(file,import.meta.url)),types[file.split(".").pop()]);}
      catch{return send(500,{error:"Missing game asset"});}
    }
    if(req.method==="GET"&&path==="/memory/status")return send(200,state());
    const routes=["/memory/recall","/memory/capture","/memory/connect","/memory/disconnect","/memory/turn","/memory/encounter","/memory/retry"];
    if(req.method!=="POST"||!routes.includes(path))return send(404,{error:"Unknown route"});
    if(req.headers.origin!=="http://"+host||req.headers["x-lantern-game"]!=="1"||req.headers["content-type"]!=="application/json")
      return send(403,{error:"Requests must originate in the game"});
    let body;
    const limit=path==="/memory/turn"?230000:16384;
    try{let n=0;const chunks=[];for await(const part of req){n+=part.length;if(n>limit)return send(413,{error:"Too large"});chunks.push(part);}
      body=JSON.parse(Buffer.concat(chunks).toString("utf8"));}
    catch{return send(400,{error:"Invalid JSON"});}
    if(!body||typeof body!=="object")return send(400,{error:"Invalid request"});
    if(path==="/memory/retry"){
      if(!config)return send(409,{error:"Connect Living Brain first."});
      creditHold=false;return send(200,state());
    }
    if(path==="/memory/disconnect"){
      if(connecting)return send(409,{error:"Another connection is being set up."});
      if(body.provider==="google")google=null;
      else if(body.provider==="brain"){config=null;creditHold=false;}
      else return send(400,{error:"Unknown provider"});
      return send(200,state());
    }
    if(path==="/memory/connect"){
      if(connecting)return send(409,{error:"Another connection is being set up."});
      if(body.provider==="vertex"&&vertex){google=vertex;return send(200,state());}
      if(!text(body.key,1024)||/[\r\n]/.test(body.key))return send(400,{error:"Enter a valid API key."});
      connecting=true;
      try{
        const key=body.key.trim();
        if(body.provider==="google"){
          if(!/^gemini-[A-Za-z0-9._-]{1,90}$/.test(body.model))return send(400,{error:"Enter a Gemini model ID."});
          const check=await fetchUpstream("https://generativelanguage.googleapis.com/v1beta/models/"+body.model,{headers:{"x-goog-api-key":key},redirect:"error",signal:AbortSignal.timeout(9000)});
          if(!check.ok)return send(422,{error:"Google could not open that model with this key (HTTP "+check.status+"). Check the model ID and API access."});
          const info=await check.json();
          if(!info.supportedGenerationMethods?.includes("generateContent"))return send(422,{error:"This model does not support generating dialogue."});
          google={key,model:body.model};
        }else if(body.provider==="brain"){
          if(!uuid.test(body.town))return send(400,{error:"Invalid town"});
          const headers={"x-api-key":key,"Content-Type":"application/json"};
          const endpoint="https://api.livingbrain.com/v1/brains";
          const listOwn=()=>fetchUpstream(endpoint,{headers,redirect:"error",signal:AbortSignal.timeout(8000)});
          let list=await listOwn();
          // Personal keys select their own subject. Organization keys can require an explicit one.
          if(!list.ok&&[400,401].includes(list.status)){
            headers["x-subject-id"]=body.town;list=await listOwn();
          }
          if(!list.ok)return send(422,{error:"Living Brain declined the connection (HTTP "+list.status+"). Check your key and organization access."});
          const brains=await list.json();
          let brain=brains.find(b=>b.name==="Lantern Market"&&(!headers["x-subject-id"]||b.subjectId===headers["x-subject-id"]));
          if(!brain){
            const created=await fetchUpstream(endpoint,{method:"POST",headers,redirect:"error",body:JSON.stringify({name:"Lantern Market",description:"Resident memories for this saved market."}),signal:AbortSignal.timeout(8000)});
            if(!created.ok)return send(422,{error:"Living Brain could not create this town’s brain (HTTP "+created.status+")."});
            brain=await created.json();
          }
          const subject=brain.subjectId||headers["x-subject-id"];
          if(!text(brain.id,160)||!uuid.test(subject))throw Error("Missing brain identity");
          config={key,subject,brain:brain.id};creditHold=false;
        }else return send(400,{error:"Unknown provider"});
        return send(200,state());
      }catch{return send(502,{error:"The provider could not be reached. Check your connection and try again."});}
      finally{connecting=false;}
    }
    if(path==="/memory/turn"||path==="/memory/encounter"){
      if(!google)return send(503,{error:"Connect Gemini to generate dialogue."});
      if(turns>=2)return send(429,{error:"The residents are answering other requests. Try again in a moment."});
      turns++;
      const cancel=new AbortController();
      res.on("close",()=>{if(!res.writableEnded)cancel.abort();});
      try{
        if(path==="/memory/encounter"){
          const {encounterSchema,generateEncounter}=await import("./ambient-agent.mjs");
          const parsed=encounterSchema.safeParse(body);
          if(!parsed.success)return send(400,{error:"Invalid resident encounter."});
          const t=parsed.data,connection=google;
          const {memory,label}=await dialogueMemory({town:t.town,ids:t.ids,query:t.topic,sourceIds:t.history.map(m=>m.sourceId).filter(Boolean)});
          if(cancel.signal.aborted)return;
          const {used,...answer}=await generateEncounter(connection,t,memory,fetchUpstream,AbortSignal.any([cancel.signal,AbortSignal.timeout(24000)]));
          return send(200,{...answer,model:connection.model,memory:used.length?"Living Brain":memory?"Current conversation":label});
        }
        const {turnSchema,generateTurn}=await import("./resident-agent.mjs");
        const parsed=turnSchema.safeParse(body);
        if(!parsed.success)return send(400,{error:"The game could not format that turn. Refresh and try again."});
        const t=parsed.data,connection=google;
        const query=t.intent==="greet"?t.activity?.description||"Any unfinished plans with the traveler?":t.words;
        const {memory,label}=await dialogueMemory({town:t.town,ids:["you",t.id],query,sourceIds:t.memories.map(m=>m.sourceId).filter(Boolean)});
        if(cancel.signal.aborted)return;
        if(!connection)return send(503,{error:"Gemini was disconnected."});
        const {used,...answer}=await generateTurn(connection,t,memory,fetchUpstream,AbortSignal.any([cancel.signal,AbortSignal.timeout(24000)]));
        const sources=memory?[memory,...memory.related]:[];
        const cited=used.map(id=>sources.find(s=>s.sourceId===id)).filter(Boolean);
        const [first,...rest]=cited;
        const receipt=first?{title:first.title,sourceId:first.sourceId,lines:first.lines,
          kind:first.sourceId===memory.sourceId?memory.kind:"source",related:rest.map(({sourceId,title,lines})=>({sourceId,title,lines}))}:null;
        return send(200,{...answer,model:connection.model,memory:receipt?"Living Brain":memory?"Current conversation":label,receipt});
      }catch(e){
        if(cancel.signal.aborted)return;
        const code=e.statusCode;
        return send(502,{error:code===429?"Gemini reached the account’s rate or quota limit.":code===403||code===401?"Gemini rejected the API key.":code===404?"This Gemini model is unavailable. Choose another model.":"Gemini didn’t finish this reply."});
      }finally{turns--;}
    }
    if(!config)return send(503,{error:"Local memory mode"});
    if(!body||!uuid.test(body.town)||!Array.isArray(body.ids)||body.ids.length!==2||new Set(body.ids).size!==2||!body.ids.every(id=>people.has(id)))
      return send(400,{error:"Invalid town or pair"});
    const pair=[...body.ids].sort().join(" and "),label="Lantern Market / "+pair;
    try{
      if(path==="/memory/capture"){
        if(!uuid.test(body.event)||!text(body.topic,120)||!Array.isArray(body.lines)||body.lines.length<2||body.lines.length>4||!body.lines.every(l=>text(l,320)))
          return send(400,{error:"Invalid conversation"});
        const capture=await upstream("/captures",{kind:"integration",label,
          originRef:"lantern:"+body.town+":"+body.event,content:["Town "+body.town,pair+" discussed "+body.topic,...body.lines].join("\n")});
        const sourceId=capture.id||capture.sourceId||capture.source?.id;
        if(!text(sourceId,160))throw Error("Missing source");
        return send(200,{sourceId});
      }
      if(!Array.isArray(body.sourceIds)||body.sourceIds.length>80||!body.sourceIds.every(id=>text(id,160)))
        return send(400,{error:"Invalid source IDs"});
      if(body.query!==undefined&&!text(body.query,240))return send(400,{error:"Invalid memory question"});
      const hit=await recallFromBrain(upstream,body);
      return send(200,{sourceId:hit?.sourceId||null,receipt:hit});
    }catch(e){return e.statusCode===402?send(402,{error:creditMessage}):send(502,{error:"Living Brain could not complete this request"});}
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const config=process.argv.includes("--living-brain")?{
    key:process.env.LIVING_BRAIN_API_KEY,subject:process.env.LIVING_BRAIN_SUBJECT_ID,brain:process.env.LIVING_BRAIN_BRAIN_ID
  }:null;
  if(config&&(!config.key||!uuid.test(config.subject)||!text(config.brain,160))){
    console.error("Live mode needs LIVING_BRAIN_API_KEY, LIVING_BRAIN_SUBJECT_ID (UUID) and LIVING_BRAIN_BRAIN_ID.");process.exit(1);}
  const port=Number(process.env.LANTERN_MARKET_PORT||4178);
  const key=process.env.GEMINI_API_KEY||process.env.GOOGLE_API_KEY;
  const googleConfig=process.argv.includes("--vertex")?await (await import("./cloud-login.mjs")).vertexFromLogin():key?{key,model:process.env.GEMINI_MODEL||"gemini-flash-latest"}:null;
  const server=makeServer(config,fetch,{googleConfig});
  server.on("error",e=>{console.error("Could not start "+basename(fileURLToPath(import.meta.url))+" ("+e.code+").");process.exitCode=1;});
  server.listen(port,"127.0.0.1",()=>console.log("Living Game: http://127.0.0.1:"+server.address().port+"/ ("+(config?"Living Brain enabled":"local memory")+")"));
}

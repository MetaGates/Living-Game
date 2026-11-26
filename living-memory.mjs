// Living Brain may retain a completed capture without generating a page for it.
// Resolve original source text in both cases. Every excerpt must belong to this town and pair.
const eventId=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const stopWords=new Set("about again could from gave give have here know last much remember said some talk talked tell that them then there they this what when which with would your".split(" "));
const words=s=>new Set((s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(w=>!stopWords.has(w)));

function readExchange(source,town,pair){
  const prefix="lantern:"+town+":";
  if(source?.kind!=="integration"||source.label!=="Lantern Market / "+pair||
    !source.originRef?.startsWith(prefix)||!eventId.test(source.originRef.slice(prefix.length))||
    typeof source.content!=="string"||!source.id)return null;
  const [where,subject,...spoken]=source.content.split("\n");
  const marker=pair+" discussed ";
  if(where!=="Town "+town||!subject?.startsWith(marker)||spoken.length<2)return null;
  return {sourceId:source.id,title:subject.slice(marker.length,marker.length+120),
    lines:spoken.slice(0,4).map(s=>s.slice(0,320)),createdAt:source.createdAt||""};
}

export async function recallFromBrain(upstream,{town,ids,sourceIds=[],query=""}){
  const pair=[...ids].sort().join(" and ");
  let hits=[];
  try{hits=await upstream("/search",{query:(query||"Previous conversations and trades")+" in Lantern Market between "+pair,topK:5});}
  catch(err){if([401,402,403].includes(err.statusCode))throw err;}
  const pages=await Promise.allSettled(hits.filter(h=>h?.status==="active"&&typeof h.slug==="string").slice(0,3)
    .map(h=>upstream("/pages/"+encodeURIComponent(h.slug))));
  const pageRefs=new Map();
  for(const result of pages){
    if(result.status!=="fulfilled")continue;
    const page=result.value;
    if(page.status!=="active"||!Array.isArray(page.sources))continue;
    for(const {ingestSourceId} of page.sources)if(ingestSourceId&&!pageRefs.has(ingestSourceId))pageRefs.set(ingestSourceId,page);
  }
  const wanted=[...new Set([...sourceIds,...[...pageRefs.keys()].slice(0,32)])];
  const exchanges=new Map();
  const add=batch=>{
    for(const source of batch.items||[]){
      const exchange=readExchange(source,town,pair);
      if(exchange)exchanges.set(exchange.sourceId,exchange);
    }
  };
  for(let i=0;i<wanted.length;i+=40){
    add(await upstream("/sources?ids="+encodeURIComponent(wanted.slice(i,i+40).join(","))));
  }
  // A new tab can reopen a town with only its save identifier. Recent original
  // sources cover this case even when Living Brain hasn't made a page.
  if(!sourceIds.length||!exchanges.size){
    let offset=0;
    do{
      const batch=await upstream("/sources?limit=80&offset="+offset);add(batch);
      offset+=batch.items?.length||0;
      if(exchanges.size>=3||!batch.items?.length||offset>=batch.total)break;
    }while(offset<400);
  }
  const terms=words(query);
  const rank=e=>{
    const tokens=words(e.title+" "+e.lines.join(" "));
    const overlap=[...terms].reduce((score,term)=>score+(tokens.has(term)?1:0),0);
    return overlap+(pageRefs.has(e.sourceId)?1:0);
  };
  const ranked=[...exchanges.values()].sort((a,b)=>rank(b)-rank(a)||b.createdAt.localeCompare(a.createdAt));
  if(!ranked.length)return null;
  const [first,...others]=ranked,page=pageRefs.get(first.sourceId);
  const exclusive=page?.sources?.length&&page.sources.every(s=>exchanges.has(s.ingestSourceId));
  return {sourceId:first.sourceId,title:first.title,lines:first.lines,
    kind:page?"page":"source",summary:exclusive?String(page.summary||"").slice(0,450):"",
    related:others.slice(0,2).map(({sourceId,title,lines})=>({sourceId,title,lines}))};
}

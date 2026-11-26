import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { recallFromBrain } from "./living-memory.mjs";

const town=randomUUID(),ids=["nell","you"];
function capture(place,pair,title,...lines){
  return {id:randomUUID(),kind:"integration",label:"Lantern Market / "+pair,
    originRef:"lantern:"+place+":"+randomUUID(),createdAt:new Date().toISOString(),
    status:"completed",content:["Town "+place,pair+" discussed "+title,...lines].join("\n")};
}
const quote=capture(town,"nell and you","Cake for Wren","You: The cake is for Aunt Wren.","Nell: One apple.");
const trade=capture(town,"nell and you","Apple trade","You: Here is the apple.","Nell: Enjoy the cake.");
const unrelated=capture(randomUUID(),"nell and you","Elsewhere","You: Someone else's story.","Nell: Of course.");
const otherResident=capture(town,"pip and you","A map","You: Where is the river?","Pip: That way.");
function service({page=null,sources=[quote,trade,unrelated,otherResident],failSearch=false}={}){
  return async path=>{
    if(path==="/search"){
      if(failSearch)throw Object.assign(Error("search unavailable"),{statusCode:503});
      return page?[{slug:"a-page",status:"active"}]:[];
    }
    if(path==="/pages/a-page")return page;
    const url=new URL(path,"https://example.invalid");
    assert.equal(url.pathname,"/sources");
    const ids=url.searchParams.get("ids");
    const items=ids?sources.filter(s=>ids.split(",").includes(s.id)):sources;
    return {items,total:items.length};
  };
}
test("reads original words after a completed capture produces no page or browser receipt",async()=>{
  const hit=await recallFromBrain(service(),{town,ids,query:"Wren"});
  assert.equal(hit.sourceId,quote.id);assert.equal(hit.kind,"source");assert.deepEqual(hit.lines,["You: The cake is for Aunt Wren.","Nell: One apple."]);
  assert.deepEqual(hit.related.map(e=>e.sourceId),[trade.id]);
});
test("keeps original sources usable during a page search outage",async()=>{
  const hit=await recallFromBrain(service({failSearch:true}),{town,ids,query:"trade",sourceIds:[trade.id]});
  assert.equal(hit.sourceId,trade.id);
});
test("reads a compiled page while keeping another town's words out of the result",async()=>{
  const page={status:"active",summary:"Contains private mixed details",sources:[quote,unrelated].map(s=>({ingestSourceId:s.id}))};
  const hit=await recallFromBrain(service({page}),{town,ids,sourceIds:[quote.id,otherResident.id]});
  assert.equal(hit.kind,"page");assert.equal(hit.summary,"");assert.deepEqual(hit.related,[]);
  assert.equal(hit.sourceId,quote.id);
});
test("rejects foreign source receipts and spoofed origin or participant labels",async()=>{
  const swapped={...quote,id:randomUUID(),content:unrelated.content};
  const badRef={...quote,id:randomUUID(),originRef:"lantern:"+town+":invalid"};
  const sources=[unrelated,otherResident,swapped,badRef];
  const hit=await recallFromBrain(service({sources}),{town,ids,sourceIds:sources.map(s=>s.id)});
  assert.equal(hit,null);
});

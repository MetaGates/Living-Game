"use strict";
window.MarketConnections=(()=>{
  const $=id=>document.getElementById(id),dialog=$("settings");
  let connection={google:null,enabled:false},working=false,townId=null;
  const hosted=["http:","https:"].includes(location.protocol);
  function apply(state){
    connection=state;
    $("googleState").textContent=state.google||"Off";$("brainState").textContent=state.needsCredit?"Connected · credit needed":state.enabled?"Connected":"Off";
    $("creditHelp").hidden=$("retryBrain").hidden=!state.needsCredit;
    $("vertexProject").hidden=!state.vertexProject;$("vertexProject").textContent=state.vertexProject?"Google Cloud project · "+state.vertexProject:"";
    $("studioFields").hidden=!!state.vertexProject;$("googleKey").required=!state.vertexProject;
    $("stopGoogle").hidden=!state.google;$("stopBrain").hidden=!state.enabled;
    $("mode").textContent=(state.google?"Gemini dialogue":"Scripted dialogue")+" · "+(state.needsCredit?"Living Brain needs credit":state.enabled?"Living Brain connected":"Local memory");
    document.dispatchEvent(new CustomEvent("market-connections",{detail:state}));
  }
  async function refresh(){
    if(!hosted)return;
    try{const r=await fetch("/memory/status",{cache:"no-store"});if(r.ok)apply(await r.json());}catch{/* Offline game stays playable. */}
  }
  async function configure(provider,disconnect){
    if(working||!hosted)return;
    const keyField=$(provider==="google"?"googleKey":"brainKey");
    const body=disconnect?{provider}:provider==="google"&&connection.vertexProject?{provider:"vertex"}:{provider,key:keyField.value.trim(),model:$("modelId").value.trim(),town:townId?.()};
    keyField.value="";working=true;
    for(const b of dialog.querySelectorAll("form button"))b.disabled=true;
    $("setupResult").textContent=disconnect?"Disconnecting…":"Checking connection…";
    try{
      const res=await fetch("/memory/"+(disconnect?"disconnect":"connect"),{method:"POST",headers:{"Content-Type":"application/json","X-Lantern-Game":"1"},
        body:JSON.stringify(body),signal:AbortSignal.timeout(22000)});const result=await res.json();
      if(!res.ok)throw Error(result.error||"Connection failed.");
      apply(result);$("setupResult").textContent=disconnect?"Disconnected.":provider==="google"?"Model verified. Talk to a resident to generate a reply.":"Town brain connected.";
    }catch(e){$("setupResult").textContent=e.message||"Connection failed.";}
    finally{working=false;for(const b of dialog.querySelectorAll("form button"))b.disabled=false;}
  }
  $("configure").onclick=()=>{dialog.showModal();$("setupResult").textContent=hosted?"":"Open the local server at http://127.0.0.1:4178/ to connect providers.";void refresh();};
  $("closeSettings").onclick=()=>dialog.close();
  $("retryBrain").onclick=async()=>{
    if(working)return;
    working=true;$("retryBrain").disabled=true;$("setupResult").textContent="Retrying memory sync…";
    try{
      const r=await fetch("/memory/retry",{method:"POST",headers:{"Content-Type":"application/json","X-Lantern-Game":"1"},body:"{}",signal:AbortSignal.timeout(8000)});
      const result=await r.json();if(!r.ok)throw Error(result.error);
      $("setupResult").textContent="Sync resumed. Queued conversations will be sent from this browser.";apply(result);
    }catch(e){$("setupResult").textContent=e.message||"Could not retry.";}
    finally{working=false;$("retryBrain").disabled=false;}
  };
  dialog.addEventListener("close",()=>{$("googleKey").value="";$("brainKey").value="";});
  for(const [provider,form,stop] of [["google","googleForm","stopGoogle"],["brain","brainForm","stopBrain"]]){
    $(form).onsubmit=e=>{e.preventDefault();void configure(provider,false);};
    $(stop).onclick=()=>void configure(provider,true);
    if(!hosted)for(const control of $(form).elements)control.disabled=true;
  }
  window.addEventListener("focus",refresh);
  return {start(getTown){townId=getTown;void refresh();},get state(){return connection;},get vision(){return $("vision").checked;},refresh};
})();

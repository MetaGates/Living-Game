"use strict";
window.Market = (() => {
  const people = {
    you: {name:"You", role:"Traveler", coat:"#4f8fa6", trim:"#c6ebd7", hair:"#563c40", skin:"#efbd96"},
    nell:{name:"Nell", role:"Baker", coat:"#ce6947", trim:"#f8d68d", hair:"#704343", skin:"#ebaf83"},
    pip: {name:"Pip", role:"Courier", coat:"#5b9471", trim:"#e9c16e", hair:"#654239", skin:"#b87955"},
    ash: {name:"Ash", role:"Barber", coat:"#857294", trim:"#dfa7ae", hair:"#454754", skin:"#d69e7b"}
  };
  // Each topic has something to ask, a reply, and a line that recalls it later.
  const catalog = {
    ring:["the brass ring","Did you ever find that brass ring?","In a flour sack. There's still dough in the engraving.","I tried scrubbing that flour out of the brass ring."],
    parcel:["the blue parcel","Who ordered the blue parcel?","Nobody. It's a birthday present. Mind the ribbon!","I kept the ribbon from that blue parcel."],
    sign:["the crooked sign","Does the new shop sign look straight?","Only if you stand with one shoe off.","I tried your one-shoe trick on the shop sign."],
    goose:["the toll goose","What chased me off the old bridge?","The toll goose. Take a handful of peas next time.","Your peas got me past the toll goose."],
    map:["the missing map","Where did you leave the spare map?","Inside milepost six. Knock twice. The lid sticks.","I found the map inside milepost six."],
    bell:["the midnight bell","Why did the bell ring at midnight?","My cloak caught the rope. Let's keep that between us.","I've kept your midnight bell secret."],
    spoon:["the bent spoon","Can anyone fix a spoon bent like this?","That's a ladle! What have you been eating?","That bent ladle still fits in my pocket."],
    frogs:["the singing frogs","What's singing in the rain barrel?","Three frogs. The one with the deep voice is called Mayor.","How's Mayor, that singing barrel frog?"],
    scarf:["the red scarf","Could someone mend this old red scarf?","One stitch for every time you say please.","Those stitches held up in the red scarf."]
  };
  const residentTopics={nell:["ring","sign","parcel"],pip:["goose","map","parcel"],ash:["scarf","bell","frogs"]};
  const routes=[
    {ids:["nell","pip"],topics:["ring","parcel","sign"],spot:[150,162]},
    {ids:["pip","ash"],topics:["goose","map","bell"],spot:[316,210]},
    {ids:["ash","nell"],topics:["spoon","frogs","scarf"],spot:[205,239]}
  ];
  const items={
    apple:"Orchard apple",cake:"Honey cake",map:"Ferry map",compass:"Brass compass"
  };
  const stalls={
    nell:{item:"cake",price:3,wants:"apple",hello:"Mind the flour on the counter. I’ve just pulled the last honey cake out of the oven.",
      quote:"Three coins. The middle is all warm honey. Bring me an orchard apple for tomorrow’s filling and we can call it even.",
      again:"Still looking for that honey cake? Three coins, just like I promised. It’s under the cloth.",
      paid:"How was that cake? I put the crisp corner in yours. Pip always tries to claim it.",
      swapped:"I sliced the apple you gave me for the next batch. Did the honey cake make it home in one piece?",
      sale:"Here, take the corner piece. Keep it level or you’ll wear the honey.",
      swap:"That apple smells like autumn. Here’s your cake. I’ll save a slice of tomorrow’s for myself.",
      tip:"Pip has been drawing the ferry route since sunrise. I’d wager that cake could buy his clean copy.",
      repeat:"I’ve scraped the last crumbs off the tray. Tell me if Pip asks where they went."},
    pip:{item:"map",price:5,wants:"cake",hello:"Hold this corner down for me? A gust stole my last map halfway through drawing the river.",
      quote:"Five coins for the ferry map. Or Nell’s honey cake. I missed breakfast drawing those bends.",
      again:"Still after that ferry map? I kept the dry copy for you. Five coins, or something from Nell’s oven.",
      paid:"Did my ferry map get you across? If the geese moved the landing again, mark it in pencil.",
      swapped:"That honey cake barely made it to the bridge. How’s the ferry map holding up?",
      sale:"Fold it along the river. That way the landing is the first thing you see.",
      swap:"Oh, the corner piece! Here’s the ferry map. The little cross is the dry way down.",
      tip:"Show it to Ash. He can find north under a blanket, but he still took the wrong ferry yesterday.",
      repeat:"You have my clean copy. The other one has breakfast on it."},
    ash:{item:"compass",price:6,wants:"map",hello:"Set your pack down a minute. Hear that little tick? First compass I’ve fixed that sounds like a cricket.",
      quote:"Six coins for the compass. I’d sooner have Pip’s ferry map. North is no help when the crossing moves.",
      again:"Still looking for a compass? The needle’s settled. Six coins, unless you found me a ferry map.",
      paid:"How’s that compass I sold you? Tap the lid once if the needle sticks.",
      swapped:"I found the crossing on your ferry map. Has the compass found you anything good yet?",
      sale:"Yours. That scratch on the lid points north when the hinge faces you. Old habit.",
      swap:"There’s the landing! Take the compass. I can get where I’m going with this.",
      tip:"Keep this one. Head west from the well at sunset and the little window in the lid catches the last light.",
      repeat:"That was my only compass. I’m traveling by landmarks now."}
  };
  const followups={
    ring:["Whose fingerprint was it?","Pip’s. One loop and a tiny scar. That boy signs everything, even the flour."],
    parcel:["What was inside?","A little wooden pear. Nell turns it sideways when the shop shuts."],
    sign:["Did anyone fix it?","We shortened the left chain. Now the street looks crooked."],
    goose:["Did the peas actually work?","For the crossing, yes. Now the goose follows me home."],
    map:["Why milepost six?","It’s the only hollow one. Five is solid. I bruised my knuckles checking."],
    bell:["Did anyone hear it?","Everybody. Nell baked breakfast four hours early."],
    spoon:["What happened to the ladle?","We hung it by the well. Best drinking cup in the square."],
    frogs:["How’s Mayor doing?","He has a tenor now. They rehearse whenever it rains."],
    scarf:["Did the stitches hold?","Through two storms. There’s one red thread on every coat in town."]};
  const firstLines=["Pip, there’s flour on your sleeve again.","Ash, you know all the shortcuts. Can I borrow your ears?","Nell, put the kettle on. I’ve brought you a puzzle."];
  const stallNews={
    nell:{title:"tomorrow’s baking",buy:"Sold the last honey cake. I was hoping to sneak a corner with my tea.",swap:"Took a fine red apple for my last cake. Apple tarts tomorrow, I think.",
      reply:"Set one aside for the morning post? I’ll bring my own napkin this time.",callback:"I set a tart tin aside for the morning post."},
    pip:{title:"the ferry crossing",buy:"Someone finally paid me for my ferry map. I spent longer drawing the geese than the river.",swap:"Swapped my ferry map for a honey cake. For once I finished a route with crumbs in my pockets.",
      reply:"Did you draw the gate on the south bank? Took me a wet boot to find it.",callback:"I pencilled that south gate onto my next map."},
    ash:{title:"the empty compass pocket",buy:"Sold my brass compass. I still pat my coat pocket every time I turn a corner.",swap:"Traded my old compass for a ferry map. My pocket feels oddly light.",
      reply:"Put a pear in there. When it gets heavy enough to notice, it’s lunchtime.",callback:"I tried your pear-in-the-pocket trick. Lunch came early."}
  };
  function pocket(save){
    const bag={coins:6,items:{apple:1,cake:0,map:0,compass:0},deals:{}};
    for(const e of save.meetings){
      const d=e.deal;
      if(!d||!Object.hasOwn(stalls,d.seller)||!["buy","swap"].includes(d.kind)||bag.deals[d.seller])continue;
      const stall=stalls[d.seller];
      if(d.kind==="buy")bag.coins-=d.price;
      else bag.items[stall.wants]--;
      bag.items[stall.item]++;
      bag.deals[d.seller]=d.kind;
    }
    return bag;
  }
  function tradeIssue(bag,id,kind){
    const stall=stalls[id];
    if(bag.deals[id])return "Already traded";
    if(kind==="buy"&&bag.coins<stall.price)return "Need "+(stall.price-bag.coins)+" more coins";
    if(kind==="swap"&&!bag.items[stall.wants])return "Need "+items[stall.wants].toLowerCase();
    return "";
  }
  function merchantMemory(save,id){
    const stall=stalls[id],deal=pocket(save).deals[id];
    if(deal)return deal==="buy"?stall.paid:stall.swapped;
    return history(save,"you",id).some(e=>e.deal?.kind==="quote")?stall.again:"";
  }
  function visits(records){return new Set(records.map(e=>e.visit||e.id)).size;}
  const pairKey=(a,b)=>[a,b].sort().join("|");
  const name=id=>people[id].name;
  function newTown(){return {version:1,town:crypto.randomUUID(),meetings:[]};}
  function load(storage){
    const raw=storage.getItem("lantern-market-v1");
    if(!raw) return newTown();
    const save=JSON.parse(raw);
    if(save.version!==1 || typeof save.town!=="string" || !Array.isArray(save.meetings)) throw Error("Unreadable journal");
    for(const entry of save.meetings){
      if(!Array.isArray(entry.ids)||entry.ids.length!==2||!entry.ids.every(id=>Object.hasOwn(people,id))||
        !Array.isArray(entry.lines)||typeof entry.topic!=="string"||typeof entry.title!=="string"||
        typeof entry.id!=="string"||!entry.lines.every(line=>typeof line==="string")) throw Error("Unreadable meeting");
    }
    return save;
  }
  function history(save,a,b){const key=pairKey(a,b);return save.meetings.filter(m=>pairKey(...m.ids)===key);}
  function lastCut(save){return save.meetings.findLast(e=>e.ids.includes("ash")&&e.ids.includes("you")&&["trim","crop"].includes(e.haircut));}
  function callback(entry){
    if(entry.haircut)return entry.haircut==="crop"?"How are you getting on with the short sides?":"Is that fringe sitting right now?";
    if(entry.deal){const stall=stalls[entry.deal.seller];return {quote:stall.again,buy:stall.paid,swap:stall.swapped}[entry.deal.kind];}
    if(entry.topic.startsWith("advice.")&&Object.hasOwn(stalls,entry.topic.slice(7)))return stalls[entry.topic.slice(7)].tip;
    if(entry.topic.startsWith("news.")&&Object.hasOwn(stallNews,entry.topic.slice(5)))return stallNews[entry.topic.slice(5)].callback;
    return Object.hasOwn(catalog,entry.topic)?catalog[entry.topic][3]:"";
  }
  function typed(id,words){
    const text=words.trim().slice(0,120);
    if(!text) return null;
    const match=Object.keys(catalog).find(key=>text.toLowerCase()===catalog[key][1].toLowerCase());
    if(match) return {topic:match,title:catalog[match][0],question:text,reply:catalog[match][2]};
    const talk=[
      [/\b(thanks?|thank you)\b/i,{nell:"Come back hungry.",pip:"Any time. I go that way most mornings.",ash:"We’re square, traveler."}],
      [/\b(who are you|what do you do)\b/i,{nell:"I’m Nell. I bake the bread here. I’ve known Pip since he could just see over this counter.",pip:"I’m Pip. I do the post round. The ferry mail gets its own bag.",ash:"Ash. That barber chair over there is mine. I used to mend things for a living."}],
      [/\b(hello|hi|how are you)\b/i,{nell:"Quite well. The oven’s behaving and no one’s asked for credit. How are you finding our square?",pip:"Better now I’ve set the mailbag down. Feel the dent that strap left!",ash:"Fine weather for a slow walk. I’m practicing those."}]
    ];
    for(const [pattern,reply] of talk)if(pattern.test(text))return {topic:"custom",title:text,question:text,reply:reply[id]};
    const first={nell:"Go on, I’m listening.",pip:"Hang on, what do you mean?",ash:"Tell me a little more."};
    return {topic:"custom",title:text,question:text,reply:first[id]};
  }
  return {people,catalog,residentTopics,routes,pairKey,name,newTown,load,history,callback,typed,lastCut,
    items,stalls,pocket,tradeIssue,merchantMemory,visits,followups,firstLines,stallNews};
})();

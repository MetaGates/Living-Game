"use strict";
// The clock advances while the player is in the square. A new day starts at the bakery.
const MarketDay = (() => {
  const places={
    bakery:{location:"Nell’s bakery",spot:[102,139]}, front:{location:"the bakery counter",spot:[124,141]},
    post:{location:"the post office",spot:[236,134]}, postStep:{location:"the post office steps",spot:[212,140]},
    barber:{location:"Ash’s barbershop",spot:[345,145]}, chair:{location:"Ash’s barber chair",spot:[366,145]},
    barberWait:{location:"the barbershop step",spot:[387,157]},
    lunch:{location:"the lunch bench",spot:[160,221]}, lunchEnd:{location:"the lunch bench",spot:[185,221]},
    riverside:{location:"the river steps",spot:[402,204]}
  };
  function task(id,place,label,description,opener,question,answer,prop="",direction="down"){
    return {id,...places[place],label,description,opener,question,answer,prop,direction};
  }
  const work={
    bake:task("bake","bakery","Cooling the loaves","Nell is sliding warm loaves onto the cooling rack.","Mind your sleeve. That tray's just come out.","What’s in the oven?","The brown loaves are out. I’ve got rolls in there now.","tray"),
    mail:task("mail","front","Delivering the bakery post","Pip has an envelope for Nell's bakery and needs to hand it to her.","I've got to get this envelope to Nell before she puts her hands back in the dough.","Who's the letter for?","Nell. I know the handwriting, but the letter's hers.","letter","left"),
    sort:task("sort","post","Sorting letters","Pip is sorting envelopes into his delivery bag by street.","Give me a second. This one's for Mill Lane, not Mill Road.","How do you sort the post?","I pack the farthest house at the bottom. Saves me emptying the whole bag at every door.","letter"),
    towels:task("towels","barber","Folding clean towels","Ash is folding clean towels beside his barber chair. He can give the traveler a haircut.","Morning. Come in. Let me move these towels off the chair.","Is the chair free?","It is. I’ve just put out a clean cape.","comb"),
    proof:task("proof","bakery","Shaping bread rolls","Nell is pinching dough into rolls and setting them out to rise.","I've got flour up to my elbows. You can pull that stool a little closer.","What are you making?","Dinner rolls. Squeeze them too hard and they’ll bake up like stones.","tray"),
    waitTrim:task("wait-trim","chair","Here for a haircut","Pip is at Ash's chair for a quick trim before the next mail round.","My cap keeps pushing my fringe into my eyes. Ash said he'd take a little off.","Having a haircut?","Just the fringe. I still need it to fit under this cap.","","left"),
    waitOutside:task("wait-outside","barberWait","Waiting for the barber","Pip is giving Ash and his customer some room while he waits for a trim.","Go on, take your time. I've got a minute before the next round.","Are you next?","I am. Just want my fringe trimmed.","letter","left"),
    trim:task("trim","barber","Getting the chair ready","Ash is setting out a fresh cape and comb for Pip’s haircut appointment.","Pip’s due for a trim. Will you give me a hand moving this cape?","Who's coming in?","Pip. Just a little off the fringe so he can see past his cap.","comb","right"),
    clippings:task("clippings","barber","Sweeping up hair","Ash is sweeping the loose clippings from beside his barber chair. The chair is free.","All done here. Let me brush that hair off the seat for you.","Is the chair free?","It is. I'll get a fresh cape.","broom"),
    lunchBread:task("lunch-bread","lunch","Unwrapping lunch","Nell has brought bread and butter to the bench for her own lunch.","Sit a minute. I've finally got both hands free.","What did you bring for lunch?","A heel of bread and some butter. The crust is my favorite bit.","tray","right"),
    lunchAsh:task("lunch-ash","lunchEnd","Stopping for lunch","Ash is taking a break from cutting hair and opening his lunch tin.","Can you slide over a touch? There's room for both of us.","What's for lunch?","Cheese and an apple. I'll open the shop again after lunch.","cup","left"),
    river:task("river","riverside","Taking the riverside route","Pip is bringing the afternoon post down to the river steps.","I've got time to walk a little way with you. My next stop's down by the water.","Where are you headed?","The river steps. The ferry crew collect their letters there.","letter"),
    pickup:task("pickup","postStep","Posting the flour order","Nell has brought the next flour order to Pip for the mill.","Just dropping off my flour order. I nearly forgot to put my name on it.","What are you posting?","My order for the mill. We go through more flour when I make rolls.","letter","right"),
    collect:task("collect","post","Taking the outgoing post","Pip is checking the outgoing post before the last collection.","I'm closing the mailbag in a minute. Have you got a letter?","Which letters go out today?","Anything here before I tie the bag. After that it waits till morning.","letter","left"),
    counter:task("counter","bakery","Wrapping bread","Nell is wrapping the cooled bread in paper at her counter.","Can you hold this corner? This paper keeps folding back on me.","Why wrap the bread now?","It's cool enough. Wrap it hot and the crust goes soft.","tray"),
    combs:task("combs","barber","Cleaning the combs","Ash is washing his combs between customers. The chair is free.","Come in. I'll dry my hands.","Got room for a trim?","Of course. Let me hang this towel up.","comb"),
    shutBakery:task("shut-bakery","bakery","Sweeping the bakery step","Nell is brushing flour off her step before closing.","I swear half that flour ends up outside. How was your day?","Are you closing up?","Soon. I need a clean floor for the morning.","broom"),
    shutPost:task("shut-post","post","Packing tomorrow’s mail","Pip is packing the remaining letters for tomorrow's round.","That's the last collection gone. I can take my cap off now.","Have you finished your round?","For today. I'm putting tomorrow's letters in order before I go.","letter"),
    shutShop:task("shut-shop","barber","Tidying the barber chair","Ash is wiping down the chair at the end of the day. There's time for one more trim.","There's time if you're after a trim. I've only put one towel away.","Are you still open?","For a little while. Take a seat.","comb"),
    collectTowels:task("collect-towels","chair","Collecting a laundry parcel","Pip has stopped at the barbershop to collect folded towels for the laundry.","I'm picking up a parcel first, then I'm off to the post office.","What’s in the parcel?","Ash’s used towels. They're going to the laundry.","letter","left"),
    packTowels:task("pack-towels","barber","Bundling the laundry","Ash is tying the bag of used barber towels for Pip to take to the laundry.","Hang on while I tie this up. I don’t want Pip losing towels all over the square.","Where do the towels go?","The laundry. They’ll be back clean for tomorrow.","comb","right")
  };
  function appointment(id,ids,location,title,reason,lines,after){
    return {id,ids,location,title,reason,lines,after};
  }
  const delivery=appointment("bakery-post",["pip","nell"],places.bakery.location,"The bakery post",
    "Pip needs to hand Nell her envelope while she has flour on her hands.",
    ["Nell, there’s a letter for you. Where can I put it?","On the shelf by the tins, please. I’ll get flour all over it.","There you are. It’s tucked under the blue tin."],
    {pip:"sort",nell:"bake"});
  const haircut=appointment("pip-haircut",["ash","pip"],places.barber.location,"A trim for Pip",
    "Ash is cutting Pip's fringe just above his eyebrows so his cap stays out of his eyes. Pip has letters to deliver afterward.",
    ["Cap off a second, Pip. How short do you want the front?","Just above my eyebrows. I still want some hair when I take my cap off.","Try it on now. Can you see out from under the brim?"],
    {ash:"clippings",pip:"sort"});
  const laundry=appointment("towel-parcel",["pip","ash"],places.barber.location,"Towels for the laundry",
    "Pip is collecting the bundled barber towels and Ash needs to tie them securely.",
    ["Is that the laundry parcel, Ash?","It is. Give me a second to get the knot tight.","Here, loop it over my arm. That leaves a hand free for the post."],
    {ash:"combs",pip:"sort"});
  const lunch=appointment("shared-lunch",["nell","ash"],places.lunch.location,"Bread and cheese at lunch",
    "Nell has bread at the lunch bench. Ash has cheese in his tin. They decide to share.",
    ["I've brought too much bread. Want the end piece?","Yes, please. I've got cheese if you want some.","That's lunch sorted, then. Break me off a corner."],{});
  const pickup=appointment("mill-letter",["nell","pip"],places.post.location,"The flour order",
    "Nell hands Pip her flour order for the mill before his last collection.",
    ["Does a letter for the mill still go out today?","You're just in time. Put it here before I tie the bag.","Thanks, Pip. I’d hate to run out of flour on a baking day."],
    {nell:"counter",pip:"river"});
  const phases=[
    {id:"morning",label:"Morning",duration:35,description:"The shops are opening and the morning post is arriving.",jobs:{nell:"bake",pip:"mail",ash:"towels"},meeting:delivery},
    {id:"late-morning",label:"Late morning",duration:47,description:"The baker shapes the next batch and Pip stops at the barbershop.",jobs:{nell:"proof",pip:"waitTrim",ash:"trim"},meeting:haircut},
    {id:"lunch",label:"Lunch break",duration:35,description:"The baker and barber take lunch while the courier walks his route.",jobs:{nell:"lunchBread",pip:"river",ash:"lunchAsh"},meeting:lunch},
    {id:"afternoon",label:"Afternoon",duration:40,description:"The mill order goes out with the last mail collection.",jobs:{nell:"pickup",pip:"collect",ash:"combs"},meeting:pickup},
    {id:"closing",label:"Closing time",duration:25,description:"The neighbors tidy their shops before heading home.",jobs:{nell:"shutBakery",pip:"shutPost",ash:"shutShop"},meeting:null}
  ];
  const dayLength=phases.reduce((total,p)=>total+p.duration,0);
  function phase(clock){
    const seconds=Math.max(0,clock),day=Math.floor(seconds/dayLength)+1;
    let elapsed=seconds%dayLength;
    let current=phases[0];
    for(const next of phases){current=next;if(elapsed<next.duration)break;elapsed-=next.duration;}
    if(current.id==="late-morning"&&(day-1)%3!==0)current={...current,jobs:{...current.jobs,ash:"packTowels",pip:"collectTowels"},meeting:laundry};
    return {...current,day,key:day+"-"+current.id,endsAt:seconds+current.duration-elapsed};
  }
  function routine(id,clock,finished=false,chairBusy=false){
    const part=typeof clock==="number"?phase(clock):clock;
    if(chairBusy&&id==="pip"&&!finished&&part.meeting?.id==="pip-haircut")return work.waitOutside;
    const job=finished&&part.meeting?.after[id]||part.jobs[id];
    return work[job];
  }
  return {phase,routine,dayLength};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=MarketDay;
if(typeof window!=="undefined")window.MarketDay=MarketDay;

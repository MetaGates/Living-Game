"use strict";
window.MarketArt=(()=>{
  const W=480,H=304,ink="#493f37",tau=Math.PI*2;
  const background=new Image();
  background.src="market-square.webp";
  const sizes=new WeakMap(),paths=new Map();
  function shape(c,data,fill,outline=null,width=.5){
    let path=paths.get(data);
    if(!path){path=new Path2D(data);paths.set(data,path);}
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(path);}
  }
  function ellipse(c,x,y,rx,ry,fill){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
  }
  function pill(c,x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function surface(canvas,w,h,scale){
    const px=Math.round(w*scale),py=Math.round(h*scale);
    if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
    const c=canvas.getContext("2d");c.setTransform(px/w,0,0,py/h,0,0);
    c.lineJoin="round";c.lineCap="round";c.imageSmoothingEnabled=true;
    return c;
  }
  function displayScale(canvas){
    if(!sizes.has(canvas)){
      sizes.set(canvas,canvas.getBoundingClientRect().width||W);
      if(window.ResizeObserver){
        const observer=new ResizeObserver(entries=>sizes.set(canvas,entries[0].contentRect.width||W));
        observer.observe(canvas);
      }
    }
    return Math.min(4,Math.max(1,Math.ceil(sizes.get(canvas)*(window.devicePixelRatio||1)*4/W)/4));
  }
  function walkable(x,y){
    return x>=32&&x<=428&&y>=121&&y<=264&&!(x>218&&x<253&&y>173&&y<192);
  }

  const wardrobe={
    you:{coat:"#367889",shadow:"#255566",trim:"#b3e0cc",hair:"#563e39",light:"#8b6050",skin:"#edb68d",cheek:"#da8c6d"},
    nell:{coat:"#c96349",shadow:"#934934",trim:"#f5d592",hair:"#784739",light:"#a86d4d",skin:"#f4be90",cheek:"#dd8b6c"},
    pip:{coat:"#56816b",shadow:"#355e54",trim:"#ecce80",hair:"#55392f",light:"#8e6349",skin:"#c98d62",cheek:"#b9745a"},
    ash:{coat:"#797394",shadow:"#534c68",trim:"#e4a294",hair:"#585356",light:"#979295",skin:"#d8a684",cheek:"#bb816b"}
  };
  function head(c,id,dir,blink,haircut=null,bareHead=false){
    const v=wardrobe[id],back=dir==="up",turn=dir==="left"?-1:dir==="right"?1:0;
    const cut=id==="you"&&["crop","trim"].includes(haircut)?haircut:null;
    const base=cut==="crop"?"M-5.95 -3.2 Q-6 -7.4 -.3 -7.8 Q6.45 -8.1 6.6 -2.4 Q6.4 .2 5.4 1 L-5.5 1.6Z":
      cut==="trim"?"M-6 -3.8 Q-4.85 -8.9 .8 -8.5 Q6.6 -8.35 6.8 -2.55 L5.9 2.4 Q.35 3.65 -5.9 2.5Z":
      "M-5.8 -4.1 Q-4.7 -9.1 .6 -8.4 Q6.7 -8.1 6.8 -2.5 Q6.9 2.4 3.5 4.2 L-4.2 4.4 Q-7.7 1.6 -5.8 -4.1 Z";
    shape(c,base,v.hair,ink,.5);
    if(!back){
      c.save();c.translate(turn*.75,0);
      ellipse(c,-5.8,.2,1.45,1.9,v.skin);ellipse(c,5.85,.15,1.45,1.9,v.skin);
      shape(c,"M-5.5 -4.9 Q-2 -7.2 3.3 -5.9 Q6.4 -4.5 5.95 -.5 Q5.6 4.9 .9 5.7 Q-4.1 6.1 -5.5 1.7 Q-6.3 -.5 -5.5 -4.9 Z",v.skin,ink,.42);
      shape(c,"M-5.4 -1.5 Q-5.1 3 .6 5.3 Q-3.9 5.4 -5.1 2.2 Q-5.8 .7 -5.4 -1.5Z",v.cheek);
      ellipse(c,-3.8+turn*.6,1.45,1.15,.65,v.cheek);ellipse(c,3.8+turn*.4,1.45,1,.55,v.cheek);
      c.save();c.translate(turn*.95,0);
      if(blink){shape(c,"M-3 .3 Q-2 .8 -1.4 .3 M1.6 .3 Q2.25 .8 3 .2",null,ink,.55);}
      else{ellipse(c,-2.25,.1,.57,.86,ink);ellipse(c,2.35,.05,.57,.86,ink);}
      shape(c,"M-.2 1.1 Q.9 1.6 .25 1.95",null,v.cheek,.52);
      shape(c,id==="ash"?"M-1.25 3.1 Q0 3.65 1.2 3":"M-1.45 2.88 Q0 4.15 1.55 2.85",null,ink,.55);c.restore();
      if(!cut)shape(c,"M-5.65 -.4 Q-6.6 -5.2 -3.8 -6.8 Q.1 -9.3 4.8 -6.2 Q6.6 -4.4 5.9 -1.9 Q4.55 -4 3.1 -4.75 Q1.7 -3 -1.4 -2.65 L-.5 -4.9 Q-3.7 -3.8 -5.65 -.4 Z",v.hair);
      if(id==="ash"){
        shape(c,"M-5 1.2 Q-3.7 3.2 -2.9 3.1 L-1.8 2.65 Q0 3.7 1.65 2.65 L2.9 3 Q4.5 2.5 5.4 .7 Q5.2 5.2 .8 6.45 Q-3 6.6 -5 2.6Z",v.hair);
        shape(c,"M-.9 3.9 Q.1 4.55 1.1 3.8",null,"#bfa692",.52);
      }c.restore();
    }else shape(c,"M-4.7 -.8 Q-2.5 1.9 .4 .9 Q3.35 .75 5.7 -1.7 M-3 1.7 Q-.7 2.85 1.6 2.4",null,v.light,.55);
    if(id==="nell"){
      ellipse(c,-6,1,1.6,3,v.hair);ellipse(c,-6.2,3.6,1.1,1.3,v.light);
      shape(c,"M-6.1 -5.1 Q-5.85 -8.7 -3.2 -10.4 Q-1.15 -11.25 .65 -10.15 Q4.45 -11.2 5.45 -8.8 L6.25 -5.45Z","#e9bd75","#866044",.65);
      shape(c,"M-6 -5.8 Q-.2 -4.85 6 -6.15 L6.3 -4.8 Q1.5 -3.65 -6.25 -4.3Z","#af6150");
      shape(c,"M-8.8 -4.4 Q-7.4 -5.95 -3.5 -5.2 Q1.5 -4.45 5.6 -5.6 Q8.15 -6.3 9 -5.2 Q9.25 -3.4 4.45 -3.2 Q-.1 -2.5 -5.2 -3.35 Q-8.65 -3.3 -8.8 -4.4Z","#f5d995","#866044",.55);
      ellipse(c,-4.45,-6,.9,.9,"#f3a594");
    }else if(id==="pip"&&!bareHead){
      shape(c,"M-6.55 -3 Q-7.15 -6.65 -4 -8.95 Q-.5 -11 3.6 -9.2 Q6.75 -8.2 7.2 -5.15 Q4.65 -3.2 .3 -3.35 L-4.7 -2.5Z","#39715f","#334f45",.65);
      shape(c,"M-4.9 -6.15 Q-2.45 -8.5 .1 -8.25 M1.3 -8.3 Q3.5 -7.5 4 -5.7",null,"#86a989",.55);
      shape(c,"M-4.7 -3.95 Q.8 -5.3 5.4 -5.15 Q8.2 -5.3 8 -4.1 Q6.6 -2.7 2.65 -2.7Z","#284d45");
    }else if(id==="ash"){
      shape(c,"M-6.6 -3.4 Q-6.2 -7.9 -3.45 -9.4 Q.8 -11.8 4.15 -9.4 Q6.5 -7.65 6.85 -3.4 Q2.3 -5.15 -6.6 -3.4Z","#758496","#4e5864",.6);
      shape(c,"M-6.6 -4.1 Q-1 -5.8 6.8 -4.2 L6.9 -2.6 Q1.6 -3.9 -6.4 -2.6Z","#a1a8a6","#5d6570",.38);
    }else if(cut==="crop"){
      shape(c,"M-6.25 -1.85 Q-7.35 -7.55 -2.45 -8.3 Q2.8 -10.1 5.95 -6.4 Q7.3 -4.5 6.15 -1.5 L4.7 -4.5 Q1.55 -5.5 -3.85 -4.65Z",v.hair,ink,.5);
      shape(c,"M-3.7 -6.55 Q-.5 -8.05 2.1 -7.25",null,v.light,.65);
    }else if(cut==="trim"){
      shape(c,"M-6.2 -1.55 Q-7.45 -7.15 -3.35 -8.5 Q1.65 -11.45 5.1 -8.65 L6.7 -6.75 Q4 -5.45 .8 -5.5 Q-1.9 -3.95 -4.1 -3.65 L-3.45 -5.3Z",v.hair,ink,.55);
      shape(c,"M-4.1 -6.85 Q-1.35 -8.3 3 -8.45",null,v.light,.65);
    }else{
      shape(c,"M-6.4 -3.1 Q-7.1 -7.6 -4 -9 Q-3.45 -11.15 -.7 -10.2 Q.1 -11.6 2.65 -10.45 Q6.4 -10.2 6.85 -6.3 L4.45 -6.55 Q1.9 -3.9 -1.4 -3.25 L-.25 -5.75 Q-3.7 -5.2 -6.4 -3.1Z",v.hair,ink,.55);
      shape(c,"M-4.55 -7.05 Q-2.45 -8.75 -.7 -8.15 M.45 -8.45 Q2.15 -8.65 3.3 -9.3",null,v.light,.6);
    }
  }

  function coat(c,id,back,swing){
    const v=wardrobe[id];
    for(const sign of [-1,1]){
      c.save();c.translate(sign*5.05,-14.8);c.rotate(sign*(.12+swing*.16));
      shape(c,"M-.9 -1.8 Q1.2 -2.3 2 .3 L2.35 4.75 Q1.15 5.7 -.8 5.2 L-2.2 .2Z",v.coat,ink,.58);
      ellipse(c,.7,5.35,1.4,1.45,v.skin);c.restore();
    }
    shape(c,"M-3.6 -17.1 Q-.2 -18.65 3.3 -17.35 Q6.3 -16.8 5.4 -12.4 L6.1 -6.1 Q1.1 -4.6 -6 -6.4 L-5.2 -13.9 Q-5.35 -16.35 -3.6 -17.1Z",v.coat,ink,.65);
    shape(c,"M-5.3 -12.45 Q-3.9 -7.7 1 -6.8 Q3.45 -6.4 5.75 -7.5 L6.1 -6.1 Q.8 -4.7 -6 -6.4Z",v.shadow);
    if(id==="nell"){
      if(back){shape(c,"M-3.2 -15.6 L3.7 -7.8 M3.3 -15.6 L-3 -7.8",null,"#ffe1a6",.95);}
      else{shape(c,"M-2.8 -16 L-1.85 -12.9 L2.1 -12.9 L3 -15.9 L3.7 -15.5 L3.1 -12.6 L4.1 -6.4 Q.15 -5.7 -4.35 -6.55 L-3.5 -12.55 L-3.45 -15.55Z","#ffdf9f","#b88759",.45);
        shape(c,"M-1.7 -9.6 Q0 -9.1 1.9 -9.6 Q1.5 -7.3 .05 -7.5 Q-1.4 -7.4 -1.7 -9.6Z","#e5b67a");}
    }
    if(id==="pip"||id==="you"){
      shape(c,back?"M4.1 -16.3 L-3.65 -8.1":"M-4.1 -16.3 L4.3 -8.1",null,"#744f36",1.25);
      c.save();if(back)c.scale(-1,1);
      shape(c,"M1.8 -10.15 Q4.4 -11.25 6.85 -9.9 L7.1 -6.45 Q4.4 -5.3 1.85 -6.4Z","#b77845","#664537",.6);
      shape(c,"M1.85 -9.6 Q4.2 -8.4 6.9 -9.65",null,"#e3b275",.7);c.restore();
    }
    if(id==="you"||id==="ash"){
      shape(c,"M-4.1 -17.25 Q-.3 -15.6 4.25 -17.35 L4.8 -15.7 Q1.9 -14.05 -3.8 -15.1Z",v.trim,ink,.38);
      if(!back)shape(c,"M2.1 -15.6 Q3.55 -14 2 -11.3 L.1 -11.9 Q1.5 -13.7 .75 -15.1Z",v.trim);
    }
  }
  function envelope(c,x,y){
    c.save();c.translate(x,y);
    shape(c,"M-4.6 -2.4 L4.7 -2.4 L4.7 2.4 L-4.6 2.4Z","#fff1ca","#826b4b",.55);
    shape(c,"M-4.45 -2.2 L-.2 .7 L4.55 -2.2",null,"#ad8f60",.48);
    ellipse(c,-.1,.55,.65,.65,"#b65b49");c.restore();
  }
  function workProp(c,prop,t){
    const motion=Math.sin(t*2.3);
    if(prop==="tray"){
      c.save();c.translate(1,-10+motion*.25);
      shape(c,"M-8 0 Q-7.8 -3.2 -5.15 -3.35 Q-2.4 -3.55 -2.35 .2Z M-1.1 .3 Q-.8 -3.5 2 -3.7 Q5.1 -3.65 5.75 .35Z","#d89654","#85583d",.55);
      shape(c,"M-5.95 -2.65 L-5.1 -1.6 M1.1 -2.85 L2.05 -1.9",null,"#ffe4a7",.7);
      shape(c,"M-9 -.15 L7.5 0 L6.6 1.6 L-7.95 1.7Z","#876448","#654735",.6);c.restore();
    }else if(prop==="letter"){c.save();c.translate(3,-12);c.rotate(-.18+motion*.05);envelope(c,0,0);c.restore();}
    else if(prop==="broom"){
      c.save();c.translate(5.2,-11);c.rotate(-.22+motion*.18);
      shape(c,"M-1.3 -8 L.7 14",null,"#936a43",1.25);
      shape(c,"M-.5 7 Q-.6 10.1 -3 13.7 Q.2 15.9 5.25 14.6 L2.75 7.45Z","#cda15f","#917143",.55);
      shape(c,"M-.35 8.85 L2.8 9.15 M.55 10.3 L-.6 13.6 M1.9 10.5 L2.45 14.15",null,"#9c7749",.6);c.restore();
    }else if(prop==="comb"){
      c.save();c.translate(5.2,-11);c.rotate(-.35+motion*.15);
      pill(c,-.3,-.4,7.7,1.3,.48,"#984e3d");
      for(let i=0;i<7;i++)pill(c,.05+i,0,.7,2.6,.3,"#984e3d");c.restore();
    }else if(prop==="scissors"){
      c.save();c.translate(6.4,-16.4+motion*.5);
      c.rotate(-.34+Math.sin(t*3.2)*.08);
      ellipse(c,.05,.6,1.55,1.35,"#764e32");ellipse(c,0,.55,.83,.7,"#edcb87");
      ellipse(c,1,-1.95,1.45,1.25,"#764e32");ellipse(c,.95,-1.95,.75,.65,"#edcb87");
      const open=(1+Math.sin(t*6))*.12;
      c.save();c.rotate(-open);shape(c,"M1.4 -.8 L8.1 -2.7 Q6.95 -.85 2.55 -.35Z","#d7e4d7","#657a74",.48);c.restore();
      c.save();c.rotate(open);shape(c,"M1.4 -.65 L8.1 1.05 Q6.85 1.25 2.1 -.13Z","#a9c1bc","#657a74",.45);c.restore();c.restore();
    }else if(prop==="cup"){
      c.save();c.translate(4,-12.1+motion*.4);
      shape(c,"M1.35 -.45 Q5.45 -1.35 4.65 1.35 Q4 2.65 1.6 1.9",null,"#7f735b",.75);
      shape(c,"M-2.6 -1.2 Q.1 -.65 2 -1.3 L1.65 2 Q.4 3.4 -1.9 2.35Z","#e8d6a6","#8c7a58",.55);c.restore();
    }
  }
  function person(c,p,t){
    const prop=p.serviceProp??p.prop,seated=prop==="cape"&&!p.moving;
    const stride=p.moving?Math.sin(t*11+p.phase):0;
    c.save();c.translate(p.x,p.y);ellipse(c,1,.3,8.2,2.5,"#4a493448");
    if(seated)c.translate(0,-2);
    for(const sign of [-1,1]){
      c.save();c.translate(sign*2.45,stride*sign*1.6);
      shape(c,"M-1.7 -7 L1.7 -7 L1.25 -1.1 L-1.55 -1.05Z","#4b4b49",ink,.6);
      shape(c,"M-1.75 -2 Q-.5 -2.6 1.3 -1.8 Q2.8 -1.25 2.55 -.18 Q.1 .9 -2.1 -.05Z","#694e3c",ink,.55);c.restore();
    }
    c.translate(0,-Math.abs(stride)*.8);
    coat(c,p.id,p.dir==="up",stride);
    if(seated){
      shape(c,"M-3.5 -17 Q.2 -15.6 3.65 -17 Q6.1 -16.35 7.9 -11 L9.15 -5.1 Q1.2 -1.9 -9.2 -5.5 L-7.2 -11.8 Q-6.2 -15.2 -3.5 -17Z","#d6e4d7","#829b91",.6);
      shape(c,"M-5.5 -11.65 L-6.65 -6.35 M-.65 -11.15 L-1.2 -4.95 M4.8 -10.55 L5.5 -5.7",null,"#a8beb1",.65);
    }else if(prop)workProp(c,prop,t+p.phase);
    c.translate(0,-21.6);
    head(c,p.id,seated?"down":p.dir,(t+p.phase*1.7)%5.7<.115,p.haircut,seated);
    c.restore();
  }
  function portrait(canvas,id){
    const c=surface(canvas,32,34,4);c.clearRect(0,0,32,34);
    c.save();c.translate(16,56);c.scale(1.94,1.94);
    coat(c,id,false,0);c.translate(0,-18.5);head(c,id,"down",false);c.restore();
  }
  function well(c){
    c.save();c.translate(236,187);
    ellipse(c,3,1,18,5,"#5d56312f");
    shape(c,"M-12 -8 Q.3 -3.8 12.8 -8 L12.1 -.8 Q9.4 4 -1.2 3.25 Q-10.1 3.3 -12.6 -.6Z","#9ea399","#6b756c",.72);
    shape(c,"M-11.8 -3.55 Q-.1 1.1 12.1 -3.4 M-5.6 -5.5 L-6 -.9 M4.3 -.3 L4.1 2.9 M8.1 -5.65 L8.25 -2.3",null,"#737e73",.75);
    ellipse(c,0,-7.6,14.05,4.8,"#798577");ellipse(c,0,-8.5,14.2,4.55,"#c9c6a5");ellipse(c,0,-8.6,10,2.8,"#526963");
    shape(c,"M-10.6 -21.2 L-8.5 -21.2 L-8.35 -7.75 L-10.9 -7.2Z M8.5 -20.8 L11 -21 L10.75 -7.3 L8.6 -7.8Z","#8e6549","#6b503b",.55);
    shape(c,"M-9.2 -16.9 Q0 -16.4 10.65 -17",null,"#996f51",1.65);
    shape(c,"M.15 -16.5 Q1.4 -13.55 .8 -8.6",null,"#ba986b",.65);
    shape(c,"M-16.9 -20.3 L-11 -29.7 Q.9 -31.2 10.15 -30.3 L17 -21.6 L17 -19.75 L-15.7 -18.8Z","#547b77","#536758",.82);
    shape(c,"M-16.1 -21 L-10.45 -29 Q.7 -30.5 10.25 -30.25 L15.9 -21.85 Q1.65 -22.3 -16.1 -20.6Z","#789a8b");
    shape(c,"M-10.65 -28.6 L10.6 -29.7 M-13.8 -24.3 Q-.1 -26.4 13.7 -25.55 M-15.5 -20.6 Q-.3 -23.1 16.8 -21.6",null,"#a1b49a",.72);
    shape(c,"M-16.6 -18.95 Q-1.7 -20.85 16.85 -19.8",null,"#89694e",1.36);c.restore();
  }
  function bakeryRack(c){
    c.save();c.translate(80,126);
    ellipse(c,1,-.25,15,3.2,"#63563a35");
    shape(c,"M-10 -8 L-8.85 -8.3 L-8.7 .3 L-10.3 .35Z M8.6 -7.75 L10.05 -8 L10.45 -.5 L8.9 -.35Z","#77553a","#6e5037",.55);
    shape(c,"M-13.2 -10 L10.9 -10.4 L14 -7.1 L-11.8 -6.2Z","#e1ad70","#8a6947",.6);
    shape(c,"M-11.8 -6.2 L14 -7.1 L13.65 -4.9 L-11.8 -4Z","#a7754e","#77563d",.55);
    shape(c,"M-8.4 -7.25 Q-9.75 -9.6 -7.05 -11.5 Q-4.5 -13.75 -2.55 -12.85 Q-.65 -11.1 -3.4 -9 Q-6 -7 -8.4 -7.25Z M-2.45 -7.65 Q-3.6 -9.9 -.9 -12 Q1.75 -13.7 3.75 -13 Q5.1 -11.35 2.6 -9.4 Q.65 -7.65 -2.45 -7.65Z","#d79353","#9a6741",.55);
    shape(c,"M-6.35 -10.95 L-5.05 -10.1 M-4.3 -12 L-3.35 -11.35 M.15 -11.8 L1.35 -11.05",null,"#ffe1a3",.83);
    ellipse(c,7.9,-9.1,3.15,1.8,"#cf8753");ellipse(c,7.55,-9.85,2.1,.85,"#e9b473");c.restore();
  }
  function mailDesk(c){
    c.save();c.translate(215,125);
    ellipse(c,.7,0,11,2.5,"#63563a32");
    shape(c,"M-8.8 -10.5 L-7.1 -10.6 L-7.4 -.05 L-9 .1Z M6.75 -10.65 L8.35 -10.8 L8.8 -.55 L7.2 -.15Z","#856548","#6e5740",.5);
    shape(c,"M-10.25 -11.1 L8.6 -11.6 L11 -8.95 L-9.35 -8.4Z","#bf9260","#846742",.55);
    shape(c,"M-8.85 -8.4 L10.6 -8.95 L10.45 -5.15 L-8.75 -4.7Z","#79938a","#576e62",.65);
    shape(c,"M-6.45 -6.6 L-1.4 -6.85 M3.3 -7.05 L7.6 -7.15",null,"#e6ce94",.65);
    c.save();c.translate(-3.3,-11);c.rotate(-.07);envelope(c,0,0);c.restore();
    shape(c,"M3.35 -11.7 L8.55 -12 L9.2 -10.65 L4 -10.45Z","#f0dcb0","#a48f66",.45);c.restore();
  }
  function barberPole(c){
    c.save();c.translate(389,126);
    ellipse(c,1,0,7.1,2.05,"#63563a32");
    shape(c,"M-.8 -13.5 L1.15 -13.7 L1.3 -2.1 L4.15 -.8 Q.75 .85 -4.15 -.25 L-1.25 -2.1Z","#795d43","#68543d",.55);
    pill(c,-2.95,-30.45,6,18.6,2.3,"#f4e6c9");
    c.save();c.beginPath();c.roundRect(-2.95,-30.45,6,18.6,2.3);c.clip();
    for(let y=-33;y<-7;y+=6){
      c.fillStyle="#b95849";c.beginPath();c.moveTo(-3,y+2.8);c.lineTo(3.2,y-.1);c.lineTo(3.2,y+2.3);c.lineTo(-3,y+5.15);c.closePath();c.fill();
    }c.restore();
    shape(c,"M-2.95 -29.25 L-2.95 -13.2 M3.1 -29.7 L3.1 -13.15",null,"#8c7256",.55);
    shape(c,"M-1.1 -29 L-1.1 -13.9",null,"#fff8e68c",.62);
    pill(c,-3.85,-31.85,7.8,2.6,1.05,"#ad8a5a");pill(c,-3.75,-13,7.65,2.4,1,"#a68459");
    ellipse(c,0,-33,2.15,1.8,"#d1ab6f");c.restore();
  }
  function barberChair(c){
    c.save();c.translate(366,145);
    ellipse(c,1.5,.9,10,2.8,"#63563a39");
    ellipse(c,-.1,-.3,6.7,1.95,"#7b7c68");
    shape(c,"M-1.55 -9.3 L1.5 -9.3 L1.15 -1.4 L-1.5 -1.1Z","#a5a28a","#777966",.55);
    shape(c,"M-7 -21.8 Q-7.1 -24.6 -4.85 -25.2 L4.2 -25.35 Q6.6 -25.2 6.5 -22 L5.95 -13.1 Q-.15 -11.35 -6.5 -12.8Z","#426c63","#555a46",.7);
    shape(c,"M-5.4 -21.8 Q-5.7 -23.65 -3.6 -23.85 L3.6 -23.95 M-4.9 -15.6 Q-.65 -14.5 4.4 -15.7",null,"#82a092",.7);
    shape(c,"M-7.05 -13 Q.5 -14.5 6.25 -13.15 L8.25 -10 Q5.5 -7.6 -6.3 -8.7 L-8.35 -10.15Z","#64877b","#57654f",.65);
    shape(c,"M-8.05 -16 L-8.3 -10.4 M7.05 -16.3 L7.75 -10.5",null,"#a88756",1.1);
    shape(c,"M-9.5 -16.25 L-6.25 -16.3 M5.85 -16.35 L9 -16.5",null,"#8a6043",1.75);
    shape(c,"M-3.8 -8.2 L-3.65 -4.4 L3.75 -4.55",null,"#9b977d",.85);c.restore();
  }
  const fixtures=[
    {y:125,draw:mailDesk},{y:126,draw:bakeryRack},{y:126,draw:barberPole},
    {y:145,draw:barberChair},{y:187,draw:well}
  ];

  function label(c,p,lit){
    const name=Market.name(p.id);c.font="700 7.4px 'Trebuchet MS', sans-serif";
    const w=c.measureText(name).width+8,left=p.x-w/2,top=p.y-43.6;
    pill(c,left,top+.7,w,9.5,4.75,"#4d41284a");
    pill(c,left,top,w,9.5,4.75,p.id==="you"?"#285e67":lit?"#655232":"#fcf6e9");
    c.fillStyle=p.id==="you"||lit?"#fff9dc":"#364536";c.textAlign="center";c.textBaseline="middle";c.fillText(name,p.x,top+5);
  }
  function draw(canvas,actors,time,activeIds,near,destination=null){
    const c=surface(canvas,W,H,displayScale(canvas));
    if(background.complete&&background.naturalWidth)c.drawImage(background,0,0,W,H);
    else{c.fillStyle="#e8d7ab";c.fillRect(0,0,W,H);}
    if(destination){
      const {x,y}=destination;c.beginPath();c.ellipse(x,y,5.5,2.5,0,0,tau);
      c.lineWidth=1.3;c.strokeStyle="#497466";c.stroke();
      c.beginPath();c.ellipse(x,y,4.4,1.6,0,0,tau);c.lineWidth=.7;c.strokeStyle="#fff6d7";c.stroke();
    }
    const sorted=[...actors].sort((a,b)=>a.y-b.y);let fixture=0;
    for(const p of sorted){
      while(fixture<fixtures.length&&p.y>=fixtures[fixture].y)fixtures[fixture++].draw(c);
      if(p.id===near){ellipse(c,p.x,p.y+.65,9.7,3.05,"#fff6cb");ellipse(c,p.x,p.y+.65,8.3,2.1,"#a4a77e");}
      person(c,p,time);
    }
    while(fixture<fixtures.length)fixtures[fixture++].draw(c);
    const phase=window.MarketDay?.phase(time).id;
    if(phase==="closing"||phase==="afternoon"){
      c.fillStyle=phase==="closing"?"#b4713e20":"#f4cb7210";c.fillRect(0,0,W,H);
    }
    for(const p of sorted){
      label(c,p,activeIds.includes(p.id)||p.id===near);
      if(activeIds.includes(p.id)){
        const x=p.x+7.05,y=p.y-30.1;pill(c,x,y,10,6.3,2.8,"#fffdf0");
        c.save();c.translate(x,y);shape(c,"M1.2 4.2 L.65 8 L4.6 5.85Z","#fffdf0");c.restore();
        for(let i=0;i<3;i++)ellipse(c,x+2.8+i*2.15,y+3+Math.sin(time*5+i)*.38,.68,.7,"#496657");
      }
    }
  }
  function drawMark(canvas){
    const c=surface(canvas,22,28,4);c.clearRect(0,0,22,28);
    shape(c,"M7.6 6.6 L7.6 4.85 Q7.65 .55 11.2 .55 Q14.7 .55 14.7 4.85 L14.7 6.6",null,"#b27339",1.45);
    shape(c,"M8 6.8 Q11 3.7 14 6.8 L18.55 8.25 L18.2 10 Q11.8 11.4 4.2 9.75 L4.1 8.4Z","#31736a","#284f46",.9);
    shape(c,"M5.7 10.15 Q11.4 11.25 16.4 10.25 L15.5 21 Q10.4 23.4 6.75 21Z","#f5bb58","#785740",.9);
    shape(c,"M10.4 10.9 L11 21.6 M14.2 10.65 L13.35 21.65",null,"#d48f43",.65);
    shape(c,"M8.85 15.5 Q9.85 17.1 10.65 13.9 Q13 18 10.65 19.25 Q8.05 19.55 8.85 15.5Z","#fff0af");
    shape(c,"M5.85 20.95 Q11 22.1 16.05 20.85 L17.35 22.8 Q13 25 5.85 23.15Z","#348278","#29594c",.9);
    shape(c,"M10.65 24.15 L11 26.4 M9.1 26.3 L12.85 26.3",null,"#cb8e49",1);
  }
  function item(canvas,id){
    const c=surface(canvas,28,28,3);c.clearRect(0,0,28,28);
    if(id==="apple"){
      shape(c,"M13.8 9.6 C7.1 5.9 2.45 10.2 4.5 17.65 C6.2 23.3 9.4 26.05 13.3 24.3 C16.2 25.85 20.4 24.7 22.8 18.2 C25.5 11.05 21.15 6.8 16.05 8.8Z","#dd654b","#824c3a",1);
      shape(c,"M17.7 22.85 Q21.9 19.05 21.8 14.6",null,"#ba503c",1.35);
      shape(c,"M7.1 14 Q7.6 11.65 9.95 11.5",null,"#ffbe94",1.5);
      shape(c,"M13.65 10.5 Q13.65 6.15 16 3.65",null,"#704d39",1.65);
      shape(c,"M14.1 8.1 Q7.9 8 8.55 3.1 Q13.45 3.05 14.1 8.1Z","#638958","#53714a",.7);
    }else if(id==="cake"){
      shape(c,"M3.8 13.4 L17.8 5.7 Q22.75 6.4 24.1 11.5 L23.4 19.9 L9.05 24.25 L3.65 20.8Z","#bd7f4d","#795337",1);
      shape(c,"M9 16.4 L23.7 12.1 L23.4 19 L9.05 23.5Z","#e9b56d");
      shape(c,"M10 19.5 L22.7 15.6",null,"#f7d89a",1.1);
      shape(c,"M3.8 12.8 L17.7 5.15 Q21.9 5.2 24.2 11.55 L9 16.85Z","#f0b45b","#9b6b3e",.85);
      shape(c,"M5.45 12.75 L17.7 6.2 Q20.1 6.4 21.3 8.2 Q18.8 9.2 17.1 8.15 L10 12.2 L8.4 13.45Z","#ffd48a");
      shape(c,"M9.35 16.65 L10.7 17.55 Q12.1 18.2 12.55 15.9 L16.4 14.5 L16.65 16.4 Q18.05 18.1 19.1 13.75 L23.9 12.1",null,"#d99541",1.45);
    }else if(id==="map"){
      shape(c,"M2.9 7 L9.6 4 L17.8 7.2 L24.9 4.4 L25.35 21.1 L18.3 24.05 L10.3 21 L3.65 24Z","#f3dca7","#8c7150",1);
      shape(c,"M9.6 4.7 L10.35 20.65 L18.15 23.3 L17.7 7.6Z","#dfc490");
      shape(c,"M4.25 12.8 Q7.65 10.1 10.8 12.6 Q14.7 15.4 17.9 12.7 Q20.5 11.1 24.4 12.5",null,"#76a79a",1.7);
      shape(c,"M6.2 18.5 Q7.1 15.65 9.2 16.4 M12 17.05 Q14.1 19.05 16.05 16.6",null,"#ab855d",.9);
      shape(c,"M19.5 14.1 L22.25 16.8 M22.1 14 L19.6 16.85",null,"#b55942",1.3);
    }else if(id==="compass"){
      ellipse(c,14,4.3,2.5,2.4,"#a77a49");ellipse(c,14,4.3,1.15,1.1,"#f5db9f");
      ellipse(c,14,15.6,10.3,10.65,"#916c44");ellipse(c,14,15,9.7,10,"#d8a35d");ellipse(c,14,15,7.65,7.95,"#f8eac3");
      shape(c,"M14 8.05 L14 9.85 M20.7 15 L19.25 15 M14 21.9 L14 20.35 M7.3 15 L8.75 15",null,"#aa8b65",.9);
      shape(c,"M17.65 9.2 L15.5 16.3 L12.1 14.1Z","#c46750");shape(c,"M10.45 21 L12.1 14.1 L15.5 16.3Z","#4d8080");
      ellipse(c,13.9,15.1,1,1,"#c29a5f");
    }else if(id==="coin"){
      ellipse(c,14,15.35,10.45,10.65,"#ad7637");ellipse(c,14,14.1,10.45,10.7,"#e6af52");ellipse(c,14,14.1,8.2,8.5,"#f8d078");ellipse(c,14,14.1,6.9,7.3,"#e6ae54");
      shape(c,"M14 8.95 L15.45 12.4 L18.75 14.25 L15.35 15.9 L13.75 19.15 L12.4 15.8 L9.2 14.05 L12.45 12.4Z","#fff0af");
    }
  }
  function sceneImage(canvas){
    const sample=document.createElement("canvas");
    for(const width of [320,256,192]){
      sample.width=width;sample.height=Math.round(width*H/W);
      sample.getContext("2d").drawImage(canvas,0,0,sample.width,sample.height);
      const png=sample.toDataURL("image/png");if(png.length<=150000)return png;
    }
  }
  return {W,H,draw,drawMark,walkable,portrait,item,sceneImage};
})();

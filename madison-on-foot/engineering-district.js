/* Exterior elevations from the UW directory photos and the College of Engineering
   walking tour. Dimensions use OSM footprints and the Dane County roof survey. */
window.engineeringDistrictExteriors=function({p,fg,shifted,quad,wall,box,glassDoors,sides,S,roofs,heightAt,groundFootprints}){
  const stone=0xd3c9b4,cream=0xe3dbcb,brick=0xb17e62,frame=0x555a57,steel=0xb8bfc1,glass=0xb8c5c8;
  // Box trims intersect the wall at the back. Arch mouldings are extruded wedges,
  // including the inner and outer curved reveals visible from the pavement.
  function pane(f,u,bottom,w,h,cols=2,rows=2,metal=frame,d=.05){
    if(w<.28||h<.45)return;
    wall(f,u,bottom+h/2,d,w,h,S.glass,glass,1,1);
    for(let i=0;i<=cols;i++)box(f,u+(i/cols-.5)*w,bottom+h/2,d+.02,i===0||i===cols?.10:.058,h,.115,S.flat,metal);
    for(let j=0;j<=rows;j++)box(f,u,bottom+j*h/rows,d+.035,w,j===0||j===rows?.105:.065,.128,S.flat,metal);
  }
  function masonryWindow(f,u,y,w,h,opts={}){
    pane(f,u,y,w,h,opts.cols||2,opts.rows||2,opts.frame||frame);
    box(f,u,y-.075,.06,w+.23,.15,.31,S.flat,opts.sill||stone);
    if(opts.lintel)box(f,u,y+h+.14,.04,w+.25,.28,.26,S.stone,opts.lintel);
  }
  function archLight(f,u,bottom,w,straight,trim=stone){
    const rad=w*.5,cy=bottom+straight,outer=rad+.22,n=16;
    pane(f,u,bottom,w,straight,Math.max(2,Math.round(w/.72)),3,frame,.06);
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n,b=(i+1)*Math.PI/n;
      const pt=(ang,r,d)=>p(f,u+Math.cos(ang)*r,cy+Math.sin(ang)*r,d);
      quad(S.flat,0x51646b,[p(f,u,cy,.06),pt(a,rad,.06),pt(b,rad,.06)]);
      quad(S.flat,trim,[pt(a,rad,.235),pt(a,outer,.235),pt(b,outer,.235),pt(b,rad,.235)]);
      quad(S.flat,trim,[pt(a,rad,-.03),pt(a,rad,.235),pt(b,rad,.235),pt(b,rad,-.03)]);
      quad(S.flat,trim,[pt(a,outer,.235),pt(a,outer,-.03),pt(b,outer,-.03),pt(b,outer,.235)]);
      if(i>0&&i%4===0){
        quad(S.flat,frame,[pt(a,rad,.075),pt(a+.026,rad,.075),p(f,u+.016,cy,.075),p(f,u-.014,cy,.075)]);
      }
    }
    for(const s of [-1,1])box(f,u+s*(rad+.11),bottom+straight/2,.09,.22,straight,.29,S.stone,trim);
    box(f,u,bottom-.1,.08,w+.48,.2,.36,S.stone,trim);
  }
  function pediment(f,u,y,w,rise){
    const profile=[[-w/2,0],[w/2,0],[0,rise]],point=(i,d)=>p(f,u+profile[i][0],y+profile[i][1],d);
    quad(S.stone,cream,[point(0,.38),point(1,.38),point(2,.38)]);
    for(let i=0;i<3;i++){const j=(i+1)%3;quad(S.flat,stone,[point(i,-.025),point(j,-.025),point(j,.38),point(i,.38)]);}
    box(f,u,y,.15,w+.22,.16,.45,S.flat,cream);
  }
  function bays(width,pitch,fn){
    if(width<1.35)return;
    const n=Math.max(1,Math.round(width/pitch)),w=width/n;
    for(let i=0;i<n;i++)fn(w*(i+.5)-width/2,w,i,n);
  }
  function bands(f,len,levels,color){
    for(const y of levels)box(f,0,y,.035,len,.16,.19,S.flat,color);
  }
  function mechanical(e){
    const {f,len,h,doors,nearDoor}=e;
    if(f.nz<-.97&&f.z<206){
      // University Ave: six two-storey arched lights between two pedimented entrances.
      const pts=[[-669.49,204.71],[-704.94,204.22]],at=([x,z])=>(x-f.x)*f.nz-(z-f.z)*f.nx;
      const us=pts.map(at).sort((a,b)=>a-b);
      wall(f,0,4.85,.035,len,9.66,S.flat,0xecebe8);
      for(let course=0;course<13;course++){
        const y=.76*course;
        wall(f,0,y,.045,len,.024,S.flat,0xb8b4ab);
        for(let u=-len/2+1.19*(1+course%2);u<len/2;u+=2.38){
          wall(f,u,y+.38,.046,.018,.74,S.flat,0xc4c0b6);
        }
      }
      for(let i=1;i<=6;i++){
        const u=us[0]+i*(us[1]-us[0])/7;if(Math.abs(u)>len/2-1.65)continue;
        archLight(f,u,1.0,3.12,5.15,cream);
        for(let j=1;j<=6;j++)wall(f,u,1.04+j*.70,.131,3.02,.036,S.flat,0x9b9c91);
        box(f,u,4.34,.107,3.14,.64,.113,S.flat,0xc8c8b9);
      }
      bays(len,2.52,(u,w)=>{if(!nearDoor(u,2.7))masonryWindow(f,u,10.1,w*.63,2.59,{sill:cream});});
      for(const d of doors){
        archLight(f,d.u,d.base+2.52,2.48,3.77,cream);
        for(const s of [-1,1]){box(f,d.u+s*1.94,6.18,.18,.65,12.35,.58,S.stone,cream);box(f,d.u+s*1.94,11.95,.21,.88,.43,.66,S.flat,stone);}
        archLight(f,d.u,9.90,1.19,1.32,cream);
        pediment(f,d.u,12.35,5.65,1.09);
      }
      bands(f,len,[.55,9.62,12.99,13.39],cream);
      return;
    }
    const south=f.nz>.95&&f.z>290;
    bays(len,south?3.5:3.16,(u,w)=>{
      const top=h(u,w);if(top<3.5||w<1.9)return;
      const floors=south?Math.max(3,Math.round(top/4.2)):3;
      for(let n=0;n<floors;n++){
        if(n===0&&nearDoor(u,w/2))continue;
        const y=n*(top/floors)+.84;
        masonryWindow(f,u,y,w*(south?.83:.65),Math.min(top/floors-1.2,2.54),{sill:cream,frame:south?steel:frame});
      }
    });
    bands(f,len,[.48,4.50,8.57],stone);
  }
  function centers(e){
    const {f,len,h,nearDoor}=e;
    const north=f.nz<-.6,atrium=(f.nx>.82&&f.z>286)||(north&&f.x>-755&&f.x<-740);
    bays(len,atrium?3.4:(north?7.7:6.45),(u,w)=>{
      const top=h(u,w)-.32;if(top<2.7)return;
      if(atrium){
        pane(f,u,.22,w-.12,top-.45,2,6,steel);
      }else{
        const wide=w*(north?.54:f.nx<-.8?.43:.65);
        const bottom=nearDoor(u,w/2)?3.0:.57;
        pane(f,u,bottom,wide,top-bottom-.26,2,Math.max(3,Math.round(top/2.64)),steel);
        box(f,u-wide/2-.11,top/2,.12,.27,top,.44,S.flat,stone);
      }
      if(w>2.5)for(let y=2.24;y<top-.5;y+=2.24){
        for(const side of [-1,1])box(f,u+side*w*.405,y,.03,w*.16,.045,.12,S.flat,0x988473);
      }
    });
    if(atrium&&e.doors.length)box(f,0,4.12,.76,Math.max(1,len-.36),.32,1.94,S.sheet,steel);
  }
  function hall(e){
    const {f,len,h,nearDoor}=e;
    const commons=f.nz<-.96&&f.z<315.4;
    if(commons){
      const top=h(0,len);
      wall(f,0,top*.63,.04,len,top*.735,S.sheet,0xd2d3ce,len/4.1,5);
      bays(len,6.4,(u,w)=>{
        if(!nearDoor(u,w/2))pane(f,u,.38,w-.62,4.34,3,2,frame,-e.recess.depth+.05);
        box(f,u-w*.48,2.7,.22,.34,5.40,.71,S.flat,steel);
        for(const y of [7.1,11.46,15.75]){
          if(y+1.5<top)masonryWindow(f,u,y,w*.75,1.57,{cols:4,rows:1,frame:steel,sill:steel});
        }
      });
      bands(f,len,[5.36,9.7,14.09,18.3].filter(y=>y<top),steel);
      return;
    }
    bays(len,3.75,(u,w)=>{
      const top=h(u,w),floors=Math.max(1,Math.round(top/4.35));
      if(w<2.15)return;
      for(let n=0;n<floors;n++){
        if(n===0&&nearDoor(u,w/2))continue;
        const floor=top/floors;
        masonryWindow(f,u,n*floor+.78,w*.77,Math.min(2.65,floor-1.12),{cols:2,rows:2,sill:stone});
      }
    });
  }
  function tower(e){
    const {f,len,h}=e;
    const northSouth=Math.abs(f.nz)>.80;
    bays(len,4.3,(u,w)=>{
      const top=h(u,w);
      if(top<8){if(w>2.3)pane(f,u,1.29,w*.76,1.63,2,1);return;}
      if(!northSouth||len<8)return;
      const level=(top-1.38)/13;
      for(let n=0;n<13;n++){
        const y=n*level+.38;
        pane(f,u,y,w*.85,Math.max(.9,level*.51),2,1,frame);
        box(f,u,y+level*.77,.05,w*.86,level*.26,.15,S.flat,0xaaa08f);
      }
      box(f,u-w*.48,top/2,.17,.30,top,.53,S.flat,cream);
      box(f,u,top-.28,.14,w,.47,.50,S.flat,stone);
    });
  }
  function historic(e,mode){
    const {f,len,h,nearDoor,doors}=e;
    const north=f.nz<-.96;
    if(mode==='water'){
      if(Math.abs(f.nx)>.91&&len>5.5){
        const top=h(0,len),width=Math.min(len*.54,4.65);
        archLight(f,0,1.18,width,Math.max(1.2,Math.min(3.0,top-width*.5-2.16)),0xa5715c);
      }else bays(len,5.0,(u,w)=>{
        const top=h(u,w);if(top<3.1||w<2.1)return;
        masonryWindow(f,u,.96,w*.56,Math.min(3.5,top-1.54),{cols:2,rows:3,lintel:stone});
      });
      return;
    }
    bays(len,mode==='ag'?3.12:3.35,(u,w)=>{
      const top=h(u,w);if(w<1.85||top<3.7)return;
      const isGable=mode==='materials'&&north&&len>10.5&&len<14.2;
      if(isGable)return;
      const floor=mode==='ag'?4.06:3.94;
      for(let i=0;i<2;i++){
        const y=1.08+i*floor;if(y+1.64>top||i===0&&nearDoor(u,w*.5))continue;
        masonryWindow(f,u,y,Math.min(1.55,w*.60),Math.min(2.24,top-y-.48),{sill:cream,lintel:stone});
      }
    });
    if(mode==='materials'&&north&&len>10.5&&len<14.2){
      masonryWindow(f,0,1.08,3.1,2.02,{cols:3,sill:stone});
      archLight(f,0,4.37,2.78,1.47);
    }
    if(mode==='ag')for(const d of doors){
      pediment(f,d.u,d.base+3.06,3.3,.74);
      archLight(f,d.u,5.23,4.02,.48);
    }
    if(len>2)bands(f,len,[.62],stone);
  }
  function lowLab({f,len,h}){
    bays(len,f.nz<-.7?14.2:9.6,(u,w)=>{
      if(w<3.4)return;const top=h(u,w);
      pane(f,u,top*.39,w*.83,Math.min(1.45,top*.32),3,1);
      box(f,u,top*.39-.08,.06,w*.85,.14,.31,S.flat,0x957f6c);
    });
  }
  function wendt({f,len,h,nearDoor,recess}){
    const top=h(0,len);
    if(f.nz<-.96&&f.z<368&&len>10){
      const w=Math.min(9.5,len*.54);
      pane(f,0,2.98,w,top-3.9,3,3,0x423e3a,-recess.depth+.05);
      box(f,0,3.14,.30,w+.8,.79,.85,S.flat,stone);
      box(f,0,top-.62,.33,w+1.1,1.1,1.0,S.flat,stone);
    }else if(len>6){
      bays(len,8.3,(u,w)=>{
        if(nearDoor(u,w*.45)||w<2.6)return;
        const high=h(u,w);
        pane(f,u,Math.max(1.0,high*.33),w*.65,high*.48,2,2);
        box(f,u-w*.40,high*.54,.20,w*.13,high*.84,.65,S.brick,0xa98a73);
        box(f,u,high*.80,.14,w*.83,.57,.54,S.flat,stone);
      });
    }
  }
  const records={
    'Mechanical Engineering Building':[mechanical,S.stone,0xc9bdaa],
    'Engineering Centers Building':[centers,S.brick,0xc6ab85],
    'Engineering Hall':[hall,S.brick,brick],
    'Engineering Research Building':[tower,S.brick,0xaa8b73],
    'Materials Science and Engineering':[e=>historic(e,'materials'),S.brick,0x946b5b],
    'Wendt Commons':[wendt,S.brick,0xa48a72],
    'Agricultural Engineering':[e=>historic(e,'ag'),S.brick,0xb28266],
    'Agricultural Engineering Laboratory':[lowLab,S.brick,0xb4775f],
    'Water Science & Engineering Laboratory':[e=>historic(e,'water'),S.brick,0xa77565]
  };
  return Object.fromEntries(Object.entries(records).map(([name,[finish,tile,tint]])=>[name,(b,ring,holes,g)=>{
    const eave=roofs.add(b.id,tint,{authoredPerimeter:true,screenNorthOf:name==='Mechanical Engineering Building'?231:null})-g,edges=roofs.perimeter(b.id);
    const registered=(window.BUILDING_PORTALS[b.id]||[]).filter(v=>v[3]==='mapped');
    // The BME department floor plan identifies the vestibule on the short
    // east return at the Engineering Drive end of the three-storey atrium.
    if(name==='Engineering Centers Building')registered.push([-740.98,292.43]);
    const facades=[];
    sides(ring,(a,c,len,nx,nz)=>{
      const f=fg((a[0]+c[0])/2,(a[1]+c[1])/2,nx,nz,g);
      facades.push({a,c,len,f,doors:[],roof:roofs.profile(f,len,edges,eave)});
    });
    for(const [x,z] of registered){
      let best;
      for(const face of facades){
        const {f,len}=face,u=(x-f.x)*f.nz-(z-f.z)*f.nx,off=(x-f.x)*f.nx+(z-f.z)*f.nz;
        if(Math.abs(u)>len/2+.12||Math.abs(off)>.27||len<2.65)continue;
        const distance=Math.hypot(Math.max(0,Math.abs(u)-len/2),off);
        if(!best||distance<best.distance)best={face,u,distance};
      }
      if(best)best.face.doors.push({u:Math.max(-best.face.len/2+1.35,Math.min(best.face.len/2-1.35,best.u)),base:heightAt(x,z)-g+.035});
    }
    const collisionRing=[],posts=[];
    for(const {a,c,len,f,doors,roof} of facades){
      const low=Math.min(heightAt(...a),heightAt(...c),heightAt(f.x,f.z))-g-1.05;
      const h=(u,w)=>{const v=roof.limit(u-w/2,u+w/2);return Number.isFinite(v)?v:eave;};
      const commons=name==='Engineering Hall'&&f.nz<-.96&&f.z<315.4;
      const entry=name==='Wendt Commons'&&f.nz<-.96&&f.z<368&&len>10;
      let recess=null;
      if(commons||entry){
        const width=commons?len-.4:Math.min(9.5,len*.54);
        recess={l:-width/2,r:width/2,height:commons?5.30:h(0,width)-.88,depth:commons?2.85:1.75};
      }
      const strip=(l,r,lo,hiL,hiR,d)=>{
        if(r-l<.001)return;
        quad(tile,tint,[p(f,l,lo,d),p(f,r,lo,d),p(f,r,hiR+.014,d),p(f,l,hiL+.014,d)],
          [[l/3,lo/3],[r/3,lo/3],[r/3,hiR/3],[l/3,hiL/3]]);
      };
      function coping(seg){
        // Close both ends and the underside. The outside corners overlap within
        // the cap thickness, including at each measured change of roof pitch.
        const at=(side,y,d)=>p(f,side?seg.r:seg.l,(side?seg.b:seg.a)+y,d);
        const layer=(y0,d0,y1,d1)=>quad(S.flat,stone,[at(0,y0,d0),at(1,y0,d0),at(1,y1,d1),at(0,y1,d1)]);
        layer(-.24,.20,0,.20);layer(0,.20,0,-.10);layer(-.24,-.10,-.24,.20);
        for(const side of [0,1])quad(S.flat,stone,[at(side,-.24,-.1),at(side,-.24,.2),at(side,0,.2),at(side,0,-.1)]);
      }
      for(const seg of roof.bands){
        if(seg.r-seg.l>.03&&(/Materials Science|Agricultural Engineering$|Mechanical Engineering/.test(name)))coping(seg);
        if(!recess||seg.r<=recess.l||seg.l>=recess.r){strip(seg.l,seg.r,low,seg.a,seg.b,0);continue;}
        const l=Math.max(seg.l,recess.l),r=Math.min(seg.r,recess.r);
        const y=u=>seg.a+(seg.b-seg.a)*(u-seg.l)/(seg.r-seg.l);
        strip(seg.l,l,low,seg.a,y(l),0);strip(r,seg.r,low,y(r),seg.b,0);
        strip(l,r,recess.height,y(l),y(r),0);
        strip(l,r,low,recess.height,recess.height,-recess.depth);
      }
      collisionRing.push(a);
      if(recess){
        const coords=(u,d)=>{const pt=p(f,u,0,d);return [pt[0],pt[2]];};
        const forward=(c[0]-a[0])*f.nz-(c[1]-a[1])*f.nx>0;
        const ends=forward?[recess.l,recess.r]:[recess.r,recess.l];
        collisionRing.push(coords(ends[0],0),coords(ends[0],-recess.depth),coords(ends[1],-recess.depth),coords(ends[1],0));
        for(const u of ends)quad(tile,tint,[p(f,u,low,0),p(f,u,low,-recess.depth),p(f,u,recess.height,-recess.depth),p(f,u,recess.height,0)]);
        quad(S.flat,stone,[p(f,recess.l,recess.height,0),p(f,recess.r,recess.height,0),p(f,recess.r,recess.height,-recess.depth),p(f,recess.l,recess.height,-recess.depth)]);
        if(commons)bays(len,6.4,(u,w)=>{
          const centre=u-w*.48;
          posts.push([coords(centre-.17,-.135),coords(centre+.17,-.135),coords(centre+.17,.575),coords(centre-.17,.575)]);
        });
      }
      if(len>1.45){
        finish({f,len,h,doors,recess,nearDoor:(u,margin)=>doors.some(d=>Math.abs(d.u-u)<margin+1.36)});
        for(const d of doors){
          const inset=recess&&d.u>recess.l&&d.u<recess.r?recess.depth:0;
          const q=p(f,d.u,0,-inset);glassDoors(f,d.u,heightAt(q[0],q[2])-f.g+.035,.11-inset);
        }
      }
    }
    groundFootprints.set(b.id,[{ring:collisionRing,holes},...posts]);
  }]));
};

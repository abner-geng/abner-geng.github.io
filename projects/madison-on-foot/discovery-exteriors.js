/* Discovery Building and Henry Mall. Street envelopes are fitted to the USGS
   returns. The UW building photographs and visitor map guide the openings. */
window.discoveryDistrictExteriors=function({fg,p,wall,box,quad,shell,S,entryHeight,heightAt,groundFootprints}){
  const discovery='r21721799',genetics='w39015620',laboratories='w37516023',
    science='w173506603',historic='w412585896';
  const dark=0x35464b,aluminum=0x9da7a7,cream=0xe1d3b9,clay=0xb77c60,stone=0xcfc2a8,
    glassTint=0xb1c9d2;
  const buildingNames={
    'Wisconsin Institute for Discovery':discovery,'Genetics-Biotechnology Center Building':genetics,
    'DeLuca Biochemistry Laboratories':laboratories,'DeLuca Biochemical Sciences Building':science,
    'DeLuca Biochemistry Building':historic
  };
  function glass(f,u,base,width,height,depth){
    if(width<.02||height<.02)return;
    // Sample a single pane. All framing is independent solid geometry.
    quad(S.glass,glassTint,[p(f,u-width/2,base,depth),p(f,u+width/2,base,depth),
      p(f,u+width/2,base+height,depth),p(f,u-width/2,base+height,depth)],
      [[.09,.14],[.24,.14],[.24,.31],[.09,.31]]);
  }
  function framed(f,u,bottom,width,height,cols,rows,finish=dark,depth=.095){
    const y=bottom+height/2;
    box(f,u,y,depth*.5,width+.09,height+.09,depth,S.flat,finish);
    glass(f,u,bottom+.04,width-.08,height-.08,depth+.012);
    const tip=depth+.065;
    for(let j=0;j<=cols;j++)box(f,u-width/2+.035+(width-.07)*j/cols,y,tip,.065,height,.12,S.flat,finish);
    for(let k=0;k<=rows;k++)box(f,u,bottom+.03+(height-.06)*k/rows,tip,width,.066,.12,S.flat,finish);
  }
  function doorway(f,u,foot,width,finish){
    const post=.095,h=2.49;
    framed(f,u,foot+.04,width,h,2,1,finish,.16);
    for(const side of [-1,1]){
      box(f,u+side*.14,foot+1.12,.27,.045,.66,.095,S.flat,aluminum);
      box(f,u+side*(width/2-post),foot+1.22,.23,.075,2.39,.16,S.flat,finish);
    }
    box(f,u,foot+.042,.14,width+.2,.08,.34,S.stone,stone);
  }
  // The conference floor plan marks five public doors. Its corners are tied to
  // the mapped wall ring, independently of the overlaying roof-canopy polygons.
  const discoveryDoors=[[-293.46,235.24],[-292.49,279.81],[-378.71,241.54],[-383.96,203.65],[-309.22,197]];
  function doorsFor(building,edges){
    const source=building.id===discovery?discoveryDoors:
      (window.BUILDING_PORTALS[building.id]||[]).filter(row=>row[3]==='mapped');
    for(const [x,z] of source){
      let choice,offset,best=Infinity;
      for(const edge of edges){
        if(edge.len<2.05)continue;
        const f=edge.f,u=Math.max(1.04-edge.len/2,Math.min(edge.len/2-1.04,(x-f.x)*f.nz-(z-f.z)*f.nx));
        const q=p(f,u,0,0),dist=Math.hypot(q[0]-x,q[2]-z);
        if(dist<best){best=dist;choice=edge;offset=u;}
      }
      if(choice&&best<2.15)choice.doors.push(offset);
    }
  }
  function sections(len,pitch,fn){
    const n=Math.max(1,Math.round(len/pitch)),w=len/n;
    for(let j=0;j<n;j++)fn(w*(j+.5)-len/2,w,j);
  }
  function facing(id,f){
    if(id===discovery){
      if(f.nz<-.7)return 'university';
      if(f.nz>.50)return 'johnson';
      return 'end';
    }
    if(id===genetics)return f.nx<-.8?'mall':f.x>-424?'addition':'stone';
    if(id===laboratories)return f.nz>.65?'avenue':'tower';
    if(id===science)return f.x>-553?'low-wing':f.nx<-.7?'foyer':'research';
    return 'classical';
  }
  function finishFor(id,side,f){
    if(id===discovery){
      if(side==='end')return [S.flat,cream];
      return [S.flat,side==='johnson'&&f.x>-367&&f.x<-324?0xcba279:clay];
    }
    if(id===genetics)return [S.stone,side==='addition'?0xc1b8ab:cream];
    if(id===laboratories)return [S.stone,cream];
    if(id===science)return side==='low-wing'?[S.brick,0xc09783]:[S.sheet,0xb8b9b2];
    return [S.brick,0xb99a87];
  }
  function discoveryBay(f,u,w,top,foot,side){
    const podium=5.1,y=Math.min(podium,top-.25),margin=side==='end'?.32:.2;
    if(w>1.35&&y>foot+.6){
      framed(f,u,foot+.16,w-2*margin,y-foot-.32,Math.max(1,Math.round(w/1.65)),2,aluminum);
      box(f,u,y-.03,.17,w,.22,.37,S.sheet,aluminum);
    }
    if(top<podium+1.6||w<1.35)return;
    const crown=side==='end'&&top>19?2.65:.61;
    const height=top-podium-crown,pt=p(f,u,0,0);
    const louvers=side==='johnson'&&pt[0]>-367&&pt[0]<-325;
    if(louvers||side==='end'){
      const pier=side==='end'?.34:.23;
      framed(f,u,podium+.12,w-pier,height,side==='end'?2:3,Math.max(2,Math.round(height/3.6)),dark);
      if(louvers){
        const fins=Math.max(3,Math.floor(height/.78));
        for(let i=0;i<fins;i++)box(f,u,podium+.52+i*height/fins,.39,w-.13,.17,.75,S.sheet,0x8b7770);
      }else {
        box(f,u-w/2+.11,podium+height/2,.145,.23,height+.2,.32,S.stone,cream);
        if(crown>1)box(f,u,top-crown/2,.15,w,crown,.34,S.sheet,0xe2d9c8);
      }
    }else{
      const stories=Math.max(2,Math.round(height/4.2)),story=height/stories;
      for(let j=0;j<stories;j++){
        const sill=podium+j*story+.51;
        framed(f,u,sill,w*(side==='university'?.65:.47),story-.95,2,1,dark);
      }
      // Terra-cotta rainscreen reveals follow the elevations around the corner.
      for(let y=podium+.3;y<top-.20;y+=.74)wall(f,u,y,.012,w,.032,S.flat,0x996e54);
    }
  }
  function researchBay(f,u,w,top,foot,side,hasDoor){
    if(w<1.32||top<foot+.82)return;
    if(side==='low-wing'){
      const count=Math.max(1,Math.round((top-.6)/3.58));
      for(let j=0;j<count;j++){
        const y=count===1?.86:1+j*3.58;
        if(y+1.69<top&&!(!j&&hasDoor))framed(f,u,y,w*.48,1.65,2,2);
      }
      return;
    }
    const podium=3.75,high=top-.54;
    if(!hasDoor&&podium>foot+.7)framed(f,u,foot+.33,w*.66,podium-foot-.63,2,1);
    if(high<=podium+1)return;
    if(side==='tower'||side==='avenue'){
      if(w<2.0)return;
      const tall=high-podium,wid=w*(side==='avenue'?.55:.67);
      framed(f,u,podium,wid,tall,2,Math.max(2,Math.round(tall/2.1)));
      box(f,u-w/2+.20,podium+tall/2,.19,.36,tall+.32,.56,S.stone,cream);
      if(side==='avenue'&&w>2.6){
        const width=Math.max(.35,(w-wid)*.42);
        wall(f,u+(wid+width)/2+.07,podium+tall/2,.018,width,tall*.94,S.brick,0xc18b67,width/2,tall/3.2);
      }
    }else if(side==='mall'||side==='stone'){
      const h=high-podium,wid=w*(side==='mall'?.72:.64);
      framed(f,u,podium,wid,h,2,Math.max(3,Math.round(h/2.65)),dark);
      box(f,u-wid/2-.13,podium+h/2,.24,.24,h+.5,.64,S.stone,stone);
      box(f,u,high+.10,.16,wid+.45,.24,.39,S.stone,stone);
    }else if(side==='addition'){
      const stories=Math.max(1,Math.round((high-podium)/3.85)),story=(high-podium)/stories;
      for(let j=0;j<stories;j++)framed(f,u,podium+j*story+.26,w*.69,story*.63,2,1,aluminum);
    }else{
      const tall=high-podium,stories=Math.max(1,Math.round(tall/4.15)),story=tall/stories;
      framed(f,u,podium,w*.94,tall,Math.max(2,Math.round(w/1.73)),stories,dark);
      for(let j=0;j<stories;j++){
        box(f,u,podium+(j+.79)*story,.13,w*.96,story*.22,.28,S.sheet,side==='foyer'?0x8e9d9d:0x959a99);
        if(side==='research')for(let k=0;k<3;k++)box(f,u,podium+(j+.67+k*.056)*story,.31,w*.95,.067,.38,S.sheet,aluminum);
      }
    }
  }
  function classicalBay(f,u,w,top,foot,hasDoor){
    if(w<1.42)return;
    const plinth=Math.min(2.83,top-.45);
    wall(f,u,(plinth+foot)/2,.017,w,plinth-foot,S.stone,stone,w/2.1,1.45);
    box(f,u,plinth,.13,w,.29,.38,S.stone,cream);
    if(!hasDoor&&w>2.0&&plinth-foot>1.65)framed(f,u,plinth-1.64,w*.43,1.29,2,2,aluminum);
    for(const y of [3.47,7.34]){
      const h=Math.min(top-y-.65,2.39);
      if(h<1.1||hasDoor&&y<4)continue;
      const width=Math.min(1.7,w*.52);framed(f,u,y,width,h,3,4,0xa0a5a1);
      box(f,u,y-.075,.16,width+.28,.17,.4,S.stone,cream);
      box(f,u,y+h+.07,.11,width+.23,.18,.25,S.stone,stone);
    }
  }
  function classicalPortal(f,u,foot,top){
    const width=10.5,pediment=top-2.25;
    if(pediment<foot+5)return;
    for(const s of [-1,1]){
      box(f,u+s*width*.44,(foot+pediment)/2,.18,.55,pediment-foot,.48,S.stone,cream);
      box(f,u+s*width*.44,pediment-.35,.26,.74,.32,.62,S.stone,cream);
    }
    box(f,u,pediment-.08,.27,width+.73,.28,.67,S.stone,cream);
    // Both inclined planes return to the rear face of the projecting pediment.
    const rise=width*.209,a=p(f,u-width*.59,pediment,.6),b=p(f,u+width*.59,pediment,.6),c=p(f,u,pediment+rise,.6);
    const upper=Math.min(pediment-1.18,9.98);
    if(upper>5.12)framed(f,u,upper-1.93,width*.31,1.93,5,3,0x90958d);
    const surround=3.13;
    for(const sign of [-1,1])box(f,u+sign*surround/2,foot+1.55,.27,.33,3.08,.58,S.stone,cream);
    box(f,u,foot+3.10,.32,surround+.55,.26,.65,S.stone,cream);
    const rear=[p(f,u-width*.59,pediment,-.10),p(f,u+width*.59,pediment,-.10),p(f,u,pediment+rise,-.10)];
    quad(S.stone,stone,[a,b,c]);quad(S.stone,stone,rear);
    for(const [x,y] of [[0,1],[1,2],[2,0]])quad(S.stone,cream,[[a,b,c][x],[a,b,c][y],rear[y],rear[x]]);
  }
  function canopyContains(ring,x,z){
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
    }
    return inside;
  }
  function construct(building,r,holes,g){
    const id=building.id,model=window.DISCOVERY_ENVELOPES[id];
    const vertex=model.vertices.map(v=>[model.origin[0]+v[0]/10,v[1]/10,model.origin[1]+v[2]/10]);
    for(const [indices,tile,tint] of [[model.lids,id===historic?S.tile:S.sheet,id===historic?0xb4644c:0xb9b9b0],[model.steps,S.sheet,id===discovery?0xb8b8b3:0xb6b2a8]]){
      for(let i=0;i<indices.length;i+=3){
        const verts=[vertex[indices[i]],vertex[indices[i+1]],vertex[indices[i+2]]];
        quad(tile,tint,verts,verts.map(v=>[v[0]/3.1,v[2]/3.1]));
      }
    }
    const edges=model.ring.map((a,i)=>{
      const b=model.ring[(i+1)%model.ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      return {f:fg((a[0]+b[0])/2,(a[1]+b[1])/2,-dz/len,dx/len,g),len,profile:model.edges[i],doors:[]};
    });
    doorsFor(building,edges);
    for(const {f,len,profile,doors} of edges){
      const side=facing(id,f),[tile,tint]=finishFor(id,side,f),foot=Math.min(-1.1,heightAt(f.x,f.z)-g-.55);
      const baseU=-len/2;
      let start=0;
      for(const [end,a,b] of profile){
        if(end<=start)continue;
        const aa=a-g,bb=b-g;
        quad(tile,tint,[p(f,baseU+start,foot,0),p(f,baseU+end,foot,0),p(f,baseU+end,bb,0),p(f,baseU+start,aa,0)],
          [[start/2.5,foot/2.7],[end/2.5,foot/2.7],[end/2.5,bb/2.7],[start/2.5,aa/2.7]]);
        start=end;
      }
      const topAt=u=>{
        let left=0;const s=Math.min(len-.002,Math.max(.002,u-baseU));
        for(const [end,a,b] of profile){
          if(s<=end)return a+(b-a)*(s-left)/Math.max(.001,end-left)-g;
          left=end;
        }
        return profile[profile.length-1][2]-g;
      };
      const pitch=id===discovery?(side==='end'?4.1:4.4):id===historic?3.64:side==='mall'?7.30:side==='tower'||side==='avenue'?4.6:4.45;
      sections(len,pitch,(u,w)=>{
        const top=Math.min(topAt(u-w*.47),topAt(u),topAt(u+w*.47));
        const q=p(f,u,0,0),grade=entryHeight(q[0],q[2])-g;
        const hasDoor=doors.some(d=>Math.abs(d-u)<w/2+1.0);
        if(id===discovery)discoveryBay(f,u,w,top,grade,side);
        else if(id===historic)classicalBay(f,u,w,top,foot,hasDoor);
        else researchBay(f,u,w,top,grade,side,hasDoor);
      });
      for(const u of doors){
        const v=p(f,u,0,.25),floor=entryHeight(v[0],v[2])-g;
        doorway(f,u,floor,Math.min(2.7,len-.18),id===historic?0x82766a:dark);
        if(id===historic&&Math.abs(f.nx)>.8)classicalPortal(f,u,floor,topAt(u));
      }
    }
    if(id===discovery){
      const colliders=[{ring:model.ring,holes:[]}];
      for(const part of building.parts||[]){
        if(part.kind!=='roof')continue;
        const h=4.47,thick=.42;
        shell(part.ring,part.holes||[],g,h,S.sheet,aluminum,S.sheet,aluminum,h-thick);
        // Exposed underfaces share the identical top outline and cutouts.
        const rings=part.holes||[];
        shell(part.ring,rings,g,h-thick,S.flat,cream,S.flat,cream,h-thick-.012);
      }
      // The canopy sits away from the glazed wing on the Randall and Orchard
      // elevations. Thin columns support its street edge while the middle stays walkable.
      for(let i=0;i<r.length;i++){
        const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        if(Math.abs(dx)>len*.08||len<9)continue;
        const count=Math.max(1,Math.round(len/7.7));
        for(let j=0;j<count;j++){
          const u=(j+.5)/count,x=a[0]+dx*u+(a[0]<-350?.31:-.31),z=a[1]+dz*u;
          if(!building.parts.some(part=>part.kind==='roof'&&canopyContains(part.ring,x,z)
            &&!(part.holes||[]).some(h=>canopyContains(h,x,z))))continue;
          if(discoveryDoors.some(([ex,ez])=>Math.hypot(x-ex,z-ez)<2.7))continue;
          const foot=heightAt(x,z)-g-.12,soffit=4.06,post=fg(x,z,0,1,g);
          box(post,0,(foot+soffit)/2,0,.26,soffit-foot,.28,S.sheet,aluminum);
          colliders.push({ring:[[x-.13,z-.14],[x+.13,z-.14],[x+.13,z+.14],[x-.13,z+.14]],holes:[]});
        }
      }
      groundFootprints.set(id,colliders);
    }
  }
  return Object.fromEntries(Object.keys(buildingNames).map(name=>[name,construct]));
};

/* The same survey cross-sections cut the paving, build the steps and support the player. */
(() => {
  'use strict';
  const tileSize=32;
  const mix=(a,b,t)=>a+(b-a)*t;
  const span=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const turn=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
  function box(ring){
    const x=ring.map(q=>q[0]),z=ring.map(q=>q[1]);
    return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
  }
  function cells([x,z,X,Z],visit){
    for(let j=Math.floor(z/tileSize);j<=Math.floor(Z/tileSize);j++){
      for(let i=Math.floor(x/tileSize);i<=Math.floor(X/tileSize);i++)visit(i+','+j);
    }
  }
  function crossSections(points,width){
    const normals=points.slice(1).map(([x,z],i)=>{
      const dx=x-points[i][0],dz=z-points[i][1],len=Math.hypot(dx,dz);
      return [-dz/len,dx/len];
    });
    return points.map(([x,z],i)=>{
      const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)];
      const k=width*.5/Math.max(.55,1+a[0]*b[0]+a[1]*b[1]);
      const dx=(a[0]+b[0])*k,dz=(a[1]+b[1])*k;
      return [[x+dx,z+dz],[x-dx,z-dz]];
    });
  }
  // Subtract a convex stair strip from a triangle. Newly split vertices stay on
  // the original triangle, including where a staircase crosses terrain tile edges.
  function subtract(polygon,ring){
    let remaining=polygon;const kept=[];
    for(let j=0;j<ring.length&&remaining.length>2;j++){
      const a=ring[j],b=ring[(j+1)%ring.length],inside=[],outside=[];
      for(let i=0;i<remaining.length;i++){
        const p=remaining[i],q=remaining[(i+1)%remaining.length];
        const u=turn(a,b,p[0],p[2]),v=turn(a,b,q[0],q[2]);
        if(u>=-1e-9)inside.push(p);
        if(u<=1e-9)outside.push(p);
        if(u*v<0&&Math.abs(u)>1e-9&&Math.abs(v)>1e-9){
          const k=u/(u-v),m=p.map((n,i)=>mix(n,q[i],k));inside.push(m);outside.push(m);
        }
      }
      if(inside.length<3)return [...kept,remaining];
      if(outside.length>=3)kept.push(outside);
      remaining=inside;
    }
    return kept;
  }
  window.createDistrictStairs=function(T,scene,detail,heightAt,crossKnots){
    const cuts=new Map(),runs=[],batches=new Map();
    const registry=(window.DISTRICT_STEPS?.flights||[]).filter(r=>!r.review||r.terraceRows);
    // Routing ways sometimes meet at a T-shaped landing. End the separate
    // flights at the sides of that landing, leaving its continuous pavement in place.
    const nodes=new Map(),setbacks=new Map();
    for(const r of registry){
      const axis=r.flightPoints||r.points;
      for(const end of [0,1]){
        const k=end?axis.length-1:0,p=axis[k],q=axis[k+(end?-1:1)],node=r.endpoints?.[end]?.node;
        const osm=r.points[end?r.points.length-1:0];
        if(!node||Math.hypot(p[0]-osm[0],p[1]-osm[1])>.05)continue;
        const len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<.1)continue;
        if(!nodes.has(node))nodes.set(node,[]);
        nodes.get(node).push({id:r.id,end,dx:(q[0]-p[0])/len,dz:(q[1]-p[1])/len,len,w:r.width/2});
      }
    }
    for(const ends of nodes.values())for(const a of ends){
      let distance=0;
      for(const b of ends){
        if(a.id===b.id)continue;
        const cos=a.dx*b.dx+a.dz*b.dz,sin=Math.abs(a.dx*b.dz-a.dz*b.dx);
        if(sin<.02)continue;
        distance=Math.max(distance,(b.w+a.w*cos)/sin);
      }
      if(distance>.05)setbacks.set(a.id+':'+a.end,Math.min(a.len*.42,distance+.035));
    }
    function cut(ring){
      if(turn(ring[0],ring[1],...ring[2])<0)ring=ring.slice().reverse();
      const bounds=box(ring),record={ring,bounds};
      cells(bounds,k=>{if(!cuts.has(k))cuts.set(k,[]);cuts.get(k).push(record);});
    }
    // All vertices belonging to a source triangle are indexed in one shared buffer.
    function trim(pos,indices,add){
      const out=[];
      for(let j=0;j<indices.length;j+=3){
        const ia=indices[j],ib=indices[j+1],ic=indices[j+2],a=ia*3,b=ib*3,c=ic*3;
        const x=Math.min(pos[a],pos[b],pos[c]),X=Math.max(pos[a],pos[b],pos[c]);
        const z=Math.min(pos[a+2],pos[b+2],pos[c+2]),Z=Math.max(pos[a+2],pos[b+2],pos[c+2]);
        let nearby;
        cells([x,z,X,Z],key=>{for(const r of cuts.get(key)||[]){
          const [w,n,e,s]=r.bounds;if(w>=X||e<=x||n>=Z||s<=z)continue;
          (nearby||=new Set()).add(r);
        }});
        if(!nearby){out.push(ia,ib,ic);continue;}
        let pieces=[[a,b,c].map(k=>[pos[k],pos[k+1],pos[k+2]])];
        for(const r of nearby)pieces=pieces.flatMap(p=>subtract(p,r.ring));
        for(const p of pieces){
          if(p.length<3)continue;
          const ids=p.map(v=>add(...v));
          for(let i=1;i+1<ids.length;i++){
            const area=(p[i][0]-p[0][0])*(p[i+1][2]-p[0][2])-(p[i][2]-p[0][2])*(p[i+1][0]-p[0][0]);
            if(Math.abs(area)>1e-9)out.push(ids[0],ids[i],ids[i+1]);
          }
        }
      }
      return out;
    }
    const pavement=(x,z)=>heightAt(x,z)+.009;
    // Eight mapped risers lead from the upper forecourt to Agricultural Hall.
    const porchHeight=pavement(-511.67,-52.39)+8*.167;
    function drawing(batch){
      function face(a,b,c,walk){
        // Round once, before registration, just as WebGL does for the visible vertices.
        a=a.map(Math.fround);b=b.map(Math.fround);c=c.map(Math.fround);
        const det=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
        const dst=walk?batch.top:batch.side;
        if(walk&&Math.abs(det)<1e-9)return;
        if(walk&&det>0)dst.push(...a,...c,...b);else dst.push(...a,...b,...c);
        if(!walk)return;
        const dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det;
        const dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/det;
        detail.addWalkable([a,b,c].map(v=>[v[0],v[2]]),(x,z)=>a[1]+(x-a[0])*dx+(z-a[2])*dz,2);
      }
      const join=(a,b,walk)=>{for(let j=1;j<a.length;j++){face(a[j-1],b[j-1],b[j],walk);face(a[j-1],b[j],a[j],walk);}};
      const side=(a,b)=>{
        for(const j of [0,a.length-1]){
          const v=a[j],w=b[j];
          const terrainEdge=q=>{const y=pavement(q[0],q[2]);return [q[0],y+(y>q[1]?.002:-.035),q[2]];};
          const lo=terrainEdge(v),hi=terrainEdge(w);
          face(v,w,hi,false);face(v,hi,lo,false);
        }
      };
      return {join,side};
    }
    function terrace(record,join,side){
      const rows=record.terraceRows,levels=record.terraceMedianElevations;
      const outside=(edge,inner)=>edge.map((p,i)=>{
        const q=inner[i],d=Math.hypot(p[0]-q[0],p[1]-q[1]);
        return span(p,q,-1.4/d);
      });
      const paths=[outside(rows[0],rows[1]),...rows,outside(rows.at(-1),rows.at(-2))];
      // Split all surveyed arcs at the same lateral stations so the approach,
      // risers and treads share vertices even across a tile triangle boundary.
      const strips=paths.map(()=>[]);
      for(let j=0;j<rows[0].length-1;j++){
        const knots=[0,...crossKnots(paths[0][j],paths[0][j+1]),...crossKnots(paths.at(-1)[j],paths.at(-1)[j+1])];
        const stops=knots.sort((a,b)=>a-b).filter((v,i,arr)=>(i===0||v-arr[i-1]>1e-5)&&v<1);
        for(const t of stops)paths.forEach((line,i)=>strips[i].push(span(line[j],line[j+1],t)));
      }
      paths.forEach((line,i)=>strips[i].push(line.at(-1)));
      const lift=(edge,y)=>edge.map(([x,z])=>[x,y??pavement(x,z),z]);
      const cells=[];
      for(let i=0;i<strips.length-1;i++){
        const from=strips[i],to=strips[i+1],low=i===0,high=i===strips.length-2;
        const before=low?null:(i===1?levels[0]-.065:levels[i-2]+.065),after=low?levels[0]-.065:levels[i-1]+.065;
        const start=lift(from,low?null:after),end=lift(to,high?null:after);
        if(!low)join(lift(from,before),start,false);
        join(start,end,true);side(start,end);
        for(let j=1;j<from.length;j++){
          cut([from[j-1],to[j-1],to[j]]);cut([from[j-1],to[j],from[j]]);
        }
        for(let j=1;j<paths[i].length;j++)cells.push([[paths[i][j-1],paths[i][j]],[paths[i+1][j-1],paths[i+1][j]]]);
      }
      runs.push({id:record.id,edges:[paths[0],paths.at(-1)].map(row=>[row[0],row.at(-1)]),panels:cells,count:rows.length});
    }
    function build(record){
      const agriculture=Number(record.id)===456466187;
      const axis=agriculture?record.points:(record.flightPoints||record.points);
      const points=axis.filter((q,i)=>!i||Math.hypot(q[0]-axis[i-1][0],q[1]-axis[i-1][1])>.03);
      if(points.length<2)return;
      for(const end of [0,1]){
        const distance=setbacks.get(record.id+':'+end);if(!distance)continue;
        const k=end?points.length-1:0,p=points[k],q=points[k+(end?-1:1)];
        points[k]=span(p,q,distance/Math.hypot(q[0]-p[0],q[1]-p[1]));
      }
      const width=agriculture?13.42:record.width,edges=crossSections(points,width);
      const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
      const length=lengths.reduce((a,b)=>a+b,0);
      if(agriculture)edges[edges.length-1]=[[-505.09,-56.85],[-518.51,-56.78]];
      const key=Math.floor(points[0][0]/128)+','+Math.floor(points[0][1]/128);
      if(!batches.has(key))batches.set(key,{top:[],side:[]});
      const {join,side}=drawing(batches.get(key));
      if(record.terraceRows){terrace(record,join,side);return;}
      const heights=points.map(q=>pavement(...q));
      if(agriculture)heights[heights.length-1]=porchHeight;
      const columns=Array.from({length:Math.ceil(width/.70)+1},(_,i)=>i/Math.ceil(width/.70));
      for(const line of edges)columns.push(...crossKnots(...line));
      const lateral=columns.sort((a,b)=>a-b).filter((t,i,list)=>!i||t-list[i-1]>.00001);
      const row=(ends,y)=>lateral.map(t=>{
        const [x,z]=span(ends[0],ends[1],t);
        return [x,typeof y==='function'?y(x,z):y,z];
      });

      let offset=0,nSteps=0;
      for(let i=0;i<lengths.length;i++){
        const first=edges[i],last=edges[i+1],dy=heights[i+1]-heights[i],len=lengths[i];
        cut([first[0],first[1],last[1],last[0]]);
        const pitchCount=Math.max(1,Math.round(Math.abs(dy)/.162));
        const requested=agriculture?8:record.stepCount;
        const share=requested?Math.round(requested*(offset+len)/length)-Math.round(requested*offset/length):pitchCount;
        const n=Math.min(Math.max(1,Math.floor(len/.20)),Math.max(1,share,Math.ceil(Math.abs(dy)/.205)));
        // Reserve both end strips for flush landings. At every shared survey node
        // both adjoining flights use the full cross-section of the same surface.
        const landing=Math.min(.64,len*.23);
        const at=t=>first.map((q,k)=>span(q,last[k],t));
        const start=row(first,pavement),end=row(last,agriculture&&i===lengths.length-1?porchHeight:pavement);
        let prev=row(at(landing/len),heights[i]);
        join(start,prev,true);side(start,prev);
        for(let j=0;j<n;j++){
          const t=landing/len+(1-2*landing/len)*j/n,next=landing/len+(1-2*landing/len)*(j+1)/n;
          const level=mix(heights[i],heights[i+1],(j+1)/n);
          const front=row(at(t),level),back=row(at(next),level);
          join(prev,front,false);join(front,back,true);side(front,back);prev=back;
        }
        const lastLevel=row(at(1-landing/len),heights[i+1]);
        join(prev,lastLevel,false);join(lastLevel,end,true);side(lastLevel,end);nSteps+=n;offset+=len;
      }
      runs.push({id:record.id,edges,count:nSteps});
    }
    for(const record of registry)build(record);
    const group=new T.Group();group.name='District outdoor stairs';group.userData.flights=runs;
    const concrete=scene.getObjectByName('Cast concrete stair treads and landings')?.material.map;
    const materials={top:new T.MeshStandardMaterial({map:concrete||null,color:concrete?0xe6e1d7:0xb6afa1,roughness:.95,side:T.DoubleSide}),
      side:new T.MeshStandardMaterial({map:concrete||null,color:concrete?0xccc4b6:0xa39b8e,roughness:.95,side:T.DoubleSide})};
    for(const [key,batch] of batches)for(const [kind,pos] of Object.entries(batch)){
      if(!pos.length)continue;
      const g=new T.BufferGeometry(),uv=[];
      for(let i=0;i<pos.length;i+=3){const [x,y,z]=[pos[i],pos[i+1],pos[i+2]];uv.push((x*.997+z*.075)/2.15,(z*.997-x*.075+y*.35)/2.35);}
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,materials[kind]);mesh.name='District stair '+kind+' '+key;mesh.receiveShadow=true;group.add(mesh);
    }
    scene.add(group);
    return {trim,porchHeight};
  };
})();

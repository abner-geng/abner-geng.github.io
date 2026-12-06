/* Outer Madison campus. Every object query and the visible ground use the same
   triangle planes. The existing Bascom survey supplies the complete inner surface. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function deltaInts(code){
    const str=atob(code),out=[];let n=0,k=0,last=0;
    for(let i=0;i<str.length;i++){
      const b=str.charCodeAt(i);n+=(b&127)*2**k;
      if(b&128){k+=7;continue;}last+=(n&1)?-(n+1)/2:n/2;out.push(last);n=k=0;
    }
    return out;
  }
  function lower(knots,n){
    let lo=0,hi=knots.length-1;
    while(hi-lo>1){const c=(lo+hi)>>1;if(knots[c]>n)hi=c;else lo=c;}
    return lo;
  }
  function material(T,texture,detail){
    const m=new T.MeshStandardMaterial({map:texture,roughness:.93,metalness:0});
    m.onBeforeCompile=s=>{
      s.uniforms.groundGrain={value:detail};
      s.vertexShader=s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 campusXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ncampusXZ=position.xz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D groundGrain; varying vec2 campusXZ;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          float layer=diffuseColor.a*255.;
          float grain=texture2D(groundGrain,campusXZ*.36).r;
          float grass=1.-smoothstep(7.,15.,abs(layer-50.));
          float water=1.-smoothstep(6.,16.,abs(layer-18.));
          float concrete=1.-smoothstep(6.,15.,abs(layer-178.));
          float dirt=1.-smoothstep(7.,15.,abs(layer-82.));
          vec2 blocks=campusXZ*mat2(.9998,.018,-.018,.9998)/vec2(2.3,2.8);
          vec2 band=min(fract(blocks),1.-fract(blocks));vec2 aa=fwidth(blocks)*.67;
          vec2 lines=1.-smoothstep(.002-aa,.006+aa,band);
          float seam=max(lines.x,lines.y)*clamp(1.-length(aa)*8.,0.,1.);
          float blades=texture2D(groundGrain,campusXZ*mat2(.78,-.63,.63,.78)*.094).r;
          float mulch=.69+grain*.54;
          float lawn=.23+1.30*grain+.19*blades;
          float regular=.94+grain*.13-seam*concrete*.13;
          float ripple=sin(campusXZ.x*2.7+campusXZ.y*3.3+sin(campusXZ.x*.83));
          float lake=1.+ripple*.027*clamp(1.-length(fwidth(campusXZ))*.9,0.,1.);
          diffuseColor.rgb*=mix(mix(mix(regular,mulch,dirt),lawn,grass),lake,water);diffuseColor.a=1.;`);
    };
    return m;
  }
  // Ground-only LiDAR measures the road or stream below a bridge. Fit a deck
  // between its mapped abutments and retain both walkable levels at crossings.
  function buildBridges(T,scene,spans,heightAt){
    const surfaces=new Map(),positions={road:[],walk:[],wood:[],fascia:[],rail:[],arch:[],paint:[]};
    const colors={road:0x656762,walk:0xb4afa1,wood:0xa28b69,fascia:0x9a988c,rail:0x52594e,arch:0x586563,paint:0xdad7c4};
    const configs=spans.map(p=>{
      const points=p.points.filter((a,i)=>!i||Math.hypot(a[0]-p.points[i-1][0],a[1]-p.points[i-1][1])>.01);
      // The OSM bridge way ends on its return ramp, still 1.3 m above
      // the road. Continue on the same mapped walk down to the north abutment.
      const ashman=p.id===38287391;
      if(ashman){
        const approach=window.MAIN_CAMPUS.paths.find(way=>way.id===722471860).points;
        for(let i=approach.length-2;i>=0;i--){points.push(approach[i]);if(approach[i][1]<=23.02)break;}
      }
      const distances=[0];for(let i=1;i<points.length;i++)distances[i]=distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
      const road=['primary','secondary','tertiary','residential','service','unclassified'].includes(p.kind);
      return {points,distances,ashman,len:distances[distances.length-1],road,wood:p.wood,w:p.width/2,kind:p.kind,id:p.id,edges:[true,true],limits:[p.width/2,p.width/2]};
    }).filter(c=>c.len>.2);
    function section(c,d){
      const i=lower(c.distances,clamp(d,0,c.len)),a=c.points[i],b=c.points[i+1],t=clamp((d-c.distances[i])/(c.distances[i+1]-c.distances[i]),0,1);
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),vx=(b[0]-a[0])/l,vz=(b[1]-a[1])/l;
      return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,vx,vz};
    }
    function foot(c,x,z){
      let best={range:Infinity};
      for(let i=1;i<c.points.length;i++){
        const [ax,az]=c.points[i-1],[bx,bz]=c.points[i],len=c.distances[i]-c.distances[i-1],vx=(bx-ax)/len,vz=(bz-az)/len;
        const d=clamp((x-ax)*vx+(z-az)*vz,0,len),px=ax+d*vx,pz=az+d*vz,range=Math.hypot(x-px,z-pz);
        if(range<best.range)best={x:px,z:pz,vx,vz,d:c.distances[i-1]+d,range};
      }
      return best;
    }
    // Dual carriageways and bridge-side mapped sidewalks share a parapet
    // envelope. The longitudinal deck remains continuous across the curb.
    for(const c of configs){
      const mid=section(c,c.len/2);
      for(const q of configs){
        if(c===q)continue;
        const near=foot(q,mid.x,mid.z),dot=mid.vx*near.vx+mid.vz*near.vz;
        if(Math.abs(dot)<.94||near.range>c.w+q.w+1.05||near.range<.24||near.d<1.0||near.d>q.len-1)continue;
        const side=(near.x-mid.x)*(-mid.vz)+(near.z-mid.z)*mid.vx>0?1:0;
        const limit=c.road&&!q.road?near.range-q.w:!c.road&&q.road?c.w:near.range*.5;
        c.limits[side]=Math.min(c.limits[side]+.22,Math.max(.22,limit+.025));c.edges[side]=false;
        if(!c.road&&q.road)c.host=q;
      }
    }
    function yAt(c,d,x,z,reference=true){
      if(c.host&&reference){const f=foot(c.host,x,z);return yAt(c.host,f.d,x,z,false)+.055;}
      const a=section(c,0),b=section(c,c.len),f=section(c,d),t=clamp(d/c.len,0,1),lat=(x-f.x)*-f.vz+(z-f.z)*f.vx;
      const start=heightAt(a.x,a.z),end=heightAt(b.x,b.z),arch=(c.wood?.17:.045)*Math.sin(Math.PI*t);
      let deck=start+(end-start)*t+arch;
      if(c.ashman){
        // Class 17 bridge returns sampled along the actual turning ramp, in
        // local metres NAVD88 - 250. The continuation beneath it is occluded.
        const knots=[0,12,24,33,42,48,54,63,72,84,99,114,129,145.5,166,c.len];
        const levels=[start,23.80,24.66,25.31,25.58,25.55,25.46,24.76,24.10,23.16,22.19,21.07,20.05,18.97,17.49,end];
        const i=lower(knots,d);deck=levels[i]+(levels[i+1]-levels[i])*(d-knots[i])/(knots[i+1]-knots[i]);
      }
      const h=Math.max(deck,heightAt(f.x,f.z));
      // Transverse LiDAR gradients are only trustworthy at the approaches.
      const crossA=heightAt(a.x-a.vz*lat,a.z+a.vx*lat)-start,crossB=heightAt(b.x-b.vz*lat,b.z+b.vx*lat)-end;
      const lateral=clamp(crossA*(1-t)+crossB*t,-.04*Math.abs(lat),.04*Math.abs(lat));
      const blend=Math.min(1,d/3,(c.len-d)/3);
      return (h+lateral)*blend+(heightAt(x,z)+.017)*(1-blend)+.012*blend;
    }
    const put=(kind,a,b,c)=>positions[kind].push(...a,...b,...c);
    const quad=(kind,a,b,c,d)=>{put(kind,a,b,c);put(kind,a,c,d);};
    function beam(a,b,w,h,kind){
      const len=Math.hypot(b[0]-a[0],b[2]-a[2]);
      const nx=len<.001?w/2:-(b[2]-a[2])/len*w/2,nz=len<.001?0:(b[0]-a[0])/len*w/2;
      const v=(p,k,j)=>[p[0]+nx*k,p[1]+j*h/2,p[2]+nz*k];
      if(len<.001){
        const corners=(p)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[p[0]+x*w/2,p[1],p[2]+z*w/2]);
        const bot=corners(a),top=corners(b);for(let i=0;i<4;i++)quad(kind,bot[i],bot[(i+1)%4],top[(i+1)%4],top[i]);
        quad(kind,...top);quad(kind,...bot.reverse());return;
      }
      quad(kind,v(a,-1,-1),v(a,1,-1),v(b,1,-1),v(b,-1,-1));
      quad(kind,v(a,-1,-1),v(a,-1,1),v(a,1,1),v(a,1,-1));
      quad(kind,v(b,-1,-1),v(b,1,-1),v(b,1,1),v(b,-1,1));
      quad(kind,v(a,-1,1),v(b,-1,1),v(b,1,1),v(a,1,1));quad(kind,v(a,1,1),v(b,1,1),v(b,1,-1),v(a,1,-1));quad(kind,v(a,-1,-1),v(b,-1,-1),v(b,-1,1),v(a,-1,1));
    }
    const shifted=(p,h)=>[p[0],p[1]+h,p[2]];
    function saveTriangle(a,b,c){
      const f=[a,b,c];for(let j=Math.floor(Math.min(a[2],b[2],c[2])/16);j<=Math.floor(Math.max(a[2],b[2],c[2])/16);j++)for(let i=Math.floor(Math.min(a[0],b[0],c[0])/16);i<=Math.floor(Math.max(a[0],b[0],c[0])/16);i++){
        const key=i+','+j;if(!surfaces.has(key))surfaces.set(key,[]);surfaces.get(key).push(f);
      }
    }
    for(const c of configs){
      const distances=[0];
      for(let i=1;i<c.distances.length;i++){const d0=c.distances[i-1],delta=c.distances[i]-d0,n=Math.ceil(delta/1.65);for(let j=1;j<=n;j++)distances.push(d0+delta*j/n);}
      const sections=distances.map(d=>{
        const f=section(c,d),prev=section(c,Math.max(0,d-.05)),next=section(c,Math.min(c.len,d+.05)),len=Math.hypot(next.x-prev.x,next.z-prev.z)||1;
        const vx=(next.x-prev.x)/len,vz=(next.z-prev.z)/len;
        return c.limits.map((w,side)=>{const s=side?w:-w,x=f.x-vz*s,z=f.z+vx*s;return [x,yAt(c,d,x,z),z];});
      });
      if(c.ashman){
        // City contract 8727 and the deck-plan/side elevation show two steel
        // arch ribs, hangers and supported north ramp over the highway and rail.
        const edge=(d,side)=>{
          const f=section(c,d),w=(c.w+.06)*side,x=f.x-f.vz*w,z=f.z+f.vx*w;
          return [x,yAt(c,d,x,z),z];
        };
        for(const side of [-1,1]){
          let previous=null;
          for(let i=0;i<=36;i++){
            const t=i/36,d=17+54.8*t,base=edge(d,side),top=shifted(base,-.30+7.43*4*t*(1-t));
            if(previous)beam(previous,top,.27,.33,'arch');
            if(i>0&&i<36&&i%3===0)beam(shifted(base,-.15),top,.08,0,'arch');
            previous=top;
          }
          for(const d of [17,71.8,84,97,111,125,139]){
            const a=edge(d,side);beam([a[0],heightAt(a[0],a[2])-.12,a[2]],shifted(a,-.24),.28,0,'arch');
          }
        }
      }
      for(let i=0;i<sections.length-1;i++){
        const [a,b]=sections[i],[d,e]=sections[i+1],kind=c.wood?'wood':c.road?'road':'walk',depth=c.road?.43:.22;
        quad(kind,a,b,e,d);saveTriangle(a,b,e);saveTriangle(a,e,d);
        quad('fascia',shifted(a,-depth),shifted(d,-depth),shifted(e,-depth),shifted(b,-depth));
        for(const side of [0,1]){
          if(!c.edges[side])continue;
          const p=sections[i][side],q=sections[i+1][side];quad('fascia',p,q,shifted(q,-depth),shifted(p,-depth));
          if(c.road){beam(shifted(p,.29),shifted(q,.29),.26,.56,'fascia');}
          else {
            beam(shifted(p,1.05),shifted(q,1.05),.061,.055,'rail');beam(shifted(p,.56),shifted(q,.56),.036,.039,'rail');
            beam(p,shifted(p,1.08),.059,0,'rail');if(i===sections.length-2)beam(q,shifted(q,1.08),.059,0,'rail');
          }
        }
        if(c.kind==='primary'&&distances[i]%10<3.2){const center=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2+.018,(p[2]+q[2])/2];beam(center(a,b),center(d,e),.10,.015,'paint');}
      }
    }
    for(const [kind,values] of Object.entries(positions)){
      if(!values.length)continue;const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(values,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
      const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:colors[kind],roughness:kind==='rail'?.77:.94,metalness:kind==='rail'?.24:0,side:T.DoubleSide}));mesh.name='Madison bridges '+kind;mesh.receiveShadow=true;mesh.userData.flightObstacle=true;scene.add(mesh);
    }
    return (x,z,ground,previous)=>{
      if(previous===-Infinity)return ground;
      const faces=surfaces.get(Math.floor(x/16)+','+Math.floor(z/16));if(!faces)return ground;
      let deck=ground;const continuous=Number.isFinite(previous);
      for(const [a,b,c] of faces){
        const vx=b[0]-a[0],vz=b[2]-a[2],wx=c[0]-a[0],wz=c[2]-a[2],dx=x-a[0],dz=z-a[2],den=vx*wz-vz*wx;
        if(Math.abs(den)<.00001)continue;const u=(dx*wz-dz*wx)/den,v=(vx*dz-vz*dx)/den;
        if(u<-.0001||v<-.0001||u+v>1.0001)continue;
        const y=Math.max(ground,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
        if(!continuous){deck=Math.max(deck,y);continue;}
        // At a crossing select the reachable layer, including intermediate
        // ramps below the upper deck, while retaining the at-grade roadway.
        if(Math.abs(y-previous)<Math.abs(deck-previous)||y>deck&&Math.abs(y-previous)<=.22)deck=y;
      }
      return deck;
    };
  }
  window.createMainGround=function(T,scene,detail){
    const data=window.MAIN_GROUND,xs=data.x,zs=data.z,nx=xs.length,nz=zs.length;
    const [west,north,east,south]=data.bounds;
    const minX=detail.x0,minZ=detail.z0,maxX=minX+detail.dx*(detail.nx-1),maxZ=minZ+detail.dz*(detail.nz-1);
    const inDetail=(x,z)=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ;
    const heights=Float32Array.from(deltaInts(data.cm),v=>v*.01),original=heights.slice();
    function gridHeight(x,z,i,j,values){
      const u=clamp((x-xs[i])/(xs[i+1]-xs[i]),0,1),v=clamp((z-zs[j])/(zs[j+1]-zs[j]),0,1),k=j*nx+i;
      if(u+v<=1)return values[k]+u*(values[k+1]-values[k])+v*(values[k+nx]-values[k]);
      return values[k+nx+1]+(1-u)*(values[k+nx]-values[k+nx+1])+(1-v)*(values[k+1]-values[k+nx+1]);
    }
    // Both products are NAVD88. Only the small resampling difference at the
    // interface is tapered away; do not refit the measured western hillside.
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=xs[i],z=zs[j],u=clamp(x,minX,maxX),v=clamp(z,minZ,maxZ),dist=Math.hypot(u-x,v-z);
      if(dist>=24||(x>minX&&x<maxX&&z>minZ&&z<maxZ))continue;
      const t=dist/24,weight=1-t*t*(3-2*t),base=gridHeight(u,v,lower(xs,u),lower(zs,v),original);
      heights[j*nx+i]+=(detail.terrainHeight(u,v)-base)*weight;
    }
    const seamFaces=new Map();
    function terrainHeight(x,z){
      if(inDetail(x,z))return detail.terrainHeight(x,z);
      const i=lower(xs,x),j=lower(zs,z),tris=seamFaces.get(i+j*nx);
      if(tris)for(const [a,b,c] of tris){
        const u=b[0]-a[0],v=b[2]-a[2],w=c[0]-a[0],r=c[2]-a[2],dx=x-a[0],dz=z-a[2],den=u*r-v*w;
        if(Math.abs(den)<1e-9)continue;
        const s=(dx*r-dz*w)/den,t=(u*dz-v*dx)/den;
        if(s>=-1e-8&&t>=-1e-8&&s+t<=1.00000001)return a[1]+s*(b[1]-a[1])+t*(c[1]-a[1]);
      }
      return gridHeight(x,z,i,j,heights);
    }
    // Split each contact edge at the very same DEM triangle boundaries used
    // by terrainHeight, so an entire landing edge meets the road on a crossfall.
    function crossKnots(a,b){
      const splits=[0,1],dx=b[0]-a[0],dz=b[1]-a[1];
      function gridLines(start,end,knots){
        if(start===end)return;
        for(let i=lower(knots,Math.min(start,end))+1;i<knots.length&&knots[i]<Math.max(start,end);i++){
          splits.push((knots[i]-start)/(end-start));
        }
      }
      gridLines(a[0],b[0],xs);gridLines(a[1],b[1],zs);splits.sort((x,y)=>x-y);
      const result=splits.slice();
      for(let k=1;k<splits.length;k++){
        const start=splits[k-1],end=splits[k],mid=(start+end)/2;
        const i=lower(xs,a[0]+dx*mid),j=lower(zs,a[1]+dz*mid);
        const sx=xs[i+1]-xs[i],sz=zs[j+1]-zs[j],slope=dx/sx+dz/sz;
        if(Math.abs(slope)<1e-9)continue;
        const t=(1-(a[0]-xs[i])/sx-(a[1]-zs[j])/sz)/slope;
        if(t>start&&t<end)result.push(t);
      }
      return result;
    }
    // Entry courts use the same triangle planes as the road or sidewalk beside them.
    function pavingTriangles(ring){
      const triangles=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]);
      function split(poly,distance){
        const d=poly.map(distance);
        if(Math.min(...d)>=-.000001||Math.max(...d)<=.000001)return [poly];
        const left=[],right=[];
        for(let i=0;i<poly.length;i++){
          const j=(i+1)%poly.length,a=poly[i],b=poly[j];
          if(d[i]<=.000001)left.push(a);
          if(d[i]>=-.000001)right.push(a);
          if(d[i]*d[j]<0&&Math.min(Math.abs(d[i]),Math.abs(d[j]))>.000001){
            const t=d[i]/(d[i]-d[j]),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
            left.push(q);right.push(q);
          }
        }
        return [left,right];
      }
      const inner=ring.every(p=>inDetail(...p));
      const gx=inner?Array.from({length:detail.nx},(_,i)=>minX+detail.dx*i):xs;
      const gz=inner?Array.from({length:detail.nz},(_,i)=>minZ+detail.dz*i):zs;
      let pieces=triangles.map(tri=>tri.map(i=>ring[i]));
      for(const [axis,knots] of [[0,gx],[1,gz]]){
        const low=Math.min(...ring.map(p=>p[axis])),high=Math.max(...ring.map(p=>p[axis]));
        for(let i=lower(knots,low)+1;i<knots.length&&knots[i]<high;i++)
          pieces=pieces.flatMap(poly=>split(poly,p=>p[axis]-knots[i]));
      }
      const result=[];
      for(const poly of pieces){
        const x=poly.reduce((s,q)=>s+q[0],0)/poly.length,z=poly.reduce((s,q)=>s+q[1],0)/poly.length;
        const i=lower(gx,x),j=lower(gz,z);
        for(const face of split(poly,q=>(q[0]-gx[i])/(gx[i+1]-gx[i])+(q[1]-gz[j])/(gz[j+1]-gz[j])-1)){
          for(let k=1;k+1<face.length;k++)result.push([face[0],face[k],face[k+1]]);
        }
      }
      return result;
    }
    const stairs=window.createDistrictStairs(T,scene,detail,terrainHeight,crossKnots);
    const loader=new T.TextureLoader(),asset='assets/main-ground/';
    function load(path,color=true){const t=loader.load(path);t.anisotropy=4;if(color)t.colorSpace=T.SRGBColorSpace;return t;}
    const grain=load('assets/landscape/grass-detail.webp',false);grain.wrapS=grain.wrapT=T.RepeatWrapping;
    const tiles=[];
    function buildTile(ci,cj){
      const xA=west+(east-west)*ci/data.cols,xB=west+(east-west)*(ci+1)/data.cols;
      const zA=north+(south-north)*cj/data.rows,zB=north+(south-north)*(cj+1)/data.rows;
      const sI=lower(xs,xA+.0001),eI=lower(xs,xB-.0001)+1,sJ=lower(zs,zA+.0001),eJ=lower(zs,zB-.0001)+1;
      const pos=[],uv=[],indices=[],normal=[],mapped=new Map();
      function add(x,h,z){pos.push(x,h,z);uv.push((x-xA)/(xB-xA),1-(z-zA)/(zB-zA));return pos.length/3-1;}
      function vertex(i,j){
        const k=j*nx+i;if(mapped.has(k))return mapped.get(k);
        const id=add(xs[i],heights[k],zs[j]);mapped.set(k,id);return id;
      }
      function seamPoints(a,b){
        const X=pos[a*3],Z=pos[a*3+2],Y=pos[b*3],W=pos[b*3+2],out=[a];
        const vertical=X===Y&&(X===minX||X===maxX)&&Math.min(Z,W)>=minZ&&Math.max(Z,W)<=maxZ;
        const horizontal=Z===W&&(Z===minZ||Z===maxZ)&&Math.min(X,Y)>=minX&&Math.max(X,Y)<=maxX;
        if(!vertical&&!horizontal)return out;
        const start=vertical?Z:X,end=vertical?W:Y,origin=vertical?minZ:minX,step=vertical?detail.dz:detail.dx;
        const knots=[];
        for(let u=origin+step*(Math.floor((Math.min(start,end)-origin)/step)+1);u<Math.max(start,end)-.00001;u+=step)knots.push(u);
        if(start>end)knots.reverse();
        for(const v of knots){const x=vertical?X:v,z=vertical?v:Z;out.push(add(x,detail.terrainHeight(x,z),z));}
        return out;
      }
      const coords=id=>pos.slice(id*3,id*3+3);
      for(let j=sJ;j<eJ;j++)for(let i=sI;i<eI;i++){
        const x=xs[i],z=zs[j],X=xs[i+1],Z=zs[j+1];if(inDetail((x+X)*.5,(z+Z)*.5))continue;
        const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);
        const adjacent=((X===minX||x===maxX)&&z>=minZ&&Z<=maxZ)||((Z===minZ||z===maxZ)&&x>=minX&&X<=maxX);
        if(!adjacent){indices.push(a,c,b,b,c,d);continue;}
        const ring=[...seamPoints(a,c),...seamPoints(c,d),...seamPoints(d,b),...seamPoints(b,a)];
        if(ring.length===4){indices.push(a,c,b,b,c,d);continue;}
        const cx=(x+X)*.5,cz=(z+Z)*.5,mid=add(cx,gridHeight(cx,cz,i,j,heights),cz),tris=[];
        for(let n=0;n<ring.length;n++){
          const v=ring[n],w=ring[(n+1)%ring.length];indices.push(mid,v,w);tris.push([coords(mid),coords(v),coords(w)]);
        }
        seamFaces.set(i+j*nx,tris);
      }
      if(!indices.length)return;
      const outside=stairs.trim(pos,indices,add);
      // Use a common finite-difference normal across tile boundaries as well as
      // the high-resolution survey edge. Avoid a visible lighting grid between tiles.
      for(let p=0;p<pos.length;p+=3){const x=pos[p],z=pos[p+2],vx=(terrainHeight(x-1,z)-terrainHeight(x+1,z))*.5,vz=(terrainHeight(x,z-1)-terrainHeight(x,z+1))*.5,len=Math.hypot(vx,vz,1);normal.push(vx/len,1/len,vz/len);}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(outside);geo.computeBoundingSphere();
      const id=cj+'-'+ci,low=load(asset+'l-'+id+'.webp'),mat=material(T,low,grain),mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.name='Madison terrain '+id;
      const cell={id,mat,low,high:null,xA,xB,zA,zB};tiles.push(cell);scene.add(mesh);
      mesh.onBeforeRender=(renderer,s,camera)=>{if(camera.isPerspectiveCamera)update(camera);};
    }
    for(let j=0;j<data.rows;j++)for(let i=0;i<data.cols;i++)buildTile(i,j);
    const pavementMaterials={};
    for(const [key,color] of Object.entries({asphalt:0x686a66,carriageway:0x8b8983,bikeTrack:0x8b8983,cycle:0x797b74,concrete:0xb4aea0,brick:0xaa9b94,trail:0xa49171,paint:0xd8d5c5})){
      if(detail.pavementMaterials?.[key]){pavementMaterials[key]=detail.pavementMaterials[key];continue;}
      const mat=new T.MeshStandardMaterial({color,roughness:.94,polygonOffset:true,polygonOffsetFactor:key==='paint'?-3:-1,polygonOffsetUnits:key==='paint'?-4:-2});
      mat.onBeforeCompile=shader=>{
        shader.uniforms.grainMap={value:grain};
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 pavedXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\npavedXZ=position.xz;');
        const joint=key==='concrete'||key==='brick',strength=key==='trail'?'.33':'.11';
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D grainMap;varying vec2 pavedXZ;').replace('#include <color_fragment>',`#include <color_fragment>
          float detail=texture2D(grainMap,pavedXZ*${key==='trail'?'.64':'2.9'}).r;
          diffuseColor.rgb*=1.+(detail-.5)*${strength};
          ${joint?`vec2 p=pavedXZ*mat2(.997,.075,-.075,.997)/${key==='brick'?'vec2(.29,.18)':'vec2(2.15,2.70)'};
          ${key==='brick'?'p.x+=mod(floor(p.y),2.)*.5;':''}
          vec2 line=min(fract(p),1.-fract(p));vec2 aa=fwidth(p)*.62;
          float scale=clamp(1.-length(aa)*5.,0.,1.);
          vec2 ink=1.-smoothstep(.002-aa,.008+aa,line);
          diffuseColor.rgb*=1.-.17*max(ink.x,ink.y)*scale;`:''}`);
      };
      mat.customProgramCacheKey=()=>key;pavementMaterials[key]=mat;
    }
    function installPavement(c){
      const src=c.vector;if(!src)return [];
      const xx=deltaInts(src.x),zz=deltaInts(src.z),pos=[],norm=[],uv=[];
      function add(x,y,z){
        pos.push(x,y,z);uv.push((x*.997+z*.075)/2.15,(z*.997-x*.075)/2.35);
        const u=(terrainHeight(x-.45,z)-terrainHeight(x+.45,z))/.9,v=(terrainHeight(x,z-.45)-terrainHeight(x,z+.45))/.9,s=Math.hypot(u,1,v);
        norm.push(u/s,1/s,v/s);return pos.length/3-1;
      }
      for(let n=0;n<xx.length;n++){
        const x=c.xA+.01*xx[n],z=c.zA+.01*zz[n];add(x,terrainHeight(x,z)+.013,z);
      }
      // Border cells fan into the 2.5 m terrain vertices. Clip pavement to
      // those identical planes instead of drawing a chord above the pavement.
      function fitSeam(indices){
        if(c.xB<minX-8||c.xA>maxX+8||c.zB<minZ-8||c.zA>maxZ+8)return indices;
        const result=[];
        for(let n=0;n<indices.length;n+=3){
          const i=indices[n]*3,j=indices[n+1]*3,k=indices[n+2]*3;
          const x=(pos[i]+pos[j]+pos[k])/3,z=(pos[i+2]+pos[j+2]+pos[k+2])/3;
          const planes=seamFaces.get(lower(xs,x)+lower(zs,z)*nx);
          if(!planes){result.push(indices[n],indices[n+1],indices[n+2]);continue;}
          const tri=[[pos[i],pos[i+2]],[pos[j],pos[j+2]],[pos[k],pos[k+2]]];
          for(const face of planes){
            let ring=tri;
            for(let side=0;side<3&&ring.length;side++){
              const a=face[side],b=face[(side+1)%3];
              const distance=q=>(b[0]-a[0])*(q[1]-a[2])-(b[2]-a[2])*(q[0]-a[0]);
              const next=[];
              for(let j=0;j<ring.length;j++){
                const q=ring[j],r=ring[(j+1)%ring.length],v=distance(q),w=distance(r);
                if(v<=0)next.push(q);
                if((v<0&&w>0)||(v>0&&w<0)){const t=v/(v-w);next.push([q[0]+t*(r[0]-q[0]),q[1]+t*(r[1]-q[1])]);}
              }
              ring=next;
            }
            if(ring.length<3)continue;
            const vertices=ring.map(([x,z])=>add(x,terrainHeight(x,z)+.013,z));
            for(let j=1;j+1<vertices.length;j++)result.push(vertices[0],vertices[j],vertices[j+1]);
          }
        }
        return result;
      }
      const faces=Object.entries(src.faces).map(([kind,list])=>[kind,stairs.trim(pos,fitSeam(deltaInts(list)),add)]);
      const position=new T.Float32BufferAttribute(pos,3),normal=new T.Float32BufferAttribute(norm,3),texcoords=new T.Float32BufferAttribute(uv,2),meshes=[];
      for(const [kind,list] of faces){
        const geo=new T.BufferGeometry();geo.setAttribute('position',position);geo.setAttribute('normal',normal);geo.setAttribute('uv',texcoords);geo.setIndex(list);geo.computeBoundingSphere();
        const mesh=new T.Mesh(geo,pavementMaterials[kind]);mesh.renderOrder=kind==='paint'?2:1;mesh.receiveShadow=true;mesh.name='Madison '+kind+' '+c.id;
        if(kind==='paint')mesh.position.y=.022;scene.add(mesh);meshes.push(mesh);
      }
      return meshes;
    }
    const vectorTiles=new Map((data.paving||[]).map(v=>[v.j+'-'+v.i,v]));
    for(const c of tiles)c.vector=vectorTiles.get(c.id);
    let lastX=NaN,lastZ=NaN,lastY=NaN;
    function update(camera){
      const {x,y,z}=camera.position;if(Math.hypot(x-lastX,z-lastZ)<68&&Math.abs(y-lastY)<80)return;lastX=x;lastZ=z;lastY=y;
      for(const c of tiles){
        const dist=Math.hypot(x-clamp(x,c.xA,c.xB),z-clamp(z,c.zA,c.zB));
        if(!c.high&&dist<720){
          const tex=loader.load(asset+'g-'+c.id+'.webp',loaded=>{if(c.high===loaded)c.mat.map=loaded;else loaded.dispose();});
          tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;c.high=tex;
        }else if(c.high&&dist>1150){c.mat.map=c.low;c.high.dispose();c.high=null;}
        if(!c.meshes&&c.vector&&dist<510)c.meshes=installPavement(c);
        if(c.meshes)for(const mesh of c.meshes)mesh.visible=dist<680;
      }
    }
    const rowLengths=deltaInts(data.waterRows),breaks=deltaInts(data.waterCuts),rowStarts=[0];for(const n of rowLengths)rowStarts.push(rowStarts[rowStarts.length-1]+n);
    function isWater(x,z){
      const i=Math.floor((x-west)/(east-west)*data.ww),j=Math.floor((z-north)/(south-north)*data.wh);
      if(j<0||j>=data.wh||i<0||i>=data.ww)return false;
      for(let k=rowStarts[j];k<rowStarts[j+1];k+=2){if(i<breaks[k])return false;if(i<breaks[k+1])return true;}return false;
    }
    const bridgeFloor=buildBridges(T,scene,data.bridges||[],terrainHeight);
    function walkHeightAt(x,z,previousFloor){
      if(inDetail(x,z))return detail.walkHeightAt(x,z,previousFloor);
      return bridgeFloor(x,z,detail.walkOverride?.(x,z)??terrainHeight(x,z),previousFloor);
    }
    return {terrainHeight,walkHeightAt,isWater,bounds:data.bounds,update,pavingTriangles,porchHeight:stairs.porchHeight};
  };
})();

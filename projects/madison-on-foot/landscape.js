/* Offline scenery for the Bascom Hill walking study. Survey data uses X east, Z south (metres).
   Ground colour: 2022 USDA NAIP via Wisconsin DNR. Grass detail: Leafy Grass, Charlotte
   Baglioni / Poly Haven. Sky: Kloofendal 48d Partly Cloudy (Pure Sky), Poly Haven. Both CC0.
   Vegetation materials and their credits are listed in data/SOURCES.txt. */
(() => {
  "use strict";
  const asset = "assets/landscape/";
  const roadClasses = new Set(["primary", "secondary", "residential", "tertiary", "service"]);
  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function imageTexture(THREE, file, repeated, srgb = true) {
    const texture = new THREE.TextureLoader().load(asset + file);
    if (repeated) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  function canvasTexture(THREE, canvas) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }
  // Surfaces are partitioned against the exact two triangle planes in every 2.5 m DEM cell.
  // Decode the lightweight, self-contained geometry once; the same planes drive mesh and feet.
  function unpack(stream,delta=true) {
    const bytes=atob(stream), out=[];let value=0,shift=0,previous=0;
    for(let i=0;i<bytes.length;i++){
      const b=bytes.charCodeAt(i);value+=(b&127)*2**shift;
      if(b>=128){shift+=7;continue;}
      if(delta){previous+=(value&1)?-(value+1)/2:value/2;out.push(previous);}
      else out.push(value);
      value=shift=0;
    }
    return out;
  }
  window.createCampusSurfaceModel = function() {
    const raw=window.CAMPUS_SURFACES,{x0,z0,dx,dz,nx,nz}=raw;
    const values=Int16Array.from(unpack(raw.dem)), vx=unpack(raw.x),vz=unpack(raw.z);
    const faces=Object.fromEntries(Object.entries(raw.faces).map(([key,src])=>[key,Uint32Array.from(unpack(src))]));
    const omit=new Set(unpack(raw.omit));
    function terrainHeight(x,z) {
      const gx=Math.max(0,Math.min(nx-1.00000001,(x-x0)/dx)),gz=Math.max(0,Math.min(nz-1.00000001,(z-z0)/dz));
      const i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j,k=j*nx+i;
      if(u+v<=1)return (values[k]+u*(values[k+1]-values[k])+v*(values[k+nx]-values[k]))*.01;
      return (values[k+nx+1]+(1-u)*(values[k+nx]-values[k+nx+1])+(1-v)*(values[k+1]-values[k+nx+1]))*.01;
    }
    const positions=new Float32Array(vx.length*3);
    for(let i=0;i<vx.length;i++){
      const x=x0+vx[i]*.01,z=z0+vz[i]*.01;
      positions.set([x,terrainHeight(x,z),z],i*3);
    }
    const buckets=new Map(),key=(i,j)=>i+":"+j,cell=7;
    function addWalkable(ring,y,priority=0,below=null) {
      const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]), x1=Math.min(...xs),x2=Math.max(...xs),z1=Math.min(...zs),z2=Math.max(...zs);
      const slab={ring,y,priority,below,x1,x2,z1,z2};
      for(let j=Math.floor(z1/cell);j<=Math.floor(z2/cell);j++) for(let i=Math.floor(x1/cell);i<=Math.floor(x2/cell);i++){
        const k=key(i,j);if(!buckets.has(k)) buckets.set(k,[]);buckets.get(k).push(slab);
      }
    }
    function walkOverride(x,z,previousFloor) {
      let priority=-Infinity,top=null;
      for(const s of buckets.get(key(Math.floor(x/cell),Math.floor(z/cell)))||[]){
        if(s.below!=null&&!(previousFloor<s.below))continue;
        if(s.priority<priority||x<s.x1-1e-6||x>s.x2+1e-6||z<s.z1-1e-6||z>s.z2+1e-6)continue;
        let inside=false,boundary=false;
        for(let i=0,j=s.ring.length-1;i<s.ring.length;j=i++){
          const a=s.ring[i],b=s.ring[j],vx=b[0]-a[0],vz=b[1]-a[1],rx=x-a[0],rz=z-a[1],length=Math.hypot(vx,vz);
          // Include a tread edge from either approach. At a shared nosing the
          // top of the riser wins the equal-priority height comparison.
          if(length>1e-8&&Math.abs(vx*rz-vz*rx)<1e-6*length&&rx*vx+rz*vz>=-1e-6*length&&rx*vx+rz*vz<=length*length+1e-6*length){boundary=true;break;}
          if((a[1]>z)!==(b[1]>z)&&x<vx*(z-a[1])/vz+a[0])inside=!inside;
        }
        if(!inside&&!boundary)continue;
        const y=typeof s.y==='function'?s.y(x,z):s.y;
        if(Number.isFinite(y)&&(s.priority>priority||top===null||y>top)){priority=s.priority;top=y;}
      }
      return top;
    }
    const walkHeightAt=(x,z,previousFloor)=>walkOverride(x,z,previousFloor)??terrainHeight(x,z)+.013;
    const stairData=raw.stairs,sv=stairData.v.map(code=>unpack(code));
    const stairPositions=new Float32Array(sv[0].length*3);
    for(let i=0;i<sv[0].length;i++)stairPositions.set([x0+sv[0][i]*.001,sv[1][i]*.001,z0+sv[2][i]*.001],i*3);
    const stairs={positions:stairPositions};
    for(const group of ['concrete','stone','risers','cheeks','lips'])stairs[group]=Uint32Array.from(unpack(stairData[group]));
    // Register each actual triangle rather than an overlapping routing rectangle.
    // A shared stair/junction can contain different sloping landing planes.
    for(const indices of [stairs.concrete,stairs.stone])for(let k=0;k<indices.length;k+=3){
      const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3,p=stairPositions;
      const x=p[a],z=p[a+2],y=p[a+1],vx=p[b]-x,vz=p[b+2]-z,wx=p[c]-x,wz=p[c+2]-z,vy=p[b+1]-y,wy=p[c+1]-y;
      const den=vx*wz-vz*wx;if(Math.abs(den)<1e-8)continue;
      const sx=(vy*wz-wy*vz)/den,sz=(wy*vx-vy*wx)/den;
      addWalkable([[x,z],[p[b],p[b+2]],[p[c],p[c+2]]],vy===0&&wy===0?y:(X,Z)=>y+sx*(X-x)+sz*(Z-z));
    }
    // On a raised landing, rounding the tessellated concrete to millimetres
    // can leave the mathematical line between the two solids unsupported.
    // Its tolerance is below both meshes and never overrides an actual tread.
    for(const f of raw.flights){
      for(const [key,edge] of [['lowerJoin',f.sections[0]],['upperJoin',f.sections.at(-1)]]){
        if(!Number.isFinite(f[key]))continue;
        const [x,z,u,v]=edge,length=Math.hypot(u-x,v-z);
        if(length<.001)continue;
        const nx=(v-z)*.002/length,nz=(x-u)*.002/length;
        addWalkable([[x+nx,z+nz],[u+nx,v+nz],[u-nx,v-nz],[x-nx,z-nz]],f[key],-.5);
      }
    }
    for(const terrace of raw.terraces||[])addWalkable(terrace.ring,terrace.y,.25);
    return {x0,z0,dx,dz,nx,nz,values,flights:raw.flights,positions,faces,stairs,omit,terrainHeight,addWalkable,walkOverride,walkHeightAt};
  };
  function ground(THREE, scene, surface) {
    const photo = imageTexture(THREE, "campus-ground.webp", false);
    const grass = imageTexture(THREE, "grass-detail.webp", true, false);
    const {x0,z0,dx,dz,nx,nz,omit,positions,faces}=surface;
    const pos=[],uv=[],index=[];
    const [west,north,east,south]=window.CAMPUS.bounds;
    const left=Math.floor(west-160),right=Math.ceil(east+160);
    const top=Math.floor(north-160),bottom=Math.ceil(south+160);
    function vertex(x,y,z){pos.push(x,y,z);uv.push((x-left)/(right-left),1-(z-top)/(bottom-top));return pos.length/3-1;}
    for(let iz=0;iz<nz;iz++) for(let ix=0;ix<nx;ix++){
      const k=iz*nx+ix;vertex(x0+ix*dx,surface.values[k]*.01,z0+iz*dz);
      if(ix<nx-1&&iz<nz-1&&!omit.has(iz*(nx-1)+ix)) index.push(k,k+nx,k+1,k+1,k+nx,k+nx+1);
    }
    // Cells at a stair opening retain only the clipped, outside portion of the measured ground.
    const mapped=new Map();
    for(const id of faces.patch){
      if(!mapped.has(id))mapped.set(id,vertex(positions[id*3],positions[id*3+1],positions[id*3+2]));
      index.push(mapped.get(id));
    }
    // The expanded survey stitches directly onto every 2.5 m perimeter sample.
    // Retain the old short skirt only when the walk is opened without that survey.
    if(!window.MAIN_GROUND){
      const perimeter=[];
      for(let ix=0;ix<nx;ix++)perimeter.push(ix);
      for(let iz=1;iz<nz;iz++)perimeter.push(iz*nx+nx-1);
      for(let ix=nx-2;ix>=0;ix--)perimeter.push((nz-1)*nx+ix);
      for(let iz=nz-2;iz>0;iz--)perimeter.push(iz*nx);
      const outer=perimeter.map(id=>{
        const x=pos[id*3],z=pos[id*3+2];
        const extendX=(id%nx===0?-1:id%nx===nx-1?1:0)*150, extendZ=(id<nx?-1:id>=(nz-1)*nx?1:0)*150;
        return vertex(x+extendX,pos[id*3+1]-.04,z+extendZ);
      });
      for(let i=0;i<perimeter.length;i++){
        const j=(i+1)%perimeter.length;
        index.push(perimeter[i],perimeter[j],outer[i],perimeter[j],outer[j],outer[i]);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv,2)); geometry.setIndex(index);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({map: photo, roughness: .96, metalness: 0, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1});
    material.onBeforeCompile = shader => {
      shader.uniforms.grassDetail = {value:grass};
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 landscapeUV;")
        .replace("#include <begin_vertex>","#include <begin_vertex>\nlandscapeUV=position.xz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>","#include <common>\nuniform sampler2D grassDetail; varying vec2 landscapeUV;")
        .replace("#include <map_fragment>",`#include <map_fragment>
          float green=clamp((diffuseColor.a-.5)*2.,0.,1.);
          float blades=texture2D(grassDetail,landscapeUV*0.38).r;
          float meadow=texture2D(grassDetail,(landscapeUV*mat2(.78,-.63,.63,.78))*.091).r;
          float lawn=(0.21 + blades*1.34 + meadow*0.18)*(1.+.022*sin(landscapeUV.y*.87+landscapeUV.x*.22));
          vec2 slabCoord=(landscapeUV*mat2(.997,.075,-.075,.997))/vec2(2.3,2.8);
          vec2 seam=min(fract(slabCoord),1.-fract(slabCoord));
          vec2 aa=fwidth(slabCoord)*.70;
          vec2 grid=1.-smoothstep(.002-aa,.006+aa,seam);
          float joint=max(grid.x,grid.y)*clamp(1.-length(aa)*9.,0.,1.);
          float paving=.84+blades*.27-joint*.22;
          diffuseColor.rgb*=mix(paving,lawn,green); diffuseColor.a=1.;`);
    };
    window.CampusMaterials.groundShade(THREE,material,window.CAMPUS.bounds);
    const mesh=new THREE.Mesh(geometry,material); mesh.name="Surveyed terrain"; mesh.receiveShadow=true; scene.add(mesh);
  }
  function mallPavingTexture(THREE,name){
    const n=512,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d'),rng=seededRandom(19545+name.length*61);
    const color=(rgb,shift)=>`rgb(${rgb.map(k=>Math.round(k+shift)).join(',')})`;
    // The campus end is a flush civic plaza. Small warm unit pavers mark the
    // shared travel axis; cooler jointed slabs occupy its walks and edge strips.
    const specs={mall_axis:[[168,145,132],14,26],mall_edge:[[160,157,150],6,8],mall_walk:[[188,184,171],3,4],mall_cross:[[131,138,134],28,32]};
    if(name==='mall_ecm'){
      // Two measured panel widths per 12.12 m and a four-metre transverse repeat.
      // Each pink panel has its own narrow reddish-brown edging and is separated
      // from its neighbour by a pale concrete band.
      ctx.fillStyle='#bbb5a6';ctx.fillRect(0,0,n,n);
      for(const [u,v] of [[.035,.615],[.647,.965]]){
        ctx.fillStyle='#937c6e';ctx.fillRect(n*u,17,n*(v-u),n-52);
        ctx.fillStyle='#b7a396';ctx.fillRect(n*u+6,34,n*(v-u)-12,n-86);
        for(let j=0;j<29;j++)for(let k=0;k<55;k++){
          const x=n*u+6+(k+(j%2)*.5)*8;if(x+8>n*v-6)continue;
          const y=34+j*15;if(y+14>n-52)continue;
          ctx.fillStyle=color([178,157,145],(rng()-.5)*13);ctx.fillRect(x,y,7.7,14.6);
        }
      }
      return canvasTexture(THREE,canvas);
    }
    const [base,rows,cols]=specs[name],w=n/cols,h=n/rows;
    ctx.fillStyle=color(base,-18);ctx.fillRect(0,0,n,n);
    for(let j=0;j<rows;j++)for(let i=-1;i<=cols;i++){
      const offset=name==='mall_walk'?0:(j%2)*.5;
      let shade=(rng()-.5)*(name==='mall_cross'?81:name==='mall_axis'?18:9);
      if(name==='mall_axis'&&j===0)shade-=9;
      if(name==='mall_cross'&&rng()<.27)shade+=44;
      ctx.fillStyle=color(base,shade);const gap=name==='mall_cross'?1.0:name==='mall_walk'?.8:1.05;
      ctx.fillRect(Math.round((i+offset)*w)+gap,Math.round(j*h)+gap,w-gap,h-gap);
    }
    const pixels=ctx.getImageData(0,0,n,n),buf=pixels.data;
    for(let k=0;k<buf.length;k+=4){const speck=(rng()+rng()-1)*12;for(let c=0;c<3;c++)buf[k+c]+=speck;}
    ctx.putImageData(pixels,0,0);return canvasTexture(THREE,canvas);
  }
  function buffer() { return {pos:[], uv:[], indices:[]}; }
  function finishBuffer(THREE, scene, buf, mat, name) {
    if(!buf.indices.length) return;
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(buf.pos,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(buf.uv,2));
    g.setIndex(buf.indices); g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,mat); mesh.name=name; mesh.receiveShadow=true; scene.add(mesh);
    return mesh;
  }
  function sampling(points, gap) {
    const out=[];
    let total=0;
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i], dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<.02) continue;
      const count=Math.max(1,Math.ceil(length/gap));
      for(let j=0;j<count;j++) {
        out.push([a[0]+dx*j/count,a[1]+dz*j/count,total+length*j/count]);
      }
      total+=length;
    }
    if(out.length) out.push([...points[points.length-1],total]);
    return out;
  }
  function pave(THREE,scene,surface,heightAt,authoredSteps) {
    const {positions,faces}=surface, geomUV=new Float32Array(positions.length/3*2),mallUV=new Float32Array(geomUV.length),ecmUV=new Float32Array(geomUV.length),normals=new Float32Array(positions.length);
    for(let i=0;i<positions.length/3;i++){
      const x=positions[3*i],z=positions[3*i+2];
      geomUV[2*i]=(x*.997+z*.075)/2.15;geomUV[2*i+1]=(z*.997-x*.075)/2.35;
      mallUV[2*i]=(x+z*.018)/4.0;mallUV[2*i+1]=(z-x*.018)/3.8;
      ecmUV[2*i]=(x-402.76+(z-18.1)*.0201)/12.12;ecmUV[2*i+1]=(z-18.1)/4.0;
      const nx=(heightAt(x-.25,z)-heightAt(x+.25,z))*2,nz=(heightAt(x,z-.25)-heightAt(x,z+.25))*2,len=Math.hypot(nx,1,nz);
      normals.set([nx/len,1/len,nz/len],3*i);
    }
    const attrs={position:new THREE.BufferAttribute(positions,3),uv:new THREE.BufferAttribute(geomUV,2),normal:new THREE.BufferAttribute(normals,3)};
    // The 2.15 × 2.35 m base UV frame is shared with the outer ground tiles.
    const asphalt=imageTexture(THREE,"paving-asphalt.webp",true);
    const paving=imageTexture(THREE,"paving-sidewalk.webp",true);
    const roadwaySlabs=imageTexture(THREE,"paving-road-concrete.webp",true);
    roadwaySlabs.repeat.set(.46,.67);
    const trafficPaint=imageTexture(THREE,"paving-stripe.webp",true);
    trafficPaint.repeat.set(2,2);
    const mats={
      carriageway:new THREE.MeshStandardMaterial({map:roadwaySlabs,roughness:.96}),
      road:new THREE.MeshStandardMaterial({map:asphalt,roughness:.97}),
      foot:new THREE.MeshStandardMaterial({map:paving,roughness:.95}),
      apron:new THREE.MeshStandardMaterial({map:paving,color:0xdedbd5,roughness:.97}),
      bikeTrack:new THREE.MeshStandardMaterial({map:roadwaySlabs,color:0xfafbfa,roughness:.96}),
      bikePaint:new THREE.MeshStandardMaterial({map:trafficPaint,color:0xa0af9b,roughness:.93}),
      tactile:new THREE.MeshStandardMaterial({map:paving,color:0xa87459,roughness:.91}),
      cycle:new THREE.MeshStandardMaterial({map:asphalt,color:0xf5f7f6,roughness:.97}),
      parking:new THREE.MeshStandardMaterial({map:asphalt,color:0xf4f2ed,roughness:.97}),
      paint:new THREE.MeshStandardMaterial({map:trafficPaint,roughness:.88}),
      lane:new THREE.MeshStandardMaterial({map:trafficPaint,color:0xffca65,roughness:.88})
    };
    // Both surveys use the same materials, world-space grain scale and UV origin.
    surface.pavementMaterials={asphalt:mats.road,carriageway:mats.carriageway,concrete:mats.foot,cycle:mats.cycle,bikeTrack:mats.bikeTrack,paint:mats.paint};
    const lift={road:.013,carriageway:.013,foot:.013,apron:.018,cycle:.014,bikeTrack:.014,bikePaint:.029,tactile:.025,parking:.013,paint:.035,lane:.034};
    const groundGrain=imageTexture(THREE,"grass-detail.webp",true,false);
    mats.court_lawn=new THREE.MeshStandardMaterial({map:groundGrain,color:0x859953,roughness:.96});
    mats.court_beds=new THREE.MeshStandardMaterial({map:groundGrain,color:0x655441,roughness:1});
    lift.court_lawn=lift.court_beds=.013;
    const mallAttribute=new THREE.BufferAttribute(mallUV,2),ecmAttribute=new THREE.BufferAttribute(ecmUV,2);
    for(const name of ['mall_axis','mall_edge','mall_walk','mall_cross','mall_ecm']){
      mats[name]=new THREE.MeshStandardMaterial({map:mallPavingTexture(THREE,name),roughness:.91});lift[name]=.013;
    }
    for(const [name,mat] of Object.entries(mats)){
      if(!faces[name]?.length)continue;
      window.CampusMaterials.groundShade(THREE,mat,window.CAMPUS.bounds);
      const g=new THREE.BufferGeometry();
      for(const [attr,buf] of Object.entries(attrs))g.setAttribute(attr,buf);
      if(name.startsWith('mall_'))g.setAttribute('uv',name==='mall_ecm'?ecmAttribute:mallAttribute);
      g.setIndex(new THREE.BufferAttribute(faces[name],1));g.computeBoundingSphere();
      const m=new THREE.Mesh(g,mat);m.position.y=lift[name];m.name="Campus "+name;m.receiveShadow=true;scene.add(m);
    }
    const warnings=window.CAMPUS_SURFACES.warningPads||[];
    const studs=[];
    for(const [left,top,right,bottom] of warnings){
      const cols=Math.floor((right-left)/.055),rows=Math.floor((bottom-top)/.055);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const x=(left+right)/2+(i-(cols-1)/2)*.055,z=(top+bottom)/2+(j-(rows-1)/2)*.055;
        studs.push([x,heightAt(x,z)+.028,z]);
      }
    }
    if(studs.length){
      const domes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.008,.013,.006,8),
        new THREE.MeshStandardMaterial({color:0x986d54,roughness:.91}),studs.length);
      const matrix=new THREE.Matrix4();
      studs.forEach(([x,y,z],i)=>domes.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
      domes.receiveShadow=true;domes.name='Mills crossing warning surfaces';scene.add(domes);
    }
    const cheekSoil=buffer(),cheeks=buffer(),treads=buffer(),risers=buffer(),nosing=buffer(),stone=buffer(),granite=buffer(),rails=[],steel=[];
    function quad(buf,pts){
      const k=buf.pos.length/3;
      for(const [x,y,z] of pts){buf.pos.push(x,y,z);buf.uv.push((x*.997+z*.075)/2.15,(z*.997-x*.075+y*.35)/2.35);}
      buf.indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    const pt=(v,y)=>[v[0],y,v[1]],at=(record,side)=>side===1?[(record[0]+record[2])/2,(record[1]+record[3])/2]:record.slice(side,side+2);
    const up=new THREE.Vector3(0,1,0);
    function bar(a,b,radius,group=rails){
      const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),length=d.length();if(length<.005)return;
      group.push({p:A.add(B).multiplyScalar(.5),q:new THREE.Quaternion().setFromUnitVectors(up,d.normalize()),s:new THREE.Vector3(radius,length,radius)});
    }
    const stair=surface.stairs,sp=stair.positions,pointAt=i=>[sp[i*3],sp[i*3+1],sp[i*3+2]];
    for(const [indices,dest] of [[stair.concrete,treads],[stair.stone,stone],[stair.risers,risers],[stair.cheeks,cheeks]]){
      const mapped=new Map();
      for(const index of indices){
        if(!mapped.has(index)){
          const i=index*3,x=sp[i],y=sp[i+1],z=sp[i+2];mapped.set(index,dest.pos.length/3);
          dest.pos.push(x,y,z);dest.uv.push((x*.997+z*.075)/2.15,(z*.997-x*.075+y*.35)/2.35);
        }
        dest.indices.push(mapped.get(index));
      }
    }
    for(let i=0;i<stair.lips.length;i+=3){
      const a=pointAt(stair.lips[i]),b=pointAt(stair.lips[i+1]),c=pointAt(stair.lips[i+2]);
      const length=Math.hypot(b[0]-a[0],b[2]-a[2]);if(length<.004)continue;
      const altitude=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/length;
      const t=Math.min(.60,.027/Math.max(.001,altitude));
      const lift=p=>[p[0],p[1]+.0018,p[2]],inset=p=>lift(p.map((v,j)=>v+t*(c[j]-v)));
      quad(nosing,[lift(a),lift(b),inset(b),inset(a)]);
    }
    for(const f of surface.flights){
      const strip=f.sections;
      if(f.graingerRail){
        // Rails run straight above the seven nosings, with a horizontal grip
        // over the landing and posts grounded in the actual concrete.
        for(const side of [0,2]){
          const grip=(index,y)=>{
            const e=at(strip[index],side),m=at(strip[index],1);
            const t=.13/Math.hypot(m[0]-e[0],m[1]-e[1]);
            return [e[0]+(m[0]-e[0])*t,y,e[1]+(m[1]-e[1])*t];
          };
          const a=grip(1,f.levels[0]+.87),b=grip(7,f.upperJoin+.87),c=grip(8,f.upperJoin+.87);
          bar(a,b,.026,steel);bar(b,c,.026,steel);
          for(const p of [a,c])bar([p[0],surface.walkHeightAt(p[0],p[2])-.025,p[2]],p,.024,steel);
        }
      }
      for(const axis of f.railAxes||[]){
        // These handrails are mapped as their own OSM ways. Their ends follow the
        // landings rather than multiplying a pair of rails on each routing line.
        const [a,b]=axis,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(!L)continue;
        const along=q=>((q[0]-a[0])*dx+(q[1]-a[1])*dz)/L;
        const boundaries=strip.map(rec=>along(at(rec,1)));
        const strokes=[0,...boundaries.filter(k=>k>.01&&k<L-.01),L].sort((a,b)=>a-b);
        let previous=null,lastPost=-2;
        for(let j=0;j<strokes.length;j++){
          const k=strokes[j],x=a[0]+dx*k/L,z=a[1]+dz*k/L;
          const floor=surface.walkHeightAt(x,z),prev=surface.walkHeightAt(x-.045*dx/L,z-.045*dz/L),next=surface.walkHeightAt(x+.045*dx/L,z+.045*dz/L);
          const y=(prev+next)/2+.9;
          const now=[x,y,z];if(previous)bar(previous,now,.032);
          if(j===0||j===strokes.length-1||k-lastPost>=1.28){bar([x,floor-.02,z],now,.026);lastPost=k;}
          previous=now;
        }
      }
      for(const side of f.rails){
        let previous=null,lastPost=0,travel=0;
        for(let i=0;i<strip.length;i++){
          const record=strip[i],e=at(record,side),center=at(record,1);
          const wx=center[0]-e[0],wz=center[1]-e[1],w=Math.hypot(wx,wz)||1;
          const x=e[0]+wx/w*.105,z=e[1]+wz/w*.105;
          const sample=at(strip[i+1]||strip[i-1],1);
          const length=Math.hypot(sample[0]-center[0],sample[1]-center[1])||1,ux=(sample[0]-center[0])*.045/length,uz=(sample[1]-center[1])*.045/length;
          const y=(surface.walkHeightAt(x+ux,z+uz)+surface.walkHeightAt(x-ux,z-uz))/2+.90;
          const now=[x,y,z];
          if(previous){bar(previous,now,.027);travel+=Math.hypot(x-previous[0],z-previous[2]);}
          if(!previous||travel-lastPost>=1.10||i===strip.length-1){
            const floor=surface.walkHeightAt(x,z);bar([x,floor-.025,z],now,.023);lastPost=travel;
          }
          previous=now;
        }
      }
    }
    // The south edge of Van Vleck's court is a retaining wall. The adjacent
    // hillside keeps its measured profile below the paved upper level.
    const court=buffer(),retaining=buffer();
    for(const {ring,y} of window.CAMPUS_SURFACES.terraces||[]){
      const k=court.pos.length/3;
      for(const [x,z] of ring){court.pos.push(x,y,z);court.uv.push(x/2.15,z/2.35);}
      for(const tri of THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[]))court.indices.push(k+tri[0],k+tri[2],k+tri[1]);
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        // Horizontal edges along the existing north pavement and along the
        // western podium share their landing rather than needing a free wall.
        if(length<.01||Math.abs(a[0]+47.75)+Math.abs(b[0]+47.75)<.03)continue;
        const n=Math.max(1,Math.ceil(length/1.1));
        const sample=j=>[a[0]+j/n*(b[0]-a[0]),a[1]+j/n*(b[1]-a[1])];
        for(let j=0;j<n;j++){
          const u=sample(j),v=sample(j+1),hu=heightAt(...u),hv=heightAt(...v);
          if(Math.max(Math.abs(y-hu),Math.abs(y-hv))<.035)continue;
          quad(retaining,[pt(u,Math.min(hu,y)-.06),pt(v,Math.min(hv,y)-.06),pt(v,y),pt(u,y)]);
        }
      }
    }
    for(const bed of window.CAMPUS_SURFACES.planters||[]){
      const {ring,inner,top}=bed;
      if(bed.solidGranite){
        quad(granite,ring.map(q=>pt(q,top)));
        for(let i=0;i<ring.length;i++){
          const a=ring[i],b=ring[(i+1)%ring.length];
          quad(granite,[pt(a,heightAt(...a)-.5),pt(b,heightAt(...b)-.5),pt(b,top),pt(a,top)]);
        }
        continue;
      }
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length,a=ring[i],b=ring[j],c=inner[j],d=inner[i];
        quad(cheeks,[pt(a,heightAt(...a)-.48),pt(b,heightAt(...b)-.48),pt(b,top),pt(a,top)]);
        quad(stone,[pt(a,top),pt(b,top),pt(c,top),pt(d,top)]);
        quad(cheeks,[pt(c,top-.095),pt(d,top-.095),pt(d,top),pt(c,top)]);
      }
      // This particular island is a four-cornered, tapered bed between the flights.
      if(inner.length===4)quad(cheekSoil,inner.map(q=>pt(q,top-.095)));
    }
    for(const s of authoredSteps||[])surface.addWalkable(s.ring,s.y,s.priority??1);
    const finish=(buf,props,name)=>{
      const m=finishBuffer(THREE,scene,buf,new THREE.MeshStandardMaterial({roughness:.91,side:THREE.DoubleSide,...props}),name);
      if(m)m.castShadow=true;
    };
    const hedge=buffer(),hedgeLeaf=imageTexture(THREE,"grass-detail.webp",true,false);
    for(const ring of window.CAMPUS_SURFACES.courtHedges||[]){
      const base=ring.map(q=>pt(q,heightAt(...q)));
      const tops=base.map(([x,y,z])=>[x,y+.56+.025*Math.sin(x*1.7+z*.45),z]);
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        quad(hedge,[base[i],base[j],tops[j],tops[i]]);
      }
      const offset=hedge.pos.length/3;
      for(const [x,y,z] of tops){hedge.pos.push(x,y,z);hedge.uv.push(x/1.3,z/1.3);}
      for(const t of THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[]))
        hedge.indices.push(offset+t[2],offset+t[1],offset+t[0]);
    }
    finish(hedge,{map:hedgeLeaf,color:0x4f6c43},"Grainger south court hedges");
    finish(granite,{map:paving,color:0x796050},"Grainger Hall granite stair dividers");
    instanceGroup(THREE,scene,new THREE.CylinderGeometry(1,1,1,10),
      new THREE.MeshStandardMaterial({color:0xc1c3bd,metalness:.48,roughness:.34}),steel,"Grainger Hall stainless handrails",true,true);
    finish(court,{map:paving,color:0xbfbcb0},"Van Vleck upper court");
    finish(retaining,{map:paving,color:0xb7b2a4},"Van Vleck court retaining wall");
    finish(cheekSoil,{color:0x504733},"Mosse terrace planting bed");
    finish(treads,{map:paving},"Cast concrete stair treads and landings");
    finish(stone,{map:paving,color:0xc8beb0},"Stone stair landings");
    finish(risers,{map:paving,color:0xf0eeea},"Vertical stair risers");
    finish(nosing,{color:0xc5bfae},"Worn tread nosings");
    finish(cheeks,{map:paving,color:0xf3f2ec},"Grounded stair cheeks");
    instanceGroup(THREE,scene,new THREE.CylinderGeometry(1,1,1,8),
      new THREE.MeshStandardMaterial({color:0x515652,metalness:.52,roughness:.47}),rails,"Mapped stair handrails",true,true);
  }
  function instanceGroup(THREE,scene,geometry,material,items,name,cast=false,receive=false) {
    if(!items.length) return;
    const mesh=new THREE.InstancedMesh(geometry,material,items.length), tmp=new THREE.Object3D();
    for(let i=0;i<items.length;i++) {
      const a=items[i];
      tmp.position.copy(a.p); tmp.quaternion.copy(a.q); tmp.scale.copy(a.s); tmp.updateMatrix();
      mesh.setMatrixAt(i,tmp.matrix);
      if(a.color) mesh.setColorAt(i,a.color);
    }
    mesh.name=name; mesh.castShadow=cast; mesh.receiveShadow=receive; mesh.computeBoundingSphere(); scene.add(mesh);
  }
  function turf(THREE,scene,data,heightAt) {
    // Closely trimmed blades give the photographic ground texture a little parallax at walking height.
    // Sample the actual lawn polygons. Leave a margin beside paved paths even where datasets overlap.
    const rng=seededRandom(81537), pos=[],color=[], indices=[];
    for(let j=0;j<6;j++) {
      const a=rng()*Math.PI*2, side=rng()*Math.PI*2, radius=rng()*.072;
      const x=Math.cos(a)*radius,z=Math.sin(a)*radius,w=.008+rng()*.006,h=.045+rng()*.058;
      const dx=Math.cos(side)*w,dz=Math.sin(side)*w,off=.012+rng()*.018,k=pos.length/3;
      pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+Math.cos(a)*off,h,z+Math.sin(a)*off);
      color.push(.16,.21,.07,.19,.23,.084,.27,.33,.126);
      indices.push(k,k+1,k+2);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(color,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    const bins=new Map(), binKey=(x,z)=>Math.floor(x/12)+":"+Math.floor(z/12);
    for(const p of data.paths) for(let i=1;i<p.points.length;i++) {
      const a=p.points[i-1],b=p.points[i],width=p.width/2+.13;
      if(Math.min(a[0],b[0])>254 || Math.max(a[0],b[0])< -211 || Math.min(a[1],b[1])>177 || Math.max(a[1],b[1])< -103) continue;
      for(let ix=Math.floor((Math.min(a[0],b[0])-width)/12);ix<=Math.floor((Math.max(a[0],b[0])+width)/12);ix++)
        for(let iz=Math.floor((Math.min(a[1],b[1])-width)/12);iz<=Math.floor((Math.max(a[1],b[1])+width)/12);iz++){
          const k=ix+":"+iz;if(!bins.has(k)) bins.set(k,[]); bins.get(k).push([a,b,width]);
        }
    }
    function pavement(x,z) {
      for(const [a,b,w] of bins.get(binKey(x,z))||[]) {
        const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;
        const t=l2?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)):0;
        if((x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2<w*w)return true;
      }
      return false;
    }
    const patches=[];
    for(const area of data.areas) {
      if(area.kind!=="grass") continue;
      const ring=area.ring.map(p=>new THREE.Vector2(...p));
      for(const [ia,ib,ic] of THREE.ShapeUtils.triangulateShape(ring,[])) {
        const a=ring[ia],b=ring[ib],c=ring[ic];
        const size=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*.5;
        const count=Math.min(3400,Math.round(size*1.22));
        for(let j=0;j<count;j++) {
          const u=Math.sqrt(rng()),v=rng(),x=(1-u)*a.x+u*((1-v)*b.x+v*c.x),z=(1-u)*a.y+u*((1-v)*b.y+v*c.y);
          if(x< -205||x>249||z< -99||z>172||pavement(x,z)) continue;
          patches.push([x,heightAt(x,z)-.028,z,.62+rng()*.90,rng()*Math.PI*2]);
        }
      }
    }
    if(!patches.length)return;
    const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true});
    // Individual blades are subpixel at a distance. Keep only nearby grass cells
    // active; the surveyed, textured lawn still covers the entire campus.
    const cells=new Map(),cellWidth=22,o=new THREE.Object3D();
    for(const patch of patches){
      const ix=Math.floor(patch[0]/cellWidth),iz=Math.floor(patch[2]/cellWidth),key=ix+','+iz;
      if(!cells.has(key))cells.set(key,{x:(ix+.5)*cellWidth,z:(iz+.5)*cellWidth,patches:[]});
      cells.get(key).patches.push(patch);
    }
    for(const cell of cells.values()){
      const mesh=new THREE.InstancedMesh(geo,mat,cell.patches.length);
      cell.patches.forEach(([x,y,z,size,angle],i)=>{
        o.position.set(x,y,z);o.scale.setScalar(size);o.rotation.y=angle;o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      });
      mesh.name="Bascom lawn blades";mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
      cell.mesh=mesh;delete cell.patches;
    }
    scene.userData.updateLawn=camera=>{
      for(const cell of cells.values())cell.mesh.visible=(camera.position.x-cell.x)**2+(camera.position.z-cell.z)**2<48**2;
    };
  }
  function furniture(THREE,scene,data,heightAt,route) {
    const samples=sampling(route||[],2);
    const poles=[], globes=[], caps=[], benches=[];
    const v=(x,y,z)=>new THREE.Vector3(x,y,z), identity=new THREE.Quaternion();
    let next=22, placed=0;
    for(let i=1;i<samples.length-1;i++) {
      const p=samples[i]; if(p[2]<next) continue;
      next+=35; const a=samples[i-1], b=samples[i+1], dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
      const sign=placed%2?-1:1;
      const x=p[0]-dz/len*2.70*sign,z=p[1]+dx/len*2.70*sign,h=heightAt(x,z);
      const isInside=(point,ring)=>{
        let inside=false;
        for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
          const [ax,az]=ring[i],[bx,bz]=ring[j];
          if((az>point[1])!==(bz>point[1]) && point[0]<(bx-ax)*(point[1]-az)/(bz-az)+ax) inside=!inside;
        }return inside;
      };
      if((data.buildings||[]).some(a=>isInside([x,z],a.ring))) continue;
      poles.push({p:v(x,h+1.86,z),s:v(.067,3.72,.067),q:identity});
      poles.push({p:v(x,h+.31,z),s:v(.13,.62,.13),q:identity});
      caps.push({p:v(x,h+3.77,z),s:v(.19,.105,.19),q:identity});
      globes.push({p:v(x,h+4,z),s:v(.16,.25,.16),q:identity});
      caps.push({p:v(x,h+4.26,z),s:v(.197,.095,.197),q:identity});
      placed++;
    }
    const segments=[];
    for(const path of data.paths) {
      if(path.kind!=="footway" && path.kind!=="pedestrian") continue;
      for(let i=1;i<path.points.length;i++) segments.push([path.points[i-1],path.points[i]]);
    }
    // OSM maps the custom seat walls as ways following the actual shapes. The
    // 2024 county orthophoto and the two 2025 entrance panoramas confirm them.
    const seats=window.CAMPUS_PLANTING?.seatWalls||[];
    const masonry=[],timber=[];
    function addRibbon(points,width,low,high,output) {
      const loop=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1];
      const ring=loop?points.slice(0,-1):points;
      const normal=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [-dz/l,dx/l];};
      const sides=ring.map((p,i)=>{
        const prev=i?ring[i-1]:(loop?ring.at(-1):p),next=i+1<ring.length?ring[i+1]:(loop?ring[0]:p);
        const a=normal(prev,p),b=normal(p,next),nx=a[0]+b[0],nz=a[1]+b[1],len=Math.hypot(nx,nz)||1;
        const extent=width*.5/Math.max(.68,((nx*b[0]+nz*b[1])||(nx*a[0]+nz*a[1]))/len);
        const nxw=nx*extent/len,nzw=nz*extent/len,y=heightAt(...p);
        return [[p[0]-nxw,y+low,p[1]-nzw],[p[0]+nxw,y+low,p[1]+nzw],
          [p[0]+nxw,y+high,p[1]+nzw],[p[0]-nxw,y+high,p[1]-nzw]];
      });
      const face=(a,b,c,d)=>output.push(...a,...b,...c,...a,...c,...d);
      for(let i=0;i<(loop?ring.length:ring.length-1);i++){
        const a=sides[i],b=sides[(i+1)%sides.length];
        for(let j=1;j<4;j++)face(a[j],b[j],b[(j+1)%4],a[(j+1)%4]);
      }
      if(!loop){face(...sides[0]);face(...sides.at(-1).slice().reverse());}
    }
    for(const s of seats){
      const wood=s.material==='wood',terraced=s.points[0][0]>387&&s.points[0][0]<427;
      const top=terraced && !s.high ? .69 : .43;
      addRibbon(s.points,wood ? .44 : .50,-.04,top-.09,masonry);
      addRibbon(s.points,wood ? .55 : .57,top-.09,top,wood?timber:masonry);
    }
    function addSeatMesh(positions,color,name) {
      if(!positions.length)return;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.88,side:THREE.DoubleSide}));
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=name;scene.add(mesh);
    }
    addSeatMesh(masonry,0xb9ad9c,'State Street cast-stone terrace seating');
    addSeatMesh(timber,0x86684e,'Library Mall wood seat caps');
    for(const fixture of data.fixtures||[]) {
      if(fixture.kind!=="bench") continue;
      const [x,z]=fixture.point;
      // The entrance nodes are small backless sculptural seats in the same
      // planter clusters. They should not instantiate a second row of park benches.
      if((x>286&&x<293&&z>-8&&z<13)||(x>524&&x<528&&z>2&&z<7))continue;
      const h=heightAt(x,z); let nearest=Infinity,dx=1,dz=0,side=1;
      for(const [a,b] of segments) {
        const sx=b[0]-a[0],sz=b[1]-a[1],l2=sx*sx+sz*sz;
        if(l2<.02) continue;
        const t=Math.max(0,Math.min(1,((x-a[0])*sx+(z-a[1])*sz)/l2));
        const ox=x-a[0]-sx*t,oz=z-a[1]-sz*t,dd=ox*ox+oz*oz;
        if(dd<nearest) {nearest=dd;dx=sx/Math.sqrt(l2);dz=sz/Math.sqrt(l2);side=dx*oz-dz*ox>=0?1:-1;}
      }
      const q=new THREE.Quaternion().setFromAxisAngle(v(0,1,0),Math.atan2(-dz,dx));
      const slat=(offset,y,size)=>benches.push({p:v(x-dz*offset,h+y,z+dx*offset),q,s:v(1.70,size[0],size[1])});
      for(let j=0;j<5;j++) slat((j-2)*.09,.47,[.048,.078]);
      for(let j=0;j<3;j++) slat(side*(.21+.022*j),.66+j*.105,[.086,.04]);
      for(const end of [-.62,.62]) {
        poles.push({p:v(x+dx*end,h+.24,z+dz*end),s:v(.049,.48,.049),q:identity});
        poles.push({p:v(x+dx*end-dz*.22*side,h+.48,z+dz*end+dx*.22*side),s:v(.028,.9,.028),q:identity});
      }
    }
    const metal=new THREE.MeshStandardMaterial({color:0x323933,roughness:.69,metalness:.24});
    instanceGroup(THREE,scene,new THREE.CylinderGeometry(.78,1,1,8),metal,poles,"Campus lamp posts",true);
    instanceGroup(THREE,scene,new THREE.SphereGeometry(1,10,7),new THREE.MeshStandardMaterial({color:0xdcdac4,roughness:.52}),globes,"Acorn luminaires");
    instanceGroup(THREE,scene,new THREE.ConeGeometry(1,1,10),metal,caps,"Lantern caps",true);
    instanceGroup(THREE,scene,new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x886b4c,roughness:.92}),benches,"Wooden benches",true);
  }
  window.makeCampusLandscape = ({THREE,scene,data,heightAt,route,surface,authoredSteps}) => {
    const sky=imageTexture(THREE,"sky.webp",false);
    sky.mapping=THREE.EquirectangularReflectionMapping;
    scene.background=sky;
    ground(THREE,scene,surface);
    pave(THREE,scene,surface,heightAt,authoredSteps);
    turf(THREE,scene,data,heightAt);
    window.CampusVegetation.build({THREE,scene,data,heightAt});
    furniture(THREE,scene,data,heightAt,route||data.route);
  };
})();

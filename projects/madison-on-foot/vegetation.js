/* The planting survey uses local metres, x east and z south.
   Crown forms are visual approximations. OSM species are used where available. */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const asset = "assets/landscape/";
  const trunkBins = new Map();
  const trunkKey=(x,z)=>Math.floor(x/8)+","+Math.floor(z/8);
  function randomFrom(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function clamp(x, low, high) { return Math.min(high, Math.max(low, x)); }

  function sprayGeometry(T) {
    // A folded, slightly dished spray reads differently from the front and the side.
    const g = new T.BufferGeometry();
    const positions = [-.5,0,-.05, 0,0,0, .5,0,-.05, -.5,1,-.12, 0,1,.12, .5,1,-.12];
    const uvs=[0,0, .5,0, 1,0, 0,1, .5,1, 1,1];
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
    g.setIndex([0,1,3,1,4,3,1,2,4,2,5,4]);g.computeVertexNormals();
    return g;
  }
  function instantiate(T, scene, geometry, material, entries, name, shade=true) {
    if (!entries.length) return;
    const mesh = new T.InstancedMesh(geometry,material,entries.length);
    for (let i=0;i<entries.length;i++) {
      mesh.setMatrixAt(i,entries[i][0]); mesh.setColorAt(i,entries[i][1]);
    }
    mesh.name=name; mesh.castShadow=shade; mesh.receiveShadow=shade;
    mesh.computeBoundingSphere(); scene.add(mesh);return mesh;
  }
  function installBatches(T,scene,woody,leaf,barkFiles,leafMaterial) {
    const width=76,batches=new Map(),visibility=[];
    function append(entry,key,limit,cell=-1) {
      const e=entry[0].elements, tx=Math.floor(e[12]/width),tz=Math.floor(e[14]/width);
      const tag=[tx,tz,key,limit].join(':');
      if(!batches.has(tag))batches.set(tag,{tx,tz,key,limit,entries:[],cells:[]});
      const b=batches.get(tag);b.entries.push(entry);
      if(cell>=0)b.cells.push(cell);
    }
    for(let bark=0;bark<woody.length;bark++)
      for(const entry of woody[bark])append(entry,bark,entry[2]?88:280);
    for(let cell=0;cell<leaf.length;cell++)
      for(const entry of leaf[cell])append(entry,3,entry[2]?144:440,cell);
    const material=barkFiles.map(file=>{
      const tex=new T.TextureLoader().load(asset+file);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      tex.wrapS=T.RepeatWrapping;return new T.MeshStandardMaterial({map:tex,roughness:.99});
    });
    const mapCell=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float sprayTile;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv=(vMapUv+vec2(mod(sprayTile,4.),3.-floor(sprayTile/4.)))*.25;\n#endif');
    };
    leafMaterial.onBeforeCompile=mapCell;
    const leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafMaterial.map,alphaTest:.28,side:T.DoubleSide});
    leafDepth.onBeforeCompile=mapCell;
    const leafGeo=sprayGeometry(T),branchGeo=new T.CylinderGeometry(.73,1,1,7,1,true);
    for(const batch of batches.values()){
      const {key,entries,tx,tz,limit}=batch,leaves=key===3;
      const geo=leaves?leafGeo.clone():branchGeo;
      if(leaves)geo.setAttribute('sprayTile',new T.InstancedBufferAttribute(new Float32Array(batch.cells),1));
      const name=(leaves?'Foliage sprays ':'Campus bark ')+tx+','+tz;
      const mesh=instantiate(T,scene,geo,leaves?leafMaterial:material[key],entries,name);
      if(leaves)mesh.customDepthMaterial=leafDepth;
      visibility.push({mesh,cx:(tx+.5)*width,cz:(tz+.5)*width,range2:limit*limit});
    }
    let lastX=Infinity,lastZ=Infinity;
    const prev=scene.onBeforeRender;
    scene.onBeforeRender=function(renderer,sceneArg,camera,...rest){
      prev?.call(this,renderer,sceneArg,camera,...rest);
      const {x,z}=camera.position;
      if((x-lastX)**2+(z-lastZ)**2<4)return;
      for(const cell of visibility){
        const dx=Math.max(0,Math.abs(x-cell.cx)-width/2),
              dz=Math.max(0,Math.abs(z-cell.cz)-width/2);
        cell.mesh.visible=dx*dx+dz*dz<cell.range2;
      }
      lastX=x;lastZ=z;
    };
  }
  function makePit(T, scene, sites, heightAt) {
    const pos=[],col=[];
    function vertex(x,z,tint,offset=.025){ pos.push(x,heightAt(x,z)+offset,z); col.push(tint.r,tint.g,tint.b); }
    const dirt=new T.Color(0x675a46), sandstone=new T.Color(0x96917e),iron=new T.Color(0x666862),slot=new T.Color(0x393a35);
    function flat(x,z,X,Z,color,offset){
      for(const [a,b] of [[x,z],[x,Z],[X,z],[X,z],[x,Z],[X,Z]])vertex(a,b,color,offset);
    }
    // Paved courtyards can have genuine boulevard trees; define a small open tree well.
    for(const [x,z,r,kind] of sites) {
      if(kind===2) {
        // Flush rectangular iron grates in the city's inventoried street-tree wells.
        flat(x-r,z-r,x+r,z+r,iron,.035);
        for(let i=-3;i<=3;i++){
          const a=i*r*.25;
          flat(x+a-.017,z-r*.87,x+a+.017,z+r*.87,slot,.040);
          flat(x-r*.87,z+a-.017,x+r*.87,z+a+.017,slot,.041);
        }
        flat(x-.17,z-.17,x+.17,z+.17,dirt,.045);
        continue;
      }
      for (let i=0;i<12;i++) {
        const a=TAU*i/12,b=TAU*(i+1)/12;
        const edge=(angle,radius)=>[x+Math.cos(angle)*radius,z+Math.sin(angle)*radius];
        const A=edge(a,r),B=edge(b,r),C=edge(a,r+.085),D=edge(b,r+.085);
        vertex(x,z,dirt); vertex(...B,dirt);vertex(...A,dirt);
        vertex(...A,sandstone);vertex(...B,sandstone);vertex(...D,sandstone);
        vertex(...A,sandstone);vertex(...D,sandstone);vertex(...C,sandstone);
      }
    }
    if(!pos.length)return;
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    const obj=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    obj.receiveShadow=true;obj.name="Tree wells in the paved courts";scene.add(obj);
  }
  function makeShade(T,scene,sites,heightAt) {
    const cv=document.createElement("canvas");cv.width=cv.height=96;const ctx=cv.getContext("2d");
    const gradient=ctx.createRadialGradient(48,48,1,48,48,47);
    gradient.addColorStop(0,"rgba(39,44,29,.42)");gradient.addColorStop(.46,"rgba(39,45,30,.22)");gradient.addColorStop(1,"rgba(39,45,30,0)");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
    const pos=[],uv=[],indices=[];
    for(const [x,z,r,h] of sites){
      const sx=x-h*.11,sz=z-h*.075,start=pos.length/3;
      for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
        const a=sx+(i/4-.5)*r*2.28,b=sz+(j/4-.5)*r*2;
        pos.push(a,heightAt(a,b)+.118,b);uv.push(i/4,j/4);
        const k=start+j*5+i;if(i<4&&j<4)indices.push(k,k+5,k+1,k+1,k+5,k+6);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    mesh.name="Soft canopy shade";mesh.renderOrder=1;scene.add(mesh);
  }
  function plantedBeds(T,scene,survey,heightAt,spray) {
    const ground=[],colors=[],soil=new T.Color(0x635845);
    for(const {id,points,raised} of survey.beds||[]){
      const random=randomFrom(id),contour=points.map(([x,z])=>new T.Vector2(x,z));
      const triangles=T.ShapeUtils.triangulateShape(contour,[]),lift=raised ? .22 : .08;
      for(const tri of triangles){
        const [a,b,c]=tri.map(i=>contour[i]),area=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))*.5;
        for(const p of [c,b,a]){
          ground.push(p.x,heightAt(p.x,p.y)+lift,p.y);
          colors.push(soil.r,soil.g,soil.b);
        }
        // Low planting under the mapped stems, confined to actual planter outlines.
        const patches=Math.floor(area*(raised ? .53 : 1.2)+random());
        for(let i=0;i<patches;i++){
          const u=Math.sqrt(random()),v=random(),x=(1-u)*a.x+u*(1-v)*b.x+u*v*c.x,z=(1-u)*a.y+u*(1-v)*b.y+u*v*c.y;
          const floor=heightAt(x,z)+lift,spread=.28+random()*.32,height=.15+random()*.23;
          const tint=new T.Color().setRGB(.60+random()*.13,.69+random()*.13,.59+random()*.1);
          const heading=random()*TAU;
          for(let n=0;n<2;n++)spray(new T.Vector3(x,floor,z),spread,height,heading+n*1.67,.40,.20-random()*.4,12+(i%2),tint,true);
        }
      }
    }
    if(!ground.length)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(ground,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.receiveShadow=true;mesh.name="State Street planting beds";scene.add(mesh);
  }
  function build({THREE:T,scene,data,heightAt}) {
    const survey=window.CAMPUS_PLANTING;
    if(!survey)return;
    trunkBins.clear();
    const up=new T.Vector3(0,1,0), vec=(x,y,z)=>new T.Vector3(x,y,z),tmp=new T.Object3D();
    const woody=[[],[],[]], leaf=Array.from({length:16},()=>[]),pits=[],shadows=[];
    const atlas=new T.TextureLoader().load(asset+"leaf-sprays.webp",()=>{scene.userData.foliageReady=true;});
    atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
    const barkFiles=["bark-brown-02.webp","bark-willow.webp","bark-platanus.webp"];
    const leafMaterial=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,alphaTest:.28});
    leafMaterial.forceSinglePass=true;
    // Sun from the southwest lights the south/east edge of each crown in the walking scene.
    const leafTint=(rnd,warm,amount)=>new T.Color().setRGB(
      (.92+warm*.15)*amount, (.94+rnd()*.10)*amount, (.86+(1-warm)*.19)*amount);
    function limb(a,b,r,bark,color) {
      const d=b.clone().sub(a);const length=d.length();if(length<.02)return;
      tmp.position.copy(a).lerp(b,.5);tmp.quaternion.setFromUnitVectors(up,d.multiplyScalar(1/length));
      tmp.scale.set(r,length,r);tmp.updateMatrix();woody[bark].push([tmp.matrix.clone(),color,r<.145]);
    }
    function spray(p,width,height,yaw,tilt,roll,cell,tint,fine=false) {
      tmp.position.copy(p);tmp.rotation.order="YXZ";tmp.rotation.set(tilt,yaw,roll,"YXZ");
      tmp.scale.set(width,height,width*.75);tmp.updateMatrix();leaf[cell].push([tmp.matrix.clone(),tint,fine]);
    }
    const nearRoute=(x,z) => data.route.some(p=>(p[0]-x)**2+(p[1]-z)**2<132**2);
    const crownForms={
      // [maximum crown radius / height, first major fork / height, leaf cluster scale, density].
      locust:[.33,.44,.83,.95], coffee:[.30,.46,.83,.87], ginkgo:[.23,.41,.88,.89],
      elm:[.34,.46,.94,.95], linden:[.36,.35,1.11,1.1], ash:[.38,.41,1.02,1.02],
      maple:[.35,.35,1.05,1], flower:[.34,.29,.99,1.08], bed:[.32,.24,1.03,1.05],
      avenue:[.31,.43,.99,1.02], understory:[.43,.12,1.14,1.18]
    };
    for(const [x,z,measured,kind,seed,pit,wall,profile,diameter] of survey.trees) {
      if(window.roadContainsTrunk(x,z))continue;
      const rnd=randomFrom(seed),between=(lo,hi)=>lo+(hi-lo)*rnd(), floor=heightAt(x,z);
      const close=nearRoute(x,z),form=kind;
      let h=measured>2?measured:between(9,17);
      if(form===4&&!measured)h=between(4.8,8.5);
      if(form===5&&!measured)h=between(4.8,9);
      const habit=crownForms[profile];
      if(profile==='understory')h=measured;
      h=clamp(h,profile==='understory'?1.0:2.6,32);
      const crownRatio=habit?.[0]??[.38,.31,.37,.20,.43,.27][form];
      const r=Math.max(.8, Math.min(h*crownRatio*between(.88,1.12),wall*1.06));
      // City trunk diameters are inches at breast height. The lower bole flares separately.
      const radius=diameter?diameter*.0254/2:clamp(h*between(.017,.025),habit ? .045 : .095,.72);
      const fork=(habit?.[1]??[.35,.41,.46,.4,.23,.19][form])*h;
      const base=vec(x,floor-.08,z);
      const leanX=between(-.033,.033)*h,leanZ=between(-.033,.033)*h;
      const lean=vec(x+leanX*.35,floor+fork,z+leanZ*.35),crown=vec(x+leanX,floor+h*.85,z+leanZ);
      const bark=form===2?1:(form===3&&rnd()<.27?2:(rnd()<.20?1:0));
      const barkTone=between(.83,1.18),barkTint=new T.Color().setRGB(barkTone*between(.94,1.04),barkTone,barkTone*between(.93,1.05));
      const flare=vec(x+leanX*.045,floor+Math.min(1.3,h*.095),z+leanZ*.045);
      limb(base,flare,radius*1.23,bark,barkTint);limb(flare,lean,radius*.91,bark,barkTint);
      const mid=lean.clone().lerp(crown,.47);mid.x+=between(-.025,.025)*h;mid.z+=between(-.025,.025)*h;
      limb(lean,mid,radius*.62,bark,barkTint);limb(mid,crown,radius*.32,bark,barkTint);
      const key=trunkKey(x,z);
      if(!trunkBins.has(key))trunkBins.set(key,[]);
      trunkBins.get(key).push([x,z,radius*1.23]);
      if(pit)pits.push([x,z,Math.max(.68,radius*1.75),pit]);
      if(close)shadows.push([x,z,r,h]);
      const palettes=[[.80,.94,.89],[1.03,1.03,.77],[.72,.97,1.12],[.87,.94,.77],[.99,1.01,.78],[.60,.76,.89]];
      const foliageColor=new T.Color(...palettes[form]);
      const warm=rnd(),phase=between(0,TAU),count=Math.round(((close||habit?15:10)+(form===0?2:0))*(habit?.[3]??1));
      const stretch=between(.81,1.1),asym=between(-.10,.10);
      const group=form===5?14:(form===0?0:form===1?4:form===2?8:form===4?12:4);
      const nextCell=()=>group+Math.floor(rnd()*(group>=12?2:4));
      function tipFoliage(tip, yaw, scale, light, droop, fine=false) {
        const span=scale*(form===2?1.30:1.12)*(habit?.[2]??1);
        const leafY=scale*(form===3?1.16:.92);
        const tint=leafTint(rnd,warm,light).multiply(foliageColor);
        spray(tip,span,leafY,yaw,between(.12,.51)+droop,between(-.5,.5),nextCell(),tint,fine);
        spray(tip,span*between(.78,1.10),leafY*between(.78,1.06),yaw+between(1.25,1.86),
          between(-.12,.46)+droop,between(-.53,.53),nextCell(),tint,true);
      }
      if(close && form!==3 && form!==5 && r>2.7) {
        // A low scaffold carries part of the crown. Its taper and rising crook are visible
        // at eye level between the flared bole and outer leaf tips.
        const a=phase+between(-.7,.7),cx=Math.cos(a),sz=Math.sin(a);
        const y=floor+h*between(.24,.38);
        const start=vec(x+leanX*.15,y,z+leanZ*.15);
        const knee=vec(x+cx*r*.28,floor+h*.40,z+sz*r*.28);
        const shoulder=vec(x+cx*r*.61+sz*r*.09,floor+h*between(.46,.52),z+sz*r*.56-cx*r*.09);
        const tuft=vec(x+cx*r*.72,floor+h*between(.5,.59),z+sz*r*.74);
        limb(start,knee,radius*.62,bark,barkTint);limb(knee,shoulder,radius*.44,bark,barkTint);limb(shoulder,tuft,radius*.22,bark,barkTint);
        tipFoliage(tuft,a,Math.min(r*.84,h*.13),.87,between(.11,.52));
        const other=vec(shoulder.x+sz*r*.25,shoulder.y+h*.063,shoulder.z-cx*r*.25);
        limb(shoulder,other,radius*.16,bark,barkTint);
        tipFoliage(other,a+1.92,Math.min(r*.75,h*.13),.91,.31);
        if(!pit && radius>.27) {
          for(let k=0;k<4;k++){
            const rad=phase+k*TAU/4+between(-.32,.32);
            const toeX=x+Math.cos(rad)*radius*1.67,toeZ=z+Math.sin(rad)*radius*1.67;
            const toe=vec(toeX,heightAt(toeX,toeZ)-.04,toeZ);
            const shoulder=vec(x+Math.cos(rad)*radius*.43,floor+radius*.86,z+Math.sin(rad)*radius*.43);
            limb(toe,shoulder,radius*.30,bark,barkTint);
          }
        }
      }
      for(let j=0;j<count;j++) {
        const u=(j+rnd()*.52)/count,angle=phase+j*2.399963+between(-.47,.47),cx=Math.cos(angle),sz=Math.sin(angle);
        const crownStart=habit?habit[1]+.06:[.44,.43,.58,.38,.32,.23][form];
        const level=crownStart+(.91-crownStart)*u;
        let curve=Math.sin(Math.PI*(.23+u*.76));
        if(form===2)curve=Math.sin(Math.PI*(.10+u*.80));
        if(form===5)curve=1-u*.87;
        const spread=r*(.42+curve*.58)*between(.75,1.06);
        const orig=lean.clone().lerp(crown,clamp((level-.18-fork/h)/(.85-fork/h),0,.87));
        const axisX=x+leanX*level,axisZ=z+leanZ*level;
        const elbow=vec(axisX+cx*spread*.48,floor+h*(level-.058),axisZ+sz*spread*.43*stretch);
        const tip=vec(axisX+cx*spread,floor+h*level,axisZ+sz*spread*stretch);
        const girth=radius*(.16+(1-u)*.29);
        limb(orig,elbow,girth,bark,barkTint);limb(elbow,tip,girth*.56,bark,barkTint);
        const size=Math.max(habit ? .30 : .48,Math.min(r*1.18,h*(.105+.085*(1-u))))*(close||habit?1:1.18);
        const br=between(.86,1.18);
        const sun=.15*((cx*.66+sz*.5)+1);
        const lum=.74+u*.26+sun;
        const yaw=Math.atan2(cx,sz)+asym;
        const forkTip=vec(tip.x-sz*size*.45,tip.y+size*.48,tip.z+cx*size*.45);
        limb(elbow,forkTip,girth*.40,bark,barkTint);
        const droop=form===2?.30:(form===5?.43:-.04);
        tipFoliage(tip,yaw,size*br,lum,droop);
        tipFoliage(forkTip,yaw+between(-1.15,1.15),size*.91,lum*1.03,droop);
        const inside=elbow.clone().lerp(tip,.21);inside.y+=size*.11;
        tipFoliage(inside,yaw+between(-1,1),size*1.10,lum*.85,droop,true);
      }
      // Top sprays make a slightly uneven crown cap. Their leaves attach to the central leader.
      for(let i=0;i<(close?6:4);i++) {
        const a=phase+i*TAU/6,sz=Math.min(h*.13,r*.74),rad=r*between(.07,.25);
        const tip=vec(crown.x+Math.cos(a)*rad,floor+h*.86+sz*between(-.11,.22),crown.z+Math.sin(a)*rad);
        tipFoliage(tip,a,sz*1.08,between(1.05,1.3),0);
      }
    }
    for(const [x,z,seed] of survey.shrubs) {
      const rnd=randomFrom(seed),floor=heightAt(x,z),r=.40+rnd()*.48,h=.48+rnd()*.64;
      const c=new T.Color(.71,.77,.61),stem=vec(x,floor+.03,z);
      for(let j=0;j<10;j++){
        const a=rnd()*TAU,d=r*Math.sqrt(rnd());
        const p=vec(x+Math.cos(a)*d*.71,floor+h*(.12+.27*rnd()),z+Math.sin(a)*d*.71);
        limb(stem,p,.02+rnd()*.016,0,c);
        spray(p,r*(.7+rnd()*.63),h*(.46+rnd()*.37),a,.18+rnd()*.49,rnd()*.55-.275,12+(j%2),leafTint(rnd,.21,.79+rnd()*.27));
      }
    }
    plantedBeds(T,scene,survey,heightAt,spray);
    makePit(T,scene,pits,heightAt);makeShade(T,scene,shadows,heightAt);
    installBatches(T,scene,woody,leaf,barkFiles,leafMaterial);
  }
  function blocks(x,z,margin=.22){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
      for(const [cx,cz,r] of trunkBins.get(trunkKey(x+8*i,z+8*j))||[])
        if((cx-x)**2+(cz-z)**2<(r+margin)**2)return true;
    }
    return false;
  }
  window.CampusVegetation={build,blocks};
})();

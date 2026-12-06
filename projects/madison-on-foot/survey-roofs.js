/* Measured roof patches in absolute NAVD88 metres minus 250.
   Each selected ID replaces a generic lid. Courtyards remain open at every stage. */
(() => {
  'use strict';
  function unpack(code){
    const bytes=atob(code),out=[];let value=0,power=0,prev=0;
    for(let i=0;i<bytes.length;i++){
      const b=bytes.charCodeAt(i);value+=(b&127)*2**power;
      if(b&128){power+=7;continue;}
      prev+=value&1?-(value+1)/2:value/2;out.push(prev);value=power=0;
    }
    return out;
  }
  window.createSurveyRoofs=function(T,scene,terrainHeight){
    let projector=null;
    const styles={punched:[.48,.27,.80,1,4.10],paired:[.65,.24,.81,2,4.65],ribbon:[.97,.21,.81,3,6.40],curtain:[.975,.035,.98,3,5.2],grid:[.83,.16,.88,2,5.6],vertical:[.33,.13,.91,1,3.65],sparse:[.28,.32,.74,1,8.8],arched:[.5,.24,.84,2,4.1],mixed:[.69,.22,.84,2,5.1]};
    const finishes={brick:0,stone:1,concrete:2,stucco:2,metal:4,glass:4,wood:5,siding:5};
    const src=window.CAMPUS_SURVEY_ROOFS,selected=new Map();
    const features=new Map((window.MAIN_CAMPUS?.buildings||[]).map(b=>[b.id,b]));
    const overrides=new Map();
    function add(id,wallColor,override){
      const b=src?.roofs[id];
      if(!b)return null;
      if(override)overrides.set(id,{...b,...override});
      selected.set(id,wallColor);return b.e;
    }
    function finish(){
      if(!selected.size)return;
      const groups=new Map(),loader=new T.TextureLoader();
      const superstructure=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
      const grain=loader.load('assets/survey-walls/wall-grain.webp'),sky=loader.load('assets/materials/campus-hill.webp');
      sky.colorSpace=T.SRGBColorSpace;grain.anisotropy=4;
      superstructure.onBeforeCompile=s=>{
        s.uniforms.grainMap={value:grain};s.uniforms.skyImage={value:sky};
        s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
          attribute vec2 panelUV;attribute vec4 windowPattern;attribute vec3 finish;
          varying vec2 floorUV;varying vec3 vFinish;varying vec4 pattern;varying vec3 exteriorPoint;`)
          .replace('#include <begin_vertex>',`#include <begin_vertex>
          floorUV=panelUV;pattern=windowPattern;vFinish=finish;exteriorPoint=position;`);
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
          uniform sampler2D grainMap;uniform sampler2D skyImage;
          varying vec2 floorUV;varying vec3 vFinish;varying vec4 pattern;varying vec3 exteriorPoint;`)
          .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 cell=fract(floorUV),aa=max(fwidth(floorUV)*.7,vec2(.001));
          float mappedFinish=floor(vFinish.x+.01),enabled=vFinish.y;
          vec3 norm=normalize(cross(dFdx(exteriorPoint),dFdy(exteriorPoint)));
          vec2 uv=vec2(dot(exteriorPoint.xz,vec2(-norm.z,norm.x)),exteriorPoint.y);
          vec2 scale=mappedFinish<.5?vec2(.55,.78):mappedFinish<1.5?vec2(.21,.30):vec2(.28,.37);
          float grain=texture2D(grainMap,vec2((min(mappedFinish,3.)+.009+.982*fract(uv.x*scale.x))/4.,.009+.982*fract(uv.y*scale.y))).r;
          vec3 face=diffuseColor.rgb*(.78+.46*grain);
          if(mappedFinish>3.5&&mappedFinish<4.5)face*=.92+.08*smoothstep(.0,.12,abs(fract(uv.x*3.2)-.5));
          if(mappedFinish>4.5)face*=.91+.09*smoothstep(0.,.12,fract(uv.y*5.8));
          float left=.5-pattern.x*.5,right=.5+pattern.x*.5;
          float u=clamp((cell.x-left)/max(.01,pattern.x),0.,1.);
          float top=pattern.z-(vFinish.z>.5?.18*(1.-sqrt(max(0.,1.-pow(2.*u-1.,2.)))):0.);
          float opening=smoothstep(left-aa.x,left+aa.x,cell.x)*(1.-smoothstep(right-aa.x,right+aa.x,cell.x))
             *smoothstep(pattern.y-aa.y,pattern.y+aa.y,cell.y)*(1.-smoothstep(top-aa.y,top+aa.y,cell.y))*enabled;
          float border=min(min((cell.x-left)*4.,(right-cell.x)*4.),min((cell.y-pattern.y)*3.,(top-cell.y)*3.));
          float frame=smoothstep(.018,.045,border);
          float panes=fract(u*pattern.w),bar=smoothstep(.012,.043,min(panes,1.-panes));
          vec3 glassColor=vec3(.052,.090,.108);
          float blind=step(.61,fract(dot(floor(floorUV),vec2(.3991,.7161))))*smoothstep(.62,.66,cell.y);
          glassColor=mix(glassColor,vec3(.26,.25,.22),blind*.63);
          vec3 view=normalize(vViewPosition),ref=inverseTransformDirection(reflect(-view,normalize(vNormal)),viewMatrix);
          vec2 env=vec2(atan(ref.z,ref.x)*.159155+.5,asin(clamp(ref.y,-1.,1.))*.31831+.5);
          glassColor=mix(glassColor,texture2D(skyImage,env).rgb*vec3(.64,.72,.76),.24);
          if(enabled<-.5){
            vec2 equipment=fract(uv/vec2(3.25,2.85));
            float screen=smoothstep(.13,.17,equipment.x)*(1.-smoothstep(.83,.87,equipment.x))
                        *smoothstep(.18,.23,equipment.y)*(1.-smoothstep(.78,.83,equipment.y));
            float louver=.64+.36*smoothstep(.16,.48,fract(uv.y*6.4));
            face=mix(face,vec3(.13,.15,.15)*louver,screen);
          }
          diffuseColor.rgb=mix(face,mix(vec3(.075,.083,.083),glassColor,bar*frame),max(0.,opening));`);
      };
      superstructure.customProgramCacheKey=()=> 'measured-setback-walls-v4';
      const roofFinish=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.90,side:T.DoubleSide});
      const bucket=(key,mat)=>{
        if(!groups.has(key))groups.set(key,{p:[],uv:[],c:[],panel:[],patterns:[],finish:[],ids:[],mat});
        return groups.get(key);
      };
      for(const [id,requested] of selected){
        const b=overrides.get(id)||src.roofs[id],feature=features.get(id)||{};
        const cell=Math.floor(b.o[0]/340)+','+Math.floor(b.o[1]/340);
        const x=unpack(b.v[0]),y=unpack(b.v[1]),z=unpack(b.v[2]);
        const point=i=>[b.o[0]+x[i]*.1,y[i]*.1,b.o[1]+z[i]*.1];
        const top=bucket(cell+':top',roofFinish),offset=top.p.length/3;
        const tone=new T.Color(b.tint??0xa4a29a);
        for(let i=0;i<x.length;i++){
          const p=point(i);top.p.push(...p);
          top.c.push(tone.r,tone.g,tone.b);
        }
        for(const i of unpack(b.t))top.ids.push(i+offset);
        const sides=unpack(b.s);if(!sides.length)continue;
        const skin=bucket(cell+':edge',superstructure);
        const record=window.FACADE_REGISTER?.byId[id]||{},kind=(feature.kind||'')+' '+(feature.name||'');
        const material=record.material||feature.material||'concrete',housed=/apartment|residence|dormitory|house/i.test(kind);
        const raw=typeof requested==='number'?requested:record.color||feature.wallColor||0xb6b0a2;
        const baseColor=new T.Color(raw),style=record.windows||(housed?'paired':'punched'),pattern=styles[style]||styles.punched;
        const occupied=!!record.windows||/apartments|residential|university|office|dormitory|library|hotel|hospital|laborator|residence| hall/i.test(kind);
        const footprintEdges=[];
        for(const ring of [feature.ring||[],...(feature.holes||[])]){
          for(let n=0;n<ring.length;n++){const a=ring[n],c=ring[(n+1)%ring.length],l=Math.hypot(a[0]-c[0],a[1]-c[1]);if(l>.2)footprintEdges.push([a[0],a[1],(c[0]-a[0])/l,(c[1]-a[1])/l,l]);}
        }
        const levels=Number(record.levels||feature.levels),grade=terrainHeight?.(...b.o);
        const heights=[...y].sort((a,b)=>a-b),crown=heights[Math.floor((heights.length-1)*.90)]*.1;
        const levelHeight=Number.isFinite(grade)&&levels>0?(crown-grade)/levels:0;
        const storey=levelHeight>2.5&&levelHeight<5.15?levelHeight:housed?2.95:3.85;
        for(let j=0;j<sides.length;j+=3){
          const tri=sides.slice(j,j+3).map(point),[a,v,w]=tri;
          const nx=(v[1]-a[1])*(w[2]-a[2])-(v[2]-a[2])*(w[1]-a[1]),nz=(v[0]-a[0])*(w[1]-a[1])-(v[1]-a[1])*(w[0]-a[0]),len=Math.hypot(nx,nz);
          if(len<.0001)continue;
          if(id==='w153060489'&&window.vilasStreetElevation?.(tri))continue;
          // These buildings supply continuous street walls up to the measured roof edge.
          if(b.authoredPerimeter&&footprintEdges.some(([x,z,dx,dz,l])=>tri.every(([X,,Z])=>{
            const along=(X-x)*dx+(Z-z)*dz;
            return along>-.14&&along<l+.14&&Math.abs((X-x)*dz-(Z-z)*dx)<.14;
          })))continue;
          const side=Math.abs(nx)>Math.abs(nz)?nx>0?'east':'west':nz>0?'south':'north';
          if(projector&&projector(id,tri,side)===true)continue;
          const bySide=record.materialBySide?.[side],finish=finishes[bySide||material]??2,color=baseColor.clone();
          if(bySide==='brick')color.lerp(new T.Color(0x986c55),.52);
          if(bySide==='concrete')color.lerp(new T.Color(0xb7b3a9),.52);
          const high=Math.max(a[1],v[1],w[1]),low=Math.min(a[1],v[1],w[1]);
          const midx=(a[0]+v[0]+w[0])/3,midz=(a[2]+v[2]+w[2])/3;
          let dx=-nz/len,dz=nx/len,pitch=pattern[4],origin=0,best=1.15;
          for(const [x0,z0,ux,uz,l] of footprintEdges){
            if(Math.abs(ux*dx+uz*dz)<.95)continue;
            const t=Math.min(l,Math.max(0,(midx-x0)*ux+(midz-z0)*uz)),d=Math.hypot(midx-x0-ux*t,midz-z0-uz*t);
            if(d<best){best=d;dx=ux;dz=uz;origin=x0*dx+z0*dz;pitch=l/Math.max(1,Math.round(l/pattern[4]));}
          }
          const plantScreen=b.screenNorthOf!=null&&midz<b.screenNorthOf&&high-low>2.6;
          const solidCore=b.solidCoreAbove!=null&&high>b.solidCoreAbove+.05;
          const vilasBrick=solidCore&&id==='w153060489';
          if(vilasBrick)color.setHex(0xa78e71);
          const wallFinish=plantScreen?4:vilasBrick?0:finish;
          const windows=occupied&&!solidCore&&!plantScreen&&high-low>(best<1.15?2.75:4.1)?1:0;
          for(const [X,Y,Z] of tri){
            skin.p.push(X,Y,Z);skin.c.push(color.r,color.g,color.b);
            skin.panel.push((X*dx+Z*dz-origin)/pitch,(Y-(Number.isFinite(grade)?grade:b.e))/storey);
            skin.patterns.push(...pattern.slice(0,4));skin.finish.push(wallFinish,plantScreen?-1:windows,style==='arched'?1:0);
          }
        }
      }
      const root=new T.Group();root.name='Surveyed campus roofs';root.userData.flightObstacle=true;root.userData.buildingCount=selected.size;
      for(const [key,chunk] of groups){
        if(!chunk.p.length)continue;
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(chunk.p,3));
        if(chunk.ids.length)g.setIndex(chunk.ids);
        g.setAttribute('color',new T.Float32BufferAttribute(chunk.c,3));
        if(chunk.panel.length){
          g.setAttribute('panelUV',new T.Float32BufferAttribute(chunk.panel,2));g.setAttribute('windowPattern',new T.Float32BufferAttribute(chunk.patterns,4));g.setAttribute('finish',new T.Float32BufferAttribute(chunk.finish,3));
        }
        g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,chunk.mat);mesh.name='Measured roof '+key;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
      }
      scene.add(root);selected.clear();overrides.clear();
    }
    function perimeter(id){
      const roof=src.roofs[id],x=unpack(roof.v[0]),y=unpack(roof.v[1]),z=unpack(roof.v[2]);
      const vertices=x.map((v,i)=>[roof.o[0]+v*.1,y[i]*.1,roof.o[1]+z[i]*.1]);
      const indices=unpack(roof.t),edges=[];
      for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
        const a=vertices[indices[i+j]],b=vertices[indices[i+(j+1)%3]];
        edges.push([a,b]);
      }
      return edges;
    }
  // Roof triangles end on the registered outline. Work in wall coordinates so
  // wings and lower service roofs may meet the same street at different heights.
  function roofProfile(f,len,edges,eave){
    const spans=[],cuts=[-len/2,len/2];
    const project=q=>[(q[0]-f.x)*f.nz-(q[2]-f.z)*f.nx,q[1]-f.g,
      (q[0]-f.x)*f.nx+(q[2]-f.z)*f.nz];
    for(const edge of edges){
      let [a,b]=edge.map(project);
      if(Math.abs(a[2])>.15||Math.abs(b[2])>.15)continue;
      if(a[0]>b[0])[a,b]=[b,a];
      const l=Math.max(-len/2,a[0]),r=Math.min(len/2,b[0]);
      if(r-l<.04)continue;
      spans.push([a,b]);cuts.push(l,r);
    }
    cuts.sort((a,b)=>a-b);
    const bands=[];
    for(let i=0;i<cuts.length-1;i++){
      const l=cuts[i],r=cuts[i+1],mid=(l+r)/2;if(r-l<.001)continue;
      let closest=Infinity,chosen;
      for(const span of spans){
        const[a,b]=span,distance=Math.max(0,a[0]-mid,mid-b[0]);
        if(distance<closest){closest=distance;chosen=span;}
      }
      const sample=u=>{if(!chosen||closest>.20)return eave;const [a,b]=chosen;
        const t=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0])));return a[1]+t*(b[1]-a[1]);};
      bands.push({l,r,a:sample(l),b:sample(r)});
    }
    const limit=(l,r)=>Math.min(...bands.filter(seg=>seg.r>l+.015&&seg.l<r-.015).flatMap(seg=>[seg.a,seg.b]),Infinity);
    return {bands,limit};
  }
    return {add,finish,perimeter,profile:roofProfile,setWallProjector(fn){projector=fn;}};
  };
})();

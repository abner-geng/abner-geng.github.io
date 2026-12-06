/* Model facade bays in metres. One instanced mesh per detail/style in a district
   shares real jamb, sill and glazing geometry across its buildings. */
window.createBuildingWalls=function(T,scene,terrain,buildings){
  const inventory=new Map(buildings.map(b=>[b.id,b])),groups=new Map(),prototypes=new Map(),tiles=[];
  const colors=new Map(),loader=new T.TextureLoader();
  const grain=loader.load('assets/survey-walls/wall-grain.webp'),sky=loader.load('assets/materials/campus-hill.webp');
  grain.anisotropy=4;sky.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.82});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{wallGrain:{value:grain},skyReflection:{value:sky}});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute float panelPart;attribute float finishCode;
      varying float partId;varying float finishId;varying vec3 surfacePos;varying vec2 panelUV;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
      partId=panelPart;finishId=finishCode;surfacePos=(instanceMatrix*vec4(transformed,1.)).xyz;panelUV=uv;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D wallGrain;uniform sampler2D skyReflection;
      varying float partId;varying float finishId;varying vec3 surfacePos;varying vec2 panelUV;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      float sheet=floor(finishId+.001);float variation=fract(finishId);
      vec3 faceNormal=normalize(cross(dFdx(surfacePos),dFdy(surfacePos)));
      vec2 local=vec2(dot(surfacePos.xz,vec2(-faceNormal.z,faceNormal.x)),surfacePos.y);
      vec2 scale=sheet<.5?vec2(.55,.78):sheet<1.5?vec2(.21,.30):vec2(.28,.37);
      vec2 uvGrain=vec2((min(sheet,3.)+.009+fract(local.x*scale.x)*.982)/4.,.009+fract(local.y*scale.y)*.982);
      float grit=texture2D(wallGrain,uvGrain).r;
      vec3 exterior=diffuseColor.rgb;
      if(partId<.5){
        diffuseColor.rgb=exterior*(.78+.46*grit);
        if(sheet>3.5&&sheet<4.5){float rib=abs(fract(local.x*3.2)-.5);diffuseColor.rgb*=1.-.12*(1.-smoothstep(.01,.065,rib));}
        if(sheet>4.5){float seam=fract(local.y*5.8);diffuseColor.rgb*=.9+.1*smoothstep(0.,.11,seam);}
      }else if(partId<1.5){diffuseColor.rgb=mix(exterior*.60,vec3(.19,.16,.13),.28);}
      else if(partId<2.5){diffuseColor.rgb=mix(vec3(.071,.077,.078),exterior,.11);}
      else if(partId<3.5){
        float blind=step(.56,variation)*smoothstep(.58,.60,panelUV.y+variation*.14);
        diffuseColor.rgb=mix(vec3(.047,.091,.112)*(.7+variation*.58),vec3(.24,.24,.21),blind*.74);
      }else if(partId<4.5){diffuseColor.rgb=mix(exterior,vec3(.48,.46,.40),.54);}
      else if(partId<5.5){diffuseColor.rgb=vec3(.16,.18,.17);}
      else {diffuseColor.rgb=vec3(.43,.44,.39);}`)
      .replace('#include <opaque_fragment>',`if(partId>2.5&&partId<3.5){
        vec3 sight=normalize(vViewPosition),r=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
        vec2 env=vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.31830989+.5);
        vec3 reflected=texture2D(skyReflection,env).rgb;
        outgoingLight=mix(outgoingLight,reflected*vec3(.70,.80,.85),.24+.32*pow(1.-abs(dot(sight,normal)),2.1));
      }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=> 'survey-window-openings-v2';
  const styles={
    punched:[.48,.27,.80,1],paired:[.65,.24,.81,2],ribbon:[.97,.21,.81,3],
    curtain:[.975,.035,.98,3],grid:[.83,.16,.88,2],vertical:[.33,.13,.91,1],
    sparse:[.28,.32,.74,1],arched:[.5,.24,.84,2],mixed:[.69,.22,.84,2],
    door:[.87,.018,.95,2],singleDoor:[.84,.018,.95,1],serviceDoor:[.90,.018,.94,1]
  };
  function prototype(type,near){
    const key=type+near;if(prototypes.has(key))return prototypes.get(key);
    const pos=[],parts=[],uv=[];
    function quad(id,a,b,c,d){
      const points=[a,b,c,d],uvs=[[0,0],[1,0],[1,1],[0,1]];
      for(const i of [0,1,2,0,2,3]){pos.push(...points[i]);parts.push(id);uv.push(...uvs[i]);}
    }
    function rect(id,x0,x1,y0,y1,z){if(x1>x0&&y1>y0)quad(id,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);}
    if(type==='blank')rect(0,-.5,.5,0,1,0);
    else{
      const [width,sill,head,panes]=styles[type],left=-width/2,right=width/2;
      const door=/door/i.test(type),depth=near?(door?-.27:-.15):-.012;
      const border=near?.009:.011,frame=door?.019:.011,glazing=type==='serviceDoor'?5:3;
      rect(0,-.5,left,0,1,0);rect(0,right,.5,0,1,0);rect(0,left,right,0,sill,0);rect(0,left,right,head,1,0);
      if(near){
        quad(1,[left,sill,0],[left,sill,depth],[left,head,depth],[left,head,0]);
        quad(1,[right,sill,depth],[right,sill,0],[right,head,0],[right,head,depth]);
        quad(1,[left,head,depth],[right,head,depth],[right,head,0],[left,head,0]);
        quad(4,[left,sill,.045],[right,sill,.045],[right,sill,depth],[left,sill,depth]);
        if(!door&&type!=='curtain'){
          const l=left-.009,r=right+.009,b=sill-.024;
          rect(4,l,r,b,sill,.045);
          quad(4,[l,b,0],[l,b,.045],[l,sill,.045],[l,sill,0]);
          quad(4,[r,b,.045],[r,b,0],[r,sill,0],[r,sill,.045]);
          quad(4,[l,b,0],[r,b,0],[r,b,.045],[l,b,.045]);
          quad(4,[l,sill,.045],[l,sill,0],[left,sill,0],[left,sill,.045]);
          quad(4,[right,sill,.045],[right,sill,0],[r,sill,0],[r,sill,.045]);
        }
      }
      rect(2,left,right,sill,head,depth);const a=left+border,b=right-border,low=sill+frame,high=head-frame;
      for(let i=0;i<panes;i++){
        const x=a+(b-a)*i/panes,y=a+(b-a)*(i+1)/panes-border*.58;
        rect(glazing,x,y,low,high,depth+.006);
        if(near&&door){rect(2,x,y,low,low+.085,depth+.013);rect(6,i===0?y-.042:x+.022,i===0?y-.030:x+.034,.32,.55,depth+.038);}
        if(near&&!door&&type!=='sparse'&&type!=='curtain'){const cross=type==='paired'?.68:.56;rect(2,x,y,cross,cross+.012,depth+.012);}
      }
      if(type==='arched'){
        // Masonry spandrels follow the arch, leaving the central pane open.
        for(let i=0;i<12;i++){
          const arc=(j)=>[width*.5*Math.cos(j*Math.PI/12),head-.15+.15*Math.sin(j*Math.PI/12),.012];
          const p=arc(i),q=arc(i+1);quad(0,q,p,[p[0],head+.005,.012],[q[0],head+.005,.012]);
        }
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('panelPart',new T.Float32BufferAttribute(parts,1));geo.computeVertexNormals();prototypes.set(key,geo);return geo;
  }
  function materialIndex(kind){return ({brick:0,stone:1,concrete:2,stucco:2,glass:4,metal:4,siding:5,wood:5})[kind]??2;}
  const entriesById=window.BUILDING_PORTALS;
  function profile(b){
    const record=window.FACADE_REGISTER?.byId[b.id]||{},kind=(b.kind+' '+b.name).toLowerCase();
    const housing=/apartments|residen|dorm|house|harvey street/.test(kind);
    const garage=/garage|parking| ramp/.test(kind);
    const shed=/shed|warehouse|heating|boathouse|barn|plant |athletic|tennis|arena|gymnasium|shelter|pavilion|service|storage/.test(kind);
    const listed=(record.materials||[]).join(' ').toLowerCase();
    const documented=['brick','limestone','sandstone','concrete','metal','wood','glass'].find(v=>listed.includes(v));
    const material=record.material||b.material||({limestone:'stone',sandstone:'stone'})[documented]||documented||(garage?'concrete':housing?'brick':shed?'metal':'brick');
    const type=record.windows||(garage?'ribbon':housing?'paired':shed?'sparse':'punched');
    const style=styles[type]?type:'punched';
    const fallback=({brick:0xad8269,stone:0xc8bba1,concrete:0xbab6a9,metal:0x9b9b95,glass:0x9ba8a5,wood:0xa89d88,siding:0xc0b7a3,stucco:0xcac2ac})[material]||0xb5aaa0;
    const color=record.color||b.wallColor||fallback;
    if(!colors.has(color)){const c=new T.Color();if(typeof color==='number'||/^#[\da-f]{6}$/i.test(color)||T.Color.NAMES[String(color).toLowerCase()])c.set(color);else c.set(fallback);colors.set(color,c);}
    return {style,finish:materialIndex(material),color:colors.get(color),storeys:record.levels||b.levels,housing,garage,shed,record};
  }
  function emit(e,g,type,a,b,low,high,props,shade){
    const width=b-a,height=high-low;if(width<.012||height<.012)return;
    const u=(a+b)/2,x=e.x+e.dx*u,z=e.z+e.dz*u,ix=Math.floor(x/160),iz=Math.floor(z/160);
    const key=ix+' '+iz+' '+type;if(!groups.has(key))groups.set(key,{ix,iz,type,rows:[]});
    groups.get(key).rows.push([x,g+low,z,e.dx,e.dz,e.nx,e.nz,width,height,props.color,props.finish+shade*.93]);
  }
  function add(b,ring,holes,g,top,base=0,allowDoors=true,survey=null){
    const common=profile(b);let edges=[];
    for(const [index,outline] of [ring,...holes].entries()){
      const sign=(outline.reduce((s,a,i)=>{const z=outline[(i+1)%outline.length];return s+a[0]*z[1]-z[0]*a[1];},0)>0?1:-1)*(index?-1:1);
      for(let j=0;j<outline.length;j++){
        const [x,z]=outline[j],[bx,bz]=outline[(j+1)%outline.length],length=Math.hypot(bx-x,bz-z);
        if(length<.05)continue;
        const dx=(bx-x)/length,dz=(bz-z)/length;
        const nx=sign*dz,nz=-sign*dx;
        edges.push({x:sign>0?bx:x,z:sign>0?bz:z,dx:nz,dz:-nx,nx,nz,length,doors:[]});
      }
    }
    // A flat-roofed teaching block can have several different street eaves.
    // Replace its old single-height perimeter only when every course can meet
    // the surveyed roof. Pitched roofs keep their original sloped side mesh.
    if(survey){
      const measured=survey.perimeter(b.id),fitted=[];
      let valid=true;
      for(const e of edges){
        const half=e.length/2,f={x:e.x+e.dx*half,z:e.z+e.dz*half,nx:e.nx,nz:e.nz,g};
        const profile=survey.profile(f,e.length,measured,top);
        let last=null;
        for(const seg of profile.bands){
          if(Math.abs(seg.a-seg.b)>.085||seg.a<1.2){valid=false;break;}
          const h=(seg.a+seg.b)/2;
          if(last&&Math.abs(h-last.top)<.045){last.length+=seg.r-seg.l;continue;}
          const u=half+seg.l;
          last={...e,x:e.x+e.dx*u,z:e.z+e.dz*u,length:seg.r-seg.l,doors:[],top:h};
          fitted.push(last);
        }
        if(!valid)break;
      }
      if(valid&&fitted.some(e=>Math.abs(e.top-top)>.25)){
        edges=fitted;survey.add(b.id,common.color.getHex(),{authoredPerimeter:true});
      }
    }
    if(allowDoors&&base===0){
      for(const [x,z,kind,evidence] of entriesById[b.id]||[]){
        if(evidence!=='mapped')continue;
        let best=.85,chosen=null,offset=0;
        for(const e of edges){
          const u=Math.min(e.length,Math.max(0,(x-e.x)*e.dx+(z-e.z)*e.dz)),d=Math.hypot(e.x+u*e.dx-x,e.z+u*e.dz-z);
          if(d<best&&e.length>1.4){best=d;chosen=e;offset=u;}
        }
        if(!chosen)continue;
        const wide=kind==='main'||(!common.housing&&kind==='yes'),w=Math.min(chosen.length-.06,wide?2.90:1.48);
        const center=Math.max(w*.5+.02,Math.min(chosen.length-w*.5-.02,offset));
        if(chosen.doors.some(d=>Math.abs(d.center-center)<(w+d.w)*.5+.06))continue;
        chosen.doors.push({center,w,y:terrain(x,z)-g,style:kind==='garage'||kind==='service'?'serviceDoor':wide?'door':'singleDoor'});
      }
    }
    const typical=common.housing?2.95:common.shed?5.0:3.85;
    const crown=edges.reduce((max,e)=>Math.max(max,e.top||top),top)-base;
    const documentedPitch=crown/common.storeys;
    const pitch=common.storeys>0&&documentedPitch>=2.45&&documentedPitch<5.5?documentedPitch:typical;
    const nominal=({paired:4.65,ribbon:6.4,curtain:5.2,grid:5.6,vertical:3.65,sparse:8.8,arched:4.1,mixed:5.1})[common.style]||4.1;
    const closedEdges=[...(common.record.blankEdges||[]),...(common.record.sharedEdges||[])].map(index=>{
      const a=b.ring[index],z=b.ring[(index+1)%b.ring.length];
      return new T.Line3(new T.Vector3(a[0],0,a[1]),new T.Vector3(z[0],0,z[1]));
    });
    for(const e of edges){
      const edgeTop=e.top??top,h=edgeTop-base,floors=Math.max(1,Math.round(h/pitch)),storey=h/floors;
      const side=Math.abs(e.nx)>Math.abs(e.nz)?(e.nx>0?'east':'west'):(e.nz>0?'south':'north');
      const sideMaterial=common.record.materialBySide?.[side];
      const middle=new T.Vector3(e.x+e.dx*e.length/2,0,e.z+e.dz*e.length/2);
      const closed=closedEdges.some(line=>line.closestPointToPoint(middle,true,new T.Vector3()).distanceTo(middle)<.17);
      let props=common;
      if(sideMaterial){
        const color=common.color.clone();
        if(sideMaterial==='brick')color.lerp(new T.Color(0x986c55),.52);
        if(sideMaterial==='concrete')color.lerp(new T.Color(0xb7b3a9),.52);
        props={...common,color,finish:materialIndex(sideMaterial)};
      }
      const grade=u=>terrain(e.x+e.dx*u,e.z+e.dz*u)-g;
      const foot=base>0?base:Math.min(-.3,grade(0)-.35,grade(e.length/2)-.35,grade(e.length)-.35);
      const paint=(type,a,b,lo,hi,seed=.4)=>emit(e,g,type,a,b,lo,hi,props,seed);
      function field(a,b,startFloor=0){
        if(b-a<.02)return;
        const n=Math.max(1,Math.round((b-a)/nominal)),pitch=(b-a)/n;
        for(let j=0;j<n;j++){
          const left=a+j*pitch,right=a+(j+1)*pitch,here=grade((left+right)/2);
          for(let f=startFloor;f<floors;f++){
            const lo=base+f*storey,high=lo+storey;
            let style=props.style;
            if(closed||pitch<1.72||props.shed&&e.length<3.8||base===0&&high-.5<here)style='blank';
            if(style==='mixed')style=f===0?'curtain':j%4===0?'vertical':'paired';
            // Glass and blinds vary by room; the structure stays in register.
            const noise=(Math.sin(e.x*.17+e.z*.21+j*72.33+f*31.91)*43758.54)%1;
            if(!closed&&props.record.accentColor&&j%3!==0){
              const accent=props.record.accentColor;
              if(!colors.has(accent))colors.set(accent,new T.Color(accent));
              emit(e,g,style,left,right,lo,high,{...props,finish:2,color:colors.get(accent)},Math.abs(noise));
            }else paint(style,left,right,lo,high,Math.abs(noise));
          }
        }
      }
      e.doors.sort((a,b)=>a.center-b.center);let end=0;
      for(const d of e.doors){
        const a=d.center-d.w/2,b=d.center+d.w/2;
        paint('blank',end,a,foot,base);field(end,a);
        const doorTop=Math.min(d.y+(props.housing?2.28:2.65),edgeTop);
        paint('blank',a,b,foot,d.y);paint(d.style,a,b,d.y,doorTop);
        const next=Math.min(floors,Math.max(1,Math.ceil((doorTop-base)/storey)));
        paint('blank',a,b,doorTop,base+next*storey);field(a,b,next);end=b;
      }
      paint('blank',end,e.length,foot,base);field(end,e.length);
    }
  }
  function finish(){
    const matrix=new T.Matrix4();
    for(const g of groups.values()){
      const count=g.rows.length,finish=new T.InstancedBufferAttribute(new Float32Array(count),1);
      const shape=near=>{const geo=prototype(g.type,near);const inst=new T.BufferGeometry();
        for(const name of Object.keys(geo.attributes))inst.setAttribute(name,geo.attributes[name]);
        inst.setAttribute('finishCode',finish);return inst;};
      const low=shape(false),high=shape(true),mesh=new T.InstancedMesh(low,mat,count);
      g.rows.forEach(([x,y,z,dx,dz,nx,nz,w,h,c,f],i)=>{
        matrix.set(dx*w,0,nx,x,0,h,0,y,dz*w,0,nz,z,0,0,0,1);
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c);finish.setX(i,f);
      });
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1;
      mesh.name='Campus wall bays · '+g.type;mesh.receiveShadow=true;scene.add(mesh);
      tiles.push({mesh,low,high,x:(g.ix+.5)*160,z:(g.iz+.5)*160});
    }
    groups.clear();
  }
  function update(camera){
    for(const t of tiles){
      const d=(camera.position.x-t.x)**2+(camera.position.z-t.z)**2;
      t.mesh.geometry=d<245**2?t.high:t.low;
      t.mesh.visible=d<(camera.far+125)**2;
    }
  }
  return {inventory,add,finish,update,wallColor:b=>profile(b).color.getHex()};
};

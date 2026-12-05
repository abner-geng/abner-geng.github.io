/* Expanded UW campus exteriors. Measurements are local metres in the same
   east/south frame as the original walk. See data/main-building-sources.html. */
(() => {
  'use strict';
  window.buildMainCampusBuildings=function(T,scene,expansion,heightAt,roofs,walls,focal,ground,surface){
    const handled=new Set(),groundFootprints=new Map(),tiles=new Map(),colors=new Map();
    const group=new T.Group();group.name='Main campus architecture';group.userData.flightObstacle=true;scene.add(group);
    const atlas=new T.TextureLoader().load('assets/main-campus/exterior-atlas.webp',()=>window.dispatchEvent(new Event('resize')));
    atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
    const material=new T.MeshStandardMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,roughness:.86});
    const reflection=new T.TextureLoader().load('assets/materials/campus-hill.webp',()=>window.dispatchEvent(new Event('resize')));
    reflection.colorSpace=T.SRGBColorSpace;
    material.onBeforeCompile=s=>{
      s.uniforms.districtSky={value:reflection};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float campusTile;varying float vCampusTile;varying vec3 districtPosition;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvCampusTile=campusTile;districtPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vCampusTile;varying vec3 districtPosition;uniform sampler2D districtSky;')
        .replace('#include <map_fragment>',`float tile=floor(vCampusTile+.5);
          vec2 cell=vec2(mod(tile,6.0),3.0-floor(tile/6.0));
          vec2 tileUV=(cell+vec2(.006)+fract(vMapUv)*.988)/vec2(6.,4.);
          vec4 sampledDiffuseColor=tile==24.0 ? vec4(1.0) : texture2D(map,tileUV);
          if(tile==6.0){
            vec3 N=normalize(cross(dFdx(districtPosition),dFdy(districtPosition)));
            vec3 R=reflect(normalize(districtPosition-cameraPosition),N);
            vec2 skyUV=vec2(fract(.5+atan(R.z,R.x)/6.283185),clamp(.50+R.y*.46,.04,.96));
            vec3 sky=texture2D(districtSky,skyUV).rgb;
            float pane=smoothstep(.048,.11,sampledDiffuseColor.g);
            sampledDiffuseColor.rgb+=pane*mix(vec3(.065,.095,.12),sky,.32);
          }
          diffuseColor*=sampledDiffuseColor;`);
    };
    material.customProgramCacheKey=()=> 'main-campus-facade-atlas-3';
    const S={flat:0,brick:1,stone:2,sheet:3,tile:4,slate:5,glass:6,office:7,sash:8,dorm:9,hospital:10,workshop:11,garage:12,precast:13,warehouse:14,house:15,seat:16,redSeat:17,ag:18,prairie:19,kohl:20,buff:21,vent:22,labs:23,untextured:24};
    const W=0xffffff,limestone=0xf2e2c7,aluminum=0xe3e1da,red=0xb74850,iron=0x596267,turf=0x629349;
    let batch;
    function bucket(x,z){const key=Math.floor(x/270)+','+Math.floor(z/270);if(!tiles.has(key))tiles.set(key,{p:[],c:[],uv:[],t:[]});return tiles.get(key);}
    function tint(v){
      if(!colors.has(v)){const c=new T.Color(v);colors.set(v,[c.r,c.g,c.b]);}return colors.get(v);
    }
    function quad(tile,color,p,uv=[[0,0],[.999,0],[.999,.999],[0,.999]]){
      const cs=tint(color);for(const i of p.length===3?[0,1,2]:[0,1,2,0,2,3]){batch.p.push(...p[i]);batch.c.push(...cs);batch.uv.push(...uv[i]);batch.t.push(tile);}
    }
    const fg=(x,z,nx,nz,g)=>({x,z,nx,nz,g});
    function p(f,u,y,d){return [f.x+f.nz*u+f.nx*d,f.g+y,f.z-f.nx*u+f.nz*d];}
    function shifted(f,u,v,d,turn=0){const q=p(f,u,v,d),a=turn*Math.PI/2;
      return fg(q[0],q[2],f.nx*Math.cos(a)+f.nz*Math.sin(a),f.nz*Math.cos(a)-f.nx*Math.sin(a),q[1]);}
    function wall(f,u,y,d,w,h,t=S.flat,c=W,rx=1,ry=1){
      if(w<=.01||h<=.01)return;
      quad(t,c,[p(f,u-w/2,y-h/2,d),p(f,u+w/2,y-h/2,d),p(f,u+w/2,y+h/2,d),p(f,u-w/2,y+h/2,d)],[[.001,.001],[rx-.001,.001],[rx-.001,ry-.001],[.001,ry-.001]]);
    }
    function horizontal(f,u,y,d,w,l,t=S.flat,c=W,rx=1,ry=1){
      quad(t,c,[p(f,u-w/2,y,d+l/2),p(f,u+w/2,y,d+l/2),p(f,u+w/2,y,d-l/2),p(f,u-w/2,y,d-l/2)],[[0,0],[rx,0],[rx,ry],[0,ry]]);
    }
    function box(f,u,y,d,w,h,l,t=S.flat,c=W){
      const a=shifted(f,u,y,d);
      for(const [s,ww,dd] of [[0,w,l/2],[1,l,w/2],[2,w,l/2],[3,l,w/2]])wall(shifted(a,0,0,0,s),0,0,dd,ww,h,t,c,t===0?1:Math.max(1,ww/3),t===0?1:Math.max(1,h/3));
      horizontal(a,0,h/2,0,w,l,t,c);horizontal(a,0,-h/2,0,w,l,t,c);
    }
    function cylinder(f,u,base,d,r,h,t,c,rt=r,segments=16){
      for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments,b=(i+1)*2*Math.PI/segments;
        const foot=(ang,rad,y)=>p(f,u+Math.cos(ang)*rad,y,d+Math.sin(ang)*rad);
        quad(t,c,[foot(a,r,base),foot(b,r,base),foot(b,rt,base+h),foot(a,rt,base+h)]);}
    }
    function sides(ring,fn,inner=false){
      const sign=(ring.reduce((s,a,i)=>{const b=ring[(i+1)%ring.length];return s+a[0]*b[1]-b[0]*a[1];},0)>0?1:-1)*(inner?-1:1);
      for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len>.08)fn(a,b,len,sign*dz/len,-sign*dx/len);}
    }
    function bound(r){let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(const [x,z] of r){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}return {x0,z0,x1,z1,x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,l:z1-z0};}
    function clean(r){
      let a=r.filter((p,i)=>!i||Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1])>.025);
      if(a.length>3&&Math.hypot(a[0][0]-a.at(-1)[0],a[0][1]-a.at(-1)[1])<.05)a.pop();
      let i=0;
      while(a.length>3&&i<a.length){const x=a[(i+a.length-1)%a.length],y=a[i],z=a[(i+1)%a.length],dx=z[0]-x[0],dz=z[1]-x[1];
        if(Math.abs(dx*(y[1]-x[1])-dz*(y[0]-x[0]))<.10*Math.hypot(dx,dz)&&(y[0]-x[0])*(z[0]-y[0])+(y[1]-x[1])*(z[1]-y[1])>=0)a.splice(i,1);
        else i++;}return a;
    }
    function topPlane(r,holes,y,t,c){
      const pp=r.concat(...holes),v=b=>b.map(q=>new T.Vector2(...q));
      for(const tri of T.ShapeUtils.triangulateShape(v(r),holes.map(v)))
        quad(t,c,tri.map(i=>[pp[i][0],y,pp[i][1]]),tri.map(i=>[pp[i][0]/6,pp[i][1]/6]));
    }
    function shell(r,holes,g,h,t,c,rt=S.sheet,rc=0xafaba3,base=0,onFace=null,cap=true){
      for(const [idx,q] of [r,...holes].entries())sides(q,(a,b,len,nx,nz)=>{
        const f=fg((a[0]+b[0])/2,(a[1]+b[1])/2,nx,nz,g);const y0=base===0?Math.min(-1.20,heightAt(f.x,f.z)-g-.35):base;
        if(h<=y0+.04)return;
        if(onFace&&onFace(f,len,y0)===false)return;
        const n=Math.max(1,Math.round(len/(t===S.house?4.9:t===S.glass?3.3:4.6)));
        const stories=Math.max(1,Math.round((h-base)/(t===S.house?2.95:3.62)));
        // Fix the sill datum across a sloping perimeter; let the plinth extend below.
        if(base===0&&t!==S.flat)wall(f,0,(y0+.18)/2,.0,len,.18-y0,S.stone,c,len/4,1);
        wall(f,0,(h+Math.max(base,.18))/2,0,len,h-Math.max(base,.18),t,c,n,stories);
      },idx>0);
      if(cap)topPlane(r,holes,g+h,rt,rc);
    }
    function hip(f,w,l,eave,rise,rt,col,hipped=true){
      const ridge=hipped?Math.max(0,l/2-Math.min(w/2,l/2)*.75):l/2;
      const a=p(f,0,eave+rise,-ridge),b=p(f,0,eave+rise,ridge);
      for(const s of [-1,1]){
        quad(rt,col,[p(f,s*w/2,eave,-l/2),p(f,s*w/2,eave,l/2),b,a],[[0,0],[l/3,0],[l/3,w/6],[0,w/6]]);
        quad(hipped?rt:S.brick,hipped?col:0xa78b75,[p(f,-w/2,eave,s*l/2),p(f,w/2,eave,s*l/2),s<0?a:b],[[0,0],[w/3,0],[w/6,rise/3]]);
      }
    }
    // Intersect each pitched roof plane with the actual mapped polygon.
    // A rectangular lid across a notched building used to extend beyond the
    // side wall. The cut edges on gables and indents need a vertical return.
    function fittedRoof(r,rr,eave,rise,hipped,roofColor,wallColor){
      const {f,w,l}=rr;
      const local=r.map(([x,z])=>[(x-f.x)*f.nz-(z-f.z)*f.nx,(x-f.x)*f.nx+(z-f.z)*f.nz]);
      const slopes=[([u,d])=>1+u/(w/2),([u,d])=>1-u/(w/2)];
      if(hipped){
        const run=Math.max(.1,Math.min(w,l)*.375);
        slopes.push(([u,d])=>(l/2+d)/run,([u,d])=>(l/2-d)/run);
      }
      const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      for(const tri of T.ShapeUtils.triangulateShape(local.map(q=>new T.Vector2(...q)),[])){
        for(const active of slopes){
          let ring=tri.map(i=>local[i]);
          for(const other of slopes){
            if(active===other)continue;
            const clipped=[];
            for(let i=0;i<ring.length;i++){
              const a=ring[i],b=ring[(i+1)%ring.length],v=other(a)-active(a),t=other(b)-active(b);
              if(v>=0)clipped.push(a);
              if(v*t<0)clipped.push(mix(a,b,v/(v-t)));
            }
            ring=clipped;
          }
          for(let i=1;i+1<ring.length;i++){
            const face=[ring[0],ring[i],ring[i+1]];
            quad(S.slate,roofColor,face.map(q=>p(f,q[0],eave+rise*active(q),q[1])),face.map(([u,d])=>[u/3,d/3]));
          }
        }
      }
      for(let i=0;i<local.length;i++){
        const a=local[i],b=local[(i+1)%local.length],cuts=[0,1];
        for(let j=1;j<slopes.length;j++)for(let k=0;k<j;k++){
          const u=slopes[j](a)-slopes[k](a),v=slopes[j](b)-slopes[k](b);
          if(u*v<0)cuts.push(u/(u-v));
        }
        cuts.sort((x,y)=>x-y);
        for(let k=1;k<cuts.length;k++){
          const v=mix(a,b,cuts[k-1]),q=mix(a,b,cuts[k]);
          const y=rise*Math.max(0,Math.min(...slopes.map(fn=>fn(v)))),h=rise*Math.max(0,Math.min(...slopes.map(fn=>fn(q))));
          if(Math.max(y,h)<.005||cuts[k]-cuts[k-1]<1e-6)continue;
          quad(S.brick,wallColor,[p(f,v[0],eave,v[1]),p(f,q[0],eave,q[1]),p(f,q[0],eave+h,q[1]),p(f,v[0],eave+y,v[1])]);
        }
      }
    }
    function oriented(r,g){
      let best=0,nx=0,nz=1;for(let i=0;i<r.length;i++){const b=r[(i+1)%r.length],a=r[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l>best){best=l;nx=dx/l;nz=dz/l;}}
      let u0=Infinity,d0=Infinity,u1=-Infinity,d1=-Infinity;
      for(const [x,z] of r){const u=x*nz-z*nx,d=x*nx+z*nz;u0=Math.min(u0,u);d0=Math.min(d0,d);u1=Math.max(u1,u);d1=Math.max(d1,d);}
      const u=(u0+u1)/2,d=(d0+d1)/2;return {f:fg(u*nz+d*nx,-u*nx+d*nz,nx,nz,g),w:u1-u0,l:d1-d0};
    }
    function hash(id){let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return h;}
    const namedColors={tan:0xe6cfb3,beige:0xf0e0c7,brown:0xa67c64,red:0xb87866,grey:0xb8b8ad,gray:0xb8b8ad,white:0xf3f1e8,black:0x60635f,green:0x809280,darkgreen:0x52685a,indianred:0xbd7167,blue:0x7a9fae,yellow:0xe8d8a2,ivory:0xf3e8c7};
    function colorTag(raw,otherwise){if(!raw)return otherwise;const r=String(raw).toLowerCase().trim();return /^#[0-9a-f]{6}$/.test(r)?parseInt(r.slice(1),16):namedColors[r]||otherwise;}
    function profile(b){
      const k=((b.kind||'')+' '+(b.material||'')+' '+(b.name||'')).toLowerCase(),seed=hash(b.id);
      if(/garage|parking| car park| ramp|parking deck/.test(k))return [S.garage,0xf2eee0];
      if(/hospital|medical research|clinical|health sciences|medical foundation/.test(k))return [S.hospital,0xd3c9b9];
      if(/greenhouse|conservatory|glasshouse/.test(k))return [S.glass,0xc7d6bb];
      if(/industrial|warehouse|heating|cooling plant|laboratory farm|maintenance|garage shed|livestock|physical plant/.test(k))return [S.workshop,0xc4c1b2];
      if(/apartments|residen|dormitory|hotel|hostel/.test(k))return [seed%3===0?S.precast:S.dorm,[0xeee4d4,0xebd4c6,0xd7c8ad][seed%3]];
      if(/detached|house|terrace|bungalow|residential|duplex/.test(k))return [S.house,[0xe5e0cc,0xf1e2cc,0xc6ced3,0xe0c6ae][seed%4]];
      if(/chapel|church|historic|agricultur|museum|veterinar|agronomy/.test(k))return [S.sash,0xe4d9c6];
      if(/sports|fitness|recreation|swim|arena|athletic|gymnasium|pavilion/.test(k))return [S.warehouse,0xdfd6c3];
      if(/research|science|discovery|laborat|engineering|comput|biology|business/.test(k))return [seed%3===0?S.glass:S.labs,[0xe9ddcc,0xe2d5c2,0xd9e2dd][seed%3]];
      if(/university|school|college|library|office|hall/.test(k))return [[S.office,S.sash,S.precast][seed%3],[0xe4ccb7,0xeedfc3,0xe5ddd1][seed%3]];
      if(/retail|commercial|restaurant|cafe|hotel/.test(k))return [S.office,0xf0d6bc];
      return [[S.office,S.precast,S.house][seed%3],[0xdac5b6,0xe9e1cd,0xd5dae0][seed%3]];
    }
    function estimate(b,shape){
      const h=+b.height;if(h>1&&h<200)return h;
      if(+b.levels)return Math.max(2.8,b.levels*(shape===S.house?2.90:3.6));
      return shape===S.house?6.1:shape===S.hospital?26:shape===S.warehouse?8.5:shape===S.garage?11:11.55;
    }
    function engineeringLink(b,ring,grade){
      // The mapped elevated connector meets both buildings at its two short
      // ends. LiDAR building returns put the centre of its roof at 29.50 m.
      const low=grade+b.minHeight,top=29.50;
      shell(ring,[],grade,top-grade,S.sheet,0xbdb8af,S.sheet,0xaaa9a2,b.minHeight,(f,len)=>{
        if(len<6)return;
        const band=top-low-.94;
        box(f,0,b.minHeight+.51+band*.5,.027,len-.19,band,.10,S.glass,0x9caeae);
        const n=Math.max(1,Math.round(len/1.66));
        for(let i=0;i<=n;i++)box(f,(len-.17)*(i/n-.5),b.minHeight+.51+band*.5,.092,.075,band,.09,S.flat,0x616667);
        box(f,0,b.minHeight+.49,.075,len,.12,.18,S.flat,0x797b76);
      });
      topPlane(ring,[],low,S.precast,0xaaa9a0);
      groundFootprints.set(b.id,[]);
    }
    function generic(b,r,holes,g){
      const [t,baseColor]=profile(b),h=estimate(b,t),c=colorTag(b.wallColor,baseColor),rc=colorTag(b.roofColor,0xb3afa5);
      const clearance=Math.max(0,Number(b.minHeight)||0);
      if(clearance>2){
        shell(r,holes,g,Math.max(h,clearance+.90),t,c,S.sheet,rc,clearance);
        topPlane(r,holes,g+clearance,S.precast,0xb0aca2);
        groundFootprints.set(b.id,[]);
        return;
      }
      const roofName=String(b.roofShape||window.FACADE_REGISTER.byId[b.id]?.roofForm||'').toLowerCase(),isRoof=/gabled|hipped|pyramidal|gambrel|mansard|half-hipped/.test(roofName);
      const pitched=isRoof||(!roofName&&t===S.house&&h<12&&r.length<10),rr=oriented(r,g);
      const area=Math.abs(r.reduce((s,a,i)=>{const v=r[(i+1)%r.length];return s+a[0]*v[1]-v[0]*a[1];},0))/2;
      const rectRoof=pitched&&!holes.length&&area>rr.w*rr.l*.76, rise=rectRoof?Math.min(h*.38,rr.w*.31,5):0;
      const modeledWalls=b.campus||window.BUILDING_PORTALS?.[b.id]?.length;
      const sections=window.MASS_SECTIONS[b.id];
      if(sections){
        for(const layer of sections){
          for(const outline of layer.walls){
            if(modeledWalls)walls.add(b,outline.ring,outline.holes,g,layer.top,layer.base);
            else shell(outline.ring,outline.holes,g,layer.top,t,c,S.sheet,rc,layer.base,null,false);
          }
          for(const cap of layer.lids)topPlane(cap.ring,cap.holes,g+layer.top,S.sheet,rc);
          for(const soffit of layer.soffits)topPlane(soffit.ring,soffit.holes,g+layer.base,S.precast,0xadaba3);
        }
        groundFootprints.set(b.id,sections.filter(layer=>layer.base<1.8).flatMap(layer=>layer.walls));
        return;
      }
      // Hiram Smith's steep tower cap is reconstructed from surveyed eave and ridge elevations.
      const measured=b.id==='w38953056'?null:roofs?.add(b.id,walls.wallColor(b));
      const bottom=measured!=null?Math.max(.7,measured-g):h-rise;
      if(focal?.addBase(b,r,holes,g,bottom))return;
      if(modeledWalls){
        walls.add(b,r,holes,g,bottom,0,true,measured!=null&&b.officialNumbers?.length?roofs:null);
        if(measured==null)topPlane(r,holes,g+bottom,pitched?S.slate:S.sheet,rc);
      }else{
        shell(r,holes,g,bottom,t,c,pitched?S.slate:S.sheet,rc,0,null,measured==null);
      }
      if(rectRoof&&measured==null)fittedRoof(r,rr,bottom,rise,/hip|pyramidal/.test(roofName),rc,c);
    }
    // Open parking deck on the north side of American Family Children's Hospital.
    // Fly Dane 2024 shows two opposing ramps and the clear eastern turn. Heights
    // are 2017 USGS class-6 pavement medians, in the scene's absolute datum.
    function hospitalParkingDeck(){
      const west=-2418.71,east=-2367.07,north=-270.33,seam=-254.87,south=-246.75;
      const spurWest=-2420.66,spurEast=-2416.71;
      // x, top of north parking aisle, top of southern return ramp.
      const stations=[[west,19.47,23.16],[-2405.2,19.30,22.49],[-2376.5,21.04,21.04],[east,21.15,21.15]];
      const floorColor=0x777a78,concrete=0xc7c5ba,edge=0xa9a79d;
      function slab(points,color=floorColor){
        quad(S.untextured,color,points,points.map(([x,,z])=>[x/3,z/3]));
      }
      function side(a,b,bottomA,bottomB,color=concrete){
        if(Math.max(a[1]-bottomA,b[1]-bottomB)<.005)return;
        quad(S.untextured,color,[[a[0],bottomA,a[2]],[b[0],bottomB,b[2]],b,a],
          [[0,0],[Math.hypot(a[0]-b[0],a[2]-b[2])/5,0],[Math.hypot(a[0]-b[0],a[2]-b[2])/5,(b[1]-bottomB)/3],[0,(a[1]-bottomA)/3]]);
      }
      function foundation(a,b){
        side(a,b,heightAt(a[0],a[2])-.48,heightAt(b[0],b[2])-.48);
      }
      function parapet(a,b,ix,iz,height){
        const A=[a[0],a[1]+height,a[2]],B=[b[0],b[1]+height,b[2]];
        const C=[B[0]+ix,B[1],B[2]+iz],D=[A[0]+ix,A[1],A[2]+iz];
        side(A,B,a[1],b[1]);side(C,D,b[1],a[1]);
        side(D,A,a[1],a[1]);side(B,C,b[1],b[1]);
        slab([A,B,C,D],edge);
      }
      for(let i=1;i<stations.length;i++){
        const [x,n0,s0]=stations[i-1],[X,n1,s1]=stations[i];
        slab([[x,n0,north],[x,n0,seam],[X,n1,seam],[X,n1,north]]);
        slab([[x,s0,seam],[x,s0,south],[X,s1,south],[X,s1,seam]]);
        side([x,s0,seam],[X,s1,seam],n0,n1);
        foundation([x,n0,north],[X,n1,north]);
        if(i<stations.length-1)parapet([x,s0,seam],[X,s1,seam],0,.21,.53);
        parapet([x,n0,north],[X,n1,north],0,.22,.71);
        // The southern slab abuts the hospital on the mapped shared edge.
        if(X>spurEast){
          const join=Math.max(x,spurEast),h=s0+(s1-s0)*(join-x)/(X-x);
          foundation([join,h,south],[X,s1,south]);
        }
      }
      foundation([east,21.15,north],[east,21.15,south]);
      foundation([west,19.47,north],[west,19.47,seam]);
      parapet([west,19.47,north],[west,19.47,seam],.23,0,.65);
      // At the west end the return joins a narrow deck along the hospital side.
      const westEnd=23.16;
      slab([[spurWest,westEnd,seam],[spurWest,westEnd,south],[west,westEnd,south],[west,westEnd,seam]]);
      foundation([spurWest,westEnd,seam],[west,westEnd,seam]);
      foundation([spurWest,westEnd,seam],[spurWest,westEnd,south]);
      const [, ,s1]=stations[1];
      const joinEast=westEnd+(s1-westEnd)*(spurEast-west)/(stations[1][0]-west);
      const spur=[[south,westEnd,joinEast],[-242.0,23.30,23.30],[-204.6,24.87,24.87],[-200.57,24.90,24.90]];
      for(let i=1;i<spur.length;i++){
        const [z,h,e]=spur[i-1],[Z,H,E]=spur[i];
        slab([[spurWest,h,z],[spurWest,H,Z],[west,H,Z],[west,h,z]]);
        slab([[west,h,z],[west,H,Z],[spurEast,E,Z],[spurEast,e,z]]);
        foundation([spurWest,h,z],[spurWest,H,Z]);foundation([spurEast,e,z],[spurEast,E,Z]);
        parapet([spurWest,h,z],[spurWest,H,Z],.18,0,.65);
      }
      foundation([spurWest,24.90,-200.57],[spurEast,24.90,-200.57]);
      // Stall paint follows the sloping deck. The 2024 overhead image shows a
      // short east-facing end row and north-facing bays along the divider.
      function surfaceY(x){
        const i=stations.findIndex(row=>row[0]>=x);
        if(i<=0)return stations[0][1];
        const [a,h]=stations[i-1],[b,H]=stations[i];
        return h+(H-h)*(x-a)/(b-a);
      }
      function stripe(x,z,X,Z){
        const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),ox=dz*.045/len,oz=-dx*.045/len;
        const coords=[[x-ox,z-oz],[x+ox,z+oz],[X+ox,Z+oz],[X-ox,Z-oz]];
        slab(coords.map(([u,v])=>[u,surfaceY(u)+.022,v]),0xedebe0);
      }
      for(let i=0;i<=10;i++){const x=-2405.85+i*2.83;stripe(x,-255.48,x,-260.47);}
      for(let i=0;i<=4;i++){const z=-268.18+i*2.82;stripe(west+.36,z,west+5.42,z);}
    }
    function markerPanel(f,u,y,d,w,h,text,background,foreground){
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=Math.max(80,Math.min(440,Math.round(768*h/w)));
      const ctx=canvas.getContext('2d');if(background){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);}
      ctx.fillStyle=foreground;ctx.font='bold '+Math.round(canvas.height*.68)+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,canvas.height*.51,canvas.width*.94);
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
      const geometry=new T.PlaneGeometry(w,h),m=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.9,transparent:!background,depthWrite:!!background});
      const mesh=new T.Mesh(geometry,m);mesh.position.fromArray(p(f,u,y,d));mesh.rotation.y=Math.atan2(f.nx,f.nz);group.add(mesh);
    }
    function field(f,w,l){
      const cn=document.createElement('canvas');cn.width=768;cn.height=1536;
      const c=cn.getContext('2d'),W=cn.width,H=cn.height;let yard=H/120;
      for(let j=0;j<24;j++){c.fillStyle=j%2?'#54854d':'#5a8d52';c.fillRect(0,j*5*yard,W,Math.ceil(5*yard));}
      for(const side of [0,1]){const s=side?110*yard:0;c.fillStyle='#922d3a';c.fillRect(0,s,W,10*yard);
        c.save();c.translate(W/2,s+5*yard);if(side)c.rotate(Math.PI);c.fillStyle='#faf4e4';c.font='bold 78px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('W I S C O N S I N',0,0,W*.92);c.restore();}
      c.fillStyle='#f7f5e6';c.fillRect(0,0,5,H);c.fillRect(W-5,0,5,H);
      for(let j=10;j<=110;j++){const y=j*yard;
        if(j%5===0)c.fillRect(0,y-1.5,W,3);else for(const x of [W*.015,W*.346,W*.65,W*.964])c.fillRect(x,y-1,14,2);
        if(j%10===0&&j>10&&j<110&&j!==60){const label=String(Math.min(j-10,110-j));for(const side of [-1,1]){
          c.save();c.translate(W*(side<0?.17:.83),y);c.rotate(-Math.PI*.5*side);c.font='bold 43px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,0);c.restore();}}
      }
      c.save();c.translate(W*.5,H*.5);c.rotate(Math.PI/2);c.font='italic bold 151px Georgia,serif';c.lineWidth=6;c.strokeStyle='#faf8e9';c.textAlign='center';c.textBaseline='middle';c.strokeText('W',0,0);c.fillStyle='#9a2838';c.fillText('W',0,0);c.restore();
      const tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
      const mesh=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:1}));
      mesh.rotation.x=-Math.PI/2;mesh.position.set(f.x,f.g+.24,f.z);mesh.receiveShadow=true;group.add(mesh);
    }
    function stadium(b,r,holes){
      const venue=bound(r),pitch=(expansion.areas||[]).find(a=>/Barry Alvarez Field/i.test(a.name||''));
      const pp=pitch?.ring?bound(pitch.ring):{x:venue.x-venue.w*.03,z:venue.z+venue.l*.046,w:49.28,l:110.45};
      const f=fg(pp.x,pp.z,0,1,heightAt(pp.x,pp.z)+.04),sections=64;
      const sgnpow=(x,pow)=>Math.sign(x)*Math.abs(x)**pow;
      function mark(a,k){
        const cx=sgnpow(Math.cos(a),.73),cz=sgnpow(Math.sin(a),.76),south=Math.max(0,(cz-.66)/.34);
        const rx=pp.w*.5+8+47*k,rz=pp.l*.5+8+(47-13*south)*k;
        return [cx*rx,cz*rz];
      }
      const xp=(ang,k,y)=>{const v=mark(ang,k);return p(f,v[0],y,v[1]);};
      const coll=[];
      for(let i=0;i<sections;i++){
        const a=i*2*Math.PI/sections,b=(i+1)*2*Math.PI/sections,mid=(a+b)/2,south=Math.max(0,(Math.sin(mid)-.77)/.23);
        const crest=18-7*south,risers=35;
        for(let j=0;j<risers;j++){
          const t0=j/risers,t1=(j+1)/risers,y=.83+j/risers*crest,up=.83+(j+1)/risers*crest;
          const stairs=i%5===0&&(i>3&&i<61),tt=stairs?S.stone:(south>.3||j<7?S.redSeat:S.seat);
          quad(tt,stairs?0xcac5b6:W,[xp(a,t0,y),xp(b,t0,y),xp(b,t1,y),xp(a,t1,y)],[[0,0],[1.90,0],[1.90,.13],[0,.13]]);
          quad(S.flat,stairs?0xadada4:(south>.3?0xb66162:0xb9b4a4),[xp(a,t1,y),xp(b,t1,y),xp(b,t1,up),xp(a,t1,up)]);
        }
        quad(S.stone,0xccb79c,[xp(a,1,-1),xp(b,1,-1),xp(b,1,crest+.88),xp(a,1,crest+.88)],[[0,0],[2,0],[2,4],[0,4]]);
        const near=mark(a,.08),far=mark(a,1),farB=mark(b,1),nearB=mark(b,.08);coll.push([near,far,farB,nearB].map(([x,z])=>[f.x+x,f.z+z]));
        if(Math.abs(Math.cos(mid))>.42){
          const dx=farB[0]-far[0],dz=farB[1]-far[1],w=Math.hypot(dx,dz);
          const flank=fg(f.x+(far[0]+farB[0])/2,f.z+(far[1]+farB[1])/2,dz/w,-dx/w,f.g);
          box(flank,0,crest+.73,.09,w+.12,.35,.48,S.stone,limestone);
          box(flank,w*.47,crest*.50,.12,.37,crest,.51,S.stone,0xd6c4a9);
          wall(flank,0,crest-1.45,.085,w*.42,.90,S.glass,0x9ca8a6,1,1);
          if(i%3===1)wall(flank,0,2.16,.094,Math.min(3.7,w*.64),3.96,S.vent,0x898b84,1,1);
        }
        // Cantilevered second deck along the west sideline; the east face
        // carries the glazed club/suite wall. The southern Field House stays visible.
        if(Math.cos(mid)<-.50){
          for(let j=0;j<16;j++){const t0=.62+j*.027,t1=t0+.027,y=19.0+j*.76;
            quad(S.seat,W,[xp(a,t0,y),xp(b,t0,y),xp(b,t1,y),xp(a,t1,y)],[[0,0],[1.95,0],[1.95,.2],[0,.2]]);
            quad(S.flat,0xb2a69c,[xp(a,t1,y),xp(b,t1,y),xp(b,t1,y+.76),xp(a,t1,y+.76)]);}
          quad(S.flat,0xbcb3a2,[xp(a,.62,18.10),xp(b,.62,18.10),xp(b,.62,19.02),xp(a,.62,19.02)]);
        }else if(Math.cos(mid)>.45){
          quad(S.glass,0xe0dcd0,[xp(a,1,18.0),xp(b,1,18.0),xp(b,1,27.35),xp(a,1,27.35)],[[0,0],[2.5,0],[2.5,3],[0,3]]);
          for(const y of [18.1,21.2,24.3,27.4])quad(S.flat,limestone,[xp(a,.99,y),xp(b,.99,y),xp(b,.99,y+.36),xp(a,.99,y+.36)]);
        }
      }
      field(f,pp.w,pp.l);groundFootprints.set(b.id,coll);
      const west=shifted(f,-79.9,0,-4.0,3);box(west,0,30.21,0,83.1,5.04,8.2,S.glass,0xd6e2df);box(west,0,32.87,0,84.1,.39,9.2,S.sheet,W);
      for(const side of [-1,1]){
        const goal=side*(pp.l*.5-.50);cylinder(f,0,.18,goal+side*1.1,.14,3.0,S.flat,0xecc949, .14,10);
        box(f,0,3.23,goal,5.66,.17,.17,S.flat,0xecc949);
        for(const u of [-2.82,2.82])cylinder(f,u,3.22,goal,.084,6.6,S.flat,0xecc949,.084,8);
      }
      const score=shifted(f,.0,0,-126);
      box(score,0,21.89,0,44.4,15.7,3.4,S.sheet,0xd3d0c7);
      wall(score,0,22.28,1.76,41.3,12.89,S.flat,0x3a4648);
      markerPanel(score,0,23.6,1.83,38.2,8.1,'W I S C O N S I N','#893745','#f2eee5');
      const back=shifted(score,0,0,-1.73,2);
      markerPanel(back,0,22.0,.02,34,3.6,'H O M E  O F  T H E','#b9b9b2','#393a36');
      markerPanel(back,0,18.32,.02,40,3.65,'WISCONSIN BADGERS','#b9b9b2','#393a36');
      // The north pavilion follows the surveyed arcing outer wall of the
      // stadium. It stands roughly 25 m ahead of the lip of the seating bowl.
      const northZ=venue.z0+.25;
      for(let i=-4;i<=4;i++){
        const x=i*6.78,slope=x*.0122,norm=Math.hypot(slope,1);
        const gate=fg(f.x+x,northZ+.0061*x*x,slope/norm,-1/norm,f.g);
        box(gate,0,5.94,-1.10,6.98,12.35,2.20,S.brick,0xe9b681);
        box(gate,0,12.2,-8.80,7.28,.51,17.85,S.stone,0xc3bcaa);
        wall(gate,0,3.09,.045,5.38,6.19,S.glass,0x79858b,1.0,1.4);
        const spring=6.15,inner=2.69;
        for(let j=0;j<14;j++){
          const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
          const arch=(q,r)=>p(gate,r*Math.cos(q),spring+r*Math.sin(q),.06);
          quad(S.flat,0x54616a,[p(gate,0,spring,.06),arch(a,inner),arch(b,inner)]);
          quad(S.stone,0xefc797,[arch(a,inner),arch(b,inner),arch(b,inner+.37),arch(a,inner+.37)]);
        }
        for(const u of [-2.86,2.86])box(gate,u,3.13,.08,.36,6.3,.40,S.stone,0xeac28f);
        for(const u of [-1.26,0,1.26])box(gate,u,3.02,.095,.075,6.03,.08,S.flat,0xb2b2a3);
        box(gate,0,3.38,.103,5.33,.12,.105,S.flat,0xc3c0b2);
      }
    }
    function fieldHouse(b,r,holes,g){
      const a=bound(r),f=fg(a.x,a.z,0,1,g),h=15.50;
      shell(r,holes,g,h,S.stone,0xe2cfaa,S.tile,0xa96952);
      hip(f,a.w*.997,a.l*.994,h,10.35,S.tile,0xbc7663,false);
      for(const dir of [0,2]){
        const end=shifted(f,0,0,dir?-a.l/2:a.l/2,dir);
        for(let j=-2;j<=2;j++){
          const u=j*8.60;wall(end,u,8.32,.19,4.96,5.92,S.glass,0xa4afaa);
          for(let i=0;i<14;i++){const p1=i*Math.PI/14,p2=(i+1)*Math.PI/14;
            const circ=(q,rad)=>p(end,u+Math.cos(q)*rad,11.25+Math.sin(q)*rad,.22);
            quad(S.glass,0xa4afaa,[p(end,u,11.25,.20),circ(p1,2.46),circ(p2,2.46)]);
            quad(S.flat,limestone,[circ(p1,2.47),circ(p2,2.47),circ(p2,2.82),circ(p1,2.82)]);}
          box(end,u,3.62,.0,2.83,4.36,.42,S.vent,0xa5a69c);
        }
        markerPanel(end,0,17.77,.27,3.7,3.8,'W','#8e3037','#e9d7b6');
      }
    }
    function kohl(b,r,holes,g){
      const bb=bound(r),h=16.9;
      shell(r,holes,g,h,S.stone,0xd4d0bf,S.sheet,0xa3a39c,0,(a,len)=>{
        const plaza=a.nz<-.24||a.nx<-.44;
        if(plaza&&len>1.6){
          gridGlass(a,0,3.53,len,10.82,.10,2.13,3.58);
          wall(a,0,1.70,.10,len,3.28,S.glass,0xc8b5a2,Math.max(1,len/3.2),1.0);
          box(a,0,3.42,.13,len+.13,.39,.58,S.flat,0x9d4a4a);
        }wall(a,0,16.14,.12,len+.09,1.42,S.sheet,aluminum,Math.max(1,len/4),1);
      });
      const f=fg(bb.x+3.4,bb.z+7,0,1,g);
      // Three descending roof levels follow the arena bowl; the original
      // building's curved north and northwest glass wall remains visible.
      box(f,0,20.51,0,bb.w*.76,7.1,bb.l*.72,S.sheet,0xd6d5d0);
      box(f,2.15,25.41,3.0,bb.w*.65,2.81,bb.l*.60,S.sheet,0xc1c6c8);
      const n=fg(bb.x+10.4,bb.z0-.40,.01,-.99995,g);
      box(n,0,14.29,-.13,27.94,2.34,.72,S.sheet,0xdfddd1);
      markerPanel(n,0,14.29,.29,26.37,2.08,'KOHL CENTER','#c4c3b9','#ad2530');
      // Red public-entry door leaves and a line of high transoms follow
      // the arc of the main plaza, where the curtain wall meets street grade.
      sides(r,(a,b,len,nx,nz)=>{
        const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
        if(nz>-.46||z>bb.z0+10||len<1.7)return;
        const f=fg(x,z,nx,nz,g),count=Math.max(1,Math.round(len/2.5));
        for(let i=0;i<count;i++){const u=(i+.5)*len/count-len/2;
          box(f,u,1.41,.155,Math.min(2.16,len/count-.15),2.72,.17,S.flat,0xa23c41);
          wall(f,u,1.65,.247,Math.min(1.82,len/count-.30),1.84,S.glass,0xb4c0bc);
          box(f,u,1.5,.253,.082,2.4,.09,S.flat,0x923d43);
        }
      });
    }
    function kellner(b,r,holes,g){
      const h=20.1,street=fg(-635.55,685.05,.613,.79,heightAt(-635.55,685.05));
      shell(r,holes,g,h,S.stone,0xe4d7bb,S.sheet,0x9c9d99,0,(a,len)=>{
        if(len<1.65)return;
        for(const y of [7.6,11.16,14.65,18.08]){
          wall(a,0,y,.067,len,1.76,S.glass,0xc8d2cf,Math.max(1,len/3.6),1);
          box(a,0,y-.91,.10,len+.03,.12,.25,S.flat,limestone);
        }
        if(a.nz<.30||a.nx<.23||a.z<660||a.x< -661)return;
        const rw=Math.min(1.61,len*.40);
        wall(a,0,1.58,.10,2*rw,3.22,S.glass,0x7e8582);
        for(let j=0;j<12;j++){
          const q=j*Math.PI/12,v=(j+1)*Math.PI/12;
          const edge=(t,r)=>p(a,r*Math.cos(t),3.19+r*Math.sin(t),.11);
          quad(S.flat,0x4f5656,[p(a,0,3.19,.11),edge(q,rw),edge(v,rw)]);
          quad(S.flat,limestone,[edge(q,rw),edge(v,rw),edge(v,rw+.21),edge(q,rw+.21)]);
        }
      });
      for(const side of [-1,1]){
        box(street,side*4.0,1.75,0,.78,3.50,.78,S.brick,0xe7c397);
        box(street,side*4.0,3.53,0,.93,.19,.93,S.stone,limestone);
        for(let i=0;i<14;i++){const u=side*(4.49+i*.26);box(street,u,1.04,0,.048,2.12,.08,S.flat,0x4a4d49);}
        for(const y of [.32,1.9])box(street,side*6.18,y,0,3.46,.074,.094,S.flat,0x4a4d49);
      }
      const cn=document.createElement('canvas');cn.width=768;cn.height=210;const c=cn.getContext('2d');
      c.strokeStyle='#323830';c.lineWidth=11;
      for(const v of [0,47]){c.beginPath();c.moveTo(26,141+v);c.quadraticCurveTo(383,-28+v,742,141+v);c.stroke();}
      c.fillStyle='#323830';c.textAlign='center';c.textBaseline='middle';c.font='bold 45px Georgia,serif';
      const letters='CAMP RANDALL';
      for(let j=0;j<letters.length;j++){const t=.105+.79*j/(letters.length-1),x=26+716*t,y=141-338*t*(1-t)+24;
        c.save();c.translate(x,y);c.rotate(Math.atan((-.472+.944*t)));c.fillText(letters[j],0,0);c.restore();}
      const tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
      const sign=new T.Mesh(new T.PlaneGeometry(8.5,2.32),new T.MeshStandardMaterial({map:tx,alphaTest:.35,side:T.DoubleSide}));
      sign.rotation.y=Math.atan2(street.nx,street.nz);sign.position.fromArray(p(street,0,4.34,0));group.add(sign);
      markerPanel(street,0,3.79,.018,1.19,.47,'GATE 1','#8e3439','#e9e4d2');
    }
    function unionSouth(b,r,holes,g){
      const bb=bound(r),h=16.35;
      shell(r,holes,g,h,S.brick,0xc7af93,S.sheet,0xa49780,0,(f,len)=>{
        if((f.nz<-.46||f.nx>.58)&&len>5){
          const n=Math.max(1,Math.round(len/6.36)),step=len/n;
          wall(f,0,8.13,.12,len,13.7,S.glass,0xbac1b8,n*1.54,3.04);
          for(let i=0;i<n;i++){const u=(i+.50)*step-len/2;
            box(f,u,7.44,.43,1.03,14.85,.92,S.stone,0xd9bd91);}
          for(const y of [4.53,11.50,15.39])box(f,0,y,.66,len+.13,.57,1.56,S.sheet,0x826d5f);
        }
      });
      // The hotel rises behind the curved face of the plaza, and the train-
      // side porch follows the diagonal north boundary rather than the grid.
      const upper=r.map(([x,z])=>[bb.x+(x-bb.x)*.83,bb.z+(z-bb.z)*.83]);
      shell(upper,[],g,23.35,S.dorm,0xdfd0b5,S.sheet,0x8d7f70,h);
      const north=fg(bb.x-8,bb.z0+17.4,.414,-.91,g);
      box(north,0,15.43,-2.51,72.4,1.17,9.8,S.sheet,0x947c68);
      for(let k=-5;k<=5;k++)box(north,k*6.4,7.23,.31,1.12,14.42,1.37,S.stone,0xdac09b);
      const east=fg(bb.x1-.5,bb.z1-14,1,.02,g);
      wall(east,0,9.88,.35,11.2,17.09,S.stone,limestone,2,4);markerPanel(east,0,10.37,.4,8.71,1.24,'UNION SOUTH','#c7bda8','#49453f');
    }
    function agricultural(b,r,holes,g){
      const bb=bound(r),f=fg(-511.8,-56.81,.0052,.9999865,g),h=14.9;
      const floor=ground.porchHeight-g;
      // Map the projecting columned porch apart from the main masonry wall.
      const rr=r.map(([x,z])=>[x,Math.abs(x-bb.x)<8.40&&z>bb.z1-5.20?bb.z1-5.27:z]);
      const porchFront=[[-518.51,-56.78],[-505.09,-56.85]];
      const porch=[...porchFront,[-505.11,-62.04],[-518.54,-61.97]];
      // Visitors can cross the colonnade up to the recessed doors.
      groundFootprints.set(b.id,[{ring:clean(rr),holes}]);
      surface.addWalkable(porch,ground.porchHeight,3);
      topPlane(porch,[],ground.porchHeight,S.stone,0xd8cfb7);
      sides(porch,(a,b,l,nx,nz)=>{
        if(nz>.95)return;
        const edge=fg((a[0]+b[0])/2,(a[1]+b[1])/2,nx,nz,g);
        const low=Math.min(heightAt(...a),heightAt(...b))-g-.12;
        wall(edge,0,(floor+low)/2,0,l,floor-low,S.stone,0xbab09c,l/2,1);
      });
      shell(rr,holes,g,h,S.buff,0xf1d7af,S.sheet,0xad9d85,0,(a,len)=>{
        if(len>2.6){
          const n=Math.max(1,Math.round(len/3.07)),pitch=len/n,w=Math.min(1.42,pitch*.55);
          for(let j=0;j<n;j++){
            const u=(j+.5)*pitch-len/2;
            for(const y of [1.83,5.85,9.68,13.29]){
              const nearPorch=a.nz>.85&&Math.abs(a.x+u-bb.x)<8.25&&a.z>bb.z1-7;
              if(nearPorch&&y<11.8)continue;
              box(a,u,y,.04,w+.20,2.25,.16,S.stone,0xc3ad8f);
              gridGlass(a,u,y-.98,w,1.96,.135,.72,.98);
              box(a,u,y-1.10,.13,w+.30,.14,.30,S.stone,limestone);
            }
          }
        }
        if(len>1.08)for(const y of [3.24,11.80,14.65])box(a,0,y,.07,len+.12,.24,.31,S.stone,limestone);
      });
      const roof=shifted(f,0,0,-15.49);hip(shifted(roof,0,0,0,1),21.3,bb.w*.986,h,3.0,S.tile,0xb9755c);
      for(const x of [-17.44,16.75]){box(f,x,16.96,-12.73,2.39,4.27,2.17,S.brick,0xd6b293);box(f,x,19.15,-12.73,2.80,.29,2.56,S.stone,limestone);}
      for(const x of [-6.48,-2.15,2.15,6.48]){
        cylinder(f,x,floor,-.78,.63,.29,S.flat,limestone);cylinder(f,x,floor+.29,-.78,.52,10.82-floor-.29,S.flat,limestone,.43);
        const post=p(f,x,0,-.78);
        groundFootprints.get(b.id).push({ring:Array.from({length:12},(_,i)=>[post[0]+.54*Math.cos(i*Math.PI/6),post[2]+.54*Math.sin(i*Math.PI/6)]),holes:[]});
        box(f,x,11.05,-.78,1.24,.54,1.23,S.stone,limestone);
      }
      box(f,0,11.97,-2.09,16.11,1.48,5.80,S.stone,limestone);
      for(const u of [-4.2,0,4.2]){
        gridGlass(f,u,floor,2.50,5.20,-5.01,1.25,2.60);
        glassDoors(f,u,floor,-4.87);
      }
      const end=shifted(f,0,0,-31.9);box(end,0,15.46,0,19.0,.79,10.3,S.tile,0xb47961);
    }
    function dome(f,u,base,d,r,rise,t,c,n=24){
      for(let i=0;i<n;i++)for(let j=0;j<7;j++){
        const dp=(a,h)=>p(f,u+Math.cos(a)*r*Math.cos(h),base+rise*Math.sin(h),d+Math.sin(a)*r*Math.cos(h));
        const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,hh=j*Math.PI/14,hi=(j+1)*Math.PI/14;
        quad(t,c,[dp(a,hh),dp(b,hh),dp(b,hi),dp(a,hi)],[[0,0],[1,0],[1,1],[0,1]]);
      }
    }
    function observatory(b,r,holes,g){
      const bb=bound(r),f=fg(bb.x,bb.z,0,1,g);
      shell(r,holes,g,4.84,S.sash,0xe4d1a9,S.slate,0x9eaaa3);
      const x=bb.x0+13.72,z=bb.z0+13.03,a=fg(x,z,0,1,g);
      cylinder(a,0,3.76,0,5.03,2.58,S.stone,limestone);
      cylinder(a,0,6.33,0,5.17,.33,S.flat,0x879b98);
      dome(a,0,6.65,0,5.15,4.64,S.sheet,0xbfc8c0,32);
      // The telescope slit runs over the dome, with two raised shutter edges.
      for(const u of [-.64,.64])for(let j=0;j<16;j++){
        const q0=-Math.PI/2+j*Math.PI/16,q1=q0+Math.PI/16;
        quad(S.flat,0x71847e,[p(a,u-.09,6.72+4.67*Math.cos(q0),5.13*Math.sin(q0)),p(a,u+.09,6.72+4.67*Math.cos(q0),5.13*Math.sin(q0)),p(a,u+.09,6.72+4.67*Math.cos(q1),5.13*Math.sin(q1)),p(a,u-.09,6.72+4.67*Math.cos(q1),5.13*Math.sin(q1))]);}
      hip(shifted(f,12.93,0,-2.12),9.62,14.2,4.83,2.19,S.slate,0x8c9a93);
    }
    function dairy(b,r,holes,g){
      const bb=bound(r),f=fg(bb.x,bb.z,0,1,g),h=5.15;
      shell(r,holes,g,h,S.sash,0xe7d7c0,S.slate,0x8b8f82);
      const roof=shifted(f,-6.20,0,3.1,1);hip(roof,20.9,36.11,h,7.66,S.slate,0x737c75,false);
      for(const u of [-32.8,32.8])hip(shifted(f,u,0,10.1),12.78,20.7,h,4.12,S.slate,0x768077,false);
      const drum=fg(bb.x0+47.43,bb.z0+4.85,0,1,g);
      cylinder(drum,0,.03,0,3.93,10.95,S.brick,0xdbb591,3.93,22);
      cylinder(drum,0,11,0,4.22,6.22,S.slate,0x768575,.04,22);
    }
    function stock(b,r,holes,g){
      const bb=bound(r),f=fg(bb.x,bb.z0+.20,0,-1,g),h=6.4;
      shell(r,holes,g,h,S.brick,0xdac9b0,S.slate,0x707d68);
      hip(shifted(f,0,0,-24,1),34.0,bb.w*.987,h,8.25,S.slate,0x627665,false);
      for(const u of [-8.35,8.35]){
        const a=shifted(f,u,0,-.40);wall(a,0,5.41,.19,8.21,4.69,S.glass,0xd4e0d5,2.11,2.02);
        quad(S.glass,0xd0dbd0,[p(a,-4.20,7.77,.21),p(a,4.20,7.77,.21),p(a,0,12.95,.21)],[[0,0],[2.6,0],[1.3,1.8]]);
        hip(shifted(a,0,0,-5),8.53,10.45,7.77,5.23,S.slate,0x697a6a,false);
      }
    }
    function hospital(b,r,holes,g){
      const bb=bound(r),h=estimate(b,S.hospital),base=Math.max(13.8,Math.min(20,h*.54));
      shell(r,holes,g,base,S.hospital,0xd4b9a9,S.sheet,0xaaaba5);
      // The inpatient blocks are rotated with the medical complex and rise
      // in steps above its continuous lower diagnostic and outpatient podium.
      const clip=(poly,nx,nz,k)=>{
        const next=[];for(let i=0;i<poly.length;i++){const a=poly[i],bb=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*nz-k,db=bb[0]*nx+bb[1]*nz-k;
          if(da<.00001)next.push(a);if((da<0)!==(db<0)){const t=da/(da-db);next.push([a[0]+(bb[0]-a[0])*t,a[1]+(bb[1]-a[1])*t]);}}return next;
      };
      const angle=.765,nx=Math.cos(angle),nz=Math.sin(angle),u=bb.x*nx+bb.z*nz;
      const tall=Math.max(32.5,Math.min(48,h));
      for(const [offset,width,top] of [[-61,31,tall-4.4],[-16,34,tall],[32,27,tall-3.0],[72,22,tall-7.0]]){
        let a=clip(r,nx,nz,u+offset+width/2);a=clip(a,-nx,-nz,-u-offset+width/2);if(a.length<3)continue;
        const pc=bound(a);const reduced=a.map(([x,z])=>[pc.x+(x-pc.x)*.916,pc.z+(z-pc.z)*.90]);
        shell(reduced,[],g,top,S.office,0xccaa96,S.sheet,0xb8b8b0,base);
        const mech=reduced.map(([x,z])=>[pc.x+(x-pc.x)*.47,pc.z+(z-pc.z)*.38]);shell(mech,[],g,top+3.35,S.vent,0xa9a49a,S.sheet,0xa4a6a1,top);
      }
    }
    function specialScience(b,r,hole,g,style){
      const bb=bound(r);
      if(style==='research'){
        const h=Math.max(25,Math.min(48,estimate(b,S.hospital)));
        shell(r,hole,g,h,S.hospital,0xd8c4ad,S.sheet,0xbeb9ac,0,(f,len)=>{
          if(len<3)return;for(let k=3.2;k<h-.3;k+=3.65)wall(f,0,k,.115,len,.85,S.glass,0x667788,Math.ceil(len/4),.5);
        });return;
      }
      if(style==='boathouse'){
        const h=9.1; shell(r,hole,g,h,S.brick,0xccb99d,S.sheet,0xafb5a5,0,(f,len)=>{
          if(f.nz<-.55&&len>4){const n=Math.max(1,Math.round(len/6.20));for(let i=0;i<n;i++)wall(f,(i+.5)*len/n-len/2,2.35,.10,len/n-.70,4.12,S.vent,0xd0cbc0);}
        });hip(shifted(fg(bb.x,bb.z,0,1,g),0,0,0,1),bb.l*.92,bb.w*.92,h,3.40,S.slate,0x939c8d);return;
      }
      generic(b,r,hole,g);
    }
    function additional(b,r,holes,g,kind){
      const bb=bound(r),f=fg(bb.x,bb.z,0,1,g);
      if(kind==='dejope'){
        const h=18.1;
        shell(r,holes,g,h,S.dorm,0xe1c5a8,S.slate,0x87947c,0,(face,len)=>{
          if(len>3){wall(face,0,2.34,.09,len,4.48,S.glass,0xc5cec4,len/3.8,1);box(face,0,4.84,.13,len+.10,.32,.45,S.stone,limestone);}
        });
        for(const side of [-1,1]){box(f,bb.w*side*.25,h+.20,0,bb.w*.25,.25,6.66,S.sheet,0x899b87);
          box(f,bb.w*side*.25,h+.45,0,bb.w*.13,.24,3.19,S.glass,0x7d9093);}return;
      }
      if(kind==='ice'||kind==='rec'){
        const h=kind==='ice'?16.8:20.1;
        shell(r,holes,g,h,kind==='ice'?S.stone:S.labs,kind==='ice'?0xd2c5ab:0xd4d2c5,S.sheet,0xb4b5b0,0,(a,len)=>{
          if(len<3.20)return;
          if(a.nx>.58||a.nz<-.65){
            wall(a,0,h*.54,.083,len,h*.74,S.glass,kind==='ice'?0xcecbc0:0xc5d1ce,len/4.9,h/3.7);
            if(kind==='rec')for(let j=0;j<len;j+=5.50)box(a,-len/2+j+.31,h*.56,.25,.27,h*.76,.80,S.flat,0x9d7869);
          }
          box(a,0,h-.07,.11,len+.09,.53,.65,S.sheet,aluminum);
        });
        const sign=fg(bb.x,bb.z0+.07,0,-1,g);markerPanel(sign,0,h*.70,.10,kind==='ice'?16.5:21,1.70,kind==='ice'?'LaBAHN ARENA':'NICHOLAS RECREATION CENTER','#bfbfb4','#753e3d');return;
      }
      const h=12.2;
      shell(r,holes,g,h,S.labs,0xdec7ab,S.sheet,0xa6a595);
      const f1=fg(bb.x+bb.w*.19,bb.z+bb.l*.11,0,1,g);box(f1,0,15.85,0,bb.w*.18,7.32,bb.l*.34,S.warehouse,0xe0d2ba);
    }
    // The post-lidar buildings have published as-built photos and current UW outlines.
    function gridGlass(f,u,base,width,height,depth,bay=2.1,storey=3.8){
      wall(f,u,base+height/2,depth,width,height,S.glass,0xa6bdc5,Math.max(1,Math.round(width/bay)),Math.max(1,Math.round(height/storey)));
      const cols=Math.max(1,Math.round(width/bay)),rows=Math.max(1,Math.round(height/storey));
      for(let i=0;i<=cols;i++)wall(f,u-width/2+width*i/cols,base+height/2,depth+.035,.085,height,S.flat,0x455259);
      for(let i=0;i<=rows;i++)wall(f,u,base+height*i/rows,depth+.048,width,.13,S.flat,0x475258);
    }
    function glassDoors(f,u,base,depth){
      const width=2.65,height=2.45;
      box(f,u,base+height/2,depth,width+.16,height+.13,.19,S.flat,0x394046);
      gridGlass(f,u,base+.07,width,height-.12,depth+.109,1.3,2.6);
      for(const side of [-1,1])box(f,u+side*.15,base+1.12,depth+.19,.045,.63,.075,S.flat,0xcad0ce);
    }
    const entryHeight=(x,z)=>heightAt(x,z)+.035;
    function entryPaving(r){
      for(const face of ground.pavingTriangles(r)){
        quad(S.stone,0xc2bdb3,face.map(([x,z])=>[x,entryHeight(x,z),z]),face.map(([x,z])=>[x/5,z/5]));
      }
      surface.addWalkable(r,entryHeight,2);
    }
    function levy(b,r,holes,g){
      const brick=0xc28578,stone=0xe2cdaf,h=22.8,arcade=8.2;
      const edge=[241.65,341.7],inside=[220.9,341.3],jamb=[221,334.32];
      const baseRing=[...r.slice(0,5),edge,inside,jamb,...r.slice(7)];
      groundFootprints.set(b.id,[baseRing]);
      entryPaving([edge,r[5],r[6],jamb,inside]);
      shell(baseRing,[],g,arcade,S.stone,stone,S.stone,stone,0,(f,len,foot)=>{
        const signWall=f.nz<-.9&&f.z>340&&f.x>215;
        if(signWall){
          wall(f,0,(arcade+foot)/2,0,len,arcade-foot,S.stone,stone,len/2.2,2);
          markerPanel(f,-len*.16,3.9,.035,8.2,.86,'IRVING & DOROTHY',null,'#332e2a');
          markerPanel(f,-len*.16,2.97,.035,6.6,.80,'LEVY HALL',null,'#332e2a');
        }else if(len>7){
          gridGlass(f,0,Math.max(-.3,foot),len,arcade+.3,0,2.2);
          const drops=Math.max(1,Math.floor(len/12));
          for(let n=0;n<drops;n++)box(f,((n+.5)/drops-.5)*len,arcade/2,.01,.65,arcade,.65,S.stone,stone);
        }else return;
        return false;
      },false);
      const doorWall=fg((jamb[0]+inside[0])/2,(jamb[1]+inside[1])/2,1,.014,g);
      glassDoors(doorWall,0,entryHeight(doorWall.x,doorWall.z)-g,.16);
      topPlane([edge,r[5],r[6],jamb,inside],[],g+arcade,S.stone,stone);
      shell(r,holes,g,h,S.brick,brick,S.sheet,0xb8bab7,arcade,(f,len)=>{
        wall(f,0,(h+arcade)/2,0,len,h-arcade,S.brick,brick,len/3.1,(h-arcade)/3.1);
        const count=Math.max(1,Math.round(len/4.45));
        for(let col=0;col<count;col++){
          const u=((col+.5)/count-.5)*len;
          const x=p(f,u,0,0)[0],curtain=f.nz<-.9&&x>181&&x<207;
          if(curtain){gridGlass(f,u,arcade,len/count,h-arcade-3.6,.025,2);gridGlass(f,u,h-2.95,1.4,2.45,.025);continue;}
          if(len/count<2.0)continue;
          for(const [sill,height] of [[arcade+1,4.25],[arcade+6.5,3.85],[h-3.0,2.42]]){
            const w=Math.min(len/count*.57,2.15);
            wall(f,u,sill+height/2,.022,w+.18,height+.15,S.flat,0x5e4e4b);
            gridGlass(f,u,sill,w,height,.045,2.7);
          }
        }
        return false;
      });
      box(fg(202,357,0,1,g),0,h+1.2,0,49,2.4,15,S.sheet,0xb5b9b7);
    }
    function bakke(b,r,holes,g){
      const h=17.8,metal=0xb5b9bb;
      shell(r,holes,g,h,S.sheet,metal,S.sheet,0xc6c8c6,0,(f,len,foot)=>{
        const entrance=f.x>-1344&&f.x<-1314&&f.z>-205;
        const hall=f.x>-1295&&f.nz<.25;
        wall(f,0,(foot+h)/2,0,len,h-foot,S.sheet,metal,len/2.7,h/3.5);
        if(hall){
          gridGlass(f,0,11.9,len,3.95,.055,2.5);
        }else{
          for(const [bottom,height] of [[.22,3.96],[5.65,3.05],[11.05,4.80]]){
            gridGlass(f,0,bottom,len,height,.11,2.45);
            box(f,0,bottom+height+.31,.18,len+.02,.63,entrance?.85:.39,S.sheet,0x929da1);
            if(entrance)horizontal(f,0,bottom+height-.03,.21,len,.85,S.flat,0xb37c45);
          }
        }
        return false;
      });
      entryPaving(r.filter(([x,z])=>x>=-1344.2&&x<=-1310&&z>-203&&z<-183));
      glassDoors(fg(-1329.82,-201.28,.035,1,g),0,entryHeight(-1329.82,-201.28)-g,.16);
      glassDoors(fg(-1381.4,-184.10,-.008,1,g),0,entryHeight(-1381.4,-184.10)-g,.16);
      const upper=[[-1313,-268],[-1236,-267],[-1236,-236],[-1274,-232],[-1312,-236]];
      shell(upper,[],g,22.0,S.vent,0xaeb4b2,S.sheet,0xc0c4c3,h);
    }
    const teachingFacade=window.buildTeachingFacades({box,quad,p,fg,sides,glassDoors,S,roofs,heightAt});
    const special={
      ...window.engineeringDistrictExteriors({p,fg,shifted,quad,wall,box,glassDoors,sides,S,roofs,heightAt,groundFootprints}),
      'Levy Hall':levy,'Bakke Recreation & Wellbeing Center':bakke,
      'Camp Randall Stadium':stadium,'Field House':fieldHouse,'Kellner Hall':kellner,'Kohl Center':kohl,'Union South':unionSouth,'Agricultural Hall':agricultural,
      'UW Health University Hospital':hospital,'Dairy Barn':dairy,'Stock Pavilion':stock,'Washburn Observatory':observatory,
      'Wisconsin Institutes for Medical Research':(b,r,h,g)=>specialScience(b,r,h,g,'research'),
      ...window.discoveryDistrictExteriors({fg,p,wall,box,quad,shell,S,entryHeight,heightAt,groundFootprints}),
      'Porter Boathouse':(b,r,h,g)=>specialScience(b,r,h,g,'boathouse'),
      'Dejope Residence Hall':(b,r,h,g)=>additional(b,r,h,g,'dejope'),
      'LaBahn Arena':(b,r,h,g)=>additional(b,r,h,g,'ice'),'Nicholas Recreation Center':(b,r,h,g)=>additional(b,r,h,g,'rec'),
      'Babcock Hall':(b,r,h,g)=>additional(b,r,h,g,'dairyPlant')
    };
    function shelter(b,r,g){
      const transit=window.FACADE_REGISTER.byId[b.id]?.structureForm==='transit-shelter';
      const h=transit?3.35:Math.min(8,Math.max(3.35,estimate(b,S.warehouse))),coll=[];
      for(const [x,z] of r){
        const f=fg(x,z,0,1,g);box(f,0,h*.5,0,.22,h,.22,S.flat,iron);
        coll.push([[x-.11,z-.11],[x+.11,z-.11],[x+.11,z+.11],[x-.11,z+.11]]);
      }
      topPlane(r,[],g+h,S.sheet,0xb0aaa1);groundFootprints.set(b.id,coll);
    }
    for(const b of expansion.buildings||[]){
      if(!b.ring||b.ring.length<3||handled.has(b.id))continue;
      const r=clean(b.ring);if(r.length<3)continue;
      const bb=bound(r),holes=(b.holes||[]).map(clean).filter(q=>q.length>2);
      const levels=[];for(let j=0;j<r.length;j+=Math.max(1,Math.floor(r.length/12)))levels.push(heightAt(...r[j]));
      levels.sort((a,b)=>a-b);const g=levels[Math.floor(levels.length*.50)];if(!Number.isFinite(g))continue;
      batch=bucket(bb.x,bb.z);
      if(b.id==='w295278461')engineeringLink(b,r,g);
      else if(b.id==='w870590652')hospitalParkingDeck();
      else if(special[b.name])special[b.name](b,r,holes,g);
      else if(/^(roof|carport|canopy)$/.test(b.kind||'')||window.FACADE_REGISTER.byId[b.id]?.structureForm==='transit-shelter')shelter(b,r,g);
      else if(b.kind==='bridge')generic({...b,minHeight:b.minHeight||4.2,height:b.height>8?b.height:8.0},r,holes,g);
      else if(!teachingFacade(b,r,holes,g))generic(b,r,holes,g);
      handled.add(b.id);
    }
    for(const [key,b] of tiles){if(!b.p.length)continue;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setAttribute('campusTile',new T.Float32BufferAttribute(b.t,1));
      geo.computeVertexNormals();geo.computeBoundingSphere();const m=new T.Mesh(geo,material);m.name='Exterior district '+key;m.castShadow=m.receiveShadow=true;group.add(m);
    }
    return {handled,groundFootprints};
  };
})();

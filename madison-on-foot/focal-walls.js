/* Modeled window assemblies on the surveyed massing of ERB and WEI;
   the 1890s Hiram Smith Hall is reconstructed from its historic elevations. */
(() => {
  'use strict';
  window.createFocalWalls=function(T,scene,heightAt){
    const ids={research:'w56997837',energy:'w193490363',smith:'w38953056'},groups=new Map(),mats=new Map(),colors=new Map();
    const root=new T.Group();root.name='Engineering and agricultural building facades';root.userData.flightObstacle=true;
    const pale=0xd9cdb1,concrete=0xc2bba3,metal=0x8e9795,dark=0x4b504c,glass=0x566b6d,
      wood=0xe3dec8,redtile='clay-tile',brick=0xc4ab7e,pebble=0xa99c83;
    let current='';
    const f=(x,z,nx=0,nz=1)=>({x,z,nx,nz});
    const p=(a,u,y,d)=>[a.x+a.nz*u+a.nx*d,y,a.z-a.nx*u+a.nz*d];
    function turn(a,u,d,s=0){const e=p(a,u,0,d),r=s*Math.PI*.5;
      return f(e[0],e[2],a.nx*Math.cos(r)+a.nz*Math.sin(r),a.nz*Math.cos(r)-a.nx*Math.sin(r));}
    function patch(s,points,uv=[[0,0],[1,0],[1,1],[0,1]]){
      const tx=s===glass?'glazing':typeof s==='string'?s:'base',c=typeof s==='number'?s:0xffffff,key=current+' '+tx;
      if(!groups.has(key))groups.set(key,{p:[],c:[],uv:[],tx});
      if(!colors.has(c)){const color=new T.Color(c);colors.set(c,[color.r,color.g,color.b]);}
      const b=groups.get(key);for(const j of points.length===3?[0,1,2]:[0,1,2,0,2,3]){b.p.push(...points[j]);b.c.push(...colors.get(c));b.uv.push(...uv[j]);}
    }
    function panel(a,u,y,d,w,h,s,rx=1,ry=1){
      if(w<=0||h<=0)return;
      patch(s,[p(a,u-w/2,y-h/2,d),p(a,u+w/2,y-h/2,d),p(a,u+w/2,y+h/2,d),p(a,u-w/2,y+h/2,d)],[[0,0],[rx,0],[rx,ry],[0,ry]]);
    }
    function box(a,u,y,d,w,h,l,s){
      const v=turn(a,u,d);for(const [side,ww,dd] of [[0,w,l/2],[1,l,w/2],[2,w,l/2],[3,l,w/2]]){
        const tile=s==='sandstone'?1.45:s==='engineering-brick'?2.1:0;panel(turn(v,0,0,side),0,y,dd,ww,h,s,tile?ww/tile:1,tile?h/tile:1);}
      for(const yy of [y-h/2,y+h/2])patch(s,[p(v,-w/2,yy,l/2),p(v,w/2,yy,l/2),p(v,w/2,yy,-l/2),p(v,-w/2,yy,-l/2)]);
    }
    function sides(r,fn,inside=false){
      const sign=(r.reduce((v,a,i)=>{const b=r[(i+1)%r.length];return v+a[0]*b[1]-b[0]*a[1];},0)>0?1:-1)*(inside?-1:1);
      for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        if(len>.04)fn(f((a[0]+b[0])/2,(a[1]+b[1])/2,sign*dz/len,-sign*dx/len),len);}
    }
    function bayLoop(w,pitch,fn){const count=Math.max(1,Math.round(w/pitch));for(let i=0;i<count;i++)fn((i+.5)*w/count-w/2,w/count);}
    function windowFrame(a,u,y,d,w,h,style){
      const historic=style==='smith',trim=historic?wood:dark,edge=historic?.09:.064;
      box(a,u,y,d,w+.09,h+.09,.09,dark);
      panel(a,u,y,d+.051,w,h,glass);
      for(const side of [-1,1]){
        box(a,u+side*(w-edge)/2,y,d+.077,edge,h,.105,trim);
        box(a,u,y+side*(h-edge)/2,d+.077,w,edge,.105,trim);
      }
      const columns=historic?(w>1.08?2:1):Math.max(1,Math.round(w/1.30));
      for(let i=1;i<columns;i++)box(a,u+w*(i/columns-.5),y,d+.071,.045,h,.076,trim);
      box(a,u,y+(historic?.07:.20)*h,d+.077,w,historic?.088:.050,.08,trim);
      if(historic){
        box(a,u,y-h/2-.063,d+.087,w+.22,.11,.23,pale);
        box(a,u,y+h*.31,d+.065,w,.032,.065,wood);
      }
    }
    const grip=(a,u,y,d,w,h)=>windowFrame(a,u,y,d,w,h,'metal');
    function smithArch(a,u,base,d,w,h){
      const spring=base+h-.31,radius=w/2,top=.31;
      windowFrame(a,u,(base+spring)/2,d,w,spring-base,'smith');
      for(let i=0;i<16;i++){
        const v=(j,rx,ry,depth)=>p(a,u+Math.cos(Math.PI*j/16)*rx,spring+Math.sin(Math.PI*j/16)*ry,depth);
        patch(glass,[p(a,u,spring,d+.05),v(i,radius,top,d+.05),v(i+1,radius,top,d+.05)]);
        patch(i%3===0?0xad956d:brick,[v(i,radius,top,d+.18),v(i,radius+.15,top+.15,d+.18),
          v(i+1,radius+.15,top+.15,d+.18),v(i+1,radius,top,d+.18)]);
        patch(pale,[v(i,radius,top,d+.05),v(i,radius,top,d+.18),v(i+1,radius,top,d+.18),v(i+1,radius,top,d+.05)]);
      }
      box(a,u,spring+.14,d+.10,.057,.28,.08,wood);
    }
    function doors(a,y,w,count){
      box(a,0,y+1.75,.11,w+.39,3.59,.30,0x626964);
      bayLoop(w,w/count,(u,bay)=>{grip(a,u,y+1.54,.285,bay-.13,2.93);box(a,u+.19,y+1.05,.32,.40,.055,.065,pale);});
      box(a,0,y+3.58,.64,w+.96,.25,1.50,metal);
    }
    function announce(a,u,y,d,w,h,label,fg,bg){
      const c=document.createElement('canvas');c.width=704;c.height=Math.max(60,Math.min(290,Math.round(c.width*h/w)));const ctx=c.getContext('2d');
      if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);}ctx.fillStyle=fg;ctx.font='bold '+Math.round(c.height*.68)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,c.width*.5,c.height*.51,c.width*.94);
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,alphaTest:.35,side:T.DoubleSide}));
      m.position.fromArray(p(a,u,y,d));m.rotation.y=Math.atan2(a.nx,a.nz);root.add(m);
    }
    function research(r,holes,g,y){
      for(const [j,ring] of [r,...holes].entries())sides(ring,(a,w)=>{
        const lo=Math.min(g-.7,heightAt(a.x,a.z)-.38);
        panel(a,0,(lo+y)/2,0,w,y-lo,'engineering-brick',w/1.72,(y-lo)/1.9);
        if(w>3.6){bayLoop(w,3.93,(u,bay)=>{grip(a,u,g+2.60,.04,bay*.71,1.61);});box(a,0,y-.16,.12,w+.09,.34,.46,concrete);}
      },j>0);
      const west=-624.84,width=31.70;
      // Both tall exposed elevations have five major bays between projecting ribs.
      for(const south of [false,true]){
        const z=south?283.49:259.05,a=f((west*2+width)/2,z,0,south?1:-1);
        for(let i=0;i<=5;i++){
          const u=width*(i/5-.5),lo=y+.14,top=73.68;
          box(a,u,(lo+top)/2,-.32,.50,top-lo,1.76,0xc9b694);
          box(a,u,(lo+top)/2,.58,.23,top-lo,.10,0xd7c7a5);
        }
        box(a,0,74.38,-.13,width+1.22,.73,1.68,0xc9beaa);
      }
      const entry=f(-589.16,266.90,1,0),ey=heightAt(-588.5,266.90);
      doors(entry,ey,3.92,2);announce(entry,0,ey+3.88,1.33,6.15,.47,'ENGINEERING RESEARCH BUILDING','#56574a','#c7c2ab');
    }
    function energy(r,holes,g,y){
      for(const [j,ring] of [r,...holes].entries())sides(ring,(a,w)=>{
        const lo=Math.min(g-.5,heightAt(a.x,a.z)-.4),floor=heightAt(a.x,a.z);
        const faceType=a.nz>.35||a.nx>.30?glass:metal;
        panel(a,0,(y+lo)/2,0,w,y-lo,faceType,w/3.4,(y-lo)/4.02);
        if(w>4.0){bayLoop(w,4.61,(u,step)=>{
          if(y-floor>.8&&faceType===glass)windowFrame(a,u,(floor+y)/2,.035,step-.23,y-floor-.23,'metal');
          box(a,u-step*.47,(y+floor)/2,.10,.22,Math.max(.3,y-floor),.41,metal);
        });
          box(a,0,y-.20,.18,w+.07,.41,.71,0xb0aa98);}
      },j>0);
      // The shallow arc of the south face projects above the ground-level glazing.
      sides(r,(a,w)=>{
        if(a.nz<.55||a.z<156.1||a.x> -794||w<2.1)return;
        box(a,0,24.32,.33,w+.13,.49,1.04,0xc5b79b);
        for(const yy of [28.10,32.47,36.85]){
          box(a,0,yy,.11,w+.13,.15,.54,0xb3a78d);
        }
        bayLoop(w,4.05,(u)=>box(a,u,32.18,.12,.13,16.14,.47,metal));
      });
      const door=f(-797.26,152.38,1,.024),entryY=heightAt(-796.68,152.38);
      doors(door,entryY,4.30,2);
      const l=f(-801.37,160.24,.07,.99755),ly=heightAt(-801.27,160.74);doors(l,ly,3.87,2);
      announce(door,0,entryY+4.05,1.40,6.4,.64,'WISCONSIN ENERGY INSTITUTE','#394c50','#bfc4be');
    }
    function brace(a,u1,y1,u2,y2,d,size,s){
      const dx=u2-u1,dy=y2-y1,l=Math.hypot(dx,dy),x=dy*size/(2*l),y=-dx*size/(2*l);
      patch(s,[p(a,u1-x,y1-y,d),p(a,u2-x,y2-y,d),p(a,u2+x,y2+y,d),p(a,u1+x,y1+y,d)]);
    }
    function fitRoof(a,w,l,eave,rise,tiles,gable){
      const end= gable?l/2:Math.max(0,l/2-w*.45),north=p(a,0,eave+rise,-end),south=p(a,0,eave+rise,end);
      for(const t of [-1,1]){
        patch(tiles,[p(a,t*w/2,eave,-l/2),p(a,t*w/2,eave,l/2),south,north],[[0,0],[l/1.46,0],[(l/2+end)/1.46,Math.hypot(w/2,rise)/.94],[(l/2-end)/1.46,Math.hypot(w/2,rise)/.94]]);
        patch(gable?pebble:tiles,[p(a,-w/2,eave,t*l/2),p(a,w/2,eave,t*l/2),t===1?south:north]);}
    }
    function smith(r,holes,g,top){
      const base=heightAt(-627.3,-101.5),main=f(-617.30,-105.52);
      const y=base+.05,eave=y+10.90;
      for(const [j,ring] of [r,...holes].entries())sides(ring,(a,w)=>{
        const lo=Math.min(g-.65,heightAt(a.x,a.z)-.38),annex=a.z< -117.56,h=annex?y+4.65:eave;
        panel(a,0,(lo+Math.min(h,y+3.67))/2,0,w,Math.min(h,y+3.67)-lo,'sandstone',w/1.0,(Math.min(h,y+3.67)-lo)/1.0);
        panel(a,0,(h+y+3.67)/2,0,w,h-y-3.67,annex?brick:pebble);
        if(w<1.78)return;
        bayLoop(w,3.46,(u,step)=>{
          const gableEnd=a.nz>.92&&a.z> -94.1;
          if(a.nx<-.9&&a.x< -627)return; // The west tower carries its own front elevation.
          if(gableEnd){windowFrame(a,u,y+1.73,.06,.80,1.91,'smith');}
          else if(a.z> -117.7){smithArch(a,u,y+.85,.045,Math.min(2.30,step-.48),2.27);}
          else{grip(a,u,y+2.11,.06,Math.min(1.56,step*.57),1.84);}
          if(!annex){
            if(!gableEnd)for(const level of [5.45,8.99]){
              windowFrame(a,u,y+level,.071,Math.min(step*.66,2.16),1.95,'smith');
            }
            box(a,u-step*.47,y+7.03,.093,.18,6.42,.24,wood);
          }
        });
        if(!annex)for(const hi of [y+3.88,y+7.27,eave-.27])box(a,0,hi,.085,w+.10,.20,.32,wood);
      },j>0);
      {
        // Survey heights are retained at ridge and eave. The DSM's flat
        // envelopes cannot reproduce the original intersecting gable planes.
        fitRoof(main,17.18,24.23,eave,5.46,redtile,true);
        box(main,0,eave+5.46,0,.23,.17,24.36,0x965738);
        for(const side of [-1,1])box(main,side*8.56,eave-.015,0,.25,.18,24.34,0x7c634e);
        const annex=f(-616.9,-120.66);box(annex,0,y+4.76,0,16.45,.36,6.55,0x978672);
        const north=f(-609.46,-122.67);fitRoof(north,7.26,12.7,y+7.40,1.60,redtile,true);
      }
      const tower=f(-628.23,-101.68,-1,0),ty=y+13.27;
      box(tower,0,y+4.29,-1.14,7.15,8.62,2.34,'sandstone');
      for(const u of [-3.00,3.00]){
        const far=p(tower,u+.41,y+.10,.90),near=p(tower,u+.41,y+8.75,.24);
        patch('sandstone',[p(tower,u-.41,y+.10,.90),far,near,p(tower,u-.41,y+8.75,.24)],[[0,0],[1,0],[1,8],[0,8]]);
        for(const side of [-1,1]){
          const edge=u+side*.41;
          patch('sandstone',[p(tower,edge,y+.10,.02),p(tower,edge,y+.10,.90),p(tower,edge,y+8.75,.24),p(tower,edge,y+8.75,.02)],[[0,0],[1,0],[.25,5],[0,5]]);
        }
        for(const y1 of [y+1.0,y+3.20,y+5.62,y+7.92])box(tower,u,y1,.38,.95,.17,.64,0xb7a583);
      }
      for(let i=-1;i<=1;i++)windowFrame(tower,i*1.26,y+5.99,.14,.81,2.37,'smith');
      box(tower,0,y+8.08,.17,5.10,.79,.31,0xab987b);
      announce(tower,0,y+8.08,.334,4.84,.53,'HIRAM SMITH HALL','#594c3b','#b7a487');
      box(tower,0,y+11.15,-.92,7.36,3.99,2.20,wood);
      for(const u of [-2.25,0,2.25])windowFrame(tower,u,y+11.03,.20,1.90,2.15,'smith');
      for(const u of [-3.49,-1.13,1.13,3.49])box(tower,u,y+11.07,.30,.16,3.81,.35,wood);
      box(tower,0,ty-.13,-.32,8.34,.34,4.54,0x765f4a);
      fitRoof(turn(tower,0,-.35),8.41,7.40,ty,2.46,redtile,false);
      for(let j=-5;j<=5;j++)box(tower,j*.72,ty-.25,.95,.15,.23,1.54,0x75674e);
      const porch=turn(tower,0,.69),doorY=heightAt(porch.x-.38,porch.z);
      box(porch,0,doorY+1.32,-.05,2.86,2.70,.44,0x604f3c);
      for(const side of [-1,1]){
        const u=side*.565;
        box(porch,u,doorY+1.30,.199,1.10,2.51,.075,wood);
        windowFrame(porch,u,doorY+1.80,.252,.82,.99,'smith');
        box(porch,u,doorY+.73,.245,.82,.75,.055,0xc6bfaa);
        box(porch,u,doorY+.73,.277,.67,.59,.028,wood);
        box(porch,side*.14,doorY+1.13,.32,.05,.29,.09,dark);
      }
      for(const u of [-1.25,1.25])box(porch,u,doorY+1.37,.26,.17,2.73,.34,pale);
      box(porch,0,doorY+2.71,.25,2.78,.21,.38,pale);
      for(const u of [-1.89,1.89])box(porch,u,doorY+1.24,2.03,.32,2.50,.38,'sandstone');
      fitRoof(turn(porch,0,1.32),4.71,3.53,doorY+2.49,1.46,redtile,true);
      const front=turn(porch,0,3.10);box(front,0,doorY+2.60,0,4.41,.23,.25,wood);
      const south=f(-617.34,-93.56);
      for(const level of [5.48,8.91])for(const u of [-5.35,-1.80,1.80,5.35])
        windowFrame(south,u,y+level,.105,1.90,1.92,'smith');
      for(const u of [-6.85,-3.47,0,3.47,6.85])box(south,u,y+7.04,.11,.17,6.62,.26,wood);
      brace(south,-7.95,eave+.15,0,eave+5.16,.12,.18,wood);brace(south,0,eave+5.16,7.95,eave+.15,.12,.18,wood);
      brace(front,-2.08,doorY+2.63,0,doorY+3.86,.22,.17,wood);brace(front,0,doorY+3.86,2.08,doorY+2.63,.22,.17,wood);
      for(let i=-3;i<=3;i++){const u=i*1.95,hh=4.90-Math.abs(u)*.57;if(hh>.3)box(south,u,eave+hh/2,.105,.18,hh,.25,wood);}

      {
        for(const [x,z] of [[-622.07,-112.47],[-612.70,-100.07]]){
          const a=f(x,z);box(a,0,eave+3.63,0,1.18,7.27,1.11,'sandstone');box(a,0,eave+7.23,0,1.32,.27,1.28,brick);}
      }
    }
    const builders=new Map([[ids.research,research],[ids.energy,energy],[ids.smith,smith]]);
    function addBase(b,ring,holes,g,top){
      const build=builders.get(b.id);if(!build)return false;
      current=b.id;build(ring,holes||[],g,g+top);return true;
    }
    function split(poly,axis,edge,positive){
      const o=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],av=(a[axis]-edge)*(positive?1:-1),bv=(b[axis]-edge)*(positive?1:-1);
        if(av>=0)o.push(a);if((av<0)!==(bv<0)){const t=av/(av-bv);o.push(a.map((v,j)=>v+(b[j]-v)*t));}}
      return o;
    }
    function polygon(surface,points,uv){
      for(let i=1;i+1<points.length;i++){const t=[points[0],points[i],points[i+1]];patch(surface,t,t.map(uv));}
    }
    function project(id,t){
      if(!builders.has(id)||!t||t.length!==3)return false;
      current=id;
      const a=t[0],b=t[1],c=t[2],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
      const nx=dy*ez-dz*ey,nz=dx*ey-dy*ex,alongX=Math.abs(nz)>Math.abs(nx),midX=(a[0]+b[0]+c[0])/3,midZ=(a[2]+b[2]+c[2])/3;
      const u=q=>alongX?q[0]:q[2],plain=q=>[u(q),q[1]],scaled=(x,y,off=0)=>(q=>[(u(q)+off)/x,q[1]/y]);
      if(id===ids.smith){polygon(pebble,t,plain);return true;}
      const research=id===ids.research;
      const blank=research?(!alongX||midZ<255.65||midX< -625.12||midX> -592.80):
        (midX< -831.6&&!alongX||midX> -797.4&&midZ<136&&alongX);
      const body=research?'engineering-brick':metal;
      polygon(body,t,scaled(2.52,3.21));
      if(blank)return true;
      // Clip each floor and jamb to the actual surveyed wall, including irregular
      // setbacks. Adjacent triangles share one origin for their window divisions.
      const axis=alongX?0:2,pitch=research?6.34:4.34,floor=research?3.82:4.42;
      const origin=research?-624.86:alongX?-837.85:115,datum=research?21.72:23.56;
      const normal=Math.hypot(nx,nz),ox=nx/normal,oz=nz/normal;
      const emit=(poly,color,depth)=>{
        if(poly.length<3)return;
        polygon(color,poly.map(q=>[q[0]+ox*depth,q[1],q[2]+oz*depth]),plain);
      };
      const cut=(poly,ax,lo,hi)=>split(split(poly,ax,lo,true),ax,hi,false);
      const xs=t.map(u),ys=t.map(q=>q[1]);
      for(let j=Math.floor((Math.min(...ys)-datum)/floor);j<=Math.floor((Math.max(...ys)-datum)/floor);j++){
        const low=datum+j*floor;
        if(research&&low>=73.5)continue;
        const strip=cut(t,1,low+floor*.20,low+floor*.84);
        if(strip.length<3)continue;
        for(let i=Math.floor((Math.min(...xs)-origin)/pitch);i<=Math.floor((Math.max(...xs)-origin)/pitch);i++){
          const edge=origin+i*pitch;
          const left=edge+pitch*(research?.10:.035),right=edge+pitch*(research?.90:.965);
          const lights=cut(strip,axis,left,right);
          emit(lights,glass,.065);
          for(const div of (research?[.24,.50,.76]:[.5])){
            const x=left+(right-left)*div;emit(cut(lights,axis,x-.037,x+.037),dark,.106);
          }
          emit(cut(lights,1,low+floor*.60,low+floor*.60+.071),dark,.11);
        }
        emit(cut(t,1,low+.025,low+.16),research?pale:concrete,.10);
      }
      return true;
    }
    function tileMaterial(){
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=192;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#87523c';ctx.fillRect(0,0,256,192);
      const tones=['#ac6950','#b16c4e','#ba7251','#a96045','#b87052','#ae624a'];
      for(let j=0;j<8;j++)for(let i=-1;i<13;i++){
        const x=(i+(j%2)/2)*256/12;
        ctx.fillStyle=tones[(i+13+j*7)%tones.length];ctx.fillRect(x+1,j*24+1,20.4,22);
      }
      const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;
      return new T.MeshStandardMaterial({map:tx,roughness:.86,side:T.DoubleSide});
    }
    function finish(){
      if(!groups.size)return;
      for(const [key,b] of groups){
        if(!mats.has(b.tx)){
          const opts={vertexColors:true,side:T.DoubleSide,roughness:.85};
          let mat;
          if(b.tx==='clay-tile')mat=tileMaterial();
          else if(b.tx==='sandstone'||b.tx==='engineering-brick'){
            mat=window.CampusMaterials.masonry(T,b.tx==='sandstone'?'stone':'warm');
            mat.color.set(b.tx==='sandstone'?0xc8b99a:0xb5896f);
          }else{
            if(b.tx==='glazing'){opts.roughness=.35;opts.metalness=.12;}
            mat=new T.MeshStandardMaterial(opts);
            if(b.tx==='glazing')window.CampusMaterials.glaze(T,mat);
          }
          mats.set(b.tx,mat);
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
        geo.computeVertexNormals();geo.computeBoundingSphere();const m=new T.Mesh(geo,mats.get(b.tx));m.name='Research exterior '+key;
        m.castShadow=m.receiveShadow=true;root.add(m);
      }
      scene.add(root);groups.clear();
    }
    return {addBase,project,finish};
  };
})();

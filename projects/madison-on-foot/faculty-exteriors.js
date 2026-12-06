/* Exterior study of four adjoining lakefront and academic landmarks.
   All coordinates and heights are local metres. Architectural photographs and
   source dates are listed in data/faculty-exterior-sources.html. */
(() => {
  'use strict';
  window.buildFacultyExteriors=function(T,scene,data,heightAt,surface){
    const handled=new Set(),group=new T.Group(),materials=new Map(),colors=new Map();
    handled.groundFootprints=new Map();
    group.name='Lakeshore and business school architecture';group.userData.flightObstacle=true;scene.add(group);
    let batches;
    const buff=0xd0b99a,cream=0xddcfb6,limestone=0xe3d7b5,concrete=0xcac5b6,shaded=0x9f9b8c,
      dark=0x363d3c,frameMetal=0x6b6c60,glass=0x5c6a6a,slate=0x747f79,clay=0xa76557,red=0xad6650;
    function material(key){
      if(materials.has(key))return materials.get(key);
      const props={vertexColors:true,side:T.DoubleSide,roughness:.84};
      let m;
      if(key==='business-brick'){
        m=window.CampusMaterials.masonry(T,'buff');
        m.color.set(0xdacfb9);
      }else if(key==='sandstone'||key==='red-brick'){
        m=window.CampusMaterials.masonry(T,key==='sandstone'?'stone':'russet');
        m.color.set(key==='sandstone'?0xd2c5ac:0xba735d);
      }else{
        if(key==='glazing'){props.roughness=.35;props.metalness=.12;}
        m=new T.MeshStandardMaterial(props);
        if(key==='glazing')window.CampusMaterials.glaze(T,m);
      }
      materials.set(key,m);return m;
    }
    function patch(surface,points,uv=[[0,0],[1,0],[1,1],[0,1]]){
      const key=surface===glass?'glazing':typeof surface==='string'?surface:'base',col=typeof surface==='number'?surface:0xffffff;
      if(!colors.has(col)){const c=new T.Color(col);colors.set(col,[c.r,c.g,c.b]);}
      if(!batches.has(key))batches.set(key,{p:[],uv:[],color:[]});const b=batches.get(key),color=colors.get(col);
      for(const k of points.length===3?[0,1,2]:[0,1,2,0,2,3]){b.p.push(...points[k]);b.uv.push(...uv[k]);b.color.push(...color);}
    }
    const face=(x,z,nx=0,nz=1)=>({x,z,nx,nz});
    function p(f,u,y,d){return [f.x+u*f.nz+d*f.nx,y,f.z-u*f.nx+d*f.nz];}
    function next(f,u,d,turn=0){const v=p(f,u,0,d),r=turn*Math.PI*.5;
      return face(v[0],v[2],f.nx*Math.cos(r)+f.nz*Math.sin(r),f.nz*Math.cos(r)-f.nx*Math.sin(r));}
    function panel(f,u,y,d,w,h,s,rx=1,ry=1){
      if(w<.01||h<.01)return;
      if(s===buff&&rx===1&&ry===1){s='sandstone';rx=w/1.38;ry=h/3.95;}
      if(s==='red-brick'&&rx===1&&ry===1){rx=w/.96;ry=h/1.27;}
      if(s==='business-brick'&&rx===1&&ry===1){rx=w/2.85;ry=h/2.10;}
      patch(s,[p(f,u-w/2,y-h/2,d),p(f,u+w/2,y-h/2,d),p(f,u+w/2,y+h/2,d),p(f,u-w/2,y+h/2,d)],[[0,0],[rx,0],[rx,ry],[0,ry]]);
    }
    function box(f,u,y,d,w,h,l,s){
      const v=next(f,u,d);for(const [side,ww,dd] of [[0,w,l/2],[1,l,w/2],[2,w,l/2],[3,l,w/2]])panel(next(v,0,0,side),0,y,dd,ww,h,s);
      for(const yy of [y-h/2,y+h/2])patch(s,[p(v,-w/2,yy,-l/2),p(v,-w/2,yy,l/2),p(v,w/2,yy,l/2),p(v,w/2,yy,-l/2)]);
    }
    function cyl(f,u,y,d,r,h,s,top=r,n=24){
      const q=(a,rr,yy)=>p(f,u+rr*Math.cos(a),yy,d+rr*Math.sin(a));
      for(let i=0;i<n;i++){const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
        patch(s,[q(a,r,y),q(b,r,y),q(b,top,y+h),q(a,top,y+h)],[[0,0],[2*Math.PI*r/n,0],[2*Math.PI*r/n,h],[0,h]]);
        patch(s,[q(a,top,y+h),q(b,top,y+h),p(f,u,y+h,d)]);}
    }
    function cap(r,holes,y,s){
      const points=r.concat(...holes),v=q=>q.map(([x,z])=>new T.Vector2(x,z));
      for(const t of T.ShapeUtils.triangulateShape(v(r),holes.map(v)))patch(s,t.map(i=>[points[i][0],y,points[i][1]]));
    }
    function walls(r,fn,inside=false){
      const sign=(r.reduce((s,a,i)=>{const b=r[(i+1)%r.length];return s+a[0]*b[1]-b[0]*a[1];},0)>0?1:-1)*(inside?-1:1);
      for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
        if(w>.045)fn(face((a[0]+b[0])/2,(a[1]+b[1])/2,sign*dz/w,-sign*dx/w),w);}
    }
    function clip(r,axis,edge,positive){
      const out=[];if(r.length<3)return out;
      for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],av=(a[axis]-edge)*(positive?1:-1),bv=(b[axis]-edge)*(positive?1:-1);
        if(av>=0)out.push(a);
        if((av<0)!==(bv<0)){const t=av/(av-bv);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
      return out;
    }
    function shell(r,y0,y1,wall,roof,fn=null,holes=[]){
      if(r.length<3)return;
      const draw=(part,inward)=>walls(part,(f,w)=>{
        if(!fn||fn(f,w)!==false)panel(f,0,(y0+y1)/2,0,w,y1-y0,wall,wall==='red-brick'?w/.95:1,wall==='red-brick'?(y1-y0)/.91:1);
      },inward);
      draw(r,false);for(const h of holes)draw(h,true);if(roof!=null)cap(r,holes,y1,roof);
    }
    function hipped(f,w,l,base,rise,s,gabled=false){
      const ridge=gabled?l/2:Math.max(0,l/2-w*.38),a=p(f,0,base+rise,-ridge),b=p(f,0,base+rise,ridge);
      for(const t of [-1,1]){
        patch(s,[p(f,t*w/2,base,-l/2),p(f,t*w/2,base,l/2),b,a]);
        patch(s,[p(f,-w/2,base,t*l/2),p(f,w/2,base,t*l/2),t<0?a:b]);}
    }
    function openings(f,w,pitch,fn){
      const n=Math.max(1,Math.round(w/pitch));for(let j=0;j<n;j++)fn((j+.5)*w/n-w/2,w/n);
    }
    // The exposed front and two long returns of a glazing bead. The adjoining
    // bead covers its ends and the pane covers its back.
    function glazingBead(f,u,y,d,w,h,l,finish){
      const left=u-w/2,right=u+w/2,low=y-h/2,high=y+h/2,front=d+l/2,back=d-l/2;
      panel(f,u,y,front,w,h,finish);
      if(h>w){
        for(const x of [left,right])patch(finish,[p(f,x,low,back),p(f,x,low,front),p(f,x,high,front),p(f,x,high,back)]);
      }else{
        for(const yy of [low,high])patch(finish,[p(f,left,yy,back),p(f,right,yy,back),p(f,right,yy,front),p(f,left,yy,front)]);
      }
    }
    function frameLights(f,u,y,d,w,h,cols,rows,finish){
      panel(f,u,y,d,w,h,glass);
      const edge=Math.min(.069,w*.05);
      for(const k of [-1,1]){
        glazingBead(f,u+k*(w-edge)/2,y,d+.027,edge,h,.082,finish);
        glazingBead(f,u,y+k*(h-edge)/2,d+.027,w,edge,.082,finish);
      }
      for(let i=1;i<cols;i++)glazingBead(f,u+w*(i/cols-.5),y,d+.025,.039,h,.061,finish);
      for(let j=1;j<rows;j++)glazingBead(f,u,y+h*(j/rows-.5),d+.027,w,.045,.063,finish);
    }
    function sash(f,u,y,w,h,style,trim=cream,dep=.14){
      const round=style==='red-gym'||style==='tower-slit';
      if(round){
        const radius=Math.min(w*.5,h*.42),rise=Math.min(radius,.55*h),spring=y+h*.5-rise;
        const half=w*.5,low=y-h*.5,edge=Math.min(.16,w*.13);
        frameLights(f,u,(spring+low)/2,dep,w,spring-low,style==='tower-slit'?1:2,2,0x473f39);
        for(const side of [-1,1])box(f,u+side*(half+edge/2), (spring+low)/2,dep+.05,edge,spring-low,.23,trim);
        for(let i=0;i<14;i++){
          const v=(j,r,h,d)=>p(f,u+r*Math.cos(Math.PI*j/14),spring+h*Math.sin(Math.PI*j/14),d);
          patch(glass,[p(f,u,spring,dep),v(i,half,rise,dep),v(i+1,half,rise,dep)]);
          patch(shaded,[v(i,half,rise,dep),v(i,half,rise,dep+.15),v(i+1,half,rise,dep+.15),v(i+1,half,rise,dep)]);
          patch(i%3?trim:0x9d6351,[v(i,half,rise,dep+.15),v(i,half+edge,rise+edge,dep+.15),v(i+1,half+edge,rise+edge,dep+.15),v(i+1,half,rise,dep+.15)]);
        }
        if(w>1.1)box(f,u,spring+rise/2,dep+.03,.053,rise,.07,frameMetal);
      }else{
        const historic=style==='commons',neoclassic=style==='business';
        const n=historic?4:neoclassic?2:Math.max(1,Math.round(w/1.18));
        const edge=Math.min(w*.09,.105);
        for(const k of [-1,1])box(f,u+k*(w+edge)/2,y,dep+.02,edge,h+.14,.21,trim);
        frameLights(f,u,y,dep,w,h,n,historic?4:neoclassic?1:2,historic?0x57564b:frameMetal);
        if(historic||neoclassic)box(f,u,y+h/2+.061,dep+.06,w+.25,.10,.23,trim);
      }
      box(f,u,y-h/2-.065,dep+.037,w+.23,.13,.33,trim);
    }
    function doubleDoor(f,u,base,d,w,h,oak){
      const leaf=w*.5,finish=oak?0x68503c:frameMetal;
      for(const side of [-1,1]){
        const x=u+side*leaf/2;
        box(f,x,base+h/2,d,leaf-.015,h,.12,finish);
        frameLights(f,x,base+h*.64,d+.072,leaf*.79,h*.56,oak?2:1,oak?2:1,finish);
        box(f,x,base+h*.18,d+.074,leaf*.80,h*.22,.034,oak?0x594332:0x636a69);
        box(f,u+side*.14,base+h*.41,d+.13,.041,.35,.084,0xbcad88);
      }
    }
    function arch(f,u,base,d,width,spring,trim,lining,interior,thick=.34){
      const radius=width/2,y=base+spring;if(interior!=null)panel(f,u,base+spring/2,d,width,spring,interior);
      for(const side of [-1,1])box(f,u+side*(radius+thick/2),base+spring/2,d+.025,thick,spring,.29,trim);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18,arc=(theta,r,v)=>p(f,u+r*Math.cos(theta),y+r*Math.sin(theta),d+v);
        if(interior!=null)patch(interior,[p(f,u,y,d),arc(a,radius,0),arc(b,radius,0)]);
        patch(lining,[arc(a,radius,0),arc(b,radius,0),arc(b,radius,.19),arc(a,radius,.19)]);
        patch(trim,[arc(a,radius,.19),arc(b,radius,.19),arc(b,radius+thick,.19),arc(a,radius+thick,.19)]);
      }
    }
    function sign(f,u,y,d,w,h,label,ink,bg){
      const c=document.createElement('canvas');c.width=768;c.height=Math.max(55,Math.min(237,Math.round(c.width*h/w)));const ctx=c.getContext('2d');
      if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);}
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(c.height*.72)+'px Georgia,serif';ctx.fillText(label,c.width/2,c.height*.52,c.width*.97);
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,alphaTest:.30,side:T.DoubleSide}));
      m.position.fromArray(p(f,u,y,d));m.rotation.y=Math.atan2(f.nx,f.nz);group.add(m);
    }
    function union(b){
      const front=face(338.2,-123.7),r=b.ring,holes=b.holes||[];
      // Low theater foyers, the Commons wing and the taller central section
      // face different directions. The open loggia sits behind the stair.
      shell(r,10.5,19.1,buff,slate,(f,w)=>{
        if(f.nz>.7&&f.z>-126&&Math.abs(f.x-front.x)<18)return false;
        if(w>3.5){openings(f,w,3.2,(u,bay)=>{sash(f,u,16.15,Math.min(1.35,bay*.57),2.28,glass,shaded);});}
      },holes);
      function wingPair(f,u,width){
        // The Commons wing has two lights on one axis with a stone spandrel between.
        for(const y of [26.10,22.77]){
          const w=Math.min(width*.67,1.68);
          sash(f,u,y,w,1.78,'commons',limestone,.146);
        }
      }
      const east=clip(r,0,354,true);
      shell(east,19.1,29.55,buff,slate,(f,w)=>{
        if(w<2.4)return;
        openings(f,w,3.90,(u,bay)=>{
          if(f.nz>.80&&f.z>-133)wingPair(f,u,Math.min(bay*.78,2.84));
          else for(const y of [21.60,25.59])sash(f,u,y,Math.min(1.5,bay*.62),2.56,'commons',buff);
        });box(f,0,29.47,.15,w+.11,.37,.65,0x898777);
      });
      hipped(face(374.05,-150.97),37.5,46.0,29.53,3.61,0x748276);
      const center=clip(clip(r,0,319.15,true),0,355.20,false);
      shell(center,19.0,34.18,buff,slate,(f,w)=>{
        if(f.nz>.65&&f.z>-127.8)return false;
        if(w>2.2)openings(f,w,3.35,(u,bay)=>{sash(f,u,29.12,Math.min(1.7,bay*.64),2.39,'commons',buff);});
      });
      hipped(next(face(337.13,-139.65),0,0,1),31.5,36.8,34.14,3.7,0x728072);
      const eaves=face(337.15,-123.75);
      box(eaves,0,34.15,0,36.5,.57,1.48,0x918976);
      for(let n=-17;n<=17;n++)box(eaves,n*.95,33.81,.35,.26,.34,.64,limestone);
      const western=clip(r,0,319.22,false);
      shell(clip(western,1,-172.3,false),19.1,30.3,0xc6bfa9,slate,(f,w)=>{
        if(w>3.0){panel(f,0,24.5,.069,w,7.20,glass);openings(f,w,4.77,(u)=>box(f,u,24.52,.23,.19,7.5,.46,shaded));}
      });
      const tower=face(299.25,-155.93);box(tower,0,29.81,0,29.3,21.39,19.35,0xc3b79c);
      for(const u of [-13.7,-10.6,10.8,13.7])box(tower,u,30.04,9.89,.3,20.4,.35,0xb5a88c);
      const west=face(305.17,-137.45);box(west,0,25.26,0,25.22,12.39,19.54,buff);hipped(next(west,0,0,1),19.93,25.92,31.46,2.50,0x788478);
      for(const u of [-8.3,-4.1,0,4.1,8.3])for(const y of [21.1,25.1,28.97])sash(west,u,y,1.65,2.26,'commons',buff,10.05);
      // Five stone arches share a recessed oak door line behind the piers.
      const arcade=face(338.02,-124.23),pitch=3.26,bottom=16.70,rear=-1.61;
      box(arcade,0,24.31,-2.85,16.62,15.20,2.38,0x655d4b);
      for(let j=-2;j<=2;j++){
        const u=j*pitch;
        arch(arcade,u,bottom,.29,2.71,4.25,limestone,0xaa987e,null,.27);
        const spring=bottom+4.25,rad=1.355;
        for(const side of [-1,1])box(arcade,u+side*(rad+.08),bottom+2.12,-.57,.16,4.25,1.92,shaded);
        for(let k=0;k<18;k++){
          const v=(j,d)=>p(arcade,u+rad*Math.cos(Math.PI*j/18),spring+rad*Math.sin(Math.PI*j/18),d);
          patch(shaded,[v(k,rear),v(k,.29),v(k+1,.29),v(k+1,rear)]);
        }
        doubleDoor(arcade,u,bottom,rear+.13,2.26,2.94,true);
        frameLights(arcade,u,bottom+3.55,rear+.19,2.26,.92,4,2,0x705c48);
      }
      for(let j=-2.5;j<=2.5;j++)box(arcade,j*pitch,19.03,.63,.38,4.66,.85,cream);
      box(arcade,0,23.24,.72,17.0,.49,1.55,limestone);
      box(arcade,0,28.73,-.70,17.28,10.35,1.4,buff);
      for(let j=-2;j<=2;j++)for(const y of [26.44,30.62])sash(arcade,j*pitch,y,1.78,2.50,'commons',buff);
      for(const u of [-12.95,12.95]){
        box(front,u,23.05,-1.56,8.61,17.70,3.07,buff);
        box(front,u,16.42,.035,8.77,.36,.39,limestone);
        for(const x of [-1.66,1.66]){
          const axis=u+x;
          sash(front,axis,20.50,1.79,3.88,'commons',limestone,.16);
          for(const side of [-1,1])box(front,axis+side*1.16,20.72,.12,.18,4.51,.24,limestone);
          arch(front,axis,22.62,.16,2.36,.45,limestone,shaded,buff,.19);
          cyl(front,axis,23.09,.34,.18,.55,limestone,.13,12);
          for(const side of [-1,1])for(let leaf=0;leaf<3;leaf++){
            const x=axis+side*(.28+.17*leaf),yy=23.19+.075*leaf;
            patch(shaded,[p(front,x-side*.19,yy-.20,.37),p(front,x+side*.10,yy+.05,.45),p(front,x+side*.19,yy+.18,.37)]);
          }
          box(front,axis,22.59,.24,2.32,.14,.35,limestone);
          sash(front,u+x,28.67,1.55,2.39,'commons',buff);
        }
        box(front,u,31.99,.08,9.03,.4,.55,limestone);
      }
      for(const [y,w] of [[23.78,16.8],[28.56,16.7],[33.95,35.8]])box(arcade,0,y,.15,w,.27,.52,limestone);
      // The fieldstone terrace is reached from its two sides. Its datum is also
      // the upper endpoint of both mapped side stairs on Langdon Street.
      const plazaY=15.27,flightStart=6.05,flightEnd=.27,steps=10;
      function stoneSlab(x0,x1,z0,z1,y,base){
        const width=x1-x0,length=z1-z0,center=face((x0+x1)/2,(z0+z1)/2);
        box(center,0,(y+base)/2,0,width,y-base,length,0xcac3ae);
        surface?.addWalkable([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y,1);
      }
      stoneSlab(329.70,345.83,-117.65,-114.84,plazaY,13.75);
      for(let j=0;j<steps;j++){
        const near=flightStart-(j+1)*(flightStart-flightEnd)/steps,far=flightStart-j*(flightStart-flightEnd)/steps;
        const y=plazaY+(bottom-plazaY)*(j+1)/steps;
        stoneSlab(front.x-9.375,front.x+9.375,front.z+near,front.z+far,y,13.87);
      }
      stoneSlab(front.x-9.375,front.x+9.375,arcade.z+rear,front.z+flightEnd,bottom,14.11);
      const entryFootprint=clip(clip(r,0,329.90,true),0,346.16,false);
      const threshold=arcade.z+rear+.19;
      const piers=[];
      for(let j=-2.5;j<=2.5;j++){
        const x=arcade.x+j*pitch,w=.275,outer=arcade.z+1.055;
        piers.push([[x-w,threshold],[x+w,threshold],[x+w,outer],[x-w,outer]]);
      }
      handled.groundFootprints.set(b.id,[clip(r,0,329.90,false),clip(r,0,346.16,true),clip(entryFootprint,1,threshold,false),...piers]);
      // Lake-facing terrace furniture. The sunburst back is built from
      // individual braces, allowing the lake and terrace to show through.
      for(const [x,z] of [[357,-187],[363,-189],[370,-188],[379,-190],[385,-186],[359,-193],[371,-194],[381,-197]]){
        const y=heightAt(x,z),a=face(x,z);cyl(a,0,y,0,.075,.74,frameMetal,.075,8);cyl(a,0,y+.74,0,.62,.055,0xc2c1ad,.62,16);
        for(let j=0;j<3;j++){
          const ang=(j/3)*Math.PI*2+.33,xf=x+Math.cos(ang)*1.0,zf=z+Math.sin(ang),c=face(xf,zf,Math.cos(ang),Math.sin(ang));
          const cc=[0xeab93d,0xea8d47,0x80aa66][(j+(x%3))%3];cyl(c,0,y+.43,0,.275,.04,cc,.275,12);
          for(const u of [-.18,.18])for(const d of [-.14,.14])box(c,u,y+.22,d,.037,.44,.037,cc);
          for(let k=0;k<24;k++){
            const q=2*Math.PI*k/24,v=2*Math.PI*(k+1)/24;
            const rim=(a,r)=>p(c,Math.sin(a)*r,y+.65+Math.cos(a)*r,.24);
            patch(cc,[rim(q,.245),rim(v,.245),rim(v,.217),rim(q,.217)]);
          }
          for(let k=-3;k<=3;k++){
            const rot=k*.36,v=p(c,0,y+.45,.22),t=p(c,Math.sin(rot)*.265,y+.55+Math.cos(rot)*.24,.24);
            patch(cc,[[v[0]-.016,v[1],v[2]],[v[0]+.016,v[1],v[2]],[t[0]+.017,t[1],t[2]],[t[0]-.017,t[1],t[2]]]);}
        }
      }
    }
    function armory(b){
      const r=b.ring,g=12.0,brick='red-brick',stone=0x966954,trim=0xb47761;
      shell(r,g-.8,25.65,brick,0x9c6656,(f,w)=>{
        if(w<2.7)return;
        box(f,0,g+.52,.10,w+.06,1.12,.28,stone);
        for(const y of [g+1.30,20.13,25.48])box(f,0,y,.10,w+.07,.19,.33,trim);
        if(Math.abs(f.nx)>.55)openings(f,w,4.23,(u,bay)=>{
          sash(f,u,17.66,Math.min(2.3,bay*.68),3.26,'red-gym',trim);
          sash(f,u,22.81,Math.min(1.7,bay*.55),2.29,'red-gym',trim);
        });
      });
      const f=face(453.32,-146.98);
      box(f,0,26.54,0,29.32,2.04,52.52,brick);
      hipped(face(453.32,-149.45),30.12,45.98,27.53,12.32,0x777571,true);
      // A long raised clerestory is recessed behind the edge of each roof slope.
      for(const s of [-1,1]){
        const flank=face(453.32+s*10.72,-148.36,s,0);
        box(flank,0,30.73,-.68,43.65,2.45,1.50,brick);
        for(let j=-5;j<=5;j++)sash(flank,j*3.79,30.83,1.43,1.16,'tower-slit',trim);
      }
      for(const [x,z,r,h] of [[440.18,-121.49,4.58,20.44],[465.56,-121.25,4.68,20.47],[440.97,-173.59,3.64,18.65],[467.21,-173.65,3.42,18.44],[432.47,-146.15,2.52,14.41],[432.70,-157.43,2.34,14.20]]){
        const t=face(x,z);cyl(t,0,g-.46,0,r,h+.46,brick);cyl(t,0,g+.31,0,r+.08,.53,stone);
        cyl(t,0,g+h-2.57,0,r+.03,.60,brick,r+.20);cyl(t,0,g+h-1.93,0,r+.20,1.08,brick);
        const count=Math.max(14,Math.round(2*Math.PI*r/.62));
        for(let j=0;j<count;j++){
          const a=j*2*Math.PI/count,normal=face(x+Math.sin(a)*(r+.07),z+Math.cos(a)*(r+.07),Math.sin(a),Math.cos(a));
          box(normal,0,g+h-2.0,-.005,.19,.82,.19,0x865243);
          if(j%3!==0)box(normal,0,g+h-.56,.01,2*Math.PI*r/count*.95,.76,.30,trim);
        }
        for(const ang of [-.96,.40,1.84,3.48]){
          const n=face(x+r*Math.sin(ang),z+r*Math.cos(ang),Math.sin(ang),Math.cos(ang));
          sash(n,0,g+h-4.54,.79,1.82,'tower-slit',trim);
        }
      }
      // Stepped, load-bearing end walls and three tall brick finials rise above each gable.
      for(const [z,sgn] of [[-126.11,1],[-172.82,-1]]){
        const end=face(453.0,z,0,sgn),step=.94;
        box(end,0,30.12,-.50,18.29,5.92,1.02,brick);
        for(let i=-9;i<=9;i++){const top=40.17-(Math.abs(i)*.62);box(end,i*step,(32.89+top)/2,-.50,step+.01,top-32.89,1.10,brick);}
        for(const j of [-1,0,1]){const bottom=j===0?37.85:31.12;cyl(end,j*8.46,bottom,-.48,.82,j===0?3.46:4.17,brick);cyl(end,j*8.46,j===0?41.13:35.13,-.48,.88,.27,trim);}
        for(const u of [-5.1,-2.55,0,2.55,5.1])sash(end,u,30.03,.70,2.13,'tower-slit',trim);
        for(const u of [-3.77,3.77])sash(end,u,35.17,.65,1.51,'tower-slit',trim);
      }
      const front=face(453.05,-116.80);
      for(const [u,y,w,h] of [[-2.9,22.01,.79,1.49],[-.9,22.01,.79,1.49],[1.14,22.01,.79,1.49],[4.07,21.30,3.05,3.69],[8.65,19.28,2.57,3.25],[4.02,15.77,2.53,2.30],[8.72,15.11,2.02,2.12]])sash(front,u,y,w,h,'red-gym',trim);
      arch(front,-4.32,g+.32,.22,4.04,2.27,trim,0x85523e,dark,.48);
      doubleDoor(front,-4.32,g+.34,.33,3.30,2.87,true);
    }
    function library(b){
      const shape=b.ring,libraryBase=13.06,podium=27.00,rc=0xa9a89e;
      // The east library backs into a much taller west block. The changes of
      // roof elevation are visible from the foot of Park St and from the lake.
      shell(shape,libraryBase-1.16,podium,concrete,rc,(f,w)=>{
        if(w<1.6)return;
        for(const [y,h] of [[16.05,2.16],[20.17,2.12],[24.16,2.12]]){
          panel(f,0,y,.05,w-.11,h,dark);
          openings(f,w,6.79,(u,step)=>{
            if(y>18&&step>.66)frameLights(f,u,y,.073,step-.48,h,Math.max(2,Math.round(step/1.44)),1,frameMetal);
            else if(w>3.5)panel(f,u,y-.26,.067,step*.72,h*.49,0x484d49);
            box(f,u-step*.47,y,.24,.63,h+.18,.59,concrete);
            if(w>2.9)box(f,u,y+h*.42,.19,step-.17,.20,.48,shaded);
          });
          box(f,0,y+h/2+.31,.14,w+.085,.64,.67,concrete);
        }
      });
      function upper(r,low,high){
        shell(r,low,high,concrete,rc,(f,w)=>{
          if(w<1.35)return;
          const floors=Math.max(1,Math.round((high-low)/3.72)),step=(high-low)/floors;
          for(let j=0;j<floors;j++){
            const y=low+(j+.49)*step;
            openings(f,w,7.15,(u,bay)=>{
              const wid=bay-.66;if(wid<=.32)return;
              frameLights(f,u,y,.063,wid,step-.83,Math.max(2,Math.round(wid/1.40)),1,frameMetal);
              box(f,u-(bay-.34)/2,y,.17,.46,step+.02,.61,concrete);
              box(f,u,y+(step-.59)/2,.09,bay+.02,.57,.43,concrete);
            });
          }
          box(f,0,high-.31,.12,w+.08,.66,.58,concrete);
        });
      }
      const east=clip(shape,0,211.14,true),west=clip(shape,0,211.14,false);
      upper(east,podium,35.08);upper(west,podium,46.24);
      const plant=face(193.7,-183.6);box(plant,0,48.54,0,14.60,4.59,51.6,0xbdb8a9);
      box(plant,0,50.97,0,15.27,.40,52.07,0xd2cab9);
      for(const x of [-7.37,7.37])for(const z of [-20,-12,-4,4,12,20]){
        const a=next(plant,x,z,x<0?3:1);panel(a,0,48.49,.04,4.71,2.72,0x82857d);}
      const entr=face(263.74,-191.02,1,0),g=heightAt(264.67,-191.02);
      box(entr,0,g+1.82,.13,10.86,3.62,.38,shaded);
      for(let j=-2;j<=2;j++)doubleDoor(entr,j*1.93,g+.04,.35,1.76,2.90,false);
      box(entr,0,g+3.56,1.03,12.66,.38,2.30,concrete);
      sign(entr,0,g+3.86,1.97,6.65,.46,'COLLEGE LIBRARY','#5d5c50','#cbc8b9');
      const inside=face(221.36,-183.0,0,1),cy=heightAt(221,-180);
      for(let j=-2;j<=2;j++)sash(inside,j*1.62,cy+1.60,1.51,2.92,glass,frameMetal);
    }
    function business(b){
      const ground=16.4,center=face(238.25,221.51),radius=14.88;
      const stone=0xcdbfa6,bronze=0x544745,granite=0x746567,lightStone=0xdfd0b5;
      // The mapped northeast arc outlines the roof of the portico. Its glass
      // vestibule sits farther back. Use the same three solids for the visible
      // wings, the vestibule and the columns as for pedestrian collision.
      const wingRing=b.ring.filter(([x,z])=>!(x>236.76&&z<236.4));
      const radial=(a,r)=>face(center.x+r*Math.sin(a),center.z-r*Math.cos(a),Math.sin(a),-Math.cos(a));
      const piers=[];
      function footprint(f,w,l){
        return [[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]].map(([u,d])=>{
          const v=p(f,u,0,d);return [v[0],v[2]];
        });
      }
      function doorSet(f,u,floor,d,width){
        const h=2.46,leaf=(width-.12)/2;
        frameLights(f,u,floor+1.58,d,width+.15,3.16,2,1,bronze);
        for(const i of [-1,1]){
          const x=u+i*leaf/2;
          frameLights(f,x,floor+h/2+.025,d+.06,leaf-.025,h,1,1,bronze);
          box(f,x,floor+.19,d+.092,leaf-.10,.25,.07,0x716663);
          box(f,u+i*.12,floor+1.04,d+.16,.043,.45,.085,0xb1aa95);
        }
        glazingBead(f,u,floor+h+.065,d+.08,width,.13,.10,bronze);
      }
      function wingWall(f,w){
        if(Math.hypot(f.x-center.x,f.z-center.z)<radius-.5)return false;
        const north=f.nz<-.92&&f.z<224,east=f.nx>.94&&f.x>251;
        const isNorthGate=north&&Math.abs(f.z-219.63)<.32&&Math.abs(f.x-173.84)<5.8;
        const brooks=f.nx<-.96&&f.x<144.4;
        if(isNorthGate||(brooks&&(Math.abs(f.z-253.24)<5.76||Math.abs(f.z-211.38)<3.43)))return false;
        // The University wing has two rows of inset square windows above a
        // granite arcade. One tall multi-light bay punctuates the middle.
        const university=north&&f.x>177.8&&f.x<223.4;
        const tallBay=university&&f.x>189&&f.x<199&&f.z<214.1;
        const arcade=(university||east)&&w>3.5;
        if(w>=2.05){
          if(tallBay){
            frameLights(f,0,25.69,.089,Math.min(5.95,w-.8),6.12,4,4,bronze);
            box(f,0,22.5,.10,Math.min(6.20,w-.4),.2,.34,lightStone);
          }else{
            const levels=university?[[23.60,1.94],[27.53,1.91]]:[[22.43,2.04],[26.36,2.04],[29.34,1.67]];
            for(const [y,h] of levels)openings(f,w,3.54,(u,bay)=>{
              const width=Math.min(1.70,bay*.63);
              frameLights(f,u,y,.052,width,h,1,1,bronze);
              glazingBead(f,u,y-h*.28,.089,width,.085,.07,bronze);
              box(f,u,y-h/2-.043,.10,width+.13,.086,.25,lightStone);
            });
          }
        }
        if(arcade){
          // Deep reveals and separate piers keep the arcade legible from the side.
          const base=Math.min(ground-.7,heightAt(f.x,f.z)-.35),lintel=20.05;
          panel(f,0,(base+lintel)/2,-.86,w,lintel-base,0xa79683);
          panel(f,0,(31.18+lintel)/2,0,w,31.18-lintel,'business-brick');
          openings(f,w,5.31,(u,bay)=>{
            const pier=next(f,u-bay/2+.39,-.20);
            box(pier,0,(base+lintel)/2,0,.78,lintel-base,1.24,stone);
            for(const yy of [17.62,18.79])box(pier,0,yy,.006,.79,.026,1.25,0xb0a38e);
          });
          box(f,0,20.62,-.20,w,1.14,1.36,granite);
          box(f,0,30.70,.07,w,.49,.34,stone);
          return false;
        }
        if(w>2)box(f,0,21.05,.045,w,.56,.23,granite);
      }
      // The low connector at 975 University has open sky behind its parapet
      // in the street photograph. The aerial shows the strip between the wings
      // continuing to the cross-wing behind it.
      shell(wingRing,ground-1.5,31.18,'business-brick',null,wingWall);
      const connector=clip(clip(wingRing,0,169.04,true),0,179.34,false);
      const lowRoof=clip(connector,1,249.0,false);
      for(const part of [clip(wingRing,0,169.04,false),clip(wingRing,0,179.34,true),clip(connector,1,249.0,true)])
        cap(part,[],31.18,0xa79984);
      const connectorY=heightAt(173.84,219.2)+6.87;
      cap(lowRoof,[],connectorY,0xa79984);
      walls(lowRoof,(f,w)=>{
        if(f.z<220.1||w<.3)return;
        const inner=face(f.x,f.z,-f.nx,-f.nz);
        panel(inner,0,(31.18+connectorY)/2,0,w,31.18-connectorY,'business-brick');
        if(w>8)openings(inner,w,4.22,(u,bay)=>frameLights(inner,u,27.62,.045,Math.min(1.65,bay*.54),1.83,1,1,bronze));
      });
      const bodies=[
        [face(156.50,251.70),16.05,90.44,40.27,3.54],
        [face(193.05,280.04),17.21,53.81,40.15,4.00],
        [face(244.09,271.79),17.44,61.37,37.26,3.90],
        [face(208.49,259.98,1,0),18.44,66.29,38.51,3.83],
        [face(195.32,230.40,1,0),24.97,36.14,31.50,4.64]
      ];
      for(const [a,w,l,y,rise] of bodies){
        if(y>31.7){
          box(a,0,(y+31.18)/2,0,w,y-31.18,l,0xcbbea5);
          for(const side of [-1,1]){
            const flank=next(a,side*w/2,0,side>0?1:3);
            for(const yy of y>39?[33.40,37.34]:[34.49]){
              openings(flank,l,3.90,(u,bay)=>{sash(flank,u,yy,Math.min(1.79,bay*.66),1.82,'business',0xbdae95);});}
          }
        }
        hipped(a,w+.32,l+.45,y,rise,clay);
      }
      const a=center,rad=radius,n=60,threshold=16.32;
      const doorBays=14,bayAngle=Math.PI*2/doorBays,frontAngle=Math.PI/4;
      const doorRadius=12.68,rim=doorRadius/Math.cos(bayAngle/2),lobby=[];
      for(let i=0;i<doorBays;i++){
        const theta=frontAngle+i*bayAngle,f=radial(theta,doorRadius);
        const corner=radial(theta-bayAngle/2,rim);lobby.push([corner.x,corner.z]);
        const w=2*doorRadius*Math.tan(bayAngle/2);
        panel(f,0,(ground+8.40+15.2)/2,0,w,ground+8.40-15.2,stone);
        if(i<2||i===doorBays-1){
          // Three glazed vestibule bays are visible through the northeast arcade.
          const opening=w-.58;
          frameLights(f,0,threshold+1.66,.035,opening,3.34,4,1,bronze);
          doorSet(f,0,threshold,.10,2.12);
          for(const side of [-1,1])box(f,side*(opening/2+.11),threshold+1.75,.085,.22,3.50,.25,stone);
        }else{
          frameLights(f,0,ground+1.92,.05,w-.69,3.10,3,1,bronze);
        }
        frameLights(f,0,ground+6.07,.05,w-.69,2.88,3,1,bronze);
        const pier=radial(theta-bayAngle/2,rad-.31),pierW=.98,pierL=1.16;
        box(pier,0,(ground+8.09+15.16)/2,0,pierW,ground+8.09-15.16,pierL,stone);
        for(const offset of [1.4,3.02,4.55,6.10])box(pier,0,ground+offset,0,pierW+.012,.035,pierL+.012,0xada08d);
        box(pier,0,ground+7.91,0,1.04,.38,pierL+.04,granite);
        if(i<=2||i>=doorBays-1){
          box(pier,0,ground+3.38,.63,.27,.36,.12,0x7d7973);
          box(pier,0,ground+3.41,.704,.21,.22,.04,0xe0dccc);
        }
        piers.push(footprint(pier,pierW,pierL));
      }
      handled.groundFootprints.set(b.id,[wingRing,lobby,...piers]);
      for(const [y,r] of [[ground+3.76,rad],[ground+7.94,rad+.07]]){
        for(let i=0;i<n;i++){
          const start=2*Math.PI*i/n,end=2*Math.PI*(i+1)/n;
          const pt=(angle,dist)=>p(a,dist*Math.cos(angle),y,dist*Math.sin(angle));
          patch(0xc0b297,[pt(start,12.25),pt(end,12.25),pt(end,r),pt(start,r)]);
        }
      }
      cyl(a,0,ground+3.76,0,rad,1.00,stone,rad,n);
      cyl(a,0,ground+4.65,0,rad+.04,.11,granite,rad+.04,n);
      cyl(a,0,ground+7.94,0,rad+.07,1.83,stone,rad+.07,n);
      cyl(a,0,ground+9.69,0,rad+.09,.12,granite,rad+.09,n);
      cyl(a,0,ground+9.77,0,rad-.06,9.87,0xcbbaa0,rad-.06,n);
      cyl(a,0,ground+19.56,0,rad+.14,.88,stone,rad+.14,n);
      cyl(a,0,ground+20.40,0,rad+.25,.26,lightStone,rad+.25,n);
      cyl(a,0,ground+20.65,0,8.45,2.94,0xc6bda8,8.45,n);
      cyl(a,0,ground+23.58,0,8.56,1.75,0x908a80,.43,n);
      for(let i=0;i<22;i++){
        const t=frontAngle+i*2*Math.PI/22,flank=radial(t,rad+.015);
        const w=3.57,h=8.87;
        frameLights(flank,0,ground+14.52,.045,w,h,3,4,bronze);
        // The pale relief panels are set into the glazing, one per light.
        for(const x of [-w/3,0,w/3]){
          box(flank,x,ground+14.24,.106,w/3-.12,2.18,.075,0xd5cdbb);
          for(const side of [-1,1]){
            glazingBead(flank,x+side*.23,ground+14.26,.155,.034,1.44,.032,0xb4ad9e);
            glazingBead(flank,x+side*.15,ground+14.76,.155,.19,.034,.032,0xb4ad9e);
          }
        }
        const axis=radial(t+Math.PI/22,rad-.01);
        box(axis,0,ground+14.69,0,.58,9.76,.41,stone);
        box(axis,0,ground+19.23,.02,.61,.65,.43,granite);
        const drum=radial(t,8.47);frameLights(drum,0,ground+22.08,.031,.80,1.34,1,1,bronze);
      }
      const faceNE=radial(frontAngle,rad+.11);
      // The University's small red shield sits proud of the curved stone fascia.
      const shield=[[-.62,.51],[-.50,.72],[0,.86],[.50,.72],[.62,.51],[.57,-.12],[.39,-.59],[0,-.91],[-.39,-.59],[-.57,-.12]];
      for(let i=0;i<shield.length;i++){
        const from=shield[i],to=shield[(i+1)%shield.length],mid=ground+10.24;
        const v=(point,k,d)=>p(faceNE,point[0]*k,mid+point[1]*k,d);
        patch(stone,[v(from,1.19,-.02),v(to,1.19,-.02),v(to,1.19,.16),v(from,1.19,.16)]);
        patch(lightStone,[v(from,1.19,.16),v(to,1.19,.16),v(to,1,.19),v(from,1,.19)]);
        patch(0x843d3c,[p(faceNE,0,mid,.19),v(from,1,.19),v(to,1,.19)]);
      }
      sign(faceNE,0,ground+10.31,.202,.88,1.12,'W','#f5edd8',null);
      sign(faceNE,0,ground+9.05,.10,6.66,.62,'W I S C O N S I N','#453e34',null);
      sign(faceNE,0,ground+8.49,.10,6.55,.41,'S C H O O L  O F  B U S I N E S S','#453e34',null);
      const beacon=face(182.85,257.90);
      box(beacon,0,43.62,0,3.66,6.21,3.65,cream);box(beacon,0,46.94,0,4.24,.46,4.23,0xa3977c);
      for(const s of [0,1,2,3]){const q=next(beacon,0,0,s);panel(q,0,46.47,1.86,1.42,3.40,frameMetal);}
      hipped(beacon,4.24,4.24,47.16,2.75,0x82908b);
      // The north entrance occupies the recess between the two wings. The
      // photograph shows a shallow arched transom and a dark granite lintel.
      const north=face(173.84,219.62,.008,-.999968),northFloor=heightAt(173.84,219.2)+.03;
      const nw=10.2;
      box(north,0, northFloor+1.65,-.16,nw,3.48,.33,stone);
      for(const u of [-1.87,0,1.87])doorSet(north,u,northFloor,.075,1.72);
      box(north,0,northFloor+3.76,-.03,nw,.88,.68,granite);
      box(north,0,northFloor+5.31,-.18,nw,2.22,.39,stone);
      const half=2.21,base=northFloor+4.23;
      for(let j=0;j<12;j++){
        const top=x=>base+1.10+.56*Math.sqrt(Math.max(0,1-(x/half)**2));
        const u=half*(j/6-1),v=half*((j+1)/6-1);
        patch(glass,[p(north,u,base,.072),p(north,v,base,.072),p(north,v,top(v),.072),p(north,u,top(u),.072)]);
        patch(bronze,[p(north,u,top(u)-.065,.113),p(north,v,top(v)-.065,.113),p(north,v,top(v)+.015,.113),p(north,u,top(u)+.015,.113)]);
        if(j%3===0)glazingBead(north,u,(base+top(u))/2,.11,.055,top(u)-base,.073,bronze);
      }
      for(const side of [-1,1])frameLights(north,side*3.64,base+.82,.06,.65,.78,1,1,bronze);
      box(north,0,northFloor+6.62,-.06,nw,.54,.54,granite);
      sign(north,3.99,northFloor+1.72,.083,2.04,.36,'Grainger Hall','#4e4439',null);
      // Two projecting bays frame the Brooks elevation. The 2024 roof plan
      // sets their footprints; the historical survey photograph shows broad
      // dark granite courses interrupted by tall, narrow groups of glazing.
      for(const [bay,w,length] of [[face(142.43,253.24,-.99976,-.022),11.34,6.65],
                                   [face(143.80,211.38,-.99935,-.036),6.72,5.82]]){
        const eaves=40.16,base=ground-.61;
        box(bay,0,(base+eaves)/2,-length/2,w,eaves-base,length,stone);
        for(const y of [20.95,25.05,29.11,33.15,37.18]){
          box(bay,0,y,-length/2+.021,w+.075,1.38,length+.11,granite);
        }
        for(const fraction of [-.27,.27]){
          const u=fraction*w,width=w*.233;
          frameLights(bay,u,30.16,.105,width,15.54,2,4,bronze);
          for(const y of [24.97,29.03,33.07,37.10])
            box(bay,u,y,.155,width-.10,1.20,.11,0x817676);
        }
        for(const side of [-1,1]){
          const flank=next(bay,side*(w/2+.015),-length/2,side>0?1:3);
          frameLights(flank,0,30.16,.074,Math.min(1.82,length*.34),15.52,2,4,bronze);
        }
        box(bay,0,eaves-.35,-length/2,w+.13,.61,length+.13,lightStone);
        hipped(next(bay,0,-length/2),w+.16,length+.24,eaves,1.77,clay);
      }
      for(const [x,z,dx,dz] of [[142.41,253.26,-1,-.022],[172.67,292.31,-.018,1],[254.42,259.9,1,.028]]){
        const entry=face(x,z,dx,dz),floor=dx<-.9?16.66:heightAt(x+.4*dx,z+.4*dz)+.025,service=dx>.9;
        handled.groundFootprints.get(b.id).push(footprint(next(entry,0,.17),service?2.25:5.50,.34));
        if(service){
          box(entry,0,floor+1.28,.16,2.25,2.58,.40,0x807a70);
          for(const side of [-1,1])box(entry,side*.51,floor+1.25,.375,1.00,2.45,.063,0x938d7d);
        }else{
          box(entry,0,floor+1.66,.13,5.50,3.34,.39,stone);
          for(const u of [-1.13,1.13])doorSet(entry,u,floor,.35,2.10);
          box(entry,0,floor+3.53,.15,5.64,.38,.65,granite);
        }
      }

    }
    const models=new Map([['r19355831',union],['w37749300',library],['w37804098',armory],['w153060483',business]]);
    for(const b of data.buildings){
      const draw=models.get(b.id);if(!draw)continue;
      batches=new Map();draw(b);handled.add(b.id);
      for(const [key,batch] of batches){
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(batch.color,3));
        g.computeVertexNormals();g.computeBoundingSphere();
        const m=new T.Mesh(g,material(key));m.name=b.name+' exterior';m.castShadow=m.receiveShadow=true;group.add(m);
      }
    }
    return handled;
  };
})();

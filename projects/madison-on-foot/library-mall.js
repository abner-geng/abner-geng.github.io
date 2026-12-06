/* The State Street end of campus. The models share the same metre coordinates
   as the surveyed terrain. Brick and stone material credits are in
   data/library-mall-sources.html. */
(() => {
  'use strict';
  window.buildLibraryMall=function(T,scene,data,heightAt){
    const handled=new Set(), groundFootprints=new Map(),walkable=[];
    const group=new T.Group();group.name='State Street and Library Mall';group.userData.flightObstacle=true;scene.add(group);
    window.libraryMallOutdoor={groundFootprints,walkable,obstacles:[]};
    const batches=new Map(),materials=new Map();
    const mat=(color,properties={})=>new T.MeshStandardMaterial({color,roughness:.88,side:T.DoubleSide,...properties});
    const concrete=mat(0xc2bfb2),lt=mat(0xd9d4c5),shade=mat(0x8a887f),slate=mat(0x707975),edge=mat(0x6a685e);
    const metal=mat(0x68665f,{metalness:.32}),oak=mat(0x604b36),bronze=mat(0x4b483e);
    const sky=mat(0x5e6d70,{roughness:.53,metalness:.11}),dark=mat(0x373b39);
    const sandstone=mat(0xc6b99e),ivory=mat(0xd8cfbb),cream=mat(0xe1d9cb);
    const rail=mat(0x53564f,{metalness:.4}), tile=mat(0x777d7b);
    function masonryTile(name){
      if(materials.has(name))return materials.get(name);
      const texture=new T.TextureLoader().load('assets/library-mall/'+name+'.webp',()=>window.dispatchEvent(new Event('resize')));
      texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      const finish=mat(0xffffff,{map:texture});materials.set(name,finish);return finish;
    }
    function frame(x,z,nx,nz,y){const h=Math.hypot(nx,nz);return {x,z,nx:nx/h,nz:nz/h,y};}
    function pt(f,u,v,d){return [f.x+f.nz*u+f.nx*d,f.y+v,f.z-f.nx*u+f.nz*d];}
    function faceAt(f,u,v,d,side=0){const a=pt(f,u,v,d),t=side*Math.PI/2;
      return frame(a[0],a[2],f.nx*Math.cos(t)+f.nz*Math.sin(t),f.nz*Math.cos(t)-f.nx*Math.sin(t),a[1]);}
    function quad(m,points,uv=[[0,0],[1,0],[1,1],[0,1]]){
      let b=batches.get(m);if(!b){b={verts:[],uv:[]};batches.set(m,b);}
      for(const i of (points.length===3?[0,1,2]:[0,1,2,0,2,3])){b.verts.push(...points[i]);b.uv.push(...uv[i]);}
    }
    function panel(f,u,y,d,w,h,m,tw,th){
      tw??=m.userData.metres?w/m.userData.metres[0]:1;th??=m.userData.metres?h/m.userData.metres[1]:1;
      quad(m,[pt(f,u-w/2,y-h/2,d),pt(f,u+w/2,y-h/2,d),pt(f,u+w/2,y+h/2,d),pt(f,u-w/2,y+h/2,d)],[[0,0],[tw,0],[tw,th],[0,th]]);
    }
    function slab(f,u,y,d,w,l,m){
      quad(m,[pt(f,u-w/2,y,d+l/2),pt(f,u+w/2,y,d+l/2),pt(f,u+w/2,y,d-l/2),pt(f,u-w/2,y,d-l/2)]);
    }
    function box(f,u,v,d,w,h,dep,m){
      const axis=faceAt(f,u,v,d);
      for(const [s,width,offset] of [[0,w,dep/2],[1,dep,w/2],[2,w,dep/2],[3,dep,w/2]])
        panel(faceAt(axis,0,0,0,s),0,0,offset,width,h,m);
      slab(axis,0,h/2,0,w,dep,m);slab(axis,0,-h/2,0,w,dep,m);
    }
    function ring(f,u,d,w,l){return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const p=pt(f,u+a*w/2,0,d+b*l/2);return [p[0],p[2]];});}
    function reg(f,u,y,d,w,l){walkable.push({ring:ring(f,u,d,w,l),y:f.y+y});}
    function cylinder(f,u,base,d,r,h,m,taper=1,n=16){
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
        quad(m,[pt(f,u+Math.cos(a)*r,base,d+Math.sin(a)*r),pt(f,u+Math.cos(b)*r,base,d+Math.sin(b)*r),pt(f,u+Math.cos(b)*r*taper,base+h,d+Math.sin(b)*r*taper),pt(f,u+Math.cos(a)*r*taper,base+h,d+Math.sin(a)*r*taper)]);
      }
    }
    function footprint(b,g,top,m,wall){
      function draw(r,inner=false){
        const winding=r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1];},0)>=0?1:-1;
        r.forEach((p,i)=>{const q=r[(i+1)%r.length],dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);if(len<.12)return;
          const sign=winding*(inner?-1:1),f=frame((p[0]+q[0])/2,(p[1]+q[1])/2,sign*dz/len,-sign*dx/len,g);
          if(wall?.(f,len)!==false)panel(f,0,(top-2.5)/2,0,len,top+2.5,m,len/4,(top+2.5)/4);
        });
      }
      draw(b.ring);for(const h of b.holes||[])draw(h,true);
      const holes=b.holes||[],pts=b.ring.concat(...holes),v=r=>r.map(p=>new T.Vector2(...p));
      for(const tri of T.ShapeUtils.triangulateShape(v(b.ring),holes.map(v)))quad(slate,tri.map(i=>[pts[i][0],g+top,pts[i][1]]));
    }
    function sash(f,u,y,d,w,h){
      box(f,u,y,d,w+.14,h+.14,.20,shade);panel(f,u,y,d+.13,w,h,sky);
      box(f,u,y,d+.15,.069,h,.09,lt);box(f,u,y-.08,d+.16,w,.06,.10,lt);
      box(f,u,y-h/2-.08,d+.10,w+.23,.14,.30,ivory);
    }
    // Glass is set behind the stiles and the cast or carved surrounds.
    window.CampusMaterials.glaze(T,sky);
    function casement(f,u,y,d,w,h,cols,rows,finish,stone=ivory){
      box(f,u,y,d+.035,w+.20,h+.20,.14,stone);
      panel(f,u,y,d+.112,w,h,sky);
      for(let i=0;i<=cols;i++)box(f,u-w/2+i*w/cols,y,d+.15,i===0||i===cols?.072:.042,h,.095,finish);
      for(let j=0;j<=rows;j++)box(f,u,y-h/2+j*h/rows,d+.15,w,.052,.095,finish);
      box(f,u,y-h/2-.10,d+.13,w+.28,.13,.36,stone);
    }
    function entryDoors(f,u,bottom,d,w,h,count,wood=false){
      const stile=wood?oak:metal,glassHeight=wood?h*.54:h*.67,span=w/count;
      box(f,u,bottom+h/2,d,w+.20,h+.19,.15,dark);
      for(let i=0;i<count;i++){
        const x=u-w/2+span*(i+.5);
        box(f,x,bottom+h/2,d+.105,span-.035,h,.105,stile);
        panel(f,x,bottom+h*.60,d+.164,span-.19,glassHeight,sky);
        if(wood)box(f,x,bottom+h*.15,d+.185,span-.29,h*.16,.04,oak);
        const handle=x+(i%2===0?1:-1)*(span/2-.12);
        box(f,handle,bottom+h*.42,d+.224,.044,h*.15,.083,bronze);
      }
      box(f,u,bottom+h+.15,d+.13,w+.28,.20,.34,ivory);
    }
    function archHead(f,u,spring,d,width,stone){
      const radius=width/2;
      for(let k=0;k<16;k++){
        const a=k*Math.PI/16,b=(k+1)*Math.PI/16;
        const at=(t,r,depth)=>pt(f,u+Math.cos(t)*r,spring+Math.sin(t)*r,depth);
        quad(dark,[pt(f,u,spring,d),at(a,radius,d),at(b,radius,d)]);
        quad(shade,[at(a,radius,d),at(b,radius,d),at(b,radius,d+.20),at(a,radius,d+.20)]);
        quad(stone,[at(a,radius,d+.20),at(b,radius,d+.20),at(b,radius+.19,d+.20),at(a,radius+.19,d+.20)]);
      }
      box(f,u,spring+radius+.09,d+.22,.25,.33,.20,ivory);
    }
    function mosse(b){
      // Aligned north colonnade and the Park Street side share a frame. The
      // northeast stair landing is at 15.18 m in local DEM coordinates.
      const f=frame(322.83,22.68,.022,-.9998,15.18),w=51.05,l=136.75;
      const r=masonryTile('mosse-concrete'),upper=masonryTile('mosse-sandstone');
      // Distances below run south from the Library Mall end. The mapped
      // footpaths follow both long galleries and cross the building at 64 m.
      const solids=[];
      groundFootprints.set(b.id,solids);
      r.userData.metres=[3.1,1.65];upper.userData.metres=[4.5,2.2];
      const sillStone=mat(0xb5ad99),wellGlass=mat(0x364e50,{roughness:.40});
      const wallStone=window.CampusMaterials.masonry(T,'stone');
      wallStone.userData.metres=[3.4,2.2];
      // Keep the mortar and block relief, with the pale buff finish visible
      // on the sheltered walls in the Park Street photographs.
      wallStone.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.60,.51),.72);');
      };
      function enclosed(u,start,end,width,top,finish){
        const depth=end-start,center=-(start+end)/2,bottom=-4.0;
        box(f,u,(bottom+top)/2,center,width,top-bottom,depth,finish);
        solids.push({ring:ring(f,u,center,width,depth),holes:[]});
      }
      // Low halls sit inside the taller perimeter wings. The relief and
      // transverse path follow the 2017 roof returns and the mapped court.
      enclosed(0,12.95,46.9,35.4,11.2,wallStone);
      enclosed(0,70,125.8,35.4,11.4,wallStone);
      for(const side of [-1,1]){
        enclosed(side*14.95,46.9,61.1,5.5,6.80,wallStone);
        enclosed(side*14.95,67.6,70,5.5,6.80,wallStone);
      }
      solids.push({ring:ring(f,0,-12.09,40.96,2.05),holes:[]});
      // Recessed door banks face the gallery. Use real reveals and returns
      // so the stone jambs read from both ends of the colonnade.
      function gradePoint(u,station){
        const [x,,z]=pt(f,u,0,-station);
        return [x,heightAt(x,z)+.10,z];
      }
      // The paving and the walking surface share each triangle. In particular
      // the door sills follow local grade along the sloping east elevation.
      function paveGallery(a,b,c){
        quad(concrete,[a,c,b]);
        const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-ex*dz;
        const sy=((b[1]-a[1])*ez-(c[1]-a[1])*dz)/det;
        const sz=(dx*(c[1]-a[1])-ex*(b[1]-a[1]))/det;
        walkable.push({ring:[a,b,c].map(p=>[p[0],p[2]]),y:(x,z)=>a[1]+sy*(x-a[0])+sz*(z-a[2]),priority:.8});
      }
      for(const side of [-1,1]){
        for(let v=12;v<126;v+=2){
          const a=gradePoint(side*17.64,v),b=gradePoint(side*21.1,v);
          const c=gradePoint(side*21.1,v+2),d=gradePoint(side*17.64,v+2);
          if(side===1){paveGallery(a,b,c);paveGallery(a,c,d);}
          else{paveGallery(a,c,b);paveGallery(a,d,c);}
        }
        for(const station of [32.6,75.0,119.2]){
          const wall=faceAt(f,side*17.70,gradePoint(side*18.12,station)[1]-f.y,-station,side===1?1:3);
          box(wall,0,1.48,.13,4.02,2.96,.27,shade);
          entryDoors(wall,0,.025,.28,3.48,2.46,4);
          box(wall,0,2.92,.31,4.35,.19,.66,sillStone);
        }
      }
      // Along Park Street the inclined stone apron has inset roof lights.
      // Its capped ends meet the sidewalk; the gallery runs behind it.
      const bank=faceAt(f,w/2,0,0,1);
      const toe=-.50,head=-4.72;
      const bankY=d=>.18+(d-toe)/(head-toe)*2.75;
      function incline(u0,u1,d0,d1,m,lift=0){
        quad(m,[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>pt(bank,u,bankY(d)+lift,d)),
          [[0,0],[(u1-u0)/4.5,0],[(u1-u0)/4.5,(d0-d1)/2.2],[0,(d0-d1)/2.2]]);
      }
      const bankStart=14,bankEnd=43;
      incline(bankStart,bankEnd,toe,head,upper);
      for(const u of [bankStart,bankEnd])quad(sillStone,[pt(bank,u,-1,toe),pt(bank,u,bankY(toe),toe),pt(bank,u,bankY(head),head),pt(bank,u,-1,head)]);
      const bankSpan=bankEnd-bankStart,bankMid=(bankStart+bankEnd)/2;
      box(bank,bankMid,(bankY(head)-1)/2,head,bankSpan,bankY(head)+1,.12,sillStone);
      box(bank,bankMid,-.41,toe,bankSpan,1.18,.12,sillStone);
      solids.push({ring:ring(bank,bankMid,(toe+head)/2,bankSpan,toe-head),holes:[]});
      for(const d of [-1.86,-4.18])for(let u=bankStart+.95;u<bankEnd-1.25;u+=2.10){
        incline(u,u+1.57,d+.31,d-.31,lt,.035);
        incline(u+.085,u+1.485,d+.245,d-.245,wellGlass,.065);
      }
      const inner=faceAt(f,0,0,-11.05);
      box(inner,0,2.72,-1.04,40.96,10.2,2.05,shade);
      for(let j=0;j<8;j++){const u=-17.45+j*5.0;
        box(inner,u,4.30,.02,4.47,3.0,.17,dark);panel(inner,u,4.31,.13,4.24,2.79,sky);
        for(const off of [-1.05,0,1.05])box(inner,u+off,4.31,.16,.07,2.93,.10,metal);
        box(inner,u,4.88,.17,4.35,.084,.11,metal);
      }
      entryDoors(inner,-17.04,2.915,.24,3.86,2.60,4);
      // The sloped limestone banks emerge under the suspended university facade.
      // The inner flight begins behind the level public stair platform.
      for(const [u,span] of [[-22.74,5.80],[-5.36,17.76],[12.9,18.76],[23.96,3.35]]){
        const x0=u-span/2,x1=u+span/2;
        quad(upper,[pt(f,x0,.12,-1.90),pt(f,x1,.12,-1.90),pt(f,x1,3.02,-10.85),pt(f,x0,3.02,-10.85)],[[0,0],[span/3,0],[span/3,3],[0,3]]);
      }
      const stairU=-17.04,flightW=5.48,threshold=4.31-2.79/2,rise=(threshold-.14)/17;
      const stairConcrete=[mat(0xb3b0a6),mat(0xb5b3a8),mat(0xb2b1a7)],lip=mat(0xc8c5b9);
      for(let k=0;k<18;k++){
        const d=-1.91-k*.484,v=.14+k*rise;
        quad(stairConcrete[k%3],[pt(f,stairU-flightW/2,v-rise,d),pt(f,stairU+flightW/2,v-rise,d),pt(f,stairU+flightW/2,v-.025,d),pt(f,stairU-flightW/2,v-.025,d)]);
        box(f,stairU,v-.0125,d,flightW,.025,.055,lip);
        slab(f,stairU,v,d-.242,flightW,.484,lt);reg(f,stairU,v,d-.242,flightW,.484);
      }
      for(const side of [-1,1]){
        const x=stairU+side*2.47;
        for(let k=0;k<5;k++){const d=-2.01-k*2.06,v=.13+k*.70;box(f,x,v+.50,d,.06,1.0,.06,rail);}
        const a=new T.Vector3(...pt(f,x,1.12,-2)),b=new T.Vector3(...pt(f,x,4.03,-10.76));
        const axis=b.clone().sub(a).normalize(),along=new T.Vector3(f.nz,0,-f.nx),up=axis.clone().cross(along);
        function rim(p,i){const t=Math.PI*i/4;return p.clone().addScaledVector(along,.034*Math.cos(t)).addScaledVector(up,.034*Math.sin(t)).toArray();}
        for(let i=0;i<8;i++)quad(rail,[rim(a,i),rim(b,i),rim(b,i+1),rim(a,i+1)]);
      }
      const lastEdge=-1.91-18*.484;
      const upperCenter=(lastEdge-11.04)/2,upperLength=lastEdge+11.04;
      slab(f,stairU,threshold,upperCenter,flightW,upperLength,lt);
      reg(f,stairU,threshold,upperCenter,flightW,upperLength);
      // The broad lower flights terminate at world z=24.36. Carry their actual
      // level platform the remaining centimetres to the inner flight toe.
      const [left,right]=[-flightW/2,flightW/2].map(u=>{const [x,,z]=pt(f,stairU+u,0,-1.91);return [x,z];});
      const lower=[left,right,[right[0],24.36],[left[0],24.36]];
      quad(lt,lower.map(([x,z])=>[x,f.y,z]));
      walkable.push({ring:lower,y:f.y});
      for(const [orientation,span,length,offset] of [[0,w,0,0],[1,l,w/2,-l/2],[3,l,-w/2,-l/2],[2,w,0,-l]]){
        const a=faceAt(f,length,0,offset,orientation), isLong=orientation%2===1,n=isLong?16:6,bay=span/n;
        // Real concrete columns stand free. A recessed, dark metal curtain wall
        // is visible behind projecting vertical fins and the hanging floor.
        for(let k=0;k<=n;k++){
          const u=-span/2+k*bay;
          box(a,u,7.65,-.07,.55,15.35,.73,concrete);
          solids.push({ring:ring(a,u,-.07,.55,.73),holes:[]});
        }
        for(let i=0;i<n;i++){
          const u=-span/2+(i+.5)*bay,isVoid=isLong&&(i===7||i===8);
          // At the cut-through the bay is deeply recessed, with exposed
          // transverse walls and a soffit over the walking level.
          const parkRecess=orientation===1&&i>=1&&i<=3;
          if(parkRecess){
            // Park Street photograph: the screened wall turns back above the
            // angled light wells, leaving a deep coffered recess at the corner.
            const back=faceAt(a,u,0,-4.60);
            box(back,0,10.58,-.12,bay,7.38,.26,shade);
            panel(back,0,10.65,.054,bay-.46,6.64,sky);
            for(let k=0;k<10;k++)box(back,-bay/2+.5+k*(bay-1)/9,10.65,.23,.094,6.65,.35,bronze);
            if(i===1||i===3)box(a,u+(i===1?-1:1)*(bay/2-.23),10.60,-2.73,.46,7.45,4.21,wallStone);
          }else if(isVoid){
            const inset=4.8;
            box(a,u,10.57,-inset,bay,7.52,.40,r);
            casement(a,u,10.61,-inset+.22,bay-1.05,5.84,4,2,bronze);
            for(const offset of [-1,1])if((i===7&&offset<0)||(i===8&&offset>0))
              box(a,u+offset*(bay/2-.19),10.57,-(inset+1)/2,.38,7.52,inset-.72,r);
          }else{
            const h=7.26,cy=10.65;
            // Historic screened bays are visually solid except through the narrow
            // intervals between metal blades (no exterior glazing at grade).
            panel(a,u,cy,-1.03,bay-.49,h,dark);
            for(const level of [cy-h*.25,cy,cy+h*.25])box(a,u,level,-.89,bay-.52,.087,.18,shade);
            for(let k=0;k<13;k++)box(a,u-bay/2+.44+k*(bay-.83)/12,cy,-.56,.105,h-.05,.62,metal);
            box(a,u,6.87,-2.10,bay-.35,.42,4.15,lt);
          }
          box(a,u,14.56,-1.77,bay+.02,.79,3.70,concrete);
          for(let k=0;k<3;k++)box(a,u-bay/2+.65+k*bay/3,17.62,-.08,.21,.71,1.32,shade);
        }
        panel(a,0,16.05,-.38,span,2.73,r,span/3.1,1.68);
        box(a,0,16.13,-.93,span,2.75,.86,concrete);
        box(a,0,17.73,-1.45,span,.69,.35,shade);
        panel(a,0,19.84,-.36,span,3.74,upper,span/4.5,1.69);
        box(a,0,19.81,-1.06,span,3.72,1.20,sandstone);
        box(a,0,21.76,-.49,span+.26,.17,.63,lt);
        const dep=isLong?5.0:9.5;
        slab(a,0,6.84,-(dep+.30)/2,span,dep-.30,shade);
        const cofferCount=Math.ceil(span/1.13),spacing=span/cofferCount;
        for(let k=0;k<=cofferCount;k++)box(a,-span/2+k*spacing,6.72,-(dep+.30)/2,.095,.23,dep-.30,concrete);
        for(let d=.35;d<dep;d+=1.12)box(a,0,6.72,-d,span,.23,.095,concrete);
      }
      // Continuous upper wings enclose lower halls and the open court.
      // End faces, courtyard walls and undersides use the same section edges.
      for(const u of [-18.92,18.92]){
        const width=w-2*18.92,side=Math.sign(u);
        const inside=faceAt(f,side*(18.92-width/2),0,-l/2,side===1?3:1);
        panel(inside,0,14.20,0,l,14.84,wallStone);
        slab(f,u,21.62,-l/2,width,l,slate);
        slab(f,u,6.78,-l/2,width,l,shade);
      }
      const middle=4*18.92-w;
      for(const [start,end] of [[0,12],[38.7,46.9],[125.8,l]]){
        const center=-(start+end)/2,depth=end-start;
        box(f,0,14.24,center,middle,14.76,depth,upper);
        slab(f,0,21.64,center,middle,depth,slate);
      }
      for(const u of [-17.4,17.4])for(let i=0;i<6;i++){
        const d=-10-i*22.3;box(f,u,22.10,d,7.85,.91,13.20,metal);
        box(f,u,22.94,d,6.24,.99,11.47,slate);
      }
    }
    function universityClub(b){
      const mossBrick=masonryTile('club-brick');mossBrick.userData.metres=[3.07,1.31];
      const g=13.82, north=frame(382.91,22.13,.018,-1,g),eave=11.32;
      footprint(b,g,eave,mossBrick,(f,len)=>{
        if(f.nz<-.88&&f.z<26.55)return false;
        if(len<2.00)return;
        box(f,0,.57,.04,len,.57,.27,shade);box(f,0,eave-.12,.04,len+.09,.18,.36,ivory);
        const count=Math.max(1,Math.round(len/3.74)),pitch=len/count;
        for(let i=0;i<count;i++){
          const u=-len/2+(i+.5)*pitch;
          for(const h of [2.15,5.91,9.41])sash(f,u,h,.06,Math.min(1.55,pitch-.55),1.83);
        }
      });
      for(const off of [-6.06,6.06]){
        const w=7.20, f=faceAt(north,off,0,0);
        box(f,0,5.75,-1.48,w,11.50,2.88,mossBrick);
        // Tall stepped end gables, with a paired casement under the point.
        quad(mossBrick,[pt(f,-3.60,11.30,-.02),pt(f,3.60,11.30,-.02),pt(f,0,16.54,-.02)],[[0,0],[2.3,0],[1.15,2]]);
        for(const side of [-1,1]){
          const base=pt(f,side*3.38,11.53,.055),peak=pt(f,0,16.60,.055);
          quad(ivory,[base,peak,[peak[0],peak[1]+.11,peak[2]],[base[0],base[1]+.11,base[2]]]);
          box(f,side*3.30,11.59,-.18,.61,.49,.53,mossBrick);
          box(f,side*3.30,11.86,-.16,.66,.11,.59,ivory);
        }
        for(const x of [-.66,.66])casement(f,x,12.91,.025,1.09,1.88,2,4,cream);
        // Faceted three-sided bay windows push out of the gable wall.
        const bayFront=.74,bw=4.62;
        box(f,0,6.03,.36,bw,9.76,.72,mossBrick);
        for(const y of [2.88,6.33,9.32]){
          for(const u of [-1.42,0,1.42])casement(f,u,y,bayFront,1.2,1.97,2,3,cream);
          box(f,0,y+1.13,.53,bw+.17,.18,.78,ivory);
        }
        for(const side of [-1,1]){
          quad(mossBrick,[pt(f,side*(bw/2+.61),.90,0),pt(f,side*bw/2,.90,bayFront),pt(f,side*bw/2,10.87,bayFront),pt(f,side*(bw/2+.61),10.87,0)],[[0,0],[.42,0],[.42,3.30],[0,3.30]]);
          for(const hh of [2.85,6.55,9.40]){
            const x0=side*(bw/2+.12),x1=side*(bw/2+.50);
            quad(sky,[pt(f,x0,hh-.81,.60),pt(f,x1,hh-.81,.11),pt(f,x1,hh+.81,.11),pt(f,x0,hh+.81,.60)]);
          }
        }
        for(const y of [1.09,4.86,7.56,10.87])box(f,0,y,.44,bw+.32,.13,.84,ivory);
        const ridgeBack=pt(f,0,16.54,-16.1),ridgeFront=pt(f,0,16.54,-.02);
        for(const side of [-1,1])quad(tile,[pt(f,side*3.59,eave,-.02),pt(f,side*3.59,eave,-16.1),ridgeBack,ridgeFront]);
      }
      box(north,0,5.36,-3.82,6.40,12.10,2.35,mossBrick);
      for(const u of [-1.80,1.80])sash(north,u,8.95,-2.48,1.33,2.00);
      entryDoors(north,0,1.25,-2.58,1.76,2.37,2,true);
      casement(north,0,3.98,-2.56,1.72,.48,2,1,oak);
      for(const u of [-2.67,2.67]){
        box(north,u,2.63,-2.50,1.63,3.79,.16,shade);
        panel(north,u,2.64,-2.40,1.35,3.43,sky);
        box(north,u,2.74,-2.36,.064,3.36,.08,cream);
        for(const v of [1.62,2.96,3.77])box(north,u,v,-2.36,1.40,.09,.08,cream);
      }
      quad(tile,[pt(north,-3.64,10.69,-.36),pt(north,3.64,10.69,-.36),pt(north,3.64,14.29,-7.2),pt(north,-3.64,14.29,-7.2)]);
      for(const u of [-1.38,1.38]){
        box(north,u,12.04,-2.71,1.48,1.26,1.94,lt);
        panel(north,u,12.00,-1.72,.98,.86,sky);box(north,u,12.00,-1.68,.05,.87,.075,cream);
        quad(lt,[pt(north,u-.80,12.66,-1.73),pt(north,u+.80,12.66,-1.73),pt(north,u,13.25,-1.73)]);
      }
      box(north,0,5.69,-1.03,8.34,.49,3.32,mossBrick);
      for(const u of [-4.03,-1.34,1.34,4.03]){
        cylinder(north,u,1.28,.41,.18,2.85,ivory);box(north,u,4.10,.41,.51,.22,.49,ivory);
      }
      for(const u of [-2.68,0,2.68]){
        const sp=4.03,rad=1.16;
        for(let i=0;i<18;i++){
          const a=i*Math.PI/18,bb=(i+1)*Math.PI/18,ap=(q,r,d)=>pt(north,u+Math.cos(q)*r,sp+Math.sin(q)*r,d);
          quad(ivory,[ap(a,rad,.64),ap(bb,rad,.64),ap(bb,rad+.18,.64),ap(a,rad+.18,.64)]);
          quad(shade,[ap(a,rad,.60),ap(bb,rad,.60),ap(bb,rad,-.77),ap(a,rad,-.77)]);
        }
      }
      function stoneLanding(near,far,level,width){
        const center=(near+far)/2,length=far-near;
        slab(north,0,level,center,width,length,ivory);
        reg(north,0,level,center,width,length);
        for(const sign of [-1,1]){
          const edge=faceAt(north,sign*width/2,0,center,sign);
          panel(edge,0,(level-.7)/2,0,length,level+.7,shade);
        }
      }
      function balustrade(u,d0,h0,d1,h1){
        const a=new T.Vector3(...pt(north,u,h0+.88,d0)),b=new T.Vector3(...pt(north,u,h1+.88,d1));
        const direction=b.clone().sub(a).normalize(),across=new T.Vector3(north.nz,0,-north.nx);
        const up=direction.clone().cross(across),point=(v,i)=>v.clone().addScaledVector(across,.035*Math.cos(i*Math.PI/4)).addScaledVector(up,.035*Math.sin(i*Math.PI/4)).toArray();
        for(let i=0;i<8;i++)quad(rail,[point(a,i),point(b,i),point(b,i+1),point(a,i+1)]);
        for(const t of [0,.5,1]){const y=h0+(h1-h0)*t;cylinder(north,u,y-.11,d0+(d1-d0)*t,.024,1.00,rail,1,8);}
      }
      function entryFlight(near,far,top,foot,n){
        const depth=(far-near)/n;
        for(let k=0;k<n;k++){
          const start=near+k*depth,end=start+depth,y=top+(foot-top)*k/n,previous=y+(foot-top)/n;
          stoneLanding(start,end,y,3.02);
          panel(north,0,(y+previous)/2,end,3.02,y-previous+.01,lt);
        }
      }
      const toe=pt(north,0,0,5.66),lower=heightAt(toe[0],toe[2])+.013-g,mid=(1.25+lower)/2;
      entryFlight(4.06,5.66,mid,lower,5);
      stoneLanding(2.35,4.06,mid,3.02);
      entryFlight(.70,2.35,1.25,mid,5);
      stoneLanding(-2.60,.70,1.25,8.4);
      for(const side of [-1,1]){
        const u=side*1.44;
        balustrade(u,.79,1.25,2.35,mid);balustrade(u,2.35,mid,4.06,mid);
        balustrade(u,4.06,mid,5.60,lower);
      }
      const local=p=>[(p[0]-north.x)*north.nz-(p[1]-north.z)*north.nx,(p[0]-north.x)*north.nx+(p[1]-north.z)*north.nz];
      // The OSM outline contains the entire open porch. Match the recessed
      // door plane and the small columns flanking the three arcade openings.
      const porchRing=b.ring.flatMap((a,i)=>{
        const next=b.ring[(i+1)%b.ring.length],la=local(a),lb=local(next),cut=[];
        for(const edge of [-2.36,2.36]){
          if((la[0]-edge)*(lb[0]-edge)>=0)continue;
          const t=(edge-la[0])/(lb[0]-la[0]),d=la[1]+t*(lb[1]-la[1]);
          if(d>-2.57)cut.push([t,edge,d]);
        }
        let d=la[1];if(Math.abs(la[0])<2.36)d=Math.min(d,-2.57);
        const first=pt(north,la[0],0,d),points=[[first[0],first[2]]];
        for(const [t,u,depth] of cut.sort((v,w)=>v[0]-w[0])){
          const entering=(lb[0]-la[0])*u<0;
          for(const v of entering?[depth,-2.57]:[-2.57,depth]){const q=pt(north,u,0,v);points.push([q[0],q[2]]);}
        }
        return points;
      });
      groundFootprints.set(b.id,[porchRing,...[-1.34,1.34].map(u=>ring(north,u,.41,.36,.38))]);
      for(const side of [-1,1])for(let j=0;j<6;j++){
        const u=side*(1.15+j*.50);cylinder(north,u,1.36,.81,.083,.62,ivory);
      }
      for(const side of [-1,1])box(north,side*2.60,2.03,.81,3.24,.13,.24,ivory);
      // The east and west wings carry further Tudor gables and chimney stacks.
      for(const dir of [1,-1]){
        const side=dir>0?1:3,loc=faceAt(north,dir*10.63,0,-19.3,side);
        for(const u of [-6.65,0,6.65]){
          quad(mossBrick,[pt(loc,u-3.0,11.13,0),pt(loc,u+3.0,11.13,0),pt(loc,u,14.56,0)],[[0,0],[1.7,0],[.85,1.4]]);
          sash(loc,u,12.25,.042,1.22,1.39);
        }
      }
      for(const d of [-16.15,-37.0]){box(north,-3.14,13.04,d,1.16,3.30,1.19,mossBrick);box(north,-3.14,14.76,d,1.39,.20,1.42,ivory);}
      for(const dir of [-1,1])quad(tile,[pt(north,dir*10.5,11.29,-13.0),pt(north,dir*10.45,11.29,-47.8),pt(north,0,15.03,-47.8),pt(north,0,15.03,-13)]);
    }
    function stackWindow(f,u,y,d,w,h){
      const glassWidth=w*.73;
      box(f,u,y,d,w,h,.25,ivory);
      panel(f,u,y,d+.134,glassWidth,h-.46,dark);
      const pitch=(h-.52)/4;
      for(let j=0;j<4;j++){
        const cy=y-h/2+.26+(j+.5)*pitch;
        casement(f,u,cy+.22,d+.12,glassWidth-.13,pitch-.63,2,2,metal,edge);
        box(f,u,cy-pitch/2+.17,d+.15,glassWidth-.09,.29,.14,slate);
      }
      for(const side of [-1,1])box(f,u+side*(glassWidth/2+.10),y,d+.17,.16,h,.32,ivory);
    }
    function memorial(b){
      const g=heightAt(448.4,-41.5),f=frame(448.82,-42.32,-1,-.018,g),h=19.3;
      footprint(b,g,h,sandstone,(w,len)=>{
        if(w.nx<-.83&&w.x<451.0)return false;
        if(len<2.8)return;
        box(w,0,4.15,.035,len,.21,.19,ivory);
        const n=Math.max(1,Math.round(len/4.95)),pitch=len/n;
        for(let i=0;i<n;i++){
          const u=-len/2+(i+.5)*pitch;stackWindow(w,u,11.23,.055,pitch*.86,13.51);
          for(const off of [-.22,.22])sash(w,u+off*pitch,2.25,.023,Math.min(1.14,pitch*.26),2.21);
        }
      });
      // UW's 1953 west front has nine wide, uninterrupted vertical openings
      // and pairs of very slender slots in its two end pavilions.
      const body=faceAt(f,0,0,-.23),pitch=5.56;
      box(body,0,9.58,-.58,69.42,19.22,1.10,sandstone);
      for(let i=-4;i<=4;i++){
        const u=i*pitch;
        stackWindow(body,u,11.34,.15,5.36,13.67);
        if(Math.abs(i)>1)for(const off of [-1.08,1.08])sash(body,u+off,2.32,.12,1.28,2.43);
      }
      for(const side of [-1,1]){
        for(const off of [29.12,31.33]){const u=side*off;
          box(body,u,11.07,.03,.93,13.63,.16,edge);panel(body,u,11.08,.135,.66,13.25,sky);
          for(let j=0;j<4;j++)box(body,u,6.30+j*2.71,.16,.70,.13,.13,bronze);
          sash(body,u,2.21,.068,.93,2.35);
        }
      }
      box(body,0,4.20,.02,70,.13,.52,ivory);box(body,0,19.29,-.05,70.1,.23,.73,lt);
      box(f,0,2.43,.11,8.62,4.91,1.03,ivory);
      entryDoors(f,0,.51,.65,4.88,2.24,4);
      casement(f,0,3.08,.65,4.88,.48,4,1,metal);
      box(f,0,3.52,.84,5.44,.25,1.51,ivory);
      // The tall book stack addition occupies the inner/eastern part of the
      // block; the mall-facing front keeps the height in contemporary photos.
      const stacks=frame(492.2,-39.4,0,1,g);box(stacks,0,25.55,0,45.10,12.67,59.0,sandstone);
      box(stacks,10.9,34.0,-10.30,17.35,4.42,21.38,concrete);
      for(const side of [1,3]){
        const a=faceAt(stacks,side===1?22.57:-22.57,0,0,side);
        for(let j=0;j<11;j++){const u=-25.3+j*5.06;panel(a,u,24.90,.06,1.96,8.12,sky);}
      }
    }
    function historicalBay(f,u,y,d,width){
      const w=Math.min(width*.66,2.15),low=y-2.48,high=y+2.66;
      casement(f,u,low,d,w,2.55,2,3,bronze);
      casement(f,u,high,d,w*.90,1.89,2,2,bronze);
      box(f,u,low+1.51,d+.15,w+.46,.22,.41,ivory);
      const half=w*.59,bottom=low+1.67;
      quad(ivory,[pt(f,u-half,bottom,d+.32),pt(f,u+half,bottom,d+.32),pt(f,u,bottom+.56,d+.32)]);
      quad(sandstone,[pt(f,u-half*.71,bottom+.06,d+.33),pt(f,u+half*.71,bottom+.06,d+.33),pt(f,u,bottom+.41,d+.33)]);
      box(f,u,high+1.11,d+.12,w+.20,.19,.31,cream);
    }
    function historical(b){
      const g=heightAt(354,-45),east=frame(353.70,-44.66,1,.016,g),h=20.52;
      footprint(b,g,h,sandstone,(f,len)=>{
        if(f.nx>.93&&f.x>350)return;
        if(len<2.7)return;
        for(const y of [4.66,17.89,19.74])box(f,0,y,.045,len+.08,.22,.28,ivory);
        const n=Math.max(1,Math.round(len/4.64)),p=len/n;
        for(let i=0;i<n;i++){const u=-len/2+(i+.5)*p;
          historicalBay(f,u,11.36,.052,p*.78);
          sash(f,u,2.62,.034,1.34,1.93);
        }
      });
      box(east,0,9.92,-1.61,65.04,19.85,3.16,sandstone);
      const pilasterPitch=3.68;
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const u=side*(22.0+j*3.63);
        historicalBay(east,u,11.62,.12,3.72);
        box(east,u,2.54,.001,1.68,2.68,.23,shade);panel(east,u,2.57,.143,1.43,2.32,sandstone);
      }
      for(let i=-5;i<=5;i++){
        const u=i*pilasterPitch;
        casement(east,u,9.04,.13,2.02,3.61,2,3,bronze);
        casement(east,u,14.23,.13,2.18,3.33,3,4,bronze);
        box(east,u,12.02,.16,2.57,.27,.45,ivory);
      }
      for(let i=0;i<12;i++){
        const u=(i-5.5)*pilasterPitch;
        cylinder(east,u,5.76,1.30,.58,.25,ivory);cylinder(east,u,6.01,1.3,.48,10.77,cream,.88);
        box(east,u,17.12,1.3,1.21,.62,1.12,ivory);
        for(const side of [-1,1])cylinder(east,u+side*.49,16.84,1.55,.18,.25,ivory);
      }
      for(const [y,w,dep,ht] of [[5.63,43.46,2.10,.38],[17.62,44.20,3.09,.54],[18.14,65.5,1.51,.36],[19.06,65.7,1.73,.39]])
        box(east,0,y,.63,w,ht,dep,ivory);
      box(east,0,19.73,.11,65.1,1.36,.77,sandstone);
      for(let k=-32;k<=32;k++)box(east,k*.61,19.78,.61,.15,.58,.22,shade);
      for(const u of [-3.29,0,3.29]){
        entryDoors(east,u,.47,.08,1.91,2.55,2,true);
        archHead(east,u,3.02,.17,2.15,ivory);
        for(const side of [-1,1])box(east,u+side*1.19,1.70,.24,.25,2.80,.37,ivory);
        box(east,u,3.10,.22,2.27,.13,.25,ivory);
      }
      for(let i=-7;i<=7;i++){
        if(Math.abs(i)<2)continue;
        const u=i*4.20;
        for(const height of [.85,1.67,2.49,3.31,4.13,4.95])
          box(east,u,height,.09,4.12,.77,.22,sandstone);
      }
    }
    const builders={'Mosse Humanities Building':mosse,'University Club':universityClub,'Memorial Library':memorial,'Wisconsin Historical Society':historical};
    for(const b of data.buildings){const build=builders[b.name];if(build){build(b);handled.add(b.id);}}
    // The blue polygon in the map is the water outline of the Hagenah basin.
    // A level water surface and the separate stone coping meet the surrounding grade.
    const basin=data.areas.find(a=>a.kind==='water'&&a.ring.some(([x,z])=>x>402&&x<413&&z>-50&&z<-38));
    if(basin){
      const cx=basin.ring.reduce((sum,p)=>sum+p[0],0)/basin.ring.length;
      const cz=basin.ring.reduce((sum,p)=>sum+p[1],0)/basin.ring.length;
      const radius=basin.ring.reduce((sum,p)=>sum+Math.hypot(p[0]-cx,p[1]-cz),0)/basin.ring.length;
      const grade=heightAt(cx-8,cz),waterY=grade+.33,top=grade+.46;
      const stone=mat(0x99736e),joint=mat(0x826760),coping=mat(0xb79485);
      const f=frame(cx,cz,0,1,grade),solid=[];
      for(let i=0;i<64;i++){
        const a=2*Math.PI*i/64,b=2*Math.PI*(i+1)/64;
        const vertex=(angle,r,y)=>[cx+r*Math.cos(angle),y,cz+r*Math.sin(angle)];
        const rim=radius+.43;
        const pa=vertex(a,rim,top),pb=vertex(b,rim,top),qa=vertex(a,radius,top),qb=vertex(b,radius,top);
        solid.push([pa[0],pa[2]]);
        quad(stone,[vertex(a,rim,grade-.25),vertex(b,rim,grade-.25),pb,pa]);
        quad(i%4===0?joint:coping,[pa,pb,qb,qa]);
        quad(stone,[qa,qb,vertex(b,radius,waterY-.07),vertex(a,radius,waterY-.07)]);
      }
      window.libraryMallOutdoor.obstacles.push(solid);
      const waterGeo=new T.RingGeometry(.001,radius+.015,128,34);
      waterGeo.rotateX(-Math.PI/2);
      const vertices=waterGeo.getAttribute('position'),colors=[];
      for(let i=0;i<vertices.count;i++){
        const x=vertices.getX(i),z=vertices.getZ(i),r=Math.hypot(x,z);
        const wave=.5+.5*Math.sin(r*13+Math.sin(x*3+z)*.75+Math.cos(z*2.1)*.4);
        const shade=.81+.12*r/radius+.16*wave**5;
        const color=new T.Color(0x699a8e).multiplyScalar(shade);
        colors.push(color.r,color.g,color.b);
      }
      waterGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const pool=new T.Mesh(waterGeo,mat(0xffffff,{vertexColors:true,roughness:.23,metalness:.10}));
      pool.position.set(cx,waterY,cz);pool.receiveShadow=true;group.add(pool);
      cylinder(f,0,.29,0,.29,.53,bronze,.62);cylinder(f,0,.80,0,.19,.10,bronze,1.06);
      cylinder(f,0,.89,0,.105,.26,metal,.73);
    }
    for(const [material,batch] of batches){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(batch.verts,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    return handled;
  };
})();

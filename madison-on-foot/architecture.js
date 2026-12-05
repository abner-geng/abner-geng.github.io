/* Historic campus exteriors. Wall faces, entrance reveals and sash frames share building-local coordinates. */
(function () {
  'use strict';

  window.makeCampusArchitecture = function ({ THREE: T, scene, data, heightAt }) {
    const group = new T.Group();
    group.name = 'Historic campus exteriors';
    scene.add(group);
    const handled = new Set();
    const stairSurfaces=[],groundFootprints=new Map();
    const primitives = new Map();
    const surfaces = new Map();
    const boxGeo = new T.BoxGeometry(1, 1, 1);
    const pillarGeo = new T.CylinderGeometry(0.45, 0.5, 1, 20);
    const roundGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20);
    const pebbleGeo = new T.SphereGeometry(0.5, 12, 10);
    const pose = new T.Object3D();
    let verticalScale=1, elevationAnchor=0;
    const scaledY=y=>elevationAnchor+(y-elevationAnchor)*verticalScale;
    let seed = 51607;
    function rand() { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }
    function paint(base, options = {}) {
      return new T.MeshStandardMaterial({ color: base, roughness: 0.85, ...options });
    }
    function canvasTexture(w, h, draw, repeat = false) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const texture = new T.CanvasTexture(c);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 8;
      if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
      return texture;
    }
    function masonry(rgb, bond, rows, cols) {
      // A seamless, staggered bond with a fine grain. The same metre corresponds
      // to the same real masonry size on every wall, regardless of wall length.
      return paint(0xffffff, { map: canvasTexture(512, 512, (ctx, w, h) => {
        ctx.fillStyle = bond; ctx.fillRect(0, 0, w, h);
        const cw = w / cols, ch = h / rows;
        for (let j = 0; j < rows; j++) {
          for (let i = -1; i < cols; i++) {
            const shift = 0.965 + rand() * 0.065;
            ctx.fillStyle = 'rgb(' + rgb.map(v => Math.min(255,Math.round(v * shift))).join(',') + ')';
            const x = (i + (j % 2) * 0.5) * cw;
            ctx.fillRect(x+1, j*ch+1, cw-1.7, ch-1.9);
            ctx.fillStyle = 'rgba(255,250,228,.15)';
            ctx.fillRect(x+1, j*ch+1, cw-2, 1.3);
            ctx.fillStyle = 'rgba(63,48,34,.12)';
            ctx.fillRect(x+1, (j+1)*ch-2.5, cw-2, 1.5);
          }
        }
        for (let i=0; i<12000; i++) {
          ctx.fillStyle = rand()>.49 ? 'rgba(62,45,36,.06)' : 'rgba(255,247,226,.10)';
          ctx.fillRect(rand()*w,rand()*h,rand()*3+0.5,rand()*1.4+0.3);
        }
      }, true) });
    }
    const stone = masonry([181,151,103], '#a38b69', 7, 4);
    const grayStone = masonry([178,166,137], '#a29a81', 8, 5);
    const creamBrick = masonry([193,166,120], '#bfad90', 22, 9);
    const modernStone = masonry([188,171,145], '#a79a86', 5, 4);
    const cream = paint(0xe6dbbd), ivory = paint(0xf4ecdc), goldStone = paint(0xc2a371);
    const shadowStone = paint(0x94836b), paleStone=paint(0xd8c9aa), cornice=paint(0xccbca0);
    const metal=paint(0x4e5b58,{metalness:.48,roughness:.51}), slate=paint(0x727b79,{metalness:.18});
    const recess=paint(0x3d413e), bronze=paint(0x4a4a3b,{metalness:.58,roughness:.53});
    const bronzeLight=paint(0x625c47,{metalness:.54,roughness:.57});
    const red=paint(0xa42b36), iron=paint(0x373e3a,{metalness:.58,roughness:.48});
    const glass = paint(0x627b80,{roughness:.31,metalness:.28});
    const paving = paint(0xc3b8a7), stoneBase=paint(0x9d8975);
    const doubleMaterials = new WeakMap();
    function bothSides(mat) {
      if (mat.side===T.DoubleSide)return mat;
      if (!doubleMaterials.has(mat)) { const copy=mat.clone(); copy.side=T.DoubleSide; doubleMaterials.set(mat,copy); }
      return doubleMaterials.get(mat);
    }
    const coolGlass=window.CampusMaterials.glaze(T,paint(0x526871,{roughness:.40,metalness:.12,side:T.DoubleSide}));
    const smokedGlass=window.CampusMaterials.glaze(T,paint(0x425456,{roughness:.46,metalness:.09,side:T.DoubleSide}));
    // Glass, frame, jamb and sill are separate surfaces. All positions below
    // are relative to the same wall plane, including on angled footprint edges.
    function framedLight(f,u,y,w,h,d,frameMat,columns,rows,glazing=coolGlass){
      const rim=Math.min(.069,w*.056),front=d+.085;
      block(f,u,y,d+.018,w+.12,h+.12,.105,recess);
      panel(f,u,y,d+.075,w,h,glazing);
      for(const side of [-1,1]){
        block(f,u+side*(w-rim)/2,y,front,rim,h,.091,frameMat);
        block(f,u,y+side*(h-rim)/2,front,w,rim,.091,frameMat);
      }
      for(let i=1;i<columns;i++)block(f,u+w*(i/columns-.5),y,front+.012,.036,h-rim,.044,frameMat);
      for(let j=1;j<rows;j++)block(f,u,y+h*(j/rows-.5),front+.026,w-rim,j*2===rows?.064:.031,.045,frameMat);
    }
    function stamp(geo,mat,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0){
      if (!(sx>0&&sy>0&&sz>0)) return;
      let byGeometry=primitives.get(mat);if(!byGeometry){byGeometry=new Map();primitives.set(mat,byGeometry);}
      let list=byGeometry.get(geo);if(!list){list=[];byGeometry.set(geo,list);}
      pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(sx,sy,sz);pose.updateMatrix();
      const matrix=pose.matrix.clone(), elements=matrix.elements;
      elements[1]*=verticalScale;elements[5]*=verticalScale;elements[9]*=verticalScale;elements[13]=scaledY(elements[13]);
      list.push(matrix);
    }
    // frame's +u points right when viewed head-on, +d points out from the wall.
    function frame(x,z,nx,nz,y){
      const n=Math.hypot(nx,nz);return {x,z,nx:nx/n,nz:nz/n,y:y??heightAt(x,z)};
    }
    function point(f,u,v,d){return [f.x+f.nz*u+f.nx*d,f.y+v,f.z-f.nx*u+f.nz*d];}
    function local(f,p){const x=p[0]-f.x,z=p[1]-f.z;return [x*f.nz-z*f.nx,x*f.nx+z*f.nz];}
    function move(f,u,v,d){const p=point(f,u,v,d);return frame(p[0],p[2],f.nx,f.nz,p[1]);}
    function block(f,u,y,d,w,h,dep,mat){
      stamp(boxGeo,mat,...point(f,u,y,d),w,h,dep,Math.atan2(f.nx,f.nz));
    }
    function tube(f,u,y,d,diam,h,mat,geo=roundGeo) {
      stamp(geo,mat,...point(f,u,y,d),diam,h,diam,Math.atan2(f.nx,f.nz));
    }
    function orb(f,u,y,d,w,h,depth,mat,rx=0,rz=0){
      stamp(pebbleGeo,mat,...point(f,u,y,d),w,h,depth,Math.atan2(f.nx,f.nz),rx,rz);
    }
    function quad(mat,points,uv=[[0,0],[1,0],[1,1],[0,1]]) {
      let bucket=surfaces.get(mat);if(!bucket){bucket={pos:[],uv:[]};surfaces.set(mat,bucket);}
      const order=points.length===3?[0,1,2]:[0,1,2,0,2,3];
      for(const i of order){const [x,y,z]=points[i];bucket.pos.push(x,scaledY(y),z);bucket.uv.push(...uv[i]);}
    }
    function panel(f,u,y,d,w,h,mat){
      quad(mat,[point(f,u-w/2,y-h/2,d),point(f,u+w/2,y-h/2,d),point(f,u+w/2,y+h/2,d),point(f,u-w/2,y+h/2,d)]);
    }
    function simplify(ring){
      let r=ring.filter((p,i)=>!i||Math.hypot(p[0]-ring[i-1][0],p[1]-ring[i-1][1])>.03);
      if(Math.hypot(r[0][0]-r.at(-1)[0],r[0][1]-r.at(-1)[1])<.05)r=r.slice(0,-1);
      // OSM ways contain extra nodes for entrances and adjacent paths.
      let changed=true;
      while(changed&&r.length>3){changed=false;
        for(let i=0;i<r.length;i++){const a=r[(i+r.length-1)%r.length], b=r[i], c=r[(i+1)%r.length];
          const dx=c[0]-a[0], dz=c[1]-a[1], len=Math.hypot(dx,dz);
          if(len>0 && Math.abs(dx*(a[1]-b[1])-dz*(a[0]-b[0]))/len<.19 &&
            (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>=0){
            r.splice(i,1);changed=true;break;
          }
        }
      }
      return r;
    }
    function average(ring){return ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]);}
    function eachWall(ring,ground,cb,inside=false){
      const area=ring.reduce((s,a,i)=>{const b=ring[(i+1)%ring.length];return s+a[0]*b[1]-b[0]*a[1];},0);
      const sign=(area>=0?1:-1)*(inside?-1:1);
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        if(len<.15)continue;
        cb(frame((a[0]+b[0])/2,(a[1]+b[1])/2,sign*dz/len,-sign*dx/len,ground),len);
      }
    }
    function roof(ring,holes,y,mat){
      const vs=ring.concat(...holes);
      const flat=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p))));
      for(const ids of flat)quad(bothSides(mat),ids.map(i=>[vs[i][0],y,vs[i][1]]));
    }
    function shell(ring,holes,ground,top,mat,face){
      const wallMat=bothSides(mat);
      function draw(f,len){const bot=Math.min(-4,heightAt(f.x,f.z)-ground-1);
        quad(wallMat,[point(f,-len/2,bot,0),point(f,len/2,bot,0),point(f,len/2,top,0),point(f,-len/2,top,0)],
          [[0,bot/3],[len/3,bot/3],[len/3,top/3],[0,top/3]]);
        if(face)face(f,len);
      }
      eachWall(ring,ground,draw);
      for(const h of holes)eachWall(h,ground,draw,true);
      roof(ring,holes,ground+top,slate);
    }
    function sash(f,u,y,w,h,typ='plain',d=0){
      const accent=typ==='dark'?cornice:cream,modern=typ==='glass';
      framedLight(f,u,y,w,h,d,modern?metal:accent,modern?1:typ==='tall'?3:2,modern?1:4,
        Math.abs(Math.round(u+f.x+y))%4===1?smokedGlass:coolGlass);
      if(typ!=='glass'){
        block(f,u,y-h/2-.08,d+.12,w+.29,.14,.32,accent);
        if(typ==='tall')block(f,u,y+h/2+.10,d+.10,w+.32,.21,.25,accent);
      }
    }
    function row(f,len,y,w,h,step,kind='plain',test=null){
      if(len<w+.8)return;
      const n=Math.max(1,Math.round(len/step));
      for(let i=0;i<n;i++){const u=(i+.5)*len/n-len/2;if(!test||test(u))sash(f,u,y,w,h,kind);}
    }
    function sign(f,u,y,d,w,h,message,bg,fg){
      const tex=canvasTexture(512,80,(ctx,width,height)=>{
        ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
        ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 39px Georgia,serif';ctx.fillText(message,width/2,height*.55,width*.91);
      });
      panel(f,u,y,d,w,h,paint(0xffffff,{map:tex}));
    }
    function pediment(f,u,base,d,width,height,mat){
      quad(bothSides(mat),[point(f,u-width/2,base,d),point(f,u+width/2,base,d),point(f,u,base+height,d)]);
      const pitch=Math.atan2(height,width/2),len=Math.hypot(width/2,height);
      for(const side of [-1,1]){
        stamp(boxGeo,ivory,...point(f,u+side*width*.25,base+height*.5,d+.05),len+.18,.24,.46,Math.atan2(f.nx,f.nz),0,-side*pitch);
      }
    }
    function column(f,u,bottom,d,dia,h,mat,ionic=false){
      const cap=dia*.32,base=dia*.24;
      tube(f,u,bottom+base/2,d,dia*1.32,base,mat);tube(f,u,bottom+base+.09,d,dia*1.15,.17,mat);
      tube(f,u,bottom+(h-cap+base)/2,d,dia,h-cap-base,mat,pillarGeo);
      tube(f,u,bottom+h-cap*.95,d,dia*1.15,cap*.56,mat);
      block(f,u,bottom+h-cap*.34,d,dia*1.33,cap*.68,dia*1.26,mat);
      if(ionic)for(const side of [-1,1]){
        orb(f,u+side*dia*.5,bottom+h-cap*.58,d+dia*.42,dia*.32,dia*.30,dia*.24,mat);
        orb(f,u+side*dia*.5,bottom+h-cap*.59,d+dia*.52,dia*.17,dia*.16,dia*.08,shadowStone);
      }
    }
    function floorRing(f,width,near,far){
      return [[-width/2,near],[width/2,near],[width/2,far],[-width/2,far]].map(([u,d])=>{
        const p=point(f,u,0,d);return [p[0],p[2]];
      });
    }
    function walkableSlab(f,width,near,far,top){
      stairSurfaces.push({ring:floorRing(f,width,near,far),y:scaledY(f.y+top)});
    }
    function gradeAt(f,u,d){
      const [x,,z]=point(f,u,0,d);return heightAt(x,z)+.013;
    }
    function stairs(f,width,depth,height,count,d=0,{landing=d,footY,rails=[]}={}){
      const scale=verticalScale,zero=scaledY(f.y),top=zero+height*scale;
      const spans=Math.max(2,Math.ceil(width/1.4)),us=[],grades=[];
      for(let j=0;j<=spans;j++){
        const u=width*(j/spans-.5);
        us.push(u);grades.push(footY??gradeAt(f,u,d+depth));
      }
      count=Math.max(count,Math.ceil((top-Math.min(...grades))/.18));
      const groundAcross=u=>{
        const t=Math.max(0,Math.min(spans,(u/width+.5)*spans));
        const i=Math.min(Math.floor(t),spans-1);return grades[i]+(grades[i+1]-grades[i])*(t-i);
      };
      const rel=y=>(y-zero)/scale,pt=(u,y,dist)=>point(f,u,rel(y),dist);
      const tint=bothSides(paving),step=depth/count;
      for(let i=0;i<count;i++){
        const near=d+i*step,far=near+step,frac=(count-i)/count;
        const tread=u=>{const gy=groundAcross(u);return gy+(top-gy)*frac;};
        const at=(u,dist)=>pt(u,tread(u),dist);
        for(let j=1;j<=spans;j++){
          const a=us[j-1],b=us[j];
          quad(tint,[at(a,far),at(b,far),at(b,near),at(a,near)]);
          const lower=u=>i+1===count?Math.min(groundAcross(u)-.035,gradeAt(f,u,far)-.035):tread(u)-(top-groundAcross(u))/count;
          quad(tint,[pt(a,lower(a),far),pt(b,lower(b),far),at(b,far),at(a,far)]);
        }
        for(const u of [-width/2,width/2])
          quad(tint,[at(u,near),at(u,far),pt(u,Math.min(gradeAt(f,u,far),tread(u))-.20,far),pt(u,Math.min(gradeAt(f,u,near),tread(u))-.20,near)]);
        stairSurfaces.push({ring:floorRing(f,width,near,far),y:i===0?top:(x,z)=>tread((x-f.x)*f.nz-(z-f.z)*f.nx)});
      }
      if(landing<d){
        block(f,0,height-.10/scale,(landing+d)/2,width,.20/scale,d-landing,paving);
        walkableSlab(f,width,landing,d,height);
      }
      for(const u of rails){
        const first=groundAcross(u)+(top-groundAcross(u))/count;
        const head=pt(u,top+.91,d+.5*step),foot=pt(u,first+.91,d+depth-.5*step);
        const dz=Math.hypot(head[0]-foot[0],head[2]-foot[2]),rise=head[1]-foot[1];
        const rot=Math.atan2(dz,rise||.0001),l=Math.hypot(dz,rise);
        stamp(roundGeo,iron,(head[0]+foot[0])/2,(head[1]+foot[1])/2,(head[2]+foot[2])/2,.058,l,.058,Math.atan2(-f.nx,-f.nz),rot);
        for(let j=0,n=Math.ceil(depth/1.6);j<=n;j++){
          const i=Math.round((count-1)*j/n),dist=d+(i+.5)*step,y=top-(top-groundAcross(u))*i/count;
          tube(f,u,rel(y)+.45/scale,dist,.047,.92/scale,iron);
        }
      }
    }
    function hip(f,w,d,h,y,mat){
      const face=bothSides(mat),ridge=Math.max(0,(w-d)*.5),pt=(u,v,z)=>point(f,u,v,z);
      const lo=[pt(-w/2,y,-d/2),pt(w/2,y,-d/2),pt(w/2,y,d/2),pt(-w/2,y,d/2)];
      const a=pt(-ridge,y+h,0),b=pt(ridge,y+h,0);
      quad(face,[lo[0],lo[1],b,a]);quad(face,[lo[2],lo[3],a,b]);
      quad(face,[lo[3],lo[0],a]);quad(face,[lo[1],lo[2],b]);
    }
    // The three openings have deep vaults behind the front ashlar.
    function bascomArcade(f){
      const face=bothSides(stone);
      const left=-6.88,right=6.88,bottom=.05,top=4.65,depth=-1.95;
      const front=.035, vault=bothSides(shadowStone);
      function skin(corners){
        quad(face,corners.map(([u,y])=>point(f,u,y,front)),
          corners.map(([u,y])=>[u/3,y/3]));
      }

      let prev=left;
      const spring=2.45;
      for(const [index,c] of [-4.61,-.016,4.65].entries()){
        const rad=1.431,l=c-rad,r=c+rad;
        skin([[prev,bottom],[l,bottom],[l,top],[prev,top]]);
        for(const x of [l,r])quad(vault,[point(f,x,bottom,front),point(f,x,bottom,depth),point(f,x,spring,depth),point(f,x,spring,front)]);
        for(let j=0;j<16;j++){
          const a=Math.PI*(1-j/16),b=Math.PI*(1-(j+1)/16);
          const x0=c+rad*Math.cos(a),x1=c+rad*Math.cos(b);
          const h0=spring+.87*Math.sin(a),h1=spring+.87*Math.sin(b);
          skin([[x0,h0],[x1,h1],[x1,top],[x0,top]]);
          quad(vault,[point(f,x0,h0,front),point(f,x1,h1,front),point(f,x1,h1,depth),point(f,x0,h0,depth)]);
          const from=a-.009,to=b+.009,corner=(ang,rx,ry)=>point(f,c+rx*Math.cos(ang),spring+ry*Math.sin(ang),front+.056);
          quad(bothSides(j===7||j===8?paleStone:goldStone),[corner(from,rad,.87),corner(to,rad,.87),
            corner(to,rad+.31,1.17),corner(from,rad+.31,1.17)]);
        }
        block(f,c,(spring+1.0)/2,depth-.08,r-l+.16,spring+1.0,.12,shadowStone);
        if(index===1){
          const entry=move(f,c,.12,depth);
          block(entry,0,1.48,.04,1.67,2.96,.13,bronze);
          framedLight(entry,0,1.52,1.18,1.69,.10,bronzeLight,2,4);
          framedLight(entry,0,2.70,1.24,.43,.10,bronzeLight,2,1);
          block(entry,.52,1.17,.24,.052,.34,.085,ivory);
        }else{
          block(f,c,1.26,depth+.023,.93,.59,.085,bronze);
          block(f,c,1.26,depth+.079,.80,.47,.035,iron);
        }
        prev=r;
      }
      skin([[prev,bottom],[right,bottom],[right,top],[prev,top]]);
      for(const edge of [left,right])block(f,edge,2.32,-2.55,.26,4.62,5.15,goldStone);
      for(const side of [-1,1]){
        const edge=side*(right+.141),ashlar=bothSides(stone);
        quad(ashlar,[point(f,edge,.10,-5.09),point(f,edge,.10,.017),point(f,edge,4.6,.017),point(f,edge,4.6,-5.09)],[[0,0],[5.18,0],[5.18,7.87],[0,7.87]]);
        // The historic portico is flanked by two black standards with opal globes.
        const u=side*7.16;
        block(f,u,.20,.43,.73,.38,.81,shadowStone);
        block(f,u,.46,.43,.55,.16,.56,iron);
        tube(f,u,.83,.43,.39,.69,iron,pillarGeo);
        tube(f,u,1.81,.43,.225,1.54,iron,pillarGeo);
        tube(f,u,2.58,.43,.35,.19,iron);
        tube(f,u,2.79,.43,.27,.22,iron);
        orb(f,u,3.12,.43,.49,.55,.49,ivory);
      }
      block(f,0,.06,-2.40,right-left,.12,5.13,paving);
    }
    function bascomBay(f,u,bay,pavilion){
      const width=Math.min(bay*.51,1.46);
      romanWindow(f,u,.73,width,2.89,goldStone);
      for(const y of [6.55,10.69]){
        framedLight(f,u,y,width,2.19,.06,cream,2,4);
        block(f,u,y-1.22,.13,width+.30,.15,.34,cornice);
        block(f,u,y+1.18,.10,width+.26,.17,.29,goldStone);
      }
      if(pavilion){
        pediment(f,u,7.86,.20,width+.49,.32,paleStone);
        for(const side of [-1,1])block(f,u+side*bay*.45,8.53,.11,.21,7.90,.28,goldStone);
      }
    }
    function bascom(b){
      const src=simplify(b.ring), east=frame(8.42,-37.9,.989,.144),ground=heightAt(9,-38)-.03;
      east.y=ground;
      // The footprint includes the projecting loggia. Pull its main wall back
      // to expose the free-standing column shafts and shadow under the porch.
      const ring=simplify(src.map(p=>{
        const [u,d]=local(east,p);
        if(Math.abs(u)<7.3&&d>-5.55){const q=point(east,u,0,-5.6);return [q[0],q[2]];}
        return p;
      }));
      const groundRing=simplify(src.map(p=>{
        const [u,d]=local(east,p);
        if(Math.abs(u)<7.3&&d>-1.95){const q=point(east,u,0,-1.95);return [q[0],q[2]];}
        return p;
      }));
      groundFootprints.set(b.id,[groundRing,...[[-6.46,.84],[-2.31,1.74],[2.32,1.80],[6.48,.80]].map(([u,w])=>floorRing(move(east,u,0,0),w,-1.95,.035))]);
      const top=13.35;
      shell(ring,(b.holes||[]).map(simplify),ground,top,stone,(f,len)=>{
        if(len<.75)return;
        block(f,0,1.0,.005,len,2.5,.18,stoneBase);
        block(f,0,4.30,.11,len+.04,.23,.34,goldStone);
        block(f,0,top-.45,.14,len+.10,.30,.47,cream);
        block(f,0,top-.12,.17,len+.28,.24,.58,ivory);
        if(len>2.4){
          const [offset,depth]=local(east,[f.x,f.z]);
          if(f.nx>.88 && Math.abs(offset)>12.6 && depth>-14.2 && len>2.8){
            const pavilion=Math.abs(offset)>29 && len>8;
            const bays=pavilion?3:Math.max(1,Math.round(len/3.23)),width=len/bays;
            for(let i=0;i<bays;i++)bascomBay(f,(i+.5)*width-len/2,width,pavilion);
            return;
          }
          const gate=(u)=>{const q=point(f,u,0,0);const [bu,bd]=local(east,[q[0],q[2]]);return !(Math.abs(bu)<7.0&&bd>-8);};
          row(f,len,2.55,1.15,1.72,3.06,'plain',gate);
          row(f,len,6.35,1.19,2.0,3.06,'plain',gate);
          row(f,len,10.09,1.23,2.05,3.06,'plain',gate);
        }
      });
      // Raised central pavilion, hipped standing-seam roof and attic lights.
      const pavilion=move(east,0,0,-5.32);
      block(east,0,7.77,-13.4,25.1,15.55,16.0,goldStone);
      quad(bothSides(stone),[point(pavilion,-12.55,0,0),point(pavilion,12.55,0,0),point(pavilion,12.55,15.53,0),point(pavilion,-12.55,15.53,0)],[[0,0],[8.37,0],[8.37,5.18],[0,5.18]]);
      for(const side of [-1,1])for(const off of [8.13,11.02]){
        const u=side*off;
        bascomBay(pavilion,u,2.89,false);
      }
      block(pavilion,0,4.30,.09,25.21,.23,.32,goldStone);
      block(pavilion,0,12.33,.07,25.22,.30,.33,cream);
      for(let i=-4;i<=4;i++)sash(pavilion,i*2.55,14.36,1.04,1.20);
      block(east,0,15.56,-13.4,25.7,.36,16.6,cornice);
      // A forward ridge and a pair of squat ventilators are prominent on the
      // actual silver roof when viewed uphill from the Lincoln terrace.
      const roofMat=paint(0x929a94,{metalness:.10,roughness:.64});
      const lowRoof=[[-12.82,15.76,-21.70],[12.82,15.76,-21.70],[12.82,15.76,-5.10],[-12.82,15.76,-5.10]];
      const rr=lowRoof.map(([u,y,d])=>point(east,u,y,d));
      const a=point(east,-4.95,20.12,-10.33),bTip=point(east,4.95,20.12,-10.33),roofFace=bothSides(roofMat);
      quad(roofFace,[rr[0],rr[1],bTip,a]);quad(roofFace,[rr[2],rr[3],a,bTip]);
      quad(roofFace,[rr[3],rr[0],a]);quad(roofFace,[rr[1],rr[2],bTip]);
      for(const u of [-3.90,3.90]){
        tube(east,u,19.27,-9.48,.59,.86,metal);
        tube(east,u,19.78,-9.48,.88,.23,roofMat);
      }
      for(let u=-10;u<=10;u+=1.4){
        const eaves=point(east,u,15.78,-5.08), end=point(east,u,19.15,-9.18);
        const vec=new T.Vector3().fromArray(end).sub(new T.Vector3().fromArray(eaves));
        const seam=new T.Matrix4().compose(new T.Vector3().fromArray(eaves).addScaledVector(vec,.5),
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.clone().normalize()),
          new T.Vector3(.045,vec.length(),.045));
        let byGeo=primitives.get(metal);if(!byGeo){byGeo=new Map();primitives.set(metal,byGeo);}
        let list=byGeo.get(boxGeo);if(!list){list=[];byGeo.set(boxGeo,list);}list.push(seam);
      }
      // Light, level parapets and finials along the lower side wings.
      for(const side of [-1,1]){
        const w=22,d=-9.55;
        block(east,side*22,13.74,d,w,.19,.37,ivory);
        for(let i=0;i<=Math.floor(w/.58);i++)block(east,side*22-w/2+i*.58,13.51,d,.12,.53,.18,cream);
      }
      // Golden arcade with three deep arched openings below the white loggia.
      bascomArcade(east);
      block(east,0,4.78,-2.4,14.5,.48,5.6,cream);
      block(east,0,4.98,-2.35,14.8,.18,5.8,ivory);
      for(const u of [-6.35,-4.96,-1.67,1.64,4.94,6.35])column(east,u,5.04,.01,.83,6.56,ivory,true);
      // The side rows are visible in oblique views approaching the portico.
      for(const u of [-6.35,6.35])for(const d of [-2.4,-4.6])column(east,u,5.04,d,.73,6.56,ivory,true);
      block(east,0,5.60,-.48,13,.14,.24,ivory);
      for(let u=-6.3;u<6.4;u+=.35)tube(east,u,5.30,-.48,.104,.54,cream,pillarGeo);
      block(east,0,11.99,-2.25,14.68,.87,5.60,cream);
      sign(east,0,12.03,.61,11.2,.70,'B A S C O M   H A L L','#e1d9c5','#635e56');
      block(east,0,12.51,-2.22,15.12,.28,6.0,ivory);
      pediment(east,0,12.64,.84,15.05,2.50,ivory);
      orb(east,0,13.46,.92,1.45,.62,.045,shadowStone);
      orb(east,0,13.45,.96,1.14,.39,.05,metal);
      // A second recessed pediment order and dentils outline the white cornice.
      pediment(east,0,12.83,.88,12.72,2.03,cream);
      for(let u=-6.97;u<=6.98;u+=.34)block(east,u,12.39,.77,.15,.15,.19,paleStone);
      for(let i=0;i<3;i++){
        const u=(i-1)*3.28;
        const cloth=paint(0xffffff,{side:T.DoubleSide,map:canvasTexture(140,260,(ctx,w,h)=>{
          ctx.fillStyle='#983043';ctx.fillRect(0,0,w,h);ctx.fillStyle='#f5ece0';
          ctx.font='bold 114px Georgia,serif';ctx.textAlign='center';ctx.fillText('175'[i],w/2,h*.62);
        })});
        panel(east,u,8.49,-.96,2.32,5.32,cloth);
        block(east,u,11.22,-1.04,2.42,.09,.11,metal);
      }
      walkableSlab(east,13.76,-1.95,.165,.12);
      stairs(east,8.4,1.22,.12,3,.42,{landing:.165});
      tube(east,0,19.5,-14,.079,6.0,metal);
      const flag=paint(0xffffff,{map:canvasTexture(112,70,(ctx,w,h)=>{
        for(let i=0;i<13;i++){ctx.fillStyle=i%2?'#efe7d6':'#aa4e51';ctx.fillRect(0,i*h/13,w,h/13+1);}
        ctx.fillStyle='#455c73';ctx.fillRect(0,0,45,h*7/13);
      })});
      panel(east,1.2,21.55,-14,2.3,1.21,bothSides(flag));
    }
    function lincoln(){
      const f=frame(25.24,-35.32,.99,.144),g=heightAt(f.x,f.z);
      f.y=g;
      block(f,0,.14,0,3.05,.27,2.80,stoneBase);
      block(f,0,.39,0,2.70,.24,2.42,cornice);
      block(f,0,.60,0,2.48,.18,2.23,shadowStone);
      block(f,0,1.56,0,2.22,1.79,1.99,stoneBase);
      block(f,0,2.54,0,2.45,.23,2.18,cornice);
      block(f,0,2.72,0,2.60,.14,2.32,stoneBase);
      block(f,0,2.87,0,1.88,.16,1.75,bronze);
      // Seated silhouette, coat, chair arms, knees and forward boots.
      block(f,0,3.49,-.28,1.05,1.12,.77,bronze);
      block(f,0,4.2,-.50,1.02,1.66,.24,bronze);
      for(const s of [-1,1]){
        block(f,s*.61,3.62,-.08,.19,1.32,.88,bronze);
        block(f,s*.6,4.15,-.02,.28,.15,1.00,bronzeLight);
        orb(f,s*.30,3.56,.30,.51,.49,1.0,bronze);
        orb(f,s*.33,3.21,.57,.31,.67,.32,bronze,0.09);
        orb(f,s*.33,2.98,.73,.36,.24,.62,bronzeLight);
        orb(f,s*.48,4.36,-.13,.35,.77,.39,bronze,0,s*-.16);
        orb(f,s*.54,4.09,.23,.25,.24,.58,bronze);
        orb(f,s*.54,4.08,.45,.22,.18,.26,bronzeLight);
      }
      orb(f,0,4.24,-.16,1.05,1.35,.68,bronze,-.10);
      orb(f,0,5.02,-.12,.26,.40,.28,bronzeLight);
      orb(f,0,5.31,-.11,.48,.65,.49,bronzeLight);
      orb(f,0,5.47,-.18,.51,.43,.50,bronze);
      orb(f,0,5.29,.128,.13,.17,.17,bronzeLight);
      orb(f,0,5.13,.087,.30,.23,.17,bronze);
      sign(f,0,1.57,1.012,1.12,.38,'A. LINCOLN','#685e47','#d5c5a3');
      // Lapels, waistcoat and book shift the silhouette towards Weinman's
      // seated figure and define his face and hands in the frontal view.
      const cloth=bothSides(bronzeLight);
      quad(cloth,[point(f,-.39,4.79,.13),point(f,-.06,4.22,.22),point(f,-.10,4.66,.26)]);
      quad(cloth,[point(f,.36,4.79,.14),point(f,.06,4.18,.24),point(f,.10,4.65,.26)]);
      quad(bothSides(recess),[point(f,-.10,4.79,.23),point(f,.11,4.79,.23),point(f,.02,4.54,.28)]);
      for(const side of [-1,1]){
        orb(f,side*.11,5.34,.13,.13,.055,.055,bronze);
        orb(f,side*.09,5.26,.14,.095,.095,.050,bronzeLight);
        for(let i=0;i<3;i++)orb(f,side*(.35+i*.055),4.11,.464,.043,.13,.09,bronzeLight);
      }
      for(const y of [4.35,4.50])orb(f,.02,y,.228,.055,.055,.055,bronzeLight);
      block(f,-.47,3.90,.53,.42,.080,.67,bronzeLight);
    }
    function chamberlin(b){
      const ring=simplify(b.ring), holes=(b.holes||[]).map(simplify);
      const west=frame(-166.03,117.08,-1,-.005), south=frame(-115.07,155.01,-.003,1);
      const g=heightAt(west.x,west.z)-.16;west.y=g;south.y=g;
      const top=20.75;
      const sashMetal=paint(0xb7b4a7,{metalness:.14,roughness:.62});
      const lowerGlass=smokedGlass,upperGlass=coolGlass;
      const blind=paint(0xbdb7a5);
      function labWindow(f,u,y,w,h,glazing,d=0){
        // All rails share the wall's horizontal axis. The glass contains only reflections and blinds.
        const face=d+.078, rail=face+.024, rim=.055;
        block(f,u,y,d+.027,w+.16,h+.15,.094,recess);
        panel(f,u,y,face,w,h,glazing);
        // Individual offices have different shade positions behind the common frame.
        const bay=Math.abs(Math.round(f.x+u)*17+Math.round(f.z-u)*13+Math.round(y)*7)%13;
        if(bay<4){
          const drop=h*(.10+bay*.065),head=y+h/2;
          panel(f,u,head-drop/2,face+.009,w,drop,blind);
          panel(f,u,head-drop,face+.011,w,.022,shadowStone);
        }
        for(const side of [-1,1]){
          block(f,u+side*(w/2+rim/2),y,rail,rim,h+.10,.10,sashMetal);
          block(f,u,y+side*(h/2+rim/2),rail,w+rim*2,rim,.10,sashMetal);
          panel(f,u+side*w/6,y,rail,.032,h,sashMetal);
          panel(f,u,y+side*h/4,rail,w,.034,sashMetal);
        }
        block(f,u,y,rail+.018,w,.072,.073,sashMetal);
        block(f,u,y-h/2-.105,d+.11,w+.29,.115,.29,paleStone);
      }
      shell(ring,holes,g,top,creamBrick,(f,len)=>{
        const front=f.nz>.8 && f.z>149, side=f.nx<-.85&&f.x< -157;
        if(len<.62)return;
        const porch=side&&f.x< -164;
        const trims=[[1.46,3.05,stoneBase],[4.45,.31,cornice],[8.28,.25,paleStone],[16.77,.40,paleStone],[20.43,.29,cream]];
        for(const [y,h,m] of trims)block(f,0,y,.045,len+.04,h,.26,m);
        if(len<1.8||porch)return;
        const test=u=>{const p=point(f,u,0,0);
          return !(front&&Math.abs(p[0]-south.x)<11.2)&&!(side&&Math.abs(p[2]-west.z)<4.0);};
        if(front && Math.abs(f.x-south.x)<10.9)return;
        const n=Math.max(1,Math.round(len/(front?4.30:4.04))),w=len/n;
        for(let i=0;i<n;i++){
          const u=(i+.5)*w-len/2;if(!test(u))continue;
          if(len<2.35)continue;
          // The lower tier is rusticated. The next two storeys share shallow
          // engaged brick piers. Upper lights sit behind a separate cornice.
          sash(f,u,2.25,1.20,1.22,'dark');
          const sw=Math.min(w*.53,1.91);
          labWindow(f,u,6.12,sw,2.76,lowerGlass);
          for(const h of [10.54,14.58]){
            labWindow(f,u,h,sw,2.69,i%4===1?lowerGlass:upperGlass);
          }
          labWindow(f,u,18.73,sw*.95,2.27,upperGlass);
          if(w>2.2){
            block(f,u-w/2+.10,12.54,.055,.30,8.03,.25,goldStone);
            block(f,u-w/2+.10,16.50,.13,.48,.21,.33,paleStone);
          }
        }
      });
      const roofF=frame(-116,119,0,1,g);
      for(const [u,d,w,h,depth] of [[-27,-9,21,2.6,12],[9,11,38,2.4,13],[-5,5,25,3.6,8],[28,3,15,2.1,7]]){
        block(roofF,u,top+h/2,d,w,h,depth,creamBrick);
        block(roofF,u,top+h+.1,d,w+.6,.23,depth+.6,slate);
      }
      // University Avenue's temple has single outer columns, two paired
      // interior groups, three deep window bays and a stepped stone parapet.
      const terraceLevel=(heightAt(south.x,south.z+3)-g+1.12)/verticalScale;
      // The University Ave sidewalk sits several metres above Charter Street.
      // Set the threshold to its own terrace, retaining one level roofline.
      const sf=move(south,0,0,.40), bottom=terraceLevel-.24, width=21.7;
      quad(bothSides(modernStone),[point(sf,-width/2,bottom,0),point(sf,width/2,bottom,0),
        point(sf,width/2,15.8,0),point(sf,-width/2,15.8,0)],[[0,0],[7.2,0],[7.2,4.1],[0,4.1]]);
      const spring=terraceLevel+3.48;
      for(let i=-1;i<=1;i++){
        const u=i*6.18, doorF=move(south,0,0,.58);
        // Pairs of deeply recessed glass doors, carved jambs and lintels.
        block(doorF,u,terraceLevel+1.46,.03,2.91,3.03,.23,shadowStone);
        panel(doorF,u,terraceLevel+1.45,.18,2.24,2.79,coolGlass);
        for(const side of [-1,1]){
          const edge=u+side*1.39;
          block(doorF,edge,terraceLevel+1.51,.22,.26,2.99,.51,cream);
          block(doorF,edge,terraceLevel+.22,.24,.34,.31,.57,paleStone);
          block(doorF,edge,terraceLevel+2.92,.27,.48,.20,.61,cornice);
          block(doorF,u+side*.11,terraceLevel+1.21,.29,.045,.51,.07,cream);
        }
        block(doorF,u,terraceLevel+2.98,.21,3.20,.23,.52,cornice);
        block(doorF,u,terraceLevel+3.19,.24,3.48,.22,.65,paleStone);
        block(doorF,u,terraceLevel+3.01,.58,3.37,.43,.08,paleStone);
        for(const side of [-1,1]){
          const cx=u+side*1.09;
          orb(doorF,cx,terraceLevel+3.01,.64,.31,.23,.068,cornice);
          for(const offset of [-.26,.26])orb(doorF,cx+offset,terraceLevel+3.01,.64,.16,.11,.058,cornice);
        }
        block(doorF,u,terraceLevel+1.46,.245,.095,2.63,.09,metal);
        block(doorF,u,terraceLevel+2.18,.25,2.25,.07,.07,metal);
        block(doorF,u,terraceLevel+.18,.26,2.24,.13,.07,metal);
        framedLight(doorF,u,terraceLevel+2.54,2.14,.54,.257,metal,2,1,smokedGlass);
        // Full bay includes the actual recessed windows, lintels and the
        // unbroken masonry spandrel. Column pairs stand forward of this wall.
        const lower=spring+.07,upper=16.88;
        const span=upper-lower;
        block(south,u,(lower+upper)/2,.49,3.72,span,.14,paleStone);
        for(const level of [.24,.74]){
          labWindow(south,u,lower+span*level,2.10,span*.335,level<.5?lowerGlass:upperGlass,.55);
        }
      }
      block(south,0,spring-.07,.80,21.80,.24,1.54,cornice);
      for(const u of [-8.63,-3.64,-2.23,2.23,3.62,8.60]){
        block(south,u,spring+.07,1.20,1.13,.26,1.41,cream);
        column(south,u,spring+.19,1.38,.91,16.94-spring,paleStone,true);
      }
      for(const u of [-10.51,10.51]){
        block(south,u,(spring+17.04)/2,.81,.92,17.04-spring,1.35,paleStone);
        block(south,u,spring+.28,.87,1.14,.50,1.47,cream);
      }
      block(south,0,17.46,.71,22.3,.81,2.35,cream);
      block(south,0,17.95,.91,22.95,.27,2.54,cornice);
      block(south,0,18.12,.95,23.20,.18,2.56,paleStone);
      // The stepped crown projects above both wings. The front plane is
      // separated from its coping and the shadow-casting cornice below.
      block(south,0,19.33,.80,21.40,2.67,1.30,paleStone);
      for(const u of [-6.21,0,6.21]){
        block(south,u,19.34,1.48,4.93,1.09,.09,cornice);
        block(south,u,19.34,1.54,4.65,.86,.08,paleStone);
      }
      for(const u of [-9.30,-3.13,3.13,9.30]){
        block(south,u,20.66,.86,2.72,.33,1.54,paleStone);
        block(south,u,20.90,.85,2.87,.18,1.63,cornice);
      }
      for(let u=-11;u<11;u+=.51)block(south,u,17.78,2.01,.19,.175,.30,paleStone);
      block(south,0,terraceLevel*.5,2.09,22.5,terraceLevel,3.85,cornice);
      block(south,0,terraceLevel-.065,2.09,22.75,.15,4.04,paleStone);
      walkableSlab(south,22.75,.07,4.11,terraceLevel+.01);
      for(const side of [-1,1]){
        for(let i=0;i<21;i++){
          const u=side*(2.75+i*.405);
          block(south,u,terraceLevel+.44,4.04,.045,.85,.054,iron);
        }
        for(const h of [.18,.65,.88])block(south,side*6.82,terraceLevel+h,4.04,8.20,.039,.05,iron);
        for(let i=0;i<7;i++)block(south,side*10.92,terraceLevel+.44,1.0+i*.47,.046,.85,.05,iron);
        for(const h of [.19,.87])block(south,side*10.92,terraceLevel+h,2.52,.05,.045,3.03,iron);
      }
      stairs(south,5.48,3.25,terraceLevel+.01,8,4.11);
      // Projecting buff, square two-storey entry on Charter Street.
      block(west,0,4.28,-1.6,8.7,8.45,3.2,cornice);
      for(const u of [-2.12,0,2.12])sash(move(west,0,0,.06),u,6.12,1.42,2.62,'tall');
      for(const u of [-2.05,2.05]){
        block(west,u,1.7,.06,2.68,3.16,.30,shadowStone);
        panel(west,u,1.69,.22,2.36,2.88,coolGlass);
        block(west,u,1.65,.25,.085,2.66,.08,cream);
      }
      block(west,0,3.69,.06,8.96,.89,.8,paleStone);
      sign(west,0,3.72,.47,8.01,.70,'C H A M B E R L I N   H A L L','#c8ba9c','#71654f');
      for(const u of [-4.02,4.02]){tube(west,u,4.09,.75,.10,.60,iron);orb(west,u,4.52,.76,.35,.54,.35,glass);}
      block(west,0,8.60,-1.44,9.14,.32,3.90,paleStone);
    }
    function historicHall(b){
      const ring=simplify(b.ring), isNorth=b.name.startsWith('North'), center=average(ring);
      const f=frame(center[0],center[1],.99,.144);
      const coords=ring.map(p=>local(f,p)), us=coords.map(c=>c[0]),ds=coords.map(c=>c[1]);
      const u0=Math.min(...us),u1=Math.max(...us),d0=Math.min(...ds),d1=Math.max(...ds);
      const ground=heightAt(...center);
      const lowBand=paint(0xa0967d),shutter=paint(0x727868),lightDoor=paint(0xc7bfa8);
      const rf=move(f,(u0+u1)*.5,0,(d0+d1)*.5);rf.y=ground;
      const entryOffsets=isNorth?[0]:[-8.72,8.62];
      shell(ring,[],ground,12.7,grayStone,(wall,len)=>{
        const end=len<18;
        // Both historic halls have very restrained sandstone elevations and
        // just two openings on the short end facing the mall.
        const step=end?len/2:3.27,bays=Math.max(1,Math.round(len/step)),w=len/bays;
        for(let i=0;i<bays;i++){
          const u=(i+.5)*w-len/2,width=Math.min(w*(end?.40:.54),isNorth?1.13:1.40);
          for(const [floor,y] of [2.18,5.43,8.50,11.34].entries()){
            const h=floor===0?1.93:1.69;
            if(isNorth && end && floor===0){
              block(wall,u,y,.06,width,h,.17,shutter);
              for(let j=0;j<9;j++)block(wall,u,y+h*(j/10-.4),.16,width*.92,.046,.062,lowBand);
            }else{
              framedLight(wall,u,y,width,h,.04,isNorth?cream:shutter,isNorth?2:3,isNorth?4:2,
                i%3===0?smokedGlass:coolGlass);
            }
            block(wall,u,y-h/2-.10,.12,width+.28,.14,.34,lowBand);
            block(wall,u,y+h/2+.10,.09,width+.26,.16,.26,cornice);
          }
        }
        block(wall,0,.17,.01,len,.36,.15,lowBand);
        block(wall,0,12.37,.06,len+.12,.23,.29,paleStone);
        block(wall,0,12.63,.13,len+.30,.26,.49,cream);
        block(wall,0,12.84,.21,len+.43,.15,.55,ivory);
        if(!end)for(const sign of [-1,1]){
          const u=sign*(len/2-.30);
          block(wall,u,6.15,.14,.094,12.53,.11,metal);
          block(wall,u,12.53,.17,.25,.35,.29,metal);
        }
      });
      hip(rf,u1-u0+.6,d1-d0+.6,1.38,12.80,slate);
      for(const u of [-.30,.30])block(rf,u*(u1-u0),13.64,0,.68,1.67,.85,grayStone);
      for(const offset of entryOffsets){
        const entry=move(rf,offset,0,-(d1-d0)/2-.05);
        entry.nx*=-1;entry.nz*=-1;
        const threshold=(heightAt(entry.x,entry.z)-ground)/verticalScale;
        block(entry,0,threshold+1.74,.04,2.30,3.35,.24,cornice);
        block(entry,0,threshold+1.64,.18,1.89,3.08,.10,shadowStone);
        for(const side of [-1,1]){
          block(entry,side*.42,threshold+1.21,.26,.78,2.38,.11,lightDoor);
          framedLight(entry,side*.42,threshold+1.65,.54,.90,.28,bronzeLight,1,2,smokedGlass);
          block(entry,side*.125,threshold+1.16,.34,.073,.33,.11,iron);
        }
        sign(entry,0,threshold+2.75,.27,1.78,.42,isNorth?'NORTH HALL':'SOUTH HALL','#504c3b','#e7d29f');
        block(entry,0,threshold+3.31,.15,2.58,.22,.51,paleStone);
        block(entry,-1.50,threshold+2.22,.15,.32,.23,.41,iron);
        orb(entry,-1.50,threshold+2.55,.42,.28,.45,.26,ivory);
        block(entry,-1.50,threshold+2.79,.42,.29,.08,.30,iron);
      }
    }
    function birgeBay(f,u,width,d){
      const face=move(f,u,0,d),w=Math.min(1.68,width*.51);
      // The round head is an inset carved stone panel, with an ordinary
      // rectangular sash beneath and a separate window on the floor above.
      framedLight(face,0,6.15,w,2.49,0,cream,2,3);
      semicircle(face,0,7.55,w,.095,paleStone);
      archRing(face,0,7.55,w/2,.17,.21,cornice);
      orb(face,0,7.91,.17,.55,.55,.11,cornice);
      for(const side of [-1,1])block(face,side*(w/2+.09),6.22,.12,.18,2.67,.23,paleStone);
      framedLight(face,0,10.48,w,2.15,0,cream,2,3,smokedGlass);
      block(face,0,9.30,.13,w+.26,.16,.31,cornice);
      framedLight(face,0,14.03,w*.82,1.72,0,bronzeLight,1,3,smokedGlass);
      block(face,0,13.08,.10,w*.82+.20,.14,.25,shadowStone);
    }
    function birge(b){
      const ring=simplify(b.ring),f=frame(25.53,45.93,.144,-.99),g=f.y;
      shell(ring,(b.holes||[]).map(simplify),g,15.65,stone,(w,len)=>{
        if(len<1.2)return;
        const onFront=(u)=>{const p=point(w,u,0,0),q=local(f,[p[0],p[2]]);return !(Math.abs(q[0])<13&&q[1]>-1.2&&w.nz<-.7);};
        const [offset,depth]=local(f,[w.x,w.z]);
        if(w.nz<-.85 && Math.abs(offset)>13 && depth> -5 && len>3.1){
          const bays=Math.max(1,Math.round(len/3.62)),bw=len/bays;
          for(let i=0;i<bays;i++){
            const u=(i+.5)*bw-len/2;
            sash(w,u,-3.1,1.18,1.54,'dark');
            framedLight(w,u,2.13,Math.min(bw*.49,1.54),2.29,.03,cream,1,4,smokedGlass);
            birgeBay(w,u,bw,.03);
          }
        }else{
          for(const y of [-3.1,.05,3.9,7.65,11.0,14.15])
            row(w,len,y,1.19,y===7.65?2.1:1.65,3.28,'dark',onFront);
        }
        for(const y of [.7,4.52,11.94,15.41])block(w,0,y,.07,len+.13,.30,.39,cornice);
      });
      // North facade. Doors sit in genuine metre-deep jambs below a projecting
      // continuous sill. Two stacked orders and a recessed attic form the bays.
      // The main OSM footprint ends at d=0, which serves as the back of the doors.
      block(f,0,9.92,.16,24.8,11.50,.48,goldStone);
      const pitch=4.28,face=.53,threshold=.28,entryTop=3.59;
      for(let i=-2;i<=2;i++){
        const u=i*pitch,halfOpening=1.0;
        const entry=move(f,u,threshold,.05);
        block(entry,0,(entryTop-threshold)/2,.035,2*halfOpening,entryTop-threshold,.10,paintDoor);
        framedLight(entry,0,2.78,1.63,.73,.10,bronzeLight,1,1,smokedGlass);
        framedLight(entry,0,1.42,.88,1.22,.10,paintDoor,1,1,smokedGlass);
        for(const side of [-1,1])block(entry,side*.85,1.17,.13,.15,2.32,.13,bronze);
        block(entry,.52,1.11,.22,.052,.37,.088,cream);
        for(const side of [-1,1]){
          const a=u+side*halfOpening,b=u+side*pitch/2;
          const left=Math.min(a,b),right=Math.max(a,b);
          quad(bothSides(stone),[point(f,left,threshold,face),point(f,right,threshold,face),point(f,right,entryTop,face),point(f,left,entryTop,face)],
            [[left/3,0],[right/3,0],[right/3,(entryTop-threshold)/3],[left/3,(entryTop-threshold)/3]]);
          quad(bothSides(shadowStone),[point(f,a,threshold,.08),point(f,a,threshold,face),point(f,a,entryTop,face),point(f,a,entryTop,.08)]);
        }
        block(f,u,3.89,.30,pitch,.59,.72,cornice);
        birgeBay(f,u,pitch,.44);
      }
      for(let i=-3;i<=2;i++){
        const u=(i+.5)*pitch;
        block(f,u,8.29,.49,.37,7.77,.57,paleStone);
        block(f,u,4.48,.52,.51,.21,.68,cornice);
        block(f,u,12.11,.54,.54,.24,.73,cornice);
      }
      for(const y of [4.20,12.40,15.55])block(f,0,y,.39,25.40,.28,.93,cornice);
      stairs(f,25,2.1,threshold,5,.64,{landing:.08});
      for(const u of [-9.15,-3.12,3.19,9.12]){
        block(f,u,.94,1.51,.048,.71,.05,iron);
        block(f,u,1.29,1.20,.055,.055,.72,iron);
      }
    }
    const paintDoor=paint(0x79503c);
    // Added exterior studies keep their own roof, opening and trim profiles.
    const brownstone=masonry([150,75,55],'#9a6e58',18,8);
    const darkPlinth=masonry([98,94,84],'#8d897b',8,4);
    const ochreStone=masonry([199,162,104],'#b7a180',6,4);
    const paleRubble=masonry([178,177,158],'#979789',8,5);
    const trimSand=paint(0xc7a374),trimBrick=paint(0x995c45),castStone=paint(0xadaa92);
    const slateBlue=paint(0x686d6d),oxide=paint(0x9e5e49),louvre=paint(0x676d69,{metalness:.23});
    const shiny=paint(0xa2a7a7,{metalness:.32,roughness:.5}),gableRender=paint(0xc6bdab);
    const roofDatum=absolute=>absolute-data.terrain.base;
    function faceRoof(f,w,d,eaves,rise,wall,cover){
      // Ridge runs in frame depth; both gable ends are actual triangles.
      const corners=[[-w/2,eaves,-d/2],[w/2,eaves,-d/2],[w/2,eaves,d/2],[-w/2,eaves,d/2]].map(p=>point(f,...p));
      const far=point(f,0,eaves+rise,-d/2),near=point(f,0,eaves+rise,d/2);
      quad(bothSides(wall),[corners[0],corners[1],far]);quad(bothSides(wall),[corners[2],corners[3],near]);
      quad(bothSides(cover),[corners[1],corners[2],near,far]);quad(bothSides(cover),[corners[3],corners[0],far,near]);
    }
    function pyramid(f,w,d,y,h,mat){
      const p=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>point(f,u,y,v));
      const peak=point(f,0,y+h,0);
      for(let i=0;i<4;i++)quad(bothSides(mat),[p[i],p[(i+1)%4],peak]);
    }
    function section(ring,axis,threshold,sign){
      const out=[];
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        const da=(a[axis]-threshold)*sign,db=(b[axis]-threshold)*sign;
        if(da>=0)out.push(a);
        if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
      }
      return out;
    }
    function facadeDoor(f,width,height,y=0,name){
      block(f,0,y+height*.5,.07,width+.36,height+.19,.18,shadowStone);
      panel(f,0,y+height*.5,.19,width,height,coolGlass);
      block(f,0,y+height*.51,.24,.078,height,.10,metal);
      block(f,0,y+height*.83,.24,width,.10,.10,metal);
      for(const s of [-1,1])block(f,s*.12,y+height*.42,.265,.05,height*.22,.07,paleStone);
      if(name)sign(f,0,y+height+.33,.20,width+.65,.43,name,'#bcae96','#514e42');
    }
    function semicircle(f,u,y,w,d,material){
      const n=14;
      for(let i=0;i<n;i++){
        const a=i*Math.PI/n,b=(i+1)*Math.PI/n,r=w/2;
        quad(bothSides(material),[point(f,u,y,d),point(f,u+r*Math.cos(a),y+r*Math.sin(a),d),point(f,u+r*Math.cos(b),y+r*Math.sin(b),d)]);
      }
    }
    function archRing(f,u,spring,rad,thick,d,mat){
      const n=14;
      for(let i=0;i<n;i++){
        const a=i*Math.PI/n,b=(i+1)*Math.PI/n;
        const q=(t,r)=>point(f,u+r*Math.cos(t),spring+r*Math.sin(t),d);
        quad(bothSides(mat),[q(a,rad),q(b,rad),q(b,rad+thick),q(a,rad+thick)]);
      }
    }
    function romanWindow(f,u,sill,w,h,trim){
      const r=w*.5,vert=h-r,spring=sill+vert;
      framedLight(f,u,sill+vert/2,w,vert,.045,cream,2,4);
      semicircle(f,u,spring,w,.12,coolGlass);archRing(f,u,spring,r,.18,.16,trim);
      block(f,u,sill+vert+.015,.16,w,.085,.09,cream);
      block(f,u,spring+r*.44,.17,.065,r*.86,.085,cream);
      block(f,u,sill-.055,.14,w+.28,.13,.27,trim);
    }
    function palazzoCornice(f,len,y){
      block(f,0,y-.54,.10,len+.08,.21,.36,cornice);
      block(f,0,y-.10,.24,len+.44,.25,.70,paleStone);
      block(f,0,y+.09,.18,len+.37,.15,.55,cream);
      if(len>2)for(let u=-len*.5+.38;u<len*.5;u+=.74)block(f,u,y-.33,.24,.18,.22,.44,paleStone);
    }
    function sterling(b){
      const r=simplify(b.ring),g=roofDatum(268.4);
      // The 1914 Charter Street side is much lower than the postwar east
      // laboratory wing. A small north courtyard annex has a third roof level.
      const old=section(r,0,-105.1,-1),west=section(old,0,-142.6,-1),mid=section(old,0,-142.6,1);
      function originalFace(f,len){
        if(len<1.0)return;
        const charter=f.nx<-.88&&f.x< -157;
        const c=(u)=>{const p=point(f,u,0,0);return !(charter&&Math.abs(p[2]-41.05)<2.15);};
        block(f,0,2.23,.015,len,4.55,.20,castStone);
        for(let y=4.82;y<9.2;y+=.43)block(f,0,y,.04,len,.025,.12,shadowStone);
        block(f,0,9.18,.08,len+.05,.39,.43,cornice);
        for(const [y,w,h] of [[2.55,1.25,1.55],[6.79,1.40,2.43],[11.78,1.53,2.37],[19.52,1.54,2.25]])
          row(f,len,y,w,h,3.59,'plain',c);
        const n=Math.max(1,Math.round(len/3.59));
        if(len<=7)row(f,len,15.66,1.53,2.37,3.59,'plain',c);
        if(len>7)for(let i=0;i<n;i++){
          const u=(i+.5)*len/n-len/2;
          if(!c(u))continue;
          block(f,u,13.71,.08,1.45,.65,.12,cornice);
          block(f,u,17.58,.08,1.45,.65,.12,cornice);
          block(f,u,15.66,.052,1.72,2.50,.15,paleStone);
          framedLight(f,u,15.67,1.45,2.12,.087,cream,2,1,i%3===0?smokedGlass:coolGlass);
          block(f,u,14.50,.155,1.84,.13,.34,cornice);
          block(f,u,16.87,.105,1.85,.15,.27,paleStone);
          if(i%5===0){block(f,u+1.27,15.83,.09,.34,12.8,.22,paleStone);block(f,u+1.26,22.16,.13,.51,.28,.31,cornice);}
        }
        palazzoCornice(f,len,22.8);
      }
      if(west.length>=3)shell(simplify(west),[],g,22.87,creamBrick,originalFace);
      const southern=section(mid,1,54.2,1),annex=section(mid,1,54.2,-1);
      if(southern.length>=3)shell(simplify(southern),[],g,22.87,creamBrick,originalFace);
      if(annex.length>=3)shell(simplify(annex),[],g,15.1,creamBrick,(f,l)=>{
        if(l<2)return;row(f,l,10.3,1.45,2.2,3.3);row(f,l,13.47,1.45,1.61,3.3);block(f,0,15,.09,l,.25,.43,cornice);
      });
      const east=section(r,0,-105.1,1);
      shell(simplify(east),[],g,30.1,creamBrick,(f,len)=>{
        if(len<2)return;
        for(let y=5.6;y<30;y+=3.75){
          const n=Math.max(1,Math.round(len/4.7));
          for(let i=0;i<n;i++){
            const u=(i+.5)*len/n-len/2;
            sash(f,u-.8,y,1.35,1.84,'dark');sash(f,u+.8,y,1.35,1.84,'dark');
          }
        }
        block(f,0,29.88,.09,len+.15,.32,.49,cornice);
      });
      const astronomy=frame(-89.8,65.0,0,1,g);
      block(astronomy,0,31.66,0,7.4,3.11,6.8,louvre);block(astronomy,0,33.31,0,7.8,.27,7.2,slate);
      for(const [u,d] of [[-7.5,-2.5],[9.9,.9]]){
        tube(astronomy,u,30.78,d,3.45,1.30,shiny);
        orb(astronomy,u,31.31,d,3.50,2.58,3.50,shiny);
        block(astronomy,u,31.99,d,.10,1.08,2.65,metal);
      }
      const stairsFront=frame(-160.3,41.14,-1,-.012);
      const baseFloor=roofDatum(273.75)-stairsFront.y;
      facadeDoor(stairsFront,2.59,3.18,baseFloor,'STERLING HALL');
      for(const u of [-1.66,1.66]){block(stairsFront,u,baseFloor+1.73,.23,.4,3.60,.48,paleStone);block(stairsFront,u,baseFloor+3.47,.25,.63,.25,.65,cream);}
      block(stairsFront,0,baseFloor+3.74,.24,4.13,.31,.82,paleStone);
      if(baseFloor>.22){
        const middle=gradeAt(stairsFront,0,6.5)+.11;
        stairs(stairsFront,4.10,4.95,middle-stairsFront.y,10,7.30,{landing:5.90,rails:[-1.89,1.89]});
        stairs(stairsFront,4.10,4.80,baseFloor,11,1.10,{landing:.23,footY:middle,rails:[-1.89,1.89]});
      }
      const eastDoor=frame(-68.04,64.55,1,.011);facadeDoor(eastDoor,2.67,2.82,.04);
    }
    const fernGlass=paint(0xffffff,{roughness:.42,map:canvasTexture(192,128,(ctx,w,h)=>{
      const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#92a89b');grad.addColorStop(.26,'#8e9f7e');grad.addColorStop(.64,'#617b53');grad.addColorStop(1,'#596849');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      for(let i=0;i<80;i++){
        const x=rand()*w,y=rand()*h,sz=2+rand()*8;ctx.fillStyle=rand()>.44?'rgba(44,78,40,.30)':'rgba(153,162,99,.34)';
        ctx.beginPath();ctx.ellipse(x,y,sz*.52,sz*1.42,rand()*2-1,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='rgba(222,238,230,.22)';ctx.fillRect(4,0,4,h);ctx.fillRect(0,8,w,2);
    })});
    function greenhouse(b){
      const r=simplify(b.ring),eave=roofDatum(284.75),ground=roofDatum(282.0),h=eave-ground;
      shell(r,[],ground,h,castStone,(f,l)=>{
        if(l<.62)return;
        const n=Math.max(1,Math.ceil(l/1.25));
        for(let i=0;i<n;i++){const x=-l/2+(i+.5)*l/n;panel(f,x,h*.57,.11,l/n-.047,h*.76,fernGlass);}
        block(f,0,h,.12,l+.12,.13,.25,metal);
        block(f,0,h*.71,.13,l,.044,.10,castStone);
      });
      const house=frame(15.5,89.4,.142,-.99,ground),sections=4,w=8.06;
      for(let span=0;span<sections;span++){
        const u=(span-1.5)*w,rf=move(house,u,0,0),len=24.9,apex=h+1.84;
        const corners=[[-w/2,h,-len/2],[w/2,h,-len/2],[w/2,h,len/2],[-w/2,h,len/2]].map(v=>point(rf,...v));
        const top1=point(rf,0,apex,-len/2),top2=point(rf,0,apex,len/2);
        quad(bothSides(fernGlass),[corners[1],corners[2],top2,top1]);quad(bothSides(fernGlass),[corners[0],top1,top2,corners[3]]);
        for(const side of [-1,1]){
          const slope=Math.atan2(apex-h,w/2);
          for(let v=-len/2;v<=len/2+.1;v+=1.55){
            stamp(boxGeo,castStone,...point(rf,side*w*.25,(apex+h)*.5,v),Math.hypot(w/2,apex-h),.060,.066,Math.atan2(rf.nx,rf.nz),0,-side*slope);
          }
        }
        block(rf,0,apex,0,.09,.11,len,metal);
        for(const sign of [-1,1]){
          const v=sign*len/2;
          quad(bothSides(fernGlass),[point(rf,-w/2,h,v),point(rf,w/2,h,v),point(rf,0,apex,v)]);
        }
      }
    }
    const clockFace=paint(0xffffff,{map:canvasTexture(192,192,(ctx,w,h)=>{
      const r=w*.45,c=w*.5;ctx.fillStyle='#7d674a';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#eadfc4';ctx.beginPath();ctx.arc(c,c,r,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#3f403b';ctx.lineWidth=4;ctx.stroke();ctx.translate(c,c);
      for(let i=0;i<60;i++){
        ctx.save();ctx.rotate(i*Math.PI/30);ctx.fillStyle='#3e3e39';
        ctx.fillRect(-1,i%5===0?-r+5:-r+4,i%5===0?3:1,i%5===0?12:5);ctx.restore();
      }
      ctx.strokeStyle='#292e2b';ctx.lineCap='round';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-r*.41,-r*.30);ctx.lineTo(0,0);ctx.lineTo(r*.52,-r*.45);ctx.stroke();
    })});
    function musicHall(b){
      const r=simplify(b.ring),g=roofDatum(268.4),eaves=9.48;
      shell(r,[],g,eaves,ochreStone,(f,len)=>{
        if(len<1.65)return;
        block(f,0,3.16,.06,len,.24,.22,trimBrick);
        block(f,0,6.59,.06,len,.19,.22,trimBrick);
        const n=Math.max(1,Math.round(len/3.10));
        for(let i=0;i<n;i++){
          const u=-len/2+(i+.5)*len/n;
          romanWindow(f,u,.84,1.04,2.10,trimBrick);romanWindow(f,u,4.53,1.14,2.06,trimBrick);
        }block(f,0,eaves-.06,.06,len+.20,.20,.31,cornice);
      });
      // Main steep transverse roof over the recital auditorium, then the east
      // gable and square clock tower on the northeast corner facing Park St.
      faceRoof(frame(198.88,43.73,0,1,g),18.0,24.3,eaves,8.50,ochreStone,slateBlue);
      faceRoof(frame(220.95,40.87,1,.016,g),22.9,28.9,eaves,8.04,ochreStone,slateBlue);
      const front=frame(235.66,40.61,1,.016,g);
      for(const i of [-1,0,1])romanWindow(front,i*1.05,10.33,.73,2.03,trimBrick);
      archRing(front,0,11.28,2.06,.25,.17,trimBrick);
      const tower=frame(233.93,32.23,1,0,g),w=5.12,cap=20.32;
      block(tower,0,13.31,0,w,14.1,w,ochreStone);
      for(const [y,s,h] of [[8.95,5.42,.34],[12.4,5.58,.31],[16.69,5.71,.39],[20.15,5.60,.32]]){
        block(tower,0,y,0,s,h,s,trimSand);
      }
      for(let side=0;side<4;side++){
        const nx=Math.cos(side*Math.PI/2),nz=Math.sin(side*Math.PI/2),ff=frame(tower.x+nx*(w/2+.03),tower.z+nz*(w/2+.03),nx,nz,g);
        for(const u of [-.67,.67]){
          romanWindow(ff,u,8.98,.75,1.80,trimBrick);romanWindow(ff,u,13.33,.85,2.29,trimBrick);
          for(let j=0;j<5;j++)block(ff,u,13.45+j*.23,.19,.69,.078,.13,cream);
        }
        panel(ff,0,18.53,.13,2.67,2.67,clockFace);
        for(let u=-2.33;u<2.4;u+=.43)block(ff,u,16.35,.09,.20,.33,.29,trimSand);
      }
      pyramid(tower,5.81,5.81,cap,4.73,slateBlue);tube(tower,0,25.60,0,.09,1.14,metal);
      const entrance=frame(222.72,28.85,0,-1);
      facadeDoor(entrance,2.27,2.88,.12);archRing(entrance,0,2.46,1.29,.33,.30,trimBrick);
    }
    function scienceHall(b){
      const ring=simplify(b.ring),g=roofDatum(268.0),eaves=20.68;
      shell(ring,(b.holes||[]).map(simplify),g,eaves,brownstone,(f,len)=>{
        if(len<1)return;
        const plinth=(low,high,mat,d)=>quad(bothSides(mat),[point(f,-len/2,low,d),point(f,len/2,low,d),point(f,len/2,high,d),point(f,-len/2,high,d)],[[0,0],[len/3,0],[len/3,(high-low)/3],[0,(high-low)/3]]);
        plinth(-3,4.03,darkPlinth,.021);
        block(f,0,4.02,.1,len+.12,.34,.32,shadowStone);
        const count=Math.max(1,Math.round(len/3.18));
        for(let i=0;i<count;i++){
          const u=-len/2+(i+.5)*len/count;
          if(len<1.92)continue;
          sash(f,u,2.1,1.01,1.63,'dark');
          romanWindow(f,u,5.13,1.34,2.93,trimBrick);
          sash(f,u,10.54,1.27,2.14,'plain');
          romanWindow(f,u,14.14,1.34,3.01,trimBrick);
          block(f,u,12.74,.08,.98,.40,.17,trimBrick);
        }
        block(f,0,18.73,.10,len+.11,.21,.33,trimBrick);
        block(f,0,eaves-.18,.09,len+.22,.31,.40,trimBrick);
        if(len>6)for(let u=-len/2+.5;u<len/2;u+=.77)block(f,u,eaves-.52,.12,.28,.30,.38,trimBrick);
      });
      // Two deep east–west wings, central cross-wing, eastern pavilions,
      // and the central steep tower read clearly against the Bascom skyline.
      for(const z of [-72.62,-120.63]){
        const wing=frame(231.4,z,1,-.015,g);

        // Ridge along the long dimension of this wing.
        faceRoof(wing,15.3,35.9,eaves+.03,6.50,brownstone,slateBlue);
        const pavilion=frame(243.52,z,1,-.015,g);
        pyramid(pavilion,16.2,14.0,eaves+.04,7.18,slateBlue);
        const gable=move(pavilion,0,0,7.01);
        faceRoof(gable,4.04,1.65,eaves+.60,3.92,brownstone,oxide);
        romanWindow(move(gable,0,0,.92),0,eaves+.84,1.13,1.79,trimBrick);
      }
      const center=frame(243.12,-96.76,1,.014,g);
      const w=13.55,d=12.54,top=27.64;
      block(center,0,22.73,0,w,10.60,d,brownstone);
      for(let i=0;i<4;i++){
        const theta=i*Math.PI/2,nx=Math.cos(theta),nz=Math.sin(theta);
        const ff=frame(center.x+nx*d*.5,center.z+nz*w*.50,nx,nz,g);
        for(let j=-2;j<=2;j++)romanWindow(ff,j*2.00,21.65,1.11,2.68,trimBrick);
        for(let j=-2;j<=2;j++)romanWindow(ff,j*2.00,24.97,1.02,1.67,trimBrick);
        block(ff,0,27.47,.11,(i%2?d:w)+.15,.34,.36,trimBrick);
      }
      pyramid(center,w+1.0,d+.8,top,9.19,slateBlue);
      for(const u of [-6.06,6.06])for(const v of [-5.41,5.41]){
        const ff=move(center,u,0,v);
        block(ff,0,27.95,0,1.68,2.20,1.68,brownstone);
        pyramid(ff,2.19,2.19,29.01,3.23,slateBlue);tube(ff,0,32.53,0,.06,.72,metal);
      }
      const entrance=frame(251.04,-96.60,1,.017,g),h=heightAt(252,-97)-g+.42;
      block(entrance,0,h+2.2,.14,5.9,4.11,.49,darkPlinth);
      facadeDoor(move(entrance,0,0,.51),2.62,3.16,h);
      for(const side of [-1,1])block(entrance,side*1.92,h+1.25,.32,.55,2.57,.78,darkPlinth);
      archRing(entrance,0,h+2.52,1.67,.59,.72,shadowStone);
      archRing(entrance,0,h+2.52,1.64,.16,.76,stoneBase);
      sign(entrance,0,13.72,.34,7.20,.80,'S C I E N C E   H A L L','#985e48','#c2ac88');
    }
    function crossing(b){
      const r=simplify(b.ring),g=roofDatum(269.73),top=8.55;
      shell(r,[],g,top,paleRubble,(f,len)=>{
        if(len<2.20)return;
        const n=Math.max(1,Math.round(len/3.65));
        for(let i=0;i<n;i++){
          const u=-len/2+(i+.5)*len/n;
          if(f.nz<-.80&&f.z<208&&f.x< -118)continue;
          sash(f,u,2.83,1.11,1.61,'dark');sash(f,u,6.32,1.00,2.07,'dark');
        }
        block(f,0,top-.10,.06,len+.1,.25,.32,castStone);
      });
      const nave=frame(-124.76,220.92,.01,-1,g);
      faceRoof(nave,12.01,31.6,top,4.03,paleRubble,slateBlue);
      const annex=frame(-109.57,219.93,1,0,g);
      faceRoof(annex,14.72,18.1,8.60,2.17,paleRubble,slateBlue);
      const ff=frame(-124.87,205.05,.01,-1,g),h=gradeAt(ff,0,4.60)-g+1.10;
      // Gothic window above the entry. Trace its two rounded shoulders into a
      // pointed crown; the concentric stone reveals are true outlines.
      const outline=[];
      for(let i=0;i<=12;i++){
        const t=i/12;outline.push([-2.78+2.78*(1-Math.cos(t*Math.PI/2)),6.20+2.46*Math.sin(t*Math.PI/2)]);
      }
      for(let i=1;i<=12;i++){const p=outline[12-i];outline.push([-p[0],p[1]]);}
      // Derive a pointed crown from the gable axis rather than a semicircle.
      for(const q of outline)q[1]+=.62*(1-Math.min(1,Math.abs(q[0])/2.78));
      for(let i=0;i<outline.length-1;i++){
        const p=outline[i],q=outline[i+1];
        quad(bothSides(glass),[point(ff,0,h+5.25,.26),point(ff,p[0],h+p[1],.26),point(ff,q[0],h+q[1],.26)]);
        const strip=(p,s,dep)=>point(ff,p[0]*s,h+5.25+(p[1]-5.25)*s,dep);
        quad(bothSides(cornice),[strip(p,1,.42),strip(q,1,.42),strip(q,1.10,.42),strip(p,1.10,.42)]);
        quad(bothSides(shadowStone),[strip(p,1.13,.46),strip(q,1.13,.46),strip(q,1.18,.46),strip(p,1.18,.46)]);
      }
      panel(ff,0,h+3.34,.28,5.54,5.72,coolGlass);
      for(const u of [-2.94,-2.72,2.72,2.94])block(ff,u,h+3.03,.30,.19,6.10,.48,castStone);
      for(const u of [-1.53,0,1.53])block(ff,u,h+5.01,.35,.11,3.69,.15,iron);
      for(const y of [3.60,4.71,5.82,6.7])block(ff,0,h+y,.35,y>6.5?4.72:5.45,.08,.13,iron);
      facadeDoor(move(ff,0,0,.45),3.72,2.75,h);
      const pride=paint(0xffffff,{map:canvasTexture(224,105,(c,w,H)=>{
        const stripes=['#b84649','#ce8651','#d6b353','#6c995c','#507b9b','#846586'];stripes.forEach((v,i)=>{c.fillStyle=v;c.fillRect(0,i*H/6,w,H/6+1);});
        c.fillStyle='#f7f4df';c.font='bold 19px Georgia';c.textAlign='center';c.fillText('THE CROSSING',w*.54,H*.63);
      })});
      panel(ff,0,h+3.30,.54,3.33,1.24,pride);
      const ivy=paint(0xffffff,{alphaTest:.45,side:T.DoubleSide,map:canvasTexture(320,384,(c,w,H)=>{
        for(let b=0;b<31;b++){
          const x0=rand()*w*.40,reach=(.24+rand()*.76)*H,lean=rand()*w*.42;
          for(let i=0;i<90;i++){
            const t=i/90,px=x0+lean*t+Math.sin(t*13+b)*18+rand()*15,py=H-t*reach+rand()*13,rad=2+rand()*4;
            c.fillStyle=['#657449','#61743e','#83904c','#755843','#56683c'][Math.floor(rand()*5)];c.beginPath();c.ellipse(px,py,rad,rad*.75,rand(),0,Math.PI*2);c.fill();
          }
        }
      })});
      panel(ff,-3.24,h+4.64,.62,6.04,9.06,ivy);
      stairs(ff,4.56,3.10,h,7,1.50,{landing:.57,rails:[-2.10,0,2.10]});
    }

    const builders = new Map([
      ['Bascom Hall',bascom], ['Chamberlin Hall',chamberlin], ['South Hall',historicHall], ['North Hall',historicHall],
      ['Birge Hall',birge],
      ['Sterling Hall',sterling], ['Botany Greenhouse',greenhouse], ['Science Hall',scienceHall],
      ['Music Hall',musicHall], ['Herb Kohl Hall',musicHall], ['The Crossing',crossing]
    ]);
    const near=window.refineNearCampus({T,data,heightAt,frame,point,move,local,block,panel,quad,roof,shell,simplify,eachWall,paint,masonry,canvasTexture,stairs,column,tube,bothSides,stamp,boxGeo});
    for(const [name,fn] of Object.entries(near))builders.set(name,fn);
    // Calibrate approximate facade proportions against USGS classified roof
    // returns. Each datum is anchored at the local terrain below that entrance.
    const verticalFits={
      'Chamberlin Hall':[-166,117,1.26], 'South Hall':[72,22,1.18], 'North Hall':[86,-75,1.18],
      'Birge Hall':[25.53,45.93,1.14]
    };
    for(const b of data.buildings){
      const build=builders.get(b.name);
      if(!build||b.ring?.length<3)continue;
      const fit=verticalFits[b.name];
      verticalScale=fit?fit[2]:1;
      elevationAnchor=fit?heightAt(fit[0],fit[1]):0;
      build(b);handled.add(b.id);
    }
    verticalScale=1;elevationAnchor=0;
    lincoln();
    for(const [mat,batch] of surfaces){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(batch.pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
      geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
    for(const [mat,geometries] of primitives)for(const [geo,matrices] of geometries){
      const batch=new T.InstancedMesh(geo,mat,matrices.length);
      matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
      batch.computeBoundingSphere();batch.castShadow=true;batch.receiveShadow=true;group.add(batch);
    }
    const statueFrame=frame(25.24,-35.32,.99,.144);
    const pedestalRing=[[-1.35,-1.20],[1.35,-1.20],[1.35,1.20],[-1.35,1.20]].map(([u,d])=>{
      const p=point(statueFrame,u,0,d);return [p[0],p[2]];
    });
    return {group,handled,stairSurfaces,groundFootprints,colliders:[pedestalRing]};
  };
})();

/* Street-facing buildings along the Bascom walk. Local metres and vertical datum match CAMPUS.
   The model sources, photographic adaptation and dimensional assumptions are in data/streetscape-sources.html. */
(() => {
  'use strict';
  const palette = {
    limestone:['limestone',4.8], ashlar:['cut-stone',4.5], cream:['cream-brick',2.5], brick:['copper-brick',2.45],
    roofing:['roof-tiles',4.5], cap:0x8d8b7d, darkCap:0x63635f,
    glass:0x53666a, shadowGlass:0x303e42, blind:0x9d9e92, metal:0xaaa99b, bronze:0x534d43,
    concrete:0xb5ad96, shadow:0x504b40, door:0x473c30, grate:0x66685f, red:0x852d37,
    stripe:0xb6b0a0, cross:0xa89d80, darkTile:0x455654
  };
  function painter(T,scene) {
    const batches=new Map(), maps=new T.TextureLoader();
    function triangle(key,a,b,c,uv) {
      if(!batches.has(key))batches.set(key,{points:[],uvs:[]});
      const batch=batches.get(key), vertices=[a,b,c];
      if(!uv){
        const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]),nx=Math.abs(u[1]*v[2]-u[2]*v[1]),ny=Math.abs(u[2]*v[0]-u[0]*v[2]),nz=Math.abs(u[0]*v[1]-u[1]*v[0]);
        const scale=Array.isArray(palette[key])?palette[key][1]:1;
        uv=vertices.map(([x,y,z])=>ny>nx&&ny>nz?[x/scale,-z/scale]:nx>nz?[z/scale,y/scale]:[x/scale,y/scale]);
      }
      for(let i=0;i<3;i++){batch.points.push(...vertices[i]);batch.uvs.push(...uv[i]);}
    }
    function quad(k,a,b,c,d){triangle(k,a,b,d);triangle(k,b,c,d);}
    function finish(){
      for(const [key,b] of batches){
        const def=palette[key],props={side:T.DoubleSide};
        if(Array.isArray(def)){const map=maps.load('assets/streetscape/'+def[0]+'.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
          map.wrapS=map.wrapT=T.RepeatWrapping;props.map=map;
        }else props.color=def;
        let material;
        if(key==='glass'||key==='shadowGlass') {
          material=new T.MeshStandardMaterial({...props,roughness:.24,metalness:.31,envMap:scene.background?.isTexture?scene.background:null,envMapIntensity:.72});
        }else material=new T.MeshLambertMaterial(props);
        const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(b.points,3));geom.setAttribute('uv',new T.Float32BufferAttribute(b.uvs,2));geom.computeVertexNormals();
        const mesh=new T.Mesh(geom,material);mesh.name='Street landmarks · '+key;mesh.receiveShadow=true;mesh.castShadow=!['glass','shadowGlass','blind','tracery','portal','red'].includes(key);scene.add(mesh);
      }
    }
    return {triangle,quad,finish};
  }
  // A unit uses its surveyed building axes. A façade's local u increases along the perimeter
  // and positive depth projects outdoors. This also permits deep, true holes at entrances.
  function unit(origin,angle,p) {
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const xyz=(x,y,z)=>[origin[0]+x*cos-z*sin,y,origin[1]+x*sin+z*cos];
    function front(x1,z1,x2,z2){
      const length=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/length,dz=(z2-z1)/length;
      const point=(u,y,d=0)=>xyz(x1+u*dx+d*dz,y,z1+u*dz-d*dx);
      function panel(k,u1,y1,u2,y2,d=0){if(u2-u1<.001||y2-y1<.001)return;p.quad(k,point(u1,y1,d),point(u2,y1,d),point(u2,y2,d),point(u1,y2,d));}
      function sill(k,a,b,bot,top,near,far){
        panel(k,a,bot,b,top,far);
        for(const x of [a,b])p.quad(k,point(x,bot,near),point(x,top,near),point(x,top,far),point(x,bot,far));
        for(const y of [bot,top])p.quad(k,point(a,y,near),point(b,y,near),point(b,y,far),point(a,y,far));
      }
      return {length,point,panel,sill};
    }
    function faces(x,z,X,Z){return [front(x,z,X,z),front(X,z,X,Z),front(X,Z,x,Z),front(x,Z,x,z)];}
    function lid(k,x,z,X,Z,y){p.quad(k,xyz(x,y,z),xyz(x,y,Z),xyz(X,y,Z),xyz(X,y,z));}
    function block(k,x,z,X,Z,bot,top,roof=k){for(const f of faces(x,z,X,Z))f.panel(k,0,bot,f.length,top);lid(roof,x,z,X,Z,top);}
    function gable(k,roof,x,z,X,Z,eaves,ridge,cap=false){
      const mid=(x+X)/2;
      for(const zz of [z,Z]) p.triangle(k,xyz(x,eaves,zz),xyz(X,eaves,zz),xyz(mid,ridge,zz));
      p.quad(roof,xyz(x,eaves,z),xyz(mid,ridge,z),xyz(mid,ridge,Z),xyz(x,eaves,Z));
      p.quad(roof,xyz(mid,ridge,z),xyz(X,eaves,z),xyz(X,eaves,Z),xyz(mid,ridge,Z));
      if(cap)block('darkTile',mid-.10,z,mid+.10,Z,ridge-.08,ridge+.095);
    }
    return {xyz,front,faces,lid,block,gable,p};
  }
  function glass(f,a,b,bot,top,d=-.18,columns=2,blind=false){
    f.panel('shadow',a,bot,b,top,d-.035);f.panel('glass',a+.08,bot+.09,b-.08,top-.08,d);
    if(blind)f.panel('blind',a+.09,top-(top-bot)*.34,b-.09,top-.09,d+.012);
    for(let i=1;i<columns;i++){const x=a+(b-a)*i/columns;f.sill('metal',x-.032,x+.032,bot,top,d,d+.053);}
    const y=bot+(top-bot)*.34;f.sill('metal',a,b,y-.03,y+.03,d,d+.053);
  }
  function doorway(f,x,y,width,h=2.5,d=-.24){
    f.panel('shadow',x-width/2,y,x+width/2,y+h,d-.012);
    for(const side of [-1,1]){
      const c=x+side*width*.245;f.panel('bronze',c-width*.245+.035,y+.03,c+width*.245-.035,y+h-.06,d);
      f.panel('shadowGlass',c-width*.245+.12,y+.24,c+width*.245-.12,y+h-.18,d+.017);
      const handle=c-side*width*.163;f.sill('metal',handle-.025,handle+.025,y+.72,y+1.12,d+.02,d+.09);
    }
  }
  function entrance(f,u,y,w=3.3){
    f.sill('concrete',u-w*.64,u+w*.64,y-.12,y+.035,-.04,.3);
    f.panel('shadow',u-w*.54,y+.025,u+w*.54,y+3.12,.019);
    doorway(f,u,y+.045,w,2.54,.035);glass(f,u-w*.49,u+w*.49,y+2.6,y+3.04,.04,3);
    f.sill('cap',u-w*.55,u+w*.55,y+3.08,y+3.30,0,.36);
  }
  function penthouse(g,x,z,X,Z,y,h){
    g.block('grate',x,z,X,Z,y,y+h,'cap');for(const f of g.faces(x,z,X,Z))for(let yy=y+.24;yy<y+h-.1;yy+=.23)f.panel('darkCap',0,yy,f.length,yy+.055,.015);
    g.block('cap',x-.16,z-.16,X+.16,Z+.16,y+h,y+h+.17);
  }
  function flatPolygon(T,g,ring,y,k){
    const outline=ring.map(([x,z])=>new T.Vector2(x,z));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))g.p.triangle(k,...[a,b,c].map(i=>g.xyz(ring[i][0],y,ring[i][1])));
  }
  function perimeter(g,ring){return ring.map((a,i)=>g.front(...a,...ring[(i+1)%ring.length]));}
  function brogden(T,p,b,ground){
    const g=unit([-155.08,225.98],-.005,p),y=ground(-171.02,287.28),low=23.3,top=40.02;
    const footprint=b.ring.map(([x,z])=>[(x+155.08)*Math.cos(-.005)+(z-225.98)*Math.sin(-.005),-(x+155.08)*Math.sin(-.005)+(z-225.98)*Math.cos(-.005)]);
    const lowFaces=perimeter(g,footprint);
    for(let i=0;i<lowFaces.length;i++){
      const f=lowFaces[i];f.panel('brick',0,14,f.length,low);f.sill('cap',0,f.length,low-.18,low+.09,0,.12);
      if([0,17,18,20,22].includes(i)){
        const count=Math.floor(f.length/3);for(let j=0;j<count;j++){
          const c=(j+.5)*f.length/count;f.sill('shadow',c-.94,c+.94,19.65,22.1,0,.05);glass(f,c-.85,c+.85,19.74,22.06,.08,2,j%4===0);
        }
      }
    }
    flatPolygon(T,g,footprint,low,'cap');
    g.block('brick',-39.8,28,-21.2,57,low-.05,32,'cap');
    g.block('brick',-34.1,44,-19.8,54,31.9,39.92,'cap');
    // The research block has widely spaced window slits and tall, unbroken brick piers.
    const tower=[[-22.5,0],[0,0],[0,35.3],[-4.5,35.3],[-4.5,41.4],[2.4,41.4],[2.4,54.2],[-22.5,54.2]];
    const sides=perimeter(g,tower);
    for(let j=0;j<sides.length;j++){
      const f=sides[j],L=f.length,margin=j===0?3.5:j===1?4.8:j===6?3.1:2.5;
      const n=L<11?0:Math.max(2,Math.floor((L-margin*2)/2.48));
      f.panel('brick',0,low-.4,L,low+.3);
      if(!n){f.panel('brick',0,low+.3,L,top);continue;}
      let previous=0;
      for(let i=0;i<n;i++){
        const c=margin+(i+.5)*(L-2*margin)/n,a=c-.38,b=c+.38;
        f.panel('brick',previous,low+.3,a,top);f.sill('brick',a-.1,a,low+.3,top,-.22,0);f.sill('brick',b,b+.1,low+.3,top,-.22,0);
        f.panel('stripe',a,low+.3,b,top,-.21);
        for(let floor=0;floor<5;floor++){
          const h=low+.65+floor*3.08;glass(f,a+.02,b-.02,h,h+1.4,-.18,1,(floor+i)%5===0);
        }
        previous=b;
      }
      f.panel('brick',previous,low+.3,L,top);
    }
    flatPolygon(T,g,tower,top,'cap');
    for(const f of sides)f.sill('concrete',-.14,f.length+.14,top-.03,top+.25,0,.56);
    penthouse(g,-11,23,-5,42,top+.01,3.86);
    const east=g.front(-16.05,56.8,-16.05,65.9);entrance(east,4.53,y,4.8);
    g.block('concrete',-16,56.4,-12.6,66.1,y+3.30,y+3.56);
    for(const z of [56.6,61.35,65.7])g.block('concrete',-12.92,z,-12.62,z+.24,y,y+3.3);
    const side=g.front(-4.48,35.3,-4.48,41.4);entrance(side,3.07,ground(-159.4,264.52),3.1);
    const south=g.front(-40,71.1,-57.4,71.1);entrance(south,12.4,ground(-207.47,297.1),2.4);
  }
  function ingraham(T,p,b,ground){
    const g=unit([-90.5,-89.8],.145,p);
    // Ingraham straddles an eight-metre change of grade. The upper classroom bar,
    // north cross wing and two low south wings have separate survey roof levels.
    function wing(ring,top,datum,sidesToGlaze){
      for(const [index,f] of perimeter(g,ring).entries()){
        const L=f.length;let last=23.5;
        if(!sidesToGlaze.includes(index)||L<4.4){f.panel('cream',0,last,L,top);continue;}
        for(let yy=datum;yy<top-1.8;yy+=3.52){
          if(yy<last)continue;
          const bottom=yy+.62,upper=Math.min(yy+2.95,top-.45);f.panel('cream',0,last,L,bottom);
          const margin=Math.min(1.05,L*.1),count=Math.max(1,Math.round((L-2*margin)/3.52)),span=(L-2*margin)/count;
          f.panel('cream',0,bottom,margin,upper);
          for(let j=0;j<count;j++){
            const a=margin+j*span,e=a+span,w=e-.49;
            glass(f,a+.035,w,bottom+.045,upper-.035,-.13,3,(j+Math.floor(yy/3))%4===1);
            f.sill('cream',w,e,bottom,upper,-.17,0);
          }
          f.panel('cream',L-margin,bottom,L,upper);f.sill('concrete',margin-.06,L-margin+.06,bottom-.10,bottom,0,.14);last=upper;
        }
        f.panel('cream',0,last,L,top);f.sill('cap',0,L,top-.18,top+.08,0,.14);
      }
      flatPolygon(T,g,ring,top,'cap');
    }
    wing([[-14,-.9],[3.9,-.9],[3.9,8],[6,8],[6,31.6],[4.2,31.6],[4.2,40.7],[6,40.7],[6,62],[-14,62]],48.02,26.5,[0,1,3,7,8,9]);
    wing([[-42.6,-2],[-37.9,-2],[-37.9,-.9],[-14,-.9],[-14,20],[-38,20],[-38,11],[-42.2,11]],44.5,26.49,[2,4,5,6,7]);
    wing([[-44,49],[-18,49],[-14,47],[-14,62],[-17,62],[-17,78],[-38,78],[-39,64],[-43,64]],35.75,26.51,[0,5,6,8]);
    wing([[-10,62],[2,62],[2,78],[-10,79],[-12,74],[-12,68],[-10,68]],38.1,27.9,[1,2,3,4]);
    penthouse(g,-8.6,9.2,1.1,18,48.07,3.25);
    // Broad blank limestone volume spans the actual east entrance. The flanks are
    // screened by tall dark fins while the main door bank sits back in its shadow.
    const doorGrade=ground(-89.6,-52.96),front=g.front(4.18,31.6,4.18,40.7);
    front.panel('shadow',0,doorGrade,9.1,doorGrade+3.5,.025);doorway(front,4.55,doorGrade+.03,4.1,2.72,.06);
    glass(front,.4,2.4,doorGrade+.13,doorGrade+2.68,.06,2);glass(front,6.7,8.72,doorGrade+.13,doorGrade+2.68,.06,2);
    g.block('ashlar',4.12,31.35,8.08,40.95,doorGrade+3.06,doorGrade+7.15,'cap');
    for(const z of [31.48,40.15])g.block('cream',6.35,z,7.06,z+.54,doorGrade-.2,doorGrade+3.06);
    for(const f of [g.front(4.1,31.26,8.04,31.26),g.front(8.04,41.02,4.1,41.02)]){
      f.panel('shadowGlass',0,doorGrade+3.2,f.length,doorGrade+7.02,.01);
      for(let i=.12;i<f.length;i+=.49)f.sill('bronze',i,i+.085,doorGrade+3.17,doorGrade+7.02,.01,.22);
    }
    entrance(g.front(-43.8,49,-18,49),13.2,ground(-128.04,-45.72),3.2);
    entrance(g.front(-42.6,-2,-37.9,-2),2,ground(-130.58,-98.12),2.25);
  }
  // A pointed Gothic head consists of two intersecting circular arcs. Use the same
  // intrados for the wall cutout, stepped stone reveals and inset window/door.
  function lancet(c,bot,spring,peak,r){
    const h=peak-spring,center=(r*r-h*h)/(2*r),rad=r-center;
    const left=[[c-r,bot],[c-r,spring]],right=[[c+r,bot],[c+r,spring]];
    for(let i=1;i<=12;i++){
      const t=i/12,dy=h*t,x=Math.max(0,center+Math.sqrt(Math.max(0,rad*rad-dy*dy)));
      left.push([c-x,spring+dy]);right.push([c+x,spring+dy]);
    }
    return {left,right,edge:left.concat(right.slice(0,-1).reverse())};
  }
  function carvedBay(g,f,left,right,floor,ceiling,c,bot,spring,peak,r,kind,trim=.29){
    const hole=lancet(c,bot,spring,peak,r),p=g.p,outer=f.panel;
    outer('limestone',left,floor,right,bot);
    for(let i=1;i<hole.left.length;i++){
      const [a,y]=hole.left[i-1],[b,Y]=hole.left[i],[A]=hole.right[i-1],[B]=hole.right[i];
      p.quad('limestone',f.point(left,y),f.point(a,y),f.point(b,Y),f.point(left,Y));
      p.quad('limestone',f.point(A,y),f.point(right,y),f.point(right,Y),f.point(B,Y));
    }
    outer('limestone',left,peak,right,ceiling);
    const inner=lancet(c,bot,spring-.10,peak-trim*1.35,r-trim).edge;
    const bevel=lancet(c,bot,spring-.04,peak-trim*.60,r-trim*.55).edge;
    const edge=hole.edge;
    for(let i=0;i<edge.length-1;i++){
      const j=i+1;
      p.quad('ashlar',f.point(...edge[i],.09),f.point(...edge[j],.09),f.point(...bevel[j],.20),f.point(...bevel[i],.20));
      p.quad('ashlar',f.point(...bevel[i],.20),f.point(...bevel[j],.20),f.point(...inner[j],-.05),f.point(...inner[i],-.05));
      p.quad('shadow',f.point(...inner[i],-.05),f.point(...inner[j],-.05),f.point(...inner[j],-.37),f.point(...inner[i],-.37));
    }
    const uv=([x,y])=>[(x-c+r-trim)/(2*(r-trim)),(y-bot)/(peak-trim*1.35-bot)];
    const hub=[c,(bot+spring)*.5];
    for(let i=0;i<inner.length;i++){
      const b=inner[i],d=inner[(i+1)%inner.length];p.triangle(kind==='portal'?'door':'shadowGlass',f.point(...hub,-.37),f.point(...b,-.37),f.point(...d,-.37),[hub,b,d].map(uv));
    }
    if(kind==='portal'){
      doorway(f,c,bot+.025,(r-trim)*1.85,spring-bot-.10,-.29);
      f.sill('ashlar',c-r+trim,c+r-trim,spring-.07,spring+.08,-.36,-.15);
    }
    if(kind==='tracery'){
      const count=5,span=2*(r-trim);
      for(let i=1;i<count;i++){
        const u=c-span/2+i*span/count;
        const top=spring+(peak-spring)*(1-Math.abs(u-c)/(r-trim))*.75;
        f.sill('ashlar',u-.06,u+.06,bot,top,-.37,-.13);
      }
      for(let y=bot+1.1;y<spring;y+=1.20)f.sill('bronze',c-span*.5,c+span*.5,y-.024,y+.024,-.36,-.26);
      for(const side of [-1,1]){
        const path=lancet(c+span*side*.22,spring-.25,spring+.22,spring+1.58,span*.20);
        for(const edge of [path.left,path.right])for(let i=1;i<edge.length;i++){
          const [x,y]=edge[i-1],[X,Y]=edge[i];
          p.quad('ashlar',f.point(x-.055,y,-.15),f.point(x+.055,y,-.15),f.point(X+.055,Y,-.15),f.point(X-.055,Y,-.15));
        }
      }
    }
    if(kind==='shadowGlass'){
      for(const k of [-.36,.36])f.sill('ashlar',c+k*r-.052,c+k*r+.052,bot,spring+.2,-.37,-.19);
      f.sill('bronze',c-r+trim,c+r-trim,spring-.62,spring-.55,-.37,-.22);
    }
  }
  function luther(T,p,b,ground){
    const g=unit([44.62,204.36],.015,p),grade=ground(44.62,202.7),sill=grade+1.15,eave=35.4,ridge=46.03;
    const front=g.front(-7.4,.12,7.4,.12),doorTop=28.2;
    carvedBay(g,front,0,14.8,grade-2,doorTop,7.4,sill,sill+3.08,sill+5.13,2.27,'portal',.25);
    carvedBay(g,front,0,14.8,doorTop,eave,7.4,doorTop+.25,37.15,40.95,4.24,'tracery',.39);
    // The north wall continues above its eaves between the gable's sloped edges.
    // Rebuild the masonry flanks of the clerestory as a narrowing gable profile.
    // The roof-facing end is slightly behind this raised stone gable.
    const peak=46.62,outer=40.95;
    // Clip the high window-wall corners to the masonry gable. Its gothic head sits
    // inside the stepped shoulder until the first sloping segment begins.
    for(const k of [-1,1]){
      const a=front.point(7.4+k*7.4,outer),b=front.point(7.4+k*6.95,outer+.4),c=front.point(7.4,peak);
      p.triangle('ashlar',a,b,c);p.triangle('limestone',front.point(7.4,outer),a,c);
      const q1=front.point(7.4+k*6.95,outer+.32,.04),q2=front.point(7.4,peak+.12,.04),q3=front.point(7.4,peak-.26,.04),q4=front.point(7.4+k*6.95,outer-.06,.04);p.quad('ashlar',q1,q2,q3,q4);
    }
    front.sill('ashlar',3.17,11.63,doorTop+.08,doorTop+.27,-.04,.27);
    for(let i=0;i<7;i++){
      const h=grade+.05+(7-i)*(sill-grade-.05)/7,z=-.04-i*.32;
      g.block('ashlar',-4.7,z-.31,4.7,z+.015,grade-.35,h);
    }
    // Shallow carved niche on the gable and the nested ribs of the two main piers.
    front.sill('ashlar',6.81,7.99,41.91,44.64,0,.16);
    front.panel('shadow',7.07,42.05,7.73,44.35,.17);
    front.sill('ashlar',7.27,7.53,42.08,43.97,.17,.23);
    for(const sign of [-1,1]){
      const c=7.4+sign*5.02;
      front.sill('ashlar',c-.18,c+.18,sill-.32,40.91,0,.31);
      front.sill('ashlar',c-.30,c+.30,28.09,28.33,0,.39);
      front.sill('ashlar',c-.32,c+.32,37.34,37.59,0,.40);
      front.sill('ashlar',c-.25,c+.25,40.77,41.2,0,.37);
    }
    g.block('cross',-.13,.0,.13,.27,peak,peak+1.67);g.block('cross',-.61,-.005,.61,.27,peak+.86,peak+1.06);
    const sides=[g.front(-7.4,44.7,-7.4,.55),g.front(7.4,.55,7.4,44.7)];
    for(const f of sides){const n=7,L=f.length/n;for(let j=0;j<n;j++)carvedBay(g,f,j*L,(j+1)*L,grade-2,eave,j*L+L*.5,28.12,32.49,34.69,1.80,'shadowGlass',.21);}
    g.gable('limestone','roofing',-7.4,.58,7.4,45.2,eave,ridge,true);
    // Close the back end and the low side aisles; outer slopes abut the nave.
    g.front(7.4,45.15,-7.4,45.15).panel('limestone',0,grade-1,14.8,eave);
    for(const dir of [-1,1]){
      const x0=dir*7.4,x1=dir*11.5,lo=Math.min(x0,x1),hi=Math.max(x0,x1);
      g.block('limestone',lo,2.1,hi,46.9,grade-1,27.05,'darkTile');
      p.quad('roofing',g.xyz(x0,31,2.1),g.xyz(x1,27.05,2.1),g.xyz(x1,27.05,46.9),g.xyz(x0,31,46.9));
      const f=g.front(lo,2.1,hi,2.1);p.triangle('limestone',g.xyz(x0,27.05,2.1),g.xyz(x1,27.05,2.1),g.xyz(x0,31,2.1));
      f.sill('ashlar',0,f.length,26.85,27.12,0,.15);
      // Stepped, capped piers beside the main gable and along the aisle bays.
      for(const z of [1.9,9.4,15.7,22,28.3,34.6,40.9,46.6]){
        for(const [base,top,reach] of [[grade-1,26.12,1.08],[26.12,28.58,.75],[28.58,30.08,.49]]){
          const x=dir*(z===1.9?8.3:11.25);g.block('limestone',Math.min(x,x+dir*reach),z-.47,Math.max(x,x+dir*reach),z+.47,base,top);
          g.block('ashlar',Math.min(x,x+dir*reach)-.07,z-.53,Math.max(x,x+dir*reach)+.07,z+.53,top-.05,top+.13);
        }
      }
      for(const [x,h,w] of [[6.25,40.95,.54],[7.66,37.48,.66],[9.57,34.22,.68]]){
        const center=x*dir;g.block('limestone',center-w,-.35,center+w,2.25,grade-1,h);
        for(const Y of [29.2,34.12,h])if(Y<=h)g.block('ashlar',center-w-.11,-.47,center+w+.11,2.30,Y-.07,Y+.16);
      }
      const fBanner=g.front(-10.5,.02,10.5,.02);const bx=10.5+dir*7.69;
      fBanner.sill('bronze',bx-.42,bx+.42,33.19,33.28,.48,.75);fBanner.panel('red',bx-.32,28.0,bx+.32,33.18,.72);
    }
    // East education wing. Its flat roof sits below the nave's aisle windows.
    g.block('limestone',11.4,11.2,25.5,41.4,grade-1,27.29,'cap');
    for(const f of [g.front(11.4,11.2,25.5,11.2),g.front(25.5,11.2,25.5,41.4)]){
      const n=Math.floor(f.length/3.6);for(let i=0;i<n;i++){const c=(i+.5)*f.length/n;for(const y of [21.35,24.65]){f.panel('shadow',c-.88,y,c+.88,y+1.77,.018);glass(f,c-.76,c+.76,y+.12,y+1.72,.042,2);}}
      f.sill('ashlar',0,f.length,27.14,27.47,0,.18);
    }
    // West transept intersects the nave at right angles ahead of the tower.
    const t=unit([44.62,204.36],Math.PI*.5+.015,p);
    t.block('limestone',30.6,6.5,40.5,15.25,grade-1,33.65,'cap');t.gable('limestone','roofing',30.6,6.5,40.5,15.25,33.65,39.6,true);
    const tower=g.faces(-15.0,35.7,-8.6,42.5);
    for(const f of tower){
      const L=f.length;f.panel('limestone',0,grade-1,L,37.5);f.sill('ashlar',0,L,36.9,37.29,0,.16);
      for(let k=0;k<2;k++){const w=L/2;carvedBay(g,f,k*w,(k+1)*w,37.5,44.5,(k+.5)*w,38.14,42.2,43.73,w*.36,'shadowGlass',.15);}
      f.sill('ashlar',-.11,L+.11,44.22,44.72,0,.21);
    }
    g.lid('cap',-15,35.7,-8.6,42.5,44.61);
    for(const x of [-15,-8.6])for(const z of [35.7,42.5]){
      g.block('ashlar',x-.22,z-.22,x+.22,z+.22,36.75,45.12);g.block('ashlar',x-.14,z-.14,x+.14,z+.14,45.05,45.62);
    }
  }
  window.buildStreetLandmarks=function(T,scene,data,heightAt){
    const builders={'w38855397':ingraham,'w153063309':brogden,'w412588608':luther},handled=new Set(),p=painter(T,scene);
    for(const b of data.buildings){const draw=builders[b.id];if(!draw)continue;draw(T,p,b,heightAt);handled.add(b.id);}
    p.finish();return handled;
  };
})();

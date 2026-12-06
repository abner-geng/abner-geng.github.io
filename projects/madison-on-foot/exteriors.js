/* Street-level exterior approximations. Local units are metres, +z south.
   Facade families are assigned by building/use. Surface detail is separate from
   openings; a short notch in a survey ring never gets a whole column of windows. */
(() => {
  const groups = {
    brogden:['Brogden Psychology Building'], ingraham:['Ingraham Hall'],
    morgridge:['Morgridge Hall'], chemistry:['Chemistry Building'], bell:['Carillon Tower'],
    concrete:['Vilas Communication Hall','Mosse Humanities Building','Computer Sciences Building','Helen C. White Hall','William H. Sewell Social Sciences Building','Educational Sciences','Van Hise Hall'],
    curtain:['Chazen Museum of Art','Wisconsin Institute for Discovery','Nancy Nicholas Hall','Hamel Music Center','University Square','Levy Hall','H. F. DeLuca Biochemical Sciences Building'],
    residential:['Waters Residence Hall','Barnard Residence Hall','Chadbourne Residence Hall','Sellery Residence Hall','Grand Central','Pres House Apartments','X01'],
    redbrick:['Armory and Gymnasium','Lathrop Hall','Luther Memorial Church','Pres House','Bradley Memorial Building','St. Francis House Episcopal Student Center'],
    classic:['Wisconsin Historical Society','Memorial Union','University Club','Conrad A. Elvehjem Building','Meiklejohn House','Robert M. Lafollette School of Public Affairs'],
    medical:['Medical Sciences Center'],labs:['Medical Sciences','Water Science & Engineering Laboratory','Arthur D. Hasler Laboratory of Limnology','Integrative Biology Research Building','Bardeen Medical Laboratories','School of Social Work Building'],
    lathrop:['Lathrop Hall'],vanhise:['Van Hise Hall'],armory:['Armory and Gymnasium'],garage:['University Avenue Ramp'], kiosk:['Brat Stand','The BBQ Stand'], shelter:['Orchard','East Campus']
  };
  const familyByName=Object.fromEntries(Object.entries(groups).flatMap(([key,names])=>names.map(name=>[name,key])));
  const special={'w295767796':'bridge','w295767797':'bridge','w1427231436':'bridge','w989760824':'gazebo','w1444809787':'underground','w412588607':'redbrick'};
  function simplify(ring){
    const vertices=ring.filter((p,i)=>!i||Math.hypot(p[0]-ring[i-1][0],p[1]-ring[i-1][1])>.08).slice();
    if(vertices.length>3&&Math.hypot(vertices[0][0]-vertices.at(-1)[0],vertices[0][1]-vertices.at(-1)[1])<.1)vertices.pop();
    for(let i=vertices.length-1;i>=0&&vertices.length>3;i--){
      const n=vertices.length,a=vertices[(i+n-1)%n],b=vertices[i],c=vertices[(i+1)%n];
      const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
      if(len>0&&Math.abs(dx*(b[1]-a[1])-dz*(b[0]-a[0]))/len<.12&&((b[0]-a[0])*dx+(b[1]-a[1])*dz)>=0)vertices.splice(i,1);
    }
    return vertices;
  }
  const palette={
    academic:['warm','sash',4.5],labs:['buff','pair',5.6],classic:['stone','sash',4.2],
    ingraham:['buff','pair',4.8],brogden:['russet','slit',5.8],morgridge:['metal','curtain',4.1],
    chemistry:['stone','ribbon',6], concrete:['precast','ribbon',6.8],curtain:['metal','curtain',5],
    residential:['warm','pair',4.65],redbrick:['russet','sash',4.3],garage:['precast','slot',8],
    medical:['warm','sash',4.4],lathrop:['stone','sash',4.3],vanhise:['buff','pair',4.7],armory:['russet','sash',4.1],bridge:['metal','ribbon',4.8],bell:['buff','slit',4],kiosk:['timber','pair',5],gazebo:['timber','pair',5],shelter:['metal','pair',5]
  };
  function makeTexture(T,kind){
    const glass=['sash','slit','ribbon','curtain','pair','slot','lab'].includes(kind);
    const c=document.createElement('canvas');c.width=512;c.height=glass?256:512;
    const g=c.getContext('2d');let seed=419;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    if(kind==='lathropTransom'){
      c.width=512;c.height=144;
      const pane=g.createLinearGradient(0,0,0,144);
      pane.addColorStop(0,'#536e7c');pane.addColorStop(1,'#354d58');
      g.fillStyle=pane;g.fillRect(0,0,512,144);
      g.fillStyle='#f0e8d8';g.font='bold 50px Georgia, serif';g.textAlign='center';
      g.fillText('L A T H R O P',256,88);
    }else if(kind==='hall-name'){
      c.width=1024;c.height=96;
      g.fillStyle='#272d30';g.fillRect(0,0,1024,96);
      g.font='500 64px Helvetica, Arial, sans-serif';g.fillStyle='#e4dfcd';g.textAlign='center';
      g.fillText('M O R G R I D G E   H A L L',512,72,972);
    }else if(kind==='rainscreen'){
      g.fillStyle='#a89b88';g.fillRect(0,0,512,512);
      for(let x=0;x<512;x+=8){
        g.fillStyle='#bcb0a0';g.fillRect(x,0,3,512);
        g.fillStyle='#887c6c';g.fillRect(x+5,0,2,512);
      }
    }else if(glass){
      // Eight different bays: varying blinds, reflected sky/trees, sash profiles.
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){
        const x=i*128,y=j*128;g.save();g.translate(x,y);g.beginPath();g.rect(0,0,128,128);g.clip();
        const curtain=kind==='curtain'||kind==='ribbon'||kind==='lab',door=kind==='door',w=door?6:curtain?2:5;
        let grad=g.createLinearGradient(0,0,35,125);
        const blue=kind==='lab';
        grad.addColorStop(0,blue?'#7babc4':curtain?'#99b5c0':'#8199a1');
        grad.addColorStop(.55,blue?'#4c768b':'#6a858c');
        grad.addColorStop(1,blue?'#395966':door?'#2e4544':'#394c50');
        g.fillStyle=grad;g.fillRect(0,0,128,128);
        g.fillStyle=kind==='lab'?'rgba(38,56,64,.08)':'rgba(36,56,48,.17)';g.beginPath();g.moveTo(0,128);
        for(let n=0;n<=130;n+=4)g.lineTo(n,80+Math.sin((n+i*58)*.055)*9+rand()*10);
        g.lineTo(128,128);g.fill();
        if(!door&&kind!=='lab'&&((i+j)%3===0)){
          const band=16+rand()*42;g.fillStyle=curtain?'#a1a7a1':'#b8b5aa';g.fillRect(0,0,128,band);g.fillStyle='rgba(62,67,66,.18)';
          for(let k=2;k<band;k+=4)g.fillRect(0,k,128,1);
        }
        g.strokeStyle=curtain?'#576368':'#615f55';g.lineWidth=w;g.strokeRect(w/2,w/2,128-w,128-w);
        const panels=kind==='slit'?1:kind==='ribbon'?4:kind==='sash'?3:2;
        g.lineWidth=curtain?1.6:2.3;
        for(let k=1;k<panels;k++){g.beginPath();g.moveTo(128*k/panels,0);g.lineTo(128*k/panels,128);g.stroke();}
        for(const yy of (kind==='sash'?[29,59,93]:kind==='door'?[24]:kind==='curtain'?[92]:[65])){g.beginPath();g.moveTo(0,yy);g.lineTo(128,yy);g.stroke();}
        g.fillStyle='rgba(22,30,29,.25)';g.fillRect(3,3,4,120);g.fillRect(3,3,122,5);
        if(door){g.fillStyle='#c1b9a1';g.fillRect(52,65,2.5,23);g.fillRect(72,65,2.5,23);g.fillStyle='#555d5a';g.fillRect(5,115,118,10);}
        g.restore();
      }
    }else{
      const colors={clay:[192,158,113],tile:[150,83,61],warm:[161,125,97],buff:[190,165,128],russet:[150,81,61],stone:[190,181,153],precast:[181,178,165],metal:[103,111,116],timber:[132,110,83]};
      const col=colors[kind]||colors.warm,brick=['warm','buff','russet'].includes(kind);
      g.fillStyle=brick?'#a89d88':'#9d9c93';g.fillRect(0,0,512,512);
      const rows=brick?32:kind==='stone'?8:4,cols=brick?11:kind==='stone'?4:kind==='clay'?12:3;
      for(let r=0;r<rows;r++)for(let i=-1;i<cols;i++){const v=(rand()-.5)*(brick?15:8);g.fillStyle='rgb('+col.map(n=>Math.round(n+v)).join(',')+')';g.fillRect((i+(brick||kind==='stone'?(r%2)*.5:0))*512/cols,r*512/rows,512/cols-(brick?1.1:1.8),512/rows-1.5);}
      if(kind==='clay'){
        // Narrow vertical ribs and panel joints in the tower's terracotta rainscreen.
        for(let x=0;x<512;x+=4){
          g.fillStyle='rgba(92,66,44,.18)';g.fillRect(x,0,1,512);
          g.fillStyle='rgba(248,220,176,.24)';g.fillRect(x+1,0,1,512);
        }
      }
      for(let i=0;i<9400;i++){g.fillStyle=i%2?'#ffffff10':'#44362e10';g.fillRect(rand()*512,rand()*512,2,1);}
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
    if(!glass)t.wrapS=t.wrapT=T.RepeatWrapping;return t;
  }
  window.buildCampusExteriors=function(T,scene,data,heightAt,handled,roofs,walls,surface){
    const streams=new Map();
    const solids={lathropJoint:0xac9174,chemLouver:0xaaaeb0,roof:0x706f69,sill:0xc4bcaa,shadow:0x4c5050,iron:0x525d5a,soffit:0xa68a65,base:0x9d9687,ivory:0xd9d2c1,cap:0x70777a,spandrel:0x495765,fin:0x807966,aluminum:0x626663,concretePier:0xc0ab86,cedar:0xb8996a,lobbyBack:0x675d4f,officeBack:0x58616a,linen:0xb5ac96,lightStrip:0xdacbb2,vilasColumn:0xaf9d87,vilasSoffit:0x9e9386,vilasInset:0x826e5b};
    function tri(key,a,b,c,uva,uvb,uvc){
      if(!streams.has(key))streams.set(key,{p:[],uv:[]});
      const s=streams.get(key);s.p.push(...a,...b,...c);s.uv.push(...uva,...uvb,...uvc);
    }
    function quad(k,a,b,c,d,uv=[0,0,1,1]){
      const [u,v,U,V]=uv,aa=[u,v],bb=[U,v],cc=[U,V],dd=[u,V];
      tri(k,a,b,c,aa,bb,cc);tri(k,a,c,d,aa,cc,dd);
    }
    function edges(ring){
      const sign=Math.sign(ring.reduce((s,[x,z],i)=>{const b=ring[(i+1)%ring.length];return s+x*b[1]-z*b[0];},0))||1;
      return ring.map(([x,z],i)=>{const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-x,b[1]-z)||.01,dx=(b[0]-x)/l,dz=(b[1]-z)/l;
        return {x,z,l,dx,dz,at:(u,y,k=0)=>[x+dx*u+dz*sign*k,y,z+dz*u-dx*sign*k]};});
    }
    function face(e,k,a,b,lo,hi,offset=0,uv){
      if(b-a<.015||hi-lo<.015)return;
      quad(k,e.at(a,lo,offset),e.at(b,lo,offset),e.at(b,hi,offset),e.at(a,hi,offset),uv||[a/4,lo/3,b/4,hi/3]);
    }
    function prism(e,k,a,b,lo,hi,front,back){
      face(e,k,a,b,lo,hi,front);face(e,k,a,b,lo,hi,back);
      for(const y of [lo,hi])quad(k,e.at(a,y,front),e.at(b,y,front),e.at(b,y,back),e.at(a,y,back));
      for(const x of [a,b])quad(k,e.at(x,lo,front),e.at(x,lo,back),e.at(x,hi,back),e.at(x,hi,front));
    }
    function lid(ring,holes,y,mat='roof'){
      const points=arr=>arr.map(p=>new T.Vector2(p[0],p[1])),outer=points(ring),inner=holes.map(points);
      const faces=T.ShapeUtils.triangulateShape(outer,inner),all=outer.concat(...inner);
      for(const f of faces){const p=f.map(i=>[all[i].x,y,all[i].y]);tri(mat,p[2],p[1],p[0],[0,0],[1,0],[1,1]);}
    }
    function bay(e,type,x,y,w,h,n,depth=.06){
      const i=n%4,j=Math.floor(n/4)%2;
      face(e,'glass-'+type,x-w/2,x+w/2,y,y+h,depth,[(i+.009)/4,(j+.009)/2,(i+.991)/4,(j+.991)/2]);
    }
    function vilasStructure(courts,obstacles){
      const {ceiling,piers,walls,lowSoffits,apron,basement,towers,towerLobbies}=courts.structure;
      // Local east/south axes of the surveyed office block.
      const c=Math.cos(.0182),sn=Math.sin(.0182);
      const point=(u,v)=>[293+c*u-sn*v,206+sn*u+c*v];
      const panel=(u0,v0,u1,v1)=>[point(u0,v0),point(u1,v0),point(u1,v1),point(u0,v1)];
      function box(ring,lo,hi,side,underside){
        for(const e of edges(ring))face(e,side,0,e.l,lo,hi);
        lid(ring,[],lo,underside);lid(ring,[],hi,side);
      }
      // The lower-level walls run to the underside of the fourth-floor deck.
      // At the two surveyed Park Street approaches the wall returns inward,
      // with a lintel above the recessed door instead of an open model shell.
      for(const {ring,holes} of basement)for(const boundary of [ring,...holes]){
        for(const e of edges(boundary)){
          const floor=Math.min(heightAt(e.x,e.z),heightAt(e.x+e.dx*e.l,e.z+e.dz*e.l))-.42;
          face(e,'vilasMasonry',0,e.l,floor,20.50,.016);
          face(e,'vilasColumn',0,e.l,20.15,20.50,.032);
        }
      }
      for(const [v,uBack,halfWidth] of [[37.10,7.1,1.22],[68.99,7.75,1.13]]){
        const xEdge=v<50?5.02:6.74;
        const floor=heightAt(...point(xEdge-.15,v))+.018;
        box(panel(xEdge,v-halfWidth,uBack,v+halfWidth),floor+2.82,20.48,'vilasMasonry','vilasSoffit');
        const back=edges([point(uBack,v+halfWidth),point(uBack,v-halfWidth)])[0];
        // The west-side door faces the end of the mapped approach.
        face(back,'officeBack',.03,back.l-.03,floor+.02,floor+2.82,.042);
        for(const u of [.065,back.l/2,back.l-.065])prism(back,'aluminum',u-.033,u+.033,floor+.025,floor+2.8,.084,.046);
        for(const y of [.085,2.14,2.76])prism(back,'aluminum',.035,back.l-.035,floor+y-.034,floor+y+.034,.084,.046);
        lowerPorch(panel(xEdge-.40,v-halfWidth,uBack+.06,v+halfWidth),floor);
        obstacles.push({ring:panel(uBack-.04,v-halfWidth,uBack+.09,v+halfWidth),holes:[],below:19.55});
      }
      // Continuous tower shafts, with only the small west-core lobby cut
      // at the actual fourth-floor gallery entrance. The old wall triangles
      // followed the plaza footprint and left diagonal missing corners.
      for(const {ring} of towers){
        const bottom=Math.min(...ring.map(p=>heightAt(...p)))-.45;
        for(const e of edges(ring)){
          face(e,'vilasMasonry',0,e.l,bottom,20.80);
          face(e,'vilasMasonry',0,e.l,23.42,43.11);
        }
        lid(ring,[],23.42,'vilasSoffit');
      }
      for(const {ring} of towerLobbies){
        for(const e of edges(ring))face(e,'vilasMasonry',0,e.l,20.80,23.42);
        obstacles.push({ring,holes:[]});
      }
      function lowerPorch(ring,floor){
        lid(ring,[],floor,'sill');
        // Only walkers arriving on the lower level select this surface.
        // The very same coordinates can be traversed on the plaza above.
        surface?.addWalkable(ring,floor,3,19.55);
      }
      // An upward ray from the public gallery must hit concrete at the
      // occupied floor above. The light court through the office block is open.
      for(const slab of ceiling)lid(slab.ring,slab.holes,24.10,'vilasSoffit');
      for(const slab of lowSoffits)lid(slab.ring,slab.holes,23.30,'vilasSoffit');
      for(const {ring} of piers){
        box(ring,20.79,24.10,'vilasColumn','vilasSoffit');
        obstacles.push({ring,holes:[]});
      }
      // Edge beams tie the gallery columns to the overhanging floor; each
      // finishes at a solid core or at a perpendicular beam.
      for(const ring of [panel(4.98,25.89,67.24,26.62),panel(4.98,68.1,67.24,68.82),
                         panel(5.79,26.62,6.45,68.1),panel(65.78,26.62,66.48,68.1)]){
        box(ring,23.76,24.095,'vilasColumn','vilasSoffit');
      }
      for(const line of walls){
        const e=edges(line)[0];
        // The gallery ends at a continuous recessed room wall. Clay brick
        // behind concrete beams reads darker in shade under the overhang.
        face(e,'vilasInset',0,e.l,20.78,24.12);
        face(e,'cap',0,e.l,20.82,21.02,.025);
      }
      // North plaza riser under the main doors. The entrance screen is
      // detailed separately immediately in front of this opaque backing.
      for(const [u0,u1,v] of [[27.84,35.12,18.16],[35.12,38.30,19.02],[38.30,68.8,18.16]]){
        const front=edges([point(u0,v),point(u1,v)])[0];
        face(front,'vilasInset',0,front.l,12.65,20.57);
        obstacles.push({ring:panel(u0,v-.045,u1,v+.055),holes:[],below:19.55});
      }
      lowerPorch(panel(35.10,17.22,38.30,19.06),14.87);
      lowerPorch(panel(38.30,17.22,49.30,18.19),14.87);
      // The low door apron slopes slightly from the sidewalk and finishes
      // beneath the upper plaza. Keep all surveyed stair openings intact.
      function pavingY(x,z){
        const u=(x-293)*c+(z-206)*sn,v=-(x-293)*sn+(z-206)*c;
        const start=point(u,-.2),t=Math.max(0,Math.min(1,(v+.2)/17.42));
        return (1-t)*(heightAt(...start)+.018)+t*14.87;
      }
      for(const {ring,holes} of apron){
        const points=ring.concat(...holes),toVec=r=>r.map(([x,z])=>new T.Vector2(x,z));
        for(const f of T.ShapeUtils.triangulateShape(toVec(ring),holes.map(toVec))){
          const t=f.map(i=>points[i]),v=t.map(([x,z])=>[x,pavingY(x,z),z]);
          tri('sill',...v,...t.map(([x,z])=>[x/4,z/4]));
          surface?.addWalkable(t,pavingY,-.2);
        }
      }
    }
    function entrance(e,x,y,w,family,mat,primary){
      const isModern=['curtain','morgridge','chemistry','concrete','labs'].includes(family);
      const h=2.8, a=x-w/2,b=x+w/2;
      for(const u of [a,b])prism(e,mat,u-.11,u+.11,y-.06,y+h+.28,.21,-.28);
      prism(e,isModern?'iron':'sill',a-.16,b+.16,y+h,y+h+.24,.25,-.3);
      const leaves=w>=1.85?2:1,leafWidth=w/leaves;
      for(let leaf=0;leaf<leaves;leaf++){
        const left=a+leafWidth*leaf,right=left+leafWidth,frame=isModern?'aluminum':'iron';
        face(e,'lobbyBack',left,right,y+.02,y+h,-.64);
        face(e,'visionGlass',left+.06,right-.06,y+.13,y+h-.09,-.215);
        for(const jamb of [left+.022,right-.022])prism(e,frame,jamb-.027,jamb+.027,y+.025,y+h,-.16,-.27);
        for(const [lo,hi] of [[.025,.16],[2.12,2.18],[h-.08,h]])prism(e,frame,left,right,y+lo,y+hi,-.16,-.27);
        const pull=leaf===0?right-.17:left+.17;
        prism(e,'ivory',pull-.025,pull+.025,y+.94,y+1.32,-.09,-.18);
      }
      prism(e,'sill',a-.15,b+.15,y-.12,y+.04,.32,-.28);
      if(family==='ingraham'&&primary){
        const aw=5.9;
        prism(e,'stone',x-aw/2,x+aw/2,y+2.88,y+5.9,2.32,-.09);
        for(const side of [-1,1])prism(e,'buff',x+side*2.59-.27,x+side*2.59+.27,y-.12,y+2.90,2.12,1.23);
        return;
      }

    }
    function portals(b,es){
      const openings=es.map(()=>[]);
      const mapped=(window.CAMPUS_ENTRANCES?.[b.id]||[]).filter(p=>p.kind!=='emergency'&&p.access!=='private');
      const add=(p,isMain)=>{
        let best=Infinity,edge=-1,spot=0;
        for(let i=0;i<es.length;i++){const e=es[i];if(e.l<1.4)continue;const u=Math.max(.65,Math.min(e.l-.65,(p[0]-e.x)*e.dx+(p[1]-e.z)*e.dz));
          const dist=Math.hypot(e.x+u*e.dx-p[0],e.z+u*e.dz-p[1]);if(dist<best){best=dist;edge=i;spot=u;}}
        if(edge<0||best>3.4)return;
        const e=es[edge],width=Math.min(2.9,2*Math.min(spot,e.l-spot)-.12);
        if(width>1&&!openings[edge].some(o=>Math.abs(spot-o.x)<(width+o.w)/2+.1))openings[edge].push({x:spot,w:width,y:heightAt(e.x+e.dx*spot,e.z+e.dz*spot),primary:isMain});
      };
      for(const p of mapped)add(p.point,p.kind==='main');
      return openings;
    }
    function bays(e,style,family,base,top,doors,phase){
      const [mat,win,spacing]=style,L=e.l,modern=['curtain','morgridge'].includes(family), concrete=family==='concrete';
      if(L<2.65)return;
      const floors=Math.max(1,Math.round((top-base)/(family==='garage'?3.05:3.8))),fh=(top-base)/floors;
      const cols=Math.max(1,Math.floor((L-.8)/spacing)),pitch=(L-.5)/cols;
      for(let i=0;i<cols;i++){
        const x=.25+pitch*(i+.5);
        if(!modern&&family!=='brogden'&&cols>=5&&(i+phase)%8===0)continue; // solid structural/service bays
        const wide=win==='slit'?.26:modern?.91:concrete?.82:win==='pair'?.67:.53;
        const w=Math.max(.65,Math.min(pitch-.28,pitch*wide));
        for(let j=0;j<floors;j++){
          const y=base+j*fh+(modern?.25:fh*.23),h=modern?fh-.38:win==='slit'?fh*.77:fh*.56;
          if(y+h<heightAt(e.x+x*e.dx,e.z+x*e.dz)+.15||doors.some(o=>Math.abs(o.x-x)<(o.w+w)*.5+.2&&y<o.y+3.4&&y+h>o.y))continue;
          bay(e,win,x,y,w,h,(i*7+j*3+phase)%8);
          if(!modern&&family!=='garage'&&j>0&&e.l>5)prism(e,concrete?'cap':'sill',x-w/2-.07,x+w/2+.07,y-.10,y+.015,.15,.015);
        }
        if(modern&&cols>1)prism(e,'iron',x-pitch*.45-.035,x-pitch*.45+.035,base+.2,top-.16,.23,.04);
        if(family==='brogden'&&Math.floor(L/spacing)>=2){
          for(let j=1;j<floors;j++)face(e,'sill',x-w/2,x+w/2,base+j*fh-.38,base+j*fh+.44,.075);
        }
      }
      if(modern||concrete)for(let j=1;j<floors;j++)prism(e,modern?'cap':'sill',0,L,base+j*fh-.19,base+j*fh+.06,modern?.19:.47,.001);
    }
    function shell(ring,holes,base,top,family,op,phase,cap=true,customFace=null){
      const style=palette[family]||palette.academic,[mat]=style;
      for(const [index,e] of edges(ring).entries()){
        const door=(op?.[index]||[]).sort((a,b)=>a.x-b.x);
        if(customFace?.(e,door,index))continue;
        const low=Math.min(base-1,heightAt(e.x,e.z)-1,heightAt(e.x+e.dx*e.l,e.z+e.dz*e.l)-1);
        let end=0;
        for(const o of door){const a=o.x-o.w/2,b=o.x+o.w/2;face(e,mat,end,a,low,top);face(e,mat,a,b,low,o.y);face(e,mat,a,b,o.y+2.81,top);entrance(e,o.x,o.y,o.w,family,mat,o.primary);end=b;}
        face(e,mat,end,e.l,low,top);bays(e,style,family,base,top,door,phase+index);
        prism(e,family==='morgridge'?'iron':'cap',0,e.l,top-.22,top+.08,family==='brogden'?.87:.18,-.05);
      }
      for(const hole of holes)for(const e of edges(hole))face(e,mat,0,e.l,base-2,top);
      if(cap)lid(ring,holes,top+.045);
    }
    // Clip the complex to the north teaching tower, central Daniels wing and
    // the southern Shain block, retaining the surveyed alignment with the street.
    function cropped(ring,axis,threshold,positive){
      const out=[],f=p=>(p[axis]-threshold)*(positive?1:-1);
      ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],u=f(a),v=f(b);if(u>=0)out.push(a);
        if((u<0)!==(v<0)){const t=u/(u-v);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}});
      return out;
    }
    const openAtGrade=new Set(),groundFootprints=new Map();
    for(const b of data.buildings){
      if(handled.has(b.id))continue;
      const ring=simplify(b.ring),holes=(b.holes||[]).map(simplify).filter(h=>h.length>2);
      if(ring.length<3)continue;
      const es=edges(ring),ys=ring.map(([x,z])=>heightAt(x,z)).sort((a,b)=>a-b);
      const base=ys[Math.floor(ys.length/2)],height=Math.max(3,b.height||12),top=base+height;
      const family=special[b.id]||familyByName[b.name]||'academic';
      if(['underground','bridge','shelter','gazebo'].includes(family)){
        openAtGrade.add(b.id);
        if(family==='underground')continue;
        const roofY=ys.at(-1)+(family==='bridge'?7.4:3.15);
        lid(ring,holes,roofY);
        for(const e of es){
          prism(e,'cap',0,e.l,roofY-.24,roofY,.09,-.09);
          if(family==='bridge'){
            face(e,'metal',0,e.l,roofY-2.8,roofY-.24);
            bay(e,'ribbon',e.l/2,roofY-2.4,e.l*.91,1.7,3,.05);
          }else if(e.l>1.2){
            prism(e,'iron',.08,.20,heightAt(e.x,e.z),roofY-.12,.04,-.08);
          }
        }
        continue;
      }
      const openings=portals(b,es),phase=Number(b.id.match(/\d+/)?.[0]||0)%8;
      if(b.id==='w153060489'&&window.VILAS_COURTS&&roofs&&window.CAMPUS_SURVEY_ROOFS?.roofs[b.id]){
        const courts=window.VILAS_COURTS;
        // The penthouse and stair towers above the main roof have solid walls.
        const lowerTop=roofs.add(b.id,0xb9b4a7,{...courts.roof,solidCoreAbove:37.6});
        const obstacles=courts.solid.slice();
        groundFootprints.set(b.id,obstacles);
        vilasStructure(courts,obstacles);
        for(const {ring} of courts.solid){
          for(const edge of edges(ring)){
            const start=heightAt(edge.x,edge.z),end=heightAt(edge.x+edge.dx*edge.l,edge.z+edge.dz*edge.l);
            const floor=Math.min(start,end)-.42;
            face(edge,'precast',0,edge.l,floor,lowerTop);
            if(edge.l>9&&lowerTop-floor>2.7)face(edge,'sill',0,edge.l,lowerTop-.23,lowerTop,.06);
          }
        }
        for(const [x0,z0,x1,z1,capY] of courts.returns){
          const width=Math.hypot(x1-x0,z1-z0);
          quad('precast',[x0,lowerTop-.02,z0],[x1,lowerTop-.02,z1],[x1,capY,z1],[x0,capY,z0],[0,0,width/4,(capY-lowerTop)/3]);
        }
        // Walkways are separated by exposed concrete rims. Every stair opening
        // is cut out of the slab; the public-stair mesh supplies the treads.
        for(const [y,{ring,holes}] of courts.decks){
          lid(ring,holes,y,'sill');lid(ring,holes,y-.32,'vilasSoffit');
          for(const rim of [ring,...holes])for(const edge of edges(rim))face(edge,'vilasColumn',0,edge.l,y-.32,y);
          if(!holes.length)surface?.addWalkable(ring,y,1);
          else{
            const points=ring.concat(...holes),v=r=>r.map(p=>new T.Vector2(...p));
            for(const t of T.ShapeUtils.triangulateShape(v(ring),holes.map(v)))surface?.addWalkable(t.map(i=>points[i]),y,1);
          }
        }
        window.buildVilasFrontage(T,scene);
        continue;
      }
      if(family==='vanhise'){
        // Surveyed OSM part 878819595 rises nineteen floors above the low three-floor wing.
        const tower=[[-227.87,-95.84],[-225.88,-95.82],[-225.85,-97.84],[-213.34,-97.70],[-213.37,-95.67],[-210.74,-95.64],[-211.18,-56.34],[-213.63,-56.36],[-213.65,-54.88],[-225.59,-55.01],[-225.58,-56.46],[-228.33,-56.48]];
        const podium=base+11.6;
        shell(ring,holes,base,podium,'vanhise',openings,phase);
        for(const e of edges(tower)){
          face(e,'buff',0,e.l,podium,base+74.07);
          if(e.l>27){
            bays(e,palette.concrete,'concrete',podium,base+73.0,[],phase);
            const n=Math.round(e.l/3.15);
            for(let j=0;j<=n;j++)prism(e,'sill',j*e.l/n-.12,j*e.l/n+.12,podium,base+73.9,.45,.02);
          }else if(e.l>9)bay(e,'slit',e.l*.5,base+65,1.05,6,0);
          prism(e,'cap',0,e.l,base+73.9,base+74.07,.12,-.02);
        }
        lid(tower,[],base+74.07);
      }else if(family==='lathrop'){
        // National Register 85001503, exterior survey and photographs, and the UW Dance
        // Facilities entrance photograph. Eaves/ridges follow the three LiDAR roof masses.
        const middleEave=43.65,endEave=46.85;
        const southDoor=openings.find((doors,i)=>doors.length&&es[i].z>150)?.[0];
        const entryLevel=southDoor?.y??heightAt(79.64,156.4);
        function sash(e,x,y,w,h,divisions=2){
          prism(e,'ivory',x-w/2-.06,x+w/2+.06,y-.065,y+h+.065,.105,-.005);
          face(e,'chemLabPane',x-w/2,x+w/2,y,y+h,.125);
          for(let i=1;i<divisions;i++){
            const u=x+w*(i/divisions-.5);
            prism(e,'ivory',u-.033,u+.033,y,y+h,.165,.12);
          }
          prism(e,'ivory',x-w/2,x+w/2,y+h*.50-.044,y+h*.50+.044,.165,.12);
        }
        function arch(e,x,y,w){
          const r=w/2,spring=40.5-r;
          sash(e,x,y,w,spring-y,4);
          for(let j=0;j<16;j++){
            const a=Math.PI*j/16,b=Math.PI*(j+1)/16;
            const at=(angle,radius,d)=>e.at(x+Math.cos(angle)*radius,spring+Math.sin(angle)*radius,d);
            tri('chemLabPane',e.at(x,spring,.125),at(a,r,.125),at(b,r,.125),[0,0],[1,0],[1,1]);
            quad('sill',at(a,r,.245),at(a,r+.28,.245),at(b,r+.28,.245),at(b,r,.245));
            for(const rad of [r,r+.28])quad('lathropStone',at(a,rad,-.01),at(b,rad,-.01),at(b,rad,.245),at(a,rad,.245));
          }
          for(const side of [-1,1]){
            const u=x+side*(r+.14);
            prism(e,'sill',u-.14,u+.14,y-.08,spring,.245,-.015);
          }
          for(let j=1;j<4;j++){
            const d=w*(j/4-.5),head=spring+Math.sqrt(r*r-d*d);
            prism(e,'ivory',x+d-.035,x+d+.035,spring,head,.165,.12);
          }
          for(const fraction of [.16,.32,.68,.84]){
            const h=y+(spring-y)*fraction;
            prism(e,'ivory',x-r,x+r,h-.023,h+.023,.17,.12);
          }
          prism(e,'ivory',x-r,x+r,spring-.06,spring+.04,.18,.12);
          prism(e,'sill',x-r-.29,x+r+.29,y-.20,y-.01,.32,-.015);
          prism(e,'sill',x-.16,x+.16,40.48,40.91,.31,-.015);
        }
        function oval(e,x,y){
          for(let j=0;j<20;j++){
            const at=(k,scale,depth)=>e.at(x+Math.cos(k*Math.PI/10)*.39*scale,y+Math.sin(k*Math.PI/10)*.61*scale,depth);
            tri('chemLabPane',e.at(x,y,.12),at(j,1,.12),at(j+1,1,.12),[0,0],[1,0],[1,1]);
            quad('sill',at(j,1,.145),at(j,1.27,.145),at(j+1,1.27,.145),at(j+1,1,.145));
          }
          prism(e,'ivory',x-.025,x+.025,y-.58,y+.58,.17,.12);
        }
        function balcony(e,x,y){
          const w=4.6;
          prism(e,'sill',x-w/2,x+w/2,y-.24,y,.98,-.05);
          for(const d of [-1.68,-.56,.56,1.68])prism(e,'lathropStone',x+d-.16,x+d+.16,y-.55,y-.23,.71,-.035);
          for(const d of [-2.13,2.13]){
            prism(e,'lathropStone',x+d-.14,x+d+.14,y,y+.72,.98,.66);
            prism(e,'iron',x+d-.04,x+d+.04,y+.64,y+.7,.73,.02);
          }
          for(const dy of [.11,.63])prism(e,'iron',x-2.05,x+2.05,y+dy,y+dy+.06,.89,.83);
          for(let i=0;i<5;i++){
            const u=x-2+i*.8;
            prism(e,'iron',u-.028,u+.028,y+.13,y+.65,.89,.83);
            for(const dir of [-1,1]){
              const start=dir>0?y+.16:y+.61,finish=dir>0?y+.61:y+.16;
              quad('iron',e.at(u,start-.023,.87),e.at(u+.8,finish-.023,.87),
                e.at(u+.8,finish+.023,.87),e.at(u,start+.023,.87));
            }
          }
          sash(e,x,y+.035,1.35,2.13,2);
          const lintel=y+2.19;
          prism(e,'sill',x-.91,x+.91,lintel,lintel+.1,.26,-.04);
          const pediment=[e.at(x-.91,lintel+.1,.24),e.at(x+.91,lintel+.1,.24),e.at(x,lintel+.53,.24)];
          tri('lathropStone',...pediment,[0,0],[.5,0],[.25,.15]);
          for(const d of [-.91,.91]){
            quad('sill',e.at(x+d,lintel+.1,-.02),e.at(x+d,lintel+.1,.28),e.at(x,lintel+.53,.28),e.at(x,lintel+.53,-.02));
          }
        }
        for(const [index,e] of es.entries()){
          const cx=e.x+.5*e.l*e.dx,cz=e.z+.5*e.l*e.dz;
          const end=cx<58.3||cx>102.1,roof=end?endEave:middleEave;
          const grade=u=>{const q=e.at(u,0);return heightAt(q[0],q[2]);};
          const foot=Math.min(grade(0),grade(e.l),entryLevel-3.45)-.45;
          const doors=openings[index].slice().sort((a,b)=>a.x-b.x);
          let cursor=0;
          for(const o of doors){
            const w=Math.min(2.20,o.w),l=o.x-w/2,r=o.x+w/2;
            face(e,'lathropStone',cursor,l,foot,roof);face(e,'lathropStone',l,r,foot,o.y);
            face(e,'lathropStone',l,r,o.y+3.02,roof);
            entrance(e,o.x,o.y,w,'classic','sill',false);
            prism(e,'ivory',l-.025,r+.025,o.y+2.14,o.y+3.02,.14,-.01);
            face(e,cz>150?'lathropTransom':'chemLabPane',l+.075,r-.075,o.y+2.25,o.y+2.91,.165,cz>150?[1,0,0,1]:[0,0,1,1]);
            for(const side of [-1,1]){
              const u=o.x+side*(w/2+.12);
              prism(e,'lathropStone',u-.13,u+.13,o.y-.05,o.y+3.34,.29,-.11);
            }
            prism(e,'sill',l-.42,r+.42,o.y+3.14,o.y+3.40,.47,-.09);
            cursor=r;
          }
          face(e,'lathropStone',cursor,e.l,foot,roof);
          // Rustication is confined to the lower storeys. Joints stop at door reveals.
          for(let y=entryLevel-2.97;y<entryLevel+3.85;y+=.48){
            let start=0;
            for(const o of doors.filter(o=>y>=o.y-.04&&y<o.y+3.42)){
              const half=Math.min(2.20,o.w)/2+.24;
              face(e,'lathropJoint',start,o.x-half,y,y+.035,.025);
              start=o.x+half;
            }
            face(e,'lathropJoint',start,e.l,y,y+.035,.025);
          }
          prism(e,'sill',0,e.l,entryLevel+3.9,entryLevel+4.13,.19,-.04);
          prism(e,'sill',0,e.l,roof-.21,roof,.62,-.03);
          if(e.l<5.5)continue;
          const edgeOn=Math.abs(e.dz)>.8;
          const sideEnd=end&&!edgeOn,mainFront=!end&&e.l>40;
          const count=edgeOn?3:sideEnd?1:mainFront?7:e.l>12?2:1;
          const pitch=e.l/count;
          for(let i=0;i<count;i++){
            const x=pitch*(i+.5),door=doors.some(o=>Math.abs(o.x-x)<2);
            const grand=sideEnd||mainFront&&i===3;
            arch(e,x,entryLevel+(grand?6.85:6.25),grand?3.55:3.05);
            if(end){
              sash(e,x,endEave-2.12,1.04,.92,2);
              if(sideEnd)for(const d of [-1,1])oval(e,x+d*4,entryLevel+11.9);
            }
            if(grand)balcony(e,x,entryLevel+4.16);
            const pairs=sideEnd?[-4.35,4.35]:[0];
            for(const offset of pairs)for(const spacing of [-.92,.92])for(const y of [entryLevel+.64,entryLevel-2.7]){
              if(door&&Math.abs(offset+spacing)<2||y+1.66<grade(x+offset+spacing)+.08)continue;
              sash(e,x+offset+spacing,y,1.13,1.68,1);
            }
          }
          for(let u=.6;u<e.l-.39;u+=1.15)prism(e,'sill',u-.104,u+.104,roof-.45,roof-.2,.43,-.03);
        }
        // Four corners per wing are from the mapped footprint. The central hall
        // abuts the inner walls of the pavilions below their eaves.
        const west=[[41.84,132.2],[58.32,132.44],[57.90,158.08],[41.47,157.84]];
        const east=[[102.36,133.24],[118.82,133.47],[118.45,159.14],[101.93,158.91]];
        const hall=[[58.29,134.64],[102.34,135.41],[101.97,156.71],[57.93,156.10]];
        const northBay=[[73.16,129.92],[87.26,130.12],[87.19,135.2],[73.09,134.85]];
        function hip(corners,y,peak,axis){
          const ring=axis==='z'?[corners[1],corners[2],corners[3],corners[0]]:corners;
          const [a,b,c,d]=ring.map(([x,z])=>[x,y,z]);
          const center=(p,q)=>[(p[0]+q[0])*.5,peak,(p[2]+q[2])*.5];
          const l=center(a,d),r=center(b,c),length=Math.hypot(r[0]-l[0],r[2]-l[2]);
          const t=Math.min(.43,Math.hypot(a[0]-d[0],a[2]-d[2])*.46/length);
          const at=k=>[l[0]+(r[0]-l[0])*k,peak,l[2]+(r[2]-l[2])*k];
          const left=at(t),right=at(1-t);
          quad('tile',a,b,right,left,[0,0,length/3,2]);quad('tile',c,d,left,right,[0,0,length/3,2]);
          tri('tile',d,a,left,[0,0],[5,0],[2.5,2]);tri('tile',b,c,right,[0,0],[5,0],[2.5,2]);
        }
        const hallEnds=[-1.8,1.8,1.8,-1.8];
        const [nw,ne,se,sw]=hall.map(([x,z],i)=>[x+hallEnds[i],middleEave,z]);
        const leftRidge=[(nw[0]+sw[0])/2,47.55,(nw[2]+sw[2])/2];
        const rightRidge=[(ne[0]+se[0])/2,47.55,(ne[2]+se[2])/2];
        quad('tile',nw,ne,rightRidge,leftRidge,[0,0,16,4]);
        quad('tile',se,sw,leftRidge,rightRidge,[0,0,16,4]);
        hip(northBay,middleEave,45.7,'x');
        for(const [i,pavilion] of [west,east].entries()){
          const inner=edges(pavilion)[i===0?1:3];
          face(inner,'lathropStone',0,inner.l,middleEave,endEave);
          hip(pavilion,endEave,51.12,'z');
        }
      }else if(family==='armory'){
        const wallTop=base+height*.67;
        shell(ring,holes,base,wallTop,'armory',openings,phase);
        for(const [x,z,r] of [[440.4,-173.7,3.4],[468,-173.7,3.3],[440.3,-121.8,4.0],[466.5,-121.2,4.0]]){
          const turret=Array.from({length:20},(_,j)=>[x+r*Math.cos(j*Math.PI/10),z+r*Math.sin(j*Math.PI/10)]);
          for(const [j,e] of edges(turret).entries()){
            face(e,'russet',0,e.l,wallTop-.2,top-1.1);
            if(j%3===0)bay(e,'slit',e.l*.5,wallTop+1,e.l*.52,2.0,j%8,.09);
            if(j%2===0)prism(e,'russet',0,e.l,top-1.1,top,.16,-.35);
          }lid(turret,[],top-1.1);
        }
        for(const z of [-169,-125])tri('russet',[439,wallTop,z],[468,wallTop,z],[453.5,top,z],[0,0],[7,0],[3.5,2]);
        quad('tile',[439,wallTop,-169],[439,wallTop,-125],[453.5,top,-125],[453.5,top,-169],[0,0,16,5]);
        quad('tile',[468,wallTop,-125],[468,wallTop,-169],[453.5,top,-169],[453.5,top,-125],[0,0,16,5]);
      }else if(family==='morgridge'){
        // University and Charter: the short glazed end hangs over the main entrance.
        const lobby=base+7.8, parapet=base+28, floorH=(parapet-lobby)/5;
        const lower=ring.map(([x,z])=>{
          if(x>-194 && z<225)return [x-5.2,z+4.0];
          return [-223+(x+223)*.96,243+(z-243)*.94];
        });
        const lowEdges=edges(lower),doors=portals(b,lowEdges);
        const northeast=e=>e.x>-190&&e.z<215&&e.dx>.35&&e.dz>.65;
        const front=lowEdges.findIndex(northeast);
        if(front>=0){
          const e=lowEdges[front],u=e.l*.37,p=e.at(u,0);
          doors[front]=[{x:u,w:4.4,y:heightAt(p[0],p[2]),primary:false}];
        }
        groundFootprints.set(b.id,[lower]);
        for(const [index,e] of lowEdges.entries()){
          const grade=Math.min(base,heightAt(e.x,e.z),heightAt(e.x+e.dx*e.l,e.z+e.dz*e.l))-.35;
          const wall=(a,b)=>{
            if(b-a<.05)return;
            const n=Math.max(1,Math.round((b-a)/2.05)),pitch=(b-a)/n;
            for(let i=0;i<n;i++){
              const x=a+(i+.5)*pitch;
              face(e,'lobbyBack',x-pitch/2,x+pitch/2,grade,lobby,-1.15);
              face(e,'visionGlass',x-pitch/2,x+pitch/2,grade,lobby,.035);
              if(i%3===1)prism(e,'cedar',x-.075,x+.075,grade,lobby,-.64,-.90);
              prism(e,'lightStrip',x-pitch*.39,x+pitch*.39,lobby-.59,lobby-.54,-.68,-.76);
              prism(e,'aluminum',a+i*pitch,a+i*pitch+.065,grade,lobby,.14,.025);
            }
          };
          let end=0;
          for(const door of doors[index]){
            const a=door.x-door.w/2,b=door.x+door.w/2;
            wall(end,a);
            entrance(e,door.x,door.y,door.w,'morgridge','iron',false);
            face(e,'lobbyBack',a,b,door.y+2.8,lobby,-1.15);
            face(e,'visionGlass',a,b,door.y+3.03,lobby,.035);
            if(index===front){
              face(e,'hall-name',a-.30,b+.30,door.y+3.22,door.y+3.85,.23,[1,0,0,1]);
            }
            end=b;
          }
          wall(end,e.l);
          prism(e,'aluminum',0,e.l,lobby-2.12,lobby-2.02,.13,.015);
        }
        lid(ring,[],lobby,'cedar');
        for(const [index,e] of es.entries()){
          const tip=northeast(e),modules=tip?7:Math.max(1,Math.round(e.l/2.7)),w=e.l/modules;
          const count=Math.max(1,Math.round(e.l/8.7));
          if(e.l>7)for(let i=0;i<count;i++){
            const u=(i+.5)*e.l/count,p=e.at(u,0,-.62);
            prism(e,'concretePier',u-.27,u+.27,heightAt(p[0],p[2])-.12,lobby,-.34,-.90);
            groundFootprints.get(b.id).push([[u-.27,-.34],[u+.27,-.34],[u+.27,-.90],[u-.27,-.90]].map(([a,d])=>{const v=e.at(a,0,d);return [v[0],v[2]];}));
          }
          face(e,'officeBack',0,e.l,lobby,parapet,-.58);
          if(tip){
            for(let u=.35;u<e.l-.15;u+=.34)prism(e,'cedar',u,u+.075,lobby-.074,lobby-.015,-.22,-5.20);
            for(let u=1.40;u<e.l-1;u+=3.75)prism(e,'lightStrip',u,u+.67,lobby-.11,lobby-.08,-2.15,-2.28);
          }
          for(let i=0;i<modules;i++){
            const a=i*w,b=a+w;
            for(let floor=0;floor<5;floor++){
              const y=lobby+floor*floorH;
              const entryGroup=tip||e.l<16;
              const clad=tip?([.14,.06,.07,.13,.43,.26,.46][i]):entryGroup?0:([.18,.72,.42,.08,.57,.25][(i+index+Math.floor(floor/2))%6]);
              const split=a+w*clad;
              if(clad)face(e,'rainscreen',a,split,y+.035,y+floorH-.035,.13,
                [0,0,(split-a)/1.15,floorH/4]);
              const lo=y+floorH*.19,hi=y+floorH*.83;
              face(e,'spandrel',split,b,y,lo,.06);
              face(e,'spandrel',split,b,hi,y+floorH,.06);
              face(e,'visionGlass',split,b,lo,hi,.072);
              if((i+floor+index)%4===1)face(e,'linen',split+.04,b-.04,hi-floorH*(.09+.045*(i%3)),hi,-.21);
              prism(e,'aluminum',split,b,hi-.026,hi+.026,.125,-.04);
            }
            prism(e,'fin',a,a+.085,lobby,parapet,.235,.065);
          }
          for(const floor of [0,2,4,5]){
            const y=lobby+floor*floorH;
            prism(e,'aluminum',0,e.l,y-.12,y+.065,.34,-.075);
          }
        }
        lid(ring,[],parapet+.065);
      }else if(family==='chemistry'){
        // The corner under the tower at Mills and University is cut back to
        // a glazed, two-storey lobby; its recessed doors face the approach.
        const cornerCut=p=>p[1]-p[0]-239;
        const podium=[];
        for(let i=0;i<ring.length;i++){
          const a=ring[i],b=ring[(i+1)%ring.length],fa=cornerCut(a),fb=cornerCut(b);
          if(fa>=0)podium.push(a);
          if((fa<0)!==(fb<0)){const t=fa/(fa-fb);podium.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
        }
        const groundEdges=edges(podium),portalsAtGrade=portals(b,groundEdges);
        const lobby=groundEdges.findIndex(e=>Math.abs(cornerCut([e.x,e.z]))<.05&&Math.abs(e.dx-e.dz)<.02);
        if(lobby>=0){
          const e=groundEdges[lobby],x=e.l*.5,g=heightAt(e.x+e.dx*x,e.z+e.dz*x);
          portalsAtGrade[lobby]=[{x,w:4.25,y:g,primary:false}];
        }
        const towerSoffit=base+8.8;
        // Ballinger's north elevation and the UW Botany Garden photograph:
        // the entrance is under the glass corner, and the curved learning
        // studio has its own fine metal screen below the straight upper wing.
        function chemistryGlass(e,a,b,lo,hi,pitch,levels,depth=0,pane='visionGlass'){
          if(b-a<.045||hi-lo<.06)return;
          if(pane==='visionGlass')face(e,'officeBack',a,b,lo,hi,depth-.22);
          face(e,pane,a,b,lo,hi,depth);
          const count=Math.max(1,Math.round((b-a)/pitch));
          for(let i=0;i<=count;i++){
            const u=a+i*(b-a)/count;
            prism(e,'aluminum',Math.max(a,u-.032),Math.min(b,u+.032),lo,hi,depth+.045,depth-.05);
          }
          for(let i=1;i<levels;i++){
            const y=lo+(hi-lo)*i/levels;
            prism(e,'aluminum',a,b,y-.035,y+.035,depth+.05,depth-.05);
          }
        }
        function podiumFront(e,door,index){
          const endX=e.x+e.dx*e.l,endZ=e.z+e.dz*e.l;
          const north=Math.max(e.z,endZ)<208.2;
          if(!north&&index!==lobby)return false;
          const low=Math.min(heightAt(e.x,e.z),heightAt(endX,endZ))-.3;
          const studio=north&&Math.min(e.x,endX)>-84.1&&Math.max(e.x,endX)<-60.5;
          let left=0;
          for(const o of door){
            const a=o.x-o.w/2,b=o.x+o.w/2;
            chemistryGlass(e,left,a,low,towerSoffit,1.55,3);
            entrance(e,o.x,o.y,o.w,'chemistry','aluminum',false);
            chemistryGlass(e,a,b,o.y+2.8,towerSoffit,1.45,2);
            left=b;
          }
          chemistryGlass(e,left,e.l,low,towerSoffit,1.55,3);
          if(studio){
            const n=Math.ceil(e.l/.23);
            for(let i=0;i<n;i++){
              const u=e.l*(i+.5)/n;
              prism(e,'aluminum',u-.025,u+.025,low+.16,towerSoffit-.18,.24,.045);
            }
            for(let j=1;j<=3;j++){
              const y=low+(towerSoffit-low)*j/4;
              prism(e,'aluminum',0,e.l,y-.028,y+.028,.18,.045);
            }
          }
          return true;
        }
        shell(podium,holes,base,towerSoffit,'curtain',portalsAtGrade,phase,true,podiumFront);
        groundFootprints.set(b.id,[podium]);

        // The soffit and its piers meet the same cutback that defines the
        // collision footprint and the door. The survey's true corner is
        // slightly skew to University Avenue.
        if(lobby>=0){
          const entry=groundEdges[lobby],corner=ring.reduce((best,q)=>cornerCut(q)<cornerCut(best)?q:best);
          const tip=[corner[0],towerSoffit,corner[1]];
          tri('cap',entry.at(0,towerSoffit),entry.at(entry.l,towerSoffit),tip,[0,0],[1,0],[0,1]);
          for(const u of [.16*entry.l,.84*entry.l]){
            const at=entry.at(u,0,1.35);
            const pier=Array.from({length:16},(_,i)=>{
              const t=i*Math.PI/8;return [at[0]+.36*Math.cos(t),at[2]+.36*Math.sin(t)];
            });
            const floor=heightAt(at[0],at[2])-.10;
            for(const side of edges(pier))face(side,'concretePier',0,side.l,floor,towerSoffit);
            lid(pier,[],towerSoffit,'concretePier');
            groundFootprints.get(b.id).push(pier);
          }
        }

        // The cylindrical auditorium belongs to the podium only. Carry the
        // upper terracotta wall straight between its surveyed corner returns.
        const tower=simplify(cropped(ring,1,236,false).filter(([x,z])=>
          !(x> -90.94&&x< -39.5&&z<209)));
        const glassStart=-39.34,westH=34.0,glassH=42.0;
        for(const east of [false,true]){
          const part=simplify(cropped(tower,0,glassStart,east));
          const topY=base+(east?glassH:westH);
          for(const e of edges(part)){
            const x1=e.x+e.dx*e.l,z1=e.z+e.dz*e.l;
            const seam=Math.abs(e.x-glassStart)<.04&&Math.abs(x1-glassStart)<.04;
            if(seam&&!east)continue;
            const north=Math.max(e.z,z1)<209&&Math.abs(e.dx)>.96;
            const lo=seam?base+westH:towerSoffit;
            if((north||seam)&&east){
              chemistryGlass(e,0,e.l,lo,topY,1.65,1,0,'chemFlashPane');
              const floorH=(topY-towerSoffit)/7;
              for(let i=0;i<7;i++){
                const y=towerSoffit+i*floorH;
                if(y<lo)continue;
                prism(e,'chemLouver',0,e.l,y,y+.38,.10,-.025);
                prism(e,'aluminum',0,e.l,y+.40,y+.48,.15,-.025);
              }
              // Narrow exposed return behind the projecting glass corner.
              if(seam){
                const steps=[0,e.l].map(u=>e.at(u,0)[2]);
                const a=steps[0]<steps[1]?0:e.l-1.78;
                chemistryGlass(e,a,a+1.78,towerSoffit,lo,1.65,7,0,'chemFlashPane');
              }
            }else if(north){
              const count=Math.max(1,Math.round(e.l/7.8)),pitch=e.l/count,rise=(topY-lo)/5;
              for(let j=0;j<5;j++){
                const y=lo+j*rise;
                for(let i=0;i<count;i++){
                  const a=i*pitch,b=a+pitch,screened=e.at(a+pitch/2,0)[0]>-52;
                  const l=a+pitch*(screened?.06:i%3===1?.15:.26),r=b-pitch*(screened?.06:i%2?.12:.22);
                  prism(e,'clay',a,l,y+.12,y+rise-.18,.095,-.24);
                  prism(e,'clay',r,b,y+.12,y+rise-.18,.095,-.24);
                  chemistryGlass(e,l,r,y+.12,y+rise-.18,2.6,2,-.18,'chemLabPane');
                  if(screened)for(let f=l+.4;f<r-.1;f+=.87)
                    prism(e,'clay',f-.056,f+.056,y+.12,y+rise-.18,.31,-.19);
                }
                prism(e,'cap',0,e.l,y-.055,y+.12,.18,-.24);
              }
            }else{
              const count=Math.max(1,Math.round(e.l/5.3)),pitch=e.l/count,floors=east?7:5,rise=(topY-lo)/floors;
              for(let j=0;j<floors;j++){
                const y=lo+j*rise;
                for(let i=0;i<count;i++){
                  const a=i*pitch,b=a+pitch,x=a+pitch*(j%2?.48:.57),w=pitch*(i%3===1?.37:.65);
                  const l=x-w/2,r=x+w/2;
                  prism(e,'clay',a,l,y+.12,y+rise,.02,-.21);
                  prism(e,'clay',r,b,y+.12,y+rise,.02,-.21);
                  chemistryGlass(e,l,r,y+.12,y+rise,2.5,2,-.19,'chemLabPane');
                }
                prism(e,'cap',0,e.l,y,y+.12,.11,-.22);
              }
            }
            prism(e,'cap',0,e.l,topY-.17,topY,.13,-.04);
          }
          lid(part,[],topY);
        }
        const screen=[[-84.0,210.4],[-40.2,210.4],[-40.2,230.8],[-84,230.8]];
        for(const e of edges(screen)){
          face(e,'cap',0,e.l,base+westH,base+39.4);
          for(let y=base+westH+.32;y<base+39.35;y+=.22)
            prism(e,'chemLouver',0,e.l,y,y+.068,.10,-.02);
          for(let u=.12;u<e.l;u+=3.3)
            prism(e,'chemLouver',u,u+.06,base+westH,base+39.4,.13,-.025);
        }
        lid(screen,[],base+39.4);
        const wings=[[cropped(cropped(ring,1,237,true),0,-66,true),34,'concrete'],[cropped(ring,0,-96,false),33,'labs']];
        for(const [shape,h,sty] of wings){
          if(shape.length<3)continue;const upper=simplify(shape);
          for(const e of edges(upper)){
            face(e,palette[sty][0],0,e.l,base+8.75,base+h);
            bays(e,palette[sty],sty,base+8.75,base+h,[],phase);
            prism(e,'cap',0,e.l,base+h-.45,base+h,.25,-.03);
          }
          lid(upper,[],base+h);
        }
      }else if(family==='medical'){
        // The old Wisconsin General Hospital faces University Avenue. The
        // limestone basement and first storey wrap the entire cream-brick range.
        const southEntrance=[-275.54,137.49],mainY=heightAt(...southEntrance);
        const course=mainY+6.6, eaves=mainY+24.1;
        for(const [index,e] of es.entries()){
          const ground=Math.min(heightAt(e.x,e.z),heightAt(e.x+e.dx*e.l,e.z+e.dz*e.l))-1.0;
          const doors=openings[index].sort((a,b)=>a.x-b.x);
          let prev=0;
          for(const door of doors){
            const a=door.x-door.w/2,b=door.x+door.w/2;
            face(e,'stone',prev,a,ground,course);
            face(e,'stone',a,b,ground,door.y);face(e,'stone',a,b,door.y+2.81,course);
            entrance(e,door.x,door.y,door.w,'medical','stone',false);prev=b;
          }
          face(e,'stone',prev,e.l,ground,course);face(e,'buff',0,e.l,course,eaves);
          prism(e,'sill',0,e.l,course-.30,course+.15,.26,-.04);
          prism(e,'sill',0,e.l,eaves-.39,eaves-.19,.38,-.08);
          prism(e,'cap',0,e.l,eaves-.08,eaves+.08,.21,-.09);
          const bays=Math.max(1,Math.round(e.l/3.22)),pitch=e.l/bays;
          if(e.l<2.5)continue;
          for(let i=0;i<bays;i++){
            const x=(i+.5)*pitch,px=e.x+e.dx*x,pz=e.z+e.dz*x;
            const central=Math.abs(px-southEntrance[0])<5.3&&Math.abs(pz-southEntrance[1])<1.9;
            const windowW=Math.min(1.42,pitch*.53);
            for(let j=-1;j<5;j++){
              const y=course+(j<0?-4.25:.57+j*3.45);
              if(y<heightAt(px,pz)+.1||(central&&j>=0&&j<=1)||
                doors.some(door=>Math.abs(door.x-x)<1.9&&y<door.y+3.3))continue;
              bay(e,'sash',x,y,windowW,j<0?1.69:2.19,(i+3*j+16)%8,.04);
              prism(e,'sill',x-windowW*.5-.06,x+windowW*.5+.06,y-.085,y+.02,.16,.025);
              if(j===1&&i%2===0&&e.l>7)prism(e,'sill',x-windowW*.5-.09,x+windowW*.5+.09,y+2.18,y+2.34,.16,.02);
            }
          }
        }
        lid(ring,holes,eaves);
        // The central triple loggia belongs to the upper storeys, above the door.
        const front={l:15,at:(u,y,d=0)=>[southEntrance[0]+u-7.5,y,southEntrance[1]+d]};
        face(front,'stone',1.42,13.58,course+.27,course+6.62,.32);
        for(const x of [3.86,7.50,11.14]){
          const r=1.26,spring=course+4.17;
          bay(front,'sash',x,course+.54,2*r,spring-course-.54,3,.349);
          for(let j=0;j<12;j++){
            const a=Math.PI*j/12,b=Math.PI*(j+1)/12;
            const arc=(angle,radius,d)=>front.at(x+radius*Math.cos(angle),spring+radius*Math.sin(angle),d);
            tri('shadow',front.at(x,spring,.36),arc(a,r,.36),arc(b,r,.36),[0,0],[0,1],[1,0]);
            quad('ivory',arc(a,r,.52),arc(b,r,.52),arc(b,r+.26,.52),arc(a,r+.26,.52));
          }
          for(const a of [x-r-.14,x+r+.14])prism(front,'ivory',a-.11,a+.11,course+.45,spring,.56,.32);
        }
        prism(front,'sill',1.03,13.97,course+6.46,course+6.74,.68,.23);
        for(const [x,z,w,l] of [[-306,134,7,7],[-247,134,7,7]]){
          const pod=[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
          for(const e of edges(pod)){face(e,'buff',0,e.l,eaves-.08,eaves+2.25);prism(e,'sill',0,e.l,eaves+2.25,eaves+2.43,.22,-.04);}
          lid(pod,[],eaves+2.4);
        }
      }else if(family==='bell'){
        for(const e of es){face(e,'buff',0,e.l,base-1,top);if(e.l>2){bay(e,'slot',e.l/2,top-6.7,e.l*.68,5,1);for(let j=0;j<8;j++)prism(e,'shadow',e.l*.17,e.l*.83,top-6.5+j*.55,top-6.4+j*.55,.12,.03);}
          prism(e,'sill',0,e.l,top-.1,top+.23,.22,-.03);}
        lid(ring,holes,top+.2);
      }else{
        const mapped=walls.inventory.get(b.id);
        const measured=mapped&&!mapped.parts?.length?roofs?.add(b.id,walls.wallColor(mapped)):null;
        if(mapped?.campus&&(window.FACADE_REGISTER?.byId[b.id]||family==='academic')){
          const roofY=measured??top;
          walls.add(mapped,ring,holes,base,roofY-base);
          if(measured==null)lid(ring,holes,roofY);
        }else shell(ring,holes,base,measured??top,family,openings,phase,measured==null);
      }
    }
    for(const [key,s] of streams){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(s.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));geo.computeVertexNormals();
      const glazed=key.startsWith('glass-');
      let mat=window.CampusMaterials.masonry(T,key);
      if(key==='lathropStone'){
        mat=window.CampusMaterials.masonry(T,'stone');
        mat.color.set(0xfff9ee);
        mat.normalScale.set(.24,.24);
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.55,.41),.51);');
        };
      }
      if(key==='chemFlashPane'||key==='chemLabPane'){
        mat=window.CampusMaterials.glaze(T,new T.MeshStandardMaterial({
          color:key==='chemFlashPane'?0xb3bdc4:0x88a3b5,side:T.DoubleSide,metalness:.10,roughness:.36
        }));
      }
      if(key==='vilasMasonry'){
        mat=new T.MeshLambertMaterial({map:makeTexture(T,'buff'),color:0xc2a17e,side:T.DoubleSide});
      }
      if(key==='visionGlass')mat=window.CampusMaterials.glaze(T,new T.MeshStandardMaterial({
        color:0x6c91a5,side:T.DoubleSide,metalness:.12,roughness:.30,transparent:true,opacity:.50,depthWrite:false
      }));
      if(!mat){
        const settings={side:T.DoubleSide,...(key in solids?{color:solids[key]}:{map:makeTexture(T,key.replace('glass-',''))})};
        mat=glazed?window.CampusMaterials.glaze(T,new T.MeshStandardMaterial({...settings,roughness:.42,metalness:.08})):new T.MeshLambertMaterial(settings);
      }
      const mesh=new T.Mesh(geo,mat);mesh.name='Exterior · '+key;mesh.castShadow=key!=='visionGlass';mesh.receiveShadow=true;scene.add(mesh);
    }
    return {openAtGrade,groundFootprints};
  };
})();

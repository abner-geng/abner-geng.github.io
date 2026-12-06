/* Three exterior studies in survey coordinates. Construction sources and
   building references are credited in data/near-sources.html. */
(() => {
  "use strict";
  window.refineNearCampus = h => {
    const {T,data,heightAt,frame,point,move,local,block,panel,quad,roof,simplify,eachWall,
      paint,masonry,stairs,column,tube,bothSides,stamp,boxGeo}=h;
    const base=data.terrain.base, elev=m=>m-base;
    const navigation={groundFootprints:new Map(),walkable:[]};
    window.nearCampusOutdoor=navigation;
    const limestone=paint(0xd3cbb9),granite=paint(0xa39c90),concrete=paint(0xbab4a6);
    const trim=paint(0xac957a),copper=paint(0x747771),roofing=paint(0x626a6e);
    const metal=paint(0x626f70,{roughness:.48,metalness:.20}), dark=paint(0x424945);
    const glazing=paint(0x6f868a,{roughness:.38,metalness:.12});
    const black=paint(0x343c3a), bronze=paint(0x766654), silver=paint(0xb9bab0);
    const pink=masonry([170,145,130],"#b4a499",23,10),baseStone=masonry([169,150,133],"#928578",6,5);
    const buff=masonry([184,158,120],"#b0a08a",23,10),ashlar=masonry([193,172,140],"#a79a84",6,5);
    const cast=masonry([173,167,152],"#a39d8e",5,3);
    const sand=paint(0xc5aa89),pale=paint(0xd2bd9d);
    const windowGlass=paint(0x70848a,{roughness:.41,metalness:.14});
    window.CampusMaterials.glaze(T,windowGlass);
    window.CampusMaterials.glaze(T,glazing);
    const blinds=[paint(0xbab8a7),paint(0xa59f89)];
    function line(f,a,b,diameter,mat) {
      const p=point(f,...a),q=point(f,...b),direction=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
      const len=direction.length();if(len<.01)return;
      const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
      const e=new T.Euler().setFromQuaternion(rot,"YXZ");
      stamp(boxGeo,mat,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,diameter,len,diameter,e.y,e.x,e.z);
    }
    function cut(ring,axis,limit,positive) {
      const result=[];
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length], da=(a[axis]-limit)*positive,db=(b[axis]-limit)*positive;
        if(da>=0)result.push(a);
        if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db);result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
      }
      return result;
    }
    function mass(ring,low,top,material,outline,cover=roofing) {
      if(ring.length<3)return;
      eachWall(ring,elev(low),(f,w)=>{
        const height=top-low;
        quad(bothSides(material),[point(f,-w/2,0,0),point(f,w/2,0,0),point(f,w/2,height,0),point(f,-w/2,height,0)],
          [[0,0],[w/3,0],[w/3,height/3],[0,height/3]]);
        outline?.(f,w,height);
      });
      roof(ring,[],elev(top),cover);
    }
    function paired(f,u,y,width,height,depth,mat=windowGlass) {
      block(f,u,y,depth,width+.17,height+.16,.15,dark);
      panel(f,u,y,depth+.085,width,height,mat);
      block(f,u,y,depth+.12,.10,height,.10,bronze);
      block(f,u,y-height*.17,depth+.115,width,.055,.072,metal);
      block(f,u,y-height/2-.055,depth+.11,width+.30,.11,.23,limestone);
    }
    function doorway(f,u,y,w=2.35,d=.10) {
      block(f,u,y+1.45,d,w+.32,3.02,.25,dark);
      for(const side of [-1,1]){
        const x=u+side*w/4;
        panel(f,x,y+1.42,d+.136,w/2-.11,2.73,windowGlass);
        block(f,x,y+.22,d+.152,w/2-.11,.26,.083,metal);
        block(f,x,y+2.20,d+.154,w/2-.08,.075,.09,silver);
        block(f,x-side*w*.18,y+1.19,d+.21,.045,.55,.09,silver);
      }
      block(f,u,y+2.86,d+.16,w+.32,.15,.32,concrete);
    }
    function archWindow(f,u,y,w,h){
      const radius=w/2,baseY=y-h/2,spring=baseY+h-radius,d=.15;
      block(f,u,(spring+baseY)/2,d-.072,w+.28,spring-baseY+.10,.14,sand);
      panel(f,u,(spring+baseY)/2,d+.005,w,spring-baseY,windowGlass);
      for(let i=0;i<18;i++){
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
        const pt=(t,r,off)=>point(f,u+Math.cos(t)*r,spring+Math.sin(t)*r,off);
        quad(windowGlass,[point(f,u,spring,d),pt(a,radius,d),pt(b,radius,d)]);
        quad(bothSides(trim),[pt(a,radius,d),pt(b,radius,d),pt(b,radius,d+.13),pt(a,radius,d+.13)]);
        quad(pale,[pt(a,radius,d+.13),pt(b,radius,d+.13),pt(b,radius+.20,d+.13),pt(a,radius+.20,d+.13)]);
      }
      for(const side of [-1,1])block(f,u+side*(radius+.10),(baseY+spring)/2,d+.065,.20,spring-baseY,.21,pale);
      block(f,u,y,d+.10,.13,h,.21,pale);
      block(f,u,spring,d+.095,w,.082,.15,bronze);
      block(f,u,baseY-.10,d+.11,w+.49,.16,.35,pale);
    }
    function carvedShield(f,u,y){
      const outline=[[-.37,.34],[-.22,.47],[0,.42],[.22,.47],[.37,.34],[.30,.04],[.24,-.23],[0,-.44],[-.24,-.23],[-.30,.04]];
      for(let i=0;i<outline.length;i++){
        const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length];
        quad(pale,[point(f,u,y,.33),point(f,u+a,y+b,.25),point(f,u+c,y+d,.25)]);
        quad(trim,[point(f,u+a,y+b,.25),point(f,u+c,y+d,.25),point(f,u+c,y+d,.14),point(f,u+a,y+b,.14)]);
      }
      block(f,u,y+.04,.33,.81,.15,.12,sand);
      block(f,u,y+.51,.21,.48,.09,.18,pale);
    }
    function hip(x,z,w,d,eaves,peak,ridgeHalf,mat) {
      const f=frame(x,z,0,1,elev(eaves)),rise=peak-eaves;
      const a=point(f,-w/2,0,-d/2),b=point(f,w/2,0,-d/2),c=point(f,w/2,0,d/2),e=point(f,-w/2,0,d/2);
      const p=point(f,0,rise,-ridgeHalf),q=point(f,0,rise,ridgeHalf);
      for(const face of [[a,b,p],[b,c,q,p],[c,e,q],[e,a,p,q]])quad(bothSides(mat),face);
    }
    function vanVleck(b) {
      const ring=simplify(b.ring);
      // Laser returns put the paved courtyard at 287.2 m and the tower cap at 320.3 m.
      // On the rising east approach the plaza is at grade. The classroom base is exposed to the west.
      const podium=cut(ring,0,-47.75,-1),grade=270.8,terrace=287.20;
      mass(podium,grade,terrace,cast,(f,w,H)=>{
        if(w<2.8)return;
        block(f,0,H-.22,.06,w,.40,.31,limestone);
        for(const y of [6.5,10.0,13.55]){
          if(grade+y+1<heightAt(f.x,f.z)+base)continue;
          const count=Math.max(1,Math.round(w/4.0));
          for(let i=0;i<count;i++)paired(f,(i+.5)*w/count-w/2,y,Math.min(2.28,w*.60),1.69,.055);
        }
      },granite);
      const plazaFace=frame(-58.7,39.35,.005,1,elev(terrace));
      for(const u of [-26,-13,2]) {
        block(plazaFace,u,.25,-1,9.4,.50,.84,concrete);
        block(plazaFace,u,.51,-1,9.55,.095,.97,limestone);
      }
      const annex=frame(-92.9,19.4,0,1,elev(terrace));
      block(annex,0,2.58,0,26.85,5.16,15.9,cast);
      for(const side of [-1,1]){
        const af=frame(annex.x,annex.z+side*8.0,0,side,elev(terrace));
        block(af,0,2.61,.015,25.9,2.63,.15,dark);
        for(let k=-4;k<=4;k++)paired(af,k*2.83,2.65,2.47,2.33,.13);
        block(af,0,5.16,.13,27.65,.35,.56,limestone);
      }
      const f=frame(-54.86,27.57,.99995,.007,elev(terrace));
      const W=31.75,D=13.50,bottom=4.75,top=29.23;
      // The office slab is lifted off the terrace on pale square pilotis.
      block(f,0,bottom+.09,0,W+.25,.38,D+.18,limestone);
      block(f,0,(bottom+top)/2,0,W,top-bottom,D,concrete);
      function footprint(face,u,d,w,depth){
        return [[-w/2,-depth/2],[w/2,-depth/2],[w/2,depth/2],[-w/2,depth/2]].map(([du,dd])=>{
          const p=point(face,u+du,0,d+dd);return [p[0],p[2]];
        });
      }
      const solids=[cut(ring,0,-64,-1)];
      const deck=cut(cut(ring,0,-64,1),0,-47.75,-1);
      // The mapped east side is an outdoor approach at terrace grade, not a solid floor of classrooms.
      // Bare earth drops beneath the suspended slab, so the elevated terrace has its own walk surface.
      navigation.walkable.push({ring:deck,y:elev(terrace)});
      // Carry the mapped east walk across the short dip in the bare-earth scan
      // at the edge of the pavement until it meets the surveyed plaza grade.
      const westX=-47.75,eastX=-44.9;
      for(let z0=23.1;z0<31-.001;z0+=.5){
        const z1=Math.min(z0+.5,31),lo=elev(terrace);
        const ha=heightAt(eastX,z0)+.013,hb=heightAt(eastX,z1)+.013;
        const a=[westX,lo,z0],b=[westX,lo,z1],c=[eastX,hb,z1],d=[eastX,ha,z0];
        quad(bothSides(granite),[a,b,c,d]);
        // Two planar triangles match the rendered diagonal through a and c.
        for(const [tri,fy] of [[[a,b,c],(x,z)=>lo+(x-westX)/(eastX-westX)*(hb-lo)],
          [[a,c,d],(x,z)=>lo+(x-westX)/(eastX-westX)*(ha-lo)+(z-z0)/(z1-z0)*(hb-ha)]]){
          navigation.walkable.push({ring:tri.map(q=>[q[0],q[2]]),y:fy});
        }
      }
      navigation.groundFootprints.set(b.id,solids);
      eachWall(deck,elev(terrace),(edge,w)=>{
        if(w<1.1||Math.abs(edge.x+47.75)<.03||Math.abs(edge.x+64)<.03)return;
        if(heightAt(edge.x,edge.z)>elev(terrace)-1.25)return;
        solids.push(footprint(edge,0,-.08,w,.30));
        block(edge,0,.20,-.09,w,.42,.40,concrete);
        block(edge,0,1.05,-.09,w,.075,.09,metal);
        const n=Math.max(1,Math.ceil(w/1.55));
        for(let i=0;i<=n;i++)block(edge,-w/2+i*w/n,.69,-.09,.06,.75,.07,metal);
      });
      const longFaces=[];
      for(const side of [-1,1]){
        const c=point(f,0,0,side*D/2);
        longFaces.push(frame(c[0],c[2],side*f.nx,side*f.nz,f.y));
      }
      const endFaces=[];
      for(const side of [-1,1]){
        const p=point(f,side*W/2,0,0);
        endFaces.push(frame(p[0],p[2],side*f.nz,-side*f.nx,f.y));
      }
      for(const [face,w,isEnd] of [...longFaces.map(f=>[f,W,false]),...endFaces.map(f=>[f,D,true])]){
        const count=isEnd?14:33,pitch=w/count,floor=(top-bottom-.90)/7;
        for(let j=0;j<7;j++){
          const low=bottom+.13+j*floor,glassH=floor*.72,cy=low+.32+glassH/2;
          block(face,0,low+.13,.12,w+.12,.24,.40,limestone);
          for(let i=0;i<count;i++){
            const x=-w/2+(i+.5)*pitch,clear=pitch-.17;
            panel(face,x,cy,.055,clear,glassH,windowGlass);
            const shade=(i*3+j*7+(isEnd?5:0))%13;
            if(shade<5){
              const drop=glassH*(.11+shade*.12);
              panel(face,x,cy+(glassH-drop)/2,.065,clear,drop,blinds[shade%2]);
            }
            block(face,x,cy-glassH*.15,.085,clear,.039,.073,metal);
          }
        }
        for(let i=0;i<=count;i++){
          const x=(i/count-.5)*w;
          block(face,x,(bottom+top)/2,.115,i===0||i===count?.19:.095,top-bottom,.32,limestone);
        }
      }
      for(const u of [-13.3,-7.1,.02,7.35,13.35])for(const d of [-4.92,4.92]){
        block(f,u,bottom/2-.06,d,.58,bottom+.09,.70,concrete);
        block(f,u,.20,d,.69,.40,.79,limestone);
        solids.push(footprint(f,u,d,.69,.79));
      }
      // Exposed geometric concrete wall and the recessed door under the tower.
      const screen=move(f,-2.44,0,2.75);
      block(screen,0,2.14,0,6.58,4.30,.52,concrete);
      const grooves=paint(0x817c70);
      for(const seg of [[-3.23,2.05,3.20,2.05],[.42,.07,.42,4.20],[1.37,.16,3.18,2.05],[1.37,3.88,3.18,2.05]]){
        const [a,b,c,d]=seg;line(screen,[a,b,.268],[c,d,.268],.031,grooves);
      }
      for(let k=0;k<18;k++){
        const a=(k/18-.5)*Math.PI,b=((k+1)/18-.5)*Math.PI;
        line(screen,[-3.24+2.0*Math.cos(a),2.08+2.0*Math.sin(a),.27],
          [-3.24+2.0*Math.cos(b),2.08+2.0*Math.sin(b),.27],.034,grooves);
      }
      solids.push(footprint(screen,0,0,6.58,.52));
      const lobby=move(f,3.1,0,-.2);
      block(lobby,0,1.99,0,5.0,3.98,.30,dark);
      doorway(lobby,-.62,.025,2.47,.17);
      for(const edge of [-1.92,.68])block(lobby,edge,1.65,.33,.11,3.24,.16,silver);
      block(lobby,-.62,3.22,.33,2.71,.12,.18,silver);
      panel(lobby,1.40,1.72,.17,1.37,3.16,windowGlass);
      solids.push(footprint(lobby,0,0,5,.30));
      block(f,0,30.57,0,W-1.5,2.65,D-1.45,glazing);
      for(const face of longFaces){
        for(let k=-8;k<=8;k++)block(face,k*1.78,30.60,-.70,.084,2.68,.12,silver);
        for(let k=-3;k<=3;k++)block(face,k*4.65,30.60,-.32,.30,2.79,.58,limestone);
      }
      block(f,0,32.57,0,W+1.52,1.17,D+1.42,concrete);
      block(f,0,33.97,-.5,W*.61,1.70,D*.43,black);
      for(let i=0;i<5;i++)block(f,0,33.25+i*.29,D*.215-.48,W*.62,.067,.11,metal);
    }

    function education(b) {
      const ring=simplify(b.ring),lo=271.3,front=cut(ring,1,-80.4,1),rear=cut(ring,1,-80.4,-1);
      const frontDatum=280.2,eave=294.3,dy=frontDatum-lo;
      function classical(f,w,H){
        if(w<1.8)return;
        // Front wings and the central recess face up the mall. Hide the internal cut face.
        if(f.nz<-.99&&Math.abs(f.z+80.4)<.1)return;
        const entrance=f.nz>.95&&Math.abs(f.z+62.45)<.7;
        block(f,0,dy+1.01,.03,w,4.24,.14,baseStone);
        for(const level of [dy+3.08,dy+3.32,dy+7.14,H-.70,H-.42,H-.13])
          block(f,0,level,.11,w+.17,.14,.37,level>H-1?pale:sand);
        const n=Math.max(1,Math.round(w/4.25));
        for(let i=0;i<n;i++) {
          const u=(i+.5)*w/n-w/2;
          if(entrance&&Math.abs(local(f,[137.56,-62.46])[0]-u)<3.0)continue;
          if(w/n>2.6){
            paired(f,u,dy+1.45,1.65,2.01,.13);
            paired(f,u,dy+5.32,2.15,2.63,.10);
            archWindow(f,u,dy+10.06,Math.min(w/n-.69,2.79),3.93);
          }
          if(i&&w/n>3.2){
            const pier=u-w/n/2;
            carvedShield(f,pier,dy+10.70);
          }
        }
        const dentils=Math.floor(w/.95);
        for(let j=0;j<dentils;j++)block(f,(j+.5)*w/dentils-w/2,H-.64,.205,.19,.20,.30,pale);
      }
      mass(front,lo,eave,pink,classical);
      const frontEntry=frame(137.56,-62.46,-.013,1,elev(frontDatum));
      const e=frontEntry;
      // A single set of red doors and a flat Doric portico; the gables belong to the roof.
      block(e,0,2.62,.15,6.35,5.23,.50,baseStone);
      block(e,0,2.02,.42,3.64,3.29,.31,black);
      const redLacquer=paint(0x8d3336,{roughness:.58});
      for(const u of [-1.14,0,1.14]){
        block(e,u,2.12,.60,1.105,3.04,.12,redLacquer);
        block(e,u,2.48,.673,.82,1.82,.045,bronze);
        panel(e,u,2.48,.699,.74,1.73,windowGlass);
        block(e,u,1.09,.675,.80,.56,.04,redLacquer);
        block(e,u-.41,1.72,.714,.047,.49,.085,bronze);
      }
      for(const u of [-2.83,2.83]){
        column(e,u,.59,1.84,.76,4.30,pale,false);
        block(e,u,2.65,.49,.72,4.44,.63,sand);
      }
      block(e,0,5.09,1.32,7.17,.68,2.44,pale);
      block(e,0,5.49,1.36,7.48,.18,2.65,sand);
      stairs(e,7.58,1.67,.59,4,2.19,{landing:.56});
      for(const u of [-3.40,3.40]) {
        block(e,u,.35,2.28,.34,.70,2.46,baseStone);
        line(e,[u,.98,1.96],[u,.52,3.86],.055,bronze);
      }
      // The west gabled attic rises above the cornice; the east end has a lower hipped roof.
      const west=frame(120.85,-75.45,-.013,1,elev(eave));
      block(west,0,1.49,0,15.35,2.98,28.58,pink);
      const wg=move(west,0,0,14.43);
      const corners=[point(wg,-7.7,2.90,0),point(wg,7.7,2.90,0),point(wg,0,6.07,0)];
      quad(bothSides(pink),corners);
      for(const u of [-3.65,0,3.65])paired(wg,u,1.37,1.99,1.74,.06);
      for(const side of [-1,1])line(wg,[side*7.90,2.97,.15],[0,6.22,.15],.22,pale);
      const nearRidge=point(wg,0,6.12,-.04),backRidge=point(wg,0,6.12,-28.75);
      for(const side of [-1,1])quad(bothSides(roofing),[point(wg,side*7.9,2.95,-28.75),point(wg,side*7.9,2.95,0),nearRidge,backRidge]);
      hip(157.68,-71.21,16.03,20.51,294.38,298.55,5.47,roofing);
      hip(138.75,-71.35,22.0,17.0,294.4,297.7,1.48,roofing);
      // Behind the historic frontage the glazed Commons sits between the two new/altered wings.
      function modern(f,w,H){
        if(w<2||Math.abs(f.z+80.4)<.15)return;
        const commons=f.nz<-.80&&f.x>128&&f.x<150.4;
        if(commons){
          block(f,0,H-4.15,.035,w-.2,7.97,.19,glazing);
          for(let i=0;i<=Math.round(w/1.67);i++)block(f,(i/Math.round(w/1.67)-.5)*w,H-4.15,.15,.077,7.98,.14,silver);
          for(let j=0;j<5;j++)block(f,0,H-7.73+j*1.74,.15,w,.10,.16,silver);
        }else{
          const n=Math.max(1,Math.round(w/3.44));
          for(let i=0;i<n;i++)for(const y of [5.4,9.1,12.6,16.1,19.4,23.1]){
            if(y+1.05>H-.42||y+1.05<heightAt(f.x,f.z)+base-lo)continue;
            paired(f,(i+.5)*w/n-w/2,y,Math.min(1.25,w*.48),1.98,.035);
          }
        }
        block(f,0,H-.09,.10,w+.16,.21,.31,silver);
      }
      mass(cut(rear,0,129,-1),lo,299.60,pink,modern);
      mass(cut(cut(rear,0,129,1),0,149.7,-1),lo,291.99,pink,modern);
      mass(cut(rear,0,149.7,1),lo,296.42,pink,modern);
      const northDoor=frame(139.25,-101.4,.014,-1);
      doorway(northDoor,0,.05,2.52);
    }
    function law(b) {
      const ring=simplify(b.ring),lo=269.85;
      const north=cut(ring,1,33.3,-1),southern=cut(ring,1,33.3,1);
      function older(f,w,H) {
        if(w<2.2||Math.abs(f.z-33.3)<.04)return;
        const count=Math.max(1,Math.round(w/3.36));
        block(f,0,H-.17,.105,w+.18,.34,.38,granite);
        // Individual tall bays in the old cream-brick wing, including its stone sill courses.
        for(let i=0;i<count;i++) {
          const u=(i+.5)*w/count-w/2;
          for(let floor=0;floor<4;floor++){
            const y=H-2.38-floor*3.55,winW=Math.min(1.32,w/count-.32);
            paired(f,u,y,winW,2.12,.075);
            block(f,u,y+1.16,.095,winW+.21,.16,.24,sand);
          }
        }
        for(const side of [-1,1])block(f,side*(w/2-.14),H*.5,.063,.20,H,.18,sand);
      }
      mass(cut(north,0,115.45,-1),lo,296.66,buff,older);
      const reading=cut(cut(north,0,115.45,1),0,137.9,-1);
      function library(f,w,H) {
        if(w<1||Math.abs(f.z-33.3)<.04)return;
        if(f.nz<-.72){
          const n=Math.max(1,Math.round(w/3.98));
          if(w>3)for(let i=0;i<n;i++){
            const u=(i+.5)*w/n-w/2;
            for(const y of [H-11.55,H-8.24]){
              const width=Math.min(2.27,w/n-.34);
              paired(f,u,y,width,2.34,.085);
              block(f,u,y-.83,.16,width+.19,.43,.22,granite);
            }
          }
          block(f,0,H-3.12,.035,w-.06,5.53,.14,glazing);
          for(let i=0;i<n;i++){
            const u=(i+.5)*w/n-w/2,pitch=w/n;
            panel(f,u,H-2.60,.13,pitch-.38,4.18,windowGlass);
            block(f,u,H-3.83,.21,pitch-.27,.15,.18,metal);
            block(f,u-pitch/2+.075,H-2.70,.27,.22,5.10,.69,metal);
          }
          block(f,0,H-.22,.21,w+.24,.36,.48,metal);
          block(f,0,H-5.33,.23,w,.17,.60,granite);
          block(f,0,H-13.55,.17,w,.34,.47,granite);
        }
      }
      mass(reading,lo,291.35,ashlar,library);
      // Continuous sloping terrain drops two levels from Bascom Mall to the rear service court.
      function stacks(f,w,H) {
        if(w<2||Math.abs(f.z-33.3)<.05)return;
        const n=Math.max(1,Math.round(w/3.40)), grade=heightAt(f.x,f.z)+base-lo;
        for(let level=H-2.05;level>1.2;level-=3.37){
          if(level+1.1<grade)continue;
          for(let i=0;i<n;i++)paired(f,(i+.5)*w/n-w/2,level,Math.min(1.78,w/n-.3),1.60,.045);
        }
        block(f,0,H-.17,.11,w+.19,.31,.40,sand);
      }
      mass(cut(southern,1,62.4,-1),lo,291.82,buff,stacks);
      mass(cut(cut(southern,1,62.4,1),0,137.5,-1),lo,289.55,buff,stacks);
      mass(cut(cut(southern,1,62.4,1),0,137.5,1),lo,286.64,ashlar,stacks);
      const east=cut(north,0,156.45,1);
      mass(east,lo,290.53,ashlar,stacks);
      const vault=cut(cut(north,0,137.9,1),0,156.45,-1);
      mass(vault,lo,277.95,ashlar);
      // The west-to-east vault is a glazed gable with a shallow barrel roof, visible from the lawn.
      const f=frame(147.16,16.88,.004,-1,elev(277.95)),width=18.48,half=width/2;
      const spring=12.08,rise=3.42,depth=16.5, n=14;
      const roofAt=u=>spring+rise*Math.sin(Math.PI*(u+half)/width);
      function clearFace(u1,u2,dy,mat,d) {
        quad(bothSides(mat),[point(f,u1,dy,d),point(f,u2,dy,d),point(f,u2,roofAt(u2)-.12,d),point(f,u1,roofAt(u1)-.12,d)]);
      }
      for(let i=0;i<n;i++){
        const a=-half+width*i/n,b=-half+width*(i+1)/n;
        // Overlapping frame covers the glass seams and defines the true curved silhouette.
        clearFace(a,b,spring-.03,glazing,-.11);
        quad(bothSides(copper),[point(f,a,roofAt(a),0),point(f,b,roofAt(b),0),point(f,b,roofAt(b),-depth),point(f,a,roofAt(a),-depth)]);
        line(f,[a,roofAt(a)+.05,.10],[b,roofAt(b)+.05,.10],.20,metal);
        if(i%2===0)line(f,[a,roofAt(a)+.12,-.06],[a,roofAt(a)+.12,-depth],.095,metal);
      }
      // Interior floor edges and diagonal steel sit behind the transparent curtain wall.
      const smoked=paint(0x93a5a8,{transparent:true,opacity:.46,roughness:.37,metalness:.12,depthWrite:false,side:T.DoubleSide});
      const warmWall=paint(0x827c6c),lightWall=paint(0xb6b4a1);
      block(f,0,7.1,-2.62,width-.38,7.84,.19,warmWall);
      for(const y of [4.65,7.88,10.65])block(f,0,y,-1.91,width-.35,.16,1.33,lightWall);
      for(let i=0;i<5;i++){
        const q=-half+.30+i*(width-.60)/4;
        block(f,q,7.65,-1.25,.14,8.24,.15,silver);
        if(i<4)line(f,[q,4.05,-.74],[q+(width-.60)/4,9.21,-.74],.13,metal);
      }
      for(let i=0;i<7;i++){
        const pitch=width/7,u=-half+(i+.5)*pitch;
        panel(f,u,8.37,.002,pitch-.08,9.15,smoked);
        block(f,u-pitch/2,roofAt(u-pitch/2)*.5,.055,.085,roofAt(u-pitch/2),.17,silver);
      }
      for(let j=0;j<8;j++) {
        const y=3.32+j*1.37;
        block(f,0,y,.09,width,.085,.22,silver);
      }
      const entrance=local(f,[144.54,16.91])[0];
      for(let i=0;i<6;i++) {
        const pitch=width/6,u=-half+(i+.5)*pitch;
        block(f,u,1.65,-.13,pitch-.09,3.13,.18,dark);
        panel(f,u,1.65,-.02,pitch-.24,2.94,windowGlass);
      }
      doorway(f,entrance,.09,2.58,.10);
      for(const s of [-1,1]){
        const u=s*(half-.20);
        block(f,u,6.16,.18,.37,12.3,.58,metal);
        block(f,u,6.16,.53,.48,12.3,.15,metal);
        const sideCenter=point(f,u,0,-7.2);
        const side=frame(sideCenter[0],sideCenter[2],-s,0,f.y);
        panel(side,0,7.07,.025,13.75,10.13,smoked);
        for(let j=0;j<3;j++){
          const u=-6.70+j*4.45;
          line(side,[u,3.36,-.31],[u+4.41,10.58,-.31],.115,metal);
        }
        for(let i=0;i<5;i++)block(side,-6.72+i*3.35,6.12,.13,.14,11.95,.30,metal);
        for(let i=0;i<5;i++)block(side,0,3.71+i*1.89,.11,13.72,.09,.19,silver);
      }
      // Cantilevered steel fins over the two-storey reading-room jamb.
      const fU=-half+.85;
      for(let i=0;i<5;i++)block(f,fU+1.15,4.96+i*1.13,.41,3.62,.13,.79,metal);
      for(const u of [-half+.45,half-.45]){
        line(f,[u,9.38,.37],[u+(u<0?2.18:-2.18),12.03,.37],.14,silver);
        line(f,[u,12.12,.37],[u+(u<0?2.18:-2.18),9.44,.37],.14,silver);
      }
    }
    return {'Van Vleck Hall':vanVleck,'Education Building':education,'Law Building':law};
  };
})();

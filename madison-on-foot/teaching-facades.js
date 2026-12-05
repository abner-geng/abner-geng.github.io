// Bay proportions follow the identified UW map photographs. Absolute roof edges
// and each change in wing height come from the survey in the same metre grid.
window.buildTeachingFacades=function({box,quad,p,fg,sides,glassDoors,S,roofs,heightAt}){
  const palette={
    w153660089:{type:'tower',pitch:4.35,floor:3.65,wall:0xb3a796,trim:0xcbbfaf},
    w153640720:{type:'education',pitch:4.6,floor:3.68,wall:0xa17f61,trim:0xbf9976},
    w37516020:{type:'russell',pitch:4.05,floor:3.65,wall:0x995e49,trim:0xc7ac94},
    w38855860:{type:'microbial',pitch:5.15,floor:4.65,wall:0xa96644,trim:0xc08361},
    w153660095:{type:'enzyme',pitch:4.2,floor:3.65,wall:0xc3a778,trim:0xd2c6b4},
    w153640719:{type:'teacher',pitch:4.45,floor:3.65,wall:0xb3ada3,trim:0xc6bfb3},
    w38855842:{type:'nutrition',pitch:3.55,floor:3.65,wall:0xcaba96,trim:0xd5c8ad}
  };
  function draw(b,ring,holes,g){
    const spec=palette[b.id];
    if(!spec||!window.CAMPUS_SURVEY_ROOFS.roofs[b.id])return false;
    const datum=roofs.add(b.id,spec.wall,{authoredPerimeter:true}),roofEdges=roofs.perimeter(b.id);
    const portals=(window.BUILDING_PORTALS[b.id]||[]).filter(p=>p[3]==='mapped');
    const faces=[];
    for(const [index,outline] of [ring,...holes].entries()){
      sides(outline,(a,b,len,nx,nz)=>faces.push({a,b,len,nx,nz,doors:[]}),index>0);
    }
    for(const [x,z] of portals){
      let best=null,distance=.75;
      for(const face of faces){
        const {a,b,len,nx,nz}=face;if(len<2.9)continue;
        const dx=x-(a[0]+b[0])/2,dz=z-(a[1]+b[1])/2;
        const u=Math.max(-len/2,Math.min(len/2,dx*nz-dz*nx));
        const gap=Math.hypot(dx-nz*u,dz+nx*u);
        if(gap<distance){distance=gap;best={face,u:Math.max(-len/2+1.42,Math.min(len/2-1.42,u))};}
      }
      if(best&&!best.face.doors.some(v=>Math.abs(v-best.u)<2.65))best.face.doors.push(best.u);
    }
    for(const {a,b,len,nx,nz,doors} of faces){
        const f=fg((a[0]+b[0])/2,(a[1]+b[1])/2,nx,nz,g),half=len/2;
        const profile=roofs.profile(f,len,roofEdges,datum-g);
        const ground=u=>{const q=p(f,u,0,0);return heightAt(q[0],q[2])-g;};
        const foot=Math.min(-.9,ground(-half)-.45,ground(0)-.45,ground(half)-.45);
        const tile=spec.type==='tower'||spec.type==='teacher'?S.flat:spec.type==='nutrition'?S.stone:S.brick;
        for(const {l,r,a:h0,b:h1} of profile.bands){
          quad(tile,spec.wall,[p(f,l,foot,0),p(f,r,foot,0),p(f,r,h1,0),p(f,l,h0,0)],[[l/3,foot/3],[r/3,foot/3],[r/3,h1/3],[l/3,h0/3]]);
        }
        for(const u of doors)glassDoors(f,u,ground(u),.085);
        const n=Math.max(1,Math.round(len/spec.pitch)),bay=len/n;
        for(let j=0;j<n;j++){
          const u=-half+(j+.5)*bay,q=p(f,u,0,0);
          const roof=profile.limit(u-bay*.29,u+bay*.29)-.18;
          if(bay<1.65||!Number.isFinite(roof)||roof<1.8)continue;

          const tall=roof>19;
          const ribbon=spec.type==='microbial',atrium=ribbon&&nx>.57&&q[0]>-620;
          const shaft=spec.type==='tower'||(spec.type==='education'||spec.type==='russell')&&tall;
          const endWall=(spec.type==='tower'&&len<9)||(spec.type==='russell'&&tall&&len<6);
          if(endWall||spec.type==='teacher'&&len<7)continue;
          const width=shaft?bay*(spec.type==='russell'?.48:.32):atrium?bay*.98:ribbon?bay*.93:spec.type==='enzyme'?bay*.72:spec.type==='teacher'?bay*.84:bay*.46;
          const floor=spec.floor,door=doors.some(d=>Math.abs(u-d)<width*.5+1.25);
          const nFloors=Math.max(1,Math.round(roof/floor)),dy=roof/nFloors,y0=ground(u);
          if(shaft&&roof>5){
            const base=Math.max(.35,y0+.28);
            const widthPier=spec.type==='russell'?.36:.47;
            box(f,u-width*.5-.11,(roof+base)/2,.12,widthPier,roof-base,.38,S.flat,spec.trim);
          }
          for(let k=0;k<nFloors;k++){
            const y=k*dy,lo=y+(shaft?.16:atrium?.08:spec.type==='nutrition'?.8:.64);
            const hi=y+dy*(shaft?.94:atrium?.985:ribbon?.78:spec.type==='teacher'?.90:.84);
            if(hi<y0+.38||door&&lo<y0+2.85||hi-lo<.35)continue;
            const mid=(hi+lo)/2,h=hi-lo;
            const arch=spec.type==='nutrition'&&k===0&&(nx>.65||nz>.65);
            if(arch){
              const radius=width/2,cy=hi-radius,rect=cy-lo;
              if(rect<=0)continue;
              box(f,u,lo+rect/2,.055,width,rect,.14,S.glass,0x91a29c);
              for(let i=0;i<14;i++){
                const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
                const at=(angle,r,d)=>p(f,u+Math.cos(angle)*r,cy+Math.sin(angle)*r,d);
                quad(S.glass,0x91a29c,[p(f,u,cy,.12),at(a,radius,.12),at(b,radius,.12)]);
                quad(S.stone,spec.trim,[at(a,radius,.19),at(a,radius+.15,.19),at(b,radius+.15,.19),at(b,radius,.19)]);
                for(const r of [radius,radius+.15])quad(S.stone,spec.trim,[at(a,r,0),at(b,r,0),at(b,r,.19),at(a,r,.19)]);
              }
              for(const sign of [-1,1])box(f,u+sign*(radius+.075),lo+rect/2,.09,.15,rect,.20,S.stone,spec.trim);
              box(f,u,cy,.13,width,.065,.10,S.flat,0x686c65);
              box(f,u,lo+rect/2,.13,.055,rect,.12,S.flat,0x686c65);
              continue;
            }
            box(f,u,mid,.025,width,h,.065,S.flat,0x464b49);
            box(f,u,mid,.066,width-.11,h-.12,.036,S.glass,atrium?0x92acaa:0x829394);
            const mullions=shaft?0:atrium?2:ribbon||spec.type==='enzyme'?2:1;
            for(let k=1;k<=mullions;k++)box(f,u+width*(k/(mullions+1)-.5),mid,.096,.055,h-.08,.064,S.flat,0x646a64);
            if(!shaft&&!atrium)box(f,u,lo-.035,.09,width+.14,.10,.23,S.flat,spec.trim);
            if(spec.type==='teacher')box(f,u,y+dy*.96,.07,bay,.21,.19,S.flat,0xd0c9bd);
          }
        }
    }
    return true;
  }
  return draw;
};

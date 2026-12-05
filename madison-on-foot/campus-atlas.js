// The playable area follows the teaching and health-sciences campus along the lake.
window.academicCampus=function(main){
  const bounds=[-2610,-675,850,865];
  const contains=([x,z])=>x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3];
  const buildings=main.buildings.filter(b=>b.ring.some(contains));
  return {...main,bounds,contains,buildings,paths:main.paths.filter(p=>p.points.some(contains)),
    landmarks:main.landmarks.filter(p=>contains(p.point)&&!/Residence Hall/.test(p.name)),
    directory:main.directory.filter(p=>p.point&&contains(p.point))};
};
/* The detailed hill walk and the wider campus share one local metre grid. */
window.createCampusAtlas=function(detail,main){
  const byId=new Map(main.buildings.map(b=>[b.id,b]));
  for(const b of detail.buildings){
    const broad=byId.get(b.id);
    byId.set(b.id,broad?.outlineSource ? {...b,...broad} : {...broad,...b});
  }
  const buildings=[...byId.values()];
  function mergeFeatures(base,more){
    const ids=new Set(more.map(p=>p.id));
    return more.concat(base.filter(p=>!ids.has(p.id)));
  }
  const paths=mergeFeatures(detail.paths,main.paths);
  const landmarks=[...detail.landmarks],names=new Set(landmarks.map(p=>p.name.toLowerCase()));
  for(const place of main.landmarks){
    const key=place.name.toLowerCase();
    if(names.has(key)||!place.point)continue;
    names.add(key);landmarks.push({...place,radius:place.radius||20});
  }
  const places=new Map(landmarks.map(l=>[l.name.toLowerCase(),l]));
  function center(building){
    const sum=building.ring.reduce(([x,z],p)=>[x+p[0],z+p[1]],[0,0]);
    return sum.map(n=>n/building.ring.length);
  }
  for(const b of buildings){
    if(!b.name||!b.campus&&!detail.buildings.some(v=>v.id===b.id))continue;
    const key=b.name.toLowerCase();
    const known=places.get(key);
    if(known){if(!known.lookAt)known.lookAt=center(b);if(!known.buildingId)known.buildingId=b.id;continue;}
    places.set(key,{id:b.id,name:b.name,lookAt:center(b),buildingId:b.id});
  }
  for(const item of main.directory){
    if(item.status==='outside')continue;
    const outline=item.buildingIds?.map(id=>byId.get(id)).find(Boolean);
    const target=item.point||(outline&&center(outline));
    if(!target)continue;
    const key=item.name.toLowerCase();
    if(!places.has(key))places.set(key,{id:item.number||item.name,name:item.name,lookAt:target,buildingId:outline?.id});
    places.get(key).number=item.number;
  }
  const destinations=[...places.values()].sort((a,b)=>a.name.localeCompare(b.name));
  // Preserve the discovery pin while opening a building from its public approach.
  const views={
    w1391651477:[[-151,185],[-192,213],.18],
    w39201159:[[-112,181],[-115,153],.23],
    w38953056:[[-637.55,-102.58],[-624.8,-102.2],.23],
    w56997837:[[-613.83,324.92],[-607,284],.40],
    w193490363:[[-804.75,188.80],[-816,153],.26],
    w1531310168:[[247.6,319.1],[205,342],.19],
    w916831421:[[-1334,-172],[-1329,-208],.19],
    r19355831:[[337,-88.3],[337,-124],.20],
    w37749300:[[275,-170],[248,-194],.16],
    w37804098:[[448.2,-87.4],[452,-126],.21],
    w153060482:[[1.2,174.9],[-40,209],.14],
    w153060483:[[273,183],[239,221],.16],
    w153060489:[[318,205.55],[338,234],.24]
  };
  for(const place of destinations){
    const view=views[place.buildingId];
    if(view)place.view=view;
  }
  const pins=new Map();
  for(const place of destinations){
    const key=place.buildingId||place.id;
    if(!pins.has(key)||landmarks.includes(place))pins.set(key,place);
  }
  const walkSegments=[];
  for(const p of paths){
    if(p.access==='private'||p.access==='no'||p.foot==='no')continue;
    if(!['footway','pedestrian','path','steps','cycleway','living_street'].includes(p.kind)||p.tunnel&&p.tunnel!=='no')continue;
    for(let i=1;i<p.points.length;i++){
      const [x,z]=p.points[i-1],[endX,endZ]=p.points[i];
      const dx=endX-x,dz=endZ-z,length2=dx*dx+dz*dz;
      if(length2>.01)walkSegments.push({x,z,dx,dz,length2});
    }
  }
  const campusBounds=main.bounds;
  function distanceToWall(x,z,ring){
    let best=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      best=Math.min(best,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(best);
  }
  function entry(place,blocked){
    if(place.view&&!blocked(...place.view[0]))return place.view[0];
    if(place.point&&!blocked(...place.point))return place.point;
    const [x,z]=place.point||place.lookAt;
    const ring=byId.get(place.buildingId)?.ring;
    let best=Infinity,point=null;
    for(const s of walkSegments){
      const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length2));
      const a=s.x+s.dx*t,b=s.z+s.dz*t,d=Math.hypot(x-a,z-b);
      if(d>=best||d>250||blocked(a,b))continue;
      // When there is room, start across the walkway with the facade in view.
      const score=d+(ring?3*Math.max(0,15-distanceToWall(a,b,ring)):0);
      if(score<best){best=score;point=[a,b];}
    }
    return point;
  }
  return {...detail,bounds:campusBounds,buildings,paths,areas:main.areas,landmarks,destinations,
    pins:[...pins.values()],boundary:main.campusBoundary,entry};
};

/* Surveyed outdoor bicycle parking along University Avenue. Each tuple gives
   west/east and north/south edges in the same metres as campus.js. */
window.buildCampusBikeRacks=function(T,scene,heightAt){
  const sites=[
    [-94.49,-66.07,159.24,164.04], // Chamberlin, OSM way 899668463
    [-38.39,-25.06,197.65,200.91],[-54.87,-41.54,197.77,201.04],
    [-71.45,-58.12,197.86,201.14],[-87.86,-74.53,197.93,201.2]
  ];
  const up=new T.Vector3(0,1,0),parts=new Map(),walls=[];
  const path=new T.CurvePath();
  const pt=(z,y)=>new T.Vector3(0,y,z);
  path.add(new T.LineCurve3(pt(-.37,0),pt(-.37,.68)));
  path.add(new T.QuadraticBezierCurve3(pt(-.37,.68),pt(-.37,.86),pt(-.19,.86)));
  path.add(new T.LineCurve3(pt(-.19,.86),pt(.19,.86)));
  path.add(new T.QuadraticBezierCurve3(pt(.19,.86),pt(.37,.86),pt(.37,.68)));
  path.add(new T.LineCurve3(pt(.37,.68),pt(.37,0)));
  const stand=new T.TubeGeometry(path,24,.029,6,false),rod=new T.CylinderGeometry(1,1,1,7,1),
    tire=new T.TorusGeometry(.323,.027,5,30),rim=new T.TorusGeometry(.30,.012,4,28),
    saddle=new T.SphereGeometry(1,10,6), colors=['#993c30','#7b9690','#3b535c','#b18a54'];
  function add(name,geo,color,pos,rotation=new T.Quaternion(),scale=new T.Vector3(1,1,1)){
    if(!parts.has(name))parts.set(name,{geo,color,transforms:[]});
    parts.get(name).transforms.push(new T.Matrix4().compose(pos,rotation,scale));
  }
  function line(name,color,p,q,radius){
    const delta=q.clone().sub(p),len=delta.length(),rotation=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    add(name,rod,color,p.clone().lerp(q,.5),rotation,new T.Vector3(radius,len,radius));
  }
  function bicycle(x,z,y,style,angle){
    const sin=Math.sin(angle),cos=Math.cos(angle),qYaw=new T.Quaternion().setFromAxisAngle(up,angle);
    const site=(long,h,side=0)=>new T.Vector3(x+long*cos+side*sin,y+h,z-long*sin+side*cos);
    const rear=site(-.51,.35),front=site(.53,.35),pedal=site(-.07,.29),seat=site(-.25,.79),bars=site(.32,.76);
    for(const center of [rear,front]){
      add('Tyres',tire,0x282a27,center,qYaw);add('Wheel rims',rim,0x999e98,center,qYaw);
      for(let i=0;i<7;i++){
        const a=i*Math.PI/7,long=Math.cos(a)*.30,vertical=Math.sin(a)*.30;
        const offset=new T.Vector3(long*cos,vertical,-long*sin);
        line('Spokes',0x8e9890,center.clone().sub(offset),center.clone().add(offset),.004);
      }
    }
    const key='Frame '+style,paint=colors[style];
    for(const [a,b] of [[rear,seat],[rear,pedal],[pedal,seat],[pedal,bars],[seat,bars],[bars,front]])line(key,paint,a,b,.023);
    line('Brightwork',0x929b92,seat,site(-.27,.93),.017);
    line('Brightwork',0x929b92,bars,site(.36,.90),.019);
    line('Handlebars',0x383d38,site(.36,.90,-.20),site(.36,.90,.20),.014);
    add('Saddles',saddle,0x342e29,site(-.27,.93),qYaw,new T.Vector3(.129,.038,.078));
    const dx=Math.abs(cos)*.85+.13,dz=Math.abs(sin)*.85+.12;
    walls.push([[x-dx,z-dz],[x+dx,z-dz],[x+dx,z+dz],[x-dx,z+dz]]);
  }
  sites.forEach(([west,east,north,south],site)=>{
    const count=Math.floor((east-west)/1.27),pitch=(east-west)/count;
    for(let k=0;k<count;k++){
      const x=west+(k+.5)*pitch,z=(north+south)*.5+.005*(x-west),y=heightAt(x,z)+.018;
      add('Galvanized stands',stand,0xa0a5a0,new T.Vector3(x,y,z));
      walls.push([[x-.04,z-.38],[x+.04,z-.38],[x+.04,z+.38],[x-.04,z+.38]]);
      if((k+site*2)%4===1||(k+site*3)%11===0){
        const offset=k%2===0?.15:-.15;
        bicycle(x+offset,z+.06*Math.cos(k),heightAt(x+offset,z)+.021,(k+site)%4,(k%2===0?1:-1)*Math.PI*.5+.08*Math.sin(k*2.4));
      }
    }
  });
  for(const [name,{geo,color,transforms}] of parts){
    const mat=new T.MeshStandardMaterial({color,roughness:.62,metalness:name==='Galvanized stands'?.45:.14});
    const mesh=new T.InstancedMesh(geo,mat,transforms.length);
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
  }
  return walls;
};

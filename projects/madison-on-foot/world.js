/* World coordinates are local metres: east is +x, south is +z. */
(() => {
  function bounds(ring) {
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  }
  function inRing(x,z,ring) {
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [ax,az]=ring[i],[bx,bz]=ring[j];
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
    }
    return inside;
  }
  // Leave room for the near plane at wall faces and corners, including courtyards.
  function touchesEdge(x,z,ring,radius){
    return ring.some(([ax,az],i)=>{
      const [bx,bz]=ring[(i+1)%ring.length],dx=bx-ax,dz=bz-az;
      const u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      return (x-ax-u*dx)**2+(z-az-u*dz)**2<radius*radius;
    });
  }
  window.createWalkWorld=function(data,main=window.academicCampus(window.MAIN_CAMPUS)) {
    const canvas=document.getElementById('world'), THREE=window.THREE;
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xb5cfdf);
    scene.fog=new THREE.Fog(0xc5d5d5,230,680);
    const camera=new THREE.PerspectiveCamera(55,1,.18,850);camera.rotation.order='YXZ';
    const hemi=new THREE.HemisphereLight(0xe7f4ff,0xaaaf82,1.52);scene.add(hemi);
    const mid=data.route[Math.floor(data.route.length*.55)]||[0,0];
    const sun=new THREE.DirectionalLight(0xffefd1,2.05);
    sun.position.set(mid[0]+160,235,mid[1]+115);sun.target.position.set(mid[0],5,mid[1]);scene.add(sun,sun.target);sun.castShadow=true;
    const sh=sun.shadow;sh.mapSize.set(2048,2048);Object.assign(sh.camera,{left:-125,right:125,top:125,bottom:-125,near:2,far:630});sh.normalBias=.055;sh.bias=-.00012;
    const surface=window.createCampusSurfaceModel(),heightAt=surface.terrainHeight,route=data.route;
    const architecture=window.makeCampusArchitecture({THREE,scene,data,heightAt,materials:{}});
    const mallBuildings=window.buildLibraryMall(THREE,scene,data,heightAt);
    window.makeCampusLandscape({THREE,scene,data,heightAt,route,surface,authoredSteps:architecture.stairSurfaces.concat(window.nearCampusOutdoor?.walkable||[],window.libraryMallOutdoor.walkable)});
    const ground=window.createMainGround(THREE,scene,surface);
    const forest=window.buildMainTrees(THREE,scene,window.MAIN_CANOPY.trees.filter(tree=>main.contains(tree)),ground.terrainHeight);
    const roofs=window.createSurveyRoofs?.(THREE,scene,ground.terrainHeight);
    const focal=window.createFocalWalls?.(THREE,scene,ground.terrainHeight);
    if(focal)roofs?.setWallProjector?.(focal.project);
    const walls=window.createBuildingWalls(THREE,scene,ground.terrainHeight,main.buildings);
    const faculty=window.buildFacultyExteriors?.(THREE,scene,data,heightAt,surface)||[];
    const existing=new Set(data.buildings.map(b=>b.id));
    // Prefer the district model for bespoke overlap sites and measured multi-wing footprints.
    const upgraded=new Set(['w153660065','r21721799','r18849422','r18858953','w102744376','w153063316','w295708135','w1531310168','w39015620','w37516023','w173506603','w412585896','w37257115','w37749299','w153640720']);
    for(const [id,record] of Object.entries(window.FACADE_REGISTER.byId)){
      if(record.structureForm==='transit-shelter')upgraded.add(id);
    }
    const additions=main.buildings.filter(b=>!existing.has(b.id)||upgraded.has(b.id)).map(b=>{
      const roof=window.MAIN_CANOPY.roofs[b.id];return roof?{...b,height:roof}:b;
    });
    const extended=window.buildMainCampusBuildings(THREE,scene,{...main,buildings:additions},ground.terrainHeight,roofs,walls,focal,ground,surface);
    const handled=new Set([...architecture.handled,...mallBuildings,...faculty]);
    for(const id of upgraded)if(extended.handled.has(id))handled.add(id);
    for(const id of window.buildStreetLandmarks(THREE,scene,data,heightAt))handled.add(id);
    const {openAtGrade,groundFootprints}=window.buildCampusExteriors(THREE,scene,data,heightAt,handled,roofs,walls,surface);
    roofs?.finish();focal?.finish();walls.finish();
    const solids=window.buildCampusBikeRacks(THREE,scene,heightAt).map(ring=>({ring,holes:[],box:bounds(ring)}));
    for(const ring of window.libraryMallOutdoor.obstacles)solids.push({ring,holes:[],box:bounds(ring)});
    for(const ring of window.CAMPUS_SURFACES.courtHedges||[])solids.push({ring,holes:[],box:bounds(ring)});
    for(const {ring} of window.CAMPUS_SURFACES.planters||[])solids.push({ring,holes:[],box:bounds(ring)});
    for(const b of data.buildings){
      if(!b.ring||b.ring.length<3||openAtGrade.has(b.id)||upgraded.has(b.id)&&extended.handled.has(b.id))continue;
      const parts=faculty.groundFootprints?.get(b.id)||architecture.groundFootprints?.get(b.id)||window.libraryMallOutdoor.groundFootprints.get(b.id)||window.nearCampusOutdoor?.groundFootprints.get(b.id)||groundFootprints.get(b.id)||[b.ring];
      for(const part of parts){const ring=part.ring||part;solids.push({ring,holes:part.holes||b.holes||[],below:part.below,box:bounds(ring)});}
    }
    for(const s of architecture?.colliders||[])if(Array.isArray(s)&&s.length>=3)solids.push({ring:s,holes:[],box:bounds(s)});
    for(const b of additions){
      const parts=extended.groundFootprints.get(b.id)||[b.ring];
      for(const part of parts){const ring=part.ring||part;if(ring.length>=3)solids.push({ring,holes:part.holes||b.holes||[],below:part.below,box:bounds(ring)});}
    }
    const collisionCells=new Map(),cellSize=48;
    for(const solid of solids){
      const [w,n,e,s]=solid.box;
      for(let iz=Math.floor((n-.3)/cellSize);iz<=Math.floor((s+.3)/cellSize);iz++){
        for(let ix=Math.floor((w-.3)/cellSize);ix<=Math.floor((e+.3)/cellSize);ix++){
          const key=ix+','+iz;
          if(!collisionCells.has(key))collisionCells.set(key,[]);
          collisionCells.get(key).push(solid);
        }
      }
    }
    function blocked(x,z,previousFloor) {
      const [minX,minZ,maxX,maxZ]=main.bounds;
      if(x<minX+2||x>maxX-2||z<minZ+2||z>maxZ-2)return true;
      if(ground.isWater(x,z)&&ground.walkHeightAt(x,z)<=ground.terrainHeight(x,z)+.1)return true;
      if(forest.blocks(x,z)||window.CampusVegetation?.blocks(x,z,.23))return true;
      const nearby=collisionCells.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize));
      return !!nearby&&nearby.some(({ring,holes,below,box:[a,b,c,d]})=>{
        const r=.28;
        if(x<a-r||z<b-r||x>c+r||z>d+r)return false;
        if(below!=null&&(previousFloor??ground.walkHeightAt(x,z))>=below)return false;
        if(touchesEdge(x,z,ring,r)||holes.some(h=>touchesEdge(x,z,h,r)))return true;
        return inRing(x,z,ring)&&!holes.some(h=>inRing(x,z,h));
      });
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    resize();new ResizeObserver(resize).observe(canvas);
    // Cache the shadow pass around the current part of campus.
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    // Alpha-tested leaves and ground masks must be ready for the static shadow pass.
    const loader=THREE.DefaultLoadingManager,previous=loader.onLoad;
    loader.onLoad=()=>{previous?.();renderer.shadowMap.needsUpdate=true;window.dispatchEvent(new Event('resize'));};
    const flight=window.createFlightSurface(THREE,renderer,scene,main.bounds,ground.walkHeightAt,blocked);
    function render(){
      const {x,z}=camera.position;
      const elevation=ground.terrainHeight(x,z);
      const aerial=Math.max(0,Math.min(1,(camera.position.y-elevation-4)/95));
      const horizon=850+100*Math.round(aerial*11);
      if(camera.far!==horizon){camera.far=horizon;camera.updateProjectionMatrix();}
      scene.fog.near=230+140*aerial;scene.fog.far=680+930*aerial;
      const extent=aerial>.35?235:125;
      if(sh.camera.right!==extent||Math.hypot(x-sun.target.position.x,z-sun.target.position.z)>extent*.39){
        Object.assign(sh.camera,{left:-extent,right:extent,top:extent,bottom:-extent});
        sh.camera.updateProjectionMatrix();
        sun.target.position.set(x,elevation,z);
        sun.position.set(x+160,elevation+230,z+115);
        renderer.shadowMap.needsUpdate=true;
      }
      walls.update(camera);forest.update(camera);ground.update?.(camera);scene.userData.updateLawn?.(camera);renderer.render(scene,camera);
    }
    return {camera,renderer,scene,surface,heightAt:ground.walkHeightAt,blocked,flight,render};
  };
})();

/* Sample the actual roof geometry from above. The cached height field lets the
   inspection camera skim low wings and pass above towers without per-frame raycasts. */
window.createFlightSurface=function(T,renderer,scene,bounds,groundHeight,blocked){
  // Survey a local tile on demand so the full campus fits mobile GPU limits.
  const size=384,resolution=480,tiles=new Map();
  const structures=[],undersides=new Map(),up=new T.Vector3(0,1,0),ray=new T.Raycaster();
  for(const root of scene.children){
    if(root.userData.flightObstacle||root.name==='Historic campus exteriors'||root.name.startsWith('Exterior · ')||root.name.startsWith('Street landmarks · ')){
      root.traverse(obj=>{if(obj.isMesh){obj.layers.enable(1);structures.push(obj);}});
    }
  }
  function survey(ix,iz){
    const target=new T.WebGLRenderTarget(resolution,resolution,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const cam=new T.OrthographicCamera(-size/2,size/2,size/2,-size/2,1,385);
    cam.position.set((ix+.5)*size,256,(iz+.5)*size);
    cam.up.set(0,0,-1);cam.lookAt(cam.position.x,0,cam.position.z);cam.layers.set(1);
    const depth=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,fragmentShader:`
      void main(){
        float v=floor(gl_FragCoord.z*65535.+.5);
        gl_FragColor=vec4(floor(v/256.)/255.,mod(v,256.)/255.,0.,1.);
      }`});
    const previous=renderer.getRenderTarget(),bg=scene.background,original=scene.overrideMaterial,shadows=renderer.shadowMap.enabled;
    const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
    try{
      scene.background=null;scene.overrideMaterial=depth;renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(target);renderer.setClearColor(0xffffff,1);
      renderer.render(scene,cam);
      const buffer=new Uint8Array(resolution*resolution*4);
      renderer.readRenderTargetPixels(target,0,0,resolution,resolution,buffer);return buffer;
    }finally{
      scene.overrideMaterial=original;scene.background=bg;renderer.shadowMap.enabled=shadows;
      renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();depth.dispose();
    }
  }
  function floor(x,z){
    const ix=Math.floor(x/size),iz=Math.floor(z/size),key=ix+','+iz;
    let pixels=tiles.get(key);
    if(!pixels){
      pixels=survey(ix,iz);
      if(tiles.size>=12)tiles.delete(tiles.keys().next().value);
      tiles.set(key,pixels);
    }
    const col=Math.min(resolution-1,Math.floor((x/size-ix)*resolution));
    const row=Math.min(resolution-1,Math.floor((iz+1-z/size)*resolution));
    const k=4*(row*resolution+col),depth=pixels[k]*256+pixels[k+1];
    return Math.max(groundHeight(x,z),255-depth*(384/65535));
  }
  // Under a walkable portico or bridge, the first overhead surface also limits ascent.
  // Only probe these exceptional columns. Most moves need just the cached roof height.
  function airspace(x,z,eye){
    const roof=floor(x,z);
    // Under an overhead surface, the lower walking layer supplies the floor
    // throughout the ascent, including above the midpoint of a tall underpass.
    const ground=groundHeight(x,z,eye<roof?-Infinity:eye-1.7);
    if(eye>=roof||roof-ground<1.7||blocked(x,z))return [roof+1.15,Infinity];
    const ix=Math.floor(x*2),iz=Math.floor(z*2),key=ix+','+iz;
    if(!undersides.has(key)){
      const px=(ix+.5)/2,pz=(iz+.5)/2,base=groundHeight(px,pz,ground)+1.7;
      ray.set(new T.Vector3(px,base,pz),up);
      ray.far=Math.max(.01,roof-base+1);
      const hits=ray.intersectObjects(structures,false);
      undersides.set(key,hits.length?Math.min(roof,hits[0].point.y):roof);
    }
    return [ground+1.15,undersides.get(key)-.25];
  }
  return {floor,airspace};
};

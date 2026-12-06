/* Impostors of the project's detailed branch-and-leaf models. The elevation
   views keep their crowns visible from above without drawing every leaf. */
window.buildMainTrees=function(T,scene,trees,heightAt){
  const texture=new T.TextureLoader().load('assets/landscape/main-crowns.webp');
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const uniforms=T.UniformsUtils.merge([T.UniformsLib.fog,{crowns:{value:null}}]);uniforms.crowns.value=texture;
  const material=new T.ShaderMaterial({uniforms,fog:true,side:T.DoubleSide,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute float treeHeight;
      attribute float form;
      varying vec2 atlasUv;
      varying float shade;
      void main(){
        vec3 dir=cameraPosition-position;
        vec2 bearing=normalize(dir.xz+vec2(.0001,0.));
        float pitch=clamp(atan(dir.y,max(length(dir.xz),.01)),0.,1.55);
        float row=clamp(floor(pitch/.48869+.5),0.,3.);
        vec3 right=vec3(bearing.y,0.,-bearing.x);
        vec3 up=vec3(-bearing.x*sin(pitch),cos(pitch),-bearing.y*sin(pitch));
        vec3 p=position+((uv.x-.5)*right+(uv.y-.5)*up)*treeHeight*1.30;
        atlasUv=(vec2(floor(form),3.-row)+mix(vec2(.003),vec2(.997),uv))/vec2(8.,4.);
        shade=.82+fract(form)*.26;
        vec4 mvPosition=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D crowns;
      varying vec2 atlasUv;
      varying float shade;
      #include <fog_pars_fragment>
      void main(){
        vec4 texel=texture2D(crowns,atlasUv);if(texel.a<.35)discard;
        gl_FragColor=vec4(texel.rgb*shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  const chunks=new Map(),trunks=new Map(),width=160;
  for(const [x,z,h] of trees){
      if(window.roadContainsTrunk(x,z))continue;
    const cx=Math.floor(x/width),cz=Math.floor(z/width),key=cx+','+cz;
    if(!chunks.has(key))chunks.set(key,{cx,cz,pos:[],uv:[],height:[],form:[],indices:[]});
    const b=chunks.get(key),i=b.height.length,base=heightAt(x,z);
    const seed=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      b.pos.push(x,base+h*.5,z);b.uv.push(u,v);b.height.push(h);b.form.push(seed*8);
    }
    b.indices.push(i,i+1,i+2,i,i+2,i+3);
    const cell=Math.floor(x/8)+','+Math.floor(z/8);
    if(!trunks.has(cell))trunks.set(cell,[]);
    trunks.get(cell).push([x,z,Math.min(.52,Math.max(.1,h*.012))+.22]);
  }
  const tiles=[];
  for(const c of chunks.values()){
    const geo=new T.BufferGeometry();
    for(const [key,values,size] of [['position',c.pos,3],['uv',c.uv,2],['treeHeight',c.height,1],['form',c.form,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(values,size));
    geo.setIndex(c.indices);geo.computeBoundingSphere();geo.boundingSphere.radius+=40;
    const mesh=new T.Mesh(geo,material);mesh.name='Campus canopy';scene.add(mesh);
    tiles.push({mesh,x:(c.cx+.5)*width,z:(c.cz+.5)*width});
  }
  return {
    update(camera){
      const range=(scene.fog.far+width)**2;
      for(const tile of tiles)tile.mesh.visible=(camera.position.x-tile.x)**2+(camera.position.z-tile.z)**2<range;
    },
    blocks(x,z){
      const ix=Math.floor(x/8),iz=Math.floor(z/8);
      for(let j=iz-1;j<=iz+1;j++)for(let i=ix-1;i<=ix+1;i++)
        for(const [a,b,r] of trunks.get(i+','+j)||[])if((a-x)**2+(b-z)**2<r*r)return true;
      return false;
    }
  };
};

/* Browser-local material library. The two reflection maps were baked in this
   campus scene: directions line up across adjacent panes as the player turns. */
(() => {
  const textures=new Map();
  function texture(T,file,linear=false,repeat=true){
    if(textures.has(file))return textures.get(file);
    const tex=new T.TextureLoader().load('assets/materials/'+file+'.webp');
    if(!linear)tex.colorSpace=T.SRGBColorSpace;
    if(repeat){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;}
    else tex.wrapS=T.RepeatWrapping;
    textures.set(file,tex);return tex;
  }
  const finishes={
    russet:['brick_wall_09',0xf7c6b3,.36],warm:['brick_wall_09',0xf4dfbe,.28],
    buff:['yellow_brick',0xf6e4c6,.27],stone:['large_sandstone_blocks_01',0xf1ddc2,.41],
    precast:['concrete_panels',0xece9e1,.24]
  };
  function masonry(T,key){
    if(!finishes[key])return null;
    const [file,color,strength]=finishes[key];
    const colorMap=texture(T,file+'-color'),normalMap=texture(T,file+'-normal',true);
    if(['buff','russet','warm'].includes(key)){
      colorMap.repeat.set(1.55,1.20);normalMap.repeat.copy(colorMap.repeat);
    }
    return new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.94,
      map:colorMap,normalMap,normalScale:new T.Vector2(strength,strength)});
  }
  function glaze(T,mat){
    const hill=texture(T,'campus-hill',false,false),avenue=texture(T,'university-avenue',false,false);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.hillView={value:hill};shader.uniforms.avenueView={value:avenue};
      shader.vertexShader=shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float siteStreet;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 sitePoint=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            sitePoint=instanceMatrix*sitePoint;
          #endif
          siteStreet=smoothstep(64.,161.,(modelMatrix*sitePoint).z);`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nvarying float siteStreet; uniform sampler2D hillView; uniform sampler2D avenueView;')
        .replace('#include <opaque_fragment>',`
          vec3 sight=normalize(vViewPosition);
          vec3 bounce=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
          vec2 bearing=vec2(atan(bounce.z,bounce.x)*0.15915494+.5,asin(clamp(bounce.y,-1.,1.))*.31830989+.5);
          vec3 campusLight=mix(texture2D(hillView,bearing).rgb,texture2D(avenueView,bearing).rgb,siteStreet);
          float clearPane=smoothstep(-.015,.055,diffuseColor.g-diffuseColor.r);
          float fresnel=pow(1.-max(0.,dot(sight,normal)),2.7);
          outgoingLight=mix(outgoingLight,campusLight*vec3(.72,.82,.87),clearPane*(.28+.36*fresnel));
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey=()=> 'campus-window-reflection-v1';
    return mat;
  }
  function groundShade(T,material,bounds){
    const image=texture(T,'ground-occlusion',true,false);
    image.wrapS=T.ClampToEdgeWrapping;
    const [left,top,right,bottom]=bounds;
    const prior=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{
      prior.call(material,shader);
      shader.uniforms.campusOcclusion={value:image};
      shader.uniforms.campusBounds={value:new T.Vector4(left,bottom,1/(right-left),1/(top-bottom))};
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 occlusionUV; uniform vec4 campusBounds;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nocclusionUV=(position.xz-campusBounds.xy)*campusBounds.zw;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 occlusionUV; uniform sampler2D campusOcclusion;')
        .replace('#include <aomap_fragment>','#include <aomap_fragment>\nvec2 edge=min(occlusionUV,1.-occlusionUV); float edgeBlend=smoothstep(0.,.011,min(edge.x,edge.y)); reflectedLight.indirectDiffuse *= mix(1.,texture2D(campusOcclusion,occlusionUV).r,edgeBlend);');
    };
  }
  window.CampusMaterials={masonry,glaze,groundShade};
})();

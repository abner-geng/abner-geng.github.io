/* Upper Vilas office elevations and the lower University Avenue entry screen.
   Local east/south axes follow the orthophoto and the fitted main roof.
   UW campus map photograph 485 and FP&M's 1975 Chadbourne view show the
   narrow upper lights, splayed concrete band and deeply recessed lower bays. */
(() => {
  const angle=.0182,cs=Math.cos(angle),sn=Math.sin(angle);
  const mainNorth=25.35,mainWest=5.02;
  function local(x,z){
    const dx=x-293,dz=z-206;
    return [cs*dx+sn*dz,-sn*dx+cs*dz];
  }

  window.vilasStreetElevation=function(triangle){
    const points=triangle.map(([x,,z])=>local(x,z));
    // Only replace walls of the main office slab. The adjoining stair cores,
    // light court and the roof plant each retain their measured wall geometry.
    const top=Math.max(...triangle.map(p=>p[1]));
    if(Math.abs(top-37.6)>.08)return false;
    return points.every(([u,v])=>Math.abs(v-mainNorth)<.13&&u>=4.8&&u<=67.6)||
      points.every(([u,v])=>Math.abs(u-mainWest)<.18&&v>=25.2&&v<=68.3);
  };

  window.buildVilasFrontage=function(T,scene){
    const facade=new T.Group();
    facade.name='Vilas Hall · University and Park elevations';
    facade.userData.flightObstacle=true;
    const colors={aggregate:0xb6a489,head:0xb5a88e,coping:0x827366,
      reveal:0x776957,frame:0xd0d1c9,frameDark:0x444b4b,glass:0x25404a,
      upperGlass:0x28363b,lobbyGlass:0x3a4542,seal:0x524a40,handle:0xadada2};
    const positions=new Map();
    function quad(k,a,b,c,d){
      if(!positions.has(k))positions.set(k,[]);
      const out=positions.get(k);
      for(const pt of [a,b,c,a,c,d])out.push(...pt);
    }
    // u runs along the elevation, d is the setback behind its upper face.
    function elevation(west,base,sign=1){
      const point=(u,y,d)=>west?[base+sign*d,y,u]:[u,y,base+sign*d];
      function segment(key,a,b,y0,y1,front0,front1,back){
        const A=point(a,y0,front0),B=point(b,y0,front0),C=point(b,y1,front1),D=point(a,y1,front1);
        const E=point(a,y0,back),F=point(b,y0,back),G=point(b,y1,back),H=point(a,y1,back);
        quad(key,A,B,C,D);quad(key,B,F,G,C);quad(key,E,A,D,H);quad(key,D,C,G,H);quad(key,E,F,B,A);quad(key,F,E,H,G);
      }
      function box(key,a,b,y0,y1,front,back){
        segment(key,a,b,y0,y1,front,front,back);
      }
      return {box,segment};
    }
    const north=elevation(false,mainNorth),west=elevation(true,mainWest);
    function lowerGlazing(e,left,right,depth,paneCount){
      // Extruded aluminum mullions divide the broad two-storey lights;
      // the horizontal meeting rails continue across the full glazed bay.
      e.box('glass',left,right,24.90,31.78,depth,depth+.17);
      for(let i=0;i<=paneCount;i++){
        const u=left+(right-left)*i/paneCount;
        e.box('frame',u-.068,u+.068,24.84,31.84,depth-.18,depth+.02);
      }
      for(const y of [24.90,25.75,27.64,30.05,31.78])
        e.box('frame',left,right,y-.065,y+.065,depth-.16,depth+.02);
    }
    function offices(e,a,b,upperLights,wideBays,inset){
      const end=b-a,step=end/upperLights,glassDepth=.19;
      e.box('coping',a,b,37.45,37.64,-.22,.52);
      e.box('head',a,b,36.64,37.45,-.12,.56);
      e.box('head',a,b,33.73,34.02,-.10,.56);
      e.box('aggregate',a,b,34.02,36.64,.36,.53);
      for(let i=0;i<upperLights;i++){
        const u=a+step*(i+.5),w=Math.min(.74,step*.51);
        const left=u-w/2,right=u+w/2;
        // Each light has a recess with real jambs, a contrasting frame and sill.
        e.box('aggregate',a+step*i,left,34.02,36.64,0,.44);
        e.box('aggregate',right,a+step*(i+1),34.02,36.64,0,.44);
        e.box('head',left-.045,right+.045,34.02,34.26,-.04,.44);
        e.box('head',left-.045,right+.045,36.35,36.64,0,.44);
        e.box('frame',left,right,34.26,36.35,glassDepth,.37);
        e.box('upperGlass',left+.045,right-.045,34.33,36.29,glassDepth-.014,glassDepth);
      }
      // The heavy lower fascia tapers back towards the double-height windows.
      e.box('coping',a,b,33.48,33.73,-.32,.60);
      e.segment('aggregate',a,b,32.29,33.48,.28,-.26,inset+.22);
      e.box('reveal',a,b,32.09,32.29,.29,inset+.22);
      e.box('aggregate',a,b,31.76,32.09,inset-.14,inset+.2);
      e.box('aggregate',a,b,24.1,24.90,inset-.19,inset+.22);
      const spacing=end/wideBays;
      for(let j=0;j<wideBays;j++){
        const l=a+j*spacing,r=l+spacing,pier=Math.min(.39,spacing*.065);
        e.box('aggregate',l,l+pier,24.1,32.1,inset-.25,inset+.25);
        e.box('aggregate',r-pier,r,24.1,32.1,inset-.25,inset+.25);
        lowerGlazing(e,l+pier,r-pier,inset,Math.max(4,Math.round((spacing-2*pier)/.79)));
      }
      e.box('aggregate',a,a+.18,24.10,32.28,.26,inset+.22);
      e.box('aggregate',b-.18,b,24.10,32.28,.26,inset+.22);
    }
    offices(north,mainWest,21.22,11,2,1.28);
    offices(north,32.79,54.72,15,3,1.28);
    offices(north,61.38,67.45,4,1,1.28);
    // The west canopy returns from University Avenue and the broad lights
    // recede farther behind it in the 1975 Chadbourne photograph.
    offices(west,mainNorth+.02,68.16,27,5,2.35);

    // The north entry is recessed at the west end of a bank of fixed glazing.
    // The 2026 courtyard photograph shows this separation after mural removal.
    const entry=elevation(false,18.08),recessLeft=35.12,left=38.30,right=49.28,threshold=14.87;
    entry.box('seal',left,right,threshold,20.55,.14,.27);
    entry.box('head',recessLeft-.08,right+.09,20.23,20.56,-.23,.22);
    const pitch=(right-left)/10;
    for(let i=0;i<10;i++){
      const a=left+pitch*i,b=a+pitch;
      entry.box('lobbyGlass',a+.035,b-.035,threshold+.09,20.19,.065,.13);
      entry.box('frame',a-.047,a+.047,threshold,20.23,-.08,.11);
    }
    entry.box('frame',right-.047,right+.047,threshold,20.23,-.08,.11);
    for(const y of [threshold+.10,16.56,18.12,20.17])
      entry.box('frame',left,right,y-.044,y+.044,-.07,.09);
    entry.box('reveal',recessLeft,recessLeft+.11,threshold,20.25,0,.96);
    entry.box('reveal',left-.11,left,threshold,20.25,0,.96);
    entry.box('reveal',recessLeft,left,20.18,20.28,0,.96);
    entry.box('reveal',recessLeft,left,threshold,20.23,.905,.94);

    function glazedDoor(e,u,y,width,leaves,d){
      const l=u-width/2,r=u+width/2,top=y+2.43;
      e.box('seal',l-.10,r+.10,y,top+.39,d+.04,d+.09);
      for(const jamb of [l,r])e.box('frame',jamb-.052,jamb+.052,y,top+.40,d-.12,d+.05);
      e.box('frame',l,r,top+.32,top+.40,d-.10,d+.04);
      e.box('lobbyGlass',l+.05,r-.05,top+.025,top+.32,d,d+.035);
      e.box('frame',l,r,top-.055,top+.025,d-.095,d+.03);
      for(let i=0;i<leaves;i++){
        const a=l+i*width/leaves,b=a+width/leaves;
        e.box('frameDark',a+.035,b-.035,y+.024,top-.045,d-.045,d+.021);
        e.box('lobbyGlass',a+.105,b-.105,y+.18,top-.12,d-.058,d-.044);
        const pull=leaves===2&&i===1?a+.19:b-.19;
        e.box('handle',pull-.024,pull+.024,y+.83,y+1.27,d-.16,d-.124);
        for(const h of [y+.85,y+1.25])
          e.box('handle',pull-.024,pull+.024,h-.017,h+.017,d-.14,d-.05);
      }
      e.box('frameDark',l,r,y+.008,y+.030,d-.16,d+.06);
    }
    glazedDoor(entry,(recessLeft+left)/2,threshold,2.11,2,.84);
    // Additional exterior doors use OSM entrance nodes 13915263391 and
    // 13915268401, their actual approach directions and sampled sill heights.
    glazedDoor(elevation(true,70.205,-1),2.923,13.97,1.13,1,-.085);
    glazedDoor(elevation(false,3.767),96.355,14.70,1.19,1,-.085);

    // North edge of the raised plaza. The gap between runs is the full
    // stair mouth; the stair flights supply their own sloped handrails.
    const guard=elevation(false,18.01);
    for(const [a,b] of [[27.90,51.40],[54.50,68.68]]){
      const spans=Math.ceil((b-a)/1.80);
      for(let i=0;i<=spans;i++){
        const u=a+(b-a)*i/spans;
        guard.box('frame',u-.021,u+.021,20.79,21.82,.085,.127);
      }
      guard.box('frame',a-.021,b+.021,21.78,21.83,.076,.136);
      guard.box('frame',a,b,21.25,21.28,.086,.126);
    }

    const grain=new T.TextureLoader().load('assets/survey-walls/wall-grain.webp');
    for(const [key,coords] of positions){
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      geom.computeVertexNormals();
      const isGlass=/glass/i.test(key);
      const mat=new T.MeshStandardMaterial({color:colors[key],side:T.DoubleSide,roughness:isGlass?.31:.88,
        metalness:isGlass?.15:key==='frame'||key==='handle'?.24:0});
      if(key==='aggregate'||key==='head'||key==='reveal'){
        mat.onBeforeCompile=shader=>{
          shader.uniforms.stoneGrain={value:grain};
          shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 facadePoint;')
            .replace('#include <begin_vertex>','#include <begin_vertex>\nfacadePoint=position;');
          shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D stoneGrain; varying vec3 facadePoint;')
            .replace('#include <color_fragment>',`#include <color_fragment>
              vec3 n=normalize(cross(dFdx(facadePoint),dFdy(facadePoint)));
              vec2 uv=abs(n.y)>.7?facadePoint.xz:vec2(dot(facadePoint.xz,vec2(-n.z,n.x)),facadePoint.y);
              vec2 tile=fract(uv*vec2(.48,.36));
              float fleck=texture2D(stoneGrain,vec2((2.009+.982*tile.x)/4.,.009+.982*tile.y)).r;
              diffuseColor.rgb*=.79+.43*fleck;`);
        };
        mat.customProgramCacheKey=()=> 'vilas-exposed-aggregate';
      }else if(key==='frame'){
        // The brushed aluminum picks up sky light even under the overhang.
        // Keep its glint separate from the near-black gaskets and glazing.
        mat.roughness=.54;
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(normal)),viewMatrix);
            float skylight=smoothstep(-.3,.55,dir.y);
            outgoingLight=mix(outgoingLight,vec3(.38,.40,.395)*(.72+.28*skylight),.46);
            #include <opaque_fragment>`);
        };
        mat.customProgramCacheKey=()=> 'vilas-brushed-aluminum';
      }else if(isGlass){
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(normal)),viewMatrix);
            float sky=smoothstep(-.12,.37,reflected.y);
            float edge=pow(1.-abs(dot(normalize(vViewPosition),normalize(normal))),2.);
            vec3 ambientGlass=mix(vec3(.032,.040,.038),vec3(.110,.158,.195),sky);
            outgoingLight=mix(outgoingLight,ambientGlass,.24+.26*edge);
            #include <opaque_fragment>`);
        };
        mat.customProgramCacheKey=()=> 'vilas-view-dependent-glazing';
      }
      const mesh=new T.Mesh(geom,mat);mesh.receiveShadow=true;
      mesh.castShadow=!isGlass;facade.add(mesh);
    }
    facade.position.set(293,0,206);facade.rotation.y=-angle;
    scene.add(facade);
  };
})();

(() => {
  const excludedStems=new Set(ROAD_MAP.excludedStems.map(([x,z])=>x+','+z));
  window.roadContainsTrunk=(x,z)=>excludedStems.has(x+','+z);
  const css={land:'#e8ead8',lawn:'#d3dfc1',shade:'#becdad',building:'#c7c5b0',edge:'#b1b2a0',road:'#f6f2e5',roadEdge:'#c5c6ae',trail:'#ae5635',ink:'#344d39'};
  const roadTypes=new Set(['primary','primary_link','secondary','secondary_link','motorway','motorway_link','trunk','trunk_link','tertiary_link','tertiary','residential','unclassified','service','living_street']);
  window.createWalkMap=function(data,heightAt,surface) {
    let route=null,viewport=null,transform=null;
    const pinPoints=data.pins.map(place=>({place,point:place.lookAt||place.point}));
    function drawRoute(g,scale){
      if(!route)return;
      g.save();g.lineCap='round';g.lineJoin='round';
      g.lineWidth=5/scale;g.strokeStyle='#fff9e5';g.stroke(route);
      g.lineWidth=2.8/scale;g.strokeStyle='#ae5635';g.stroke(route);g.restore();
    }
    const [left,top,right,bottom]=data.bounds;
    function line(points,closed=false){const a=new Path2D();for(let i=0;i<points.length;i++){const [x,z]=points[i];i?a.lineTo(x,z):a.moveTo(x,z);} if(closed)a.closePath();return a;}
    const footprints=new Path2D();
    for(const b of data.buildings){footprints.addPath(line(b.ring,true));for(const hole of b.holes||[])footprints.addPath(line(hole,true));}
    const lawn=new Path2D();
    (data.areas||[]).filter(a=>['grass','meadow','garden','park','recreation_ground','forest','wood'].includes(a.kind)).forEach(a=>lawn.addPath(line(a.ring,true)));
    const water=new Path2D(),campus=new Path2D();
    for(const a of data.areas||[])if(a.kind==='water'||a.kind==='lake'){
      water.addPath(line(a.ring,true));for(const h of a.holes||[])water.addPath(line(h,true));
    }
    for(const a of data.boundary||[]){campus.addPath(line(a.ring,true));for(const h of a.holes||[])campus.addPath(line(h,true));}
    function polygonPath(polys){
      const path=new Path2D();
      for(const polygon of polys)for(const ring of polygon)path.addPath(line(ring,true));
      return path;
    }
    const roads=polygonPath(ROAD_MAP.streets),cycleTracks=polygonPath(ROAD_MAP.cycles),trails=new Path2D();
    const bridges=MAIN_GROUND.bridges.filter(p=>roadTypes.has(p.kind)).map(p=>({path:line(p.points),width:p.width}));
    for(const p of data.paths)if(!roadTypes.has(p.kind)&&p.id!==316623614&&p.id!==451481370)trails.addPath(line(p.points));
    const mallPaving=[];
    for(const [kind,color] of [['walk','#f4e8d4'],['road','#cebaa8']]){
      const polygons=MAIN_GROUND.stateStreet[kind].map(p=>[p.ring,...p.holes]);
      mallPaving.push({area:polygonPath(polygons),color,fillRule:'evenodd'});
    }
    for(const [layer,color] of Object.entries({mall_axis:'#ceaa93',mall_edge:'#d9c8b2',mall_walk:'#f4e8d4',mall_cross:'#e8d7bc',mall_ecm:'#d6bca8'})){
      const indices=surface.faces[layer],positions=surface.positions;
      if(!indices)continue;
      const area=new Path2D();
      for(let i=0;i<indices.length;i+=3){
        for(let j=0;j<3;j++){
          const k=indices[i+j]*3;
          if(j===0)area.moveTo(positions[k],positions[k+2]);else area.lineTo(positions[k],positions[k+2]);
        }
        area.closePath();
      }
      mallPaving.push({area,color});
    }
    const contours=new Path2D(),interval=5,step=28;
    // Marching squares sampled from the same height field used in the 3D view.
    for(let z=top;z<bottom;z+=step)for(let x=left;x<right;x+=step){
      const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      const heights=corners.map(p=>heightAt(...p));
      const min=Math.min(...heights),max=Math.max(...heights);
      for(let level=Math.ceil(min/interval)*interval;level<max;level+=interval){
        const hits=[];
        for(let i=0;i<4;i++){const j=(i+1)%4;if((heights[i]<level)===(heights[j]<level))continue;
          const u=(level-heights[i])/(heights[j]-heights[i]);
          hits.push(corners[i].map((v,k)=>v+u*(corners[j][k]-v)));
        }
        for(let i=1;i<hits.length;i+=2){contours.moveTo(...hits[i-1]);contours.lineTo(...hits[i]);}
      }
    }
    const cache=new WeakMap();
    function drawGround(g,scale,large){
      g.fillStyle='#e3e6d0';g.fill(campus,'evenodd');
      g.fillStyle=css.lawn;g.fill(lawn);
      g.fillStyle='#b0cdd0';g.fill(water,'evenodd');
      if(large){
        g.save();g.strokeStyle='#70886f';g.lineWidth=.9/scale;g.setLineDash([5/scale,3/scale]);g.stroke(campus);g.restore();
      }
      g.strokeStyle='#aeba9c';g.lineWidth=.5/scale;g.globalAlpha=.65;g.stroke(contours);g.globalAlpha=1;
      g.lineCap='round';g.lineJoin='round';
      g.lineWidth=large?1.7:1.6;g.strokeStyle='#fffbef';g.stroke(trails);
      g.fillStyle=css.road;g.fill(roads,'evenodd');g.strokeStyle=css.roadEdge;g.lineWidth=.45;g.stroke(roads);
      g.fillStyle='#cbd4c0';g.fill(cycleTracks,'evenodd');
      for(const bridge of bridges){g.lineWidth=bridge.width;g.strokeStyle=css.road;g.stroke(bridge.path);}
      for(const {area,color,fillRule} of mallPaving){g.fillStyle=color;g.fill(area,fillRule||'nonzero');}
      g.fillStyle=large?css.building:'#abae97';g.fill(footprints,'evenodd');g.lineWidth=large?.38/scale:.75/scale;g.strokeStyle='#919780';g.stroke(footprints);
    }
    function basemap(canvas,cx,cz,width,height,scale,dpr,large){
      const key=[width,height,cx,cz,scale,dpr].join('/'),stored=cache.get(canvas);
      if(stored?.key===key)return stored.image;
      const image=document.createElement('canvas');
      image.width=Math.ceil(width*dpr);image.height=Math.ceil(height*dpr);
      const g=image.getContext('2d');g.scale(dpr,dpr);
      g.fillStyle=css.land;g.fillRect(0,0,width,height);
      g.translate(width/2,height/2);g.scale(scale,scale);g.translate(-cx,-cz);
      g.beginPath();g.rect(left,top,right-left,bottom-top);g.clip();
      drawGround(g,scale,large);cache.set(canvas,{key,image});return image;
    }
    function marker(g,x,y,size,found){
      g.beginPath();g.arc(x,y,size,0,Math.PI*2);
      g.fillStyle=found?'#507556':'#fff9e2';g.fill();g.lineWidth=1.25;g.strokeStyle='#805e43';g.stroke();
    }
    function arrow(g,r){
      g.beginPath();g.moveTo(0,-r);g.lineTo(r*.72,r*.75);g.lineTo(0,r*.44);g.lineTo(-r*.72,r*.75);g.closePath();
      g.fillStyle='#195b49';g.fill();g.lineWidth=1.7;g.strokeStyle='#fffcdf';g.stroke();
    }
    function radar(g,canvas,w,h,d,player,found){
      const radius=Math.min(w,h)/2, rim=Math.max(10,radius*.155),inside=radius-rim,scale=inside/67;
      // A larger cached north-up patch allows a continuous rotation and exact player centering.
      const cx=Math.round(player.x/24)*24,cz=Math.round(player.z/24)*24,side=Math.ceil(2*(inside+scale*18+2));
      const base=basemap(canvas,cx,cz,side,side,scale,d,false);
      g.translate(w/2,h/2);
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.fillStyle='#24392f';g.fill();
      g.save();g.beginPath();g.arc(0,0,inside,0,2*Math.PI);g.clip();
      g.save();g.rotate(-player.heading);g.drawImage(base,(cx-player.x)*scale-side/2,(cz-player.z)*scale-side/2,side,side);
      g.save();g.scale(scale,scale);g.translate(-player.x,-player.z);drawRoute(g,scale);g.restore();
      for(const {place,point} of pinPoints){
        const x=(point[0]-player.x)*scale,y=(point[1]-player.z)*scale;
        if(x*x+y*y<inside*inside)marker(g,x,y,2.7,found.has(data.visitIdByBuilding.get(place.buildingId)));
      }
      g.restore();
      const cone=g.createRadialGradient(0,0,1,0,0,inside*.86);cone.addColorStop(0,'#1b69575c');cone.addColorStop(1,'#387c5700');
      g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,inside*.86,-2.1,-1.04);g.closePath();g.fill();arrow(g,8);
      g.restore();
      g.lineWidth=.8;g.strokeStyle='#f8f4db9a';g.beginPath();g.arc(0,0,inside+.2,0,Math.PI*2);g.stroke();
      g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.round(rim*.82)+'px system-ui';
      const r=inside+rim/2;
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12-player.heading,dx=Math.sin(a),dy=-Math.cos(a);
        if(i%6===0){
          g.fillStyle=i===0?'#ffbe83':'#e6e9d8';g.fillText(['N','E','S','W'][i/6],dx*r,dy*r+.5);
        }else{
          g.strokeStyle='#bdc7af';g.beginPath();g.moveTo(dx*(inside+2),dy*(inside+2));g.lineTo(dx*(inside+(i%3===0?5:3.5)),dy*(inside+(i%3===0?5:3.5)));g.stroke();
        }
      }
    }
    function overview(g,canvas,w,h,d,player,labels,found,selected){
      const padding=Math.min(28,w*.06);
      const base=Math.min((w-2*padding)/(right-left),(h-2*padding)/(bottom-top));
      if(!viewport)viewport={cx:player.x,cz:player.z,zoom:3};
      const scale=base*viewport.zoom;
      function clampAxis(v,min,max,half){return half*2>=max-min?(min+max)/2:Math.max(min+half,Math.min(max-half,v));}
      const cx=viewport.cx=clampAxis(viewport.cx,left,right,w/(2*scale));
      const cz=viewport.cz=clampAxis(viewport.cz,top,bottom,h/(2*scale));
      transform={cx,cz,scale,w,h};
      const px=x=>(x-cx)*scale+w/2,pz=z=>(z-cz)*scale+h/2;
      g.drawImage(basemap(canvas,cx,cz,w,h,scale,d,true),0,0,w,h);
      g.save();g.translate(w/2,h/2);g.scale(scale,scale);g.translate(-cx,-cz);drawRoute(g,scale);g.restore();
      const shown=[];
      function label(name,x,y,priority=false){
        const font=priority?'bold 12px system-ui':'11px system-ui';g.font=font;
        const width=g.measureText(name).width;
        const start=Math.max(3,Math.min(w-width-4,x+6));
        const baseline=Math.max(13,Math.min(h-7,y-6));
        const box=[start-3,baseline-12,start+width+3,baseline+3];
        if(!priority&&shown.some(a=>a[0]<box[2]&&a[2]>box[0]&&a[1]<box[3]&&a[3]>box[1]))return;
        shown.push(box);g.lineWidth=3.5;g.strokeStyle='#faf9eb';g.strokeText(name,start,baseline);
        g.fillStyle=priority?'#9a4328':css.ink;g.fillText(name,start,baseline);
      }
      for(const {place,point} of pinPoints){
        if(selected&&(selected===place||selected.buildingId&&selected.buildingId===place.buildingId))continue;
        const x=px(point[0]),y=pz(point[1]);if(x<0||x>w||y<0||y>h)continue;
        marker(g,x,y,3.2,found.has(data.visitIdByBuilding.get(place.buildingId)));if(labels)label(place.name,x,y);
      }
      if(selected){
        const point=selected.lookAt||selected.point,x=px(point[0]),y=pz(point[1]);
        if(x>=0&&x<=w&&y>=0&&y<=h){
          g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle='#ac5532';g.fill();label(selected.name,x,y,true);
        }
      }
      g.save();g.translate(px(player.x),pz(player.z));g.rotate(player.heading);arrow(g,10);g.restore();
      const meters=[5,10,25,50,100,250,500].filter(n=>n*scale<=w*.2).pop()||5,bar=meters*scale;g.fillStyle='#56654d';g.fillRect(11,h-13,bar,1.5);g.fillRect(11,h-16,1.5,4);g.fillRect(11+bar,h-16,1.5,4);
      g.font='11px sans-serif';g.fillText(meters+' m',11,h-20);g.font='bold 12px sans-serif';g.fillText('N',w-24,24);
      g.beginPath();g.moveTo(w-20,28);g.lineTo(w-23,37);g.lineTo(w-17,37);g.fill();
    }
    function paint(canvas,player,large,labels,found,selected){
      const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
      if(!w||!h)return;
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
      if(large)overview(g,canvas,w,h,d,player,labels,found,selected);else radar(g,canvas,w,h,d,player,found);
    }
    paint.route=points=>{route=points?.length>1?line(points):null;};
    paint.center=(x,z,zoom=viewport?.zoom||3)=>{viewport={cx:x,cz:z,zoom};};
    paint.pan=(dx,dy)=>{if(transform){viewport.cx-=dx/transform.scale;viewport.cz-=dy/transform.scale;}};
    paint.zoom=(factor,x=transform.w/2,y=transform.h/2)=>{
      const next=Math.max(1,Math.min(24,viewport.zoom*factor)),ratio=1-viewport.zoom/next;
      viewport.cx+=(x-transform.w/2)*ratio/transform.scale;
      viewport.cz+=(y-transform.h/2)*ratio/transform.scale;viewport.zoom=next;
    };
    paint.pick=(x,y)=>{
      let best=12,place=null;
      for(const pin of pinPoints){
        const [px,pz]=pin.point;
        const d=Math.hypot((px-transform.cx)*transform.scale+transform.w/2-x,(pz-transform.cz)*transform.scale+transform.h/2-y);
        if(d<best){best=d;place=pin.place;}
      }
      return place;
    };
    return paint;
  };
})();

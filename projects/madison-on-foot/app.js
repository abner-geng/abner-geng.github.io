(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const load=$('loading');
  const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const key='madison-on-foot/exterior-v1';
  function saved(){
    try{return JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{return {};}
  }
  const prefs=saved();
  try{start();}catch(error){
    console.error(error);load.hidden=false;
    load.textContent='3D 场景未能加载。请用支持 WebGL 的 Safari、Chrome 或 Edge 打开，并启用硬件加速。';
  }
  function start(){
    const detail=window.CAMPUS,main=window.academicCampus(window.MAIN_CAMPUS);
    const world=window.createWalkWorld(detail,main),data=window.createCampusAtlas(detail,main);
    const {camera,heightAt,blocked}=world;
    const canvas=$('world'), panel=$('panel'), body=$('panel-body');
    const visited=new Set((Array.isArray(prefs.visited)?prefs.visited:[]).filter(id=>data.journal.some(l=>l.id===id)));
    let labels=prefs.labels===true;
    function save(){try{localStorage.setItem(key,JSON.stringify({visited:[...visited],labels}));}catch{/* Private sessions still track visits in memory. */}}
    const player={x:0,z:0,heading:0,pitch:0};
    let navigation=null,router=null;
    function clearRoute(){navigation=null;paintMap.route(null);dirty=true;}
    function navigate(place){
      const start=[player.x,player.z],end=data.entry(place,blocked);
      if(!end)return false;
      router??=window.createWalkingRouter(data.paths,data.bounds,blocked);
      const points=router(start,end);
      if(!points?.length)return false;
      let length=0;
      const segments=[];
      for(let i=1;i<points.length;i++){
        const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,d=Math.hypot(dx,dz);
        if(!d)continue;
        segments.push({x,z,dx,dz,d,before:length});length+=d;
      }
      navigation={place,points,segments,length,end};paintMap.route(points);dirty=true;return true;
    }
    // Descriptions accompany the four visits; names and positions come from the route data.
    const descriptions={'South Hall':'Bascom Mall 南侧的教学楼','Bascom Hall':'Lincoln Terrace 与山顶柱廊','Birge Hall':'从山顶走向物理楼的途中','Chamberlin Hall':'University Avenue 上的物理楼'};
    const keys=new Set(), held={x:0,y:0};
    let drag=null,touchPad=null,dirty=true,eye=0,bob=0,panelMode='',lastUI=0,lastRender=0,toastTimer=0,moved=false;
    const paintMap=window.createWalkMap(data,heightAt,world.surface);
    let mapPlace=null,arrival=null;
    const flightCeiling=heightAt(...data.spawn.point)+100;
    let flying=false,falling=false,onRoof=false,fallSpeed=0,lastSpace=-Infinity,spaceHeld=false;
    const liftTouches=new Map();
    function setMode(active){
      flying=active;falling=false;onRoof=false;fallSpeed=0;dirty=true;moved=false;lastSpace=-Infinity;liftTouches.clear();
      $('field').classList.toggle('flying',active);
      $('speed-tip').textContent=active?'加速':'快走';
      $('flight-tip').textContent=active?'空格升 · Ctrl 降 · 双击空格落地':'双击空格起飞';
    }
    function toggleFlight(){
      if(flying){
        setMode(false);falling=true;bob=0;
        player.pitch=Math.max(-1.15,Math.min(1.15,player.pitch));
        $('flight-tip').textContent='下落中 · 双击空格恢复飞行';
      }else{
        setMode(true);notify('已起飞');
      }
      cameraUI();
    }
    function resetPosition(){
      clearRoute();arrival=null;
      const [x,z]=data.spawn.point,[tx,tz]=data.spawn.lookAt;
      Object.assign(player,{x,z,heading:Math.atan2(tx-x,-(tz-z)),pitch:Math.atan2(heightAt(tx,tz)+6-heightAt(x,z)-1.7,Math.hypot(tz-z,tx-x))});
      setMode(false);eye=heightAt(x,z)+1.7;bob=0;dirty=true;moved=false;
    }
    function enterStateStreet(){
      clearRoute();arrival=null;
      setMode(false);
      Object.assign(player,{x:336.3,z:5,heading:155*Math.PI/180,pitch:-.065});
      eye=heightAt(player.x,player.z)+1.7;bob=0;
    }
    function goToPlace(place){
      const point=data.entry(place,blocked);
      if(!point){notify('附近没有找到可落脚的步道');return false;}
      clearKeys();clearRoute();setMode(false);
      const [x,z]=point,[tx,tz]=place.view?.[1]||place.lookAt||point;
      arrival={name:place.name,x,z,onHillWalk:detail.landmarks.some(mark=>mark.id===place.id)};
      Object.assign(player,{x,z,heading:Math.atan2(tx-x,-(tz-z)),pitch:place.view?.[2]??place.pitch??.07});
      eye=heightAt(x,z)+1.7;bob=0;dirty=true;updateVisits();
      return true;
    }
    function enterLinkedPlace(){
      if(location.hash==='#state-street'){clearKeys();enterStateStreet();return;}
      if(!location.hash.startsWith('#place='))return;
      const name=new URLSearchParams(location.hash.slice(1)).get('place');
      const place=data.destinations.find(p=>p.name.toLowerCase()===name?.toLowerCase());
      if(place)goToPlace(place);
    }
    resetPosition();enterLinkedPlace();window.addEventListener('hashchange',enterLinkedPlace);
    const tags=data.pins.map(l=>{const el=document.createElement('span');el.className='world-label';el.textContent=l.name;el.hidden=true;$('tags').append(el);return {l,el};});
    function notify(message){
      $('toast').innerHTML=svg('check')+'<span></span>';$('toast').lastChild.textContent=message;$('toast').classList.add('show');
      clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2700);
    }
    function updateVisits(){
      if(flying||falling||onRoof)return;
      const arrivals=[];
      for(const l of data.nearbyVisits(player.x,player.z,visited)){
        visited.add(l.id);arrivals.push(l.name);
      }
      if(arrivals.length){save();notify(labels?'发现地标 · '+arrivals.join('、'):'发现新地标，已记入手记');}
      $('count').textContent=visited.size+'/'+data.journal.length;
    }
    function controlsHTML(){
      return '<p class="sub">电脑用 WASD 或上下键步行，左右键转向，拖动画面环顾。双击空格切换飞行，飞行时按住空格上升、Ctrl 下降，松开悬停。按住 Shift 可加速。手机用左下摇杆移动，右侧拖动环顾。雷达上方是面朝的方向；按 M 或点雷达可以查看校园地图。</p>';
    }
    function panelView(type){
      panelMode=type;clearKeys();
      panel.classList.toggle('map-dialog',type==='map');
      $('panel-kicker').textContent={map:'WALKING MAP',journal:'FIELD JOURNAL',settings:'WALK SETTINGS'}[type];
      $('panel-title').textContent={map:'校园地图',journal:'地标手记',settings:'漫游设置'}[type];
      body.replaceChildren();
      if(type==='journal'){
        const featuredCount=data.journal.filter(place=>place.featured&&visited.has(place.id)).length;
        const filter=document.createElement('select');
        filter.setAttribute('aria-label','手记范围');
        filter.className='small-btn';
        filter.add(new Option('全部建筑 · '+visited.size+' / '+data.journal.length,'all'));
        filter.add(new Option('精选地标 · '+featuredCount+' / '+data.landmarks.length,'featured'));
        const p=document.createElement('p');p.className='sub';p.textContent='步行至楼旁即可收录，到访记录保存在此浏览器。';
        const ul=document.createElement('ul');ul.className='journal-list';
        function drawEntries(){
          ul.replaceChildren();
          const places=data.journal.filter(place=>filter.value==='all'||place.featured);
          places.sort((a,b)=>Number(visited.has(b.id))-Number(visited.has(a.id)));
          for(const l of places){
            const seen=visited.has(l.id),li=document.createElement('li');li.className=seen?'seen':'';
            li.innerHTML='<span class="stamp">'+svg(seen?'arch':'pin')+'</span><div><h3></h3><small></small></div><span class="badge"></span>';
            li.querySelector('h3').textContent=seen||labels?l.name:'待发现的建筑';
            li.querySelector('small').textContent=seen||labels
              ?(l.aliases.join(' · ')||descriptions[l.name]||(l.featured?'精选地标':'校园建筑')):'在校园中探索';
            li.querySelector('.badge').textContent=seen?'已到访':'未到访';ul.append(li);
          }
        }
        filter.onchange=drawEntries;body.append(p,filter,ul);drawEntries();
      } else if(type==='settings'){
        body.innerHTML=controlsHTML()+'<div class="setting">飞行<button class="small-btn" id="flight-switch">'+(flying?'返回地面':'开始飞行')+'</button></div><label class="setting">显示地标名称<input id="label-toggle" type="checkbox"></label><div class="setting">步行位置<button class="small-btn" id="restart">回到起点</button></div><p class="credit">地图 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 贡献者 · ODbL</a>。地形来自 USGS 3DEP，航拍参考来自 USDA NAIP / Wisconsin DNR。校园建筑为据实景创作的近似模型。<br><a href="sources.html" target="_blank" rel="noopener">数据来源与署名</a></p>';
        if(window.walkCreditsURL)body.querySelector('a[href="sources.html"]').href=window.walkCreditsURL;
        $('label-toggle').checked=labels;$('label-toggle').onchange=e=>{labels=e.target.checked;save();dirty=true;};
        $('flight-switch').onclick=()=>{panel.close();toggleFlight();};
        $('restart').onclick=()=>{resetPosition();panel.close();notify('已回到起点');};
      } else {
        body.innerHTML='<div class="map-frame"><canvas id="bigmap" aria-label="校园地图，可拖动平移，滚轮或双指缩放"></canvas><div class="map-tools"><button type="button" id="map-in" aria-label="放大地图">＋</button><button type="button" id="map-out" aria-label="缩小地图">−</button><button type="button" id="map-center">我的位置</button></div></div><div class="legend"><span><i class="blip"></i>当前位置</span><span><i class="place-pin"></i>校园地点</span><span><i class="place-pin seen"></i>已收录地标</span><span id="route-key"><i class="swatch"></i>当前步行路线</span></div><form class="place-search"><label for="place">目的地</label><div><input id="place" type="search" list="place-list" autocomplete="off" placeholder="输入楼名，或点地图上的圆点" required><datalist id="place-list"></datalist></div><div class="map-actions"><button class="small-btn primary" type="submit">步行导航</button><button class="small-btn" id="place-visit" type="button">从附近开始</button><button class="small-btn" id="route-clear" type="button">结束导航</button></div><p id="nav-status" role="status"></p></form>';
        const input=$('place'),list=$('place-list'),big=$('bigmap');
        const draw=()=>paintMap(big,player,true,labels,visited,mapPlace);
        for(const place of data.destinations){
          const option=document.createElement('option');option.value=place.name;if(place.number)option.label=place.number;list.append(option);
        }
        mapPlace=navigation?.place||null;input.value=mapPlace?.name||'';
        const sync=()=>{$('route-key').hidden=!navigation;$('route-clear').hidden=!navigation;};
        sync();
        function selectPlace(center){
          input.setCustomValidity('');$('nav-status').textContent='';
          const value=input.value.trim().toLowerCase();
          mapPlace=value?data.destinations.find(p=>p.name.toLowerCase()===value||p.number===value):null;
          if(!mapPlace&&value){
            const matches=data.destinations.filter(p=>p.name.toLowerCase().includes(value));
            if(matches.length===1)mapPlace=matches[0];
          }
          if(center&&mapPlace)paintMap.center(...(mapPlace.lookAt||mapPlace.point));
          draw();
        }
        input.oninput=()=>selectPlace(true);
        const valid=()=>{selectPlace(false);if(mapPlace)return true;input.setCustomValidity('请从列表或地图选择一个校园地点');input.reportValidity();return false;};
        body.querySelector('form').onsubmit=e=>{
          e.preventDefault();if(!valid())return;
          if(!navigate(mapPlace)){$('nav-status').textContent='当前位置与目的地之间没有可验证的连通步道。请走到附近人行道后再试。';return;}
          panel.close();cameraUI();notify('已开始步行导航');
        };
        $('place-visit').onclick=()=>{if(valid()&&goToPlace(mapPlace)){panel.close();cameraUI();notify(mapPlace.name);}};
        $('route-clear').onclick=()=>{clearRoute();mapPlace=null;input.value='';sync();draw();cameraUI();};
        $('map-in').onclick=()=>{paintMap.zoom(1.5);draw();};$('map-out').onclick=()=>{paintMap.zoom(1/1.5);draw();};
        $('map-center').onclick=()=>{paintMap.center(player.x,player.z,4);draw();};
        const fingers=new Map();
        let dragged=false;
        const position=e=>{const r=big.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
        big.onwheel=e=>{e.preventDefault();paintMap.zoom(Math.exp(-Math.max(-250,Math.min(250,e.deltaY*(e.deltaMode===1?15:1)))*.004),...position(e));draw();};
        big.onpointerdown=e=>{if(e.button!==0)return;const p=position(e);if(!fingers.size)dragged=false;else dragged=true;fingers.set(e.pointerId,{p,start:p});big.setPointerCapture(e.pointerId);};
        big.onpointermove=e=>{
          const f=fingers.get(e.pointerId);if(!f)return;
          const p=position(e),old=f.p,other=[...fingers.values()].find(v=>v!==f);f.p=p;
          if(other){
            const a=Math.hypot(old[0]-other.p[0],old[1]-other.p[1]),b=Math.hypot(p[0]-other.p[0],p[1]-other.p[1]);
            if(a>2&&b>2){paintMap.zoom(b/a,(old[0]+other.p[0])/2,(old[1]+other.p[1])/2);paintMap.pan((p[0]-old[0])/2,(p[1]-old[1])/2);}
          }else{
            if(Math.hypot(p[0]-f.start[0],p[1]-f.start[1])>3)dragged=true;
            if(dragged)paintMap.pan(p[0]-old[0],p[1]-old[1]);
          }
          draw();
        };
        big.onpointerup=e=>{
          if(!fingers.delete(e.pointerId)||dragged)return;
          const pick=paintMap.pick(...position(e));if(pick){mapPlace=pick;input.value=pick.name;input.setCustomValidity('');$('nav-status').textContent='';draw();}
        };
        big.onlostpointercapture=e=>fingers.delete(e.pointerId);
      }
      if(!panel.open)panel.showModal();
      if(type==='map')paintMap($('bigmap'),player,true,labels,visited,mapPlace);
    }
    $('journal-btn').onclick=()=>panelView('journal');$('settings-btn').onclick=()=>panelView('settings');$('mini-btn').onclick=()=>panelView('map');
    $('close-panel').onclick=()=>panel.close();
    panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});
    panel.addEventListener('close',()=>{panelMode='';dirty=true;canvas.focus({preventScroll:true});});
    function clearKeys(){lastSpace=-Infinity;spaceHeld=false;liftTouches.clear();keys.clear();held.x=held.y=0;drag=null;touchPad=null;canvas.classList.remove('dragging');$('joystick').firstChild.style.transform='';}
    window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{clearKeys();dirty=true;});
    const usable=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.isComposing||e.target.closest?.('input,textarea,[contenteditable="true"]'))return;
      const control=e.code==='ControlLeft'||e.code==='ControlRight';
      if(e.ctrlKey&&(!flying||(!control&&!usable.has(e.code)&&e.code!=='Space')))return;
      if(e.code==='KeyM'&&(!panel.open||panelMode==='map')){
        e.preventDefault();if(e.repeat)return;
        if(panel.open)panel.close();else panelView('map');
        return;
      }
      if(panel.open)return;
      if(e.code==='Space'){
        if(e.target.closest?.('button,input,select,textarea,a[href],[contenteditable="true"]'))return;
        e.preventDefault();
        if(e.repeat||spaceHeld)return;
        spaceHeld=true;
        if(e.timeStamp-lastSpace<=360)toggleFlight();else lastSpace=e.timeStamp;
        return;
      }
      if(flying&&(control||e.code==='KeyE'||e.code==='KeyQ')){keys.add(e.code);e.preventDefault();return;}
      if(usable.has(e.code)){keys.add(e.code);e.preventDefault();}
    });window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')spaceHeld=false;});
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag||panel.open)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});canvas.classList.add('dragging');
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const limit=flying?1.54:1.15;
      player.heading+=(e.clientX-drag.x)*.0045;player.pitch=Math.max(-limit,Math.min(limit,player.pitch-(e.clientY-drag.y)*.0035));
      drag.x=e.clientX;drag.y=e.clientY;dirty=true;
    });
    const endDrag=e=>{if(drag?.id===e.pointerId){drag=null;canvas.classList.remove('dragging');}};
    canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
    const joy=$('joystick'),knob=joy.firstElementChild;
    function movePad(e){if(touchPad!==e.pointerId)return;const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
      const radius=r.width*.33,scale=Math.min(1,radius/(Math.hypot(dx,dy)||1));held.x=dx*scale/radius;held.y=-dy*scale/radius;knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
    joy.onpointerdown=e=>{touchPad=e.pointerId;joy.setPointerCapture(e.pointerId);movePad(e);};joy.onpointermove=movePad;
    joy.onlostpointercapture=()=>{touchPad=null;held.x=held.y=0;knob.style.transform='';};
    for(const [id,sign] of [['rise',1],['sink',-1]]){
      const button=$(id);
      button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);liftTouches.set(e.pointerId,sign);};
      button.onlostpointercapture=e=>liftTouches.delete(e.pointerId);
    }
    function cameraUI(){
      const names=['N','NE','E','SE','S','SW','W','NW'];
      const sector=(Math.round(player.heading/(Math.PI/4))%8+8)%8;
      $('compass').textContent=names[sector];$('compass-left').textContent=names[(sector+7)%8];$('compass-right').textContent=names[(sector+1)%8];
      $('field').classList.toggle('off-route',!navigation);
      if(navigation){
        const {place,end,segments,length}=navigation;
        let nearest=Infinity,along=0;
        for(const s of segments){
          const t=Math.max(0,Math.min(1,((player.x-s.x)*s.dx+(player.z-s.z)*s.dz)/(s.d*s.d)));
          const gap=Math.hypot(player.x-s.x-t*s.dx,player.z-s.z-t*s.dz);
          if(gap<nearest){nearest=gap;along=s.before+s.d*t;}
        }
        const arrived=!flying&&!falling&&!onRoof&&Math.hypot(player.x-end[0],player.z-end[1])<5;
        $('location-kind').textContent=arrived?'已到达':'步行导航';
        $('location').textContent=place.name;$('route-dist').textContent=arrived?'已到达':Math.round(Math.max(0,length-along)+(Number.isFinite(nearest)?nearest:0))+' m';
        $('route-fill').style.width=(arrived?100:100*along/(length||1))+'%';
        $('wayfinding').textContent=arrived?'已到达目的地附近的步道':nearest>18?'回到地图标出的步行路线':'沿雷达上的路线步行';
      }else{
        const near=arrival&&Math.hypot(player.x-arrival.x,player.z-arrival.z)<55;
        let nearest=null,best=100**2;
        if(labels)for(const place of data.pins){const [x,z]=place.lookAt||place.point,d=(x-player.x)**2+(z-player.z)**2;if(d<best){nearest=place;best=d;}}
        $('location-kind').textContent='校园漫游';
        $('location').textContent=labels&&near?arrival.name:nearest?.name||'UW–Madison';
        $('wayfinding').textContent='按 M 选择目的地';
      }
      if(panelMode==='map'&&$('bigmap'))paintMap($('bigmap'),player,true,labels,visited,mapPlace);
      for(const {l,el} of tags){
        const [x,z]=l.lookAt||l.point,distance=Math.hypot(x-player.x,z-player.z);
        if(!labels||distance<4||distance>95){el.hidden=true;continue;}
        const pos=new THREE.Vector3(x,heightAt(x,z)+4,z).project(camera);
        el.hidden=pos.z<0||pos.z>1||Math.abs(pos.x)>.95||Math.abs(pos.y)>.9;
        if(!el.hidden){el.style.left=((pos.x+1)*50)+'%';el.style.top=((1-pos.y)*50)+'%';}
      }
    }
    function step(dt){
      let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+held.y;
      let right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+held.x;
      const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));if(turn){player.heading+=turn*1.7*dt;dirty=true;}
      const norm=Math.hypot(forward,right);
      if(norm>1){forward/=norm;right/=norm;}
      const fast=keys.has('ShiftLeft')||keys.has('ShiftRight');
      const speed=flying?(fast?31.2:15.6):(fast?8.6:3.9);
      const dx=(Math.sin(player.heading)*forward+Math.cos(player.heading)*right)*speed*dt;
      const dz=(-Math.cos(player.heading)*forward+Math.sin(player.heading)*right)*speed*dt;
      const oldX=player.x,oldZ=player.z;
      if(flying){
        let lift=Number(spaceHeld||keys.has('KeyE'))-Number(keys.has('ControlLeft')||keys.has('ControlRight')||keys.has('KeyQ'));
        for(const v of liftTouches.values())lift+=v;
        const [west,north,east,south]=data.bounds;
        const x=Math.max(west+2,Math.min(east-2,oldX+dx));
        const z=Math.max(north+2,Math.min(south-2,oldZ+dz));
        const previous=eye;
        if(lift){
          const [low,overhead]=world.flight.airspace(oldX,oldZ,eye);
          const limit=Math.min(flightCeiling,overhead);
          const distance=Math.min(1,Math.abs(lift))*(fast?22:10)*dt;
          if(lift>0&&eye<limit)eye=Math.min(limit,eye+distance);
          if(lift<0&&eye>low)eye=Math.max(low,eye-distance);
        }
        const canCross=(px,pz)=>{
          const [low,high]=world.flight.airspace(px,pz,eye);
          return eye>=low-.001&&eye<=high;
        };
        if(dx&&canCross(x,oldZ))player.x=x;
        if(dz&&canCross(player.x,z))player.z=z;
        dirty=dirty||oldX!==player.x||oldZ!==player.z||previous!==eye;
        return false;
      }
      if(falling||onRoof){
        // Preserve world coordinates at release. The first solid surface below the eye
        // can be a roof, a bridge deck or the ground underneath a portico.
        const support=(x,z)=>world.flight.airspace(x,z,eye)[0]+.55;
        const [west,north,east,south]=data.bounds;
        const canCross=(x,z)=>x>=west+2&&x<=east-2&&z>=north+2&&z<=south-2&&support(x,z)<=eye+.42;
        if(dx&&canCross(oldX+dx,oldZ))player.x=oldX+dx;
        if(dz&&canCross(player.x,oldZ+dz))player.z=oldZ+dz;
        const floor=support(player.x,player.z);
        if(onRoof&&floor<eye-.42){falling=true;onRoof=false;fallSpeed=0;}
        if(falling){
          fallSpeed=Math.min(45,fallSpeed+18*dt);eye=Math.max(floor,eye-fallSpeed*dt);
          if(eye<=floor+.001){
            falling=false;fallSpeed=0;onRoof=blocked(player.x,player.z)||floor>heightAt(player.x,player.z,eye-1.7)+1.95;
            $('flight-tip').textContent='双击空格起飞';notify(onRoof?'已落在建筑表面':'已落地');updateVisits();
          }
        }else eye=floor;
        dirty=true;return false;
      }
      if(norm<.03)return false;
      // A facade or the high side of a terrace cannot be climbed from the street.
      // Substeps let a sprint clear several ordinary risers in a single frame.
      let floor=heightAt(player.x,player.z,eye-1.7);
      const slices=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
      const advance=(x,z)=>{
        if(blocked(x,z,floor))return;
        const next=heightAt(x,z,floor);
        if(Math.abs(next-floor)>.42)return;
        player.x=x;player.z=z;floor=next;
      };
      for(let i=0;i<slices;i++){
        if(dx)advance(player.x+dx/slices,player.z);
        if(dz)advance(player.x,player.z+dz/slices);
      }
      const dist=Math.hypot(player.x-oldX,player.z-oldZ);if(dist<.0001)return false;
      bob+=dist*2.8;moved=true;dirty=true;return true;
    }
    let last=performance.now();
    function frame(now){
      requestAnimationFrame(frame);
      if(document.hidden)return;
      const dt=Math.min(.20,(now-last)/1000);last=now;
      let motion=false;
      if(!panel.open){
        const steps=Math.max(1,Math.ceil(dt/.04));
        for(let i=0;i<steps;i++)motion=step(dt/steps)||motion;
      }
      const target=flying||falling||onRoof?eye:heightAt(player.x,player.z,eye-1.7)+1.7+(motion ? .027*Math.sin(bob) : 0);
      if(Math.abs(target-eye)>.002){eye+=(target-eye)*Math.min(1,dt*15);dirty=true;}
      if(dirty||now-lastRender>1000){
        camera.position.set(player.x,eye,player.z);camera.rotation.set(player.pitch,-player.heading,0,'YXZ');camera.updateMatrixWorld();
        world.render();paintMap($('mini'),player,false,false,visited);lastRender=now;dirty=false;
      }
      if(now-lastUI>120){if(moved)updateVisits();cameraUI();lastUI=now;}
    }
    updateVisits();camera.position.set(player.x,eye,player.z);camera.rotation.set(player.pitch,-player.heading,0,'YXZ');camera.updateMatrixWorld();world.render();paintMap($('mini'),player,false,false,visited);cameraUI();
    load.hidden=true;requestAnimationFrame(frame);
    window.addEventListener('resize',()=>{dirty=true;cameraUI();});
  }
})();

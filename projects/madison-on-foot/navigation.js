// Join surveyed walks at shared vertices only. Crossing lines at different levels do not connect.
window.createWalkingRouter=function(paths,bounds,blocked){
  const nodes=[],edges=[],ids=new Map(),walk=new Set(['footway','pedestrian','path','steps','cycleway','living_street']);
  function node(x,z){
    const key=x.toFixed(1)+','+z.toFixed(1);
    if(!ids.has(key)){ids.set(key,nodes.length);nodes.push({x,z,links:[]});}
    return ids.get(key);
  }
  function clear(ax,az,bx,bz){
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/1.25));
    for(let i=0;i<=n;i++)if(blocked(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;
    return true;
  }
  for(const p of paths){
    if(!walk.has(p.kind)||['private','no'].includes(p.access)||p.foot==='no'||p.tunnel&&p.tunnel!=='no'||p.indoor==='yes')continue;
    let last=null;
    for(const [x,z] of p.points){
      if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3]){last=null;continue;}
      const id=node(x,z);
      if(last!==null&&last!==id){
        const from=nodes[last],d=Math.hypot(x-from.x,z-from.z);
        const edge={a:last,b:id,d,clear:null};edges.push(edge);from.links.push(edge);nodes[id].links.push(edge);
      }
      last=id;
    }
  }
  function snaps([x,z]){
    const near=[];
    for(const e of edges){
      const a=nodes[e.a],b=nodes[e.b],dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(e.d*e.d)));
      const px=a.x+dx*t,pz=a.z+dz*t,gap=Math.hypot(px-x,pz-z);
      if(gap<40)near.push({e,px,pz,gap,t});
    }
    near.sort((a,b)=>a.gap-b.gap);
    return near.filter(s=>s.gap<=near[0].gap+8&&clear(x,z,s.px,s.pz)&&passable(s.e)).slice(0,12);
  }
  function passable(e){
    if(e.clear===null){const a=nodes[e.a],b=nodes[e.b];e.clear=clear(a.x,a.z,b.x,b.z);}
    return e.clear;
  }
  return function route(start,goal){
    const starts=snaps(start),ends=snaps(goal);if(!starts.length||!ends.length)return null;
    const prev=new Int32Array(nodes.length).fill(-1),dist=new Float64Array(nodes.length).fill(Infinity);
    const roots=new Map(),queue=[];
    function put(id,d){
      if(d>=dist[id])return false;
      dist[id]=d;let k=queue.length;
      while(k){const j=(k-1)>>1;if(queue[j][0]<=d)break;queue[k]=queue[j];k=j;}
      queue[k]=[d,id];return true;
    }
    function pop(){
      const first=queue[0],tail=queue.pop();
      if(queue.length){
        let k=0;
        while(k*2+1<queue.length){
          let j=k*2+1;if(j+1<queue.length&&queue[j+1][0]<queue[j][0])j++;
          if(queue[j][0]>=tail[0])break;queue[k]=queue[j];k=j;
        }
        queue[k]=tail;
      }
      return first;
    }
    let best=Infinity,result=null;
    const targets=new Map();
    for(const s of starts){
      for(const [id,along] of [[s.e.a,s.t],[s.e.b,1-s.t]]){
        if(put(id,s.gap+s.e.d*along))roots.set(id,[s.px,s.pz]);
      }
      for(const f of ends)if(s.e===f.e){
        const d=s.gap+f.gap+s.e.d*Math.abs(s.t-f.t);
        if(d<best){best=d;result=[start,[s.px,s.pz],[f.px,f.pz],goal];}
      }
    }
    for(const f of ends)for(const [id,along] of [[f.e.a,f.t],[f.e.b,1-f.t]]){
      const d=f.gap+f.e.d*along;
      if(!targets.has(id)||targets.get(id).d>d)targets.set(id,{d,f});
    }
    while(queue.length){
      const [d,id]=pop();if(d>best)break;if(d!==dist[id])continue;
      const end=targets.get(id);
      if(end&&d+end.d<best){
        best=d+end.d;const chain=[];let k=id;
        while(k!==-1){chain.push([nodes[k].x,nodes[k].z]);if(prev[k]===-1)chain.push(roots.get(k));k=prev[k];}
        result=[start,...chain.reverse(),[end.f.px,end.f.pz],goal];
      }
      for(const e of nodes[id].links){
        const other=e.a===id?e.b:e.a;
        if(d+e.d>=dist[other]||!passable(e))continue;
        put(other,d+e.d);prev[other]=id;
      }
    }
    return result?.filter((p,i)=>!i||Math.hypot(p[0]-result[i-1][0],p[1]-result[i-1][1])>.015)||null;
  };
};

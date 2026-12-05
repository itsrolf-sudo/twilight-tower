// Bounded asynchronous GPU queries for adaptive quality and diagnostics.
// Never wait for a GPU result; unsupported devices use the direct render path.
export function createGpuTiming(gl,enabled=false){
 const ext=enabled?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null;
 const pending=[],results=Object.create(null);let active=null,frame=0,disposed=false;
 const api={supported:!!ext,results,
  nextFrame(){if(!ext||disposed)return;frame++;
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){for(const p of pending)gl.deleteQuery(p.query);pending.length=0;for(const name of Object.keys(results))delete results[name];return;}
   for(let i=pending.length-1;i>=0;i--){const p=pending[i];if(!gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE))continue;
    const ms=gl.getQueryParameter(p.query,gl.QUERY_RESULT)/1e6;gl.deleteQuery(p.query);pending.splice(i,1);
    if(Number.isFinite(ms)&&ms>=0){const r=results[p.name]??={samples:0,meanMs:0,maxMs:0,lastMs:0};r.samples++;r.meanMs+=(ms-r.meanMs)/r.samples;r.maxMs=Math.max(r.maxMs,ms);r.lastMs=ms;}
   }
  },
  begin(name){if(!ext||disposed||active||frame%15||pending.length>=12)return false;
   // Alternate whole-scene samples with ocean-only samples: queries cannot nest.
   if(name==='scene'&&frame%30)return false;
   const query=gl.createQuery();if(!query)return false;active={name,query};gl.beginQuery(ext.TIME_ELAPSED_EXT,query);return true;
  },
  end(name){if(!active||active.name!==name)return;gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(active);active=null;},
  reset(){if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(active.query);active=null;}for(const p of pending)gl.deleteQuery(p.query);pending.length=0;for(const name of Object.keys(results))delete results[name];},
  dispose(){if(disposed)return;api.reset();disposed=true;}
 };return api;
}

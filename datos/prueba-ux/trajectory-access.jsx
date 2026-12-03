(function(){
    const {useState,useEffect,useRef,useCallback}=React,P=window.GinoTrajectoryPublic;
    window.GinoTrajectoryLoading=function Loading(){return <div className="loader ux-tab-loading" role="status" aria-live="polite"><div className="spinner" aria-hidden="true"/><p>Cargando trayectorias</p></div>;};
    window.useGinoTrajectoryPublication=function usePublication(active){
        const [state,setState]=useState({base:null,dataset:null,status:'idle',selection:'all',selectionLabel:'Todos los perfiles',error:''});
        const current=useRef(state),started=useRef(false),request=useRef(0),mounted=useRef(true);current.current=state;
        useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current++;};},[]);
        const guard=generation=>()=>{if(!mounted.current||generation!==request.current)throw {code:'cancelled'};};
        useEffect(()=>{
            if(!active||started.current)return;started.current=true;const generation=++request.current,check=guard(generation);
            setState(s=>({...s,status:'loading',error:''}));
            P.read({check}).then(dataset=>{check();setState(s=>({...s,base:dataset,dataset,status:dataset?'ready':'empty',error:''}));}).catch(error=>{if(mounted.current&&generation===request.current)setState(s=>({...s,status:'error',dataset:null,error:P.message(error)}));});
        },[active]);
        const select=useCallback(async id=>{
            let base=current.current.base;if(!base)return;
            const generation=++request.current,check=guard(generation);
            if(id==='all'){setState(s=>({...s,dataset:base,status:'ready',selection:'all',selectionLabel:'Todos los perfiles',error:''}));return;}
            const group=base.cohortIndex?.groups.find(g=>g.id===id);if(!group)return;
            setState(s=>({...s,dataset:null,status:'loading',selection:id,selectionLabel:group.label,error:''}));
            try{
                let dataset;
                try{dataset=await P.readCohort({base,groupId:id,check});}
                catch(error){
                    check();if(error.code!=='trajectory/publication-updated')throw error;
                    base=await P.read({check});check();
                    if(!base?.cohortIndex?.groups.some(g=>g.id===id))throw {code:'trajectory/cohort-unavailable'};
                    dataset=await P.readCohort({base,groupId:id,check});
                }
                check();setState(s=>({...s,base,dataset,status:'ready',error:''}));
            }catch(error){if(mounted.current&&generation===request.current)setState(s=>({...s,base:base||s.base,dataset:null,status:'error',error:P.message(error)}));}
        },[]);
        return {...state,select};
    };
    window.GinoTrajectoryAccess=function TrajectoryAccess({publication}){
        if(publication.base)return null;
        return <section className="ta-access" aria-label="Datos publicados de las trayectorias" aria-busy={publication.status==='idle'||publication.status==='loading'}>
            {publication.status==='idle'||publication.status==='loading'?<window.GinoTrajectoryLoading/>:<><h3>Datos de trayectorias</h3>{publication.error?<p className="ta-error" role="alert">{publication.error} Podés recargar la página para volver a intentarlo.</p>:<p>Todavía no hay una publicación de trayectorias.</p>}</>}
        </section>;
    };
})();

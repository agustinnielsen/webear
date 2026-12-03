/* One global map with a contextual, conditional branch explorer. */
(function(){
    const {useState,useRef,useCallback}=React,D=window.GinoTrajectoriesData;
    const pct=n=>n.toLocaleString('es-AR',{maximumFractionDigits:1})+'%';
    const colors=['#ff7d29','#269888','#8799ae'];
    const Icon=({children})=><span className="material-symbols-outlined" aria-hidden="true">{children}</span>;
    function Fork({data,origin,onChoose}){
        let cursor=30;const count=data.choices.length;
        return <div className="tt-fork" style={{height:Math.max(160,count*88)}}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{data.choices.map((choice,index)=>{
            const width=choice.count/data.eligible*40,top=cursor;cursor+=width;const center=(index+.5)/count*100;
            return <path key={choice.chair} fill={colors[index%3]+'55'} d={`M26 ${top} C43 ${top} 44 ${center-width/2} 62 ${center-width/2} L62 ${center+width/2} C44 ${center+width/2} 43 ${cursor} 26 ${cursor} Z`}/>;
        })}</svg><div className="tt-fork-origin"><b>{origin}</b><small>{data.eligible} con ambas</small></div>{data.choices.map((choice,index)=><button type="button" className="tt-fork-destination" key={choice.chair} style={{top:(index+.5)/count*100+'%',borderColor:colors[index%3]+'66'}} aria-label={choice.chair+': '+choice.count+' de '+data.eligible+' ('+pct(choice.percent)+'). Continuar recorrido'} onClick={()=>onChoose(choice.chair)}><span>{choice.chair}<small>{choice.count} de {data.eligible}</small></span><strong>{pct(choice.percent)}</strong><Icon>chevron_right</Icon></button>)}</div>;
    }
    function Detail({initialPath,records}){
        const [path,setPath]=useState(()=>initialPath.map(step=>({...step}))),[target,setTarget]=useState(()=>D.children(initialPath.at(-1)?.subject)[0]?.id||'');
        const from=path.at(-1);
        const heading=<header><div><span className="tt-eyebrow">DATOS PUBLICADOS</span><h3 id="tt-detail-title">Simulador de trayectos</h3>{from&&<p className="tt-simulator-intro">Elegí una cátedra del gráfico para sumar un paso y explorar las combinaciones registradas.</p>}</div></header>;
        if(!from)return <section id="tt-detail" className="tt-detail" aria-labelledby="tt-detail-title">{heading}<p className="tt-empty">Elegí una cátedra en el mapa para iniciar un trayecto.</p></section>;
        const destination=D.byId[target],data=D.distribution(path,target,records),next=D.children(from.subject);
        function back(){if(path.length<2)return;const to=path.at(-1).subject;setPath(path.slice(0,-1));setTarget(to);}
        return <section id="tt-detail" className="tt-detail" aria-labelledby="tt-detail-title">{heading}
            <div className="tt-journey-bar"><div className="tt-journey-route"><h4>Trayecto elegido</h4><ol className="tt-trail" aria-label="Trayecto elegido">{path.map((step,index)=><li key={step.subject} aria-current={index===path.length-1?'step':undefined}><span title={D.byId[step.subject].name}>{index+1}. {D.byId[step.subject].label}</span><strong>{step.chair}</strong></li>)}</ol></div><button type="button" className="ux-button tt-back-button" aria-label="Volver un paso" disabled={path.length<2} title={path.length<2?'Estás en el inicio del trayecto':'Quitar la última cátedra del trayecto'} onClick={back}><Icon>arrow_back</Icon>Volver un paso</button></div>
            <div className="tt-detail-grid"><div>
                <label className="tt-field">Materia de destino<select aria-label="Materia de destino" value={target} disabled={!next.length} onChange={event=>setTarget(event.target.value)}>{!next.length&&<option value="">Fin de esta cadena</option>}{next.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
                <dl className="tt-detail-counts"><div><dt>En este trayecto</dt><dd>{data.total}</dd></div>{destination&&!data.restricted&&<><div><dt>Con {destination.label}</dt><dd>{data.eligible}</dd></div><div><dt>Sin esa materia registrada</dt><dd>{data.missing}</dd></div></>}</dl>
                <p className="tt-note">Los porcentajes usan solo quienes registraron ambas materias y comparten toda la cadena seleccionada. Las combinaciones de menos de cinco personas se ocultan.</p></div>
                <div className="tt-detail-flow">{destination?<><h4>{destination.name}</h4>{data.restricted?<p className="tt-empty">No hay grupos de al menos cinco personas para mostrar esta bifurcación.</p>:data.eligible?<><Fork data={data} origin={from.chair} onChoose={chair=>{setPath([...path,{subject:target,chair}]);setTarget(D.children(target)[0]?.id||'');}}/>{data.hidden&&<p className="tt-note">Hay otras combinaciones que se ocultan por privacidad. Los porcentajes conservan la base completa.</p>}</>:<p className="tt-empty">Sin registros para esta combinación.</p>}</>:<p className="tt-empty">{D.cohortSize(path,records)} registros comparten el recorrido completo. Esta cadena termina aquí.</p>}</div>
            </div>
        </section>;
    }
    window.GinoTrajectories=function Trajectories({active}){
        const publication=window.useGinoTrajectoryPublication(active),dataset=publication.dataset||publication.base;
        const [exploration,setExploration]=useState(null);
        const sequence=useRef(0);
        function chooseCohort(id){setExploration(null);publication.select(id);}
        function explore(path){
            setExploration(path?.length?{id:++sequence.current,path}:null);
        }
        return <div className="tt-root"><header className="tt-page-heading ux-section-heading"><div className="ux-heading-copy"><Icon>route</Icon><div><h2>Trayectorias entre cátedras</h2><p>Combinaciones y recorridos registrados en los perfiles.</p></div></div></header>
            <window.GinoTrajectoryAccess publication={publication}/>
            {dataset&&<window.GinoTrajectoryGlobal records={dataset.records} catalog={dataset.catalog} loadedAt={publication.base.loadedAt} publication={publication} onCohort={chooseCohort} active={active} onExplore={explore}>
                <div className="tt-detail-anchor"><Detail key={(publication.base.revision+publication.selection)+(exploration?.id||'empty')} initialPath={exploration?.path||[]} records={dataset.records}/></div>
            </window.GinoTrajectoryGlobal>}
            <p className="tt-method-note">Las combinaciones respetan cadenas correlativas, pero no representan la siguiente cursada inmediata. Sin registro no significa abandono. La publicación contiene conteos agregados de los perfiles, con grupos de al menos cinco personas; no incluye recorridos individuales.</p>
        </div>;
    };
})();

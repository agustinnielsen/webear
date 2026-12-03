/* One profile for the contextual drawer and the Authors workspace. */
(function () {
    const {useMemo,useState,useEffect,useRef}=React;
    const D=window.GinoMonitorData;
    const sampleLabel='Ejemplo ilustrativo: no extraído de los programas';
    const examples=[
        {id:'demo-hcs',subject:'Historia del conocimiento sociológico 1',concepts:['subjetividad','fetichismo','ideología'],orientation:'Relación entre fetichismo, subjetividad e ideología.'},
        {id:'demo-economia',subject:'Economía 2',concepts:['transacciones','fetichismo','valor','precio'],orientation:'Relación entre fetichismo e intercambio económico.'}
    ];
    function exampleFor(row) {
        const subject=D.normalize(row.materia);
        if(['historia del conocimiento sociologico 1','historia del conocimiento sociologico i','hcs 1'].includes(subject))return examples[0];
        if(['economia','economia 2'].includes(subject))return examples[1];
        return null;
    }
    function Citation({row,example,exampleNoteId}) {
        return <div className="ux-profile-citation" data-citation-id={row.id}>
            <p>{row.citation||row.textLabel}</p>
            {row.selection&&<p className="ux-citation-selection">Apartado: {row.selection}</p>}
            {example&&<div className="ux-concept-tags ux-citation-approach" role="group" aria-label="Conceptos ilustrativos de esta cita" aria-describedby={exampleNoteId}>{example.concepts.map(tag=><span key={tag}>{tag}</span>)}</div>}
        </div>;
    }
    function groupWorks(rows) {
        const works=new Map();
        window.GinoMapWorks.groupRowsByTitle(rows).forEach(row=>{
            const title=window.GinoMapWorks.workTitle(row);
            const key=row.textKey;
            if(!works.has(key))works.set(key,{key,title:title||'Referencia sin título',rows:[]});
            works.get(key).rows.push(row);
        });
        return [...works.values()].sort((a,b)=>a.title.localeCompare(b.title,'es'));
    }
    function programCards(rows) {
        const cards=new Map();
        rows.forEach(row=>{
            const id=JSON.stringify([row.catedraKey,row.year]);
            if(!cards.has(id))cards.set(id,{id,subject:row.materia,chair:row.catedra,year:row.year,rows:[]});
            cards.get(id).rows.push(row);
        });
        return [...cards.values()].sort((a,b)=>a.subject.localeCompare(b.subject,'es')||a.chair.localeCompare(b.chair,'es'));
    }
    function Comparison({cards,title,illustrative,Dialog,onClose}) {
        const shared=illustrative?cards[0].concepts.filter(tag=>cards[1].concepts.includes(tag)):[];
        return <Dialog title="Comparar abordajes" className="ux-comparison-dialog" onClose={onClose}>
            {illustrative&&<p className="ux-demo-label" role="note">{sampleLabel}</p>}
            <p className="ux-profile-work-title">{title}</p>
            <div className="ux-profile-comparison">{cards.map(card=><article key={card.id}>
                <h3>{card.subject}</h3><p className="ux-muted">{illustrative?'Cátedra, año y unidad: no atribuidos en este ejemplo':`${card.chair} · Programa ${card.year||'sin año'}`}</p>
                <dl><dt>Selección</dt><dd>{illustrative?'El fetichismo de la mercancía':[...new Set(card.rows.map(row=>row.selection||'Sin apartado registrado'))].join(' · ')}</dd>
                <dt>Conceptos compartidos</dt><dd>{illustrative?<div className="ux-concept-tags">{shared.map(tag=><span key={tag}>{tag}</span>)}</div>:'Sin codificación cualitativa'}</dd>
                <dt>Conceptos particulares</dt><dd>{illustrative?<div className="ux-concept-tags">{card.concepts.filter(tag=>!shared.includes(tag)).map(tag=><span key={tag}>{tag}</span>)}</div>:'Sin codificación cualitativa'}</dd>
                <dt>Orientación del abordaje</dt><dd>{card.orientation||'Pendiente de codificación'}</dd>
                <dt>Objetivo y propuesta pedagógica</dt><dd>{illustrative?'No incluidos: requieren evidencia de un programa real.':'Sin información codificada'}</dd>
                <dt>Evidencia</dt><dd>{illustrative?'Ejemplo de diseño, sin fragmento documental.':card.rows.map(row=><p key={row.id} className="ux-profile-citation">{row.citation||row.textLabel}</p>)}</dd></dl>
            </article>)}</div>
        </Dialog>;
    }
    function WorkSection({work,sectionRef,onCompare,isMarx}) {
        const cards=useMemo(()=>programCards(work.rows),[work]);
        const [choosing,setChoosing]=useState(false),[chosen,setChosen]=useState([]),[showExample,setShowExample]=useState(false);
        const hasExample=isMarx&&/^el capital(?: |$)/.test(D.normalize(work.title))&&work.rows.some(exampleFor);
        const titleId=React.useId();
        useEffect(()=>{setChosen([]);setChoosing(false);setShowExample(false);},[work]);
        return <section ref={sectionRef} className="ux-profile-work-group" aria-labelledby={titleId}>
            <header className="ux-profile-work-heading"><div><h4 id={titleId}>{work.title}</h4><p>{work.rows.length} {work.rows.length===1?'cita':'citas'} · {cards.length} {cards.length===1?'programa':'programas'}</p></div><div className="ux-profile-work-actions">{hasExample&&<button type="button" className="ux-profile-compare-toggle" aria-expanded={showExample} aria-controls={titleId+'-programs'} onClick={()=>setShowExample(!showExample)}>{showExample?'Ocultar ejemplo de tags':'Ver ejemplo de tags'}</button>}{cards.length>1&&<button type="button" className="ux-profile-compare-toggle" aria-expanded={choosing} onClick={()=>{setChoosing(!choosing);setChosen([]);}}>{choosing?'Cancelar comparación':'Comparar cátedras'}</button>}</div></header>
            {hasExample&&showExample&&<div className="ux-profile-example-toolbar"><span id={titleId+'-example-note'} role="note">{sampleLabel}</span><button type="button" className="ux-profile-compare-toggle" onClick={()=>onCompare({cards:examples,title:'El capital · El fetichismo de la mercancía',illustrative:true})}>Comparar ejemplos</button></div>}
            {choosing&&<div className="ux-profile-toolbar"><p>Elegí dos programas de esta obra.</p><button type="button" className="ux-button" disabled={chosen.length!==2} onClick={()=>onCompare({cards:cards.filter(card=>chosen.includes(card.id)),title:work.title})}>Comparar {chosen.length}/2</button></div>}
            <div className="ux-profile-programs" id={titleId+'-programs'}>{cards.map(card=><article key={card.id}>
                <header><div><h5>{card.subject}<span> · {card.chair}</span></h5><p>Programa {card.year||'sin año'}</p></div>{choosing&&<label className="ux-profile-choose"><input type="checkbox" aria-label={'Comparar '+card.subject+' · '+card.chair} checked={chosen.includes(card.id)} disabled={chosen.length===2&&!chosen.includes(card.id)} onChange={()=>setChosen(previous=>previous.includes(card.id)?previous.filter(id=>id!==card.id):[...previous,card.id])}/>Comparar</label>}</header>
                <div className="ux-profile-references">{card.rows.map(row=><Citation key={row.id} row={row} example={hasExample&&showExample?exampleFor(row):null} exampleNoteId={titleId+'-example-note'}/>)}</div>
            </article>)}</div>
        </section>;
    }
    function AuthorProfile({author,rows,context,initialWork='',onOpen,Dialog}) {
        const works=useMemo(()=>groupWorks(rows),[rows]);
        const [jump,setJump]=useState(initialWork),[comparison,setComparison]=useState(null);
        const workRefs=useRef(new Map()),topRef=useRef(null);
        const counts=useMemo(()=>({subjects:new Set(rows.map(row=>row.materiaKey)).size,chairs:new Set(rows.map(row=>row.catedraKey)).size}),[rows]);
        const jumpTo=key=>{
            setJump(key);
            const element=key?workRefs.current.get(key):topRef.current;
            element?.scrollIntoView({block:'start'});
        };
        useEffect(()=>{if(initialWork)jumpTo(initialWork);},[initialWork]);
        const isMarx=D.normalize(author.name)===D.normalize('Marx, Karl');
        return <div className="ux-author-profile">
            <div ref={topRef} className="ux-profile-header"><div><h3>{author.name}</h3><p className="ux-muted">{context}</p></div>{onOpen&&<button type="button" className="ux-button ux-button-primary" onClick={()=>onOpen(works.some(item=>item.key===jump)?jump:'')}>Abrir en Autores <span aria-hidden="true">↗</span></button>}</div>
            <div className="ux-profile-overview" aria-label="Total del recorte"><strong>{rows.length} {rows.length===1?'cita':'citas'}</strong><span>{works.length} {works.length===1?'obra':'obras'} · {counts.subjects} {counts.subjects===1?'materia':'materias'} · {counts.chairs} {counts.chairs===1?'cátedra':'cátedras'}</span></div>
            {!rows.length?<p className="ux-local-empty">Este autor no tiene referencias en el recorte elegido. Podés cambiar los filtros.</p>:<>
            <div className="ux-profile-reading-header"><h4>Todas las citas del recorte</h4>{works.length>1&&<label className="ux-profile-work">Ir a una obra<select aria-label="Ir a una obra" value={works.some(item=>item.key===jump)?jump:''} onChange={event=>jumpTo(event.target.value)}><option value="">Todas las obras ({works.length})</option>{works.map(item=><option key={item.key} value={item.key}>{item.title}</option>)}</select></label>}</div>
            <p className="ux-profile-pending">Enfoques por unidad: pendientes de codificación.</p>
            <div className="ux-profile-works">{works.map(work=><WorkSection key={work.key} work={work} isMarx={isMarx} sectionRef={element=>{if(element)workRefs.current.set(work.key,element);else workRefs.current.delete(work.key);}} onCompare={setComparison}/>)}</div>
            </>}
            {comparison&&<Comparison {...comparison} Dialog={Dialog} onClose={()=>setComparison(null)}/>}
        </div>;
    }
    window.GinoAuthorProfile=AuthorProfile;
})();

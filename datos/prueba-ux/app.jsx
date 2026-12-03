/* UX experiment: original visualizations, reorganized navigation. */
(function () {
    const { useState, useEffect, useMemo, useRef } = React;
    const D = window.GinoMonitorData;
    const S = window.GinoMonitorSources;
    const Charts = window.GinoOriginalCharts;
    const fmt = value => Number(value || 0).toLocaleString('es-AR');
    const catName = id => S.categories.find(item => item.id === id)?.label || id;
    // Match the outlined icons already used in the original monitor.
    const iconDrawings = {
        hub: <><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/></>,
        bar_chart: <><path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/></>,
        info: <><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></>,
        close: <path d="m18 6-12 12M6 6l12 12"/>,
        search: <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></>,
        expand_more: <path d="m6 9 6 6 6-6"/>,
        calendar_month: <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>
    };
    const Icon = ({ children }) => {
        const component={menu_book:SummaryBookOpen,library_books:SummaryBookOpen,groups:SummaryUsers,school:SummaryLayers}[children];
        const drawing=iconDrawings[children];
        return <span className={'material-symbols-outlined'+(component||drawing?' ux-ui-icon':'')} aria-hidden="true">{component?React.createElement(component):drawing?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{drawing}</svg>:children}</span>;
    };
    const Button = ({ children, className = '', ...props }) => <button type="button" className={`ux-button ${className}`} {...props}>{children}</button>;

const SummaryBookOpen = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>;
const SummaryUsers = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>;
const SummaryLayers = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>;
const SummaryBriefcase = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>;
const SummaryBarChart3 = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 3v18h18"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path></svg>;
const SummaryPieChartIcon = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path></svg>;

    function Dialog({ title, children, onClose, className = '' }) {
        const titleId=React.useId();
        const ref = useRef(null);
        useEffect(() => {
            const element = ref.current, previous = document.activeElement;
            element.showModal();
            document.body.classList.add('modal-open');
            const cancel = event => { event.preventDefault(); event.stopPropagation(); onClose(); };
            const trap = event => {
                if (event.key !== 'Tab' || event.target.closest('dialog') !== element) return;
                const items = [...element.querySelectorAll('button,input,select,summary,a[href],[tabindex="0"]')].filter(item => !item.disabled && item.closest('dialog')===element && item.getClientRects().length);
                const first = items[0], last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            };
            element.addEventListener('cancel', cancel); element.addEventListener('keydown', trap);
            return () => { element.close(); if(!document.querySelector('dialog[open]'))document.body.classList.remove('modal-open'); element.removeEventListener('cancel', cancel); element.removeEventListener('keydown', trap); previous?.focus(); };
        }, []);
        return <dialog ref={ref} className={'ux-dialog '+className} aria-labelledby={titleId} onClick={event => { if (event.target === ref.current) onClose(); }}><header><h2 id={titleId}>{title}</h2><button type="button" aria-label="Cerrar diálogo" onClick={onClose} autoFocus><Icon>close</Icon></button></header><div className="ux-dialog-body">{children}</div></dialog>;
    }


    function usePickerDismiss() {
        const ref = useRef(null);
        useEffect(() => {
            const outside = event => { if (!ref.current?.contains(event.target)) ref.current?.removeAttribute('open'); };
            const escape = event => { const element=ref.current; if(event.key==='Escape' && element?.open){element.removeAttribute('open');if(element.getClientRects().length)element.querySelector('summary').focus();} };
            document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
            return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
        },[]);
        return ref;
    }
    function BasePicker({values,onChange,context}) {
        const ref=usePickerDismiss();
        const available=S.categories.filter(category=>S.sources.some(source=>source.category===category.id));
        const caption=values.length?values.map(catName).join(' + '):'Ninguna seleccionada';
        return <details ref={ref} className="ux-base-picker ux-picker-control"><summary aria-label={'Bases de '+context}><Icon>library_books</Icon><span><b>Bases</b><small title={caption}>{caption}</small></span><Icon>expand_more</Icon></summary><div className="ux-base-menu"><strong>Bases bibliográficas</strong><div className="ux-filter-actions"><button type="button" onClick={()=>onChange(available.map(item=>item.id))}>Todas</button><button type="button" onClick={()=>onChange([])}>Ninguna</button></div>{S.categories.map(category=>{const enabled=available.some(item=>item.id===category.id);return <label key={category.id}><input type="checkbox" disabled={!enabled} checked={values.includes(category.id)} onChange={()=>onChange(values.includes(category.id)?values.filter(id=>id!==category.id):S.categories.map(item=>item.id).filter(id=>values.includes(id)||id===category.id))}/><span>{category.label}{!enabled&&<small>Próximamente</small>}</span></label>;})}<Button onClick={()=>ref.current.removeAttribute('open')}>Listo</Button></div></details>;
    }
    function ScopePicker({label,icon,options,values,onChange,context}) {
        const ref=usePickerDismiss();const [query,setQuery]=useState('');
        const count=values===null?options.length:options.filter(item=>values.has(item.id)).length;
        const filtered=options.filter(item=>D.normalize(item.label+' '+(item.detail||'')).includes(D.normalize(query)));
        return <details ref={ref} className="ux-scope-picker ux-picker-control"><summary aria-label={label+' de '+context}><Icon>{icon}</Icon><span><b>{label}</b><small>{values===null?'Todas':count+' seleccionadas'}</small></span><Icon>expand_more</Icon></summary><div className="ux-scope-menu"><label className="ux-picker-search"><Icon>search</Icon><input aria-label={'Buscar '+label.toLowerCase()+' de '+context} placeholder={'Buscar '+label.toLowerCase()+'…'} value={query} onChange={event=>setQuery(event.target.value)}/></label><div className="ux-filter-actions"><button type="button" onClick={()=>onChange(null)}>Todas</button><button type="button" onClick={()=>onChange(new Set())}>Ninguna</button><b>{count} de {options.length}</b></div><div className="ux-picker-options">{filtered.map(item=><label key={item.id}><input type="checkbox" checked={values===null||values.has(item.id)} onChange={()=>{const next=values===null?new Set(options.map(option=>option.id)):new Set(values);if(next.has(item.id))next.delete(item.id);else next.add(item.id);onChange(next.size===options.length?null:next);}}/><span>{item.label}{item.detail&&<small>{item.detail}</small>}</span></label>)}{!filtered.length&&<p className="ux-muted">Sin resultados.</p>}</div><Button onClick={()=>ref.current.removeAttribute('open')}>Listo</Button></div></details>;
    }
    function useCorpusScope(status,categories,subjects,chairs) {
        const baseRows=useMemo(()=>categories.flatMap(id=>status[id]?.rows||[]),[status,categories]);
        const subjectOptions=useMemo(()=>[...new Map(baseRows.map(row=>[row.materiaKey,{id:row.materiaKey,label:row.materia,detail:catName(row.category)}])).values()].sort((a,b)=>a.label.localeCompare(b.label,'es')),[baseRows]);
        const subjectRows=useMemo(()=>baseRows.filter(row=>subjects===null||subjects.has(row.materiaKey)),[baseRows,subjects]);
        const chairOptions=useMemo(()=>{const map=new Map();subjectRows.forEach(row=>{const previous=map.get(row.catedraKey);if(!previous||(row.year||0)>previous.year)map.set(row.catedraKey,{id:row.catedraKey,label:row.catedra,detail:row.materia,year:row.year||0});});return [...map.values()].sort((a,b)=>a.label.localeCompare(b.label,'es'));},[subjectRows]);
        const rows=useMemo(()=>subjectRows.filter(row=>chairs===null||chairs.has(row.catedraKey)),[subjectRows,chairs]);
        return {baseRows,subjectOptions,chairOptions,rows};
    }
    function ScopeControls({context,scope,categories,subjects,chairs,onBases,onSubjects,onChairs,yearControl}) {
        return <div className={'ux-local-filters'+(yearControl?' ux-map-filters':'')} role="group" aria-label={'Filtros de '+context}><BasePicker context={context} values={categories} onChange={onBases}/><ScopePicker context={context} label="Materias" icon="school" options={scope.subjectOptions} values={subjects} onChange={onSubjects}/><ScopePicker context={context} label="Cátedras" icon="groups" options={scope.chairOptions} values={chairs} onChange={onChairs}/>{yearControl}</div>;
    }
    function CorpusState({loading,scope,categories,onRetry}) {
        if(loading&&!scope.baseRows.length)return <div className="loader ux-tab-loading" role="status" aria-live="polite"><div className="spinner" aria-hidden="true"/><p>Cargando programas</p></div>;
        if(!categories.length)return <div className="ux-local-empty">Elegí al menos una base bibliográfica.</div>;
        if(!scope.baseRows.length)return <div className="ux-local-empty"><p>No se pudo cargar esta base.</p><Button onClick={onRetry}>Reintentar</Button></div>;
        return null;
    }
    function OfferingWarning({categories,map=false}) {
        const offerings=S.categories.filter(category=>categories.includes(category.id)&&S.sources.some(source=>source.category===category.id&&source.offeringYear===2026));
        if(!offerings.length)return null;
        return <div className={'ux-specials-warning'+(map?' ux-map-specials-warning':'')} role="note"><Icon>info</Icon><p><strong>{offerings.map(item=>item.label).join(' y ')} · Oferta 2026.</strong> La base se codificó a partir de los programas de la oferta de 2026. La rotación de la oferta no permite reconstruir un seguimiento diacrónico comparable; las fechas de los programas no reconstruyen la oferta de cada año.</p></div>;
    }
    function MapYearPicker({years,value,onChange,label='Año del mapa'}) {
        const id=React.useId();
        return <label className="ux-year-picker" htmlFor={id}><Icon>calendar_month</Icon><span>{label}</span><select id={id} value={value||''} disabled={!years.length} onChange={event=>onChange(event.target.value)}>{!years.length&&<option value="">—</option>}{years.map(year=><option key={year} value={year}>{year}</option>)}</select><Icon>expand_more</Icon></label>;
    }
    function MapCoverage({rows,years,year}) {
        const ref=useRef(null);
        const coverage=useMemo(()=>window.GinoMapCoverage.byYear(rows,years),[rows,years]);
        const current=coverage.find(item=>item.year===Number(year));
        const partial=Number(year)<2017;
        function revealYear() {
            if(!ref.current?.open)return;
            const scroll=ref.current.querySelector('.ux-coverage-table-scroll'), selected=scroll?.querySelector('.ux-coverage-selected');
            if(selected)scroll.scrollTop+=selected.getBoundingClientRect().top-scroll.getBoundingClientRect().top-scroll.clientHeight/2+selected.clientHeight/2;
        }
        useEffect(revealYear,[year]);
        return <details ref={ref} onToggle={revealYear} className={'ux-map-coverage'+(partial?' ux-coverage-partial':'')}><summary><Icon>{partial?'info':'fact_check'}</Icon><span><b>{fmt(current?.represented)} {current?.represented===1?'programa':'programas'} de Obligatorias en el mapa</b><small>{partial?'Cobertura parcial · mejor comparabilidad desde 2017':'Mejor comparabilidad desde 2017'}</small></span><span className="ux-coverage-link">Ver cobertura<Icon>expand_more</Icon></span></summary><div className="ux-coverage-detail"><p>La disponibilidad de programas de Obligatorias disminuye al acercarse a 2005: faltan programas y la cobertura es parcial. Desde 2017 hay una mejor comparabilidad.</p><p>Se cuenta un programa por cátedra y año. Si no hay una nueva versión, el mapa utiliza la última disponible de un año anterior. Los totales corresponden a las materias y cátedras elegidas.</p><div className="ux-coverage-table-scroll" tabIndex="0" role="region" aria-label="Cobertura anual de Obligatorias"><table><thead><tr><th scope="col">Año</th><th scope="col">De ese año</th><th scope="col">De años anteriores</th><th scope="col">En el mapa</th></tr></thead><tbody>{coverage.map(item=><tr key={item.year} className={item.year===Number(year)?'ux-coverage-selected':''}><th scope="row">{item.year}{item.year===Number(year)&&<span className="sr-only"> · Seleccionado</span>}</th><td>{fmt(item.published)}</td><td>{fmt(item.carried)}</td><td>{fmt(item.represented)}</td></tr>)}</tbody></table></div></div></details>;
    }

    function App() {
        const [section, setSection] = useState('programas');
        const [tool, setTool] = useState('mapa');
        const [categories, setCategories] = useState(['obligatorias']);
        const [subjects, setSubjects] = useState(null);
        const [chairs, setChairs] = useState(null);
        const [quotationCategories,setQuotationCategories]=useState(['obligatorias']);
        const [quotationSubjects,setQuotationSubjects]=useState(null);
        const [quotationChairs,setQuotationChairs]=useState(null);
        const [year, setYear] = useState('latest');
        const [quotationYear, setQuotationYear] = useState('latest');
        const [mode, setMode] = useState('authors');
        const [wideMapAccepted, setWideMapAccepted] = useState(false);
        const [profileCategories,setProfileCategories]=useState(['obligatorias']);
        const [profileSubjects,setProfileSubjects]=useState(null),[profileChairs,setProfileChairs]=useState(null);
        const [profileYear,setProfileYear]=useState('latest'),[profileAuthor,setProfileAuthor]=useState(null);
        const [profileQuery,setProfileQuery]=useState('');
        const [status, setStatus] = useState({});
        const [loading, setLoading] = useState(true);
        const [dialog, setDialog] = useState(null);




        const [authorQuery, setAuthorQuery] = useState('');
        const [selectedAuthors, setSelectedAuthors] = useState([]);
        const [composition, setComposition] = useState('authors');
        const [citationLimit, setCitationLimit] = useState(30);
        const request = useRef(null);
        const quotationRail = useRef(null);
        async function load() {
            request.current?.abort();
            const controller = new AbortController(); request.current = controller;
            setLoading(true);
            const results = await Promise.allSettled(S.sources.map(source => S.loadSource(source, controller.signal)));
            if (controller.signal.aborted) return;
            setStatus(previous => {
                const next = { ...previous };
                results.forEach((result, index) => {
                    const source = S.sources[index];
                    next[source.category] = result.status === 'fulfilled' ? result.value : { ...previous[source.category], error: result.reason.message };
                });
                return next;
            });
            setLoading(false);
        }
        useEffect(() => { load(); return () => request.current?.abort(); }, []);
        useEffect(() => {
            document.getElementById('reviews-panel').hidden = section !== 'resenas';
            if (section === 'resenas') window.GinoReviews?.load();
        }, [section]);

        const mapScope=useCorpusScope(status,categories,subjects,chairs);
        const quoteScope=useCorpusScope(status,quotationCategories,quotationSubjects,quotationChairs);
        const profileScope=useCorpusScope(status,profileCategories,profileSubjects,profileChairs);
        const {baseRows,subjectOptions}=mapScope;
        const scoped=mapScope.rows;
        const quotationScoped=quoteScope.rows;
        const years = useMemo(() => {
            const dates=S.sources.flatMap(source=>status[source.category]?.rows||[]).map(row=>row.year).filter(Boolean);
            if(!dates.length)return [];
            const first=Math.min(...dates),last=Math.max(...dates);
            return Array.from({length:last-first+1},(_,index)=>last-index);
        }, [status]);
        const analysisYear = year === 'latest' ? years[0] : year;
        const activeRows = useMemo(() => D.activeRows(scoped, analysisYear || 'all'), [scoped, analysisYear]);
        const mandatoryScope=useMemo(()=>scoped.filter(row=>row.category==='obligatorias'),[scoped]);
        const profileAnalysisYear=profileYear==='latest'?years[0]:profileYear;
        const profileRows=useMemo(()=>D.activeRows(profileScope.rows,profileAnalysisYear||'all'),[profileScope.rows,profileAnalysisYear]);
        const profileOptions=useMemo(()=>[...new Map(profileRows.flatMap(row=>row.authors.map(author=>[author.key,author]))).values()].sort((a,b)=>a.name.localeCompare(b.name,'es')),[profileRows]);
        const selectedProfileRows=useMemo(()=>profileRows.filter(row=>row.authors.some(author=>author.key===profileAuthor?.key)),[profileRows,profileAuthor]);
        const mapRows = useMemo(() => window.GinoMapWorks.groupRowsByTitle(activeRows), [activeRows]);
        const allRows = useMemo(() => S.sources.flatMap(source => status[source.category]?.rows || []), [status]);
        const stats = useMemo(() => D.summarize(allRows), [allRows]);

        const scopeText = `${categories.map(catName).join(' + ') || 'Sin bases seleccionadas'} · ${subjects === null ? 'Todas las materias' : subjects.size + ' materias seleccionadas'}${chairs !== null ? ' · ' + chairs.size + ' cátedras seleccionadas' : ''}`;

        const selectedErrors = (tool==='mapa'?categories:tool==='autores'?profileCategories:quotationCategories).filter(id=>status[id]?.error);
        const activeSubjects = new Set(activeRows.map(row => row.materiaKey)).size;

        const authorOptions = useMemo(() => {
            const names = new Map();
            quotationScoped.forEach(row => row.authors.forEach(author => names.set(author.key, author.name)));
            return [...names].map(([key, name]) => ({ key, name })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
        }, [quotationScoped]);
        const nameByKey = useMemo(() => new Map(authorOptions.map(author => [author.key, author.name])), [authorOptions]);
        const visibleAuthors = selectedAuthors.filter(key => nameByKey.has(key));
        const evolution = useMemo(() => {
            const dates = quotationScoped.map(row => row.year).filter(Boolean);
            if (!dates.length) return [];
            const result = [];
            for (let y = Math.min(...dates); y <= Math.max(...dates); y++) {
                const rows = D.activeRows(quotationScoped, y), counts = {};
                rows.forEach(row => row.authors.forEach(author => {
                    const name = nameByKey.get(author.key) || author.name;
                    counts[name] = (counts[name] || 0) + 1;
                }));
                result.push({ year: String(y), rows, texts: rows.length, authors: Object.keys(counts).length, counts });
            }
            return result;
        }, [quotationScoped, nameByKey]);
        const quotationAnalysisYear = evolution.some(point => point.year === String(quotationYear)) ? String(quotationYear) : evolution.at(-1)?.year;
        const evolutionPoint = evolution.find(point => point.year === quotationAnalysisYear);
        useEffect(() => {
            const rail=quotationRail.current, selected=rail?.querySelector('[aria-pressed="true"]');
            if(tool==='cotizacion' && section==='programas' && rail?.clientWidth && selected) rail.scrollLeft += selected.getBoundingClientRect().left - rail.getBoundingClientRect().left - rail.clientWidth/2 + selected.clientWidth/2;
        },[quotationAnalysisYear,evolution,tool,section]);
        const compositionRows = evolutionPoint?.rows || [];
        const compositionData = useMemo(() => {
            if (composition === 'gender') return Object.entries(D.summarize(compositionRows).genders).map(([name, count], index) => ({ name, count, color: ['#10b981', '#94a3b8', '#e2e8f0'][index] })).filter(item => item.count);
            const counts = new Map();
            compositionRows.forEach(row => row.authors.forEach(author => { const name = nameByKey.get(author.key) || author.name; counts.set(name, (counts.get(name) || 0) + 1); }));
            return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
        }, [compositionRows, composition, nameByKey]);
        const maxVolume = Math.max(1, ...evolution.map(point => Math.max(point.texts, point.authors)));
        const editorials = useMemo(() => D.summarize(compositionRows).editorials.slice(0, 15), [compositionRows]);
        const bridges = useMemo(() => D.buildConnections(mapRows, mode, 'catedra').entities.slice(0, 8), [mapRows, mode]);
        const subjectConnections=useMemo(()=>D.buildConnections(mapRows,mode,'materia'),[mapRows,mode]);
        const subjectNames=useMemo(()=>new Map(subjectConnections.groups.map(group=>[group.id,group.label])),[subjectConnections]);
        const topPairs=subjectConnections.connections.slice(0,6);
        function inspectPair(pair) {
            const entities=new Map(subjectConnections.entities.map(entity=>[entity.id,entity]));
            const ids=new Set(pair.entityIds.flatMap(id=>entities.get(id)?.rowIds||[]));
            inspect(subjectNames.get(pair.from)+' ↔ '+subjectNames.get(pair.to),activeRows.filter(row=>ids.has(row.id)&&(row.materiaKey===pair.from||row.materiaKey===pair.to)),pair.count+' '+(mode==='texts'?'textos':'autores')+' compartidos · Año '+analysisYear);
        }


        function changeBases(values) { setCategories(values); setSubjects(null); setChairs(null); setWideMapAccepted(false); }
        function inspect(title, rows, detail = scopeText) { setCitationLimit(30); setDialog({ kind: 'citations', title, rows, detail }); }
        function openAuthor(author,rows,sourceScope,sourceYear,sourceCategories,sourceSubjects,sourceChairs) {
            setDialog({kind:'author',author,rows:rows.filter(row=>row.authors.some(item=>item.key===author.key)),detail:sourceScope,year:sourceYear,categories:[...sourceCategories],subjects:sourceSubjects===null?null:new Set(sourceSubjects),chairs:sourceChairs===null?null:new Set(sourceChairs)});
        }
        function inspectEntity(entity) {
            if(mode==='authors'){
                const author=activeRows.flatMap(row=>row.authors).find(item=>item.key===entity.id||item.name===entity.label);
                if(author){openAuthor(author,activeRows,scopeText+' · Año '+analysisYear,analysisYear,categories,subjects,chairs);return;}
            }
            const ids=new Set(entity.rowIds);inspect(entity.label,activeRows.filter(row=>ids.has(row.id)),scopeText+' · Mapa: '+analysisYear);
        }
        function openInAuthors(work) {
            setProfileCategories(dialog.categories);setProfileSubjects(dialog.subjects);setProfileChairs(dialog.chairs);setProfileYear(String(dialog.year));
            setProfileAuthor({...dialog.author,work});setProfileQuery('');setDialog(null);setTool('autores');
            requestAnimationFrame(()=>document.getElementById('ux-authors-title')?.focus({preventScroll:Boolean(work)}));
        }
        function inspectAuthor(name, targetYear) {
            const rows = D.activeRows(quotationScoped, targetYear);
            const author=rows.flatMap(row=>row.authors).find(item=>item.name===name);
            if(author)openAuthor(author,rows,quotationCategories.map(catName).join(' + ')+' · Año '+targetYear,targetYear,quotationCategories,quotationSubjects,quotationChairs);
        }
        function tabKeys(event, items, current, choose, prefix) {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault(); const index = items.indexOf(current);
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length;
            choose(items[next]); document.getElementById(prefix + items[next])?.focus();
        }

        return <div className="ux-app">
            <nav className="ux-primary-tabs" role="tablist" aria-label="Secciones de Datos" onKeyDown={event => tabKeys(event, ['programas', 'resenas', 'trayectorias'], section, setSection, 'ux-section-')}>
                {[['programas', 'Programas', 'menu_book'], ['resenas', 'Reseñas', 'forum'], ['trayectorias', 'Trayectorias', 'route']].map(([id, label, icon]) => <button type="button" role="tab" id={'ux-section-' + id} aria-selected={section === id} aria-controls={id === 'resenas' ? 'reviews-panel' : 'ux-panel-' + id} tabIndex={section === id ? 0 : -1} key={id} onClick={() => setSection(id)}><Icon>{icon}</Icon><span>{label}</span></button>)}
            </nav>

            <section id="ux-panel-programas" role="tabpanel" aria-labelledby="ux-section-programas" hidden={section !== 'programas'}>
                <div className="ux-section-heading">
                    <div className="ux-heading-copy"><Icon>monitoring</Icon><div><h2>Monitor Sociológico</h2><p>El programa de programas</p></div></div>
                    <button type="button" className="ux-heading-action" onClick={() => setDialog({ kind: 'info' })}><Icon>info</Icon><span>Información del Monitor</span></button>
                </div>

                {loading&&!allRows.length?<div className="ux-overview"><div className="loader ux-tab-loading" role="status" aria-live="polite"><div className="spinner" aria-hidden="true"/><p>Cargando programas</p></div></div>:<>
                <section className="ux-overview" aria-labelledby="ux-global-summary-title">
                    <div className="ux-overview-heading"><SummaryBarChart3 className="h-6 w-6 text-primary"/><h2 id="ux-global-summary-title">Resumen Histórico Global</h2></div>
                    <div className="ux-summary-grid"><div className="ux-stat-cards">{[
                        ['Textos Globales',stats.rows,SummaryBookOpen,'bg-blue-100 text-blue-600'],
                        ['Autores únicos',stats.authors,SummaryUsers,'bg-primaryMuted text-primaryDark'],
                        ['Cantidad de Materias',stats.materias,SummaryLayers,'bg-fuchsia-100 text-fuchsia-600'],
                        ['Cantidad de Cátedras',stats.catedras,SummaryBriefcase,'bg-amber-100 text-amber-600']
                    ].map(([label,value,StatIcon,color])=><div key={label} className="bg-slate-50 border border-slate-100 rounded-xl"><div className={'ux-summary-icon '+color}><StatIcon className="h-6 w-6"/></div><div className="ux-stat-copy"><p>{label}</p><p>{fmt(value)}</p></div></div>)}</div><div className="ux-gender-summary bg-slate-50 border border-slate-100 rounded-xl"><h3><SummaryPieChartIcon className="h-4 w-4 text-emerald-500"/>Distribución de Género</h3><div className="ux-global-gender-chart"><Charts.GenderDonut data={stats.genders}/></div></div></div>
                </section>
                <nav className="ux-tool-tabs" role="tablist" aria-label="Herramientas de Programas" onKeyDown={event => tabKeys(event, ['mapa', 'cotizacion', 'autores'], tool, setTool, 'ux-tool-')}>
                    {[['mapa', 'Mapa', 'hub'], ['cotizacion', 'Bibliografía', 'bar_chart'], ['autores', 'Autores', 'person_search']].map(([id, label, icon]) => <button type="button" role="tab" key={id} id={'ux-tool-' + id} aria-selected={tool === id} aria-controls={'ux-tool-panel-' + id} tabIndex={tool === id ? 0 : -1} onClick={() => setTool(id)}><Icon>{icon}</Icon>{label}</button>)}
                </nav>

                {selectedErrors.map(id => <div className="ux-notice" role="alert" key={id}><p>No se pudo actualizar {catName(id)}. {status[id].error}{status[id].rows ? ' Conservamos la carga anterior de esta sesión.' : ''}</p><Button onClick={load} disabled={loading}>Reintentar</Button></div>)}
                    <section id="ux-tool-panel-mapa" role="tabpanel" aria-labelledby="ux-tool-mapa" hidden={tool !== 'mapa'} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
                        <div className="ux-map-controls">
                        <div className="ux-map-heading"><div><h2 className="text-xl font-bold text-dark m-0">Mapa Epistemológico Institucional</h2><p className="text-sm text-slate-500 mt-1 m-0">Áreas temáticas, materias, cátedras y {mode === 'authors' ? 'autores' : 'textos'} que funcionan como puentes.</p></div></div>
                        <ScopeControls context="Mapa" scope={mapScope} categories={categories} subjects={subjects} chairs={chairs} onBases={changeBases} onSubjects={value=>{setSubjects(value);setChairs(null);setWideMapAccepted(false);}} onChairs={value=>{setChairs(value);setWideMapAccepted(false);}} yearControl={<MapYearPicker years={years} value={analysisYear} onChange={setYear}/>}/>
                        <div className="ux-switch ux-map-mode" role="group" aria-label="Conectores del mapa"><button type="button" aria-pressed={mode === 'authors'} onClick={() => setMode('authors')}>Autores</button><button type="button" aria-pressed={mode === 'texts'} onClick={() => setMode('texts')}>Textos</button></div>
                        </div>
                        {categories.includes('obligatorias')&&baseRows.length>0&&<MapCoverage rows={mandatoryScope} years={years} year={analysisYear}/>}
                        {baseRows.length>0&&<OfferingWarning categories={categories} map/>}
                        <CorpusState loading={loading} scope={mapScope} categories={categories} onRetry={load}/>
                        {baseRows.length>0&&<>
                        {activeSubjects > 20 && !wideMapAccepted ? <div className="ux-wide-map"><Icon>hub</Icon><h3>Esta selección reúne {activeSubjects} materias</h3><p>Para explorar los puentes con comodidad, podés elegir algunas materias. También podés abrir la red completa, con todos sus nodos y su movimiento.</p><div><Button className="ux-button-primary" onClick={()=>{const picker=document.querySelector('#ux-tool-panel-mapa .ux-scope-picker');picker?.setAttribute('open','');picker?.querySelector('input')?.focus();}}>Elegir materias</Button><Button onClick={() => setWideMapAccepted(true)}>Ver red completa</Button></div></div> : <window.GinoOriginalMap rows={mapRows} mode={mode} onEntityClick={inspectEntity} active={section === 'programas' && tool === 'mapa'} />}
                        <p className="ux-map-help">Arrastrá los nodos, acercate con la rueda y hacé clic en {mode === 'authors' ? 'un autor' : 'un texto'} para ver sus citas. </p>
                        {activeRows.length > 0 && !bridges.length && <p className="ux-muted">No hay {mode === 'texts' ? 'textos coincidentes' : 'autores compartidos'} entre las cátedras de este recorte. Podés elegir otras materias o cambiar el año.</p>}
                        {!activeRows.length && <p className="ux-muted">No hay programas vigentes para este año y recorte. Podés cambiar el año o quitar los filtros.</p>}
                        <div className="ux-map-insights">
                            <section className="ux-ranking" aria-labelledby="ux-bridge-ranking"><h3 id="ux-bridge-ranking">{mode==='authors'?'Autores':'Textos'} con más conexiones</h3><div className="ux-bridge-list">{bridges.map((entity,index)=><button type="button" key={entity.id} onClick={()=>inspectEntity(entity)}><small>{index+1}</small><span>{entity.label}</span><b>{entity.groupIds.length}<small>cátedras</small></b></button>)}</div>{!bridges.length&&<p className="ux-muted">No hay conectores en este recorte.</p>}</section>
                            <section className="ux-ranking" aria-labelledby="ux-pair-ranking"><h3 id="ux-pair-ranking">Materias con más coincidencias</h3><div className="ux-pair-list">{topPairs.map((pair,index)=><button type="button" key={pair.id} onClick={()=>inspectPair(pair)}><small>{index+1}</small><span>{subjectNames.get(pair.from)}<em>↔</em>{subjectNames.get(pair.to)}</span><b>{pair.count}<small>{mode==='authors'?'autores':'textos'}</small></b></button>)}</div>{!topPairs.length&&<p className="ux-muted">No hay coincidencias entre materias en este recorte.</p>}</section>
                        </div>
                        </>}

                    </section>

                    <section id="ux-tool-panel-cotizacion" role="tabpanel" aria-labelledby="ux-tool-cotizacion" hidden={tool !== 'cotizacion'} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
                        <div className="mb-6"><h2 className="text-xl font-bold text-dark m-0">Bibliografía de los programas</h2><p className="text-sm text-slate-500 mt-1 m-0">Composición de los programas, evolución de los autores y editoriales más leídas.</p></div>
                        <ScopeControls context="Bibliografía" scope={quoteScope} categories={quotationCategories} subjects={quotationSubjects} chairs={quotationChairs} onBases={values=>{setQuotationCategories(values);setQuotationSubjects(null);setQuotationChairs(null);}} onSubjects={value=>{setQuotationSubjects(value);setQuotationChairs(null);}} onChairs={setQuotationChairs}/>
                        <CorpusState loading={loading} scope={quoteScope} categories={quotationCategories} onRetry={load}/>
                        {quoteScope.baseRows.length>0&&<>
                        <div className="ux-evolution-grid"><div className="min-w-0">
                            <div className="ux-author-search"><label><span className="ux-quotation-title">Cotización de autores</span><input aria-label="Buscar autor para cotización" placeholder="Buscar por nombre o apellido…" value={authorQuery} onChange={event => setAuthorQuery(event.target.value)} /></label>{authorQuery && <div className="ux-author-options">{authorOptions.filter(author => !visibleAuthors.includes(author.key) && D.normalize(author.name).includes(D.normalize(authorQuery))).slice(0, 8).map(author => <button type="button" key={author.key} disabled={visibleAuthors.length >= 6} onClick={() => { setSelectedAuthors([...visibleAuthors, author.key]); setAuthorQuery(''); }}>{author.name}</button>)}{visibleAuthors.length >= 6 && <p>Podés comparar hasta seis autores.</p>}</div>}</div>
                            <div className="ux-author-chips">{visibleAuthors.map((key, index) => <button type="button" key={key} style={{ color: Charts.colors[index] }} onClick={() => setSelectedAuthors(visibleAuthors.filter(item => item !== key))} aria-label={'Quitar ' + nameByKey.get(key)}>{nameByKey.get(key)} <Icon>close</Icon></button>)}</div>
                            <OfferingWarning categories={quotationCategories}/>
                            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex items-center justify-center relative w-full overflow-hidden"><Charts.AuthorEvolutionLineChart selectedAuthors={visibleAuthors.map(key => nameByKey.get(key))} evolution={evolution} yearlyDataMap={Object.fromEntries(evolution.map(point => [point.year, point.counts]))} onNodeClick={(name, y) => { setQuotationYear(String(y)); inspectAuthor(name, y); }} /></div>
                            <h3 className="text-sm font-bold text-dark mt-6 mb-2">Año de composición y editoriales</h3><p className="ux-muted">Elegí un año para ver su composición y sus editoriales. La curva de autores conserva todo el histórico; el mapa tiene su propio año.</p>
                            <div ref={quotationRail} className="ux-timeline" role="group" aria-label="Año de composición y editoriales">{evolution.map(point => <button type="button" key={point.year} aria-label={point.year+': '+point.texts+' textos vigentes, '+point.authors+' autores únicos'} title={point.year+': '+fmt(point.texts)+' textos · '+fmt(point.authors)+' autores únicos'} aria-pressed={String(quotationAnalysisYear) === point.year} onClick={() => setQuotationYear(point.year)}><b>{fmt(point.texts)}</b><span className="ux-timeline-track"><i className="ux-text-volume" style={{ height: (point.texts / maxVolume * 100)+'%' }} /><i className="ux-author-volume" style={{ height: (point.authors / maxVolume * 100)+'%' }} /></span><small>{point.year}</small></button>)}</div>
                            <div className="ux-timeline-legend" aria-label="Referencia de colores"><span><i className="ux-key-texts"/>Textos vigentes</span><span><i className="ux-key-authors"/>Autores únicos vigentes</span></div>
                        </div><div className="bg-slate-50 rounded-xl p-5 border border-slate-100 min-w-0"><h3 className="text-sm font-bold text-dark text-center mb-2">Composición del Programa</h3><div className="text-center mb-4"><span className="text-xs font-bold text-primary bg-primaryLight px-3 py-1 rounded-full inline-block">{'Año ' + (quotationAnalysisYear || '—')}</span></div><div className="ux-switch ux-composition-switch"><button type="button" aria-pressed={composition === 'authors'} onClick={() => setComposition('authors')}>Autores</button><button type="button" aria-pressed={composition === 'gender'} onClick={() => setComposition('gender')}>Género</button></div><Charts.CompositionPie data={compositionData} onAuthorClick={composition === 'authors' ? name => inspectAuthor(name, quotationAnalysisYear) : undefined} /></div></div>
                    <section className="ux-inline-editorials" aria-labelledby="ux-editorials-title">
                        <div className="mb-6"><h3 id="ux-editorials-title" className="text-lg font-bold text-dark m-0">Editoriales Más Leídas · {quotationAnalysisYear || '—'}</h3><p className="text-sm text-slate-500 mt-1 m-0">Las editoriales de los programas incluidos en la base, el año y las materias que elegiste.</p></div>
                        <div className="ux-editorials bg-slate-50 rounded-xl p-5 border border-slate-100">{editorials.length ? editorials.map(item => <div key={item.name} className="flex items-center group gap-3 mb-4"><span className="ux-editorial-name text-xs font-medium text-slate-700">{item.name}</span><div className="flex-1 h-3 bg-slate-200/50 rounded-full overflow-hidden"><div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${item.count / editorials[0].count * 100}%` }} /></div><span className="text-xs font-bold text-slate-500 w-10 text-right">{fmt(item.count)}</span></div>) : <p className="ux-muted">No hay editoriales registradas para esta selección.</p>}</div>
                    </section>
                        
                        </>}
                    </section>




                    <section id="ux-tool-panel-autores" role="tabpanel" aria-labelledby="ux-tool-autores" hidden={tool!=='autores'} className="ux-authors-workspace bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6">
                        <h2 id="ux-authors-title" tabIndex="-1" className="text-xl font-bold text-dark mb-2">Autores en los programas</h2><p className="ux-muted mb-6">Explorá sus obras y compará cómo aparecen en los programas.</p>
                        <ScopeControls context="Autores" scope={profileScope} categories={profileCategories} subjects={profileSubjects} chairs={profileChairs} onBases={value=>{setProfileCategories(value);setProfileSubjects(null);setProfileChairs(null);}} onSubjects={value=>{setProfileSubjects(value);setProfileChairs(null);}} onChairs={setProfileChairs} yearControl={<MapYearPicker years={years} value={profileAnalysisYear} onChange={setProfileYear} label="Año de Autores"/>}/>
                        <CorpusState loading={loading} scope={profileScope} categories={profileCategories} onRetry={load}/>
                        <div className="ux-profile-search"><label htmlFor="ux-find-author">Buscar autor</label><input id="ux-find-author" type="search" placeholder="Nombre o apellido…" value={profileQuery} onChange={event=>setProfileQuery(event.target.value)}/>
                        {profileQuery.trim()&&<div className="ux-profile-results" aria-label="Resultados de autores">{profileOptions.filter(author=>D.normalize(author.name).includes(D.normalize(profileQuery))).map(author=><button type="button" key={author.key} onClick={()=>{setProfileAuthor({...author,work:''});setProfileQuery('');}}>{author.name}</button>)}{!profileOptions.some(author=>D.normalize(author.name).includes(D.normalize(profileQuery)))&&<p className="ux-muted">No hay autores con ese nombre en este recorte.</p>}</div>}</div>
                        {profileAuthor?<window.GinoAuthorProfile key={profileAuthor.key+':'+(profileAuthor.work||'')} author={profileAuthor} rows={selectedProfileRows} initialWork={profileAuthor.work} context={profileCategories.map(catName).join(' + ')+' · Año '+profileAnalysisYear} Dialog={Dialog}/>:<div className="ux-profile-empty"><Icon>person_search</Icon><h3>Elegí un autor para explorar sus obras</h3><p>Buscalo por nombre o abrí una ficha desde el mapa o Bibliografía.</p></div>}
                    </section>
                </>}
            </section>

            <section id="ux-panel-trayectorias" role="tabpanel" aria-labelledby="ux-section-trayectorias" hidden={section !== 'trayectorias'}><window.GinoTrajectories active={section === 'trayectorias'}/></section>
            {section === 'resenas' && <div className="ux-reviews-heading ux-section-heading"><div className="ux-heading-copy"><Icon>forum</Icon><div><h2>Reseñas de la carrera</h2><p>Lo que se dice en las experiencias compartidas por estudiantes.</p></div></div></div>}

            {dialog?.kind==='author'&&<Dialog title="Ficha de autor" className="ux-author-drawer" onClose={()=>setDialog(null)}><window.GinoAuthorProfile author={dialog.author} rows={dialog.rows} context={dialog.detail} onOpen={openInAuthors} Dialog={Dialog}/></Dialog>}
            {dialog?.kind === 'citations' && <Dialog title={dialog.title} onClose={() => setDialog(null)}><p className="ux-citation-context">{dialog.detail}</p><p className="ux-muted">{fmt(dialog.rows.length)} registros en esta selección.</p><div className="ux-citations">{dialog.rows.slice(0, citationLimit).map(row => <article key={row.id} className="bg-slate-50 border border-slate-100 rounded-xl p-4"><p>{row.citation || row.textLabel}</p>{row.selection && <small className="ux-citation-selection">Apartado: {row.selection}</small>}<div><span>{row.materia}</span><span>Cátedra: {row.catedra}</span><span>Programa: {row.year || 'Sin año'}</span></div></article>)}</div>{!dialog.rows.length && <p>No hay citas para este año y recorte.</p>}{citationLimit < dialog.rows.length && <Button onClick={() => setCitationLimit(citationLimit + 30)}>Ver más citas</Button>}</Dialog>}

            {dialog?.kind === 'info' && <Dialog title="Sobre el Monitor Sociológico" onClose={() => setDialog(null)}><p>El Monitor Sociológico es una iniciativa del Observatorio Curricular impulsada por la <a href="https://www.sentidoenfuga.com.ar/" target="_blank" rel="noopener noreferrer">Lista 22 · Sentido en Fuga</a>. Explora la bibliografía codificada de programas de Sociología de la UBA.</p><h3>Cómo está organizada esta prueba</h3><p>Programas reúne Mapa, Bibliografía y Autores. Bibliografía incluye la cotización de autores, la composición de programas y las editoriales. Cada herramienta tiene su propia selección de bases, materias y cátedras. El mapa tiene su propio selector de año; en Bibliografía, otro año controla la composición y las editoriales, mientras la curva recorre todo el histórico. Reseñas conserva la nube y las estadísticas de las experiencias estudiantiles. Trayectorias permite explorar combinaciones entre cátedras con perfiles simulados, separados de los datos bibliográficos reales.</p><h3>Cómo leer el mapa</h3><p>Se conservan los nodos de materias, cátedras y autores, sus áreas y sus dinámicas. Cada autor o texto aparece como puente cuando se repite entre al menos dos cátedras. Los nodos se pueden arrastrar y las citas se abren al hacer clic en los conectores.</p><h3>Alcance bibliográfico</h3><p>Los programas se arrastran hasta el siguiente de la misma cátedra. En el mapa, los textos se agrupan por título de la obra, aunque cambien los apartados. Las citas conservan las selecciones originales. Son criterios de exploración de la bibliografía; no confirman la oferta de materias.</p><p>La codificación original contó con Dylan Napolillo, Agostina, Lucía Cattaneo y Camilo. Contacto: <a href="mailto:listaindependiente22@gmail.com">listaindependiente22@gmail.com</a>.</p></Dialog>}
        </div>;
    }
    ReactDOM.createRoot(document.getElementById('ux-root')).render(<App />);
})();

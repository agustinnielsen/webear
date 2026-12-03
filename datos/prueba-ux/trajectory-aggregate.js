/* Public statistics only: no user identifiers or individual course records. */
(function(root,factory){
    const D=typeof module==='object'&&module.exports?require('./trajectories-data.js'):root.GinoTrajectoriesData;
    const R=typeof module==='object'&&module.exports?require('./trajectory-records.js'):root.GinoTrajectoryRecords;
    const api=factory(D,R);if(typeof module==='object'&&module.exports)module.exports=api;else root.GinoTrajectoryAggregate=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(D,R){
    const MINIMUM=5,MAX_COHORTS=20000;
    const pathKey=path=>JSON.stringify(path.map(s=>[s.subject,s.chair]));
    const fail=code=>{throw Object.assign(new Error(code),{code});};
    const cleanCatalog=catalog=>catalog.map(s=>({...D.byId[s.id],catalogId:s.catalogId,chairs:s.chairs.filter(c=>typeof c==='string'&&c.length<=180&&!/[\r\n@<>]/.test(c))}));
    function academicYear(value,publicationYear){
        if(value===null||value===undefined||String(value).trim()==='')return null;
        let n=Number(String(value).trim());if(!Number.isInteger(n))return null;
        if(n>=0&&n<=99)n=n<=40?2000+n:1900+n;
        return n>=1970&&n<=publicationYear?n:null;
    }
    function partitionProfiles({catalog,profiles,publicationYear=Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Argentina/Buenos_Aires'}).format(new Date()))}){
        const subjects=cleanCatalog(catalog),resolve=R.courseResolver(subjects),initial=new Set(D.curriculum.filter(s=>s.req.includes('CBC')).map(s=>s.id));
        const allowed=new Map(subjects.map(s=>[s.id,new Set(s.chairs)])),people=new Map(),groups=new Map();
        for(const p of profiles){const uid=String(p.uid||'').trim();if(!uid)continue;if(!people.has(uid))people.set(uid,{uid,completed:[]});people.get(uid).completed.push(...(Array.isArray(p.completed)?p.completed:[]));}
        let total=0,knownStart=0;
        function add(id,kind,startYear,endYear,label,p){if(!groups.has(id))groups.set(id,{id,kind,startYear,endYear,label,profiles:[]});groups.get(id).profiles.push(p);}
        for(const p of people.values()){
            const represented=R.merge({catalog:subjects,profiles:[p],reviews:[]}).records.some(r=>Object.entries(r.courses).some(([id,chair])=>allowed.get(id)?.has(chair)));
            if(!represented)continue;total++;
            const years=p.completed.filter(c=>c&&c.type!=='cbc'&&initial.has(resolve(c)?.id)).map(c=>academicYear(c.year??c.anioCursada,publicationYear)).filter(y=>y!==null);
            if(!years.length){add('undated','undated',null,null,'Sin año de inicio registrado',p);continue;}
            const start=Math.min(...years),period=2000+Math.floor((start-2000)/3)*3;knownStart++;
            add('year_'+start,'year',start,start,String(start),p);
            add('period_'+period+'_'+(period+2),'period',period,period+2,period+'–'+(period+2),p);
        }
        return {groups:[...groups.values()].sort((a,b)=>a.id.localeCompare(b.id)),coverage:{publicationYear,total,knownStart,unknownStart:total-knownStart}};
    }
    function* calculate({catalog,profiles},check=()=>{}){
        check();
        // The catalog is the only source of published labels. Free-form profile text never leaves this process.
        const subjects=cleanCatalog(catalog);
        const merged=R.merge({catalog:subjects,profiles,reviews:[]});
        const allowed=new Map(subjects.map(s=>[s.id,new Set(s.chairs)]));
        let omitted=0;
        const records=merged.records.map(p=>({courses:Object.fromEntries(Object.entries(p.courses).filter(([id,chair])=>{
            const ok=allowed.get(id)?.has(chair);if(!ok)omitted++;return ok;
        }))})).filter(p=>Object.keys(p.courses).length);
        if(records.length<MINIMUM)fail('trajectory/insufficient-data');
        const nodes=[],queue=[],cohorts=[];
        for(const subject of subjects)for(const chair of [...subject.chairs].sort()){
            const group=records.filter(p=>p.courses[subject.id]===chair);
            if(group.length<MINIMUM)continue;
            nodes.push({subject:subject.id,chair,count:group.length});queue.push({path:[{subject:subject.id,chair}],group});
        }
        for(let index=0;index<queue.length;index++){
            check();if(queue.length>MAX_COHORTS)fail('trajectory/too-many-cohorts');
            const {path,group}=queue[index],targets=[];
            for(const target of D.children(path.at(-1).subject)){
                const groups=new Map();
                for(const p of group){const chair=p.courses[target.id];if(!chair)continue;if(!groups.has(chair))groups.set(chair,[]);groups.get(chair).push(p);}
                const eligible=[...groups.values()].reduce((n,g)=>n+g.length,0),choices=[];
                for(const [chair,subgroup] of [...groups].sort(([a],[b])=>a.localeCompare(b))){
                    if(subgroup.length<MINIMUM)continue;
                    choices.push({chair,count:subgroup.length});queue.push({path:[...path,{subject:target.id,chair}],group:subgroup});
                }
                if(eligible&&choices.length===0)targets.push({subject:target.id,restricted:true});
                else targets.push({subject:target.id,eligible,missing:group.length-eligible,hidden:groups.size>choices.length,choices});
            }
            cohorts.push({path,total:group.length,targets});
            if(index%50===0)yield {cohorts:index+1};
        }
        if(!nodes.length)fail('trajectory/insufficient-data');
        const publicCatalog=subjects.map(s=>({id:s.id,name:s.name,label:s.label,req:s.req,tier:s.tier,chairs:nodes.filter(n=>n.subject===s.id).map(n=>n.chair)}));
        const data={schemaVersion:1,minimumGroupSize:MINIMUM,total:records.length,catalog:publicCatalog,nodes,cohorts:cohorts.sort((a,b)=>pathKey(a.path).localeCompare(pathKey(b.path)))};
        validate(data);
        return {data,diagnostics:{profilesRead:profiles.length,represented:records.length,omittedChairs:omitted,...merged.summary}};
    }
    function build(input){const iterator=calculate(input);let step;do{step=iterator.next();}while(!step.done);return step.value;}
    async function buildAsync(input,{check=()=>{},progress=()=>{}}={}){
        const iterator=calculate(input,check);let step;
        do{check();step=iterator.next();if(!step.done){progress(step.value);await new Promise(resolve=>setTimeout(resolve,0));}}while(!step.done);
        return step.value;
    }
    function validate(data){
        const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
        if(data?.schemaVersion!==1||data.minimumGroupSize!==MINIMUM||!integer(data.total)||data.total<MINIMUM||!Array.isArray(data.catalog)||data.catalog.length!==D.curriculum.length||!Array.isArray(data.nodes)||!Array.isArray(data.cohorts)||data.cohorts.length>MAX_COHORTS)fail('trajectory/invalid-publication');
        const labels=new Map(),seenSubjects=new Set();
        for(const s of data.catalog){
            const canonical=D.byId[s.id];
            if(!canonical||seenSubjects.has(s.id)||s.name!==canonical.name||s.label!==canonical.label||s.tier!==canonical.tier||JSON.stringify(s.req)!==JSON.stringify(canonical.req)||!Array.isArray(s.chairs)||s.chairs.length>100||new Set(s.chairs).size!==s.chairs.length)fail('trajectory/invalid-publication');
            seenSubjects.add(s.id);for(const chair of s.chairs){if(typeof chair!=='string'||!chair.trim()||chair.length>180||/[\r\n@<>]/.test(chair))fail('trajectory/invalid-publication');labels.set(JSON.stringify([s.id,chair]),true);}
        }
        const validStep=s=>s&&labels.has(JSON.stringify([s.subject,s.chair]));
        const nodes=new Map();
        for(const n of data.nodes){const key=JSON.stringify([n.subject,n.chair]);if(!validStep(n)||nodes.has(key)||!integer(n.count)||n.count<MINIMUM||n.count>data.total)fail('trajectory/invalid-publication');nodes.set(key,n.count);}
        if(nodes.size!==labels.size||!nodes.size)fail('trajectory/invalid-publication');
        const cohorts=new Map();
        for(const c of data.cohorts){
            if(!Array.isArray(c.path)||!c.path.length||c.path.length>D.curriculum.length||!c.path.every(validStep)||!integer(c.total)||c.total<MINIMUM||c.total>data.total||!Array.isArray(c.targets))fail('trajectory/invalid-publication');
            for(let i=1;i<c.path.length;i++)if(!D.byId[c.path[i].subject].req.includes(c.path[i-1].subject))fail('trajectory/invalid-publication');
            const key=pathKey(c.path);if(cohorts.has(key))fail('trajectory/invalid-publication');cohorts.set(key,c);
            const children=D.children(c.path.at(-1).subject),targets=new Set();
            if(c.targets.length!==children.length)fail('trajectory/invalid-publication');
            for(const t of c.targets){
                if(targets.has(t.subject)||!children.some(s=>s.id===t.subject))fail('trajectory/invalid-publication');targets.add(t.subject);
                if(t.restricted===true){if(Object.keys(t).some(k=>!['subject','restricted'].includes(k)))fail('trajectory/invalid-publication');continue;}
                if(!integer(t.eligible)||!integer(t.missing)||t.eligible+t.missing!==c.total||typeof t.hidden!=='boolean'||!Array.isArray(t.choices))fail('trajectory/invalid-publication');
                let sum=0;const chairs=new Set();
                for(const choice of t.choices){if(!validStep({subject:t.subject,chair:choice.chair})||chairs.has(choice.chair)||!integer(choice.count)||choice.count<MINIMUM)fail('trajectory/invalid-publication');chairs.add(choice.chair);sum+=choice.count;}
                if(sum>t.eligible||(!t.hidden&&sum!==t.eligible))fail('trajectory/invalid-publication');
            }
        }
        for(const n of data.nodes)if(cohorts.get(pathKey([n]))?.total!==n.count)fail('trajectory/invalid-publication');
        for(const c of data.cohorts)for(const t of c.targets)for(const choice of t.choices||[]){if(cohorts.get(pathKey([...c.path,{subject:t.subject,chair:choice.chair}]))?.total!==choice.count)fail('trajectory/invalid-publication');}
        return data;
    }
    function runtime(data){
        validate(data);
        const cohorts=Object.create(null);data.cohorts.forEach(c=>{cohorts[pathKey(c.path)]=c;});
        return {kind:'public-trajectories-v1',length:data.total,minimumGroupSize:MINIMUM,nodes:data.nodes,cohorts};
    }
    return {MINIMUM,pathKey,build,buildAsync,validate,runtime,partitionProfiles,academicYear};
});

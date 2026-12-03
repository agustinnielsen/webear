/* Pure projection and aggregation. No credentials, network or persistence. */
(function(root,factory){
    const D=typeof module==='object'&&module.exports?require('./trajectories-data.js'):root.GinoTrajectoriesData;
    const api=factory(D);if(typeof module==='object'&&module.exports)module.exports=api;else root.GinoTrajectoryRecords=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(D){
    const clean=value=>String(value??'').trim();
    const norm=value=>clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const year=value=>/^\d{4}$/.test(clean(value))?Number(value):-1;
    const aliases={'253':['Historia Social Moderna Contemporánea'],'256':['Economía'],'254':['HCS 1','Historia del conocimiento sociológico I'],'257':['HCS 2','Historia del conocimiento sociológico II']};
    function catalog(documents){
        const used=new Set();
        return D.curriculum.map(subject=>{
            const names=[subject.name,...(aliases[subject.id]||[])].map(norm);
            const doc=documents.find(item=>!used.has(item.id)&&(clean(item.id)===subject.id||names.includes(norm(item.name))));
            if(doc)used.add(doc.id);
            const chairs=[...new Map((doc?.chairs||[]).map(item=>clean(typeof item==='string'?item:item?.nombre||item?.name)).filter(Boolean).map(name=>[norm(name),name])).values()];
            return {...subject,catalogId:doc?.id||null,chairs};
        });
    }
    function courseResolver(subjects){
        const names=new Map(),ids=new Map();
        subjects.forEach(s=>{[s.name,...(aliases[s.id]||[])].forEach(n=>names.set(norm(n),s));ids.set(s.id,s);if(s.catalogId)ids.set(s.catalogId,s);});
        return course=>ids.get(clean(course.subjectId||course.materiaId||course.code||course.codigo))||names.get(norm(course.name));
    }
    function merge({catalog:subjects,profiles,reviews}){
        const byName=new Map(),byId=new Map();
        subjects.forEach(s=>{[s.name,...(aliases[s.id]||[])].forEach(name=>byName.set(norm(name),s));byId.set(s.id,s);if(s.catalogId)byId.set(s.catalogId,s);});
        const diagnostics={conflicts:0,missingChairs:0,unmatchedCourses:0,duplicateProfiles:0,duplicateReviews:0};
        const validChair=(value,subject)=>{
            const name=clean(value),key=norm(name);
            if(['unica','catedra unica','unico'].includes(key))return subject.chairs.length===1?subject.chairs[0]:'';
            if(!key||['sin datos','sin especificar','general','no especificada'].includes(key))return '';
            return subject.chairs.find(chair=>norm(chair)===key)||name;
        };
        const reviewMap=new Map(),profileMap=new Map();
        const newer=(a,b)=>a.year>b.year||a.year===b.year&&(a.time>b.time||a.time===b.time&&a.order>b.order);
        reviews.forEach((record,order)=>{
            const subject=byId.get(clean(record.subjectId)),uid=clean(record.uid);if(!subject||!uid)return;
            const chair=validChair(record.chair,subject);if(!chair)return;
            const key=JSON.stringify([uid,subject.id]),next={uid,subject:subject.id,chair,year:year(record.year),time:Number(record.time)||0,order,profile:false,review:true};
            const old=reviewMap.get(key);if(old)diagnostics.duplicateReviews++;
            if(!old||newer(next,old))reviewMap.set(key,next);
        });
        profiles.forEach(profile=>{
            const uid=clean(profile.uid);if(!uid)return;
            (Array.isArray(profile.completed)?profile.completed:[]).forEach((course,order)=>{
                if(!course||course.type==='cbc')return;
                const subject=byId.get(clean(course.subjectId))||byName.get(norm(course.name));
                if(!subject){diagnostics.unmatchedCourses++;return;}
                const chair=validChair(course.chair,subject);if(!chair){diagnostics.missingChairs++;return;}
                const key=JSON.stringify([uid,subject.id]),next={uid,subject:subject.id,chair,year:year(course.year),time:0,order,profile:true,review:false};
                const old=profileMap.get(key);if(old)diagnostics.duplicateProfiles++;
                if(!old||newer(next,old))profileMap.set(key,next);
            });
        });
        const observations=new Map(reviewMap);
        profileMap.forEach((record,key)=>{
            const old=observations.get(key);
            if(old&&norm(old.chair)!==norm(record.chair))diagnostics.conflicts++;
            observations.set(key,{...record,review:!!old&&norm(old.chair)===norm(record.chair)});
        });
        const users=new Map();let serial=0;
        for(const record of observations.values()){
            if(!users.has(record.uid))users.set(record.uid,{id:'local-'+(++serial),courses:{},provenance:{}});
            const output=users.get(record.uid);output.courses[record.subject]=record.chair;output.provenance[record.subject]={profile:record.profile,review:record.review};
        }
        const records=[...users.values()];
        const resultCatalog=subjects.map(subject=>({...subject,chairs:[...new Map([...subject.chairs,...records.map(record=>record.courses[subject.id]).filter(Boolean)].map(chair=>[norm(chair),chair])).values()]}));
        return {records,catalog:resultCatalog,summary:{profilesRead:profiles.length,reviewsRead:reviews.length,users:records.length,fromProfiles:records.filter(record=>Object.values(record.provenance).some(item=>item.profile)).length,fromReviews:records.filter(record=>Object.values(record.provenance).some(item=>item.review)).length,...diagnostics}};
    }
    function graph(records,subjects,minimum=3){
        if(records.kind==='public-trajectories-v1')return publicGraph(records,subjects,Math.max(records.minimumGroupSize,minimum));
        const nodes=[],lookup=new Map(),subjectsById=Object.fromEntries(subjects.map(s=>[s.id,s]));
        const tiers=new Map();function tier(id){if(tiers.has(id))return tiers.get(id);const s=subjectsById[id];const n=Math.max(s.tier,...s.req.filter(req=>subjectsById[req]).map(req=>tier(req)+1));tiers.set(id,n);return n;}
        subjects.forEach(subject=>{
            const chairs=[...new Map([...subject.chairs,...records.map(record=>record.courses[subject.id]).filter(Boolean)].map(chair=>[norm(chair),chair])).values()];
            chairs.forEach(chair=>{
                const users=records.filter(record=>norm(record.courses[subject.id])===norm(chair));
                const node={id:JSON.stringify([subject.id,norm(chair)]),subject:subject.id,chair,count:users.length,fromProfiles:users.filter(record=>record.provenance?.[subject.id]?.profile||!record.provenance).length,fromReviews:users.filter(record=>record.provenance?.[subject.id]?.review).length,incoming:[],outgoing:[]};
                nodes.push(node);lookup.set(node.id,node);
            });
        });
        const edges=[];
        subjects.forEach(target=>target.req.filter(id=>subjectsById[id]).forEach(from=>{
            const totals=new Map(),pairs=new Map();
            records.forEach(record=>{
                const a=record.courses[from],b=record.courses[target.id];if(!a||!b)return;
                const sourceId=JSON.stringify([from,norm(a)]),targetId=JSON.stringify([target.id,norm(b)]),key=JSON.stringify([sourceId,targetId]);
                totals.set(sourceId,(totals.get(sourceId)||0)+1);
                if(!pairs.has(key))pairs.set(key,{id:key,from:sourceId,to:targetId,count:0});pairs.get(key).count++;
            });
            pairs.forEach(edge=>{if(edge.count<minimum)return;const source=lookup.get(edge.from),dest=lookup.get(edge.to);if(!source||!dest)return;const result={...edge,denominator:totals.get(edge.from),percent:edge.count/totals.get(edge.from)*100};edges.push(result);source.outgoing.push(result);dest.incoming.push(result);});
        }));
        nodes.forEach(node=>{node.incoming.sort((a,b)=>b.count-a.count);node.outgoing.sort((a,b)=>b.count-a.count);});
        return {nodes,edges,subjects:subjects.map(subject=>({...subject,tier:tier(subject.id),nodes:nodes.filter(node=>node.subject===subject.id).sort((a,b)=>b.count-a.count||a.chair.localeCompare(b.chair,'es'))})),lookup};
    }
    function publicGraph(records,subjects,minimum){
        const nodes=records.nodes.map(n=>({...n,id:JSON.stringify([n.subject,norm(n.chair)]),fromProfiles:n.count,fromReviews:0,incoming:[],outgoing:[]})),lookup=new Map(nodes.map(n=>[n.id,n])),edges=[];
        for(const node of nodes){
            const group=records.cohorts[JSON.stringify([[node.subject,node.chair]])];
            for(const target of group?.targets||[])for(const choice of target.choices||[]){
                if(choice.count<minimum)continue;
                const to=JSON.stringify([target.subject,norm(choice.chair)]),dest=lookup.get(to);if(!dest)continue;
                const edge={id:JSON.stringify([node.id,to]),from:node.id,to,count:choice.count,denominator:target.eligible,percent:choice.count/target.eligible*100};
                edges.push(edge);node.outgoing.push(edge);dest.incoming.push(edge);
            }
        }
        nodes.forEach(n=>{n.incoming.sort((a,b)=>b.count-a.count);n.outgoing.sort((a,b)=>b.count-a.count);});
        const byId=Object.fromEntries(subjects.map(s=>[s.id,s])),tiers=new Map();
        function tier(id){if(tiers.has(id))return tiers.get(id);const s=byId[id],n=Math.max(s.tier,...s.req.filter(r=>byId[r]).map(r=>tier(r)+1));tiers.set(id,n);return n;}
        return {nodes,edges,lookup,subjects:subjects.map(s=>({...s,tier:tier(s.id),nodes:nodes.filter(n=>n.subject===s.id).sort((a,b)=>b.count-a.count||a.chair.localeCompare(b.chair,'es'))}))};
    }
    return {norm,catalog,merge,graph,courseResolver};
});

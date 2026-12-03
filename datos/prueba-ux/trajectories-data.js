/* Curriculum and counting helpers. Contains no simulated or individual profile data. */
(function(root,factory){
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.GinoTrajectoriesData=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    // Required subjects and dependencies copied from /perfil's PLAN_ESTUDIOS.
    const curriculum=[
        {id:'251',name:'Sociología General',label:'Sociología General',req:['CBC'],tier:1,row:0,chairs:['Bonaldi','Rubinich','Forte']},
        {id:'252',name:'Filosofía',label:'Filosofía',req:['CBC'],tier:1,row:1,chairs:['Raffin','Rossi']},
        {id:'253',name:'Historia Social Moderna y Contemporánea',label:'Historia social moderna y contemporánea',req:['CBC'],tier:1,row:3,chairs:['Buchbinder','Rofé']},
        {id:'256',name:'Economía 2',label:'Economía 2',req:['CBC'],tier:1,row:2,chairs:['Rieznik','Teubal']},
        {id:'254',name:'Historia del Conocimiento Sociológico 1',label:'Conocimiento sociológico 1',req:['251','252'],tier:2,row:0,chairs:['Nocera','Jenkins','Fernández']},
        {id:'255',name:'Epistemología de las Ciencias Sociales',label:'Epistemología',req:['252'],tier:2,row:1.3,chairs:['Martini','Martyniuk']},
        {id:'259',name:'Historia Social Latinoamericana',label:'Historia social latinoamericana',req:['253','256'],tier:2,row:3,chairs:['Funes','Ansaldi']},
        {id:'263',name:'Sociología Política',label:'Sociología política',req:['253','256','260'],tier:4,row:3,chairs:['Isuani','Quevedo']},
        {id:'257',name:'Historia del Conocimiento Sociológico 2',label:'Conocimiento sociológico 2',req:['254'],tier:3,row:0,chairs:['Raus','Aronson','Ipar']},
        {id:'262',name:'Historia Social Argentina',label:'Historia social argentina',req:['259'],tier:3,row:3,chairs:['Mallimaci','Villarruel']},
        {id:'258',name:'Metodología 1',label:'Metodología 1',req:['251','255','256'],tier:3,row:1.5,chairs:['Sautu','Moreno']},
        {id:'260',name:'Sociología Sistemática',label:'Sociología sistemática',req:['257'],tier:4,row:0,chairs:['De Marinis','Vernik']},
        {id:'261',name:'Metodología 2',label:'Metodología 2',req:['258'],tier:4,row:1.5,chairs:['Sautu','Moreno']},
        {id:'264',name:'Metodología 3',label:'Metodología 3',req:['261'],tier:5,row:1.5,chairs:['Cohen','Griselli']},
        {id:'266',name:'Psicología Social',label:'Psicología social',req:['260'],tier:5,row:0,chairs:['Epele','Simkin']},
        {id:'265',name:'Análisis de la Sociedad Argentina',label:'Análisis de la sociedad argentina',req:['262','254'],tier:5,row:3,chairs:['Raus','Sidicaro']}
    ];
    const byId=Object.fromEntries(curriculum.map(subject=>[subject.id,subject]));
    const edges=curriculum.flatMap(subject=>subject.req.filter(id=>byId[id]).map(id=>({from:id,to:subject.id})));
    const children=id=>curriculum.filter(subject=>subject.req.includes(id)).sort((a,b)=>a.tier-b.tier||a.name.localeCompare(b.name,'es'));
    function cohort(path,records=[]){return records.filter(profile=>path.every(step=>profile.courses[step.subject]===step.chair));}
    const publicCohort=(path,records)=>records.cohorts[JSON.stringify(path.map(s=>[s.subject,s.chair]))];
    function cohortSize(path,records=[]){return records.kind==='public-trajectories-v1'?(publicCohort(path,records)?.total||0):cohort(path,records).length;}
    function distribution(path,target,records=[]){
        if(records.kind==='public-trajectories-v1'){
            const group=publicCohort(path,records),item=group?.targets.find(t=>t.subject===target);
            if(!item)return {total:group?.total||0,eligible:0,missing:0,choices:[],valid:false};
            if(item.restricted)return {total:group.total,restricted:true,choices:[],valid:true};
            return {total:group.total,...item,valid:true,choices:item.choices.map(c=>({...c,percent:c.count/item.eligible*100})).sort((a,b)=>b.count-a.count||a.chair.localeCompare(b.chair,'es'))};
        }
        const group=cohort(path,records),valid=path.length>0&&children(path.at(-1).subject).some(subject=>subject.id===target);
        if(!valid)return {total:group.length,eligible:0,missing:group.length,choices:[],valid:false};
        const counts=new Map();
        group.forEach(profile=>{const chair=profile.courses[target];if(chair)counts.set(chair,(counts.get(chair)||0)+1);});
        const eligible=[...counts.values()].reduce((sum,count)=>sum+count,0);
        return {total:group.length,eligible,missing:group.length-eligible,valid:true,choices:[...counts].map(([chair,count])=>({chair,count,percent:count/eligible*100})).sort((a,b)=>b.count-a.count||a.chair.localeCompare(b.chair,'es'))};
    }
    function trial(chair,records=[]){
        const origin=cohort([{subject:'251',chair}],records),both=origin.filter(profile=>profile.courses['254']);
        const missing='__unrecorded__',middle=new Map(),last=new Map(),links=new Map(),routes=new Map();
        both.forEach(profile=>{
            const a=profile.courses['254'],b=profile.courses['257']||missing;
            middle.set(a,(middle.get(a)||0)+1);last.set(b,(last.get(b)||0)+1);
            const key=JSON.stringify([a,b]);
            if(!links.has(key))links.set(key,{from:a,to:b,count:0});links.get(key).count++;
            if(b!==missing){if(!routes.has(key))routes.set(key,{middle:a,last:b,count:0});routes.get(key).count++;}
        });
        const complete=both.filter(profile=>profile.courses['257']).length;
        const sorted=counts=>[...counts].map(([key,count])=>({key,count})).sort((a,b)=>(a.key===missing)-(b.key===missing)||b.count-a.count||a.key.localeCompare(b.key,'es'));
        return {chair,total:origin.length,both:both.length,missingFirst:origin.length-both.length,complete,missingLast:both.length-complete,middle:sorted(middle),last:sorted(last),links:[...links.values()],routes:[...routes.values()].map(route=>({...route,percent:route.count/complete*100})).sort((a,b)=>b.count-a.count||a.middle.localeCompare(b.middle,'es')||a.last.localeCompare(b.last,'es'))};
    }
    return Object.freeze({curriculum,byId,edges,children,cohort,cohortSize,distribution,trial});
});

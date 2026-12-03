/* Admin-only manual publication. Never writes private profiles or identifiers. */
(function(root,factory){
    const common=typeof module==='object'&&module.exports;
    const api=factory(common?require('./trajectory-records.js'):root.GinoTrajectoryRecords,common?require('./trajectory-aggregate.js'):root.GinoTrajectoryAggregate,common?require('./trajectory-public.js'):root.GinoTrajectoryPublic);
    if(common)module.exports=api;else root.GinoTrajectoryPublisher=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(R,A,P){
    const fail=code=>{throw Object.assign(new Error(code),{code});};
    async function pages(query,project,{firebase,check,progress}){
        const result=[];let cursor=null;
        while(true){
            check();let next=query.orderBy(firebase.firestore.FieldPath.documentId()).limit(250);if(cursor)next=next.startAfter(cursor);
            const page=await next.get({source:'server'});check();for(const doc of page.docs)result.push(project(doc.id,doc.data()));progress(result.length);
            if(page.docs.length<250)return result;cursor=page.docs.at(-1);
        }
    }
    async function publish({db,auth,firebase=globalThis.firebase,adminEmails,signal,progress=()=>{}}){
        const owner=auth.currentUser?.uid;
        const check=()=>{if(signal?.aborted)fail('trajectory/cancelled');if(!owner||auth.currentUser?.uid!==owner||!adminEmails.includes(auth.currentUser?.email))fail('trajectory/unauthorized');};
        check();progress('Leyendo el catálogo de materias…');
        const docs=await pages(db.collection('materias'),(id,d)=>({id,name:d.nombre||d.name||d.titulo||'',chairs:Array.isArray(d.catedras)?d.catedras:[]}),{firebase,check,progress:()=>{}});
        const catalog=R.catalog(docs);if(!catalog.some(s=>s.catalogId&&s.chairs.length))fail('trajectory/catalog-empty');
        const profiles=await pages(db.collection('usuarios'),(uid,d)=>({uid,completed:(Array.isArray(d?.perfilAcademico?.completed)?d.perfilAcademico.completed:[]).filter(c=>c&&typeof c==='object').map(c=>({name:c.name||'',type:c.type||'',subjectId:c.materiaId||c.code||c.codigo||'',chair:c.catedra||'',year:c.anioCursada??c.year}))}),{firebase,check,progress:n=>progress('Perfiles leídos: '+n)});
        progress('Calculando combinaciones sin identificar personas…');
        const {data,diagnostics}=await A.buildAsync({catalog,profiles},{check,progress:n=>progress('Combinaciones calculadas: '+n.cohorts)});
        const partition=A.partitionProfiles({catalog,profiles});
        if(partition.coverage.total!==data.total)fail('trajectory/invalid-publication');
        check();const encoded=await P.encode(data),parts=encoded.parts.slice(),groups=[];let hasSuppressedGroups=false;
        for(const [index,group] of partition.groups.entries()){
            check();progress('Calculando cohortes: '+(index+1)+' de '+partition.groups.length);
            if(group.profiles.length<A.MINIMUM){hasSuppressedGroups=true;continue;}
            try{
                const result=await A.buildAsync({catalog,profiles:group.profiles},{check});check();
                const output=await P.encode(result.data,{prefix:'c_'+group.id+'_'});
                const manifest=await P.blob('c_'+group.id+'_manifest',{...output.header,contentHash:output.contentHash});
                parts.push(...output.parts,manifest.part);
                const {id,kind,startYear,endYear,label}=group;groups.push({id,kind,startYear,endYear,label,total:result.data.total,manifest:manifest.descriptor});
            }catch(error){if(error.code!=='trajectory/insufficient-data')throw error;hasSuppressedGroups=true;}
        }
        const index=await P.blob('cohort_index',{schemaVersion:1,...partition.coverage,hasSuppressedGroups,groups});
        parts.push(index.part);
        const publicationHash=await P.hash(P.canonicalJSON({global:encoded.contentHash,cohorts:index.descriptor}));
        // Only aggregates survive this point. No individual record is written to Firestore.
        profiles.length=0;partition.groups.forEach(g=>{g.profiles.length=0;});check();
        const root=db.collection(P.COLLECTION),active=root.doc('actual');
        const before=await active.get({source:'server'});check();
        if(before.data()?.publicationHash===publicationHash)return {unchanged:true,total:data.total,diagnostics,cohorts:groups.length};
        const previous=before.data()?.revision||null;
        const revision='v_'+crypto.randomUUID().replace(/-/g,''),version=root.doc(revision);
        await version.set({schemaVersion:1,status:'preparando',createdAt:firebase.firestore.FieldValue.serverTimestamp()});check();
        for(let cursor=0;cursor<parts.length;){
            check();const batch=db.batch();let size=0,count=0;
            while(cursor<parts.length&&count<25){const part=parts[cursor],length=new TextEncoder().encode(part.payload).length;if(count&&size+length>3*1024*1024)break;batch.set(version.collection('partes').doc(part.id),{schemaVersion:1,payload:part.payload});size+=length;count++;cursor++;}
            await batch.commit();check();progress('Publicando: '+cursor+' de '+parts.length+' bloques');
        }
        check();
        await db.runTransaction(async transaction=>{
            const current=await transaction.get(active);check();
            // Another admin's successful publication must not be overwritten by this older calculation.
            if((current.data()?.revision||null)!==previous)fail('trajectory/publication-conflict');
            const manifest={...encoded.header,revision,contentHash:encoded.contentHash,cohortIndex:index.descriptor,publicationHash,publishedAt:firebase.firestore.FieldValue.serverTimestamp()};
            transaction.set(version,{schemaVersion:1,status:'publicada',contentHash:encoded.contentHash,publishedAt:firebase.firestore.FieldValue.serverTimestamp()});
            transaction.set(active,manifest);
        });
        return {unchanged:false,total:data.total,revision,diagnostics,cohorts:groups.length};
    }
    function message(error){
        const code=String(error?.code||'');
        if(code==='trajectory/cancelled')return 'Actualización cancelada. Se conserva la publicación anterior.';
        if(code==='trajectory/unauthorized')return 'Iniciá sesión con una cuenta administradora para publicar.';
        if(code.includes('permission-denied'))return 'Firebase rechazó el acceso. Revisá los permisos de lectura de usuarios y las reglas de trayectoriasPublicas. La publicación anterior sigue disponible.';
        if(code==='trajectory/insufficient-data')return 'No hay suficientes perfiles con materias y cátedras reconocidas para publicar grupos de al menos cinco personas.';
        if(code==='trajectory/catalog-empty')return 'No se reconocieron materias con cátedras en el catálogo de Firebase.';
        if(code==='trajectory/publication-conflict')return 'Otra actualización se publicó mientras calculabas. Volvé a intentar para actualizar esa versión.';
        if(code==='trajectory/secure-context-required')return 'Abrí el panel por HTTPS o localhost para publicar.';
        if(['trajectory/too-many-cohorts','trajectory/too-large'].includes(code))return 'El conjunto supera el tamaño previsto. Se conserva la publicación anterior; hace falta ampliar el procesamiento.';
        return 'No se completó la actualización. Revisá la conexión y volvé a intentar. La publicación anterior sigue disponible.';
    }
    return {publish,message};
});

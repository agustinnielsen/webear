/* Reads only the active anonymous publication. Does not use Authentication or usuarios. */
(function(root,factory){
    const A=typeof module==='object'&&module.exports?require('./trajectory-aggregate.js'):root.GinoTrajectoryAggregate;
    const api=factory(A);if(typeof module==='object'&&module.exports)module.exports=api;else root.GinoTrajectoryPublic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(A){
    const COLLECTION='trayectoriasPublicas',MAX_BYTES=120*1024;
    const config={apiKey:'AIzaSyBnpshX3I7ZY3EUoraDZPdb2W6B6HZOYR0',authDomain:'social-sociales.firebaseapp.com',projectId:'social-sociales',appId:'1:18764420760:web:92e33662d4e0b050cfa2ed'};
    const fail=code=>{throw Object.assign(new Error(code),{code});};
    const bytes=text=>new TextEncoder().encode(text).byteLength;
    async function hash(text){if(!globalThis.crypto?.subtle)fail('trajectory/secure-context-required');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
    const HASH_ENCODING='canonical-json-v1';
    // Firestore's SDK may rebuild maps in a different order. Hash values, never insertion order.
    function canonicalJSON(value){
        if(Array.isArray(value))return '['+value.map(canonicalJSON).join(',')+']';
        if(value!==null&&typeof value==='object')return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonicalJSON(value[key])).join(',')+'}';
        return JSON.stringify(value);
    }
    function legacyObject(value,keys){
        if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||keys.some(key=>!Object.prototype.hasOwnProperty.call(value,key)))fail('trajectory/invalid-publication');
        return Object.fromEntries(keys.map(key=>[key,value[key]]));
    }
    async function manifestHash(manifest){
        const {schemaVersion,minimumGroupSize,total,catalog,nodes,parts}=manifest;
        if(!Array.isArray(catalog)||!Array.isArray(nodes)||!Array.isArray(parts))fail('trajectory/invalid-publication');
        const header={schemaVersion,minimumGroupSize,total,catalog,nodes,parts};
        if(manifest.hashEncoding===HASH_ENCODING)return hash(canonicalJSON({...header,hashEncoding:HASH_ENCODING}));
        if(manifest.hashEncoding!==undefined)fail('trajectory/invalid-publication');
        // Compatibility with the first publisher: reconstruct its exact known JSON field order.
        // Retain all hash/shape checks; this does not accept changed values or unknown fields.
        return hash(JSON.stringify({...header,
            catalog:catalog.map(s=>legacyObject(s,['id','name','label','req','tier','chairs'])),
            nodes:nodes.map(n=>legacyObject(n,['subject','chair','count'])),
            parts:parts.map(p=>legacyObject(p,['id','hash','bytes']))
        }));
    }
    async function encode(data,{prefix=''}={}){
        A.validate(data);const parts=[],rows=[];let size=2;
        async function flush(){if(!rows.length)return;const payload=JSON.stringify(rows);parts.push({id:prefix+String(parts.length).padStart(4,'0'),payload,hash:await hash(payload),bytes:bytes(payload)});rows.length=0;size=2;}
        for(const row of data.cohorts){const length=bytes(JSON.stringify(row))+1;if(length>MAX_BYTES)fail('trajectory/too-large');if(size+length>MAX_BYTES)await flush();rows.push(row);size+=length;}await flush();
        if(parts.length>200)fail('trajectory/too-large');
        const header={schemaVersion:1,minimumGroupSize:A.MINIMUM,total:data.total,catalog:data.catalog,nodes:data.nodes,parts:parts.map(({id,hash,bytes})=>({id,hash,bytes})),hashEncoding:HASH_ENCODING};
        if(bytes(JSON.stringify(header))>500000)fail('trajectory/too-large');
        return {header,parts,contentHash:await manifestHash(header)};
    }
    function database(firebase=globalThis.firebase){
        if(!firebase?.firestore)fail('trajectory/sdk-unavailable');
        const app=firebase.apps.find(a=>a.name==='gino-trajectories-public')||firebase.initializeApp(config,'gino-trajectories-public');
        return app.firestore();
    }
    async function blob(id,value){
        const payload=canonicalJSON(value),size=bytes(payload);if(size>500000)fail('trajectory/too-large');
        return {part:{id,payload},descriptor:{id,hash:await hash(payload),bytes:size}};
    }
    function descriptor(d){return d&&typeof d.id==='string'&&/^[a-zA-Z0-9_]{1,100}$/.test(d.id)&&typeof d.hash==='string'&&/^[a-f0-9]{64}$/.test(d.hash)&&Number.isInteger(d.bytes)&&d.bytes>0&&d.bytes<=500000;}
    async function getBlob(collection,revision,part,check){
        if(!descriptor(part))fail('trajectory/invalid-publication');check();
        const doc=await collection.doc(revision).collection('partes').doc(part.id).get({source:'server'});check();
        const payload=doc.exists&&doc.data().payload;
        if(typeof payload!=='string'||bytes(payload)!==part.bytes||await hash(payload)!==part.hash)fail('trajectory/invalid-publication');
        return payload;
    }
    function validateIndex(index,total){
        const integer=n=>Number.isSafeInteger(n)&&n>=0;
        if(index?.schemaVersion!==1||!integer(index.publicationYear)||index.publicationYear<1970||index.publicationYear>2200||index.total!==total||!integer(index.knownStart)||!integer(index.unknownStart)||index.knownStart+index.unknownStart!==total||typeof index.hasSuppressedGroups!=='boolean'||!Array.isArray(index.groups)||index.groups.length>400)fail('trajectory/invalid-publication');
        const seen=new Set();
        for(const g of index.groups){
            if(seen.has(g.id)||!integer(g.total)||g.total<5||g.total>total||!descriptor(g.manifest))fail('trajectory/invalid-publication');seen.add(g.id);
            let id,label;
            if(g.kind==='undated'){id='undated';label='Sin año de inicio registrado';if(g.startYear!==null||g.endYear!==null||g.total!==index.unknownStart)fail('trajectory/invalid-publication');}
            else{
                if(!integer(g.startYear)||!integer(g.endYear)||g.startYear<1970||g.startYear>index.publicationYear||g.total>index.knownStart)fail('trajectory/invalid-publication');
                if(g.kind==='year'&&g.startYear===g.endYear){id='year_'+g.startYear;label=String(g.startYear);}
                else if(g.kind==='period'&&g.endYear===g.startYear+2&&(g.startYear-2000)%3===0){id='period_'+g.startYear+'_'+g.endYear;label=g.startYear+'–'+g.endYear;}
                else fail('trajectory/invalid-publication');
            }
            if(g.id!==id||g.label!==label||g.manifest.id!=='c_'+id+'_manifest')fail('trajectory/invalid-publication');
        }
        return index;
    }
    async function decodeManifest(collection,revision,m,check,prefix=''){
        if(m?.schemaVersion!==1||!Array.isArray(m.parts)||!m.parts.length||m.parts.length>200||await manifestHash(m)!==m.contentHash)fail('trajectory/invalid-publication');
        const cohorts=[];
        for(let i=0;i<m.parts.length;i+=4){
            check();const rows=await Promise.all(m.parts.slice(i,i+4).map(async(p,offset)=>{
                if(p.id!==prefix+String(i+offset).padStart(4,'0')||p.bytes>MAX_BYTES)fail('trajectory/invalid-publication');
                const list=JSON.parse(await getBlob(collection,revision,p,check));if(!Array.isArray(list))fail('trajectory/invalid-publication');return list;
            }));rows.forEach(list=>cohorts.push(...list));
        }
        const data=A.validate({schemaVersion:m.schemaVersion,minimumGroupSize:m.minimumGroupSize,total:m.total,catalog:m.catalog,nodes:m.nodes,cohorts});
        return {records:A.runtime(data),catalog:data.catalog};
    }
    async function read({db=database(),check=()=>{}}={}){
        const collection=db.collection(COLLECTION);
        for(let attempt=0;attempt<2;attempt++){
            check();const current=await collection.doc('actual').get({source:'server'});check();if(!current.exists)return null;
            const m=current.data();
            if(m.schemaVersion!==1||typeof m.revision!=='string'||!/^v_[a-zA-Z0-9_-]{10,100}$/.test(m.revision)||!Array.isArray(m.parts)||!m.parts.length||m.parts.length>200||typeof m.contentHash!=='string')fail('trajectory/invalid-publication');
            const {schemaVersion,minimumGroupSize,total,catalog,nodes,parts}=m;
            if(await manifestHash(m)!==m.contentHash)fail('trajectory/invalid-publication');
            const cohorts=[];
            try{
                // Explicit bounded document gets: no public collection listing is needed.
                for(let index=0;index<parts.length;index+=4){
                    check();const result=await Promise.all(parts.slice(index,index+4).map(async(part,offset)=>{
                        if(part.id!==String(index+offset).padStart(4,'0')||!Number.isInteger(part.bytes)||part.bytes>MAX_BYTES)fail('trajectory/invalid-publication');
                        const doc=await collection.doc(m.revision).collection('partes').doc(part.id).get({source:'server'});check();
                        const payload=doc.exists&&doc.data().payload;
                        if(typeof payload!=='string'||bytes(payload)!==part.bytes||await hash(payload)!==part.hash)fail('trajectory/invalid-publication');
                        const rows=JSON.parse(payload);if(!Array.isArray(rows))fail('trajectory/invalid-publication');return rows;
                    }));result.forEach(rows=>cohorts.push(...rows));
                }
                check();const data=A.validate({schemaVersion,minimumGroupSize,total,catalog,nodes,cohorts});
                let cohortIndex=null,cohortError='';
                if(m.cohortIndex){
                    try{if(m.publicationHash!==await hash(canonicalJSON({global:m.contentHash,cohorts:m.cohortIndex})))fail('trajectory/invalid-publication');cohortIndex=validateIndex(JSON.parse(await getBlob(collection,m.revision,m.cohortIndex,check)),data.total);}
                    catch(error){check();const latest=await collection.doc('actual').get({source:'server'});check();if(latest.data()?.revision!==m.revision)throw error;cohortError='No se pudieron cargar las cohortes. Recargá la página para volver a intentarlo.';}
                }
                return {records:A.runtime(data),catalog:data.catalog,loadedAt:m.publishedAt?.toDate?.().toISOString()||null,source:'public',revision:m.revision,cohortIndex,cohortError};
            }catch(error){
                check();if(attempt)throw error;
                const latest=await collection.doc('actual').get({source:'server'});check();if(latest.data()?.revision===m.revision)throw error;
            }
        }
    }
    async function readCohort({base,groupId,db=database(),check=()=>{}}){
        const group=base?.cohortIndex?.groups.find(g=>g.id===groupId);if(!group)fail('trajectory/cohort-unavailable');
        const collection=db.collection(COLLECTION);
        const current=await collection.doc('actual').get({source:'server'});check();
        if(current.data()?.revision!==base.revision)fail('trajectory/publication-updated');
        try{
            const manifest=JSON.parse(await getBlob(collection,base.revision,group.manifest,check));
            if(manifest.total!==group.total)fail('trajectory/invalid-publication');
            const result=await decodeManifest(collection,base.revision,manifest,check,'c_'+group.id+'_');check();
            return {...result,loadedAt:base.loadedAt,source:'public',revision:base.revision,group};
        }catch(error){check();const latest=await collection.doc('actual').get({source:'server'});check();if(latest.data()?.revision!==base.revision)fail('trajectory/publication-updated');throw error;}
    }
    function message(error){
        if(error?.code==='trajectory/cohort-unavailable')return 'Este grupo no tiene datos publicables en la versión actual. Elegí otro grupo.';
        if(error?.code==='trajectory/publication-updated')return 'La publicación cambió durante la carga. Recargá la página para ver la nueva versión.';
        if(String(error?.code).includes('permission-denied'))return 'La publicación todavía no tiene habilitada la lectura pública en Firebase.';
        if(error?.code==='trajectory/invalid-publication')return 'No se pudo verificar la publicación. Volvé a intentar la carga.';
        return 'No se pudo cargar la publicación. Revisá la conexión y volvé a intentar.';
    }
    return {COLLECTION,encode,hash,manifestHash,read,readCohort,database,message,blob,validateIndex,canonicalJSON};
});

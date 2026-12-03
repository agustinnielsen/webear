(function (root, factory) {
    'use strict';
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.GinoMonitorData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const clean = value => String(value == null ? '' : value).trim();
    const normalize = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
    const compare = (a, b) => String(a).localeCompare(String(b), 'es');
    const key = parts => JSON.stringify(parts);
    const placeholders = new Set(['', 's d', 'sd', 's t', 'sin datos', 'sin dato', 'sin titulo', 'no disponible', 'n a', 'na', 'null', 'undefined']);
    const meaningful = value => !placeholders.has(normalize(value));

    // Labels follow the newest recorded spelling; ties prefer readable casing and accents.
    function preferLabel(candidate, current) {
        if (!current) return true;
        const candidateYear = candidate.year == null ? -Infinity : candidate.year;
        const currentYear = current.year == null ? -Infinity : current.year;
        if (candidateYear !== currentYear) return candidateYear > currentYear;
        const score = value => (/[\p{Lu}]/u.test(value) && /[\p{Ll}]/u.test(value) ? 2 : 0) + (/[\u00c0-\u017f]/u.test(value) ? 1 : 0);
        return score(candidate.label) > score(current.label) || (score(candidate.label) === score(current.label) && compare(candidate.label, current.label) < 0);
    }

    function subjectLabels(rows) {
        const labels = new Map();
        rows.forEach(row => {
            const candidate = { label: row.materia, year: row.year };
            if (preferLabel(candidate, labels.get(row.materiaKey))) labels.set(row.materiaKey, candidate);
        });
        return labels;
    }

    // Read records, rather than lines: a quoted bibliography cell may contain newlines.
    function parseCSV(input) {
        const text = String(input == null ? '' : input).replace(/^\uFEFF/, '');
        if (!text.trim()) return [];
        if (/^\s*<(?:!doctype|html)/i.test(text)) throw new Error('La fuente devolvió una página web en lugar de un archivo CSV.');
        const records = [];
        let record = [], field = '', quoted = false;
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === '"') {
                if (quoted && text[i + 1] === '"') { field += '"'; i++; }
                else if (quoted || field.trim() === '') quoted = !quoted;
                else field += ch;
            } else if (ch === ',' && !quoted) {
                record.push(field.trim()); field = '';
            } else if ((ch === '\n' || ch === '\r') && !quoted) {
                if (ch === '\r' && text[i + 1] === '\n') i++;
                record.push(field.trim()); field = '';
                if (record.some(Boolean)) records.push(record);
                record = [];
            } else {
                field += ch;
            }
        }
        if (quoted) throw new Error('El archivo CSV contiene una celda con comillas sin cerrar.');
        record.push(field.trim());
        if (record.some(Boolean)) records.push(record);
        if (!records.length) return [];
        const headers = records.shift().map(clean);
        return records.map(values => {
            const row = {};
            headers.forEach((header, index) => { if (header) row[header] = values[index] || ''; });
            return row;
        });
    }

    function normalizeRows(input, source) {
        source = source || {};
        const sourceId = clean(source.id) || 'default';
        const category = clean(source.category) || 'obligatorias';
        const rows = input.map((raw, index) => {
            const fields = new Map(Object.entries(raw).map(([header, value]) => [normalize(header), clean(value)]));
            const get = (...names) => {
                for (const name of names) { const value = fields.get(normalize(name)); if (value) return value; }
                return '';
            };
            const citation = get('Cita', 'Cita bibliográfica', 'Referencia');
            const title = get('Título de la publicación', 'Título', 'Titulo de publicacion');
            const selection = get('Selección', 'Seleccion de la publicacion');
            const materia = get('Materia', 'Asignatura') || 'Sin materia';
            const catedra = get('Catedra', 'Cátedra') || get('IDCATEDRA') || 'Sin cátedra';
            const materiaKey = key([category, normalize(materia)]);
            const catedraKey = key([sourceId, materiaKey, normalize(get('IDCATEDRA') || catedra)]);
            const yearValue = get('Año del programa', 'Año programa', 'Programa');
            const yearMatch = yearValue.match(/\b(\d{4})\b/);
            const year = yearMatch ? Number(yearMatch[1]) : null;
            const slots = new Set();
            fields.forEach((value, header) => {
                const match = header.match(/^(?:nombre|apellido) (\d+)$/);
                if (match) slots.add(Number(match[1]));
            });
            if (!slots.size && (get('Apellido') || get('Nombre'))) slots.add(0);
            const authors = [], seen = new Set();
            Array.from(slots).sort((a, b) => a - b).forEach(slot => {
                const suffix = slot ? ' ' + slot : '';
                const last = get('Apellido' + suffix), first = get('Nombre' + suffix);
                const lastName = meaningful(last) ? last : '';
                const firstName = meaningful(first) ? first : '';
                const name = lastName && firstName ? `${lastName}, ${firstName}` : lastName || firstName;
                if (!name) return;
                const authorKey = normalize(name);
                if (!seen.has(authorKey)) {
                    seen.add(authorKey);
                    const genderValue = normalize(get('Genero' + suffix, 'Género' + suffix));
                    const gender = genderValue === 'femenino' ? 'Femenino' : genderValue === 'masculino' ? 'Masculino' : 'Otro/No especificado';
                    authors.push({ key: authorKey, name, gender });
                }
            });
            if (!meaningful(citation) && !meaningful(title)) return null;
            const authorKeys = authors.map(author => author.key).sort(compare);
            const hasTitle = meaningful(title);
            const textKey = hasTitle ? key(['work', normalize(title), meaningful(selection) ? normalize(selection) : '', authorKeys]) : key(['citation', normalize(citation)]);
            const textLabel = hasTitle ? title + (meaningful(selection) ? ' · ' + selection : '') : citation;
            return {
                id: key([sourceId, index]), sourceId, category, materia, materiaKey, catedra, catedraKey,
                year, citation, title, selection, editorial: get('Editorial'), authors, textKey, textLabel, raw
            };
        }).filter(Boolean);
        const labels = subjectLabels(rows);
        return rows.map(row => ({ ...row, materia: labels.get(row.materiaKey).label }));
    }

    // A programme remains in force until the next snapshot of the same scoped chair.
    function activeRows(rows, year) {
        if (year === 'all' || year === 'Todos' || year == null || year === '') return rows.slice();
        const target = Number(year);
        if (!Number.isFinite(target)) return [];
        const latest = new Map();
        rows.forEach(row => {
            if (Number.isInteger(row.year) && row.year <= target && (!latest.has(row.catedraKey) || row.year > latest.get(row.catedraKey))) latest.set(row.catedraKey, row.year);
        });
        return rows.filter(row => latest.has(row.catedraKey) && row.year === latest.get(row.catedraKey));
    }

    function buildConnections(rows, mode, groupBy) {
        mode = mode || 'authors';
        groupBy = groupBy || 'materia';
        const groups = new Map(), entities = new Map(), groupLabels = new Map();
        const materias = subjectLabels(rows);
        rows.forEach(row => {
            const groupId = groupBy === 'catedra' ? row.catedraKey : row.materiaKey;
            const materia = materias.get(row.materiaKey).label;
            const candidate = { label: groupBy === 'catedra' ? `${materia} · ${row.catedra}` : materia, year: row.year };
            if (!groups.has(groupId)) groups.set(groupId, {
                id: groupId, label: candidate.label,
                category: row.category, rowCount: 0
            });
            if (preferLabel(candidate, groupLabels.get(groupId))) {
                groupLabels.set(groupId, candidate);
                groups.get(groupId).label = candidate.label;
            }
            groups.get(groupId).rowCount++;
            const items = mode === 'texts' ? [{ id: row.textKey, label: row.textLabel }] : row.authors.map(author => ({ id: author.key, label: author.name }));
            items.forEach(item => {
                if (!entities.has(item.id)) entities.set(item.id, { id: item.id, label: item.label, groupIds: new Set(), rowIds: new Set() });
                const entity = entities.get(item.id);
                entity.groupIds.add(groupId);
                entity.rowIds.add(row.id);
            });
        });
        const shared = Array.from(entities.values()).filter(entity => entity.groupIds.size > 1).map(entity => ({
            id: entity.id, label: entity.label, groupIds: Array.from(entity.groupIds).sort(compare), rowIds: Array.from(entity.rowIds).sort(compare)
        })).sort((a, b) => b.groupIds.length - a.groupIds.length || compare(a.label, b.label) || compare(a.id, b.id));
        const connections = new Map();
        shared.forEach(entity => {
            for (let i = 0; i < entity.groupIds.length; i++) {
                for (let j = i + 1; j < entity.groupIds.length; j++) {
                    const from = entity.groupIds[i], to = entity.groupIds[j], id = key([from, to]);
                    if (!connections.has(id)) connections.set(id, { id, from, to, count: 0, entityIds: [] });
                    connections.get(id).entityIds.push(entity.id);
                    connections.get(id).count++;
                }
            }
        });
        return {
            groups: Array.from(groups.values()).sort((a, b) => compare(a.label, b.label) || compare(a.id, b.id)),
            entities: shared,
            connections: Array.from(connections.values()).sort((a, b) => b.count - a.count || compare(a.id, b.id))
        };
    }

    function summarize(rows) {
        const texts = new Set(), authors = new Set(), materias = new Set(), catedras = new Set(), publishers = new Map();
        const genders = { Femenino: 0, Masculino: 0, 'Otro/No especificado': 0 };
        rows.forEach(row => {
            texts.add(row.textKey); materias.add(row.materiaKey); catedras.add(row.catedraKey);
            row.authors.forEach(author => {
                authors.add(author.key);
                genders[author.gender] = (genders[author.gender] || 0) + 1;
            });
            if (meaningful(row.editorial)) {
                const publisherKey = normalize(row.editorial);
                if (!publishers.has(publisherKey)) publishers.set(publisherKey, { name: row.editorial, count: 0 });
                publishers.get(publisherKey).count++;
            }
        });
        return {
            rows: rows.length, texts: texts.size, authors: authors.size, materias: materias.size, catedras: catedras.size,
            genders, editorials: Array.from(publishers.values()).sort((a, b) => b.count - a.count || compare(a.name, b.name))
        };
    }

    return Object.freeze({ normalize, parseCSV, normalizeRows, activeRows, buildConnections, summarize });
});

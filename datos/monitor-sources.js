/* Add future bibliographic databases here; the interface uses the same pipeline. */
(function (root) {
    'use strict';
    const categories = [
        { id: 'obligatorias', label: 'Obligatorias', fullLabel: 'Materias obligatorias', color: '#ff7d29' },
        { id: 'especiales', label: 'Sociologías especiales', fullLabel: 'Sociologías especiales', color: '#269888' },
        { id: 'seminarios', label: 'Seminarios / Talleres', fullLabel: 'Seminarios y talleres', color: '#8061b0' },
        { id: 'teorias', label: 'Teorías sociológicas', fullLabel: 'Teorías sociológicas', color: '#397da4' }
    ];
    // The legacy workbook contains both corpora. An explicit scope prevents its
    // special-subject rows from being loaded again or mislabeled on partial failure.
    const obligatorySubjects = [
        'Economía', 'Filosofía', 'Historia Social Moderna Contemporánea',
        'Epistemología de las ciencias sociales', 'Historia del Conocimiento Sociológico 1',
        'Metodología 1', 'Historia Social Latinoamericana', 'Metodología 2',
        'Historia Social Argentina', 'Psicología social', 'Análisis de la Sociedad Argentina',
        'Sociología política', 'Metodología 3', 'Historia del Conocimiento Sociológico 2',
        'Sociología sistemática', 'Sociología General'
    ];
    const sources = [
        { id: 'obligatorias', category: 'obligatorias', label: 'Bibliografía de obligatorias', spreadsheetId: '1ARaGDBVnQaE2HijdVwLE6xe00fuaOJsZ', subjects: obligatorySubjects },
        { id: 'especiales', category: 'especiales', label: 'Bibliografía de especiales', spreadsheetId: '1SR48j4df9uaVdoj2UCBM31Bo88oEiZB-XxmqvCJHkiw', gid: '0', offeringYear: 2026 },
        { id: 'seminarios', category: 'seminarios', label: 'Bibliografía de seminarios y talleres', spreadsheetId: '1Qt2tdallefCuoVDAzizCcOChp_pH_zeUvkO-ObYBgs4', gid: '0', offeringYear: 2026 },
        { id: 'teorias', category: 'teorias', label: 'Bibliografía de teorías sociológicas', spreadsheetId: '16aIrZHUWdJs1x7S3vRA48RnpJwlGhb0jlJGWhtqSQiw', gid: '0', offeringYear: 2026 }
    ];

    async function loadSource(source, signal) {
        const controller = new AbortController();
        const abort = () => controller.abort();
        if (signal?.aborted) abort();
        signal?.addEventListener('abort', abort, { once: true });
        const timeout = setTimeout(abort, 25000);
        try {
            const url = `https://docs.google.com/spreadsheets/d/${source.spreadsheetId}/export?format=csv${source.gid != null ? '&gid=' + encodeURIComponent(source.gid) : ''}`;
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`No se pudo leer la fuente (HTTP ${response.status}).`);
            const text = await response.text();
            if (/^\s*<!doctype|^\s*<html/i.test(text)) throw new Error('La fuente no devolvió una tabla pública.');
            const parsed = root.GinoMonitorData.parseCSV(text);
            if (!parsed.length || !Object.keys(parsed[0]).some(key => root.GinoMonitorData.normalize(key) === 'materia')) {
                throw new Error('La tabla está vacía o no tiene la columna Materia.');
            }
            let rows = root.GinoMonitorData.normalizeRows(parsed, source);
            if (source.subjects) {
                const allowed = new Set(source.subjects.map(root.GinoMonitorData.normalize));
                rows = rows.filter(row => allowed.has(root.GinoMonitorData.normalize(row.materia)));
            }
            if (!rows.length) throw new Error('No se encontraron registros bibliográficos válidos.');
            return { source, rows, updatedAt: new Date().toISOString() };
        } catch (error) {
            if (error.name === 'AbortError') throw new Error('La fuente tardó demasiado en responder.');
            throw error;
        } finally {
            clearTimeout(timeout);
            signal?.removeEventListener('abort', abort);
        }
    }

    root.GinoMonitorSources = { categories, sources, loadSource };
})(window);

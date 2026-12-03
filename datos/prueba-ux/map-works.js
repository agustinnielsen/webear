/* Prefer the work title, or its selection when absent; preserve the source fields. */
(function (root, factory) {
    const data = typeof module === 'object' && module.exports ? require('../monitor-data.js') : root.GinoMonitorData;
    const api = factory(data);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.GinoMapWorks = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (data) {
    const missing = new Set(['', 's d', 'sd', 's t', 'sin datos', 'sin dato', 'sin titulo', 'no disponible', 'n a', 'na', 'null', 'undefined']);
    function workTitle(row) {
        return [row.title, row.selection].map(value => String(value ?? '').trim()).find(value => !missing.has(data.normalize(value))) || '';
    }
    function groupRowsByTitle(rows) {
        return rows.map(row => {
            const title = workTitle(row);
            if (!title) return row;
            return { ...row, textKey: JSON.stringify(['work-title', data.normalize(title)]), textLabel: title };
        });
    }
    return { groupRowsByTitle, workTitle };
});

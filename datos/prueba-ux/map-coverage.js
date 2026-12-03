/* Bibliographic coverage: one program per chair and publication year. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('../monitor-data.js'));
    else root.GinoMapCoverage = factory(root.GinoMonitorData);
})(typeof window === 'undefined' ? globalThis : window, function (D) {
    'use strict';
    function byYear(rows, years) {
        const programs = new Map();
        rows.forEach(row => {
            if (Number.isInteger(row.year)) programs.set(JSON.stringify([row.catedraKey, row.year]), row);
        });
        const entries = [...programs.values()];
        return years.map(year => {
            const represented = new Set(D.activeRows(entries, year).map(row => row.catedraKey)).size;
            const published = entries.filter(row => row.year === Number(year)).length;
            return { year: Number(year), published, carried: represented - published, represented };
        });
    }
    return Object.freeze({ byYear });
});

(function () {
    'use strict';

    const { memo, useEffect, useRef, useState } = React;
    const EMPTY_ROWS = [];
    const AURA_COLORS = [
        { bg: 'rgba(239, 246, 255, 0.45)', border: 'rgba(147, 197, 253, 0.9)' },
        { bg: 'rgba(240, 253, 244, 0.45)', border: 'rgba(134, 239, 172, 0.9)' },
        { bg: 'rgba(255, 241, 242, 0.45)', border: 'rgba(253, 164, 175, 0.9)' },
        { bg: 'rgba(255, 251, 235, 0.45)', border: 'rgba(252, 211, 77, 0.9)' },
        { bg: 'rgba(250, 245, 255, 0.45)', border: 'rgba(216, 180, 254, 0.9)' },
        { bg: 'rgba(248, 250, 252, 0.45)', border: 'rgba(203, 213, 225, 0.9)' }
    ];

    function tooltip(text) {
        const element = document.createElement('div');
        element.textContent = text;
        return element;
    }

    function textNodeLabel(text) {
        let label = String(text).replace(/\s+/g, ' ').trim();
        if (label.length > 80) label = label.slice(0, 77).trimEnd() + '…';
        if (label.length <= 40) return label;
        let split = label.lastIndexOf(' ', 42);
        if (split < 24) split = 40;
        return label.slice(0, split).trimEnd() + '\n' + label.slice(split).trimStart();
    }

    window.GinoOriginalMap = memo(function GinoOriginalMap({
        rows = EMPTY_ROWS, mode = 'authors', onEntityClick, onReady, active = true
    }) {
        const containerRef = useRef(null);
        const networkRef = useRef(null);
        const callbacksRef = useRef({ onEntityClick, onReady });
        const [libraryError, setLibraryError] = useState(false);
        const [isSettling, setIsSettling] = useState(false);
        callbacksRef.current = { onEntityClick, onReady };

        useEffect(() => {
            const counts = { nodes: 0, edges: 0, materias: 0, catedras: 0, entities: 0 };
            const report = () => {
                window.__ginoUxMapDebug = {
                    nodeKinds: { materia: counts.materias, catedra: counts.catedras, [mode === 'texts' ? 'texto' : 'autor']: counts.entities },
                    counts: { ...counts }
                };
                if (callbacksRef.current.onReady) callbacksRef.current.onReady({ ...counts });
            };
            if (!containerRef.current || rows.length === 0) { setIsSettling(false); report(); return; }
            if (!window.vis || !window.vis.Network || !window.vis.DataSet) {
                setLibraryError(true);
                setIsSettling(false);
                report();
                return;
            }
            setLibraryError(false);

            const nodes = new vis.DataSet();
            const edges = new vis.DataSet();
            const materias = new Map();
            const catedraNodes = new Map();
            const entityCatedras = new Map();
            const materiaGroups = new Map();
            const clickEntities = new Map();

            rows.forEach(row => {
                const m = row.materiaKey || row.materia || 'Sin Materia';
                const mcKey = row.catedraKey || JSON.stringify([m, row.catedra || 'Sin Cátedra']);
                if (!materias.has(m)) {
                    materias.set(m, row.materia || 'Sin Materia');
                    materiaGroups.set(m, new Set());
                }
                const previous = catedraNodes.get(mcKey);
                if (!previous || (row.year || 0) >= (previous.year || 0)) {
                    catedraNodes.set(mcKey, { m, titular: row.catedra || 'Sin Cátedra', year: row.year });
                }
                const items = mode === 'texts'
                    ? [{ id: row.textKey, label: row.textLabel || row.title || row.citation }]
                    : (row.authors || []).map(author => ({ id: author.key, label: author.name }));
                items.forEach(item => {
                    if (!item.id || !item.label) return;
                    if (!entityCatedras.has(item.id)) entityCatedras.set(item.id, { id: item.id, label: item.label, catedras: new Set(), rowIds: new Set() });
                    const entity = entityCatedras.get(item.id);
                    entity.catedras.add(mcKey);
                    entity.rowIds.add(row.id);
                });
            });

            materias.forEach((label, m) => {
                const mId = `m_${m}`;
                nodes.add({ id: mId, label: label.toUpperCase(), group: 'materia', shape: 'box', font: { size: 20, bold: true, color: '#2c3e50' }, color: { background: 'rgba(255,255,255,0.95)', border: '#94a3b8' }, shadow: true, mass: 3, margin: 15 });
                materiaGroups.get(m).add(mId);
            });

            catedraNodes.forEach(({ m, titular }, mcKey) => {
                const cNodeId = `c_${mcKey}`;
                nodes.add({ id: cNodeId, label: `Cátedra:\n${titular}`, group: 'catedra', shape: 'box', font: { size: 14, color: '#e66b1d' }, color: { background: 'rgba(255,205,171)', border: '#ff7d29' }, mass: 1.5, margin: 10 });
                materiaGroups.get(m).add(cNodeId);
                edges.add({ from: `m_${m}`, to: cNodeId, dashes: true, color: { color: '#94a3b8' }, width: 2, length: 50 });
            });

            // A citation counts once per connector, even when it contains repeated author slots.
            const connectors = Array.from(entityCatedras.values()).filter(entity => entity.catedras.size > 1);
            const appearances = connectors.map(entity => entity.rowIds.size);
            const minAppearances = Math.min(...appearances), maxAppearances = Math.max(...appearances);
            const nodeSize = count => maxAppearances === minAppearances ? 16
                : 16 + 18 * (Math.sqrt(count) - Math.sqrt(minAppearances)) / (Math.sqrt(maxAppearances) - Math.sqrt(minAppearances));
            connectors.forEach(entity => {
                const entityNodeId = `${mode === 'texts' ? 't' : 'a'}_${entity.id}`;
                const count = entity.rowIds.size;
                nodes.add({ id: entityNodeId, label: mode === 'texts' ? textNodeLabel(entity.label) : entity.label, title: tooltip(`${entity.label}\n${count.toLocaleString('es-AR')} citas · ${entity.catedras.size.toLocaleString('es-AR')} cátedras`), group: mode === 'texts' ? 'texto' : 'autor', shape: 'dot', size: nodeSize(count), font: { size: 13, bold: true, color: '#064e3b', background: 'rgba(255,255,255,0.85)' }, color: { background: '#10b981', border: '#047857' }, mass: 1 });
                entity.catedras.forEach(mcKey => {
                    edges.add({ from: `c_${mcKey}`, to: entityNodeId, color: { color: '#10b981', opacity: 0.7 }, width: 2, length: 200 });
                });
                clickEntities.set(entityNodeId, { id: entity.id, label: entity.label, rowIds: Array.from(entity.rowIds), mode });
            });

            const options = {
                interaction: { hover: true, tooltipDelay: 200 },
                physics: { stabilization: { enabled: true, iterations: 500, fit: true }, barnesHut: { gravitationalConstant: -3000, centralGravity: 0.1, springLength: 120, springConstant: 0.04, damping: 0.4 } }
            };
            setIsSettling(true);
            const network = new vis.Network(containerRef.current, { nodes, edges }, options);
            networkRef.current = network;
            network.once('stabilizationIterationsDone', () => setIsSettling(false));
            network.once('stabilized', () => setIsSettling(false));

            network.on('beforeDrawing', function (ctx) {
                let index = 0;
                materiaGroups.forEach(nodeIds => {
                    if (!nodeIds || nodeIds.size === 0) return;
                    const positions = network.getPositions(Array.from(nodeIds));
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    let hasPoints = false;
                    for (const id in positions) {
                        const pos = positions[id];
                        if (pos) { minX = Math.min(minX, pos.x); minY = Math.min(minY, pos.y); maxX = Math.max(maxX, pos.x); maxY = Math.max(maxY, pos.y); hasPoints = true; }
                    }
                    if (hasPoints) {
                        const colorSet = AURA_COLORS[index % AURA_COLORS.length];
                        const padding = 65; const width = maxX - minX + padding * 2; const height = maxY - minY + padding * 2; const radius = 15; const x = minX - padding; const y = minY - padding;
                        ctx.fillStyle = colorSet.bg; ctx.strokeStyle = colorSet.border; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
                        ctx.beginPath();
                        ctx.moveTo(x + radius, y); ctx.lineTo(x + width - radius, y); ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
                        ctx.lineTo(x + width, y + height - radius); ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
                        ctx.lineTo(x + radius, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
                        ctx.lineTo(x, y + radius); ctx.quadraticCurveTo(x, y, x + radius, y);
                        ctx.closePath();
                        ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
                    }
                    index++;
                });
            });

            network.on('click', function (params) {
                const entity = clickEntities.get(params.nodes[0]);
                if (entity && callbacksRef.current.onEntityClick) callbacksRef.current.onEntityClick(entity);
            });
            counts.nodes = nodes.length;
            counts.edges = edges.length;
            counts.materias = materias.size;
            counts.catedras = catedraNodes.size;
            counts.entities = clickEntities.size;
            report();

            return () => {
                network.destroy();
                if (networkRef.current === network) networkRef.current = null;
            };
        }, [rows, mode]);

        // Hiding a tab preserves its network and the positions the visitor arranged.
        useEffect(() => {
            if (!active) return;
            const frame = requestAnimationFrame(() => {
                const network = networkRef.current;
                if (network) { network.setSize('100%', '100%'); network.redraw(); }
            });
            return () => cancelAnimationFrame(frame);
        }, [active]);

        const fit = () => { if (networkRef.current) networkRef.current.fit({ animation: { duration: 250, easingFunction: 'easeInOutQuad' } }); };
        const zoom = factor => {
            const network = networkRef.current;
            if (network) network.moveTo({ scale: network.getScale() * factor, animation: { duration: 200, easingFunction: 'easeInOutQuad' } });
        };

        return (
            <div className="ux-original-map" style={{ height: 600, position: 'relative' }} role="region" aria-label={`Mapa interactivo de ${mode === 'texts' ? 'textos' : 'autores'} coincidentes`}>
                <div className="ux-map-legend">
                    <strong>Leyenda Interactiva</strong>
                    <div className="ux-map-legend-item"><span className="ux-map-swatch area" aria-hidden="true" />Áreas Temáticas</div>
                    <div className="ux-map-legend-item"><span className="ux-map-swatch materia" aria-hidden="true" />Materias</div>
                    <div className="ux-map-legend-item"><span className="ux-map-swatch catedra" aria-hidden="true" />Cátedras</div>
                    <div className="ux-map-legend-item"><span className="ux-map-swatch entity" aria-hidden="true" />{mode === 'texts' ? 'Textos Conectores' : 'Autores Conectores'}</div>
                    <p className="ux-map-size-legend">Más citas, mayor tamaño.</p>
                </div>
                <div ref={containerRef} className="ux-map-canvas" style={{ position: 'absolute', inset: 0 }} />
                {isSettling && rows.length > 0 && !libraryError && <div className="ux-map-loading" role="status">Acomodando la red…</div>}
                <div className="ux-map-toolbar" role="group" aria-label="Controles del mapa">
                    <button type="button" onClick={fit}>Ajustar vista</button>
                    <button type="button" onClick={() => zoom(1.25)} aria-label="Acercar el mapa" title="Acercar">+</button>
                    <button type="button" onClick={() => zoom(0.8)} aria-label="Alejar el mapa" title="Alejar">−</button>
                </div>
                {(rows.length === 0 || libraryError) && (
                    <div className="ux-map-empty" role="status">{libraryError ? 'No se pudo cargar la biblioteca del mapa. Recargá la página para volver a intentar.' : 'Ninguna cátedra visible en el mapa.'}</div>
                )}
            </div>
        );
    });
})();

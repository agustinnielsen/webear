/* Original /datos charts, extracted without changing their drawing or interactions. */
(function () {
    'use strict';
        const SearchIcon = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;

        const SLICE_COLORS = ['#ff7d29', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899', '#14b8a6', '#94a3b8'];

        const SVGGenderDonut = ({ data, unitLabel = 'Autorías' }) => {
            const total = data['Femenino'] + data['Masculino'] + data['Otro/No especificado'];
            if (total === 0) return <div className="text-sm text-slate-400 h-full flex items-center justify-center">Sin datos de género</div>;
            const chartData = [
                { name: 'Femenino', count: data['Femenino'], color: '#10b981' }, 
                { name: 'Masculino', count: data['Masculino'], color: '#94a3b8' }, 
                { name: 'Otro/No esp.', count: data['Otro/No especificado'], color: '#e2e8f0' } 
            ].filter(d => d.count > 0);
            let currentAngle = 0;
            return (
                <div className="flex flex-col h-full items-center justify-center pt-2">
                    <div className="relative w-full aspect-square max-h-[140px] mx-auto mb-4">
                        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90 drop-shadow-sm">
                            {chartData.map((item, idx) => {
                                const angle = (item.count / total) * 360;
                                if (angle === 360) return <circle key={idx} cx="50" cy="50" r="50" fill={item.color} />;
                                const startAngle = currentAngle;
                                const endAngle = currentAngle + angle;
                                currentAngle = endAngle;
                                const x1 = 50 + 50 * Math.cos(Math.PI * startAngle / 180);
                                const y1 = 50 + 50 * Math.sin(Math.PI * startAngle / 180);
                                const x2 = 50 + 50 * Math.cos(Math.PI * endAngle / 180);
                                const y2 = 50 + 50 * Math.sin(Math.PI * endAngle / 180);
                                const largeArcFlag = angle > 180 ? 1 : 0;
                                const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
                                return <path key={idx} d={pathData} fill={item.color} className="transition-opacity hover:opacity-80 stroke-white stroke-[1.5]"><title>{`${item.name}: ${item.count} ${unitLabel.toLowerCase()} (${Math.round((item.count / total) * 100)}%)`}</title></path>;
                            })}
                            <circle cx="50" cy="50" r="28" fill="#ffffff" />
                            <text x="50" y="47" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="bold" fill="#2c3e50">{total}</text>
                            <text x="50" y="62" transform="rotate(90 50 50)" textAnchor="middle" dominantBaseline="middle" fontSize="9" fontWeight="500" fill="#64748b">{unitLabel}</text>
                        </svg>
                    </div>
                    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 w-full mt-auto">
                        {chartData.map((item, idx) => (
                            <div key={idx} className="flex items-center text-xs">
                                <div className="w-3 h-3 rounded-full mr-1.5 flex-shrink-0" style={{ backgroundColor: item.color }}></div>
                                <span className="text-slate-600 font-medium">{item.name}</span>
                                <span className="text-slate-400 ml-1 font-bold">{Math.round((item.count / total) * 100)}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        };

        const SVGCompositionPie = ({ data, onAuthorClick }) => {
            if (!data || data.length === 0) return <div className="text-sm text-slate-400 h-full flex items-center justify-center">Sin datos vigentes</div>;
            const topN = data.slice(0, 10);
            const othersCount = data.slice(10).reduce((sum, item) => sum + item.count, 0);
            const chartData = [...topN];
            if (othersCount > 0) chartData.push({ name: 'Otros', count: othersCount });
            const total = chartData.reduce((sum, item) => sum + item.count, 0);
            let currentAngle = 0;

            return (
                <div className="ux-composition-pie">
                    <div className="ux-composition-disc">
                        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90 drop-shadow-sm">
                            {chartData.map((item, idx) => {
                                const angle = (item.count / total) * 360;
                                const itemColor = item.color || SLICE_COLORS[idx % SLICE_COLORS.length];
                                if (angle === 360) {
                                    return (
                                        <circle key={idx} cx="50" cy="50" r="50" fill={itemColor} className={`transition-opacity ${onAuthorClick && item.name !== 'Otros' ? 'hover:opacity-80 cursor-pointer' : ''}`} onClick={() => onAuthorClick && item.name !== 'Otros' && onAuthorClick(item.name)}>
                                            <title>{`${item.name}: ${item.count} citas (${Math.round((item.count / total) * 100)}%)`}</title>
                                        </circle>
                                    );
                                }
                                const startAngle = currentAngle;
                                const endAngle = currentAngle + angle;
                                currentAngle = endAngle;
                                const x1 = 50 + 50 * Math.cos(Math.PI * startAngle / 180);
                                const y1 = 50 + 50 * Math.sin(Math.PI * startAngle / 180);
                                const x2 = 50 + 50 * Math.cos(Math.PI * endAngle / 180);
                                const y2 = 50 + 50 * Math.sin(Math.PI * endAngle / 180);
                                const largeArcFlag = angle > 180 ? 1 : 0;
                                const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
                                return (
                                    <path key={idx} d={pathData} fill={itemColor} className={`transition-opacity stroke-white stroke-[0.5] ${onAuthorClick && item.name !== 'Otros' ? 'hover:opacity-80 cursor-pointer' : ''}`} onClick={() => onAuthorClick && item.name !== 'Otros' && onAuthorClick(item.name)}>
                                        <title>{`${item.name}: ${item.count} citas (${Math.round((item.count / total) * 100)}%)`}</title>
                                    </path>
                                );
                            })}
                        </svg>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                        <div className="space-y-1.5">
                            {chartData.map((item, idx) => {
                                const itemColor = item.color || SLICE_COLORS[idx % SLICE_COLORS.length];
                                return (
                                    <div key={idx} className={`flex items-center text-xs p-1 rounded transition-colors ${onAuthorClick && item.name !== 'Otros' ? 'hover:bg-slate-100 cursor-pointer' : ''}`} onClick={() => onAuthorClick && item.name !== 'Otros' && onAuthorClick(item.name)}>
                                        <div className="w-3 h-3 rounded-full mr-2 flex-shrink-0" style={{ backgroundColor: itemColor }}></div>
                                        <span className={`font-medium truncate flex-1 pr-2 ${onAuthorClick && item.name !== 'Otros' ? 'text-slate-700' : 'text-slate-500'}`}>{item.name}</span>
                                        <span className="text-slate-500 font-bold whitespace-nowrap">{item.count} <span className="font-normal text-slate-400 ml-0.5">({Math.round((item.count / total) * 100)}%)</span></span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            );
        };

        const SVGAuthorEvolutionLineChart = ({ selectedAuthors, evolution, yearlyDataMap, onNodeClick }) => {
            if (!selectedAuthors || selectedAuthors.length === 0) {
                return (
                    <div className="w-full py-12 flex flex-col items-center justify-center text-slate-400">
                        <SearchIcon className="h-8 w-8 mb-3 opacity-40" />
                        <span className="text-sm font-medium">Busca y selecciona un autor para ver su evolución.</span>
                    </div>
                );
            }
            if (!evolution || evolution.length === 0) return <div className="w-full py-12 flex items-center justify-center text-slate-400 text-sm">No hay datos temporales disponibles.</div>;

            const years = evolution.map(e => e.year);
            let maxY = 1;
            selectedAuthors.forEach(author => { years.forEach(year => { const count = yearlyDataMap[year]?.[author] || 0; if (count > maxY) maxY = count; }); });
            maxY = Math.ceil(maxY * 1.15);
            if (maxY < 5) maxY = 5; 

            const getX = (index) => {
                if (years.length === 1) return 410; 
                return 40 + (740 / (years.length - 1)) * index;
            };

            return (
                <div className="w-full h-64 sm:h-80 relative group">
                    <svg viewBox="0 0 800 300" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                        {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                            const y = 260 - (240 * ratio);
                            const val = Math.round(maxY * ratio);
                            return (
                                <g key={`grid-${ratio}`}>
                                    <line x1="40" y1={y} x2="780" y2={y} stroke="#f1f5f9" strokeDasharray={ratio === 0 ? "" : "4 4"} />
                                    <text x="30" y={y} fill="#94a3b8" fontSize="10" fontWeight="500" textAnchor="end" dominantBaseline="middle">{val}</text>
                                </g>
                            );
                        })}

                        {years.map((year, i) => {
                            const x = getX(i);
                            return <text key={`lbl-${year}`} x={x} y="285" fill="#64748b" fontSize="11" fontWeight="bold" textAnchor="middle">{year}</text>;
                        })}

                        {selectedAuthors.map((author, aIdx) => {
                            const color = SLICE_COLORS[aIdx % SLICE_COLORS.length];
                            const points = years.map((year, i) => {
                                const count = yearlyDataMap[year]?.[author] || 0;
                                const x = getX(i);
                                const y = 260 - ((count / maxY) * 240);
                                return { x, y, count, year };
                            });
                            const pathD = `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`;

                            return (
                                <g key={`line-${author}`}>
                                    <path d={pathD} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="transition-all duration-300 drop-shadow-sm" />
                                    {points.map((p, i) => (
                                        <g key={`point-${i}`}>
                                            <circle cx={p.x} cy={p.y} r="15" fill="transparent" />
                                            <circle 
                                                cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke={color} strokeWidth="2.5" className="transition-all duration-200 cursor-pointer"
                                                onClick={() => onNodeClick && onNodeClick(author, p.year)}
                                                onMouseEnter={(e) => { e.target.setAttribute('r', '7'); e.target.setAttribute('fill', color); }}
                                                onMouseLeave={(e) => { e.target.setAttribute('r', '5'); e.target.setAttribute('fill', '#ffffff'); }}
                                            >
                                                <title>{`${author} \nAño: ${p.year}\nCitas vigentes: ${p.count}`}</title>
                                            </circle>
                                        </g>
                                    ))}
                                </g>
                            );
                        })}
                    </svg>
                </div>
            );
        };

    window.GinoOriginalCharts = {
        GenderDonut: SVGGenderDonut,
        CompositionPie: SVGCompositionPie,
        AuthorEvolutionLineChart: SVGAuthorEvolutionLineChart,
        colors: SLICE_COLORS
    };
})();

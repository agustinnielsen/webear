(function () {
        const firebaseConfig = {
            apiKey: "AIzaSyBnpshX3I7ZY3EUoraDZPdb2W6B6HZOYR0",
            authDomain: "social-sociales.firebaseapp.com",
            projectId: "social-sociales",
            storageBucket: "social-sociales.firebasestorage.app",
            messagingSenderId: "18764420760",
            appId: "1:18764420760:web:92e33662d4e0b050cfa2ed",
            measurementId: "G-8BZFCJBMY6"
        };

        let db = null;
        function connectReviews() {
            if (!window.firebase || typeof firebase.firestore !== 'function') throw new Error('El servicio de reseñas no pudo cargarse.');
            // Trayectorias may have already created a named app without a default app.
            // Keep this public reader independent of every other feature's connection.
            const existing = firebase.apps.find(app => app.name === 'gino-datos-reviews');
            const app = existing || firebase.initializeApp(firebaseConfig, 'gino-datos-reviews');
            const connection = app.firestore();
            if (!existing) connection.settings({ experimentalForceLongPolling: true, useFetchStreams: false });
            db = connection;
        }
        
        let datosGlobales = null;
        let selectedMateriaKey = 'global'; 

        const marqueeContainer = document.getElementById('marqueeContainer');
        let autoScrollInterval;
        let isHovering = false;

        function startAutoScroll() {
            if(autoScrollInterval) clearInterval(autoScrollInterval);
            autoScrollInterval = setInterval(() => {
                if(!isHovering && !document.hidden && !document.getElementById('reviews-panel').hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    marqueeContainer.scrollLeft += 1;
                    if(marqueeContainer.scrollLeft >= (marqueeContainer.scrollWidth - marqueeContainer.clientWidth)) {
                        marqueeContainer.scrollLeft = 0;
                    }
                }
            }, 30); 
        }

        function setupCarouselButtons() {
            const prevBtn = document.getElementById('prevBtn');
            const nextBtn = document.getElementById('nextBtn');
            prevBtn.addEventListener('click', () => marqueeContainer.scrollBy({ left: -250, behavior: 'smooth' }));
            nextBtn.addEventListener('click', () => marqueeContainer.scrollBy({ left: 250, behavior: 'smooth' }));
            marqueeContainer.addEventListener('mouseenter', () => isHovering = true);
            marqueeContainer.addEventListener('mouseleave', () => isHovering = false);
            prevBtn.addEventListener('mouseenter', () => isHovering = true);
            prevBtn.addEventListener('mouseleave', () => isHovering = false);
            nextBtn.addEventListener('mouseenter', () => isHovering = true);
            nextBtn.addEventListener('mouseleave', () => isHovering = false);
            startAutoScroll();
        }

        async function cargarDatos() {
            const container = document.getElementById('wordCloud');
            const dateLabel = document.getElementById('lastUpdateDate');
            const statsTrack = document.getElementById('statsTrack');
            
            try {
                if (!db) connectReviews();
                const docPalabras = await db.collection('datos').doc('palabras_clave').get();
                if (!docPalabras.exists) {
                    container.innerHTML = `<div style="text-align:center; color: #888; padding: 2rem;"><p>Aún no se han generado datos.</p></div>`;
                    dateLabel.textContent = "Sin datos";
                    statsTrack.innerHTML = '<div style="padding:1rem">Sin datos estadísticos</div>';
                    return true;
                }

                datosGlobales = docPalabras.data();
                const stats = datosGlobales.stats || {};
                const topWords = datosGlobales.topPalabras || [];
                const realTotalResenas = stats.totalResenas || 0;
                const totalUsuarios = stats.totalUsuarios || 0;
                const startResenas = realTotalResenas;

                const statsItems = [
                    { label: "Palabras Analizadas", value: formateaNumero(stats.totalPalabras || 0) },
                    { label: "Reseñas Procesadas", value: startResenas, isReviewCounter: true },
                    { label: "Usuarios Participantes", value: stats.totalUsuarios || "-" },
                    { label: "Palabra #1", value: topWords[0] ? topWords[0].text : "-" },
                    { label: "Palabra #2", value: topWords[1] ? topWords[1].text : "-" },
                    { label: "Palabra #3", value: topWords[2] ? topWords[2].text : "-" },
                    { label: "Cátedras Totales", value: stats.totalCatedras || "-" },
                    { label: "Sociologías Especiales", value: stats.totalEspeciales || "-" },
                    { label: "Teorías Sociológicas", value: stats.totalTeorias || "-" },
                    { label: "Seminarios y Talleres", value: stats.totalTalleres || "-" }
                ];

                statsTrack.innerHTML = ''; 
                const createBox = (item) => {
                    const box = document.createElement('div');
                    box.className = 'stat-box';
                    const value = document.createElement('div');
                    value.className = 'stat-number'; value.textContent = item.value;
                    const label = document.createElement('div');
                    label.className = 'stat-label'; label.textContent = item.label;
                    box.append(value, label);
                    return box;
                };

                for(let i=0; i<3; i++) {
                    statsItems.forEach(item => statsTrack.appendChild(createBox(item)));
                }

                setupCarouselButtons();

                if (datosGlobales.ultimaActualizacion) {
                    const fecha = datosGlobales.ultimaActualizacion.toDate();
                    dateLabel.textContent = `Actualizado: ${fecha.toLocaleDateString()} ${fecha.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
                } else {
                    dateLabel.textContent = "Sin fecha";
                }
                
                inicializarFiltros();
                const usuariosText = totalUsuarios > 0 ? `, escritas por ${totalUsuarios} estudiantes` : '';
                document.getElementById('cloudSubtitle').textContent = `En base a ${realTotalResenas} reseñas de toda la carrera${usuariosText}`;
                renderizarNube(topWords, container);
                return true;

            } catch (error) {
                console.error("Error cargando datos:", error);
                container.textContent = 'No se pudieron cargar las reseñas. Probá de nuevo más tarde.';
                const retry = document.createElement('button');
                retry.type = 'button'; retry.className = 'btn-outline'; retry.textContent = 'Reintentar';
                retry.addEventListener('click', () => window.GinoReviews.load());
                container.appendChild(retry);
                dateLabel.textContent = 'Sin conexión';
                statsTrack.innerHTML = '<div style="padding:1rem; color:red">Error al cargar estadísticas</div>';
                return false;
            }
        }

        function inicializarFiltros() {
            const materiaInput = document.getElementById('filterMateriaInput');
            const materiaDropdown = document.getElementById('materiaDropdown');
            const catedraSelect = document.getElementById('filterCatedra');
            
            const renderDropdown = (filterText = '') => {
                materiaDropdown.innerHTML = '';
                if ('todas las materias'.includes(filterText.toLowerCase()) || filterText === '') {
                    const globalItem = document.createElement('div');
                    globalItem.className = 'dropdown-item';
                    if (selectedMateriaKey === 'global') globalItem.classList.add('selected');
                    globalItem.textContent = 'Todas las materias';
                    globalItem.addEventListener('click', () => selectMateria('global', 'Todas las materias'));
                    materiaDropdown.appendChild(globalItem);
                }
                if (datosGlobales && datosGlobales.desglose) {
                    const materias = Object.keys(datosGlobales.desglose).sort();
                    materias.forEach(mat => {
                        if (mat.toLowerCase().includes(filterText.toLowerCase())) {
                            const item = document.createElement('div');
                            item.className = 'dropdown-item';
                            if (selectedMateriaKey === mat) item.classList.add('selected');
                            item.textContent = mat;
                            item.addEventListener('click', () => selectMateria(mat, mat));
                            materiaDropdown.appendChild(item);
                        }
                    });
                }
                if (materiaDropdown.children.length > 0) materiaDropdown.classList.add('active');
                else materiaDropdown.classList.remove('active');
            };

            materiaInput.addEventListener('input', (e) => renderDropdown(e.target.value));
            materiaInput.addEventListener('focus', () => renderDropdown(materiaInput.value));
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.search-wrapper')) materiaDropdown.classList.remove('active');
            });

            const selectMateria = (key, displayName) => {
                selectedMateriaKey = key;
                materiaInput.value = displayName;
                materiaDropdown.classList.remove('active');
                
                const cloudContainer = document.getElementById('wordCloud');
                const subtitle = document.getElementById('cloudSubtitle');
                
                if (key === 'global') {
                    catedraSelect.disabled = true;
                    catedraSelect.value = 'all';
                    catedraSelect.innerHTML = '<option value="all">Todas las cátedras</option>'; 
                    document.getElementById('cloudTitle').textContent = "Vocabulario Social (Global)";
                    
                    const totalGlobal = datosGlobales.stats ? (datosGlobales.stats.totalResenas || datosGlobales.totalResenas) : 0;
                    const totalUsuarios = datosGlobales.stats ? (datosGlobales.stats.totalUsuarios || 0) : 0;
                    const usuariosText = totalUsuarios > 0 ? `, escritas por ${totalUsuarios} estudiantes` : '';
                    subtitle.textContent = `En base a ${totalGlobal} reseñas de toda la carrera${usuariosText}`;
                    renderizarNube(datosGlobales.topPalabras, cloudContainer);
                } else {
                    catedraSelect.disabled = false;
                    llenarCatedras(key);
                    const datosMateria = datosGlobales.desglose[key];
                    const palabrasMateria = datosMateria.global || [];
                    const totalMateria = datosMateria.totalResenas || '?';
                    subtitle.textContent = `En base a ${totalMateria} reseñas`;
                    document.getElementById('cloudTitle').textContent = `En ${key}`;
                    renderizarNube(palabrasMateria, cloudContainer);
                }
            };

            catedraSelect.addEventListener('change', () => {
                const materia = selectedMateriaKey;
                const catedra = catedraSelect.value;
                const cloudContainer = document.getElementById('wordCloud');
                if (materia === 'global') return; 
                const datosMateria = datosGlobales.desglose[materia];
                if (catedra === 'all') {
                    renderizarNube(datosMateria.global || [], cloudContainer);
                    document.getElementById('cloudTitle').textContent = `En ${materia}`;
                } else {
                    const palabrasCatedra = datosMateria.catedras[catedra] || [];
                    renderizarNube(palabrasCatedra, cloudContainer);
                    document.getElementById('cloudTitle').textContent = `Cátedra ${catedra}`;
                }
            });
        }

        function llenarCatedras(materia) {
            const catedraSelect = document.getElementById('filterCatedra');
            while (catedraSelect.options.length > 1) catedraSelect.remove(1);
            if (datosGlobales.desglose[materia] && datosGlobales.desglose[materia].catedras) {
                const catedras = Object.keys(datosGlobales.desglose[materia].catedras).sort();
                catedras.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat;
                    option.textContent = cat;
                    catedraSelect.appendChild(option);
                });
            }
        }

        function renderizarNube(palabras, container) {
            container.style.opacity = '0';
            setTimeout(() => {
                container.innerHTML = '';
                if (!palabras || palabras.length === 0) {
                    container.innerHTML = '<div style="color:#888; padding:2rem;">No hay suficientes datos para este filtro.</div>';
                    container.style.opacity = '1';
                    return;
                }
                const maxCount = Math.max(...palabras.map(p => p.size));
                const minCount = Math.min(...palabras.map(p => p.size));
                const palabrasMezcladas = [...palabras].sort(() => Math.random() - 0.5);

                palabrasMezcladas.forEach(item => {
                    const span = document.createElement('span');
                    span.className = 'word-tag';
                    span.textContent = item.text;
                    span.dataset.count = `${item.size} veces`; 
                    let percent = maxCount !== minCount ? (item.size - minCount) / (maxCount - minCount) : 0.5; 
                    const fontSize = 0.85 + (percent * 2.5);
                    const opacity = 0.6 + (percent * 0.4);   
                    const fontWeight = 400 + (Math.round(percent * 5) * 100); 

                    span.style.fontSize = `${fontSize}rem`;
                    span.style.opacity = opacity;
                    span.style.fontWeight = fontWeight;
                    if (percent > 0.8) span.style.color = 'var(--primary-color)';
                    else if (percent > 0.6) span.style.color = 'var(--primary-color)';
                    container.appendChild(span);
                });
                container.style.opacity = '1';
            }, 300);
        }

        function formateaNumero(num) {
            return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        }

        function configurarSidebar() {
            const menuBtn = document.getElementById('menuBtn');
            const sidebar = document.getElementById('mainSidebar');
            const overlay = document.getElementById('sidebarOverlay');
            const closeBtn = document.getElementById('closeSidebar');
            const sidebarCollaborateBtn = document.getElementById('sidebarCollaborateBtn');
            const collaborateModal = document.getElementById('collaborateModal');
            const closeCollaborate = document.getElementById('closeCollaborate');

            function openSidebar() { sidebar.classList.add('active'); overlay.classList.add('active'); document.body.style.overflow = 'hidden'; }
            function closeSidebar() { sidebar.classList.remove('active'); overlay.classList.remove('active'); document.body.style.overflow = ''; }

            menuBtn.addEventListener('click', openSidebar);
            closeBtn.addEventListener('click', closeSidebar);
            overlay.addEventListener('click', closeSidebar);

            sidebarCollaborateBtn.addEventListener('click', (e) => {
                e.preventDefault(); closeSidebar(); collaborateModal.classList.add('active');
            });
            closeCollaborate.addEventListener('click', () => collaborateModal.classList.remove('active'));
            window.addEventListener('click', (e) => { if (e.target === collaborateModal) collaborateModal.classList.remove('active'); });
        }

        let reviewsLoaded = false;
        let reviewsLoading = false;
        window.GinoReviews = { async load() {
            if (reviewsLoaded || reviewsLoading) return;
            reviewsLoading = true;
            try { reviewsLoaded = await cargarDatos(); }
            finally { reviewsLoading = false; }
        } };
        document.addEventListener('DOMContentLoaded', configurarSidebar);
    
})();

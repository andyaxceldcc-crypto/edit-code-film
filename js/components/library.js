/* ==========================================
   FILMORACPP - LIBRARY PANEL AND SNIPPETS (library.js)
   ========================================== */

import { state } from '../state.js';

export class Library {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.render();
        this.setupListeners();
    }

    render() {
        this.parentEl.innerHTML = `
            <div class="library-panel">
                <div class="panel-header">
                    <h3>Biblioteca</h3>
                    <button id="btn-add-custom-snippet" class="btn-tool" title="Crear Bloque Vacío">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
                
                <div class="panel-content">
                    <div id="library-tabs-content" class="snippet-grid">
                        <!-- Loaded dynamically -->
                    </div>
                </div>
            </div>
        `;
        this.renderSnippets();
    }

    renderSnippets() {
        const grid = document.getElementById('library-tabs-content');
        if (!grid) return;

        grid.innerHTML = '';
        
        state.stockSnippets.forEach(snippet => {
            const card = document.createElement('div');
            card.className = 'snippet-card';
            card.setAttribute('draggable', 'true');
            card.setAttribute('data-id', snippet.id);
            
            card.innerHTML = `
                <div class="snippet-info">
                    <div class="snippet-icon-container">
                        <i class="${snippet.icon}"></i>
                    </div>
                    <div>
                        <div class="snippet-name">${snippet.title}</div>
                        <div class="snippet-type">${snippet.type === "headers" ? "Cabecera" : snippet.type === "classes" ? "Clase" : "Algoritmo"}</div>
                    </div>
                </div>
                <div class="snippet-drag-handle">
                    <i class="fa-solid fa-grip-vertical"></i>
                </div>
            `;
            
            // Drag and drop event handlers
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('application/json', JSON.stringify(snippet));
                e.dataTransfer.effectAllowed = 'copy';
                card.style.opacity = '0.5';
            });

            card.addEventListener('dragend', () => {
                card.style.opacity = '1';
            });

            grid.appendChild(card);
        });
    }

    setupListeners() {
        const addBtn = document.getElementById('btn-add-custom-snippet');
        
        addBtn.addEventListener('click', () => {
            const customTitle = prompt("Escribe el nombre de tu nuevo bloque de código C++:", "MiBloqueCustom");
            if (!customTitle) return;

            const newSnippet = {
                id: 'custom-' + Date.now(),
                title: customTitle,
                type: "logic",
                icon: "fa-solid fa-code",
                code: `// ${customTitle}\nvoid miFuncion() {\n    // Escribe tu código C++ aquí\n}`
            };

            state.stockSnippets.unshift(newSnippet);
            this.renderSnippets();
        });
    }
}

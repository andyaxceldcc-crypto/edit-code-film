/* ==========================================
   FILMORACPP - TRANSITIONS/CONNECTORS PANEL (transitions.js)
   ========================================== */

import { state } from '../state.js';

export class Transitions {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.stockTransitions = [
            {
                id: 't-namespace',
                title: 'using namespace std;',
                icon: 'fa-solid fa-arrows-split-up-and-left',
                type: 'headers',
                code: 'using namespace std;'
            },
            {
                id: 't-trycatch',
                title: 'Bloque Try-Catch',
                icon: 'fa-solid fa-shield-halved',
                type: 'logic',
                code: 'try {\n    // Intentar código\n} catch(const std::exception& e) {\n    std::cerr << "Error: " << e.what() << std::endl;\n}'
            },
            {
                id: 't-time-calc',
                title: 'Calculador de Tiempo',
                icon: 'fa-solid fa-stopwatch',
                type: 'logic',
                code: 'auto start = std::chrono::high_resolution_clock::now();\n// Código a medir...\nauto end = std::chrono::high_resolution_clock::now();\nstd::cout << "Duración: " << std::chrono::duration<double, std::milli>(end-start).count() << " ms" << std::endl;'
            },
            {
                id: 't-pragma',
                title: '#pragma once',
                icon: 'fa-solid fa-fingerprint',
                type: 'headers',
                code: '#pragma once'
            }
        ];
        this.render();
    }

    render() {
        this.parentEl.innerHTML = `
            <div class="library-panel">
                <div class="panel-header">
                    <h3>Conectores</h3>
                </div>
                <div class="panel-content">
                    <div id="transitions-grid" class="snippet-grid">
                        <!-- Loaded dynamically -->
                    </div>
                </div>
            </div>
        `;
        this.renderTransitions();
    }

    renderTransitions() {
        const grid = document.getElementById('transitions-grid');
        if (!grid) return;

        grid.innerHTML = '';
        
        this.stockTransitions.forEach(trans => {
            const card = document.createElement('div');
            card.className = 'snippet-card';
            card.setAttribute('draggable', 'true');
            card.setAttribute('data-id', trans.id);
            
            card.innerHTML = `
                <div class="snippet-info">
                    <div class="snippet-icon-container" style="color: var(--accent-yellow)">
                        <i class="${trans.icon}"></i>
                    </div>
                    <div>
                        <div class="snippet-name">${trans.title}</div>
                        <div class="snippet-type">Bloque Conector</div>
                    </div>
                </div>
                <div class="snippet-drag-handle">
                    <i class="fa-solid fa-grip-vertical"></i>
                </div>
            `;
            
            card.addEventListener('dragstart', (e) => {
                const dragData = {
                    id: trans.id,
                    title: trans.title,
                    type: trans.type,
                    icon: trans.icon,
                    code: trans.code
                };
                e.dataTransfer.setData('application/json', JSON.stringify(dragData));
                e.dataTransfer.effectAllowed = 'copy';
                card.style.opacity = '0.5';
            });

            card.addEventListener('dragend', () => {
                card.style.opacity = '1';
            });

            grid.appendChild(card);
        });
    }
}

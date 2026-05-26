/* ==========================================
   FILMORACPP - HEADER COMPONENT (header.js)
   ========================================== */

import { state } from '../state.js';
import { compiler } from '../compiler.js';

export class Header {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.render();
        this.setupListeners();
    }

    render() {
        this.parentEl.innerHTML = `
            <header class="editor-header">
                <div class="header-left">
                    <div class="brand">
                        <i class="fa-solid fa-clapperboard brand-icon"></i>
                        <span>Filmora<span class="hl">CPP</span></span>
                    </div>
                    <div class="project-title-container">
                        <input type="text" id="project-title-input" class="project-title" value="${state.projectTitle}" placeholder="MiProyectoCPP">
                    </div>
                </div>
                
                <div class="header-center">
                    <button id="btn-undo" class="btn-header" title="Deshacer (Ctrl+Z)" disabled>
                        <i class="fa-solid fa-arrow-rotate-left"></i> Deshacer
                    </button>
                    <button id="btn-redo" class="btn-header" title="Rehacer (Ctrl+Y)" disabled>
                        <i class="fa-solid fa-arrow-rotate-right"></i> Rehacer
                    </button>
                    <div class="timeline-tools-divider"></div>
                    <button id="btn-compile" class="btn-header" title="Compilar Código C++ (Ctrl+B)">
                        <i class="fa-solid fa-screwdriver-wrench"></i> Compilar
                    </button>
                </div>

                <div class="header-right">
                    <button id="btn-export-cpp" class="btn-header primary-action" title="Exportar Proyecto Consolidado">
                        <i class="fa-solid fa-file-export"></i> Exportar / Renderizar
                    </button>
                </div>
            </header>
        `;
    }

    setupListeners() {
        const titleInput = document.getElementById('project-title-input');
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        const compileBtn = document.getElementById('btn-compile');
        const exportBtn = document.getElementById('btn-export-cpp');

        // Handle rename
        titleInput.addEventListener('change', (e) => {
            state.setProjectTitle(e.target.value);
        });

        // Handle Undo/Redo click
        undoBtn.addEventListener('click', () => state.undo());
        redoBtn.addEventListener('click', () => state.redo());

        // Handle Compile click
        compileBtn.addEventListener('click', () => {
            const success = compiler.compile();
            if (success) {
                // Focus sidebar to logs tab or show positive compilation indicators
                alert("¡Compilación Exitosa! Puedes presionar Play para ejecutar paso a paso en tu monitor.");
            }
        });

        // Handle Export click
        exportBtn.addEventListener('click', () => {
            state.publish('openExportModal');
        });

        // Subscribe to title updates
        state.subscribe('titleUpdate', (newTitle) => {
            titleInput.value = newTitle;
        });

        // Subscribe to history modifications to toggle disabled attributes
        const updateHistoryButtons = () => {
            undoBtn.disabled = state.undoStack.length === 0;
            redoBtn.disabled = state.redoStack.length === 0;
        };

        state.subscribe('historyChange', updateHistoryButtons);
        state.subscribe('stateRestore', updateHistoryButtons);
    }
}

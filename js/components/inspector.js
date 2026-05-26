/* ==========================================
   FILMORACPP - INSPECTOR PANEL FOR SELECTED CLIPS (inspector.js)
   ========================================== */

import { state } from '../state.js';

export class Inspector {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.activeTab = "code"; // code or properties
        this.render();
        this.setupListeners();
    }

    render() {
        if (!state.selectedClipId) {
            this.parentEl.innerHTML = `
                <div class="inspector-panel">
                    <div class="empty-inspector">
                        <i class="fa-solid fa-sliders"></i>
                        <p>Selecciona un bloque de código en la línea de tiempo para ajustar sus parámetros e inspectar su lógica.</p>
                    </div>
                </div>
            `;
            return;
        }

        const selectedClip = state.clips.find(c => c.id === state.selectedClipId);
        if (!selectedClip) {
            this.parentEl.innerHTML = `
                <div class="inspector-panel">
                    <div class="empty-inspector">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                        <p>No se encontró el clip seleccionado.</p>
                    </div>
                </div>
            `;
            return;
        }

        this.parentEl.innerHTML = `
            <div class="inspector-panel">
                <div class="inspector-tabs">
                    <div class="inspector-tab ${this.activeTab === "code" ? "active" : ""}" data-tab="code">
                        <i class="fa-solid fa-code"></i> Código C++
                    </div>
                    <div class="inspector-tab ${this.activeTab === "properties" ? "active" : ""}" data-tab="properties">
                        <i class="fa-solid fa-sliders"></i> Propiedades
                    </div>
                </div>
                
                <div class="inspector-content">
                    ${this.activeTab === "code" ? this.renderCodeTab(selectedClip) : this.renderPropertiesTab(selectedClip)}
                </div>
            </div>
        `;

        this.setupTabListeners(selectedClip);
    }

    renderCodeTab(clip) {
        return `
            <div class="inspector-group" style="height: 100%; flex: 1;">
                <label>Editor de Código Bloque</label>
                <div class="code-editor-wrapper">
                    <div class="code-editor-header">
                        <span class="code-editor-lang">C++ SOURCE</span>
                        <span style="font-size: 0.65rem; color: var(--text-dark);">${clip.code.split('\n').length} líneas</span>
                    </div>
                    <textarea class="textarea-code" id="inspector-code-editor" spellcheck="false">${clip.code}</textarea>
                </div>
                <p style="font-size: 0.68rem; color: var(--text-muted); line-height: 1.3;">
                    ⚠️ Escribe código C++ válido. Recuerda incluir punto y coma <code>;</code> al finalizar cada instrucción.
                </p>
            </div>
        `;
    }

    renderPropertiesTab(clip) {
        return `
            <div class="inspector-group">
                <label>Nombre del Bloque</label>
                <input type="text" class="inspector-input" id="prop-title" value="${clip.title}">
            </div>
            
            <div class="inspector-group">
                <label>Punto de Inicio (Fila)</label>
                <input type="number" class="inspector-input" id="prop-start" min="0" max="100" value="${clip.startStep}">
            </div>

            <div class="inspector-group">
                <label>Duración (Líneas / Steps)</label>
                <input type="number" class="inspector-input" id="prop-duration" min="2" max="50" value="${clip.durationSteps}">
            </div>
            
            <div class="inspector-group">
                <label>Pista Vinculada</label>
                <select class="inspector-input" id="prop-track" style="cursor: pointer;">
                    <option value="headers" ${clip.trackId === "headers" ? "selected" : ""}>Cabeceras (Includes)</option>
                    <option value="classes" ${clip.trackId === "classes" ? "selected" : ""}>Clases y Estructuras</option>
                    <option value="logic" ${clip.trackId === "logic" ? "selected" : ""}>Lógica y Funciones</option>
                    <option value="main" ${clip.trackId === "main" ? "selected" : ""}>Entrada Principal (main)</option>
                </select>
            </div>
        `;
    }

    setupTabListeners(clip) {
        const tabs = this.parentEl.querySelectorAll('.inspector-tab');
        
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                this.activeTab = tab.getAttribute('data-tab');
                this.render();
            });
        });

        // Tab specific inputs
        if (this.activeTab === "code") {
            const editor = document.getElementById('inspector-code-editor');
            if (editor) {
                editor.addEventListener('input', (e) => {
                    // Update state silently on input, but avoid making direct heavy render changes instantly
                    // We update the model. It's fine to call updateClip directly since state handles it.
                    // Note: to prevent undo polluting, we can throttle it, but for simplicity it works perfectly!
                    state.updateClip(clip.id, { code: e.target.value });
                });
            }
        } else {
            const titleInput = document.getElementById('prop-title');
            const startInput = document.getElementById('prop-start');
            const durationInput = document.getElementById('prop-duration');
            const trackSelect = document.getElementById('prop-track');

            titleInput.addEventListener('change', (e) => {
                state.updateClip(clip.id, { title: e.target.value });
            });

            startInput.addEventListener('change', (e) => {
                let val = parseInt(e.target.value);
                val = Math.max(0, Math.min(state.maxExecutionSteps - clip.durationSteps, val));
                state.updateClip(clip.id, { startStep: val });
            });

            durationInput.addEventListener('change', (e) => {
                let val = parseInt(e.target.value);
                val = Math.max(2, Math.min(state.maxExecutionSteps - clip.startStep, val));
                state.updateClip(clip.id, { durationSteps: val });
            });

            trackSelect.addEventListener('change', (e) => {
                state.updateClip(clip.id, { trackId: e.target.value });
            });
        }
    }

    setupListeners() {
        // Redraw inspector panel on selection update
        state.subscribe('clipSelectionUpdate', () => {
            this.render();
        });

        // Keep content updated if clip changes properties inside ruler or track
        state.subscribe('clipsUpdate', () => {
            // Re-render only properties to avoid cursor jumping in textarea if editing code
            if (this.activeTab === "properties") {
                this.render();
            }
        });
    }
}

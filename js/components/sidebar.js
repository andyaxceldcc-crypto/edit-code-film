/* ==========================================
   FILMORACPP - SIDEBAR PANEL (sidebar.js)
   ========================================== */

import { state } from '../state.js';

export class Sidebar {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.render();
        this.setupListeners();
    }

    render() {
        this.parentEl.innerHTML = `
            <aside class="sidebar">
                <div class="sidebar-tab active" data-tab="library" title="Biblioteca de Código">
                    <i class="fa-solid fa-folder-open"></i>
                    <span>Medios</span>
                </div>
                <div class="sidebar-tab" data-tab="transitions" title="Conectores / Transiciones">
                    <i class="fa-solid fa-shuffle"></i>
                    <span>Transic</span>
                </div>
                <div class="sidebar-tab" data-tab="logs" title="Logs del Compilador">
                    <i class="fa-solid fa-list-check"></i>
                    <span>Errores</span>
                </div>
            </aside>
        `;
    }

    setupListeners() {
        const tabs = this.parentEl.querySelectorAll('.sidebar-tab');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.getAttribute('data-tab');
                state.setActiveSidebarTab(tabName);
            });
        });

        // Sync with state changes (in case state changes tab externally)
        state.subscribe('sidebarTabUpdate', (activeTab) => {
            tabs.forEach(tab => {
                if (tab.getAttribute('data-tab') === activeTab) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
        });
    }
}

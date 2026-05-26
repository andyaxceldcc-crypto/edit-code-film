/* ==========================================
   FILMORACPP - CLIENT APPLICATION ENTRYPOINT (app.js)
   ========================================== */

import { state } from './state.js';
import { player } from './player.js';
import { Header } from './components/header.js';
import { Sidebar } from './components/sidebar.js';
import { Library } from './components/library.js';
import { Transitions } from './components/transitions.js';
import { PreviewPlayer } from './components/preview.js';
import { Timeline } from './components/timeline.js';
import { Inspector } from './components/inspector.js';
import { Exporter } from './components/exporter.js';

class App {
    constructor() {
        this.header = null;
        this.sidebar = null;
        this.library = null;
        this.preview = null;
        this.timeline = null;
        this.inspector = null;
        this.exporter = null;

        this.init();
    }

    init() {
        document.addEventListener('DOMContentLoaded', () => {
            // 1. Build main application HTML shell grid structures
            const appEl = document.getElementById('app');
            appEl.innerHTML = `
                <!-- Top Header -->
                <div id="header-mount"></div>
                
                <!-- Center Workspace split grid -->
                <div class="main-workspace">
                    <div id="sidebar-mount"></div>
                    <div id="left-panel-mount"></div>
                    <div id="preview-mount"></div>
                    <div id="inspector-mount"></div>
                </div>

                <!-- Bottom Timeline -->
                <div id="timeline-mount"></div>

                <!-- Modal Mount Point -->
                <div id="modal-mount"></div>
            `;

            // 2. Instantiate and mount subcomponents
            this.header = new Header(document.getElementById('header-mount'));
            this.sidebar = new Sidebar(document.getElementById('sidebar-mount'));
            this.preview = new PreviewPlayer(document.getElementById('preview-mount'));
            this.timeline = new Timeline(document.getElementById('timeline-mount'));
            this.inspector = new Inspector(document.getElementById('inspector-mount'));
            this.exporter = new Exporter(document.getElementById('modal-mount'));

            // 3. Setup tabs swapping on left side panel
            this.setupTabSwapping();

            // 4. Force initial compilation build
            player.rebuildMap();

            // 5. Hide the loader screen with a professional delay
            setTimeout(() => {
                const loader = document.querySelector('.loading-screen');
                if (loader) {
                    loader.style.opacity = '0';
                    loader.style.transition = 'opacity 0.4s ease-out';
                    setTimeout(() => loader.remove(), 400);
                }
            }, 800);
        });
    }

    setupTabSwapping() {
        const panelMount = document.getElementById('left-panel-mount');
        
        const renderTabContent = (tabName) => {
            panelMount.innerHTML = ''; // Clear panel
            
            if (tabName === 'library') {
                this.library = new Library(panelMount);
            } else if (tabName === 'transitions') {
                new Transitions(panelMount);
            } else if (tabName === 'logs') {
                this.renderLogsTab(panelMount);
            }
        };

        // Render default tab initially
        renderTabContent(state.activeSidebarTab);

        // Listen for tab selector changes
        state.subscribe('sidebarTabUpdate', (activeTab) => {
            renderTabContent(activeTab);
        });
    }

    renderLogsTab(parent) {
        // Simple helper to print compiler diagnostics inside left panel
        parent.innerHTML = `
            <div class="library-panel">
                <div class="panel-header">
                    <h3>Errores y Diagnósticos</h3>
                </div>
                <div class="panel-content" style="display: flex; flex-direction: column; gap: 10px;">
                    <div class="compiler-terminal" id="sidebar-terminal-logs" style="height: 100%; flex: 1;">
                        <!-- Logs rendered here -->
                    </div>
                </div>
            </div>
        `;

        const term = document.getElementById('sidebar-terminal-logs');
        
        const fillLogs = (logs) => {
            if (term) {
                term.innerHTML = logs.map(l => {
                    let style = 'color: #e4e4e7;';
                    if (l.includes('Error:')) style = 'color: var(--accent);';
                    else if (l.includes('Advertencia:')) style = 'color: var(--accent-yellow);';
                    else if (l.includes('compilación')) style = 'color: #60a5fa;';
                    return `<div style="${style}">${l}</div>`;
                }).join('');
                term.scrollTop = term.scrollHeight;
            }
        };

        fillLogs(state.compilerLogs);

        // Update when compile runs
        state.subscribe('compilerLogsUpdate', (logs) => {
            fillLogs(logs);
        });
    }
}

// Initialise App
new App();

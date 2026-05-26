/* ==========================================
   FILMORACPP - SIMULATED COMPILER AND EXPORTER (exporter.js)
   ========================================== */

import { state } from '../state.js';
import { compiler } from '../compiler.js';

export class Exporter {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.render();
        this.setupListeners();
    }

    render() {
        this.parentEl.innerHTML = `
            <div class="export-modal-overlay" id="export-overlay">
                <div class="export-modal">
                    <div class="brand" style="font-size: 1.5rem; margin-bottom: 8px;">
                        <i class="fa-solid fa-clapperboard brand-icon"></i>
                        <span>Filmora<span class="hl">CPP</span> Render</span>
                    </div>
                    <p style="font-size: 0.8rem; color: var(--text-muted); text-align: center; margin-bottom: 16px;">
                        Compilando y empaquetando proyecto en binario ejecutable
                    </p>

                    <!-- SVG Circular Progress Bar -->
                    <div class="export-progress-circle">
                        <svg class="export-progress-svg" width="120" height="120">
                            <defs>
                                <linearGradient id="export-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stop-color="var(--primary)" />
                                    <stop offset="100%" stop-color="var(--secondary)" />
                                </linearGradient>
                            </defs>
                            <circle class="export-progress-bg" cx="60" cy="60" r="54"></circle>
                            <circle class="export-progress-bar" id="export-circle-bar" cx="60" cy="60" r="54"></circle>
                        </svg>
                        <div class="export-progress-text" id="export-pct-text">0%</div>
                    </div>

                    <!-- Compiler Diagnostic Terminal Logs -->
                    <div class="compiler-terminal" id="export-terminal">
                        [READY] Esperando para iniciar secuencia de enlazado...
                    </div>

                    <div style="display: flex; gap: 12px; width: 100%; justify-content: flex-end;">
                        <button class="btn-header" id="btn-export-close" style="padding: 10px 20px;">
                            Cancelar
                        </button>
                        <button class="btn-export-download" id="btn-export-download" style="display: none;">
                            <i class="fa-solid fa-download"></i> Descargar .CPP
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    setupListeners() {
        const overlay = document.getElementById('export-overlay');
        const closeBtn = document.getElementById('btn-export-close');
        const downloadBtn = document.getElementById('btn-export-download');
        const progressBar = document.getElementById('export-circle-bar');
        const pctText = document.getElementById('export-pct-text');
        const terminal = document.getElementById('export-terminal');

        // Subscribe to open modal event
        state.subscribe('openExportModal', () => {
            overlay.classList.add('active');
            this.startSimulatedCompile();
        });

        closeBtn.addEventListener('click', () => {
            overlay.classList.remove('active');
        });

        // Download source code CPP
        downloadBtn.addEventListener('click', () => {
            const codeContent = compiler.generateFullCode();
            const blob = new Blob([codeContent], { type: 'text/plain;charset=utf-8' });
            
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${state.projectTitle}.cpp`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        });
    }

    startSimulatedCompile() {
        const progressBar = document.getElementById('export-circle-bar');
        const pctText = document.getElementById('export-pct-text');
        const terminal = document.getElementById('export-terminal');
        const downloadBtn = document.getElementById('btn-export-download');
        const closeBtn = document.getElementById('btn-export-close');

        // Reset
        downloadBtn.style.display = 'none';
        closeBtn.innerText = 'Cancelar';
        pctText.innerText = '0%';
        progressBar.style.strokeDashoffset = '339.29'; // 2 * pi * r (r=54) -> 339.29
        terminal.innerHTML = '[INFO] Iniciando empaquetado del compilador...<br>';

        const compileSteps = [
            { pct: 10, log: '> Analizando directivas del preprocesador C++...' },
            { pct: 20, log: '> Procesando librerías estándar: &lt;iostream&gt;, &lt;vector&gt;, &lt;string&gt;...' },
            { pct: 35, log: '> Validando referencias en clases y estructuras...' },
            { pct: 50, log: '> Construyendo árbol de sintaxis abstracta (AST)...' },
            { pct: 65, log: '> Optimizando bucles iterativos y asignaciones estáticas...' },
            { pct: 78, log: '> Ensamblando instrucciones máquina del bloque principal main()...' },
            { pct: 90, log: '> Enlazando binarios con libstdc++-6.dll...' },
            { pct: 100, log: '> ¡COMPILACIÓN EXITOSA! ${projectTitle}.exe generado con éxito.' }
        ];

        let currentStepIdx = 0;
        
        const runNextStep = () => {
            if (currentStepIdx >= compileSteps.length) {
                // Done compiling
                downloadBtn.style.display = 'flex';
                closeBtn.innerText = 'Cerrar';
                return;
            }

            const step = compileSteps[currentStepIdx];
            
            // Format log title if contains projectTitle
            let logMsg = step.log;
            if (logMsg.includes('${projectTitle}')) {
                logMsg = logMsg.replace('${projectTitle}', state.projectTitle);
            }

            // Update terminal text
            terminal.innerHTML += `${logMsg}<br>`;
            terminal.scrollTop = terminal.scrollHeight;

            // Update loader circle percentage
            pctText.innerText = `${step.pct}%`;
            
            const radius = 54;
            const circumference = 2 * Math.PI * radius;
            const offset = circumference - (step.pct / 100) * circumference;
            progressBar.style.strokeDashoffset = offset;

            currentStepIdx++;
            
            // Duration between progress increments (creates realistic compiler visual feedback)
            setTimeout(runNextStep, 500 + Math.random() * 400);
        };

        // Start chain
        setTimeout(runNextStep, 250);
    }
}

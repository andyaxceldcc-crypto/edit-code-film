/* ==========================================
   FILMORACPP - PREVIEW PLAYER & CONSOLE CRT (preview.js)
   ========================================== */

import { state } from '../state.js';
import { player } from '../player.js';

export class PreviewPlayer {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.canvas = null;
        this.ctx = null;
        this.activeOutputs = ["--- CONSOLA CRT INICIALIZADA ---"];
        this.activeLineText = "Listo para iniciar...";
        this.scanningLineY = 0;
        
        this.render();
        this.setupCanvas();
        this.setupListeners();
        this.startCanvasRenderLoop();
    }

    render() {
        this.parentEl.innerHTML = `
            <div class="preview-panel">
                <div class="preview-header">
                    <span class="snippet-name" style="font-size: 0.8rem; font-family: var(--font-code); color: var(--primary);">
                        <i class="fa-solid fa-desktop"></i> MONITOR_PREVIEW.exe
                    </span>
                    <select class="aspect-selector" id="ratio-select">
                        <option value="16-9">Monitor CRT (16:9)</option>
                        <option value="4-3">Terminal Retro (4:3)</option>
                    </select>
                </div>
                
                <div class="preview-viewport">
                    <div class="console-canvas-container" id="canvas-container">
                        <canvas id="crt-canvas" class="console-canvas"></canvas>
                        <div class="crt-scanlines"></div>
                    </div>
                </div>

                <div class="preview-controls">
                    <div class="progress-slider-container">
                        <span class="time-stamp" id="current-step">00:00</span>
                        <div class="playback-scrubber" id="scrubber-bar">
                            <div class="playback-progress" id="scrubber-progress"></div>
                            <div class="playback-handle" id="scrubber-handle"></div>
                        </div>
                        <span class="time-stamp" id="max-step">00:100</span>
                    </div>

                    <div class="control-buttons">
                        <button class="btn-ctrl" id="btn-skip-start" title="Ir al inicio (Home)">
                            <i class="fa-solid fa-backward-step"></i>
                        </button>
                        <button class="btn-ctrl btn-play-pause" id="btn-play" title="Ejecutar Código C++ (Espacio)">
                            <i class="fa-solid fa-play" id="play-icon"></i>
                        </button>
                        <button class="btn-ctrl" id="btn-skip-end" title="Ir al final (End)">
                            <i class="fa-solid fa-forward-step"></i>
                        </button>
                        
                        <div class="speed-badge" id="speed-indicator" title="Cambiar Velocidad de Ejecución">
                            1.0x
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    setupCanvas() {
        this.canvas = document.getElementById('crt-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();

        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        const container = document.getElementById('canvas-container');
        if (container && this.canvas) {
            this.canvas.width = container.clientWidth;
            this.canvas.height = container.clientHeight;
        }
    }

    setupListeners() {
        const playBtn = document.getElementById('btn-play');
        const playIcon = document.getElementById('play-icon');
        const skipStartBtn = document.getElementById('btn-skip-start');
        const skipEndBtn = document.getElementById('btn-skip-end');
        const speedIndicator = document.getElementById('speed-indicator');
        const scrubberBar = document.getElementById('scrubber-bar');
        const scrubberProgress = document.getElementById('scrubber-progress');
        const scrubberHandle = document.getElementById('scrubber-handle');
        const currentStepLabel = document.getElementById('current-step');

        // Play / Pause Toggle
        playBtn.addEventListener('click', () => {
            state.setPlaybackStatus(!state.isPlaying);
        });

        // Keyboard Space to Toggle Play
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
                state.setPlaybackStatus(!state.isPlaying);
            }
        });

        // Skip buttons
        skipStartBtn.addEventListener('click', () => player.skipToStart());
        skipEndBtn.addEventListener('click', () => player.skipToEnd());

        // Playback Speed Selector
        speedIndicator.addEventListener('click', () => {
            let nextSpeed = 1.0;
            if (state.playbackSpeed === 1.0) nextSpeed = 2.0;
            else if (state.playbackSpeed === 2.0) nextSpeed = 0.5;
            else nextSpeed = 1.0;
            
            state.setPlaybackSpeed(nextSpeed);
            speedIndicator.innerText = `${nextSpeed}x`;
        });

        // Scrubber scrubbing (clicking and dragging)
        const handleScrub = (clientX) => {
            const rect = scrubberBar.getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            const targetStep = Math.round(pct * state.maxExecutionSteps);
            state.setPlayheadStep(targetStep);
            player.syncStateForStep(targetStep);
        };

        scrubberBar.addEventListener('mousedown', (e) => {
            handleScrub(e.clientX);
            
            const onMouseMove = (moveEvt) => handleScrub(moveEvt.clientX);
            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });

        // Subscribe to state updates
        state.subscribe('playbackStatusUpdate', (playing) => {
            if (playing) {
                playIcon.className = "fa-solid fa-pause";
                playBtn.style.backgroundColor = "var(--secondary)";
            } else {
                playIcon.className = "fa-solid fa-play";
                playBtn.style.backgroundColor = "var(--primary)";
            }
        });

        state.subscribe('playheadUpdate', (step) => {
            const pct = (step / state.maxExecutionSteps) * 100;
            scrubberProgress.style.width = `${pct}%`;
            scrubberHandle.style.left = `${pct}%`;
            
            // Format time stamp (e.g. step 25 -> "00:25")
            currentStepLabel.innerText = `00:${step.toString().padStart(3, '0')}`;
        });

        state.subscribe('consoleBufferSync', (logs) => {
            this.activeOutputs = logs;
        });

        state.subscribe('executionStepSync', (data) => {
            this.activeLineText = data.lineText;
        });
    }

    startCanvasRenderLoop() {
        const render = () => {
            this.drawCRT();
            requestAnimationFrame(render);
        };
        requestAnimationFrame(render);
    }

    drawCRT() {
        if (!this.canvas || !this.ctx) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.ctx;

        // Clear and draw solid dark background
        ctx.fillStyle = '#06080c';
        ctx.fillRect(0, 0, w, h);

        // 1. Sleek cyan boundary border glow
        ctx.strokeStyle = state.isPlaying ? 'rgba(0, 245, 212, 0.25)' : 'rgba(0, 187, 249, 0.15)';
        ctx.lineWidth = 4;
        ctx.strokeRect(5, 5, w - 10, h - 10);

        // 2. Grid Backdrop (Matrix style dots/lines)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.01)';
        ctx.lineWidth = 1;
        for (let x = 20; x < w; x += 25) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
        }
        for (let y = 20; y < h; y += 25) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // 3. Status Badges at Top Left
        ctx.fillStyle = 'rgba(22, 22, 26, 0.8)';
        ctx.fillRect(15, 15, 110, 24);
        
        ctx.font = "bold 9px 'Fira Code', monospace";
        if (state.isPlaying) {
            ctx.fillStyle = '#10b981'; // Green
            ctx.fillText("● RUNNING_CPP", 25, 30);
        } else {
            ctx.fillStyle = '#f59e0b'; // Amber
            ctx.fillText("⏸ PROGRAM_PAUSED", 20, 30);
        }

        // 4. Time step Indicator Top Right
        ctx.fillStyle = 'rgba(0, 245, 212, 0.1)';
        ctx.fillRect(w - 110, 15, 95, 24);
        ctx.fillStyle = 'var(--primary)';
        ctx.fillText(`STEP: ${state.playheadStep.toString().padStart(3, '0')}`, w - 90, 30);

        // 5. Main Terminal Stdout Output Area
        ctx.fillStyle = '#10b981'; // Terminal green
        ctx.font = "11px 'Fira Code', monospace";
        ctx.fillText("c:\\filmoracpp\\output_bin.exe", 20, 70);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.beginPath();
        ctx.moveTo(20, 76);
        ctx.lineTo(w - 20, 76);
        ctx.stroke();

        let consoleY = 96;
        const visibleLogs = this.activeOutputs.slice(-8); // Show last 8 console logs
        
        visibleLogs.forEach((line, index) => {
            // Draw bullet prompt or prefix
            ctx.fillStyle = '#4ade80';
            ctx.fillText(">", 20, consoleY);
            
            // Draw text content
            ctx.fillStyle = '#e4e4e7';
            ctx.fillText(line, 35, consoleY);
            consoleY += 18;
        });

        // 6. Running Instruction Watcher (middle bottom)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(15, h - 90, w - 30, 26);
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeRect(15, h - 90, w - 30, 26);
        
        ctx.fillStyle = 'var(--secondary)';
        ctx.font = "bold 9px 'Fira Code', monospace";
        ctx.fillText("EXEC_LINE:", 25, h - 74);
        ctx.fillStyle = '#f3f4f6';
        ctx.font = "10px 'Fira Code', monospace";
        
        // Truncate line text if too long
        let lineDisp = this.activeLineText;
        if (lineDisp.length > 40) lineDisp = lineDisp.substring(0, 38) + "...";
        ctx.fillText(lineDisp, 95, h - 74);

        // 7. Memory Variables Watcher Frame (bottom grid)
        ctx.fillStyle = 'rgba(22, 22, 26, 0.6)';
        ctx.fillRect(15, h - 55, w - 30, 42);
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeRect(15, h - 55, w - 30, 42);

        ctx.fillStyle = 'var(--accent)';
        ctx.font = "bold 9px 'Outfit', sans-serif";
        ctx.fillText("MEMORIA (VARIABLES ACTIVAS):", 25, h - 42);

        ctx.font = "10px 'Fira Code', monospace";
        ctx.fillStyle = '#9ca3af';

        let varText = "";
        const keys = Object.keys(state.variablesWatchlist);
        if (keys.length === 0) {
            varText = "[Ninguna variable declarada en este punto]";
        } else {
            keys.forEach(k => {
                let val = state.variablesWatchlist[k];
                if (Array.isArray(val)) {
                    val = `[${val.join(',')}]`;
                }
                varText += `${k} = ${val}   `;
            });
        }
        ctx.fillText(varText, 25, h - 22);

        // 8. Visual Sweeping Scanline Effect (Sci-Fi wow factor)
        this.scanningLineY += 1.5;
        if (this.scanningLineY > h) this.scanningLineY = 0;
        
        ctx.fillStyle = 'rgba(0, 245, 212, 0.02)';
        ctx.fillRect(0, this.scanningLineY, w, 4);
    }
}

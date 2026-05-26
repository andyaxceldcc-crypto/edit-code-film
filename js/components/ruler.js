/* ==========================================
   FILMORACPP - TIMELINE RULER DRAWING (ruler.js)
   ========================================== */

import { state } from '../state.js';
import { player } from '../player.js';

export class TimelineRuler {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resizeCanvas();
        this.setupListeners();
        this.redraw();

        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.redraw();
        });
    }

    resizeCanvas() {
        if (this.canvas) {
            const parent = this.canvas.parentElement;
            this.canvas.width = parent.clientWidth;
            this.canvas.height = parent.clientHeight;
        }
    }

    setupListeners() {
        const handleRulerClick = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            
            // Convert coordinate to step based on current zoom
            const stepWidth = state.zoom / 10;
            const targetStep = Math.round(mouseX / stepWidth);
            
            state.setPlayheadStep(targetStep);
            player.syncStateForStep(targetStep);
        };

        this.canvas.addEventListener('mousedown', (e) => {
            handleRulerClick(e);
            
            const onMouseMove = (moveEvt) => handleRulerClick(moveEvt);
            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    redraw() {
        if (!this.canvas || !this.ctx) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const ctx = this.ctx;

        // Clear ruler background
        ctx.fillStyle = '#0b0b0d';
        ctx.fillRect(0, 0, w, h);

        const stepWidth = state.zoom / 10; // width of 1 tick

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.font = "8px 'Fira Code', monospace";
        ctx.fillStyle = 'var(--text-muted)';

        // Draw ticks
        for (let s = 0; s <= state.maxExecutionSteps; s++) {
            const x = s * stepWidth;
            if (x > w) break;

            ctx.beginPath();
            ctx.moveTo(x, h);
            
            if (s % 5 === 0) {
                // Major tick
                ctx.lineTo(x, h - 14);
                ctx.stroke();
                
                // Draw code step number (e.g. "L00", "L05")
                ctx.fillText(`L${s.toString().padStart(2, '0')}`, x - 8, h - 18);
            } else {
                // Minor tick
                ctx.lineTo(x, h - 8);
                ctx.stroke();
            }
        }
    }
}

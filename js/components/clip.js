/* ==========================================
   FILMORACPP - TIMELINE CLIP COMPONENT (clip.js)
   ========================================== */

import { state } from '../state.js';

export class TimelineClip {
    constructor(clipEl, clip) {
        this.clipEl = clipEl;
        this.clip = clip;
        this.render();
        this.setupDragging();
        this.setupResizing();
        this.setupSelection();
    }

    render() {
        const stepWidth = state.zoom / 10;
        const leftOffset = this.clip.startStep * stepWidth;
        const width = this.clip.durationSteps * stepWidth;

        // Position absolutely
        this.clipEl.style.left = `${leftOffset}px`;
        this.clipEl.style.width = `${width}px`;

        // Apply selected styling
        if (state.selectedClipId === this.clip.id) {
            this.clipEl.classList.add('selected');
        } else {
            this.clipEl.classList.remove('selected');
        }

        // Determine icon based on track type
        const iconClass = this.clip.trackId === "headers" ? "fa-solid fa-code track-headers-clip" : 
                          this.clip.trackId === "classes" ? "fa-solid fa-shapes track-classes-clip" : 
                          this.clip.trackId === "logic" ? "fa-solid fa-gears track-logic-clip" : 
                          "fa-solid fa-terminal track-main-clip";

        this.clipEl.innerHTML = `
            <div class="clip-resize-handle clip-resize-handle-left"></div>
            <div class="clip-title-wrapper">
                <i class="${iconClass} clip-icon"></i>
                <span>${this.clip.title}</span>
            </div>
            <div class="clip-resize-handle clip-resize-handle-right"></div>
        `;
    }

    setupSelection() {
        this.clipEl.addEventListener('click', (e) => {
            e.stopPropagation();
            state.selectClip(this.clip.id);
        });

        // Double click switches Inspector to code editor instantly
        this.clipEl.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            state.setActiveSidebarTab('library'); // Ensure sidebar active
            state.selectClip(this.clip.id);
        });
    }

    setupDragging() {
        this.clipEl.addEventListener('mousedown', (e) => {
            // Ignore resize handles
            if (e.target.classList.contains('clip-resize-handle')) return;
            
            e.stopPropagation();
            state.selectClip(this.clip.id);

            const startX = e.clientX;
            const startStep = this.clip.startStep;
            const stepWidth = state.zoom / 10;

            const onMouseMove = (moveEvt) => {
                const deltaX = moveEvt.clientX - startX;
                const deltaSteps = Math.round(deltaX / stepWidth);
                let targetStartStep = Math.max(0, startStep + deltaSteps);

                // Prevent overflow beyond total steps
                if (targetStartStep + this.clip.durationSteps > state.maxExecutionSteps) {
                    targetStartStep = state.maxExecutionSteps - this.clip.durationSteps;
                }

                // Temporary real-time position sync (without history push to avoid polluting undo)
                this.clipEl.style.left = `${targetStartStep * stepWidth}px`;
                this.clip.startStep = targetStartStep;
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                
                // Commit to global state properly (saves history)
                state.updateClip(this.clip.id, { startStep: this.clip.startStep });
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    setupResizing() {
        const leftHandle = this.clipEl.querySelector('.clip-resize-handle-left');
        const rightHandle = this.clipEl.querySelector('.clip-resize-handle-right');
        const stepWidth = state.zoom / 10;

        // Resize Right Handle
        rightHandle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            const startX = e.clientX;
            const startDuration = this.clip.durationSteps;

            const onMouseMove = (moveEvt) => {
                const deltaX = moveEvt.clientX - startX;
                const deltaSteps = Math.round(deltaX / stepWidth);
                
                // Enforce minimum width of 2 ticks
                let targetDuration = Math.max(2, startDuration + deltaSteps);
                
                if (this.clip.startStep + targetDuration > state.maxExecutionSteps) {
                    targetDuration = state.maxExecutionSteps - this.clip.startStep;
                }

                this.clipEl.style.width = `${targetDuration * stepWidth}px`;
                this.clip.durationSteps = targetDuration;
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                state.updateClip(this.clip.id, { durationSteps: this.clip.durationSteps });
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });

        // Resize Left Handle
        leftHandle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            const startX = e.clientX;
            const startStep = this.clip.startStep;
            const startDuration = this.clip.durationSteps;

            const onMouseMove = (moveEvt) => {
                const deltaX = moveEvt.clientX - startX;
                const deltaSteps = Math.round(deltaX / stepWidth);
                
                // Adjust start and width opposite to each other
                let targetStartStep = Math.max(0, startStep + deltaSteps);
                let targetDuration = startDuration - (targetStartStep - startStep);

                // Enforce minimum width of 2 ticks
                if (targetDuration < 2) {
                    const overshoot = 2 - targetDuration;
                    targetDuration = 2;
                    targetStartStep -= overshoot;
                }

                this.clipEl.style.left = `${targetStartStep * stepWidth}px`;
                this.clipEl.style.width = `${targetDuration * stepWidth}px`;

                this.clip.startStep = targetStartStep;
                this.clip.durationSteps = targetDuration;
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                
                state.updateClip(this.clip.id, {
                    startStep: this.clip.startStep,
                    durationSteps: this.clip.durationSteps
                });
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }
}

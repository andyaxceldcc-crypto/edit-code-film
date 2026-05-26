/* ==========================================
   FILMORACPP - TIMELINE INDIVIDUAL TRACK (track.js)
   ========================================== */

import { state } from '../state.js';
import { TimelineClip } from './clip.js';

export class TimelineTrack {
    constructor(trackEl, trackId) {
        this.trackEl = trackEl;
        this.trackId = trackId;
        this.clipElements = []; // List of active TimelineClip objects

        this.setupDragAndDrop();

        // Redraw clips whenever they update in the state
        state.subscribe('clipsUpdate', (clips) => {
            this.renderClips(clips);
        });
    }

    setupDragAndDrop() {
        this.trackEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.trackEl.classList.add('drag-over');
        });

        this.trackEl.addEventListener('dragleave', () => {
            this.trackEl.classList.remove('drag-over');
        });

        this.trackEl.addEventListener('drop', (e) => {
            e.preventDefault();
            this.trackEl.classList.remove('drag-over');

            try {
                const snippetData = JSON.parse(e.dataTransfer.getData('application/json'));
                
                // Calculate drop position
                const rect = this.trackEl.getBoundingClientRect();
                const dropX = e.clientX - rect.left;
                const stepWidth = state.zoom / 10;
                
                let targetStartStep = Math.max(0, Math.round(dropX / stepWidth));
                
                // Prevent overflowing maximum execution steps
                const defaultDuration = 15;
                if (targetStartStep + defaultDuration > state.maxExecutionSteps) {
                    targetStartStep = state.maxExecutionSteps - defaultDuration;
                }

                // Create new clip on the timeline
                const newClip = {
                    id: 'clip-' + Date.now(),
                    trackId: this.trackId,
                    title: snippetData.title,
                    code: snippetData.code,
                    startStep: targetStartStep,
                    durationSteps: defaultDuration,
                    type: snippetData.type || "logic"
                };

                state.addClip(newClip);
                state.selectClip(newClip.id);
            } catch (err) {
                console.error("Fallo al soltar bloque de código:", err);
            }
        });
    }

    renderClips(allClips) {
        // Clear children but preserve background overlay (which is inside tracks-wrapper)
        // Since trackEl is the track grid lane, we just clear its clips
        const toRemove = this.trackEl.querySelectorAll('.timeline-clip');
        toRemove.forEach(el => el.remove());

        this.clipElements = [];

        // Filter clips belonging to this track
        const trackClips = allClips.filter(c => c.trackId === this.trackId);

        trackClips.forEach(clip => {
            const clipEl = document.createElement('div');
            clipEl.className = 'timeline-clip';
            clipEl.setAttribute('data-clip-id', clip.id);
            
            this.trackEl.appendChild(clipEl);

            // Instantiate active interactive clip component
            const clipComponent = new TimelineClip(clipEl, clip);
            this.clipElements.push(clipComponent);
        });
    }
}

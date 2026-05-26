/* ==========================================
   FILMORACPP - TIMELINE CONTAINER PANEL (timeline.js)
   ========================================== */

import { state } from '../state.js';
import { TimelineRuler } from './ruler.js';
import { TimelineTrack } from './track.js';

export class Timeline {
    constructor(parentEl) {
        this.parentEl = parentEl;
        this.tracksContainers = {}; // Holds instances of Track objects
        this.render();
        this.initSubComponents();
        this.setupListeners();
    }

    render() {
        this.parentEl.innerHTML = `
            <div class="timeline-container">
                <!-- 1. Timeline Toolbar across both columns -->
                <div class="timeline-toolbar">
                    <div class="timeline-tools-left">
                        <button class="btn-tool" id="btn-split-clip" title="Dividir Clip Seleccionado (Ctrl+K)">
                            <i class="fa-solid fa-scissors"></i>
                        </button>
                        <button class="btn-tool" id="btn-delete-clip" title="Eliminar Clip Seleccionado (Supr)">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                        <div class="timeline-tools-divider"></div>
                        <span class="snippet-name" style="font-size: 0.72rem; color: var(--text-dark);">
                            Arrastra código a las pistas inferiores
                        </span>
                    </div>
                    
                    <div class="timeline-tools-right">
                        <div class="zoom-container">
                            <i class="fa-solid fa-magnifying-glass-minus"></i>
                            <input type="range" min="30" max="200" value="${state.zoom}" class="zoom-slider" id="timeline-zoom-slider">
                            <i class="fa-solid fa-magnifying-glass-plus"></i>
                        </div>
                    </div>
                </div>

                <!-- 2. Track Headers Left Panel -->
                <div class="track-headers-list" id="track-headers-container">
                    <!-- Tracks Headers rendered dynamically -->
                </div>

                <!-- 3. Scrollable Timeline Right Tracks Area -->
                <div class="tracks-scroll-area" id="tracks-scroll-viewport">
                    <div class="tracks-grid" id="tracks-wrapper">
                        <div class="tracks-grid-overlay" id="timeline-grid-lines"></div>
                        
                        <!-- Timeline Ruler (rendered inside scroll view so it aligns with clips) -->
                        <div class="timeline-ruler" id="ruler-viewport">
                            <canvas id="ruler-canvas" class="ruler-canvas"></canvas>
                        </div>
                        
                        <!-- Playhead Scrubber Bar overlay -->
                        <div class="timeline-playhead" id="visual-playhead">
                            <div class="timeline-playhead-cap"></div>
                        </div>

                        <!-- Tracks List Container -->
                        <div id="tracks-list-container" style="display: flex; flex-direction: column; width: 100%;">
                            <!-- Tracks Grid Cells rendered dynamically -->
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    initSubComponents() {
        // 1. Initialize zoomable ruler
        const rulerCanvas = document.getElementById('ruler-canvas');
        this.ruler = new TimelineRuler(rulerCanvas);

        // 2. Render track headers list & track grids
        const headersContainer = document.getElementById('track-headers-container');
        const tracksContainer = document.getElementById('tracks-list-container');
        
        headersContainer.innerHTML = '';
        tracksContainer.innerHTML = '';

        state.tracks.forEach(trackSpec => {
            // A. Create Track Header element
            const headerDiv = document.createElement('div');
            headerDiv.className = 'track-header';
            
            // Build visual classes
            const iconClass = trackSpec.id === "headers" ? "track-info-headers" : 
                              trackSpec.id === "classes" ? "track-info-classes" : 
                              trackSpec.id === "logic" ? "track-info-logic" : "track-info-main";

            headerDiv.innerHTML = `
                <div class="track-info">
                    <i class="${trackSpec.icon} ${iconClass}"></i>
                    <span>${trackSpec.name}</span>
                </div>
                <div class="track-actions">
                    <button class="btn-track-action" title="Mute Track"><i class="fa-solid fa-volume-high"></i></button>
                    <button class="btn-track-action" title="Lock Track"><i class="fa-solid fa-lock-open"></i></button>
                </div>
            `;
            headersContainer.appendChild(headerDiv);

            // B. Initialize Track Grid Area
            const trackGridDiv = document.createElement('div');
            trackGridDiv.className = 'timeline-track';
            trackGridDiv.setAttribute('data-track-id', trackSpec.id);
            tracksContainer.appendChild(trackGridDiv);

            // Instantiate dynamic track component
            this.tracksContainers[trackSpec.id] = new TimelineTrack(trackGridDiv, trackSpec.id);
        });
    }

    setupListeners() {
        const zoomSlider = document.getElementById('timeline-zoom-slider');
        const playhead = document.getElementById('visual-playhead');
        const tracksWrapper = document.getElementById('tracks-wrapper');
        const deleteBtn = document.getElementById('btn-delete-clip');
        const splitBtn = document.getElementById('btn-split-clip');

        // Handle Zoom
        zoomSlider.addEventListener('input', (e) => {
            const zVal = parseInt(e.target.value);
            state.updateZoom(zVal);
        });

        state.subscribe('zoomUpdate', (zoom) => {
            zoomSlider.value = zoom;
            this.updateGridZoomWidths(zoom);
        });

        // Sync visual playhead position
        state.subscribe('playheadUpdate', (step) => {
            const leftOffset = step * (state.zoom / 10);
            playhead.style.left = `${leftOffset}px`;
        });

        // Toggle zoom classes / size properties
        this.updateGridZoomWidths(state.zoom);

        // Delete Selected Clip
        deleteBtn.addEventListener('click', () => {
            if (state.selectedClipId) {
                state.deleteClip(state.selectedClipId);
            }
        });

        // Keyboard Shortcut Delete
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') {
                if (state.selectedClipId) state.deleteClip(state.selectedClipId);
            }
        });

        // Split Clip (scissors icon)
        splitBtn.addEventListener('click', () => {
            if (state.selectedClipId) {
                const clip = state.clips.find(c => c.id === state.selectedClipId);
                const currentStep = state.playheadStep;

                // Split only if scrubber intersects the clip
                if (currentStep > clip.startStep && currentStep < (clip.startStep + clip.durationSteps)) {
                    const firstPartDuration = currentStep - clip.startStep;
                    const secondPartDuration = (clip.startStep + clip.durationSteps) - currentStep;
                    
                    // Duplicate code lines
                    const lines = clip.code.split('\n');
                    const breakIdx = Math.min(lines.length - 1, Math.floor((firstPartDuration / clip.durationSteps) * lines.length));
                    const code1 = lines.slice(0, breakIdx).join('\n') || "// Primer tramo";
                    const code2 = lines.slice(breakIdx).join('\n') || "// Segundo tramo";

                    // Update existing
                    state.updateClip(clip.id, {
                        durationSteps: firstPartDuration,
                        code: code1
                    });

                    // Add new one
                    const newClip = {
                        id: 'clip-' + Date.now(),
                        trackId: clip.trackId,
                        title: clip.title + ' (Copia)',
                        code: code2,
                        startStep: currentStep,
                        durationSteps: secondPartDuration,
                        type: clip.type
                    };
                    state.addClip(newClip);
                } else {
                    alert("Mueve el cabezal rojo sobre el clip seleccionado para dividirlo en ese punto.");
                }
            }
        });
    }

    updateGridZoomWidths(zoom) {
        const totalWidth = state.maxExecutionSteps * (zoom / 10);
        const tracksWrapper = document.getElementById('tracks-wrapper');
        const gridOverlay = document.getElementById('timeline-grid-lines');

        if (tracksWrapper) {
            tracksWrapper.style.width = `${totalWidth}px`;
        }
        if (gridOverlay) {
            gridOverlay.style.backgroundSize = `${(zoom / 10) * 5}px 100%`; // Grid lines every 5 ticks
        }

        // Trigger redraw on ruler
        if (this.ruler) {
            this.ruler.redraw();
        }
        
        // Trigger resize layout of all tracks and clips
        state.publish('clipsUpdate', state.clips);
    }
}

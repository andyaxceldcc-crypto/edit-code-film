/* ==========================================
   FILMORACPP - PLAYBACK ENGINE AND TICKS (player.js)
   ========================================== */

import { state } from './state.js';
import { compiler } from './compiler.js';

class TimelinePlayer {
    constructor() {
        this.intervalId = null;
        this.executionTimelineMap = {};
        
        // Subscribe to relevant state updates
        state.subscribe('playbackStatusUpdate', (playing) => {
            if (playing) {
                this.start();
            } else {
                this.stop();
            }
        });

        state.subscribe('speedUpdate', () => {
            if (state.isPlaying) {
                // Restart with new speed
                this.stop();
                this.start();
            }
        });

        state.subscribe('clipsUpdate', () => {
            // Rebuild map when timeline clips change
            this.rebuildMap();
        });
    }

    rebuildMap() {
        // Run compiler mock analysis and map step indices to console/variables
        this.executionTimelineMap = compiler.buildExecutionTimeline();
    }

    start() {
        if (this.intervalId) return;

        // Ensure mapping is populated
        if (Object.keys(this.executionTimelineMap).length === 0) {
            this.rebuildMap();
        }

        // Base frame rate tick: 200ms per step at 1.0x speed
        const intervalDuration = 200 / state.playbackSpeed;

        this.intervalId = setInterval(() => {
            let nextStep = state.playheadStep + 1;
            
            if (nextStep > state.maxExecutionSteps) {
                // Loop or stop
                state.setPlaybackStatus(false);
                state.setPlayheadStep(0);
                return;
            }

            state.setPlayheadStep(nextStep);
            this.syncStateForStep(nextStep);
        }, intervalDuration);
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    syncStateForStep(step) {
        if (Object.keys(this.executionTimelineMap).length === 0) {
            this.rebuildMap();
        }

        const stepData = this.executionTimelineMap[step];
        if (stepData) {
            // Update active clip selector in state
            state.publish('executionStepSync', {
                clipId: stepData.activeClipId,
                lineText: stepData.activeLineText
            });

            // Update variables watchlist
            state.updateWatchlist(stepData.variables);

            // Update compiler runtime output screen
            state.publish('consoleBufferSync', stepData.outputs);
        }
    }

    skipToStart() {
        state.setPlaybackStatus(false);
        state.setPlayheadStep(0);
        this.syncStateForStep(0);
    }

    skipToEnd() {
        state.setPlaybackStatus(false);
        state.setPlayheadStep(state.maxExecutionSteps);
        this.syncStateForStep(state.maxExecutionSteps);
    }
}

export const player = new TimelinePlayer();
window.player = player;

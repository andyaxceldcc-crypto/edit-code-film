/* ==========================================
   FILMORACPP - GLOBAL STATE MANAGEMENT (state.js)
   ========================================== */

class EditorState {
    constructor() {
        this.projectTitle = "MiProyectoCPP";
        this.activeSidebarTab = "library"; // library, transitions, settings
        this.selectedClipId = null;
        this.zoom = 100; // timeline zoom level in pixels per step
        this.playheadStep = 0; // Current execution line step
        this.maxExecutionSteps = 100; // total ruler length
        this.isPlaying = false;
        this.playbackSpeed = 1.0; // 0.5x, 1.0x, 2.0x
        this.compilerLogs = ["System initialised. FilmoraCPP Compiler ready."];
        this.variablesWatchlist = {}; // Key-value pair of running variables
        
        // Timeline tracks definition
        this.tracks = [
            { id: "headers", name: "Cabeceras (Includes)", icon: "fa-solid fa-code" },
            { id: "classes", name: "Clases y Estructuras", icon: "fa-solid fa-shapes" },
            { id: "logic", name: "Lógica y Funciones", icon: "fa-solid fa-gears" },
            { id: "main", name: "Entrada Principal (main)", icon: "fa-solid fa-terminal" }
        ];

        // Core visual clips on the timeline
        this.clips = [
            // Starting boilerplate clips
            {
                id: "c-iostream",
                trackId: "headers",
                title: "#include <iostream>",
                code: "#include <iostream>\n#include <vector>\n#include <string>",
                startStep: 0,
                durationSteps: 12,
                type: "header"
            },
            {
                id: "c-main-start",
                trackId: "main",
                title: "int main() { ... }",
                code: "int main() {\n    std::cout << \"--- INICIANDO ---\" << std::endl;\n    \n    int num_elementos = 5;\n    std::vector<int> datos;\n    \n    std::cout << \"Calculando factoriales...\" << std::endl;\n    return 0;\n}",
                startStep: 15,
                durationSteps: 25,
                type: "main"
            }
        ];

        // Stock libraries of code snippets to choose from
        this.stockSnippets = [
            {
                id: "stock-vector",
                title: "std::vector Init",
                type: "logic",
                icon: "fa-solid fa-list-ol",
                code: "std::vector<int> v = {10, 20, 30, 40};\nv.push_back(50);\nstd::cout << \"Vector size: \" << v.size() << std::endl;"
            },
            {
                id: "stock-cout",
                title: "Impresión en Consola",
                type: "main",
                icon: "fa-solid fa-print",
                code: "std::cout << \"Valor de x: \" << x << std::endl;"
            },
            {
                id: "stock-for",
                title: "Bucle For Contador",
                type: "logic",
                icon: "fa-solid fa-repeat",
                code: "for (int i = 0; i < 5; i++) {\n    std::cout << \"Iteración: \" << i << std::endl;\n}"
            },
            {
                id: "stock-if",
                title: "Condicional If-Else",
                type: "logic",
                icon: "fa-solid fa-code-branch",
                code: "if (x > 10) {\n    std::cout << \"x es grande\" << std::endl;\n} else {\n    std::cout << \"x es pequeño\" << std::endl;\n}"
            },
            {
                id: "stock-func",
                title: "Declarar Función Suma",
                type: "logic",
                icon: "fa-solid fa-cube",
                code: "int sumar(int a, int b) {\n    return a + b;\n}"
            },
            {
                id: "stock-struct",
                title: "Struct StructJugador",
                type: "classes",
                icon: "fa-solid fa-cube",
                code: "struct Jugador {\n    std::string nombre;\n    int puntaje;\n    int vida;\n};"
            },
            {
                id: "stock-bubble",
                title: "Ordenamiento Burbuja",
                type: "logic",
                icon: "fa-solid fa-arrow-down-9-1",
                code: "void bubbleSort(int arr[], int n) {\n    for (int i = 0; i < n-1; i++) {\n        for (int j = 0; j < n-i-1; j++) {\n            if (arr[j] > arr[j+1]) {\n                std::swap(arr[j], arr[j+1]);\n            }\n        }\n    }\n}"
            }
        ];

        // Event listener subscriptions
        this.listeners = {};
        
        // Undo and Redo Stacks (for professional editor workflow)
        this.undoStack = [];
        this.redoStack = [];
    }

    // Subscribe to state changes
    subscribe(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    // Publish changes
    publish(event, data = null) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(cb => cb(data));
        }
    }

    // Push action to undo stack
    saveHistory() {
        const stateCopy = JSON.stringify({
            projectTitle: this.projectTitle,
            clips: this.clips,
            playheadStep: this.playheadStep
        });
        this.undoStack.push(stateCopy);
        this.redoStack = []; // Clear redo stack on new action
        this.publish('historyChange');
    }

    undo() {
        if (this.undoStack.length === 0) return;
        
        const currentState = JSON.stringify({
            projectTitle: this.projectTitle,
            clips: this.clips,
            playheadStep: this.playheadStep
        });
        this.redoStack.push(currentState);

        const prevState = JSON.parse(this.undoStack.pop());
        this.projectTitle = prevState.projectTitle;
        this.clips = prevState.clips;
        this.playheadStep = prevState.playheadStep;
        
        this.publish('stateRestore');
        this.publish('historyChange');
        this.publish('clipsUpdate');
        this.publish('playheadUpdate');
    }

    redo() {
        if (this.redoStack.length === 0) return;

        const currentState = JSON.stringify({
            projectTitle: this.projectTitle,
            clips: this.clips,
            playheadStep: this.playheadStep
        });
        this.undoStack.push(currentState);

        const nextState = JSON.parse(this.redoStack.pop());
        this.projectTitle = nextState.projectTitle;
        this.clips = nextState.clips;
        this.playheadStep = nextState.playheadStep;

        this.publish('stateRestore');
        this.publish('historyChange');
        this.publish('clipsUpdate');
        this.publish('playheadUpdate');
    }

    // State Mutators
    setProjectTitle(title) {
        this.saveHistory();
        this.projectTitle = title || "Sin_Titulo";
        this.publish('titleUpdate', this.projectTitle);
    }

    setActiveSidebarTab(tab) {
        this.activeSidebarTab = tab;
        this.publish('sidebarTabUpdate', tab);
    }

    selectClip(clipId) {
        this.selectedClipId = clipId;
        this.publish('clipSelectionUpdate', clipId);
    }

    updateZoom(zoomVal) {
        this.zoom = Math.max(30, Math.min(250, zoomVal));
        this.publish('zoomUpdate', this.zoom);
    }

    setPlayheadStep(step) {
        this.playheadStep = Math.max(0, Math.min(this.maxExecutionSteps, step));
        this.publish('playheadUpdate', this.playheadStep);
    }

    setPlaybackStatus(playing) {
        this.isPlaying = playing;
        this.publish('playbackStatusUpdate', playing);
    }

    setPlaybackSpeed(speed) {
        this.playbackSpeed = speed;
        this.publish('speedUpdate', speed);
    }

    addClip(clip) {
        this.saveHistory();
        this.clips.push(clip);
        this.publish('clipsUpdate', this.clips);
    }

    updateClip(clipId, updatedProps) {
        this.saveHistory();
        this.clips = this.clips.map(c => c.id === clipId ? { ...c, ...updatedProps } : c);
        this.publish('clipsUpdate', this.clips);
        if (this.selectedClipId === clipId) {
            this.publish('clipSelectionUpdate', clipId);
        }
    }

    deleteClip(clipId) {
        this.saveHistory();
        this.clips = this.clips.filter(c => c.id !== clipId);
        if (this.selectedClipId === clipId) {
            this.selectedClipId = null;
            this.publish('clipSelectionUpdate', null);
        }
        this.publish('clipsUpdate', this.clips);
    }

    addCompilerLog(log, type = "info") {
        const time = new Date().toLocaleTimeString();
        let formattedLog = `[${time}] `;
        if (type === "error") formattedLog += `❌ Error: ${log}`;
        else if (type === "warning") formattedLog += `⚠️ Advertencia: ${log}`;
        else formattedLog += `ℹ️ ${log}`;
        
        this.compilerLogs.push(formattedLog);
        this.publish('compilerLogsUpdate', this.compilerLogs);
    }

    clearCompilerLogs() {
        this.compilerLogs = [];
        this.publish('compilerLogsUpdate', this.compilerLogs);
    }

    updateWatchlist(vars) {
        this.variablesWatchlist = vars;
        this.publish('watchlistUpdate', vars);
    }
}

export const state = new EditorState();
window.state = state; // Expose globally for testing/easy access

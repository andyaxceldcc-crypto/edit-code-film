/* ==========================================
   FILMORACPP - SIMULATED C++ ENGINE (compiler.js)
   ========================================== */

import { state } from './state.js';

class CPPCompiler {
    constructor() {
        this.variables = {};
        this.outputs = [];
        this.errorLog = [];
        this.stepMappings = []; // Maps step index to executing clip and line
    }

    // Fully consolidates all code blocks on the timeline into a valid .cpp file structure
    generateFullCode() {
        // Sort tracks logic: Headers -> Classes -> Logic/Functions -> Main
        const trackOrder = ["headers", "classes", "logic", "main"];
        
        let headerCode = "// === CABECERAS ===\n";
        let classCode = "\n// === CLASES Y ESTRUCTURAS ===\n";
        let logicCode = "\n// === FUNCIONES Y LOGICA ===\n";
        let mainCode = "\n// === PROGRAMA PRINCIPAL (MAIN) ===\n";

        // Sort clips by startStep within their respective tracks
        const sortedClips = [...state.clips].sort((a, b) => a.startStep - b.startStep);

        sortedClips.forEach(clip => {
            if (clip.trackId === "headers") {
                headerCode += clip.code + "\n";
            } else if (clip.trackId === "classes") {
                classCode += clip.code + "\n";
            } else if (clip.trackId === "logic") {
                logicCode += clip.code + "\n";
            } else if (clip.trackId === "main") {
                mainCode += clip.code + "\n";
            }
        });

        // If no main code exists, add a standard boilerplate
        if (sortedClips.filter(c => c.trackId === "main").length === 0) {
            mainCode += "int main() {\n    std::cout << \"Hola desde FilmoraCPP!\" << std::endl;\n    return 0;\n}\n";
        }

        return `${headerCode}${classCode}${logicCode}${mainCode}`;
    }

    // Simulates compiling the project
    compile() {
        this.variables = {};
        this.outputs = [];
        this.errorLog = [];
        
        const fullCode = this.generateFullCode();
        state.clearCompilerLogs();
        state.addCompilerLog("Iniciando compilador g++...", "info");
        state.addCompilerLog("Consolidando bloques de la línea de tiempo...", "info");

        // Parse code blocks to look for simple syntax errors
        let hasErrors = false;
        
        state.clips.forEach(clip => {
            const lines = clip.code.split('\n');
            lines.forEach((line, index) => {
                const trimmed = line.trim();
                
                // 1. Missing semicolon check (excluding includes, function heads, main head, braces, comments, for loops)
                if (trimmed.length > 0 && 
                    !trimmed.startsWith('#') && 
                    !trimmed.startsWith('//') && 
                    !trimmed.endsWith('{') && 
                    !trimmed.endsWith('}') && 
                    !trimmed.endsWith(';') && 
                    !trimmed.startsWith('for') &&
                    !trimmed.startsWith('if') &&
                    !trimmed.startsWith('else')) {
                    
                    this.errorLog.push({
                        clipId: clip.id,
                        line: index + 1,
                        message: "Falta un punto y coma ';'",
                        code: line
                    });
                    hasErrors = true;
                }

                // 2. Unbalanced parenthesis or braces
                const openBrackets = (trimmed.match(/{/g) || []).length;
                const closeBrackets = (trimmed.match(/}/g) || []).length;
                if (openBrackets !== closeBrackets && clip.trackId !== "main" && clip.trackId !== "classes") {
                    this.errorLog.push({
                        clipId: clip.id,
                        line: index + 1,
                        message: "Llaves '{ }' no balanceadas en este bloque",
                        code: line
                    });
                    hasErrors = true;
                }
            });
        });

        if (hasErrors) {
            state.addCompilerLog("¡Error de compilación detectado!", "error");
            this.errorLog.forEach(err => {
                const clip = state.clips.find(c => c.id === err.clipId);
                state.addCompilerLog(`En el clip '${clip.title}' (línea ${err.line}): ${err.message}. Código: "${err.code.trim()}"`, "error");
            });
            return false;
        }

        state.addCompilerLog("Código fuente analizado sintácticamente sin errores.", "info");
        state.addCompilerLog("Enlazando módulos binarios...", "info");
        state.addCompilerLog("¡Compilación exitosa! Binario generado listo para ejecución.", "info");
        return true;
    }

    // Builds the runtime timeline execution mapping for the player.
    // It maps each "step" on the ruler (0-100) to a line of console output or variable state.
    buildExecutionTimeline() {
        const sortedClips = [...state.clips].sort((a, b) => a.startStep - b.startStep);
        const stepsMap = {};
        
        // Reset execution state
        let localVars = {};
        let localOut = ["--- INICIO DE CONSOLA CRT ---"];

        // Initialize empty steps
        for (let s = 0; s <= state.maxExecutionSteps; s++) {
            stepsMap[s] = {
                activeClipId: null,
                activeLineText: "Idle",
                outputs: [...localOut],
                variables: { ...localVars }
            };
        }

        // Run through each active step on the timeline and evaluate which clip is playing
        for (let s = 0; s <= state.maxExecutionSteps; s++) {
            // Find clips active at step s
            const activeClip = sortedClips.find(c => s >= c.startStep && s < (c.startStep + c.durationSteps));
            
            if (activeClip) {
                stepsMap[s].activeClipId = activeClip.id;
                
                // Parse lines of the active clip to simulate progress
                const lines = activeClip.code.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                const progressRatio = (s - activeClip.startStep) / activeClip.durationSteps;
                const activeLineIndex = Math.min(lines.length - 1, Math.floor(progressRatio * lines.length));
                const activeLine = lines[activeLineIndex] || "";

                stepsMap[s].activeLineText = activeLine;

                // Simulate execution of C++ lines!
                this.simulateCPPLine(activeLine, localVars, localOut);

                // Save snapshot
                stepsMap[s].outputs = [...localOut];
                stepsMap[s].variables = { ...localVars };
            } else {
                // Carry over previous state
                if (s > 0) {
                    stepsMap[s].outputs = [...stepsMap[s-1].outputs];
                    stepsMap[s].variables = { ...stepsMap[s-1].variables };
                }
            }
        }

        return stepsMap;
    }

    // Highly advanced simulated line evaluation
    simulateCPPLine(line, vars, out) {
        if (!line || line.startsWith('//') || line.startsWith('#')) return;

        // 1. Match std::cout statements
        // std::cout << "Texto" << x << std::endl;
        if (line.includes("std::cout") || line.includes("cout")) {
            let outputStr = "";
            const parts = line.split("<<");
            
            parts.forEach(part => {
                part = part.trim();
                if (part.includes("std::cout") || part.includes("cout") || part.includes("std::endl") || part.includes("endl")) {
                    if (part.includes("std::endl") || part.includes("endl")) {
                        // std::endl adds newline implicitly (in our array we just push a new print)
                    }
                    return;
                }

                // If it is a string literal e.g. "Hola"
                if (part.startsWith('"') && part.endsWith('"')) {
                    outputStr += part.substring(1, part.length - 1);
                } else {
                    // It must be a variable
                    const varName = part.replace(';', '').trim();
                    if (vars[varName] !== undefined) {
                        outputStr += vars[varName];
                    } else if (varName.length > 0) {
                        outputStr += `[${varName}]`;
                    }
                }
            });

            if (outputStr.length > 0) {
                // Avoid printing duplicate outputs at identical steps
                if (out[out.length - 1] !== outputStr) {
                    out.push(outputStr);
                }
            }
        }

        // 2. Match variable assignments (int x = 10;)
        if (line.startsWith("int ") || line.startsWith("double ") || line.startsWith("float ")) {
            const clean = line.replace("int ", "").replace("double ", "").replace("float ", "").replace(";", "");
            const parts = clean.split("=");
            if (parts.length === 2) {
                const varName = parts[0].trim();
                const varValExpr = parts[1].trim();
                
                // Parse simple math expressions or numbers
                try {
                    // Substitute existing variables
                    let substituted = varValExpr;
                    Object.keys(vars).forEach(v => {
                        substituted = substituted.split(v).join(vars[v]);
                    });
                    
                    // Safe evaluation of simple math
                    const finalVal = Function(`"use strict"; return (${substituted})`)();
                    vars[varName] = finalVal;
                } catch(e) {
                    vars[varName] = varValExpr; // Fallback to raw string expression
                }
            }
        }

        // 3. Match vector pushes (v.push_back(50);)
        if (line.includes(".push_back(")) {
            const varName = line.split(".")[0].trim();
            const val = line.substring(line.indexOf(".push_back(") + 11, line.indexOf(")")).trim();
            
            if (!vars[varName]) {
                vars[varName] = [];
            }
            if (typeof vars[varName] === 'string' || typeof vars[varName] === 'number') {
                vars[varName] = [vars[varName]]; // Upgrade to array
            }
            
            try {
                const evalVal = vars[val] !== undefined ? vars[val] : eval(val);
                vars[varName].push(evalVal);
            } catch(e) {
                vars[varName].push(val);
            }
        }

        // 4. Simulate a vector initialisation (std::vector<int> datos;)
        if (line.includes("std::vector") || line.includes("vector<")) {
            const clean = line.replace(/std::vector<.*?>/, "").replace(";", "").trim();
            const parts = clean.split("=");
            if (parts.length === 2) {
                const varName = parts[0].trim();
                const rawArr = parts[1].trim().replace("{", "[").replace("}", "]");
                try {
                    vars[varName] = JSON.parse(rawArr);
                } catch(e) {
                    vars[varName] = [];
                }
            } else {
                const varName = clean.trim();
                vars[varName] = [];
            }
        }
    }
}

export const compiler = new CPPCompiler();
window.compiler = compiler;

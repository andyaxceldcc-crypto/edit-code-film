/* ==========================================
   FILMORACPP - UTILITY HELPER FUNCTIONS (utils.js)
   ========================================== */

// Helper to format line ranges or time formats
export function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

// Capitalize helper
export function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Simple debounce to optimize keystroke reactions
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Generates an attractive preview header for files
export function generateBanner(title) {
    return `// ==========================================\n// PROYECTO: ${title}\n// GENERADO CON: FilmoraCPP Code Editor\n// ==========================================\n\n`;
}

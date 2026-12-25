let soundEnabled = true;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const buffers = {};

const soundPaths = {
    flip: 'assets/sounds/flip.wav',
    match: 'assets/sounds/match.wav',
    mismatch: 'assets/sounds/mismatch.wav',
    peek: 'assets/sounds/peek.wav',
    win: 'assets/sounds/win.wav'
};

const volumes = {
    flip: 0.5,
    match: 0.7,
    mismatch: 0.5,
    peek: 0.6,
    win: 0.8
};

// Загружаем и декодируем все звуки в оперативную память при старте
async function loadAllSounds() {
    for (const [name, url] of Object.entries(soundPaths)) {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            buffers[name] = await audioCtx.decodeAudioData(arrayBuffer);
        } catch (e) {
            // Если файл не найден, просто пропускаем
        }
    }
}

loadAllSounds();

function playSound(name, startOffset = 0) {
    if (!soundEnabled || !buffers[name]) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const source = audioCtx.createBufferSource();
    const gainNode = audioCtx.createGain();

    source.buffer = buffers[name];
    gainNode.gain.value = volumes[name] ?? 0.6;

    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    // startOffset позволяет мгновенно обрезать пустую тишину в начале файла (в секундах)
    source.start(0, startOffset);
}

export const sounds = {
    // Например, если в flip.wav первые 0.05 сек тишина — укажи 0.05 вторым параметром
    flip: () => playSound('flip', 0),
    match: () => playSound('match', 0),
    mismatch: () => playSound('mismatch', 0),
    peek: () => playSound('peek', 0),
    win: () => playSound('win', 0)
};

export function toggleSound() {
    soundEnabled = !soundEnabled;
    return soundEnabled;
}

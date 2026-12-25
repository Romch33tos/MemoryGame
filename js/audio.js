let soundEnabled = true;

// Предзагрузка аудиофайлов (.wav)
const audioFiles = {
    flip: new Audio('assets/sounds/flip.wav'),
    match: new Audio('assets/sounds/match.wav'),
    mismatch: new Audio('assets/sounds/mismatch.wav'),
    peek: new Audio('assets/sounds/peek.wav'),
    win: new Audio('assets/sounds/win.wav')
};

// Настройка громкости (от 0.0 до 1.0)
audioFiles.flip.volume = 0.5;
audioFiles.match.volume = 0.7;
audioFiles.mismatch.volume = 0.5;
audioFiles.peek.volume = 0.6;
audioFiles.win.volume = 0.8;

function playSound(name) {
    if (!soundEnabled) return;
    const sound = audioFiles[name];
    if (!sound) return;

    // Сбрасываем время, чтобы звук срабатывал при быстрых кликах подряд
    sound.currentTime = 0;
    sound.play().catch(() => {
        // Игнорируем ошибку, если браузер заблокировал автовоспроизведение
    });
}

export const sounds = {
    flip: () => playSound('flip'),
    match: () => playSound('match'),
    mismatch: () => playSound('mismatch'),
    peek: () => playSound('peek'),
    win: () => playSound('win')
};

export function toggleSound() {
    soundEnabled = !soundEnabled;
    return soundEnabled;
}

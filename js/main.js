import { ANIMALS, DIFFICULTY_CONFIG } from './config.js';
import { sounds, toggleSound } from './audio.js';
import { launchConfetti } from './confetti.js';

// Состояние игры
let currentDifficulty = 'medium';
let cards = [];
let flippedCards = [];
let matchedPairs = 0;
let totalPairs = 0;
let moves = 0;
let combo = 0;
let seconds = 0;
let timerInterval = null;
let isLocked = false;
let peekUsed = false;

// DOM-элементы
const welcomeScreen = document.getElementById('welcomeScreen');
const gameScreen = document.getElementById('gameScreen');
const boardEl = document.getElementById('board');
const movesCountEl = document.getElementById('movesCount');
const timeCountEl = document.getElementById('timeCount');
const comboBadgeEl = document.getElementById('comboBadge');
const peekBtn = document.getElementById('peekBtn');
const soundBtn = document.getElementById('soundBtn');

const helpModal = document.getElementById('helpModal');
const winModal = document.getElementById('winModal');
const recordsModal = document.getElementById('recordsModal');
const recordsTableBody = document.getElementById('recordsTableBody');

const STORAGE_KEY = 'memory_best_records_v2';

// Работа с таблицей рекордов (сохраняем и ходы, и время)
function getBestRecords() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
}

function renderRecordsTable() {
    const records = getBestRecords();
    const levels = [
        { key: 'easy', label: '🌱 Легко (4×3)' },
        { key: 'medium', label: '⚡ Средне (4×4)' },
        { key: 'hard', label: '🔥 Сложно (6×4)' }
    ];

    recordsTableBody.innerHTML = levels.map(lvl => {
        const rec = records[lvl.key];
        const movesText = rec?.moves ? `${rec.moves}` : '<span class="empty-val">—</span>';
        const timeText = rec?.time != null ? formatTime(rec.time) : '<span class="empty-val">—</span>';

        return `
            <tr>
                <td>${lvl.label}</td>
                <td>${movesText}</td>
                <td>${timeText}</td>
            </tr>
        `;
    }).join('');
}

function saveBestScore(diff, currentMoves, currentSeconds) {
    const records = getBestRecords();
    const prev = records[diff] || {};
    let isNewRecord = false;

    if (!prev.moves || currentMoves < prev.moves) {
        prev.moves = currentMoves;
        isNewRecord = true;
    }

    if (prev.time == null || currentSeconds < prev.time) {
        prev.time = currentSeconds;
        isNewRecord = true;
    }

    records[diff] = prev;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return isNewRecord;
}

// Форматирование времени
function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
}

function startTimer() {
    clearInterval(timerInterval);
    seconds = 0;
    timeCountEl.textContent = '00:00';
    timerInterval = setInterval(() => {
        seconds++;
        timeCountEl.textContent = formatTime(seconds);
    }, 1000);
}

// Перемешивание массива (Фишер-Йетс)
function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Старт игры
function startGame() {
    const config = DIFFICULTY_CONFIG[currentDifficulty];
    totalPairs = config.pairs;
    matchedPairs = 0;
    moves = 0;
    combo = 0;
    flippedCards = [];
    isLocked = false;
    peekUsed = false;

    movesCountEl.textContent = '0';
    comboBadgeEl.classList.remove('visible');
    peekBtn.disabled = false;
    peekBtn.innerHTML = '👀 Подсказка';

    // Подготовка карточек
    const selectedAnimals = shuffle(ANIMALS).slice(0, totalPairs);
    const deck = shuffle([...selectedAnimals, ...selectedAnimals]);

    boardEl.className = `board ${config.className}`;
    boardEl.innerHTML = '';

    deck.forEach((animal, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.name = animal.name;
        card.dataset.index = index;

        card.innerHTML = `
            <div class="card-face card-back"></div>
            <div class="card-face card-front">
                <div class="animal-emoji">${animal.emoji}</div>
                <div class="animal-name">${animal.name}</div>
            </div>
        `;

        card.addEventListener('click', () => handleCardClick(card));
        boardEl.appendChild(card);
    });

    cards = Array.from(document.querySelectorAll('.card'));

    welcomeScreen.classList.add('hidden');
    winModal.classList.add('hidden');
    gameScreen.classList.remove('hidden');

    startTimer();
}

// Клик по карточке
function handleCardClick(card) {
    if (isLocked) return;
    if (card.classList.contains('flipped') || card.classList.contains('matched')) return;

    sounds.flip();
    card.classList.add('flipped');
    flippedCards.push(card);

    if (flippedCards.length === 2) {
        moves++;
        movesCountEl.textContent = moves;
        checkMatch();
    }
}

// Проверка совпадения
function checkMatch() {
    const [card1, card2] = flippedCards;
    const isMatch = card1.dataset.name === card2.dataset.name;

    if (isMatch) {
        sounds.match();
        card1.classList.add('matched');
        card2.classList.add('matched');
        flippedCards = [];
        matchedPairs++;
        combo++;

        if (combo >= 2) {
            comboBadgeEl.textContent = `🔥 Комбо x${combo}!`;
            comboBadgeEl.classList.add('visible');
        }

        if (matchedPairs === totalPairs) {
            handleWin();
        }
    } else {
        isLocked = true;
        combo = 0;
        comboBadgeEl.classList.remove('visible');
        setTimeout(() => sounds.mismatch(), 250);

        setTimeout(() => {
            card1.classList.remove('flipped');
            card2.classList.remove('flipped');
            flippedCards = [];
            isLocked = false;
        }, 850);
    }
}

// Подсказка (подсмотреть все карты)
function usePeek() {
    if (peekUsed || isLocked) return;
    peekUsed = true;
    isLocked = true;
    peekBtn.disabled = true;
    peekBtn.innerHTML = '👀 Использовано';
    sounds.peek();

    const unflipped = cards.filter(c => !c.classList.contains('matched') && !c.classList.contains('flipped'));
    unflipped.forEach(c => c.classList.add('flipped'));

    setTimeout(() => {
        unflipped.forEach(c => c.classList.remove('flipped'));
        isLocked = false;
    }, 1500);
}

// Победа
function handleWin() {
    clearInterval(timerInterval);
    setTimeout(() => {
        sounds.win();
        launchConfetti();

        const isNewRecord = saveBestScore(currentDifficulty, moves, seconds);

        // Расчёт звёзд
        let stars = '⭐⭐⭐';
        if (moves > totalPairs * 2.2) stars = '⭐';
        else if (moves > totalPairs * 1.6) stars = '⭐⭐';

        document.getElementById('winStars').textContent = stars;
        document.getElementById('winMoves').textContent = moves;
        document.getElementById('winTime').textContent = formatTime(seconds);
        document.getElementById('winSubtitle').textContent = isNewRecord
            ? '🎉 Новый рекорд на этом уровне сложности!'
            : 'Все зверята нашли своих друзей!';

        winModal.classList.remove('hidden');
    }, 450);
}

// Обработчики кнопок сложности
document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentDifficulty = btn.dataset.diff;
    });
});

// Навигация и модалки
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);
document.getElementById('playAgainBtn').addEventListener('click', startGame);

document.getElementById('menuBtn').addEventListener('click', () => {
    clearInterval(timerInterval);
    gameScreen.classList.add('hidden');
    welcomeScreen.classList.remove('hidden');
});

document.getElementById('winMenuBtn').addEventListener('click', () => {
    winModal.classList.add('hidden');
    gameScreen.classList.add('hidden');
    welcomeScreen.classList.remove('hidden');
});

// Модалка рекордов
document.getElementById('recordsBtn').addEventListener('click', () => {
    renderRecordsTable();
    recordsModal.classList.remove('hidden');
});
document.getElementById('closeRecordsBtn').addEventListener('click', () => recordsModal.classList.add('hidden'));
recordsModal.addEventListener('click', (e) => {
    if (e.target === recordsModal) recordsModal.classList.add('hidden');
});
document.getElementById('resetRecordsBtn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    renderRecordsTable();
});

// Модалка правил
document.getElementById('helpBtn').addEventListener('click', () => helpModal.classList.remove('hidden'));
document.getElementById('closeHelpBtn').addEventListener('click', () => helpModal.classList.add('hidden'));
helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.add('hidden');
});

peekBtn.addEventListener('click', usePeek);

soundBtn.addEventListener('click', () => {
    const isEnabled = toggleSound();
    soundBtn.textContent = isEnabled ? '🔊' : '🔇';
});

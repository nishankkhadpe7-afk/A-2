const API_URL = 'https://random-word-api.herokuapp.com/word?number=100';
const FALLBACK_QUOTES = [
    "Hello Working is a job of waterfall and greenary.",
    "Code is something which makes me throw up even when i am not full",
    "Code is like humor when you have to explain it it’s bad",
    "Practice makes perfect in every field of life"
];

const textDisplay = document.getElementById('text-display');
const textInput = document.getElementById('text-input');
const timerDisplay = document.getElementById('timer-display');
const wpmDisplay = document.getElementById('wpm');
const accuracyDisplay = document.getElementById('accuracy');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const loadingIndicator = document.getElementById('loading-indicator');
const resultsArea = document.getElementById('results');
const timeSelectBtns = document.querySelectorAll('.time-select-btn');

let wordsList = [];
let currentWordIndex = 0;
let charIndex = 0;
let timer = null;
let startTime = 0;
let mistakes = 0;
let gameTime = 15;
let gameStatus = 'waiting';

async function fetchWords() {
    loadingIndicator.classList.remove('hidden');
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('API failed');
        const data = await response.json();
        let fullText = data.slice(0, 30).join(' ');
        wordsList = fullText.split(' ');
        
        if (wordsList.length < 5) throw new Error('Not enough words fetched');
    } catch (error) {
        console.error("Error fetching words. Using fallback.", error);
        alert("Could not load words from API. Using local fallback text.");
        wordsList = FALLBACK_QUOTES[0].split(' '); 
    }
    loadingIndicator.classList.add('hidden');
    renderText();
}

function renderText() {
    textDisplay.innerHTML = wordsList.map((word, wordIdx) => {
        let wordHTML = word.split('').map((char, charIdx) => {
            let classes = '';
            
            if (wordIdx === currentWordIndex) {
                if (charIdx < charIndex) {
                    if (char === textInput.value[charIdx]) {
                        classes += 'correct';
                    } else {
                        classes += 'incorrect';
                    }
                }
                if (charIdx === charIndex) {
                    classes += 'active-char';
                }
            } else if (wordIdx < currentWordIndex) {
                classes += 'correct';
            }
            
            return `<span class="${classes}">${char}</span>`;
        }).join('');
        
        let wordClass = 'word';
        if (wordIdx === currentWordIndex) {
            wordClass += ' current-word';
        }

        return `<span class="${wordClass}">${wordHTML}</span>`;
    }).join(' ');

    const currentWordElement = textDisplay.querySelector('.current-word');
    if (currentWordElement) {
        const textDisplayTop = textDisplay.getBoundingClientRect().top;
        const currentWordTop = currentWordElement.getBoundingClientRect().top;
        
        if (currentWordTop < textDisplayTop + 10 || currentWordTop > textDisplayTop + textDisplay.clientHeight - currentWordElement.clientHeight - 10) { 
            textDisplay.scrollTop = currentWordElement.offsetTop - textDisplay.offsetTop;
        }
    }
}

function calculateWPM() {
    const totalCorrectChars = document.querySelectorAll('.correct').length;
    const timeInMinutes = gameTime / 60;
    return Math.round((totalCorrectChars / 5) / timeInMinutes);
}

function calculateAccuracy() {
    const totalCorrectChars = document.querySelectorAll('.correct').length;
    const totalTypedChars = totalCorrectChars + mistakes;
    return totalTypedChars > 0 
        ? Math.round((totalCorrectChars / totalTypedChars) * 100) 
        : 0;
}

function updateStats() {
    wpmDisplay.textContent = calculateWPM();
    accuracyDisplay.textContent = calculateAccuracy() + '%';
}

function updateTimer() {
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const remainingTime = gameTime - elapsedTime;
    
    if (remainingTime <= 0) {
        timerDisplay.textContent = `Time: 0s`;
        endTest('Time\'s up!');
        return;
    }
    
    timerDisplay.textContent = `Time: ${remainingTime}s`;
}

function handleSpacePress() {
    const currentWord = wordsList[currentWordIndex];
    const typedWord = textInput.value;
    
    if (typedWord.length > 0) {
        for (let i = 0; i < currentWord.length; i++) {
            if (typedWord[i] !== currentWord[i]) {
                mistakes++;
            }
        }
        if (typedWord.length > currentWord.length) {
            mistakes += typedWord.length - currentWord.length;
        }

        currentWordIndex++;
        textInput.value = '';
        charIndex = 0;
        updateStats();

        if (currentWordIndex >= wordsList.length) {
            endTest('All words typed!');
            return;
        }

        renderText();
    }
}

function handleInput() {
    if (gameStatus !== 'running') return;
    
    const typedValue = textInput.value;
    const lastChar = typedValue.slice(-1);
    
    if (lastChar === ' ') {
        textInput.value = typedValue.trim();
        handleSpacePress();
        return;
    }
    
    charIndex = typedValue.length;
    renderText();
    updateStats();
}

function resetGame() {
    clearInterval(timer);
    gameStatus = 'waiting';
    currentWordIndex = 0;
    charIndex = 0;
    mistakes = 0;
    textInput.value = '';
    textInput.disabled = true;
    startButton.disabled = false;
    restartButton.disabled = true;
    resultsArea.classList.add('hidden');
    timerDisplay.textContent = `Time: ${gameTime}s`;
    wpmDisplay.textContent = 0;
    accuracyDisplay.textContent = '0%';
    renderText();
}

function endTest(message) {
    clearInterval(timer);
    gameStatus = 'finished';
    textInput.disabled = true;
    startButton.disabled = true;
    restartButton.disabled = false;
    
    const finalWPM = calculateWPM();
    const finalAccuracy = calculateAccuracy();

    document.getElementById('final-wpm').textContent = finalWPM;
    document.getElementById('final-accuracy').textContent = finalAccuracy + '%';
    document.getElementById('final-mistakes').textContent = mistakes;
    resultsArea.classList.remove('hidden');

    alert(`${message} Final WPM: ${finalWPM}`);
}

async function startTest() {
    if (gameStatus === 'running') return;
    
    resetGame();
    await fetchWords(); 
    
    gameStatus = 'running';
    textInput.disabled = false;
    textInput.focus();
    startButton.disabled = true;
    restartButton.disabled = false;

    startTime = Date.now();
    timer = setInterval(updateTimer, 1000); 
}

function setGameTime(time) {
    gameTime = time;
    timerDisplay.textContent = `Time: ${gameTime}s`;
    
    timeSelectBtns.forEach(btn => btn.classList.remove('selected'));
    document.querySelector(`.time-select-btn[data-time="${time}"]`).classList.add('selected');
}

textInput.addEventListener('input', handleInput);
startButton.addEventListener('click', startTest);
restartButton.addEventListener('click', startTest);

timeSelectBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        setGameTime(parseInt(btn.dataset.time));
        resetGame();
        fetchWords();
    });
});

setGameTime(15);
fetchWords();

document.body.style.overflowX = 'hidden';
document.body.style.overflowY = 'hidden';
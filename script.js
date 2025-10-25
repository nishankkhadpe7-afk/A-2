document.addEventListener('DOMContentLoaded', () => {
            
    const wordContainer = document.getElementById('word-container');
    const typingInput = document.getElementById('typing-input');
    const timerDisplay = document.getElementById('timer-display');
    const scoreDisplay = document.getElementById('score');
    const restartBtn = document.getElementById('restart-btn');
    const timeSelector = document.querySelector('.time-selector');
    const timeButtons = document.querySelectorAll('.time-btn');
    
    const resultsContainer = document.getElementById('results-container');
    const resultsWPM = document.getElementById('results-wpm');
    const resultsAcc = document.getElementById('results-acc');
    const resultsMistakes = document.getElementById('results-mistakes');
    
    const API_URL = 'https://api.quotable.io/random?minLength=200';
    const FALLBACK_QUOTE = "This is a long fallback sentence to ensure you have something substantial to type even if the API fails to respond with a new quote. Happy typing!";
    
    let words = [];
    let wordIndex = 0;
    let gameStatus = 'waiting';
    let selectedTime = 30;
    let timeRemaining = selectedTime;
    let timer = null;

    let totalCorrectChars = 0;
    let totalIncorrectChars = 0;
    
    async function getQuote() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('API request failed');
            const data = await response.json();
            return data.content;
        } catch (error) {
            console.error('Failed to fetch quote:', error);
            showError("Could not load a new quote. Using fallback.");
            return FALLBACK_QUOTE;
        }
    }

    function displayWords(quote) {
        wordContainer.innerHTML = '';
        words = quote.split(' ');
        wordIndex = 0;

        words.forEach(word => {
            const wordSpan = document.createElement('span');
            wordSpan.classList.add('word');
            
            word.split('').forEach(char => {
                const letterSpan = document.createElement('span');
                letterSpan.textContent = char;
                wordSpan.appendChild(letterSpan);
            });

            wordContainer.appendChild(wordSpan);
            wordContainer.appendChild(document.createTextNode(' '));
        });

        if (wordContainer.children.length > 0) {
            wordContainer.children[0].classList.add('current');
        }
    }

    function showError(message) {
        wordContainer.innerHTML = `<span class="error-message">${message}</span>`;
    }

    async function initializeGame() {
        gameStatus = 'waiting';
        timeRemaining = selectedTime;
        wordIndex = 0;
        totalCorrectChars = 0;
        totalIncorrectChars = 0;

        if (timer) clearInterval(timer);
        timer = null;
        
        timerDisplay.textContent = timeRemaining;
        scoreDisplay.textContent = 0;
        typingInput.value = '';
        typingInput.disabled = false;
        
        resultsContainer.style.display = 'none';
        wordContainer.style.display = 'block';

        timeButtons.forEach(btn => btn.disabled = false);

        wordContainer.innerHTML = `<span class="loading-message">Loading new quote...</span>`;
        
        const quote = await getQuote();
        displayWords(quote);

        typingInput.focus();
    }
    
    function handleTimeSelect(e) {
        if (gameStatus === 'running') return;

        const button = e.target.closest('.time-btn');
        if (!button) return;

        timeButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');

        selectedTime = parseInt(button.dataset.time, 10);
        
        initializeGame();
    }

    function startGame() {
        if (gameStatus !== 'waiting') return;
        
        gameStatus = 'running';
        
        timeButtons.forEach(btn => btn.disabled = true);

        timer = setInterval(updateTimer, 1000);
    }

    function updateTimer() {
        timeRemaining--;
        timerDisplay.textContent = timeRemaining;

        if (timeRemaining <= 0) {
            endGame();
        }
    }

    function endGame() {
        if (timer) clearInterval(timer);
        gameStatus = 'finished';
        typingInput.disabled = true;

        scoreCurrentWord();

        calculateResults();
        
        wordContainer.style.display = 'none';
        resultsContainer.style.display = 'block';
    }

    function scoreCurrentWord() {
        const currentWordElement = wordContainer.querySelector('.current');
        if (!currentWordElement) return;

        const letterSpans = currentWordElement.querySelectorAll('span');
        
        letterSpans.forEach(letter => {
            if (letter.classList.contains('correct')) {
                totalCorrectChars++;
            } else if (letter.classList.contains('incorrect')) {
                totalIncorrectChars++;
            }
        });
    }

    function calculateResults() {
        const timeInMinutes = selectedTime / 60;
        
        const wpm = Math.round((totalCorrectChars / 5) / timeInMinutes);
        
        const totalTyped = totalCorrectChars + totalIncorrectChars;
        
        const accuracy = totalTyped === 0 ? 0 : Math.round((totalCorrectChars / totalTyped) * 100);

        scoreDisplay.textContent = wpm;

        resultsWPM.textContent = wpm;
        resultsAcc.textContent = accuracy;
        resultsMistakes.textContent = totalIncorrectChars;
    }

    function handleInput(e) {
        if (gameStatus === 'waiting') {
            startGame();
        }
        
        if (gameStatus !== 'running') return;

        const currentWordElement = wordContainer.querySelector('.current');
        if (!currentWordElement) return;

        const letterSpans = currentWordElement.querySelectorAll('span');
        const typedValue = e.target.value;

        letterSpans.forEach((letterSpan, index) => {
            const typedChar = typedValue[index];
            
            letterSpan.classList.remove('correct', 'incorrect');

            if (typedChar == null) {
            } else if (typedChar === letterSpan.textContent) {
                letterSpan.classList.add('correct');
            } else {
                letterSpan.classList.add('incorrect');
            }
        });
    }

    function handleKeydown(e) {
        if (gameStatus !== 'running') return;

        if (e.code === 'Space') {
            e.preventDefault();
            
            if (typingInput.value.trim() !== '') {
                scoreCurrentWord();
                totalCorrectChars++;
                
                moveToNextWord();
            }
        }
    }
    
    function moveToNextWord() {
        const currentWordElement = wordContainer.querySelector('.current');
        if (!currentWordElement) return;

        currentWordElement.classList.remove('current');
        wordIndex++;
        
        const nextWordElement = wordContainer.children[wordIndex];

        if (nextWordElement) {
            nextWordElement.classList.add('current');
            typingInput.value = '';
            autoScroll();
        } else {
            console.log("Quote finished, loading new one...");
            initializeGame();
        }
    }

    function autoScroll() {
        const currentWordElement = wordContainer.querySelector('.current');
        if (!currentWordElement) return;

        const scrollAmount = currentWordElement.offsetTop - (wordContainer.clientHeight / 2) + (currentWordElement.clientHeight / 2);
        wordContainer.scrollTo({
            top: scrollAmount,
            behavior: 'smooth'
        });
    }
    
    typingInput.addEventListener('input', handleInput);
    typingInput.addEventListener('keydown', handleKeydown);
    restartBtn.addEventListener('click', initializeGame);
    timeSelector.addEventListener('click', handleTimeSelect);

    initializeGame();
});
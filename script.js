const timeDisplay = document.getElementById('time-display');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const customHoursInput = document.getElementById('custom-hours');
const customMinutesInput = document.getElementById('custom-minutes');
const setTimeBtn = document.getElementById('set-time-btn');
const alarmSound = document.getElementById('alarm-sound');

// Number control buttons
const incHoursBtn = document.getElementById('inc-hours');
const decHoursBtn = document.getElementById('dec-hours');
const incMinutesBtn = document.getElementById('inc-minutes');
const decMinutesBtn = document.getElementById('dec-minutes');

const WORK_MINUTES = 25;
let duration = WORK_MINUTES * 60;
let timeRemaining = duration;
let timerInterval = null;
let isRunning = false;
let audioCtx = null;

function playNotificationSound() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    // Play a sequence of 4 loud, piercing square-wave beeps (like a digital alarm clock)
    playChime(audioCtx.currentTime, 800, 'square');
    playChime(audioCtx.currentTime + 0.2, 1000, 'square');
    playChime(audioCtx.currentTime + 0.4, 800, 'square');
    playChime(audioCtx.currentTime + 0.6, 1000, 'square');
}

function playFallbackChime() {
    // Kept to avoid undefined reference errors but playNotificationSound does it all directly now
    playNotificationSound();
}

function playChime(startTime, frequency, type = 'sine') {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    // Louder volume envelope: peak at 1.5 instead of 0.5
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(1.5, startTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + 0.5);
}

function updateDisplay() {
    const hours = Math.floor(timeRemaining / 3600);
    const minutes = Math.floor((timeRemaining % 3600) / 60);
    const seconds = timeRemaining % 60;

    let formattedTime = '';
    if (hours > 0) {
        formattedTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        timeDisplay.style.fontSize = '4.5rem'; // scaling down to fit wider format
    } else {
        formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        timeDisplay.style.fontSize = '6.5rem';
    }

    timeDisplay.textContent = formattedTime;

    if (isRunning) {
        document.title = `${formattedTime} - Focus Mode`;
    } else {
        document.title = 'Pomodoro Timer';
    }
}

function startTimer() {
    if (isRunning) {
        clearInterval(timerInterval);
        isRunning = false;

        startBtn.textContent = 'Resume';
        startBtn.classList.remove('pause');
        startBtn.classList.add('primary');
        updateDisplay();
        return;
    }

    isRunning = true;
    startBtn.textContent = 'Pause';
    startBtn.classList.remove('primary');
    startBtn.classList.add('pause');

    // Make sure Audio Context is unlocked on user interaction
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    timerInterval = setInterval(() => {
        timeRemaining--;
        updateDisplay();

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            isRunning = false;
            timeRemaining = 0;
            updateDisplay();
            playNotificationSound();

            startBtn.textContent = 'Start';
            startBtn.classList.remove('pause');
            startBtn.classList.add('primary');
            timeRemaining = duration;
        }
    }, 1000);
}

function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    timeRemaining = duration;

    startBtn.textContent = 'Start';
    startBtn.classList.remove('pause');
    startBtn.classList.add('primary');

    updateDisplay();
}

function setCustomTime() {
    let hours = parseInt(customHoursInput.value) || 0;
    let minutes = parseInt(customMinutesInput.value) || 0;

    if (hours < 0) hours = 0;
    if (minutes < 0) minutes = 0;

    // Default to nothing if empty trying to set
    if (hours === 0 && minutes === 0) {
        return;
    }

    duration = (hours * 3600) + (minutes * 60);
    timeRemaining = duration;

    if (isRunning) {
        clearInterval(timerInterval);
        isRunning = false;
    }

    // Explicitly reset the button to 'Start' when a new time is set
    startBtn.textContent = 'Start';
    startBtn.classList.remove('pause');
    startBtn.classList.add('primary');

    updateDisplay();

    // Clear inputs
    customHoursInput.value = '';
    customMinutesInput.value = '';
}

// Input Stepper Logic
function handleStep(inputElem, maxVal, isIncrement) {
    let currentVal = parseInt(inputElem.value) || 0;

    if (isIncrement) {
        currentVal++;
        if (maxVal && currentVal > maxVal) currentVal = 0; // wrap around
    } else {
        currentVal--;
        if (currentVal < 0) {
            currentVal = maxVal ? maxVal : 0; // wrap around for bounded, peg to 0 otherwise
        }
    }

    inputElem.value = currentVal;
}

incHoursBtn.addEventListener('click', () => handleStep(customHoursInput, null, true));
decHoursBtn.addEventListener('click', () => handleStep(customHoursInput, null, false));
incMinutesBtn.addEventListener('click', () => handleStep(customMinutesInput, 59, true));
decMinutesBtn.addEventListener('click', () => handleStep(customMinutesInput, 59, false));

startBtn.addEventListener('click', startTimer);
resetBtn.addEventListener('click', resetTimer);
setTimeBtn.addEventListener('click', setCustomTime);

// Initialize display
updateDisplay();

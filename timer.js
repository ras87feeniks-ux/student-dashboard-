/**
 * AuraStudy - Pomodoro Focus Timer & Synthesized Soundscapes
 */

class FocusTimer {
    constructor() {
        this.modes = {
            focus: 25 * 60,
            short: 5 * 60,
            long: 15 * 60
        };
        this.currentMode = 'focus';
        this.timeRemaining = this.modes[this.currentMode];
        this.timerInterval = null;
        this.isPlaying = false;
        
        // Today Stats
        this.completedToday = 0;
        this.totalMinutesFocused = 0;

        // Synth Engine Properties
        this.audioCtx = null;
        this.synthesizers = {
            whitenoise: null,
            rain: null,
            binaural: null,
            forest: null
        };
        
        // Canvas Details
        this.canvas = document.getElementById('timerCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.initDOM();
        this.renderCanvas();
    }

    initDOM() {
        // Mode buttons
        document.querySelectorAll('.timer-mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setMode(e.target.dataset.mode);
            });
        });

        // Control buttons
        document.getElementById('btnPlayPauseTimer').addEventListener('click', () => this.toggle());
        document.getElementById('btnResetTimer').addEventListener('click', () => this.reset());
        document.getElementById('btnSkipTimer').addEventListener('click', () => this.skip());

        // Audio controls
        document.querySelectorAll('.sound-card').forEach(card => {
            const soundType = card.dataset.sound;
            const toggleBtn = card.querySelector('.sound-toggle');
            const volumeSlider = card.querySelector('.volume-slider');

            toggleBtn.addEventListener('click', () => this.toggleSound(soundType, card));
            volumeSlider.addEventListener('input', (e) => this.setSoundVolume(soundType, e.target.value));
        });
    }

    // --- Core Timer Logic ---
    setMode(mode) {
        this.pause();
        this.currentMode = mode;
        this.timeRemaining = this.modes[mode];
        
        // Update active UI tabs
        document.querySelectorAll('.timer-mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // Set Labels
        const labelText = mode === 'focus' ? 'Get to Work!' : (mode === 'short' ? 'Take a Breath' : 'Unwind');
        document.getElementById('timerModeLabel').innerText = labelText;
        
        this.updateDisplay();
        this.renderCanvas();
    }

    updateDisplay() {
        const mins = Math.floor(this.timeRemaining / 60);
        const secs = this.timeRemaining % 60;
        const formattedTime = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        document.getElementById('timerTimeText').innerText = formattedTime;
        
        // Update browser document title dynamically
        document.title = `(${formattedTime}) AuraStudy`;
    }

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
        // Initialize AudioContext if not done yet (browser requirements for user gesture)
        this.initAudioContext();
    }

    play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        
        const playIcon = document.getElementById('playIcon');
        playIcon.setAttribute('data-lucide', 'pause');
        lucide.createIcons();

        this.timerInterval = setInterval(() => {
            this.timeRemaining--;
            this.updateDisplay();
            this.renderCanvas();

            if (this.timeRemaining <= 0) {
                this.completeSession();
            }
        }, 1000);
    }

    pause() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        clearInterval(this.timerInterval);
        
        const playIcon = document.getElementById('playIcon');
        playIcon.setAttribute('data-lucide', 'play');
        lucide.createIcons();
    }

    reset() {
        this.pause();
        this.timeRemaining = this.modes[this.currentMode];
        this.updateDisplay();
        this.renderCanvas();
    }

    skip() {
        this.reset();
        let nextMode = 'focus';
        if (this.currentMode === 'focus') {
            nextMode = this.completedToday % 4 === 3 ? 'long' : 'short';
        }
        this.setMode(nextMode);
    }

    completeSession() {
        this.pause();
        
        // Play notification tone
        this.playNotificationSound();

        if (this.currentMode === 'focus') {
            this.completedToday++;
            const durationMins = this.modes.focus / 60;
            this.totalMinutesFocused += durationMins;
            
            // Push update to dashboard & general app metrics
            if (window.updateDashboardStats) {
                window.updateDashboardStats();
            }
            
            // Toggle to break mode automatically
            const nextMode = this.completedToday % 4 === 0 ? 'long' : 'short';
            this.setMode(nextMode);
            
            this.updateStatsUI();
        } else {
            this.setMode('focus');
        }
    }

    updateStatsUI() {
        document.getElementById('completedSessionsCounter').innerText = `${this.completedToday} / 4`;
        document.getElementById('todayTotalTimerText').innerText = `${this.totalMinutesFocused} minutes`;
    }

    // --- Canvas Drawing (Radial Visuals) ---
    renderCanvas() {
        const cx = 160;
        const cy = 160;
        const radius = 135;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Background Circle (Track)
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        this.ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)';
        this.ctx.lineWidth = 10;
        this.ctx.stroke();

        // Calculate Completed Fraction
        const totalDuration = this.modes[this.currentMode];
        const fraction = 1 - (this.timeRemaining / totalDuration);
        const endAngle = fraction * Math.PI * 2;

        if (endAngle > 0) {
            // Glow effect for active progress
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = 'rgba(114, 56, 255, 0.4)';
            
            // Active Circle
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, radius, 0, endAngle);
            
            // Create nice gradient stroke matching design variables
            const gradient = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
            gradient.addColorStop(0, '#7238ff');
            gradient.addColorStop(1, '#a855f7');
            
            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = 12;
            this.ctx.lineCap = 'round';
            this.ctx.stroke();
            
            // Reset shadows
            this.ctx.shadowBlur = 0;
        }
    }

    // --- Synthesizer Engine (Web Audio API) ---
    initAudioContext() {
        if (this.audioCtx) return;
        
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AudioContextClass();
    }

    playNotificationSound() {
        this.initAudioContext();
        if (!this.audioCtx) return;

        const now = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5 note
        osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.15); // A5 note
        osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.3); // D6 note

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        
        osc.start(now);
        osc.stop(now + 0.8);
    }

    toggleSound(type, cardEl) {
        this.initAudioContext();
        if (!this.audioCtx) return;

        if (this.synthesizers[type]) {
            // Stop sound
            this.stopSynth(type);
            cardEl.classList.remove('active');
            cardEl.querySelector('.sound-toggle i').setAttribute('data-lucide', 'volume-x');
        } else {
            // Start sound
            this.startSynth(type, parseFloat(cardEl.querySelector('.volume-slider').value));
            cardEl.classList.add('active');
            cardEl.querySelector('.sound-toggle i').setAttribute('data-lucide', 'volume-2');
        }
        lucide.createIcons();
    }

    setSoundVolume(type, volume) {
        const synth = this.synthesizers[type];
        if (synth && synth.gainNode) {
            synth.gainNode.gain.setValueAtTime(volume * 0.15, this.audioCtx.currentTime); // Lower default volume scaling
        }
    }

    startSynth(type, volume) {
        const now = this.audioCtx.currentTime;
        const gainNode = this.audioCtx.createGain();
        gainNode.gain.setValueAtTime(volume * 0.15, now);
        gainNode.connect(this.audioCtx.destination);

        const sourceNode = this.createAudioGraph(type, gainNode);
        
        this.synthesizers[type] = {
            source: sourceNode,
            gainNode: gainNode
        };
    }

    stopSynth(type) {
        const synth = this.synthesizers[type];
        if (synth) {
            try {
                if (Array.isArray(synth.source)) {
                    synth.source.forEach(node => node.stop());
                } else {
                    synth.source.stop();
                }
            } catch (e) {
                console.warn(e);
            }
            this.synthesizers[type] = null;
        }
    }

    // --- Procedural Synthesis Audio Graphs ---
    createAudioGraph(type, destinationNode) {
        const bufferSize = 2 * this.audioCtx.sampleRate;
        
        if (type === 'whitenoise') {
            // Classic static focus noise
            const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }

            const noiseNode = this.audioCtx.createBufferSource();
            noiseNode.buffer = noiseBuffer;
            noiseNode.loop = true;

            // Soften the static with a Lowpass Filter
            const filter = this.audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(650, this.audioCtx.currentTime);

            noiseNode.connect(filter);
            filter.connect(destinationNode);
            noiseNode.start();
            return noiseNode;
        }

        if (type === 'rain') {
            // Rain is low-pass filtered brown/white noise mixed with randomized crackles (pops)
            const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            
            // Generate Brown-like noise (filtering integration)
            let lastOut = 0.0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = output[i];
                output[i] *= 3.5; // Compensate loss of volume
            }

            const noiseNode = this.audioCtx.createBufferSource();
            noiseNode.buffer = noiseBuffer;
            noiseNode.loop = true;

            // Lowpass filter for deep rumbling rain sounds
            const lowpass = this.audioCtx.createBiquadFilter();
            lowpass.type = 'lowpass';
            lowpass.frequency.setValueAtTime(400, this.audioCtx.currentTime);

            // Highpass filter to cut sub-bass rumble
            const highpass = this.audioCtx.createBiquadFilter();
            highpass.type = 'highpass';
            highpass.frequency.setValueAtTime(80, this.audioCtx.currentTime);

            noiseNode.connect(lowpass);
            lowpass.connect(highpass);
            highpass.connect(destinationNode);
            noiseNode.start();
            
            return noiseNode;
        }

        if (type === 'binaural') {
            // Binaural beats: 150Hz in Left ear, 155Hz in Right ear (5Hz theta waves)
            const oscL = this.audioCtx.createOscillator();
            const oscR = this.audioCtx.createOscillator();
            
            const pannerL = this.audioCtx.createStereoPanner ? this.audioCtx.createStereoPanner() : null;
            const pannerR = this.audioCtx.createStereoPanner ? this.audioCtx.createStereoPanner() : null;

            oscL.type = 'sine';
            oscL.frequency.setValueAtTime(140, this.audioCtx.currentTime); // Low carrier frequency
            oscR.type = 'sine';
            oscR.frequency.setValueAtTime(145, this.audioCtx.currentTime); // 5Hz frequency gap

            if (pannerL && pannerR) {
                pannerL.pan.setValueAtTime(-1, this.audioCtx.currentTime);
                pannerR.pan.setValueAtTime(1, this.audioCtx.currentTime);
                
                oscL.connect(pannerL);
                pannerL.connect(destinationNode);
                
                oscR.connect(pannerR);
                pannerR.connect(destinationNode);
            } else {
                // Fallback to mono merging
                oscL.connect(destinationNode);
                oscR.connect(destinationNode);
            }

            oscL.start();
            oscR.start();
            return [oscL, oscR];
        }

        if (type === 'forest') {
            // Forest wind: Synthesize a slow sweeping filter over pink/white noise
            const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }

            const noiseNode = this.audioCtx.createBufferSource();
            noiseNode.buffer = noiseBuffer;
            noiseNode.loop = true;

            // Bandpass filter centered around wind frequencies
            const filter = this.audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.setValueAtTime(1.5, this.audioCtx.currentTime);

            // Modulator LFO for the rustle/breeze sweep
            const lfo = this.audioCtx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(0.08, this.audioCtx.currentTime); // Super slow cycle (12 seconds)

            const lfoGain = this.audioCtx.createGain();
            lfoGain.gain.setValueAtTime(150, this.audioCtx.currentTime); // Modulation depth

            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency); // Modulate filter cutoff frequency

            noiseNode.connect(filter);
            filter.connect(destinationNode);

            lfo.start();
            noiseNode.start();
            return [noiseNode, lfo];
        }

        return null;
    }
}

// Initialise module on window load
window.addEventListener('DOMContentLoaded', () => {
    window.focusTimer = new FocusTimer();
});

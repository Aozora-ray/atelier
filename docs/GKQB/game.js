let port;
let reader;
let writer;
const NUM_PLAYERS = 16;
let scores = []; // { o: 0, x: 0, state: 'normal' | 'answering' | 'win' | 'lose' | 'reach' }
let bgmAudio = new Audio();
let se1Audio = new Audio();
let se2Audio = new Audio();

bgmAudio.loop = true;

document.addEventListener('DOMContentLoaded', () => {
    // --- UI Elements ---
    const connectBtn = document.getElementById('connectBtn');
    const status = document.getElementById('status');
    const scoreboard = document.getElementById('scoreboard');
    
    const btnReset = document.getElementById('btnReset');
    const btnCorrect = document.getElementById('btnCorrect');
    const btnWrong = document.getElementById('btnWrong');
    const btnScoreReset = document.getElementById('btnScoreReset');

    const winCountInput = document.getElementById('winCount');
    const loseCountInput = document.getElementById('loseCount');

    const btnBgmCtrl = document.getElementById('btnBgmCtrl');

    initScores();
    renderScoreboard();

    // --- Audio Inputs ---
    document.getElementById('bgmFile').addEventListener('change', e => {
         loadAudio(e.target.files[0], bgmAudio);
         btnBgmCtrl.textContent = 'Play BGM';
    });
    document.getElementById('se1File').addEventListener('change', e => loadAudio(e.target.files[0], se1Audio));
    document.getElementById('se2File').addEventListener('change', e => loadAudio(e.target.files[0], se2Audio));

    function loadAudio(file, audioObj) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            audioObj.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
    
    // --- BGM Control ---
    btnBgmCtrl.addEventListener('click', () => {
         if (bgmAudio.paused) {
             if (bgmAudio.src) {
                 bgmAudio.play().then(() => {
                     btnBgmCtrl.textContent = 'Pause BGM';
                 }).catch(e => console.log(e));
             }
         } else {
             bgmAudio.pause();
             btnBgmCtrl.textContent = 'Play BGM';
         }
    });

    // --- Logic Controls ---
    btnScoreReset.addEventListener('click', () => {
        initScores();
        renderScoreboard();
    });

    // Update rules on change
    winCountInput.addEventListener('change', renderScoreboard);
    loseCountInput.addEventListener('change', renderScoreboard);

    // --- Connection ---
    connectBtn.addEventListener('click', async () => {
        if (port) {
             // Disconnect logic if needed, usually reload page
             location.reload(); 
             return;
        }
        try {
            port = await navigator.serial.requestPort();
            await port.open({ baudRate: 9600 });
            
            // Writer
            const writable = port.writable;
            writer = writable.getWriter();

            // Reader
            connectBtn.textContent = 'Disconnect';
            status.textContent = 'Connected';
            status.style.color = 'green';
            
            readLoop();

        } catch (err) {
            console.error(err);
            status.textContent = 'Error: ' + err.message;
        }
    });

    // --- Sending Commands ---
    // Mapping: Reset=Command 1 Type 0, Correct=Command 1 Type 1, Wrong=Command 1 Type 2
    btnReset.addEventListener('click', () => sendCommand(1, 0, 0));
    btnCorrect.addEventListener('click', () => sendCommand(1, 0, 1));
    btnWrong.addEventListener('click', () => sendCommand(1, 0, 2));

    async function sendCommand(cmd, param1, param2) {
        if (!port || !writer) return;
        const data = new Uint8Array([cmd, param1, param2]);
        try {
            await writer.write(data);
        } catch (err) {
             console.error('Send error:', err);
             status.textContent = 'Send Error';
        }
    }

    // --- Reading Loop ---
    async function readLoop() {
        if (!port || !port.readable) return;
        const reader = port.readable.getReader();
        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                if (value) {
                    processData(value);
                }
            }
        } catch (error) {
            console.error('Read error:', error);
        } finally {
            reader.releaseLock();
        }
    }

    // --- Buffer for partial packets ---
    let buffer = [];
    
    function processData(data) {
        // Assume packet format: [0xAA, PlayerIndex, Status]
        // 0xAA (170) is header
        
        // Append new data to buffer
        for (let i = 0; i < data.length; i++) {
            buffer.push(data[i]);
        }

        // Process packets
        while (buffer.length >= 3) {
             // Look for header
             // Since we don't have a specific header requirement from user, 
             // let's assume raw pairs [PlayerIndex, Status] OR [Header, PlayerIndex, Status]
             // User said: "From Microcontroller (player_index, status) is sent"
             // Let's assume it sends standard 3 byte packet with header 0x02 (Game Event) or just check valid range.
             
             // Simplest approach: Look for valid PlayerIndex (0-15) and Status (0-2)
             // But raw bytes are dangerous.
             // Implemented Protocol Assumption: [0x80, PlayerIndex, Status]
             // 0x80 = 128. PlayerIndex max 15. Status max 2.
             
             if (buffer[0] !== 0x80) {
                 // Invalid header, shift buffer
                 buffer.shift();
                 continue;
             }

             const pIdx = buffer[1];
             const status = buffer[2];

             if (pIdx >= 0 && pIdx < NUM_PLAYERS && status >= 0 && status <= 2) {
                 updateGameState(pIdx, status);
                 buffer.splice(0, 3); // Remove processed packet
             } else {
                 // Invalid data despite header, maybe coincidence
                 buffer.shift();
             }
        }
    }

    // --- Game Logic ---
    function initScores() {
        scores = [];
        for (let i = 0; i < NUM_PLAYERS; i++) {
            scores.push({ o: 0, x: 0, state: 'normal' });
        }
    }

    function updateGameState(playerIdx, newStatus) {
        // newStatus: 0=Answer (Start), 1=Correct, 2=Wrong
        
        // Reset answering state for all first (only one can answer at a time usually, but handle multi)
        // If 0 (Answering) -> Set this player to answering.
        // If 1/2 -> Update Score and reset state.

        if (newStatus === 0) {
            // Player pushed button
            scores.forEach(p => { if (p.state === 'answering') p.state = 'normal'; }); // Clear others?
            scores[playerIdx].state = 'answering';
        } else if (newStatus === 1) {
            // Correct
            scores[playerIdx].o++;
            scores[playerIdx].state = 'normal';
        } else if (newStatus === 2) {
            // Wrong
            scores[playerIdx].x++;
            scores[playerIdx].state = 'normal';
        }

        renderScoreboard();
        checkAudioLogic();
    }

    function checkAudioLogic() {
        const winLimit = parseInt(winCountInput.value) || 7;
        const loseLimit = parseInt(loseCountInput.value) || 3;
        
        let anyoneWon = false;
        let anyoneLost = false;
        let isreachAnswering = false;

        for (let i = 0; i < NUM_PLAYERS; i++) {
             const p = scores[i];
             
             // Check Win/Lose
             if (p.o >= winLimit) {
                 if (p.state !== 'win') { // Just won
                      p.state = 'win';
                      // Play Win SE
                      if(se1Audio.src) {
                          se1Audio.currentTime = 0;
                          se1Audio.play().catch(()=>{});
                      }
                      anyoneWon = true;
                 }
                 // If already won, just flag
                 // anyoneWon = true; 
             } else if (p.x >= loseLimit) {
                 if (p.state !== 'lose') { // Just lost
                      p.state = 'lose';
                      // Play Lose SE
                      if(se2Audio.src) {
                          se2Audio.currentTime = 0;
                          se2Audio.play().catch(()=>{});
                      }
                      anyoneLost = true;
                 }
                 // anyoneLost = true;
             }
             
             // Check Reach
             const isReach = (p.o === winLimit - 1) || (p.x === loseLimit - 1);
             if (isReach && p.state === 'answering') {
                 isreachAnswering = true;
             }
        }
        
        // Stop BGM if someone just Won or Lost
        if (anyoneWon || anyoneLost) {
            if (!bgmAudio.paused) {
                bgmAudio.pause();
                btnBgmCtrl.textContent = 'Play BGM';
            }
        }

        // BGM Volume Control (only if playing)
        if (!bgmAudio.paused) {
            if (isreachAnswering) {
                bgmAudio.volume = 0;
            } else {
                bgmAudio.volume = 1.0;
            }
        }
    }

    function renderScoreboard() {
        scoreboard.innerHTML = '';
        
        const winLimit = parseInt(winCountInput.value) || 7;
        const loseLimit = parseInt(loseCountInput.value) || 3;

        scores.forEach((p, i) => {
            const div = document.createElement('div');
            
            // Determine classes
            let classes = ['player-card'];
            if (p.state === 'answering') classes.push('answering');
            
            // Check Win/Lose/Reach
            if (p.o >= winLimit) {
                classes.push('winner');
            } else if (p.x >= loseLimit) {
                 classes.push('loser');
            } else if ((p.o === winLimit - 1) || (p.x === loseLimit - 1)) {
                 classes.push('reach');
            }

            div.className = classes.join(' ');
            
            div.innerHTML = `
                <div class="player-name">Player ${i+1}</div>
                <div class="player-stats">
                    <div class="stat-box stat-o"><span class="stat-label">O</span>${p.o}</div>
                    <div class="stat-box stat-x"><span class="stat-label">X</span>${p.x}</div>
                </div>
            `;
            scoreboard.appendChild(div);
        });
    }

    // --- Simulation Mode for testing without MCU ---
    document.getElementById('testMode').addEventListener('change', (e) => {
         if (e.target.checked) {
             // Mock key events
             window.addEventListener('keydown', mockKeyHandler);
         } else {
             window.removeEventListener('keydown', mockKeyHandler);
         }
    });

    function mockKeyHandler(e) {
        // 0-9 keys = Player 1-10 Answering
        // q = Correct current
        // w = Wrong current
        
        if (e.key >= '0' && e.key <= '9') {
            const idx = parseInt(e.key);
            processData([0x80, idx, 0]); // Simulate packet
        }
        
        // Find answering player
        const answeringIdx = scores.findIndex(p => p.state === 'answering');
        if (answeringIdx !== -1) {
            if (e.key === 'q') processData([0x80, answeringIdx, 1]);
            if (e.key === 'w') processData([0x80, answeringIdx, 2]);
        }
    }

});

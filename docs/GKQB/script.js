// Configuration
const CONFIG = {
    NUM_LEDS: 16,
    NUM_RANKS: 16, // 1-16
    BAUD_RATE: 9600
};

// Utilities
const Utils = {
    // Helper to convert HSL to Hex
    hslToHex: (h, s, l) => {
        l /= 100;
        const a = s * Math.min(l, 1 - l) / 100;
        const f = n => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }
};

// Serial Communication Manager
class SerialManager {
    constructor() {
        this.port = null;
        this.writer = null;
        this.isConnected = false;
        this.onStatusChange = null;
    }

    async connect() {
        if (!navigator.serial) {
            alert('Web Serial API not supported');
            return false;
        }
        
        try {
            this.port = await navigator.serial.requestPort();
            await this.port.open({ baudRate: CONFIG.BAUD_RATE });
            
            const writable = this.port.writable;
            this.writer = writable.getWriter();
            this.isConnected = true;
            
            if (this.onStatusChange) this.onStatusChange('Connected', 'green');
            return true;
        } catch (err) {
            console.error(err);
            if (this.onStatusChange) this.onStatusChange('Error: ' + err.message, 'red');
            return false;
        }
    }

    async send(data) {
        if (!this.isConnected || !this.writer) return false;
        try {
            await this.writer.write(data);
            return true;
        } catch (err) {
            console.error('Send error:', err);
            if (this.onStatusChange) this.onStatusChange('Send Error', 'red');
            return false;
        }
    }
}

// UI Manager
class UIManager {
    constructor(serialManager) {
        this.serial = serialManager;
        this.elements = {
            grid: document.getElementById('colorGrid'),
            mapGrid: document.getElementById('mappingGrid'),
            rankContainer: document.getElementById('rankSettingsContainer'),
            sendBtn: document.getElementById('sendBtn'),
            connectBtn: document.getElementById('connectBtn'),
            liveUpdate: document.getElementById('liveUpdate'),
            status: document.getElementById('status'),
            btnReset: document.getElementById('btnReset'),
            btnCorrect: document.getElementById('btnCorrect'),
            btnWrong: document.getElementById('btnWrong'),
            logicInputs: document.querySelectorAll('input[name="correctAction"], input[name="wrongAction"], #correctRepush, #wrongRepush')
        };
        
        // Bind Serial Status
        this.serial.onStatusChange = (msg, color) => {
            this.elements.status.textContent = msg;
            if (color) this.elements.status.style.color = color;
            if (msg === 'Connected') {
                this.elements.connectBtn.disabled = true;
                if (this.elements.sendBtn) this.elements.sendBtn.disabled = false;
            }
        };
    }

    init() {
        this.renderRankSettings();
        this.renderColorGrid();
        this.renderPlayerMap();
        this.attachListeners();
    }

    createRankItem(label, i) {
        let lVal = 0;
        let sVal = -1;

        if (i === 0) { // Default/Update
            lVal = 2;
            sVal = 4;
        } else if (i === 1) { // Rank 1
            lVal = 3;
            sVal = 0;
        } else {
            lVal = 0;
            sVal = -1;
        }

        const div = document.createElement('div');
        div.className = 'rank-item';
        div.innerHTML = `
            <div class="rank-label">${label}</div>
            <div class="rank-inputs">
                <div><span>L</span><input type="number" id="light_${i}" min="0" max="5" value="${lVal}"></div>
                <div><span>S</span><input type="number" id="sound_${i}" min="-1" max="4" value="${sVal}"></div>
            </div>
        `;
        return div;
    }

    renderRankSettings() {
        if (!this.elements.rankContainer) return;
        
        // Element 0 (Default/Update)
        this.elements.rankContainer.appendChild(this.createRankItem('Def/Upd', 0));

        // Elements 1-16 (Ranks)
        for (let i = 1; i <= CONFIG.NUM_RANKS; i++) {
            this.elements.rankContainer.appendChild(this.createRankItem(`Rank ${i}`, i));
        }
    }

    renderColorGrid() {
        if (!this.elements.grid) return;

        for (let i = 0; i < CONFIG.NUM_LEDS; i++) {
            const div = document.createElement('div');
            div.className = 'color-item';
            
            const label = document.createElement('div');
            label.textContent = `Btn ${i + 1}`;
            label.style.fontWeight = 'bold';
            label.style.marginBottom = '2px';
            
            const input = document.createElement('input');
            input.type = 'color';
            input.id = `led_${i}`;
            // Set initial color to rainbow spectrum
            input.value = Utils.hslToHex(i * (360 / CONFIG.NUM_LEDS), 100, 50);

            input.addEventListener('input', () => this.handleLiveUpdate());

            div.appendChild(label);
            div.appendChild(input);
            this.elements.grid.appendChild(div);
        }
    }

    renderPlayerMap() {
        if (!this.elements.mapGrid) return;
        
        for (let i = 0; i < CONFIG.NUM_LEDS; i++) {
            const div = document.createElement('div');
            div.className = 'color-item';
            
            const label = document.createElement('div');
            label.textContent = `Btn${i + 1}`;
            label.style.fontSize = '0.75rem';
            
            // input container for number
            const input = document.createElement('input');
            input.type = 'number';
            input.id = `map_${i}`;
            input.min = 0;
            input.max = 15;
            input.value = i; // Default 1:1 mapping
            input.style.width = '100%';

            input.addEventListener('change', () => this.handleLiveUpdate());

            div.appendChild(label);
            div.appendChild(input);
            this.elements.mapGrid.appendChild(div);
        }
    }

    attachListeners() {
        // Rank inputs
        if (this.elements.rankContainer) {
            const numInputs = this.elements.rankContainer.querySelectorAll('input[type="number"]');
            numInputs.forEach(input => {
                input.addEventListener('change', () => this.handleLiveUpdate());
            });
        }
        
        // Logic inputs
        this.elements.logicInputs.forEach(input => {
            input.addEventListener('change', () => this.handleLiveUpdate());
        });

        // Connection
        if (this.elements.connectBtn) {
            this.elements.connectBtn.addEventListener('click', () => this.serial.connect());
        }

        // Send Button
        if (this.elements.sendBtn) {
            this.elements.sendBtn.addEventListener('click', () => this.sendSettings());
        }

        // Judge Buttons
        if (this.elements.btnReset) this.elements.btnReset.addEventListener('click', () => this.sendCommand(1, 0, 0));
        if (this.elements.btnCorrect) this.elements.btnCorrect.addEventListener('click', () => this.sendCommand(1, 0, 1));
        if (this.elements.btnWrong) this.elements.btnWrong.addEventListener('click', () => this.sendCommand(1, 0, 2));
    }

    handleLiveUpdate() {
        if (this.elements.liveUpdate.checked && this.serial.isConnected) {
            this.sendSettings();
        }
    }

    async sendCommand(cmd, param1, param2) {
        if (!this.serial.isConnected) return;
        const data = new Uint8Array([cmd, param1, param2]);
        await this.serial.send(data);
    }

    async sendSettings() {
        if (!this.serial.isConnected) return;

        /*
        Packet Structure (103 bytes):
        [0] = 0x00 (CMD)
        [1] = Light Default
        [2..17] = Light Rank 1..16
        [18] = Sound Update
        [19..34] = Sound Rank 1..16
        [35..82] = Colors (16 * 3)
        [83] = Correct Action (0=Reset, 1=Pop)
        [84] = Correct Repush (0=No, 1=Yes)
        [85] = Wrong Action (0=Reset, 1=Pop)
        [86] = Wrong Repush (0=No, 1=Yes)
        [87..102] = Player Map (16 bytes)
        */

        const data = new Uint8Array(103);
        data[0] = 0; // Command Header

        // 1. Light Patterns (0-16) -> indices 1..17
        for(let i=0; i<=16; i++) {
            const el = document.getElementById(`light_${i}`);
            const val = el ? (parseInt(el.value) || 0) : 0;
            data[1 + i] = val; 
        }

        // 2. Sound Patterns (0-16) -> indices 18..34
        for(let i=0; i<=16; i++) {
             const el = document.getElementById(`sound_${i}`);
             const val = el ? (parseInt(el.value) || 0) : 0;
             data[18 + i] = val;
        }

        // 3. Colors -> indices 35..82
        let offset = 35;
        for (let i = 0; i < CONFIG.NUM_LEDS; i++) {
            const el = document.getElementById(`led_${i}`);
            if (el) {
                const hex = el.value;
                const r = parseInt(hex.substring(1, 3), 16);
                const g = parseInt(hex.substring(3, 5), 16);
                const b = parseInt(hex.substring(5, 7), 16);
                data[offset++] = r;
                data[offset++] = g;
                data[offset++] = b;
            } else {
                offset += 3;
            }
        }

        // 4. Logic Settings
        // Correct Action
        const correctActionEl = document.querySelector('input[name="correctAction"]:checked');
        data[83] = correctActionEl ? parseInt(correctActionEl.value) : 0;
        
        // Correct Repush
        const correctRepushEl = document.getElementById('correctRepush');
        data[84] = (correctRepushEl && correctRepushEl.checked) ? 1 : 0;

        // Wrong Action
        const wrongActionEl = document.querySelector('input[name="wrongAction"]:checked');
        data[85] = wrongActionEl ? parseInt(wrongActionEl.value) : 0;

        // Wrong Repush
        const wrongRepushEl = document.getElementById('wrongRepush');
        data[86] = (wrongRepushEl && wrongRepushEl.checked) ? 1 : 0;

        // 5. Player Map -> indices 87..102
        for(let i=0; i<CONFIG.NUM_LEDS; i++) {
            const el = document.getElementById(`map_${i}`);
            if (el) {
                data[87 + i] = parseInt(el.value) || 0;
            } else {
                data[87 + i] = i; // Default
            }
        }

        await this.serial.send(data);
        console.log('Settings sent:', data);
    }
}

// Main Entry Point
document.addEventListener('DOMContentLoaded', () => {
    const serial = new SerialManager();
    const ui = new UIManager(serial);
    ui.init();
});

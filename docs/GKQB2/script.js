// --- ユーティリティ ---
// HSLベースで 16個の綺麗なグラデーション(Hex)を生成
function generateGradientHex(index, total) {
    const h = (index / total) * 360;
    const s = 80;
    const l = 65;
    const l_pct = l / 100;
    const a = (s * Math.min(l_pct, 1 - l_pct)) / 100;
    const f = n => {
        const k = (n + h / 30) % 12;
        const color = l_pct - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

// --- 発光パターンテーブル (main.c 仕様) ---
const LIGHT_PATTERNS = [
    { id: 0,  name: "0 (0x0): 黒 (消灯)", val: 0 },
    { id: 1,  name: "1 (0x1): 黒 - 色 (反転点滅)", val: 1 },
    { id: 2,  name: "2 (0x2): 黒 - 反転色 (点滅)", val: 2 },
    { id: 3,  name: "3 (0x3): 黒 - 白 (高速点滅)", val: 3 },
    { id: 4,  name: "4 (0x4): 色 (常時点灯)", val: 4 },
    { id: 5,  name: "5 (0x5): 色 - 黒 (反転点滅)", val: 5 },
    { id: 6,  name: "6 (0x6): 色 - 白 (点滅)", val: 6 },
    { id: 7,  name: "7 (0x7): 色 - 反転色 (高速点滅)", val: 7 },
    { id: 8,  name: "8 (0x8): 反転色 (常時点灯)", val: 8 },
    { id: 9,  name: "9 (0x9): 反転色 - 白 (反転点滅)", val: 9 },
    { id: 10, name: "10 (0xA): 反転色 - 黒 (点滅)", val: 10 },
    { id: 11, name: "11 (0xB): 反転色 - 色 (高速点滅)", val: 11 },
    { id: 12, name: "12 (0xC): 白 (常時点灯)", val: 12 },
    { id: 13, name: "13 (0xD): 白 - 反転色 (反転点滅)", val: 13 },
    { id: 14, name: "14 (0xE): 白 - 色 (点滅)", val: 14 },
    { id: 15, name: "15 (0xF): 白 - 黒 (高速点滅)", val: 15 }
];

// --- メロディテーブル (main.c と完全同一データ) ---
const MELODIES = [
    { id: 0,  name: "0: 無音", tones: [{f: 0, d: 50}] },
    { id: 1,  name: "1: 押す1 (早稲田式1)", tones: [{f: 1490, d: 10}, {f: 1172, d: 40}] },
    { id: 2,  name: "2: 押す2 (早稲田式2)", tones: [{f: 1172, d: 40}] },
    { id: 3,  name: "3: 押す3 (早稲田式3)", tones: [{f: 1490, d: 5}, {f: 1172, d: 30}] },
    { id: 4,  name: "4: 押す4 (オリジナル1)", tones: [{f: 1318, d: 7}, {f: 1046, d: 33}] },
    { id: 5,  name: "5: 遅延", tones: [{f: 0, d: 255}, {f: 0, d: 255}] },
    { id: 6,  name: "6: 同着", tones: [{f: 1490, d: 27}, {f: 0, d: 3}, {f: 1490, d: 27}, {f: 0, d: 3}, {f: 1490, d: 30}, {f: 0, d: 60}] },
    { id: 7,  name: "7: 正解1 (早稲田式)", tones: [{f: 1490, d: 5}, {f: 1172, d: 5}, {f: 1490, d: 5}, {f: 1172, d: 5}, {f: 1490, d: 5}, {f: 1172, d: 5}, {f: 1490, d: 5}, {f: 1172, d: 40}] },
    { id: 8,  name: "8: 正解2 (オリジナル1)", tones: [{f: 1318, d: 10}, {f: 1046, d: 10}, {f: 1318, d: 10}, {f: 1046, d: 40}] },
    { id: 9,  name: "9: 誤答1 (早稲田式)", tones: [{f: 243, d: 10}, {f: 0, d: 10}, {f: 243, d: 40}] },
    { id: 10, name: "10 (0xA): 誤答2 (オリジナル1)", tones: [{f: 165, d: 7}, {f: 0, d: 3}, {f: 165, d: 40}] },
    { id: 11, name: "11 (0xB): 起動1 (プリセット1)", tones: [{f: 1244, d: 40}, {f: 622, d: 10}, {f: 932, d: 30}, {f: 830, d: 40}, {f: 0, d: 17}, {f: 1244, d: 30}, {f: 932, d: 40}] },
    { id: 12, name: "12 (0xC): 起動2 (プリセット2)", tones: [{f: 1000, d: 25}, {f: 1319, d: 50}, {f: 1480, d: 25}, {f: 1976, d: 100}] },
    { id: 13, name: "13 (0xD): 起動3 (プリセット3)", tones: [{f: 1244, d: 18}, {f: 0, d: 18}, {f: 1244, d: 9}, {f: 0, d: 9}, {f: 1244, d: 9}, {f: 0, d: 9}, {f: 1244, d: 9}, {f: 0, d: 9}, {f: 1661, d: 9}, {f: 0, d: 9}, {f: 1396, d: 9}, {f: 0, d: 9}, {f: 1244, d: 18}, {f: 0, d: 37}, {f: 1396, d: 18}, {f: 0, d: 18}, {f: 1396, d: 18}] },
    { id: 14, name: "14 (0xE): 起動4 (プリセット4)", tones: [{f: 1661, d: 25}, {f: 1245, d: 25}, {f: 831, d: 25}, {f: 932, d: 40}] },
    { id: 15, name: "15 (0xF): プリセット変更", tones: [{f: 1318, d: 7}, {f: 0, d: 3}, {f: 1318, d: 7}] }
];

let audioCtx = null;

function playMelody(soundId) {
    const melody = MELODIES.find(m => m.id === (soundId & 0x0F));
    if (!melody || !melody.tones || melody.tones.length === 0) return;

    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    let now = audioCtx.currentTime;

    melody.tones.forEach(t => {
        const durationSec = (t.d * 10) / 1000;
        if (t.f > 0) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = 'square'; // 矩形波
            osc.frequency.setValueAtTime(t.f, now);

            gain.gain.setValueAtTime(0.15, now);
            gain.gain.setValueAtTime(0.15, Math.max(now, now + durationSec - 0.005));
            gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(now);
            osc.stop(now + durationSec);
        }
        now += durationSec;
    });
}

function previewSelectedSound(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const soundId = parseInt(input.value || "0", 10) & 0x0F;
    playMelody(soundId);
}

function initSoundListModal() {
    const grid = document.getElementById('soundListGrid');
    if (!grid) return;
    grid.innerHTML = '';

    MELODIES.forEach(m => {
        const card = document.createElement('div');
        card.className = 'sound-item-card';
        card.innerHTML = `
            <div>
                <strong style="font-size: 13px; color: var(--text-color);">${m.name}</strong>
            </div>
            <button class="btn primary btn-sm" onclick="playMelody(${m.id})">▶️ 試聴</button>
        `;
        grid.appendChild(card);
    });
}

function initLightListModal() {
    const grid = document.getElementById('lightListGrid');
    if (!grid) return;
    grid.innerHTML = '';

    LIGHT_PATTERNS.forEach(p => {
        const card = document.createElement('div');
        card.className = 'sound-item-card';
        card.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <div class="light-sample-box" id="lightSampleBox${p.id}"></div>
                <strong style="font-size: 13px; color: var(--text-color);">${p.name}</strong>
            </div>
        `;
        grid.appendChild(card);
    });
}

// main.c のカラーテーブル (RGB)
const MAIN_C_COLORS = [
    "#f199b4", "#59ceba", "#f69b97", "#4eccd6",
    "#f2a07c", "#5ec6ec", "#e6aa67", "#7cbefa",
    "#d3b460", "#9cb4fe", "#b8bf69", "#b9aaf8",
    "#99c77f", "#d2a2e8", "#77cd9c", "#e59cd0"
];

// デフォルトテンプレートの定義 (16ボタン仕様)
const DEFAULT_TEMPLATES = {
    "シングルチャンス": {
        correctAction: "clear",
        wrongAction: "clear",
        sounds: {
            correct: "7",
            wrong: "9",
            pass: "2",
            delay: "5",
            simul: "6",
            reset: "0",
            ranks: ["1", ...Array(15).fill("0")] // 1着: 1, 2〜16着: 0
        },
        lights: {
            default: "4",
            lock: "0",
            delay: "12",
            ranks: ["15", ...Array(15).fill("12")]
        },
        buttons: Array.from({length: 16}, (_, i) => ({
            color: generateGradientHex(i, 16),
            delay: "0",
            map: (i + 1).toString(),
            lock: false
        }))
    },
    "エンドレスチャンス": {
        correctAction: "clear",
        wrongAction: "pop",
        sounds: {
            correct: "7",
            wrong: "9",
            pass: "2",
            delay: "5",
            simul: "6",
            reset: "0",
            ranks: ["1", ...Array(15).fill("0")]
        },
        lights: {
            default: "4",
            lock: "0",
            delay: "12",
            ranks: ["15", ...Array(15).fill("12")]
        },
        buttons: Array.from({length: 16}, (_, i) => ({
            color: generateGradientHex(i, 16),
            delay: "0",
            map: (i + 1).toString(),
            lock: false
        }))
    }
};

const TOTAL_BUTTONS = 16;
let lastClickedCard = null;

// --- Web Serial API / 通信管理 ---
let port = null;
let writer = null;
let isConnected = false;

// USB 通信プロトコル用パケット生成 (0xAA 0x55 | CMD | LEN | PAYLOAD | CHECKSUM)
function buildPacket(cmd, payload = []) {
    const len = payload.length;
    const packet = new Uint8Array(5 + len);

    packet[0] = 0xAA; // HEADER_0
    packet[1] = 0x55; // HEADER_1
    packet[2] = cmd & 0xFF;
    packet[3] = len & 0xFF;

    for (let i = 0; i < len; i++) {
        packet[4 + i] = payload[i] & 0xFF;
    }

    // 8-bit Checksum (0 ~ 4+len-1 の加算和)
    let sum = 0;
    for (let i = 0; i < 4 + len; i++) {
        sum = (sum + packet[i]) & 0xFF;
    }
    packet[4 + len] = sum;

    return packet;
}

// マイコンへのパケット送信関数
async function sendPacket(cmd, payload = []) {
    const packet = buildPacket(cmd, payload);

    if (writer && isConnected) {
        try {
            await writer.write(packet);
            console.log(`Sent packet CMD ${cmd}, len ${payload.length}`, packet);
        } catch (err) {
            console.error("USB Transmit Error:", err);
            showToast("送信エラーが発生しました", true);
        }
    } else {
        console.log(`[Offline Simulation] Packet CMD ${cmd}:`, packet);
    }
}

function getActionModeValue(actionStr) {
    switch (actionStr) {
        case 'none': return 0;         // 0 (0x0)
        case 'pop': return 1;          // POP (0x1)
        case 'clear': return 2;        // CLEAR / PUSH (0x2)
        case 'reset': return 2;        // 互換性
        case 'repush': return 3;       // POP | PUSH (0x3)
        case 'pop+rock': return 5;     // POP | ROCK (0x5)
        case 'clear+rock': return 6;   // CLEAR | ROCK (0x6)
        default: return 2;
    }
}

// 114 バイトの全設定更新ペイロード (CMD 3) の生成
function getSettingPayload114() {
    const payload = new Uint8Array(114);

    // 1. AFTER_O (1 byte)
    const correctVal = document.getElementById('correctAction')?.value || 'clear';
    payload[0] = getActionModeValue(correctVal);

    // 2. AFTER_X (1 byte)
    const wrongVal = document.getElementById('wrongAction')?.value || 'clear';
    payload[1] = getActionModeValue(wrongVal);

    // 3. master_enable_slash (2 bytes, uint16_t Little-Endian)
    // lock チェックボックスが ON の物理ボタンを 0 (無効化) に設定
    let masterEnable = 0xFFFF;
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const isLocked = document.getElementById(`lock${i}`)?.checked;
        if (isLocked) {
            masterEnable &= ~(1 << (i - 1));
        }
    }
    payload[2] = masterEnable & 0xFF;
    payload[3] = (masterEnable >> 8) & 0xFF;

    // 4. delay[16] (32 bytes, 16 x uint16_t Little-Endian)
    let pOffset = 4;
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const dVal = parseInt(document.getElementById(`delay${i}`)?.value || "0", 10) || 0;
        payload[pOffset++] = dVal & 0xFF;
        payload[pOffset++] = (dVal >> 8) & 0xFF;
    }

    // 5. sound_map (11 bytes: 22 エントリ x 4bit)
    // 0~15: 1~16着目
    // 16: 着順送り, 17: 遅延, 18: 同着, 19: 正解, 20: 誤答, 21: リセット
    const soundEntries = new Uint8Array(22);
    for (let i = 0; i < 16; i++) {
        soundEntries[i] = parseInt(document.getElementById(`soundRank${i+1}`)?.value || "0", 10) & 0x0F;
    }
    soundEntries[16] = parseInt(document.getElementById('soundPass')?.value || "16", 10) & 0x0F;
    soundEntries[17] = parseInt(document.getElementById('soundDelay')?.value || "5", 10) & 0x0F;
    soundEntries[18] = parseInt(document.getElementById('soundSimul')?.value || "6", 10) & 0x0F;
    soundEntries[19] = parseInt(document.getElementById('soundConnect')?.value || "19", 10) & 0x0F;
    soundEntries[20] = parseInt(document.getElementById('soundWrong')?.value || "20", 10) & 0x0F;
    soundEntries[21] = parseInt(document.getElementById('soundReset')?.value || "21", 10) & 0x0F;

    // 22エントリ (4bit x 22 = 11 bytes) をパッキング
    for (let i = 0; i < 11; i++) {
        const nibbleLow = soundEntries[i * 2] & 0x0F;
        const nibbleHigh = (i * 2 + 1 < 22) ? (soundEntries[i * 2 + 1] & 0x0F) : 0;
        payload[pOffset++] = nibbleLow | (nibbleHigh << 4);
    }

    // 6. color[16] (48 bytes: 16 x RGB[3])
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const hex = document.getElementById(`color${i}`)?.value || "#ffffff";
        const r = parseInt(hex.slice(1, 3), 16) || 0;
        const g = parseInt(hex.slice(3, 5), 16) || 0;
        const b = parseInt(hex.slice(5, 7), 16) || 0;
        payload[pOffset++] = r;
        payload[pOffset++] = g;
        payload[pOffset++] = b;
    }

    // 7. light_map (8 bytes: 4bit x 16着順)
    let lightMapLow = 0n;
    for (let i = 0; i < 16; i++) {
        const lVal = BigInt(parseInt(document.getElementById(`lightRank${i+1}`)?.value || "0", 10) & 0x0F);
        lightMapLow |= (lVal << BigInt(i * 4));
    }
    for (let b = 0; b < 8; b++) {
        payload[pOffset++] = Number((lightMapLow >> BigInt(b * 8)) & 0xFFn);
    }

    // 8. light_map_sys (2 bytes, uint16_t)
    const defLight = parseInt(document.getElementById('lightDefault')?.value || "4", 10) & 0x0F;
    const lockLight = parseInt(document.getElementById('lightLock')?.value || "0", 10) & 0x0F;
    const delayLight = parseInt(document.getElementById('lightDelay')?.value || "12", 10) & 0x0F;
    const sysLight = defLight | (lockLight << 4) | (delayLight << 8); // bit 0~3: default, bit 4~7: lock, bit 8~11: delay
    payload[pOffset++] = sysLight & 0xFF;
    payload[pOffset++] = (sysLight >> 8) & 0xFF;

    // 9. button_map (8 bytes: 4bit x 16物理ボタン)
    let btnMapVal = 0n;
    for (let i = 0; i < 16; i++) {
        const mapVal = BigInt((parseInt(document.getElementById(`map${i+1}`)?.value || `${i+1}`, 10) - 1) & 0x0F);
        btnMapVal |= (mapVal << BigInt(i * 4));
    }
    for (let b = 0; b < 8; b++) {
        payload[pOffset++] = Number((btnMapVal >> BigInt(b * 8)) & 0xFFn);
    }

    return payload;
}

// 全設定の即時マイコン送信
function sendAllSettingsToMicrocontroller() {
    const payload = getSettingPayload114();
    sendPacket(3, payload);
}

// Web Serial 接続/切断
async function toggleSerialConnection() {
    if (isConnected) {
        // 切断
        if (writer) {
            try { writer.releaseLock(); } catch(e){}
            writer = null;
        }
        if (port) {
            try { await port.close(); } catch(e){}
            port = null;
        }
        isConnected = false;
        updateConnectionUI();
        showToast("切断しました");
    } else {
        // 接続
        if (!('serial' in navigator)) {
            showToast("お使いのブラウザは Web Serial API に未対応です", true);
            return;
        }
        try {
            port = await navigator.serial.requestPort();
            await port.open({ baudRate: 115200 });
            writer = port.writable.getWriter();
            isConnected = true;
            updateConnectionUI();
            showToast("マイコンに接続しました！");

            // 接続完了時に現在の設定をマイコンへ一括送信！
            sendAllSettingsToMicrocontroller();
        } catch (err) {
            console.error("Serial Connection Failed:", err);
            showToast("接続に失敗しました", true);
        }
    }
}

function updateConnectionUI() {
    const badge = document.getElementById('statusBadge');
    const btn = document.getElementById('btnConnect');
    if (badge && btn) {
        if (isConnected) {
            badge.textContent = "Connected";
            badge.classList.add('connected');
            btn.textContent = "切断";
            btn.className = "btn danger";
        } else {
            badge.textContent = "Disconnected";
            badge.classList.remove('connected');
            btn.textContent = "接続";
            btn.className = "btn warning";
        }
    }
}

// --- DOM 初期化とイベント連動 ---
document.addEventListener('DOMContentLoaded', () => {
    initModals();
    initButtonsGrid();
    initSoundListModal();
    initLightListModal();

    // 接続ボタン
    document.getElementById('btnConnect')?.addEventListener('click', toggleSerialConnection);

    // 正解・誤答・リセット操作ボタン
    document.getElementById('btnCorrect')?.addEventListener('click', () => {
        sendPacket(0); // CMD 0: 正解
    });
    document.getElementById('btnWrong')?.addEventListener('click', () => {
        sendPacket(1); // CMD 1: 誤答
    });
    document.getElementById('btnReset')?.addEventListener('click', () => {
        currentArrivals = [];
        updateLighting();
        sendPacket(2); // CMD 2: リセット
    });

    // モード・設定変更時に自動的に設定をマイコンへ自動同期送信
    ['correctAction', 'wrongAction', 'soundConnect', 'soundWrong', 'soundPass', 'soundDelay', 'soundSimul', 'soundReset', 'lightDefault', 'lightLock', 'lightDelay'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => {
            sendAllSettingsToMicrocontroller();
        });
    });

    // モーダルが閉じた時にも全設定を同期
    ['soundModal', 'lightModal'].forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
            const observer = new MutationObserver(() => {
                if (modal.style.display === 'none') {
                    sendAllSettingsToMicrocontroller();
                }
            });
            observer.observe(modal, { attributes: true, attributeFilter: ['style'] });
        }
    });

    // カードの選択・ドラッグ連動
    document.addEventListener('click', (e) => {
        const card = e.target.closest('.rank-card') || e.target.closest('.button-card');
        if (card && !['INPUT', 'SELECT', 'LABEL', 'BUTTON'].includes(e.target.tagName)) {
            let typeClass = '';
            if (card.classList.contains('sound-card')) typeClass = 'sound-card';
            else if (card.classList.contains('light-card')) typeClass = 'light-card';
            else if (card.classList.contains('button-card')) typeClass = 'button-card';

            if (!typeClass) return;

            const allCards = Array.from(document.querySelectorAll('.' + typeClass));
            
            if (e.shiftKey && lastClickedCard && lastClickedCard.classList.contains(typeClass)) {
                const start = allCards.indexOf(card);
                const end = allCards.indexOf(lastClickedCard);
                const min = Math.min(start, end);
                const max = Math.max(start, end);
                
                const targetSelect = !card.classList.contains('selected');
                for (let i = min; i <= max; i++) {
                    if (targetSelect) {
                        allCards[i].classList.add('selected');
                    } else {
                        allCards[i].classList.remove('selected');
                    }
                }
            } else {
                card.classList.toggle('selected');
            }
            
            lastClickedCard = card;
        }
    });

    // 選択されたアイテムの数値を一括変更 (リアルタイム同期 & 送信)
    document.addEventListener('input', (e) => {
        if (e.target.classList.contains('rank-input')) {
            const card = e.target.closest('.rank-card');
            if (card && card.classList.contains('selected')) {
                const typeClass = card.classList.contains('sound-card') ? 'sound-card' : 'light-card';
                const newVal = e.target.value;
                document.querySelectorAll('.' + typeClass + '.selected').forEach(c => {
                    if (c !== card) {
                        const input = c.querySelector('.rank-input');
                        if (input) input.value = newVal;
                    }
                });
            }
        }
        
        if (e.target.classList.contains('sync-input') && (e.target.type === 'color' || e.target.type === 'number' || e.target.type === 'text')) {
            const card = e.target.closest('.button-card');
            if (card && card.classList.contains('selected')) {
                const inputTypeClass = e.target.classList.contains('color-input') ? 'color-input' : 'number-input';
                const inputIndex = Array.from(card.querySelectorAll('.' + inputTypeClass)).indexOf(e.target);
                const newVal = e.target.value;
                
                document.querySelectorAll('.button-card.selected').forEach(c => {
                    if (c !== card) {
                        const input = c.querySelectorAll('.' + inputTypeClass)[inputIndex];
                        if (input) {
                            input.value = newVal;
                        }
                    }
                });
            }
        }
    });

    document.addEventListener('change', (e) => {
        if (e.target.classList.contains('sync-input')) {
            if (e.target.type === 'checkbox') {
                const card = e.target.closest('.button-card');
                if (card && card.classList.contains('selected')) {
                    const inputIndex = Array.from(card.querySelectorAll('.checkbox-input')).indexOf(e.target);
                    const newVal = e.target.checked;
                    
                    document.querySelectorAll('.button-card.selected').forEach(c => {
                        if (c !== card) {
                            const input = c.querySelectorAll('.checkbox-input')[inputIndex];
                            if (input) {
                                input.checked = newVal;
                                const syncedId = input.id.replace('lock', '');
                                updateLockMask(syncedId);
                            }
                        }
                    });
                }
                const targetId = e.target.id.replace('lock', '');
                updateLockMask(targetId);
            }

            // ボタン設定変更時にもマイコンへ自動送信
            sendAllSettingsToMicrocontroller();
        }
    });

    // --- Whip Drag & Drop for Mapping ---
    let isDraggingWhip = false;
    let whipSourceId = null;
    let whipStartX = 0;
    let whipStartY = 0;

    document.addEventListener('mousedown', (e) => {
        if (e.target.closest('.drag-handle')) {
            const handle = e.target.closest('.drag-handle');
            isDraggingWhip = true;
            whipSourceId = handle.dataset.id;
            
            const rect = handle.getBoundingClientRect();
            whipStartX = rect.left + rect.width / 2;
            whipStartY = rect.top + rect.height / 2;

            const overlay = document.getElementById('whipOverlay');
            if (overlay) {
                overlay.style.display = 'block';
                updateWhipPath(whipStartX, whipStartY);
            }
            e.preventDefault();
        }
    });

    document.addEventListener('mousemove', (e) => {
        if (isDraggingWhip) {
            updateWhipPath(e.clientX, e.clientY);
            
            document.querySelectorAll('.button-card').forEach(c => c.classList.remove('drag-target'));
            
            const elements = Array.from(document.elementsFromPoint(e.clientX, e.clientY));
            const targetCard = elements.find(el => el.classList && el.classList.contains('button-card'));
            
            if (targetCard) {
                const targetId = targetCard.id.replace('card', '');
                if (targetId !== whipSourceId) {
                    targetCard.classList.add('drag-target');
                }
            }
        }
    });

    document.addEventListener('mouseup', (e) => {
        if (isDraggingWhip) {
            isDraggingWhip = false;
            const overlay = document.getElementById('whipOverlay');
            if (overlay) overlay.style.display = 'none';
            
            const elements = Array.from(document.elementsFromPoint(e.clientX, e.clientY));
            const targetCard = elements.find(el => el.classList && el.classList.contains('button-card'));
            
            if (targetCard) {
                const targetId = targetCard.id.replace('card', '');
                if (targetId !== whipSourceId) {
                    const mapInput = document.getElementById(`map${whipSourceId}`);
                    if (mapInput) {
                        mapInput.value = targetId;
                        mapInput.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                }
            }
            
            document.querySelectorAll('.button-card').forEach(c => c.classList.remove('drag-target'));
        }
    });

    function updateWhipPath(endX, endY) {
        const path = document.getElementById('whipPath');
        if (!path) return;
        const dx = endX - whipStartX;
        
        const ctrl1X = whipStartX + dx / 2;
        const ctrl1Y = whipStartY;
        const ctrl2X = endX - dx / 2;
        const ctrl2Y = endY;
        
        path.setAttribute('d', `M ${whipStartX} ${whipStartY} C ${ctrl1X} ${ctrl1Y}, ${ctrl2X} ${ctrl2Y}, ${endX} ${endY}`);
    }

    updateTemplateSelect();
});

function updateTemplateSelect() {
    const select = document.getElementById('templateSelect');
    if (!select) return;
    
    select.innerHTML = '';
    let templates = JSON.parse(localStorage.getItem('quizTemplates') || '{}');
    
    const userKeys = Object.keys(templates);
    const defaultKeys = Object.keys(DEFAULT_TEMPLATES);

    const userGroup = document.createElement('optgroup');
    userGroup.label = "ユーザーテンプレート";
    if (userKeys.length === 0) {
        const opt = document.createElement('option');
        opt.value = "";
        opt.text = "なし";
        opt.disabled = true;
        userGroup.appendChild(opt);
    } else {
        userKeys.forEach(name => {
            const opt = document.createElement('option');
            opt.value = name;
            opt.text = name;
            userGroup.appendChild(opt);
        });
    }
    select.appendChild(userGroup);

    const defaultGroup = document.createElement('optgroup');
    defaultGroup.label = "デフォルトテンプレート";
    defaultKeys.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.text = name;
        defaultGroup.appendChild(opt);
    });
    select.appendChild(defaultGroup);
    
    const last = localStorage.getItem('quizLastTemplate');
    if (last && (userKeys.includes(last) || defaultKeys.includes(last))) {
        select.value = last;
        loadTemplate(last, true);
    } else {
        select.value = defaultKeys[0];
        loadTemplate(defaultKeys[0], true);
    }
}

function initModals() {
    const soundGrid = document.getElementById('soundGrid');
    if (soundGrid) {
        soundGrid.innerHTML = '';
        for (let i = 1; i <= TOTAL_BUTTONS; i++) {
            const card = document.createElement('div');
            card.className = 'rank-card sound-card';
            card.innerHTML = `
                <span class="rank-label">${i}着</span>
                <input type="number" id="soundRank${i}" class="rank-input" min="0" max="15" value="0">
                <button class="btn secondary btn-sm" style="margin-top: 4px; padding: 2px 4px; font-size: 10px;" onclick="previewSelectedSound('soundRank${i}')">▶️</button>
            `;
            soundGrid.appendChild(card);
        }
    }

    const lightGrid = document.getElementById('lightGrid');
    if (lightGrid) {
        lightGrid.innerHTML = '';
        for (let i = 1; i <= TOTAL_BUTTONS; i++) {
            const card = document.createElement('div');
            card.className = 'rank-card light-card';
            card.innerHTML = `<span class="rank-label">${i}着</span> <input type="number" id="lightRank${i}" class="rank-input" min="0" max="15" value="0">`;
            lightGrid.appendChild(card);
        }
    }
}

function selectAll(className, isSelect) {
    document.querySelectorAll('.' + className).forEach(card => {
        if (isSelect) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
}

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

function closeModalOutside(event, id) {
    if (event.target.id === id) {
        closeModal(id);
    }
}

function initButtonsGrid() {
    const grid = document.getElementById('buttonsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const card = document.createElement('div');
        card.className = 'button-card';
        card.id = `card${i}`;
        card.innerHTML = `
            <div class="rank-bg-text" id="rankBg${i}">-</div>
            <div class="lock-mask" id="lockMask${i}" aria-hidden="true">🔒</div>
            <div class="card-header">
                <span class="btn-num">#${i}</span>
            </div>
            <div class="settings-group" style="position: relative; z-index: 2; margin-top: auto; display: flex; flex-direction: column; gap: 6px; height: 50%; justify-content: flex-end;">
                <div class="card-row">
                    <label>色:</label>
                    <input type="color" id="color${i}" value="${generateGradientHex(i - 1, TOTAL_BUTTONS)}" class="sync-input color-input">
                </div>
                <div class="card-row">
                    <label>delay:</label>
                    <input type="number" id="delay${i}" value="0" min="0" class="sync-input number-input">
                </div>
                <div class="card-row map-group">
                    <label>写像:</label>
                    <div class="map-controls">
                        <span class="drag-handle" data-id="${i}" title="ドラッグ＆ドロップで他のカードに写像">🔗</span>
                        <input type="text" id="map${i}" value="${i}" readonly class="sync-input number-input readonly-map">
                    </div>
                </div>
                <div class="card-row">
                    <label class="lock-toggle">
                        <input type="checkbox" id="lock${i}" class="sync-input checkbox-input">
                        rock
                    </label>
                </div>
            </div>
        `;
        grid.appendChild(card);
    }

    syncAllLockMasks();
}

function updateLockMask(id) {
    const lockInput = document.getElementById(`lock${id}`);
    const lockMask = document.getElementById(`lockMask${id}`);
    if (!lockInput || !lockMask) return;

    lockMask.classList.toggle('active', lockInput.checked);
}

function syncAllLockMasks() {
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        updateLockMask(i);
    }
}

function getFormData() {
    const data = {
        correctAction: document.getElementById('correctAction').value,
        wrongAction: document.getElementById('wrongAction').value,
        sounds: {
            correct: document.getElementById('soundConnect').value,
            wrong: document.getElementById('soundWrong').value,
            pass: document.getElementById('soundPass').value,
            delay: document.getElementById('soundDelay')?.value || "5",
            simul: document.getElementById('soundSimul')?.value || "6",
            reset: document.getElementById('soundReset')?.value || "21",
            ranks: []
        },
        lights: {
            default: document.getElementById('lightDefault').value,
            lock: document.getElementById('lightLock')?.value || "0",
            delay: document.getElementById('lightDelay').value,
            ranks: []
        },
        buttons: []
    };

    for(let i = 1; i <= TOTAL_BUTTONS; i++) {
        data.sounds.ranks.push(document.getElementById(`soundRank${i}`).value || "0");
        data.lights.ranks.push(document.getElementById(`lightRank${i}`).value || "0");
        
        data.buttons.push({
            color: document.getElementById(`color${i}`).value,
            delay: document.getElementById(`delay${i}`).value,
            map: document.getElementById(`map${i}`).value,
            lock: document.getElementById(`lock${i}`).checked
        });
    }
    return data;
}

function saveNewTemplate() {
    const name = prompt("保存するテンプレート名を入力してください:");
    if (!name) return;

    if (DEFAULT_TEMPLATES[name]) {
        showToast('デフォルトテンプレートと同名は使用できません。', true);
        return;
    }

    const data = getFormData();
    let templates = JSON.parse(localStorage.getItem('quizTemplates') || '{}');
    templates[name] = data;
    
    localStorage.setItem('quizTemplates', JSON.stringify(templates));
    localStorage.setItem('quizLastTemplate', name);
    showToast(`テンプレート「${name}」を保存しました。`);
    updateTemplateSelect();
}

function loadSelectedTemplate() {
    const select = document.getElementById('templateSelect');
    if (!select || !select.value) return;
    const name = select.value;
    
    showConfirm(`テンプレート「${name}」を<br>読み込みますか？`, () => {
        loadTemplate(name);
    });
}

function loadTemplate(name, silent = false) {
    let templates = JSON.parse(localStorage.getItem('quizTemplates') || '{}');
    const data = templates[name] || DEFAULT_TEMPLATES[name];
    
    if (!data) {
        if (!silent) showToast('テンプレートが見つかりません。', true);
        return;
    }

    try {
        if (data.correctAction) document.getElementById('correctAction').value = data.correctAction;
        if (data.wrongAction) document.getElementById('wrongAction').value = data.wrongAction;

        if (data.sounds) {
            document.getElementById('soundConnect').value = data.sounds.correct || "7";
            document.getElementById('soundWrong').value = data.sounds.wrong || "9";
            document.getElementById('soundPass').value = data.sounds.pass || "2";
            if (document.getElementById('soundDelay')) document.getElementById('soundDelay').value = data.sounds.delay || "5";
            if (document.getElementById('soundSimul')) document.getElementById('soundSimul').value = data.sounds.simul || "6";
            if (document.getElementById('soundReset')) document.getElementById('soundReset').value = data.sounds.reset || "21";
            for(let i = 0; i < TOTAL_BUTTONS && i < data.sounds.ranks.length; i++) {
                const el = document.getElementById(`soundRank${i+1}`);
                if (el) el.value = data.sounds.ranks[i];
            }
        }

        if (data.lights) {
            document.getElementById('lightDefault').value = data.lights.default || "4";
            if (document.getElementById('lightLock')) document.getElementById('lightLock').value = data.lights.lock || "0";
            document.getElementById('lightDelay').value = data.lights.delay || "12";
            for(let i = 0; i < TOTAL_BUTTONS && i < data.lights.ranks.length; i++) {
                const el = document.getElementById(`lightRank${i+1}`);
                if (el) el.value = data.lights.ranks[i];
            }
        }

        if (data.buttons) {
            for(let i = 0; i < TOTAL_BUTTONS && i < data.buttons.length; i++) {
                const b = data.buttons[i];
                const id = i + 1;
                const colorEl = document.getElementById(`color${id}`);
                if (colorEl) {
                    colorEl.value = b.color || "#ffffff";
                    document.getElementById(`delay${id}`).value = b.delay || "0";
                    document.getElementById(`map${id}`).value = b.map || id;
                    document.getElementById(`lock${id}`).checked = !!b.lock;
                    updateLockMask(id);
                }
            }
        }

        localStorage.setItem('quizLastTemplate', name);
        if (!silent) {
            showToast(`テンプレート「${name}」を読み込みました。`);
        }
        sendAllSettingsToMicrocontroller();
    } catch (e) {
        console.error("テンプレート読込エラー", e);
        if (!silent) showToast('テンプレートの読込に失敗しました。', true);
    }
}

function deleteSelectedTemplate() {
    const select = document.getElementById('templateSelect');
    if (!select || !select.value) return;
    const name = select.value;

    if (DEFAULT_TEMPLATES[name]) {
        showToast('デフォルトテンプレートは削除できません。', true);
        return;
    }

    showConfirm(`テンプレート「${name}」を<br>削除してもよろしいですか？`, () => {
        let templates = JSON.parse(localStorage.getItem('quizTemplates') || '{}');
        delete templates[name];
        localStorage.setItem('quizTemplates', JSON.stringify(templates));
        
        if (localStorage.getItem('quizLastTemplate') === name) {
            localStorage.removeItem('quizLastTemplate');
        }
        
        updateTemplateSelect();
        showToast(`テンプレート「${name}」を削除しました。`);
    });
}

function savePreset(num) {
    showToast(`マイコンの設定変更により自動保存されました`);
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.innerHTML = message;
    toast.style.backgroundColor = isError ? 'var(--danger)' : 'var(--success)';
    
    toast.classList.remove('show');
    
    setTimeout(() => {
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }, 10);
}

let currentConfirmCallback = null;

function showConfirm(message, callback) {
    const overlay = document.getElementById('confirmOverlay');
    const msgEl = document.getElementById('confirmMessage');
    
    msgEl.innerHTML = message;
    currentConfirmCallback = callback;
    overlay.style.display = 'flex';
}

function closeConfirm() {
    const overlay = document.getElementById('confirmOverlay');
    overlay.style.display = 'none';
    currentConfirmCallback = null;
}

function sendTestMessage() {
    const input = document.getElementById('testInput');
    if (!input) return;
    
    const text = input.value.trim();
    let numberArray = [];
    
    if (text) {
        numberArray = text.split(/\s+/).map(str => Number(str));
        if (numberArray.some(isNaN)) {
            showToast('無効な数値が含まれています。', true);
            return;
        }
    }
    
    receiveTestData(numberArray);
    closeModal('testModal');
    input.value = '';
    if (numberArray.length === 0) {
        showToast('リセット信号を送信しました');
    } else {
        showToast(`テストデータを送信しました: [${numberArray.join(', ')}]`);
    }
}

// --- Lighting Simulation ---
let currentArrivals = [];
let blinkState = false;

setInterval(() => {
    blinkState = !blinkState;
    updateLighting();
}, 200);

function getLightColorCodeStr(code, c1Hex = "#ef4444", c2Hex = "#00ffff") {
    switch (code & 3) {
        case 0: return "#121212";                  // 黒 (消灯)
        case 1: return c1Hex;                      // 色1 (赤)
        case 2: return c2Hex;                      // 色2 (反対色: シアン)
        case 3: return "rgba(255, 255, 255, 0.9)"; // 白
    }
}

function updateLighting() {
    const c1Color = "#ef4444"; // 色1 (赤)
    const c2Color = "#00ffff"; // 色2 (反対色: シアン)

    // 1. 光り方サンプルモーダル内の全サンプルボックスを「左半分＝初期色、右半分＝XOR色」の50%/50%分割グラデーション表示
    LIGHT_PATTERNS.forEach(p => {
        const box = document.getElementById(`lightSampleBox${p.id}`);
        if (box) {
            const baseLight = (p.val >> 2) & 0x03;
            const blinkMask = p.val & 0x03;
            const xorLight = baseLight ^ blinkMask;

            const cNormal = getLightColorCodeStr(baseLight, c1Color, c2Color);
            const cXor = getLightColorCodeStr(xorLight, c1Color, c2Color);

            box.style.background = `linear-gradient(90deg, ${cNormal} 0%, ${cNormal} 50%, ${cXor} 50%, ${cXor} 100%)`;
        }
    });

    // 2. 光り方選択モーダル内の 1〜16着順カードおよび上部システムの背景を「左50%: 初期色, 右50%: XOR色」でリアルタイム更新
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const lightInput = document.getElementById(`lightRank${i}`);
        const card = lightInput?.closest('.light-card');
        if (card) {
            const modeVal = parseInt(lightInput.value || "0", 10) & 0x0F;
            const baseLight = (modeVal >> 2) & 0x03;
            const blinkMask = modeVal & 0x03;
            const xorLight = baseLight ^ blinkMask;

            const cNormal = getLightColorCodeStr(baseLight, c1Color, c2Color);
            const cXor = getLightColorCodeStr(xorLight, c1Color, c2Color);

            card.style.background = `linear-gradient(90deg, ${cNormal} 0%, ${cNormal} 50%, ${cXor} 50%, ${cXor} 100%)`;
        }
    }

    [
        { id: 'lightDefault', sample: 'sysSampleDefault' },
        { id: 'lightLock', sample: 'sysSampleLock' },
        { id: 'lightDelay', sample: 'sysSampleDelay' }
    ].forEach(item => {
        const input = document.getElementById(item.id);
        const box = document.getElementById(item.sample);
        if (input && box) {
            const modeVal = parseInt(input.value || "0", 10) & 0x0F;
            const baseLight = (modeVal >> 2) & 0x03;
            const blinkMask = modeVal & 0x03;
            const xorLight = baseLight ^ blinkMask;

            const cNormal = getLightColorCodeStr(baseLight, c1Color, c2Color);
            const cXor = getLightColorCodeStr(xorLight, c1Color, c2Color);

            box.style.background = `linear-gradient(90deg, ${cNormal} 0%, ${cNormal} 50%, ${cXor} 50%, ${cXor} 100%)`;
        }
    });

    const defaultMode = parseInt(document.getElementById('lightDefault')?.value || "4", 10);
    
    const rankModes = [];
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        rankModes[i] = parseInt(document.getElementById(`lightRank${i}`)?.value || "0", 10);
    }
    
    for (let i = 1; i <= TOTAL_BUTTONS; i++) {
        const card = document.getElementById(`card${i}`);
        if (!card) continue;
        
        let rank = currentArrivals.indexOf(i) + 1;
        let mode = defaultMode;
        
        const rankBg = document.getElementById(`rankBg${i}`);
        
        if (rank > 0 && rank <= TOTAL_BUTTONS) {
            mode = rankModes[rank];
            if (rankBg) {
                rankBg.textContent = rank;
                rankBg.classList.add('active');
            }
        } else {
            if (rankBg) {
                rankBg.textContent = '-';
                rankBg.classList.remove('active');
            }
        }
        
        const colorInput = document.getElementById(`color${i}`);
        const hex = colorInput ? colorInput.value : "#ffffff";
        
        // 色1: 指定カラー、色2: 反対色 (#00ffff または反転補色)
        const r = parseInt(hex.slice(1, 3), 16) || 0;
        const g = parseInt(hex.slice(3, 5), 16) || 0;
        const b = parseInt(hex.slice(5, 7), 16) || 0;
        const invHex = `#${(255 - r).toString(16).padStart(2, '0')}${(255 - g).toString(16).padStart(2, '0')}${(255 - b).toString(16).padStart(2, '0')}`;

        const wCol = "rgba(255, 255, 255, 0.25)";
        const c1Col = hex + "60";
        const c2Col = invHex + "60";
        
        let bgColor = "";
        
        const baseLight = (mode >> 2) & 0x03;
        const blinkMask = mode & 0x03;

        let curLight = baseLight;
        if (blinkState && blinkMask > 0) {
            curLight ^= blinkMask;
        }

        switch (curLight) {
            case 0: bgColor = ""; break;        // 0: 消灯
            case 1: bgColor = c1Col; break;     // 1: 色1
            case 2: bgColor = c2Col; break;     // 2: 色2 (補色・反対色)
            case 3: bgColor = wCol; break;      // 3: 白
        }
        
        card.style.backgroundColor = bgColor;
    }
}

function receiveTestData(dataArray) {
    console.log("Received Test Data Array:", dataArray);
    currentArrivals = dataArray;
    updateLighting();
}

document.getElementById('confirmOkBtn')?.addEventListener('click', () => {
    if (currentConfirmCallback) {
        currentConfirmCallback();
    }
    closeConfirm();
});
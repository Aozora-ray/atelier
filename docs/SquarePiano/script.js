// オーディオコンテキストの準備
let audioCtx;
const activeOscillators = {}; // 押されているキーのオシレーターを管理（Key: code）
let masterGain;

// 基準周波数（Hz）
const BASE_START_FREQ = 220; 
let frequencyOffset = 0; // < > で変更するオフセット

// キー配列の定義（ユーザー指定の順序）
const keyLayout = [
    "1234567890-^¥",
    "qwertyuiop@[",
    "asdfghjkl;:]",
    "zxcvbnm,./_"
];

// 全てのキーを1つの文字列にしてインデックス検索しやすくする
const allKeys = keyLayout.join("");

// DOM要素
const keyboardContainer = document.getElementById('keyboard-container');
const offsetDisplay = document.getElementById('offset-val');
const activeFreqDisplay = document.getElementById('active-freq-display');

// 初期化関数
function init() {
    renderKeyboard();
    updateDisplay();
    updateActiveFreqs();

    // ユーザーインタラクションでAudioContextを開始する必要がある
    document.addEventListener('keydown', (e) => {
        initAudioContext();
        handleKeyDown(e);
    });

    document.addEventListener('keyup', handleKeyUp);
    
    // ウィンドウがフォーカスを失ったら音を止める
    window.addEventListener('blur', stopAllTones);
}

function initAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.3; // 全体の音量を少し下げる
        masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// キーボードUIの描画
function renderKeyboard() {
    keyboardContainer.innerHTML = '';
    
    keyLayout.forEach(rowStr => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'key-row';
        
        for (let char of rowStr) {
            const keyDiv = document.createElement('div');
            keyDiv.className = 'key';
            keyDiv.textContent = char;
            keyDiv.dataset.char = char;
            
            // マウス操作
            keyDiv.addEventListener('mousedown', (e) => {
                e.preventDefault();
                simulateKeyDown(char);
            });
            keyDiv.addEventListener('mouseup', () => simulateKeyUp(char));
            keyDiv.addEventListener('mouseleave', () => simulateKeyUp(char));
            
            // タッチ対応
            keyDiv.addEventListener('touchstart', (e) => {
                e.preventDefault();
                simulateKeyDown(char);
            });
            keyDiv.addEventListener('touchend', (e) => {
                e.preventDefault();
                simulateKeyUp(char);
            });

            rowDiv.appendChild(keyDiv);
        }
        keyboardContainer.appendChild(rowDiv);
    });
}

function updateDisplay() {
    // 現在のオフセットを表示
    if (offsetDisplay) {
        offsetDisplay.textContent = (frequencyOffset >= 0 ? "+" : "") + frequencyOffset;
    }
}

// 指定された文字に対応する周波数を計算
function getFrequency(char) {
    const index = allKeys.indexOf(char);
    if (index === -1) return null;
    
    // 10Hzごとに変化 + オフセット
    return BASE_START_FREQ + (index * 10) + frequencyOffset;
}

// 現在鳴っている周波数を表示更新
function updateActiveFreqs() {
    if (!activeFreqDisplay) return;

    // アクティブなオシレーターから周波数を収集
    const freqs = Object.values(activeOscillators)
        .map(obj => obj.freq)
        .sort((a, b) => a - b); // 低い順にソート

    if (freqs.length > 0) {
        activeFreqDisplay.textContent = freqs.map(f => f + " Hz").join(" + ");
    } else {
        activeFreqDisplay.textContent = " "; // レイアウト崩れ防止のため空文字ではなくスペース
    }
}

// 音を鳴らす (identifierはキーコードまたは文字)
function playTone(char, identifier) {
    // すでにこの物理キー(identifier)で音が鳴っている場合は無視
    if (activeOscillators[identifier]) return;

    const freq = getFrequency(char);
    if (!freq) return;

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'square'; // 矩形波
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    // クリックノイズ防止（アタック）
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.01);

    osc.connect(gainNode);
    gainNode.connect(masterGain);

    osc.start();

    // 管理リストに追加 (identifierをキーにする)
    activeOscillators[identifier] = { osc, gainNode, char, freq };
    
    updateActiveFreqs();

    // UIの更新
    const keyEl = document.querySelector(`.key[data-char="${char}"]`);
    if (keyEl) keyEl.classList.add('active');
}

// 音を止める
function stopTone(identifier) {
    if (!activeOscillators[identifier]) return;

    const { osc, gainNode, char } = activeOscillators[identifier];

    // クリックノイズ防止（リリース）
    gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
    gainNode.gain.setValueAtTime(gainNode.gain.value, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.05);

    osc.stop(audioCtx.currentTime + 0.05);
    
    setTimeout(() => {
        osc.disconnect();
        gainNode.disconnect();
    }, 100);

    delete activeOscillators[identifier];
    
    updateActiveFreqs();

    // UIの更新
    const keyEl = document.querySelector(`.key[data-char="${char}"]`);
    if (keyEl) keyEl.classList.remove('active');
}

function stopAllTones() {
    Object.keys(activeOscillators).forEach(id => stopTone(id));
}

// キーダウン処理
function handleKeyDown(e) {
    const key = e.key;
    const code = e.code; // 物理キーコードを使用

    // オフセット制御（長押しでの連続変更に対応するため repeat チェックの前に配置）
    if (key === '<' || (e.shiftKey && key === ',')) {
        frequencyOffset -= 10;
        updateDisplay();
        return;
    }
    if (key === '>' || (e.shiftKey && key === '.')) {
        frequencyOffset += 10;
        updateDisplay();
        return;
    }

    if (e.repeat) return; // 演奏キーは長押しによる連打を防止

    // 文字入力キーの判定
    // 物理キーと文字の不一致問題(Shift抜けなど)を防ぐため
    // 入力された文字(e.key)がリストにあればそれを再生
    // e.keyの大文字小文字を吸収する（リストにあるものを優先）
    
    let targetChar = key;
    if (!allKeys.includes(targetChar) && allKeys.includes(targetChar.toLowerCase())) {
        targetChar = targetChar.toLowerCase();
    }

    if (allKeys.includes(targetChar)) {
        // code（物理位置）をIDとして音を鳴らす
        playTone(targetChar, code);
    }
}

// キーアップ処理
function handleKeyUp(e) {
    const code = e.code;
    // codeをIDとして音を止める
    stopTone(code);
}

// マウス/タッチ操作用のシミュレーション
function simulateKeyDown(char) {
    initAudioContext();
    // マウス操作の場合はchar自体をIDとする
    playTone(char, "mouse-" + char);
}

function simulateKeyUp(char) {
    stopTone("mouse-" + char);
}

// 開始
window.onload = init;

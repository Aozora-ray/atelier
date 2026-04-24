const sequenceEl = document.getElementById("sequence");
const waveTypeEl = document.getElementById("waveType");
const sampleRateEl = document.getElementById("sampleRate");
const generateBtn = document.getElementById("generateBtn");
const downloadLink = document.getElementById("downloadLink");
const statusEl = document.getElementById("status");
const metaEl = document.getElementById("meta");
const playerEl = document.getElementById("player");

let currentUrl = "";

function setStatus(message, kind) {
	statusEl.textContent = message;
	statusEl.className = "status";
	if (kind) statusEl.classList.add(kind);
}

function parseSequence(text) {
	const lines = text.split(/\r?\n/);
	const items = [];

	for (let i = 0; i < lines.length; i += 1) {
		const raw = lines[i].trim();
		if (!raw) continue;

		const parts = raw.split(/\s+/);
		if (parts.length !== 2) {
			throw new Error(`${i + 1}行目: "f t" 形式で入力してください。`);
		}

		const freq = Number(parts[0]);
		const durationMs = Number(parts[1]);

		if (!Number.isFinite(freq) || !Number.isFinite(durationMs)) {
			throw new Error(`${i + 1}行目: 数値として解釈できません。`);
		}
		if (freq < 0) {
			throw new Error(`${i + 1}行目: 周波数は0以上にしてください。`);
		}
		if (durationMs <= 0) {
			throw new Error(`${i + 1}行目: 時間は0より大きくしてください。`);
		}

		items.push({ freq, durationMs });
	}

	if (items.length === 0) {
		throw new Error("1行以上の有効なデータを入力してください。");
	}

	return items;
}

const TAU = 2 * Math.PI;
const MAX_HARMONICS = 255;

function createWaveSampler(type, freq, sampleRate) {
	if (freq === 0) {
		return () => 0;
	}

	const nyquist = sampleRate / 2;
	const maxHarmonic = Math.max(1, Math.min(MAX_HARMONICS, Math.floor(nyquist / freq)));

	if (type === "sine") {
		return (phase) => Math.sin(TAU * phase);
	}

	if (type === "square") {
		const limit = maxHarmonic % 2 === 0 ? maxHarmonic - 1 : maxHarmonic;
		return (phase) => {
			let sum = 0;
			for (let h = 1; h <= limit; h += 2) {
				sum += Math.sin(TAU * h * phase) / h;
			}
			return (4 / Math.PI) * sum;
		};
	}

	if (type === "triangle") {
		const limit = maxHarmonic % 2 === 0 ? maxHarmonic - 1 : maxHarmonic;
		return (phase) => {
			let sum = 0;
			let sign = 1;
			for (let h = 1; h <= limit; h += 2) {
				sum += sign * (Math.sin(TAU * h * phase) / (h * h));
				sign *= -1;
			}
			return (8 / (Math.PI * Math.PI)) * sum;
		};
	}

	return (phase) => {
		let sum = 0;
		for (let h = 1; h <= maxHarmonic; h += 1) {
			sum += Math.sin(TAU * h * phase) / h;
		}
		return (-2 / Math.PI) * sum;
	};
}

function buildPcmData(segments, waveType, sampleRate) {
	const segmentSampleCounts = segments.map((segment) => {
		return Math.max(1, Math.round((segment.durationMs / 1000) * sampleRate));
	});
	const totalSamples = Math.max(1, segmentSampleCounts.reduce((sum, count) => sum + count, 0));
	const totalSeconds = totalSamples / sampleRate;
	const pcm = new Int16Array(totalSamples);

	const amp = 0.8;
	let cursor = 0;

	for (let segIndex = 0; segIndex < segments.length; segIndex += 1) {
		const segment = segments[segIndex];
		const segmentSamples = segmentSampleCounts[segIndex];
		const sampleWave = createWaveSampler(waveType, segment.freq, sampleRate);
		let phase = 0;
		const phaseStep = segment.freq / sampleRate;

		for (let i = 0; i < segmentSamples && cursor < totalSamples; i += 1) {
			const value = sampleWave(phase) * amp;
			const clamped = Math.max(-1, Math.min(1, value));
			pcm[cursor] = clamped < 0 ? clamped * 32768 : clamped * 32767;
			phase += phaseStep;
			if (phase >= 1) phase -= Math.floor(phase);
			cursor += 1;
		}
	}

	return { pcm, totalSeconds };
}

function encodeMp3FromPcm(int16Pcm, sampleRate) {
	if (!window.lamejs || !window.lamejs.Mp3Encoder) {
		throw new Error("MP3エンコーダの読み込みに失敗しました。再読み込みしてください。");
	}

	const mp3Encoder = new window.lamejs.Mp3Encoder(1, sampleRate, 320);
	const chunkSize = 1152;
	const mp3Data = [];

	for (let i = 0; i < int16Pcm.length; i += chunkSize) {
		const chunk = int16Pcm.subarray(i, i + chunkSize);
		const mp3buf = mp3Encoder.encodeBuffer(chunk);
		if (mp3buf.length > 0) mp3Data.push(new Uint8Array(mp3buf));
	}

	const end = mp3Encoder.flush();
	if (end.length > 0) mp3Data.push(new Uint8Array(end));

	return new Blob(mp3Data, { type: "audio/mpeg" });
}

function humanFileSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function updateMeta(lines, totalSeconds, blobSize) {
	metaEl.innerHTML = `
		<div>行数: ${lines}</div>
		<div>合計時間: ${totalSeconds.toFixed(2)} 秒</div>
		<div>ファイルサイズ: ${blobSize ? humanFileSize(blobSize) : "-"}</div>
	`;
}

function setAudioBlob(blob, waveType) {
	if (currentUrl) URL.revokeObjectURL(currentUrl);
	currentUrl = URL.createObjectURL(blob);

	playerEl.src = currentUrl;
	downloadLink.href = currentUrl;

	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	downloadLink.download = `${waveType}-sequence-${stamp}.mp3`;
	downloadLink.classList.add("ready");
}

function runGenerate() {
	try {
		setStatus("生成中です。少しお待ちください...", "");

		const segments = parseSequence(sequenceEl.value);
		const waveType = waveTypeEl.value;
		const sampleRate = Number(sampleRateEl.value);

		updateMeta(segments.length, segments.reduce((s, it) => s + it.durationMs / 1000, 0), 0);

		const { pcm, totalSeconds } = buildPcmData(segments, waveType, sampleRate);
		const blob = encodeMp3FromPcm(pcm, sampleRate);
		setAudioBlob(blob, waveType);

		updateMeta(segments.length, totalSeconds, blob.size);
		setStatus("MP3を生成しました。再生またはダウンロードできます。", "ok");
	} catch (error) {
		const message = error instanceof Error ? error.message : "不明なエラーが発生しました。";
		setStatus(message, "err");
	}
}

generateBtn.addEventListener("click", runGenerate);

window.addEventListener("beforeunload", () => {
	if (currentUrl) URL.revokeObjectURL(currentUrl);
});

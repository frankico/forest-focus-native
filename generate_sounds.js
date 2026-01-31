
const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'assets', 'sounds');

if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
}

// Helper to write WAV header
function writeWavHeader(sampleRate, dataLength) {
    const buffer = Buffer.alloc(44);
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataLength, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20); // PCM
    buffer.writeUInt16LE(1, 22); // Mono
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate, 28); // ByteRate (8-bit mono)
    buffer.writeUInt16LE(1, 32); // BlockAlign
    buffer.writeUInt16LE(8, 34); // BitsPerSample
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataLength, 40);
    return buffer;
}

const SAMPLE_RATE = 44100;
const DURATION = 10; // seconds (short loop)
const DATA_LENGTH = SAMPLE_RATE * DURATION;

// Generators
function generateWhiteNoise() {
    const buffer = Buffer.alloc(DATA_LENGTH);
    for (let i = 0; i < DATA_LENGTH; i++) {
        buffer[i] = Math.floor(Math.random() * 256);
    }
    return buffer;
}

function generatePinkNoise() {
    // Simple Approximation using moving average of white noise for "Wind/Ocean" feel
    const buffer = Buffer.alloc(DATA_LENGTH);
    let lastOut = 128;
    for (let i = 0; i < DATA_LENGTH; i++) {
        const white = Math.random() * 256;
        lastOut = (lastOut + white) / 2;
        buffer[i] = Math.floor(lastOut);
    }
    return buffer;
}

function generateOcean() {
    // Slow Modulating Volume White Noise
    const buffer = Buffer.alloc(DATA_LENGTH);
    for (let i = 0; i < DATA_LENGTH; i++) {
        const t = i / SAMPLE_RATE;
        // Wave period ~ 5 seconds
        const volume = (Math.sin(t * 2 * Math.PI / 5) + 1) / 2 * 0.8 + 0.2;
        const noise = Math.random() * 255;
        buffer[i] = Math.floor(noise * volume);
    }
    return buffer;
}

function generateRain() {
    return generateWhiteNoise();
}

function generateFire() {
    // Crackling: mostly silence (128) with random sharp spikes
    const buffer = Buffer.alloc(DATA_LENGTH);
    for (let i = 0; i < DATA_LENGTH; i++) {
        if (Math.random() > 0.999) { // Pop
            buffer[i] = Math.random() > 0.5 ? 200 : 50;
        } else {
            // slight rumble
            buffer[i] = 128 + (Math.random() * 10 - 5);
        }
    }
    return buffer;
}

function generateTone(freq) {
    const buffer = Buffer.alloc(DATA_LENGTH);
    for (let i = 0; i < DATA_LENGTH; i++) {
        const t = i / SAMPLE_RATE;
        const val = 128 + 60 * Math.sin(t * 2 * Math.PI * freq);
        buffer[i] = Math.floor(val);
    }
    return buffer;
}

function generateForest() {
    // Silence + Birds (Chirps)
    const buffer = Buffer.alloc(DATA_LENGTH);
    buffer.fill(128); // Silence

    // Add 5 chirps
    for (let c = 0; c < 5; c++) {
        const start = Math.floor(Math.random() * (DATA_LENGTH - 5000));
        for (let i = 0; i < 2000; i++) {
            // Chirp: Sweep frequency 1000 -> 2000
            const t = i / SAMPLE_RATE;
            const freq = 1000 + i;
            const val = 30 * Math.sin(t * 2 * Math.PI * freq * 10); // Simplified
            buffer[start + i] = Math.min(255, Math.max(0, 128 + val));
        }
    }
    return buffer;
}

function generateNight() {
    // Crickets: Rhythmic chirps
    const buffer = Buffer.alloc(DATA_LENGTH);
    buffer.fill(128);

    for (let i = 0; i < DATA_LENGTH; i++) {
        const t = i / SAMPLE_RATE;
        // Chirp every 1 second
        if (t % 1.0 < 0.1) {
            const val = 128 + 50 * Math.sin(t * 2 * Math.PI * 4000);
            buffer[i] = Math.floor(val);
        }
    }
    return buffer;
}

const GENERATORS = {
    'rain': generateRain,
    'wind': generatePinkNoise,
    'forest': generateForest,
    'ocean': generateOcean,
    'fire': generateFire,
    'night': generateNight
};

Object.entries(GENERATORS).forEach(([name, generator]) => {
    console.log(`Generating ${name}.wav...`);
    const data = generator();
    const header = writeWavHeader(SAMPLE_RATE, data.length);
    const fileBuffer = Buffer.concat([header, data]);
    fs.writeFileSync(path.join(targetDir, `${name}.wav`), fileBuffer);
});

console.log('All synthetic sounds generated successfully.');


const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'assets', 'sounds');

if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
}

// Minimal silent WAV file (44 bytes)
const buffer = Buffer.from([
    0x52, 0x49, 0x46, 0x46, // RIFF
    0x24, 0x00, 0x00, 0x00, // ChunkSize (36)
    0x57, 0x41, 0x56, 0x45, // WAVE
    0x66, 0x6d, 0x74, 0x20, // fmt 
    0x10, 0x00, 0x00, 0x00, // Subchunk1Size (16)
    0x01, 0x00,             // AudioFormat (1 = PCM)
    0x01, 0x00,             // NumChannels (1)
    0x44, 0xac, 0x00, 0x00, // SampleRate (44100)
    0x88, 0x58, 0x01, 0x00, // ByteRate
    0x02, 0x00,             // BlockAlign
    0x10, 0x00,             // BitsPerSample (16)
    0x64, 0x61, 0x74, 0x61, // data
    0x00, 0x00, 0x00, 0x00  // Subchunk2Size (0)
]);

const files = ['rain', 'forest', 'ocean', 'fire', 'wind', 'night'];

files.forEach(name => {
    fs.writeFileSync(path.join(targetDir, `${name}.wav`), buffer);
    console.log(`Created ${name}.wav`);
});

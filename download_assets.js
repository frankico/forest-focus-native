
const fs = require('fs');
const https = require('https');
const path = require('path');

const TARGET_DIR = path.join(__dirname, 'assets', 'sounds');

if (!fs.existsSync(TARGET_DIR)) {
    fs.mkdirSync(TARGET_DIR, { recursive: true });
}

const FILES = {
    'rain.mp3': 'https://assets.mixkit.co/active_storage/ambiances/37/37-preview.mp3',
    'forest.mp3': 'https://assets.mixkit.co/active_storage/ambiances/11/11-preview.mp3',
    'ocean.mp3': 'https://assets.mixkit.co/active_storage/ambiances/2/2-preview.mp3',
    'fire.mp3': 'https://assets.mixkit.co/active_storage/ambiances/5/5-preview.mp3',
    'wind.mp3': 'https://assets.mixkit.co/active_storage/ambiances/1/1-preview.mp3',
    'night.mp3': 'https://assets.mixkit.co/active_storage/ambiances/3/3-preview.mp3',
};

function downloadFile(url, filename) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(path.join(TARGET_DIR, filename));

        const request = https.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        }, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                downloadFile(response.headers.location, filename).then(resolve).catch(reject);
                return;
            }
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
                return;
            }

            response.pipe(file);

            file.on('finish', () => {
                file.close();
                console.log(`Downloaded ${filename}`);
                resolve();
            });
        });

        request.on('error', (err) => {
            fs.unlink(path.join(TARGET_DIR, filename), () => { });
            reject(err);
        });
    });
}

async function main() {
    console.log('Starting downloads...');
    const promises = Object.entries(FILES).map(([filename, url]) => downloadFile(url, filename));

    try {
        await Promise.all(promises);
        console.log('All downloads completed!');
    } catch (error) {
        console.error('Download failed:', error);
        process.exit(1);
    }
}

main();

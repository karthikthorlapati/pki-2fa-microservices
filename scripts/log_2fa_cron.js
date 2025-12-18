const fs = require('fs');
const path = require('path');
const { totp } = require('otplib');

// Paths inside the Docker container
const SEED_PATH = '/data/seed.txt';
const LOG_PATH = '/cron/last_code.txt';

const hexToBase32 = (hex) => Buffer.from(hex, 'hex').toString('base32').replace(/=/g, '');

function logCode() {
    try {
        if (!fs.existsSync(SEED_PATH)) {
            process.stderr.write("Seed file not found at " + SEED_PATH + "\n");
            return;
        }

        const hexSeed = fs.readFileSync(SEED_PATH, 'utf8').trim();
        const secret = hexToBase32(hexSeed);
        const code = totp.generate(secret);
        
        // Format: YYYY-MM-DD HH:MM:SS
        const now = new Date();
        const timestamp = now.toISOString().replace('T', ' ').split('.')[0];
        
        const logEntry = `${timestamp} - 2FA Code: ${code}\n`;
        
        fs.appendFileSync(LOG_PATH, logEntry);
        console.log("Logged code: " + code);
    } catch (err) {
        process.stderr.write("Cron Error: " + err.message + "\n");
    }
}

logCode();
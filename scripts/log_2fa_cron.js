const fs = require('fs');
const { totp } = require('otplib');
const base32 = require('base32.js');

// Mandatory persistent storage paths
const SEED_PATH = '/data/seed.txt';
const LOG_PATH = '/cron/last_code.txt';

/**
 * Helper: Convert 64-character hex seed to base32 encoding 
 * required for standard TOTP generation
 */
const hexToBase32 = (hex) => {
    const buf = Buffer.from(hex, 'hex');
    const encoder = new base32.Encoder();
    return encoder.write(buf).finalize();
};

function log2FACode() {
    try {
        // Ensure the seed has been decrypted and stored
        if (!fs.existsSync(SEED_PATH)) {
            process.stderr.write("Error: Seed file not found. API must decrypt seed first.\n");
            return;
        }

        // Read decrypted 64-character hex seed
        const hexSeed = fs.readFileSync(SEED_PATH, 'utf8').trim();
        const secret = hexToBase32(hexSeed);
        
        // Generate current TOTP code (SHA-1, 30s period, 6 digits)
        const code = totp.generate(secret);
        
        // Format: YYYY-MM-DD HH:MM:SS in UTC timezone
        const now = new Date();
        const timestamp = now.toISOString().replace('T', ' ').split('.')[0];
        
        // Final log entry format: YYYY-MM-DD HH:MM:SS - 2FA Code: XXXXXX
        const logEntry = `${timestamp} - 2FA Code: ${code}\n`;
        
        // Append to the persistent log file
        fs.appendFileSync(LOG_PATH, logEntry);
        
        // Optional: stdout for docker logs
        process.stdout.write(`Successfully logged code: ${code}\n`);

    } catch (err) {
        // Graceful error handling for cron
        process.stderr.write(`Cron Execution Error: ${err.message}\n`);
    }
}

// Execute logic
log2FACode();
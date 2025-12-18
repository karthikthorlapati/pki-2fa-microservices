const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { totp } = require('otplib');
const base32 = require('base32.js');

const app = express();
app.use(express.json());

const SEED_PATH = '/data/seed.txt';
const PRIVATE_KEY_PATH = path.join(__dirname, 'student_private.pem');

// Correct Helper: Convert Hex Seed to Base32 using base32.js
const hexToBase32 = (hex) => {
    const buf = Buffer.from(hex, 'hex');
    const encoder = new base32.Encoder();
    return encoder.write(buf).finalize();
};

// POST /decrypt-seed
app.post('/decrypt-seed', (req, res) => {
    try {
        const { encrypted_seed } = req.body;
        const privateKey = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');

        const decrypted = crypto.privateDecrypt(
            {
                key: privateKey,
                padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
                oaepHash: 'sha256',
            },
            Buffer.from(encrypted_seed, 'base64')
        );

        const hexSeed = decrypted.toString('utf8').trim();
        
        // Validation: 64-character hex
        if (!/^[0-9a-f]{64}$/.test(hexSeed)) throw new Error('Invalid seed format');

        fs.writeFileSync(SEED_PATH, hexSeed);
        res.json({ status: "ok" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Decryption failed" });
    }
});

// GET /generate-2fa
app.get('/generate-2fa', (req, res) => {
    if (!fs.existsSync(SEED_PATH)) return res.status(500).json({ error: "Seed not decrypted yet" });

    const hexSeed = fs.readFileSync(SEED_PATH, 'utf8').trim();
    const secret = hexToBase32(hexSeed);
    
    const code = totp.generate(secret);
    const valid_for = totp.options.step - (Math.floor(Date.now() / 1000) % totp.options.step);

    res.json({ code, valid_for });
});

// POST /verify-2fa
app.post('/verify-2fa', (req, res) => {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: "Missing code" });
    if (!fs.existsSync(SEED_PATH)) return res.status(500).json({ error: "Seed not decrypted yet" });

    const hexSeed = fs.readFileSync(SEED_PATH, 'utf8').trim();
    const secret = hexToBase32(hexSeed);

    // otplib default window is [0, 0]. Task requires ±1 period (window: 1)
    totp.options = { window: 1 };
    const isValid = totp.check(code, secret);

    res.json({ valid: isValid });
});

app.listen(8080, '0.0.0.0', () => console.log('Server running on port 8080'));
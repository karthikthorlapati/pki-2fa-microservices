const crypto = require('crypto');
const fs = require('fs');

const commitHash = "YOUR_40_CHAR_COMMIT_HASH"; // git log -1 --format=%H
const studentPriv = fs.readFileSync('student_private.pem');
const instructorPub = fs.readFileSync('instructor_public.pem');

// 1. Sign (RSA-PSS-SHA256)
const signature = crypto.sign(
    'sha256',
    Buffer.from(commitHash, 'utf8'),
    {
        key: studentPriv,
        padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
        saltLength: crypto.constants.RSA_PSS_SALTLEN_MAX,
    }
);

// 2. Encrypt (RSA/OAEP-SHA256)
const encryptedProof = crypto.publicEncrypt(
    {
        key: instructorPub,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
    },
    signature
);

console.log("Commit Hash:", commitHash);
console.log("Encrypted Signature (Base64):", encryptedProof.toString('base64'));
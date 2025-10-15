const bcrypt = require('bcryptjs');

async function generateHash() {
    const password = 'police';
    const hash = await bcrypt.hash(password, 10);
    console.log('Password:', password);
    console.log('Hash:', hash);
}

generateHash();

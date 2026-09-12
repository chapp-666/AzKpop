const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const SALT_ROUNDS = 12;

function hashPassword(password) {
    const salt = bcrypt.genSaltSync(SALT_ROUNDS);
    return bcrypt.hashSync(password, salt);
}

function verifyPassword(password, hash) {
    if (typeof password !== 'string' || typeof hash !== 'string') return false;
    return bcrypt.compareSync(password, hash);
}

function generateToken(length = 64) {
    return crypto.randomBytes(length).toString('hex');
}

/**
 * 生成6位纯数字验证码
 * @returns {string} 6位数字验证码
 */
function generateVerificationCode() {
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += Math.floor(Math.random() * 10);
    }
    return code;
}

module.exports = {
    hashPassword,
    verifyPassword,
    generateToken,
    generateVerificationCode
};

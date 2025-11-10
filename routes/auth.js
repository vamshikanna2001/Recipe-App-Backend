const express = require('express');
const { register, login, forgetPassword, resetPassword } = require('../controllers/authController');
const { validateRegister } = require('../middleware/validation');

const router = express.Router();

router.post('/register', validateRegister, register);
router.post('/login', login);
router.post('/forget-password', forgetPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
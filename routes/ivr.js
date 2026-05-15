const express = require('express');
const router = express.Router();
const plivo = require('plivo');

// ============================================================
// OTP Configuration
// Hardcoded birthdate in DDMM format (e.g. March 15 → 1503)
// Change this to your own birthdate before demo
// ============================================================
const OTP_CODE = '2011';

// OTP Prompt: Ask caller to enter 4-digit OTP
router.all('/otp', (req, res) => {
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;

    const getDigits = response.addGetDigits({
        action: `${baseUrl}/ivr/otp/handle`,
        method: 'POST',
        numDigits: 4,
        timeout: 10,
        retries: 3
    });

    getDigits.addSpeak('Welcome to Inspire Works. For security, please enter your 4 digit O T P.', { voice: 'Polly.Salli' });

    // If no input after retries, say goodbye
    response.addSpeak('No input received. Goodbye.');
    response.addHangup();

    res.set({ 'Content-Type': 'text/xml' });
    res.end(response.toXML());
});

// OTP Handler: Validate the entered OTP
router.post('/otp/handle', (req, res) => {
    const digits = req.body.Digits;
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;

    console.log(`[OTP] Caller entered: ${digits} | Expected: ${OTP_CODE}`);

    if (digits === OTP_CODE) {
        console.log('[OTP] ✅ Authentication successful');
        response.addSpeak('O T P verified successfully.');
        response.addRedirect(`${baseUrl}/ivr/level1`, { method: 'POST' });
    } else {
        console.log('[OTP] ❌ Incorrect OTP, re-prompting');
        response.addSpeak('Incorrect O T P. Please try again.');
        response.addRedirect(`${baseUrl}/ivr/otp`, { method: 'POST' });
    }

    res.set({ 'Content-Type': 'text/xml' });
    res.end(response.toXML());
});

// Level 1: Language Selection
router.all('/level1', (req, res) => {
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;

    const getDigits = response.addGetDigits({
        action: `${baseUrl}/ivr/level1/handle`,
        method: 'POST',
        numDigits: 1,
        timeout: 5,
        retries: 2
    });

    getDigits.addSpeak('Welcome to Inspire Works. Press 1 for English. Press 2 for Spanish.');

    res.set({
        'Content-Type': 'text/xml'
    });
    res.end(response.toXML());
});

// Level 1 Handler
router.post('/level1/handle', (req, res) => {
    const digits = req.body.Digits;
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;

    if (digits === '1') {
        response.addRedirect(`${baseUrl}/ivr/level2?lang=en`, { method: 'POST' });
    } else if (digits === '2') {
        response.addRedirect(`${baseUrl}/ivr/level2?lang=es`, { method: 'POST' });
    } else {
        response.addRedirect(`${baseUrl}/ivr/level1`, { method: 'POST' });
    }

    res.set({ 'Content-Type': 'text/xml' });
    res.end(response.toXML());
});

// Level 2: Action Selection
router.all('/level2', (req, res) => {
    const lang = req.query.lang || req.body.lang || 'en';
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;

    const getDigits = response.addGetDigits({
        action: `${baseUrl}/ivr/level2/handle?lang=${lang}`,
        method: 'POST',
        numDigits: 1,
        timeout: 5,
        retries: 2
    });

    if (lang === 'en') {
        getDigits.addSpeak('Press 1 to hear a message. Press 2 to speak with an associate.');
    } else if (lang === 'es') {
        getDigits.addSpeak('Presione 1 para escuchar un mensaje. Presione 2 para hablar con un asociado.');
    } else {
        getDigits.addSpeak('Press 1 to hear a message. Press 2 to speak with an associate.');
    }

    res.set({ 'Content-Type': 'text/xml' });
    res.end(response.toXML());
});

// Level 2 Handler
router.post('/level2/handle', (req, res) => {
    const digits = req.body.Digits;
    const lang = req.query.lang || req.body.lang || 'en';
    const response = new plivo.Response();
    const baseUrl = process.env.BASE_URL;
    const associateNumber = process.env.ASSOCIATE_PHONE_NUMBER;

    if (digits === '1') {
        response.addPlay('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');
        response.addSpeak(lang === 'es' ? 'Gracias por escuchar. Adiós.' : 'Thank you for listening. Goodbye.');
        response.addHangup();
    } else if (digits === '2') {
        response.addSpeak(lang === 'es' ? 'Conectándolo con un asociado. Por favor espere.' : 'Connecting you to an associate. Please hold.');
        if (associateNumber) {
            response.addDial({ callerId: process.env.PLIVO_FROM_NUMBER }).addNumber(associateNumber);
        } else {
            response.addSpeak('Error. Associate number not configured.');
            response.addHangup();
        }
    } else {
        response.addRedirect(`${baseUrl}/ivr/level2?lang=${lang}`, { method: 'POST' });
    }

    res.set({ 'Content-Type': 'text/xml' });
    res.end(response.toXML());
});

// Hangup Handler
router.post('/hangup', (req, res) => {
    const { CallUUID, CallStatus } = req.body;
    console.log(`\n========================================`);
    console.log(`Call ${CallUUID} ended with status: ${CallStatus}`);
    console.log(`========================================\n`);
    res.status(200).send('OK');
});

module.exports = router;

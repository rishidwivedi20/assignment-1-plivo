const express = require('express');
const router = express.Router();
const plivo = require('plivo');

router.post('/initiate', async (req, res) => {
    try {
        const { to } = req.body;
        
        if (!to) {
            return res.status(400).json({ error: 'Missing "to" phone number in request body' });
        }

        const client = new plivo.Client(
            process.env.PLIVO_AUTH_ID,
            process.env.PLIVO_AUTH_TOKEN
        );

        const baseUrl = process.env.BASE_URL;
        if (!baseUrl) {
            return res.status(500).json({ error: 'BASE_URL environment variable is not configured' });
        }

        const response = await client.calls.create(
            process.env.PLIVO_FROM_NUMBER, // from
            to, // to
            `${baseUrl}/ivr/otp`, // answer_url → OTP authentication first
            {
                answerMethod: 'POST',
                hangupUrl: `${baseUrl}/ivr/hangup`,
                hangupMethod: 'POST'
            }
        );

        res.json({
            message: 'Call initiated successfully',
            call_uuid: response.requestUuid // Plivo API returns requestUuid
        });

    } catch (error) {
        console.error('Error initiating call:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
});

module.exports = router;

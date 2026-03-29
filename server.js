const express = require('express');
const cors = require('cors');
const path = require('path');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
const Parse = require('parse/node');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());

// Parse initialize
Parse.initialize(
    process.env.PARSE_APP_ID || 'p68D3etiuOnWFmgQDI7k8xKSwQ1fi4yAwzTUtEMZ',
    process.env.PARSE_JAVASCRIPT_KEY || 'hYm7c9sIgXQuVJIcp3MYD2tbz6I23RigEz0QY2Fm',
    process.env.PARSE_MASTER_KEY || 'dummy_master_key'
);
Parse.serverURL = 'https://parseapi.back4app.com';

// We need raw body for Stripe webhook signature verification
app.use((req, res, next) => {
    if (req.originalUrl === '/webhook') {
        next();
    } else {
        express.json()(req, res, next);
    }
});

// Stripe webhook endpoint
app.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        if (!endpointSecret) {
            throw new Error("Missing STRIPE_WEBHOOK_SECRET environment variable");
        }
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error(`Webhook Error: ${err.message}`);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;

        // We expect the client reference ID to be the Parse User ID
        const userId = session.client_reference_id;

        if (userId) {
            try {
                // To update a user without their session token (since this is a webhook),
                // we need to use the master key if we were running a Parse Server,
                // but since we are using Back4App and only have standard keys in client,
                // we can attempt a cloud function if defined, or if we have master key.
                // Assuming we use standard Parse object update via user query.
                // NOTE: In production, Back4App requires MasterKey for updating other users.
                // We will setup MasterKey if provided in env.
                if (process.env.PARSE_MASTER_KEY) {
                    Parse.Cloud.useMasterKey();
                }

                const query = new Parse.Query(Parse.User);
                const user = await query.get(userId, { useMasterKey: true });

                if (user) {
                    user.set('plan', 'pro');
                    await user.save(null, { useMasterKey: true });
                    console.log(`Updated user ${userId} to Pro plan.`);
                }
            } catch (error) {
                console.error(`Error updating user ${userId}:`, error);
            }
        } else {
            console.warn('Checkout session completed, but no client_reference_id found.');
        }
    }

    // Return a 200 response to acknowledge receipt of the event
    res.send();
});

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// SPA fallback: serve index.html for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});

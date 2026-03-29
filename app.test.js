const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const express = require('express');

// We test if standard express functions resolve
test('Express server setup check', async (t) => {
    const app = express();
    app.get('/health', (req, res) => res.status(200).send('OK'));

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));

    const port = server.address().port;

    await new Promise((resolve) => {
        http.get(`http://localhost:${port}/health`, (res) => {
            assert.strictEqual(res.statusCode, 200);
            res.on('data', (chunk) => {
                assert.strictEqual(chunk.toString(), 'OK');
            });
            res.on('end', resolve);
        });
    });

    server.close();
});

test('Stripe API object availability', () => {
    const stripe = require('stripe')('sk_test_placeholder');
    assert.ok(stripe);
    assert.ok(stripe.webhooks.constructEvent);
});

test('Parse SDK availability', () => {
    const Parse = require('parse/node');
    assert.ok(Parse);
    assert.ok(Parse.initialize);
    assert.ok(Parse.Query);
});

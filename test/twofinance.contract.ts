import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import twofinanceRest from '../ts/src/twofinance.js';
import twofinancePro from '../ts/src/pro/twofinance.js';

const fixtureDirectory = new URL ('./fixtures/twofinance/', import.meta.url);
const marketDirectory = JSON.parse (await readFile (new URL ('market-directory.v1.json', fixtureDirectory), 'utf8'));
const wsEvents = JSON.parse (await readFile (new URL ('ws-events.v1.json', fixtureDirectory), 'utf8'));
const privateRest = JSON.parse (await readFile (new URL ('private-rest.v2.json', fixtureDirectory), 'utf8'));
const apiKey = 'test-key';
const secret = 'test-secret';
const accessToken = 'test-private-stream-token';

function json (response: http.ServerResponse, status: number, payload: unknown): void {
    response.writeHead (status, { 'Content-Type': 'application/json' });
    response.end (JSON.stringify (payload));
}

function readBody (request: http.IncomingMessage): Promise<string> {
    return new Promise ((resolve) => {
        let body = '';
        request.on ('data', (chunk) => body += chunk.toString ());
        request.on ('end', () => resolve (body));
    });
}

function assertHmac (request: http.IncomingMessage, body: string): void {
    const timestamp = request.headers['x-2f-timestamp'];
    assert.equal (request.headers['x-2f-apikey'], apiKey);
    assert.equal (typeof timestamp, 'string');
    const canonical = `${timestamp}${request.method}${request.url}${body}`;
    assert.equal (request.headers['x-2f-signature'], createHmac ('sha256', secret).update (canonical).digest ('hex'));
}

const wsServer = new WebSocketServer ({ host: '127.0.0.1', port: 0 });
await new Promise<void> ((resolve) => wsServer.once ('listening', resolve));
const wsAddress = wsServer.address ();
assert.ok (wsAddress && typeof wsAddress === 'object');

const directory = structuredClone (marketDirectory);
directory.markets[0].endpoints.websocket = `ws://127.0.0.1:${wsAddress.port}/engines/engine-btc-usdt-01`;
const retiredRoute = structuredClone (directory.markets[0]);
retiredRoute.engine_id = 'engine-btc-usdt-retired';
retiredRoute.route_epoch = 6;
retiredRoute.status = 'retired';
retiredRoute.active = false;
retiredRoute.base_id = 'legacy-btc-id';
retiredRoute.endpoints.websocket = `ws://127.0.0.1:${wsAddress.port}/engines/engine-btc-usdt-retired`;
directory.markets.push (retiredRoute);

let createRequest: any = undefined;
let cancelRequest: any = undefined;
const httpServer = http.createServer (async (request, response) => {
    const body = await readBody (request);
    const url = new URL (request.url || '/', 'http://127.0.0.1');
    const path = decodeURIComponent (url.pathname);
    if (request.method === 'GET' && path === '/api/v2/exchange/market-directory') {
        json (response, 200, directory);
    } else if (request.method === 'GET' && path === '/api/v2/exchange/account/balance') {
        assertHmac (request, body);
        json (response, 200, privateRest.balance);
    } else if (request.method === 'POST' && path === '/api/v2/exchange/orders') {
        assertHmac (request, body);
        createRequest = JSON.parse (body);
        const accepted = structuredClone (privateRest.createOrder.response);
        delete accepted.order_id;
        accepted.status = 'accepted';
        json (response, 202, accepted);
    } else if (request.method === 'DELETE' && path === '/api/v2/exchange/orders/order-1') {
        assertHmac (request, body);
        cancelRequest = JSON.parse (body);
        json (response, 200, privateRest.cancelOrder.response);
    } else if (request.method === 'GET' && path === '/api/v2/exchange/orders/order-1') {
        assertHmac (request, body);
        json (response, 200, privateRest.createOrder.response);
    } else if (request.method === 'GET' && path === '/api/v2/exchange/orders/open') {
        assertHmac (request, body);
        json (response, 200, { orders: [ privateRest.createOrder.response ] });
    } else if (request.method === 'GET' && path === '/api/v2/exchange/orders/closed') {
        assertHmac (request, body);
        json (response, 200, { orders: [ privateRest.cancelOrder.response ] });
    } else if (request.method === 'GET' && path === '/api/v2/exchange/my/trades') {
        assertHmac (request, body);
        json (response, 200, { trades: [] });
    } else {
        json (response, 404, { error: { code: 'not_found', message: path } });
    }
});
await new Promise<void> ((resolve) => httpServer.listen (0, '127.0.0.1', resolve));
const httpAddress = httpServer.address ();
assert.ok (httpAddress && typeof httpAddress === 'object');
const apiUrl = `http://127.0.0.1:${httpAddress.port}`;

wsServer.on ('connection', (socket) => {
    socket.on ('message', (raw) => {
        const message = JSON.parse (raw.toString ());
        if (message.message_type === 'AUTH') {
            assert.equal (message.access_token, accessToken);
            socket.send (JSON.stringify ({ message_type: 'AUTH_ACK', ok: true, expires_at: 1788699600 }));
            return;
        }
        assert.equal (message.method, 'subscribe');
        assert.equal (message.params.length, 1);
        if (message.params[0] === '1@BOOK') {
            socket.send (JSON.stringify (wsEvents.book));
        } else if (message.params[0] === '1@TRADE') {
            socket.send (JSON.stringify (wsEvents.publicTrade));
            const next = structuredClone (wsEvents.publicTrade);
            next.sequence = 45;
            next.previous_sequence = 44;
            next.event_id = 'engine-btc-usdt-01:45';
            next.payload.trade_id = 'trade-public-2';
            setTimeout (() => socket.send (JSON.stringify (next)), 25);
        } else if (message.params[0] === '9@PRIVATE') {
            socket.send (JSON.stringify (wsEvents.order));
            setTimeout (() => socket.send (JSON.stringify (wsEvents.privateTrade)), 25);
            setTimeout (() => socket.send (JSON.stringify (wsEvents.balance)), 50);
        } else {
            socket.send (JSON.stringify ({ code: 'INVALID_CHANNEL', message: message.params[0] }));
        }
    });
});

const commonOptions = {
    apiKey,
    secret,
    urls: { api: { public: apiUrl, private: apiUrl } },
};
const rest = new twofinanceRest (commonOptions);
const pro = new twofinancePro ({ ...commonOptions, token: accessToken });
rest.fetchImplementation = fetch;
pro.fetchImplementation = fetch;

try {
    assert.notEqual (rest.has['watchOrderBook'], true, 'REST must not advertise WebSocket methods');
    assert.equal (pro.has['watchOrderBook'], true);

    const markets = await rest.fetchMarkets ();
    assert.equal (markets[0].symbol, 'BTC/USDT');
    assert.equal (markets[0].info.engine_id, 'engine-btc-usdt-01');
    assert.equal (Number (markets[0].info.route_epoch), 7);
    assert.equal (markets.length, 1, 'retired routes must not create duplicate CCXT markets');
    const currencies = await rest.fetchCurrencies ();
    assert.equal (currencies.BTC.id, directory.markets[0].base_id, 'retired route metadata must not override the active currency');

    const created = await pro.createOrder ('BTC/USDT', 'limit', 'buy', 0.01, 64000, {
        clientOrderId: 'client-1',
        idempotencyKey: 'idem-1',
    });
    assert.equal (created.id, 'client-1', 'the client id is provisional until the authoritative order event arrives');
    assert.deepEqual (createRequest, privateRest.createOrder.request);

    const fetched = await pro.fetchOrder ('order-1', 'BTC/USDT');
    assert.equal (fetched.clientOrderId, 'client-1');
    assert.equal ((await pro.fetchOpenOrders ('BTC/USDT'))[0].status, 'open');
    assert.equal ((await pro.fetchClosedOrders ('BTC/USDT'))[0].status, 'canceled');
    assert.deepEqual (await pro.fetchMyTrades ('BTC/USDT'), []);

    const balance = await pro.fetchBalance ();
    assert.equal (balance.BTC.free, 0.99);
    assert.equal (balance.BTC.used, 0.01);
    assert.equal (balance.BTC.total, 1);

    await pro.loadHttpProxyAgent ();
    const orderbook = await pro.watchOrderBook ('BTC/USDT');
    assert.equal (orderbook.nonce, 43);
    assert.equal (orderbook.bids[0][0], 64000);

    const trades = await pro.watchTrades ('BTC/USDT');
    assert.equal (trades[0].id, 'trade-public-1');
    assert.equal (trades[0].cost, 640);
    const ticker = await pro.watchTicker ('BTC/USDT');
    assert.equal (ticker.last, 64000);

    const orders = await pro.watchOrders ('BTC/USDT', undefined, undefined, { walletId: 9 });
    assert.equal (orders[orders.length - 1].id, 'order-1');
    assert.equal (orders[orders.length - 1].side, 'buy', 'sparse V3 lifecycle events must correlate with the REST command');
    const myTrades = await pro.watchMyTrades ('BTC/USDT', undefined, undefined, { walletId: 9 });
    assert.equal (myTrades[myTrades.length - 1].order, 'order-1');
    assert.equal (myTrades[myTrades.length - 1].side, 'buy');
    const streamedBalance = await pro.watchBalance ({ symbol: 'BTC/USDT', walletId: 9 });
    assert.equal (streamedBalance.BTC.used, 0.01);

    const canceled = await pro.cancelOrder ('order-1', 'BTC/USDT', {
        clientOrderId: 'client-1',
        idempotencyKey: 'idem-1-cancel',
    });
    assert.equal (canceled.status, 'canceled');
    assert.deepEqual (cancelRequest, privateRest.cancelOrder.request);

    const signed = rest.sign ('api/v2/exchange/orders', 'private', 'POST', privateRest.createOrder.request);
    const canonical = `${signed.headers['X-2F-TIMESTAMP']}POST/api/v2/exchange/orders${signed.body}`;
    assert.equal (signed.headers['X-2F-SIGNATURE'], createHmac ('sha256', secret).update (canonical).digest ('hex'));

    const duplicate = structuredClone (directory);
    duplicate.markets.push (structuredClone (duplicate.markets[0]));
    assert.throws (() => rest.parseMarketDirectory (duplicate), /controls more than one symbol|more than one active route/);
    const invalidCapabilities = structuredClone (directory);
    invalidCapabilities.markets[0].capabilities.channels.push ('BOOK');
    assert.throws (() => rest.parseMarketDirectory (invalidCapabilities), /unique non-empty strings/);
    const missingCapabilityFlag = structuredClone (directory);
    delete missingCapabilityFlag.markets[0].capabilities.snapshot;
    assert.throws (() => rest.parseMarketDirectory (missingCapabilityFlag), /capability lists are required/);
    const invalidFreshness = structuredClone (directory);
    invalidFreshness.markets[0].freshness.observed_at = 'not-a-timestamp';
    assert.throws (() => rest.parseMarketDirectory (invalidFreshness), /freshness contract is incomplete/);
    assert.throws (() => rest.normalizeMatchEngineEvent ({ schema: 'matchengine.ws_event.v1', version: 2, payload: {} }), /unsupported Match Engine event/);
} finally {
    await rest.close ();
    await pro.close ();
    await new Promise<void> ((resolve, reject) => wsServer.close ((error) => error ? reject (error) : resolve ()));
    await new Promise<void> ((resolve, reject) => httpServer.close ((error) => error ? reject (error) : resolve ()));
}

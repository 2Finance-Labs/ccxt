import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import twofinance from '../ts/src/twofinance.js';
import { BadSymbol, RateLimitExceeded } from '../ts/src/base/errors.js';

const apiKey = 'test-key';
const secret = 'test-secret';
const timestamp = 1760000000000;

const market = {
    id: 'BTC/USDT',
    symbol: 'BTC/USDT',
    base: 'BTC',
    quote: 'USDT',
    base_id: 'BTC',
    quote_id: 'USDT',
    active: true,
    precision: { amount: 8, price: 2 },
    limits: {
        amount: { min: '0.0001', max: '100' },
        price: { min: '0.01' },
        cost: { min: '5' },
    },
};

const order = {
    id: 'order-1',
    client_order_id: 'client-1',
    market: 'BTC/USDT',
    type: 'limit',
    side: 'buy',
    amount: '0.10000000',
    price: '50000.00',
    filled: '0',
    remaining: '0.10000000',
    status: 'open',
    timestamp_ms: timestamp,
};

let transientTradeAttempts = 0;
let deterministicTradeAttempts = 0;

function json (response: http.ServerResponse, status: number, payload: unknown): void {
    response.writeHead (status, { 'Content-Type': 'application/json' });
    response.end (JSON.stringify (payload));
}

function readBody (request: http.IncomingMessage): Promise<string> {
    return new Promise ((resolve) => {
        let body = '';
        request.on ('data', (chunk) => {
            body += chunk.toString ();
        });
        request.on ('end', () => resolve (body));
    });
}

function assertAuth (request: http.IncomingMessage, body: string): void {
    assert.equal (request.headers['x-2f-apikey'], apiKey);
    assert.ok (request.headers['x-2f-timestamp']);
    const requestUrl = new URL (request.url || '/', 'http://127.0.0.1');
    const payload = `${request.headers['x-2f-timestamp']}${request.method}${requestUrl.pathname}${body}`;
    const expected = createHmac ('sha256', secret).update (payload).digest ('hex');
    assert.equal (request.headers['x-2f-signature'], expected);
}

function assertWsAuth (message: any): void {
    assert.equal (message.api_key, apiKey);
    assert.ok (message.timestamp);
    assert.ok (message.request_id);
    const payloadBody = message.payload ?? JSON.stringify (message.params);
    const payload = `${message.timestamp}${message.op}${message.request_id}${payloadBody}`;
    const expected = createHmac ('sha256', secret).update (payload).digest ('hex');
    assert.equal (message.signature, expected);
}

const server = http.createServer (async (request, response) => {
    const requestUrl = new URL (request.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent (requestUrl.pathname);
    const body = await readBody (request);

    if (request.method === 'GET' && pathname === '/api/v1/exchange/markets') {
        json (response, 200, { markets: [ market ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v1/exchange/time') {
        json (response, 200, { timestamp_ms: timestamp });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v1/exchange/markets/BTC/USDT/trades') {
        if (requestUrl.searchParams.get ('transient') === '1') {
            transientTradeAttempts++;
            if (transientTradeAttempts === 1) {
                json (response, 503, { code: 'temporarily_unavailable', message: 'try again' });
                return;
            }
        }
        if (requestUrl.searchParams.get ('deterministic') === '1') {
            deterministicTradeAttempts++;
            json (response, 400, { code: 'invalid_symbol', message: 'invalid symbol' });
            return;
        }
        json (response, 200, { trades: [ { id: 'trade-1', market: 'BTC/USDT', timestamp_ms: timestamp, side: 'buy', price: '50000.00', amount: '0.1', cost: '5000.00' } ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v1/exchange/markets/BTC/USDT/ohlcv') {
        json (response, 200, { ohlcv: [ [ timestamp, '49900.00', '50100.00', '49800.00', '50000.00', '1.5' ] ] });
        return;
    }
    if (request.method === 'POST' && pathname === '/api/v1/exchange/orders') {
        assertAuth (request, body);
        const payload = JSON.parse (body);
        if (payload.client_order_id === 'rate-limit-client') {
            json (response, 429, { code: 'rate_limit', message: 'rate limit exceeded' });
            return;
        }
        assert.equal (payload.client_order_id, 'client-1');
        assert.equal (payload.market, 'BTC/USDT');
        assert.equal (payload.amount, '0.1');
        assert.equal (payload.price, '50000');
        json (response, 200, order);
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v1/exchange/account/balance') {
        assertAuth (request, body);
        json (response, 200, { balances: { BTC: { free: '1.0', used: '0.1', total: '1.1' }, USDT: { free: '1000', used: '5000', total: '6000' } } });
        return;
    }
    json (response, 404, { code: 'not_found', path: pathname });
});

await new Promise<void> ((resolve) => server.listen (0, '127.0.0.1', resolve));
const address = server.address ();
assert.ok (address && typeof address === 'object');

const wsServer = new WebSocketServer ({ host: '127.0.0.1', port: 0 });
await new Promise<void> ((resolve) => wsServer.once ('listening', resolve));
const wsAddress = wsServer.address ();
assert.ok (wsAddress && typeof wsAddress === 'object');
wsServer.on ('connection', (socket) => {
    socket.on ('message', (raw) => {
        const message = JSON.parse (raw.toString ());
        if (message.op === 'subscribe') {
            if (message.channel === 'orderbook') {
                socket.send (JSON.stringify ({
                    channel: 'orderbook',
                    market: message.market,
                    data: {
                        timestamp_ms: timestamp,
                        bids: [ [ '50000.00', '0.10' ] ],
                        asks: [ [ '50100.00', '0.20' ] ],
                    },
                }));
                return;
            }
            if (message.channel === 'trades') {
                socket.send (JSON.stringify ({
                    channel: 'trades',
                    market: message.market,
                    data: [
                        { id: 'ws-trade-1', market: message.market, timestamp_ms: timestamp, side: 'buy', price: '50000.00', amount: '0.1', cost: '5000.00' },
                    ],
                }));
                return;
            }
            if (message.channel === 'ticker') {
                socket.send (JSON.stringify ({
                    channel: 'ticker',
                    market: message.market,
                    data: { market: message.market, timestamp_ms: timestamp, bid: '49990.00', ask: '50010.00', last: '50000.00', base_volume: '1.5', quote_volume: '75000.00' },
                }));
                return;
            }
        }
        assertWsAuth (message);
        if (message.op === 'order.create') {
            if (message.params.client_order_id === 'rate-limit-client') {
                socket.send (JSON.stringify ({ op: message.op, request_id: message.request_id, ok: false, code: 'rate_limit', message: 'rate limit exceeded' }));
                return;
            }
            assert.equal (message.params.client_order_id, 'client-1');
            assert.equal (message.params.market, 'BTC/USDT');
            assert.equal (message.params.amount, '0.1');
            assert.equal (message.params.price, '50000');
            socket.send (JSON.stringify ({ op: message.op, request_id: message.request_id, ok: true, order }));
            return;
        }
        socket.send (JSON.stringify ({ op: message.op, request_id: message.request_id, ok: false, code: 'invalid_request', message: 'unsupported op' }));
    });
});

let exchange: twofinance | undefined = undefined;

try {
    exchange = new twofinance ({
        apiKey,
        secret,
        urls: {
            api: {
                public: `http://127.0.0.1:${address.port}`,
                private: `http://127.0.0.1:${address.port}`,
            },
            ws: {
                public: `ws://127.0.0.1:${wsAddress.port}/ws`,
                private: `ws://127.0.0.1:${wsAddress.port}/ws`,
            },
        },
        options: {
            accountId: 'acct-1',
        },
    });
    exchange.fetchImplementation = fetch;

    const markets = await exchange.fetchMarkets ();
    assert.equal (markets[0].symbol, 'BTC/USDT');

    const trades = await exchange.fetchTrades ('BTC/USDT');
    assert.equal (trades[0].id, 'trade-1');
    assert.equal (trades[0].price, 50000);

    const retriedTrades = await exchange.fetchTrades ('BTC/USDT', undefined, undefined, { transient: '1' });
    assert.equal (retriedTrades[0].id, 'trade-1');
    assert.equal (transientTradeAttempts, 2);

    await assert.rejects (
        () => exchange.fetchTrades ('BTC/USDT', undefined, undefined, { deterministic: '1' }),
        BadSymbol,
    );
    assert.equal (deterministicTradeAttempts, 1);

    const ohlcv = await exchange.fetchOHLCV ('BTC/USDT', '1m');
    assert.deepEqual (ohlcv[0], [ timestamp, 49900, 50100, 49800, 50000, 1.5 ]);

    const watchedOrderBook = await exchange.watchOrderBook ('BTC/USDT');
    assert.equal (watchedOrderBook.bids[0][0], 50000);
    assert.equal (watchedOrderBook.asks[0][1], 0.2);

    const watchedTrades = await exchange.watchTrades ('BTC/USDT');
    assert.equal (watchedTrades[0].id, 'ws-trade-1');
    assert.equal (watchedTrades[0].price, 50000);

    const watchedTicker = await exchange.watchTicker ('BTC/USDT');
    assert.equal (watchedTicker.symbol, 'BTC/USDT');
    assert.equal (watchedTicker.last, 50000);

    const created = await exchange.createOrder ('BTC/USDT', 'limit', 'buy', 0.1, 50000, { clientOrderId: 'client-1' });
    assert.equal (created.id, 'order-1');
    assert.equal (created.clientOrderId, 'client-1');

    const balance = await exchange.fetchBalance ();
    assert.equal (balance.BTC.free, 1);
    assert.equal (balance.USDT.used, 5000);

    await assert.rejects (
        () => exchange.createOrder ('BTC/USDT', 'limit', 'buy', 0.1, 50000, { clientOrderId: 'rate-limit-client' }),
        RateLimitExceeded,
    );
} finally {
    if (exchange !== undefined) {
        await exchange.close ();
    }
    await new Promise<void> ((resolve, reject) => wsServer.close ((error) => error ? reject (error) : resolve ()));
    await new Promise<void> ((resolve, reject) => server.close ((error) => error ? reject (error) : resolve ()));
}

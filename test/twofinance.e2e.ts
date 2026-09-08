import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import twofinance from '../ts/src/twofinance.js';
import { BadSymbol, InvalidOrder, NotSupported, RateLimitExceeded } from '../ts/src/base/errors.js';

const apiKey = 'test-key';
const secret = 'test-secret';
const engineApiKey = 'engine-test-key';
const engineSecret = 'engine-test-secret';
const timestamp = 1760000000000;

const market: any = {
    schema: '2finance.market_definition.v1',
    id: 'BTC/USDT',
    market_id: 'BTC/USDT',
    symbol: 'BTC/USDT',
    base: 'BTC',
    quote: 'USDT',
    base_id: '1',
    quote_id: '2',
    symbol_id: 1,
    engine_id: 'spot-btc-usdt',
    route_epoch: 1,
    fees: { maker: '0.001', taker: '0.002', asset_policy: 'received' },
    active: true,
    precision: { amount: 8, price: 2, base: 8, quote: 6 },
    tick_size: '0.01',
    step_size: '0.00000001',
    limits: {
        amount: { min: '0.0001', max: '100' },
        price: { min: '0.01' },
        cost: { min: '5' },
    },
    capabilities: {
        order_types: [ 'LIMIT' ],
        time_in_force: [ 'GTC' ],
        channels: [ 'BOOK', 'TRADE' ],
        operations: [ 'ORDER_SUBMIT', 'ORDER_CANCEL' ],
        snapshot: true,
        recovery: true,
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
    const payload = `${request.headers['x-2f-timestamp']}${request.method}${requestUrl.pathname}${requestUrl.search}${body}`;
    const expected = createHmac ('sha256', secret).update (payload).digest ('hex');
    assert.equal (request.headers['x-2f-signature'], expected);
}

function assertWsAuth (message: any): void {
    assert.equal (message.api_key, engineApiKey);
    assert.ok (message.timestamp);
    assert.ok (message.request_id);
    const payloadBody = message.payload ?? JSON.stringify (message.params);
    const payload = `${message.timestamp}${message.op}${message.request_id}${payloadBody}`;
    const expected = createHmac ('sha256', engineSecret).update (payload).digest ('hex');
    assert.equal (message.signature, expected);
}

const server = http.createServer (async (request, response) => {
    const requestUrl = new URL (request.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent (requestUrl.pathname);
    const body = await readBody (request);

    if (request.method === 'GET' && pathname === '/api/v2/exchange/markets') {
        json (response, 200, { schema: '2finance.market_directory.v1', generated_at: new Date (timestamp).toISOString (), markets: [ market ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/time') {
        json (response, 200, { timestamp_ms: timestamp });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/markets/BTC/USDT/ticker') {
        json (response, 200, { market_id: 'BTC/USDT', timestamp_ms: timestamp, bid: '49990.00', ask: '50010.00', last: '50000.00', volume: '1.5' });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/markets/BTC/USDT/orderbook') {
        json (response, 200, { market_id: 'BTC/USDT', timestamp_ms: timestamp, bids: [ { price: '49990.00', amount: '0.5' } ], asks: [ { price: '50010.00', amount: '0.4' } ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/markets/BTC/USDT/trades') {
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
    if (request.method === 'GET' && pathname === '/api/v2/exchange/markets/BTC/USDT/ohlcv') {
        json (response, 200, { ohlcv: [ [ timestamp, '49900.00', '50100.00', '49800.00', '50000.00', '1.5' ] ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/account/balance') {
        assertAuth (request, body);
        json (response, 200, { balances: { BTC: { free: '1.0', used: '0.1', total: '1.1' }, USDT: { free: '1000', used: '5000', total: '6000' } } });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/orders/order-1') {
        assertAuth (request, body);
        json (response, 200, { ...order, market_id: order.market });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/orders/open') {
        assertAuth (request, body);
        json (response, 200, { orders: [ { ...order, market_id: order.market } ] });
        return;
    }
    if (request.method === 'GET' && pathname === '/api/v2/exchange/orders/closed') {
        assertAuth (request, body);
        json (response, 200, { orders: [ { ...order, market_id: order.market, status: 'filled', filled: order.amount, remaining: '0' } ] });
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
market.endpoints = { websocket: `ws://127.0.0.1:${wsAddress.port}/ws` };
wsServer.on ('connection', (socket) => {
    socket.on ('message', (raw) => {
        const message = JSON.parse (raw.toString ());
        if (message.method === 'subscribe') {
            assert.equal (message.params.length, 1);
            if (message.params[0] === '1@BOOK') {
                socket.send (JSON.stringify ({
                    schema: 'matchengine.event.v3',
                    version: 3,
                    engine_id: 'spot-btc-usdt',
                    sequence: 10,
                    event_id: 'spot-btc-usdt:10',
                    event_type: 'BOOK_UPDATED',
                    symbol_id: 1,
                    market: 'BTC/USDT',
                    timestamp_ns: timestamp * 1000000,
                    payload: {
                        bids: [ { price: '50000.00', quantity: '0.10' } ],
                        asks: [ { price: '50100.00', quantity: '0.20' } ],
                    },
                }));
                return;
            }
            if (message.params[0] === '1@TRADE') {
                socket.send (JSON.stringify ({
                    schema: 'matchengine.event.v3',
                    version: 3,
                    engine_id: 'spot-btc-usdt',
                    sequence: 11,
                    event_id: 'spot-btc-usdt:11',
                    event_type: 'TRADE_EXECUTED',
                    symbol_id: 1,
                    market: 'BTC/USDT',
                    timestamp_ns: timestamp * 1000000,
                    payload: {
                        trade_id: 'ws-trade-1',
                        buyer_order_id: 'order-1',
                        seller_order_id: 'order-2',
                        maker_order_id: 'order-2',
                        taker_order_id: 'order-1',
                        side: 'BUY',
                        liquidity: { buyer: 'TAKER', seller: 'MAKER' },
                        price: '50000.00',
                        gross_base_amount: '0.10',
                        gross_quote_amount: '5000.00',
                        buyer_fee_asset: 'BTC',
                        buyer_fee_amount: '0.001',
                        seller_fee_asset: 'USDT',
                        seller_fee_amount: '5.00',
                    },
                }));
                return;
            }
        }
        assertWsAuth (message);
        if (message.op === 'order.create') {
            if (message.params.client_order_id === 'rate-limit-client') {
                socket.send (JSON.stringify ({ op: message.op, request_id: message.request_id, ok: false, reason_code: 'RATE_LIMIT', message: 'rate limit exceeded' }));
                return;
            }
            assert.equal (message.params.schema, 'matchengine.order_command.v2');
            assert.equal (message.params.version, 2);
            assert.equal (message.params.message_type, 'ORDER');
            assert.equal (message.params.operation, 'ADD');
            assert.equal (message.params.client_order_id, 'client-1');
            assert.equal (message.params.idempotency_key, 'client-1');
            assert.equal (message.params.wallet_id, undefined);
            assert.equal (message.params.symbol_id, 1);
            assert.equal (message.params.engine_id, 'spot-btc-usdt');
            assert.equal (message.params.route_epoch, 1);
            assert.equal (message.params.market, 'BTC/USDT');
            assert.equal (message.params.side, 'BUY');
            assert.equal (message.params.order_type, 'LIMIT');
            assert.equal (message.params.quantity, '0.1');
            assert.equal (message.params.price, '50000');
            socket.send (JSON.stringify ({
                schema: 'matchengine.order_response.v2',
                version: 2,
                message_type: 'ACK',
                status: 'accepted-to-queue',
                op: message.op,
                request_id: message.request_id,
                ok: true,
                order: { ...message.params, order_id: 'order-1', status: 'accepted' },
            }));
            return;
        }
        if (message.op === 'order.cancel') {
            assert.equal (message.params.schema, 'matchengine.order_command.v2');
            assert.equal (message.params.version, 2);
            assert.equal (message.params.message_type, 'ORDER');
            assert.equal (message.params.operation, 'DELETE');
            assert.equal (message.params.client_order_id, 'client-1');
            assert.equal (message.params.wallet_id, undefined);
            assert.equal (message.params.symbol_id, 1);
            assert.equal (message.params.engine_id, 'spot-btc-usdt');
            assert.equal (message.params.route_epoch, 1);
            assert.equal (message.params.order_id, 'order-1');
            socket.send (JSON.stringify ({
                schema: 'matchengine.order_response.v2',
                version: 2,
                message_type: 'ACK',
                status: 'accepted-to-queue',
                op: message.op,
                request_id: message.request_id,
                ok: true,
                order: { ...message.params, status: 'canceled' },
            }));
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
                // Deliberately unusable: the adapter must route through the
                // Market Directory endpoint instead of this global fallback.
                public: 'ws://127.0.0.1:1/fallback',
                private: 'ws://127.0.0.1:1/fallback',
            },
        },
        options: {
            apiCredentials: {
                'spot-btc-usdt': {
                    apiKey: engineApiKey,
                    secret: engineSecret,
                },
            },
        },
    });
    exchange.fetchImplementation = fetch;

    const markets = await exchange.fetchMarkets ();
    assert.equal (markets[0].symbol, 'BTC/USDT');
    assert.equal (markets[0].maker, 0.001);
    assert.equal (markets[0].taker, 0.002);
    assert.equal (markets[0].info.engine_id, 'spot-btc-usdt');
    assert.equal (Number (markets[0].info.route_epoch), 1);
    assert.equal (markets[0].precision.amount, 0.00000001);
    assert.equal (markets[0].precision.price, 0.01);

    const currencies = await exchange.fetchCurrencies ();
    assert.equal (currencies.BTC.id, '1');
    assert.equal (currencies.BTC.precision, 0.00000001);
    assert.equal (currencies.USDT.id, '2');
    assert.equal (currencies.USDT.precision, 0.000001);

    const ticker = await exchange.fetchTicker ('BTC/USDT');
    assert.equal (ticker.symbol, 'BTC/USDT');
    assert.equal (ticker.last, 50000);

    const orderBook = await exchange.fetchOrderBook ('BTC/USDT');
    assert.equal (orderBook.bids[0][0], 49990);
    assert.equal (orderBook.asks[0][1], 0.4);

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
    assert.equal (watchedTrades[0].amount, 0.1);
    assert.equal (watchedTrades[0].cost, 5000);
    assert.equal (watchedTrades[0].order, 'order-1');
    assert.equal (watchedTrades[0].takerOrMaker, 'taker');
    assert.equal (watchedTrades[0].fee?.currency, 'BTC');
    assert.equal (watchedTrades[0].fee?.cost, 0.001);

    const watchedTicker = await exchange.watchTicker ('BTC/USDT');
    assert.equal (watchedTicker.symbol, 'BTC/USDT');
    assert.equal (watchedTicker.last, 50000);

    const historicalV2Sell = exchange.parseTrade ({
        schema: 'matchengine.event.v2',
        version: 2,
        event_id: 'spot-btc-usdt:9',
        event_type: 'TRADE_EXECUTED',
        market: 'BTC/USDT',
        timestamp_ns: timestamp * 1000000,
        payload: {
            trade_id: 'historical-v2-trade',
            buyer_order_id: 'order-1',
            seller_order_id: 'order-2',
            side: 'SELL',
            price: '50000.00',
            gross_base_amount: '0.10',
            gross_quote_amount: '5000.00',
            base_asset: 'BTC',
            quote_asset: 'USDT',
            fee_asset: { buyer_asset_id: 1, seller_asset_id: 2 },
            buyer_fee_amount: '0.001',
            seller_fee_amount: '5.00',
        },
    }, markets[0]);
    assert.equal (historicalV2Sell.order, 'order-2');
    assert.equal (historicalV2Sell.amount, 0.1);
    assert.equal (historicalV2Sell.cost, 5000);
    assert.equal (historicalV2Sell.fee?.currency, 'USDT');
    assert.equal (historicalV2Sell.fee?.cost, 5);

    assert.throws (() => exchange?.parseTrade ({
        schema: 'matchengine.event.v3',
        version: 2,
        event_type: 'TRADE_EXECUTED',
        payload: {},
    }, markets[0]), /unsupported Match Engine event schema\/version/);

    await assert.rejects (
        () => exchange.createOrder ('BTC/USDT', 'market', 'buy', 0.1),
        InvalidOrder,
    );

    const created = await exchange.createOrder ('BTC/USDT', 'limit', 'buy', 0.1, 50000, { clientOrderId: 'client-1' });
    assert.equal (created.id, 'order-1');
    assert.equal (created.clientOrderId, 'client-1');

    const canceled = await exchange.cancelOrder ('order-1', 'BTC/USDT', { clientOrderId: 'client-1' });
    assert.equal (canceled.id, 'order-1');
    assert.equal (canceled.status, 'canceled');

    const balance = await exchange.fetchBalance ();
    assert.equal (balance.BTC.free, 1);
    assert.equal (balance.USDT.used, 5000);

    const fetchedOrder = await exchange.fetchOrder ('order-1', 'BTC/USDT');
    assert.equal (fetchedOrder.id, 'order-1');
    assert.equal (fetchedOrder.symbol, 'BTC/USDT');

    const openOrders = await exchange.fetchOpenOrders ('BTC/USDT');
    assert.equal (openOrders.length, 1);
    assert.equal (openOrders[0].status, 'open');

    const closedOrders = await exchange.fetchClosedOrders ('BTC/USDT');
    assert.equal (closedOrders.length, 1);
    assert.equal (closedOrders[0].status, 'closed');

    exchange.options['orderTransport'] = 'rest';
    await assert.rejects (
        () => exchange.createOrder ('BTC/USDT', 'limit', 'buy', 0.1, 50000),
        NotSupported,
    );
    exchange.options['orderTransport'] = 'websocket';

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

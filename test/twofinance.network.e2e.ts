import assert from 'node:assert/strict';
import twofinance from '../ts/src/twofinance.js';
import { AuthenticationError } from '../ts/src/base/errors.js';

const baseURL = process.env.TWO_FINANCE_CCXT_E2E_URL;
if (!baseURL) {
    throw new Error ('TWO_FINANCE_CCXT_E2E_URL is required');
}
const matchEngineWsURL = process.env.TWO_FINANCE_MATCH_ENGINE_WS_URL;

const exchange = new twofinance ({
    apiKey: process.env.TWO_FINANCE_CCXT_E2E_API_KEY || 'test-key',
    secret: process.env.TWO_FINANCE_CCXT_E2E_SECRET || 'test-secret',
    urls: {
        api: {
            public: baseURL,
            private: baseURL,
        },
        ws: matchEngineWsURL ? {
            private: matchEngineWsURL,
        } : undefined,
    },
    options: {
        orderTransport: matchEngineWsURL ? 'websocket' : 'rest',
        orderWsTimeout: 5000,
        accountId: process.env.TWO_FINANCE_CCXT_E2E_ACCOUNT_ID || 'acct-1',
    },
});
exchange.fetchImplementation = fetch;

async function eventually<T> (fn: () => Promise<T>, predicate: (value: T) => boolean, message: string): Promise<T> {
    let lastError: unknown = undefined;
    for (let i = 0; i < 50; i++) {
        try {
            const value = await fn ();
            if (predicate (value)) {
                return value;
            }
        } catch (error) {
            lastError = error;
        }
        await new Promise ((resolve) => setTimeout (resolve, 100));
    }
    throw new Error (`${message}${lastError ? `: ${lastError}` : ''}`);
}

const markets = await exchange.fetchMarkets ();
assert.equal (markets[0].symbol, 'BTC/USDT');

const trades = await exchange.fetchTrades ('BTC/USDT');
assert.equal (trades[0].id, 'trade-1');
assert.equal (trades[0].price, 50000);
assert.equal (trades[0].amount, 0.1);

const myTrades = await exchange.fetchMyTrades ('BTC/USDT');
assert.equal (myTrades[0].id, 'trade-1');

const ohlcv = await exchange.fetchOHLCV ('BTC/USDT', '1m');
assert.equal (ohlcv.length, 1);
assert.equal (ohlcv[0][4], 50000);
assert.equal (ohlcv[0][5], 0.1);

const balance = await exchange.fetchBalance ();
assert.equal (balance.BTC.free, 1);
assert.equal (balance.USDT.used, 5000);

const created = await exchange.createOrder ('BTC/USDT', 'limit', 'buy', 0.1, 50000, { clientOrderId: 'network-e2e-client-1' });
assert.equal (created.clientOrderId, 'network-e2e-client-1');
assert.equal (created.status, 'open');

const fetched = await eventually (
    () => exchange.fetchOrder (created.id, 'BTC/USDT'),
    (order) => order.id === created.id,
    'created order was not projected',
);
assert.equal (fetched.id, created.id);

const openOrders = await eventually (
    () => exchange.fetchOpenOrders ('BTC/USDT'),
    (orders) => orders.some ((order) => order.id === created.id),
    'open order was not projected',
);
assert.ok (openOrders.some ((order) => order.id === created.id));

const orderBook = await eventually (
    () => exchange.fetchOrderBook ('BTC/USDT'),
    (book) => book.bids.some ((level) => level[0] === 50000 && level[1] === 0.1),
    'order book was not projected',
);
assert.ok (orderBook.bids.some ((level) => level[0] === 50000 && level[1] === 0.1));

const canceled = await exchange.cancelOrder (created.id, 'BTC/USDT');
assert.equal (canceled.status, 'canceled');

const closedOrders = await eventually (
    () => exchange.fetchClosedOrders ('BTC/USDT'),
    (orders) => orders.some ((order) => order.id === created.id),
    'closed order was not projected',
);
assert.ok (closedOrders.some ((order) => order.id === created.id));

const auditBatch = await exchange.publicGetApiV1ExchangeAuditBatchesBatchId ({ batch_id: 'batch-1' });
assert.equal (auditBatch.batch_id, 'batch-1');
assert.equal (auditBatch.events[0].event_id, 'spot-main-1:1');

const auditEvent = await exchange.publicGetApiV1ExchangeAuditEventsEventId ({ event_id: 'spot-main-1:1', engine_id: 'spot-main-1' });
assert.equal (auditEvent.batch_id, 'batch-1');

const auditSequence = await exchange.publicGetApiV1ExchangeAuditSequencesEngineIdSequence ({ engine_id: 'spot-main-1', sequence: 1 });
assert.equal (auditSequence.event_type, 'TRADE_EXECUTED');

const originalMilliseconds = exchange.milliseconds;
const fixedTimestamp = Date.now () + 10000;
(exchange as any).milliseconds = () => fixedTimestamp;
await exchange.fetchBalance ();
await assert.rejects (() => exchange.fetchBalance (), AuthenticationError);
(exchange as any).milliseconds = originalMilliseconds;

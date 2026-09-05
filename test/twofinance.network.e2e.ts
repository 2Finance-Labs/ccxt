import assert from 'node:assert/strict';
import twofinance from '../ts/src/twofinance.js';
import { AuthenticationError } from '../ts/src/base/errors.js';

const baseURL = process.env.TWO_FINANCE_CCXT_E2E_URL;
if (!baseURL) {
    throw new Error ('TWO_FINANCE_CCXT_E2E_URL is required');
}
const marketSymbol = process.env.TWO_FINANCE_CCXT_E2E_MARKET;
if (!marketSymbol) {
    throw new Error ('TWO_FINANCE_CCXT_E2E_MARKET is required');
}
const matchEngineWsURL = process.env.TWO_FINANCE_MATCH_ENGINE_WS_URL;
const writeEnabled = process.env.TWO_FINANCE_CCXT_E2E_ENABLE_WRITES === 'true';
const orderAmount = Number (process.env.TWO_FINANCE_CCXT_E2E_ORDER_AMOUNT || '0.1');
const orderPrice = Number (process.env.TWO_FINANCE_CCXT_E2E_ORDER_PRICE || '50000');
const apiKey = process.env.TWO_FINANCE_CCXT_E2E_API_KEY;
const secret = process.env.TWO_FINANCE_CCXT_E2E_SECRET;
const accountId = process.env.TWO_FINANCE_CCXT_E2E_ACCOUNT_ID;
const walletIdValue = process.env.TWO_FINANCE_CCXT_E2E_WALLET_ID || accountId;
const walletId = walletIdValue === undefined ? undefined : Number (walletIdValue);
const symbolIdValue = process.env.TWO_FINANCE_CCXT_E2E_SYMBOL_ID;
const symbolId = symbolIdValue === undefined ? undefined : Number (symbolIdValue);
const credentialsConfigured = apiKey !== undefined && secret !== undefined && accountId !== undefined;

const exchange = new twofinance ({
    apiKey,
    secret,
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
        accountId,
        walletId: Number.isSafeInteger (walletId) ? walletId : undefined,
        symbolIds: Number.isSafeInteger (symbolId) ? { [marketSymbol]: symbolId } : {},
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
const selectedMarket = markets.find ((item) => item.symbol === marketSymbol);
assert.ok (selectedMarket, `${marketSymbol} was not returned by fetchMarkets`);
assert.equal (selectedMarket.active, true);
assert.equal (selectedMarket.precision.amount, 6);
assert.equal (selectedMarket.precision.price, 6);

const trades = await exchange.fetchTrades (marketSymbol);
assert.ok (trades.every ((trade) => trade.symbol === marketSymbol));

const ohlcv = await exchange.fetchOHLCV (marketSymbol, '1m');
assert.ok (ohlcv.every ((candle) => candle.length === 6));

if (credentialsConfigured) {
    const myTrades = await exchange.fetchMyTrades (marketSymbol);
    assert.ok (myTrades.every ((trade) => trade.symbol === marketSymbol));
    const balance = await exchange.fetchBalance ();
    assert.ok (balance[selectedMarket.base] !== undefined);
    assert.ok (balance[selectedMarket.quote] !== undefined);
}

const initialOrderBook = await exchange.fetchOrderBook (marketSymbol);
assert.equal (initialOrderBook.symbol, marketSymbol);

if (writeEnabled) {
    if (!credentialsConfigured) {
        throw new Error ('write E2E requires explicit API key, secret and test account ID');
    }
    if (matchEngineWsURL && (!Number.isSafeInteger (walletId) || !Number.isSafeInteger (symbolId))) {
        throw new Error ('Match Engine write E2E requires numeric TWO_FINANCE_CCXT_E2E_WALLET_ID and TWO_FINANCE_CCXT_E2E_SYMBOL_ID');
    }
    const created = await exchange.createOrder (marketSymbol, 'limit', 'buy', orderAmount, orderPrice, { clientOrderId: 'network-e2e-client-1' });
    try {
        assert.equal (created.clientOrderId, 'network-e2e-client-1');
        assert.equal (created.status, 'open');
        const fetched = await eventually (
            () => exchange.fetchOrder (created.id, marketSymbol),
            (order) => order.id === created.id,
            'created order was not projected',
        );
        assert.equal (fetched.id, created.id);
        const openOrders = await eventually (
            () => exchange.fetchOpenOrders (marketSymbol),
            (orders) => orders.some ((order) => order.id === created.id),
            'open order was not projected',
        );
        assert.ok (openOrders.some ((order) => order.id === created.id));
        const orderBook = await eventually (
            () => exchange.fetchOrderBook (marketSymbol),
            (book) => book.bids.some ((level) => level[0] === orderPrice && level[1] === orderAmount),
            'order book was not projected',
        );
        assert.ok (orderBook.bids.some ((level) => level[0] === orderPrice && level[1] === orderAmount));
    } finally {
        await exchange.cancelOrder (created.id, marketSymbol);
    }
    const closedOrders = await eventually (
        () => exchange.fetchClosedOrders (marketSymbol),
        (orders) => orders.some ((order) => order.id === created.id),
        'closed order was not projected',
    );
    assert.ok (closedOrders.some ((order) => order.id === created.id));
}

const auditEngineId = process.env.TWO_FINANCE_CCXT_E2E_ENGINE_ID;
const auditBatchId = process.env.TWO_FINANCE_CCXT_E2E_BATCH_ID;
const auditEventId = process.env.TWO_FINANCE_CCXT_E2E_EVENT_ID;
if (auditEngineId && auditBatchId && auditEventId) {
    const auditBatch = await exchange.publicGetApiV2ExchangeAuditBatchesBatchId ({ batch_id: auditBatchId });
    assert.equal (auditBatch.batch_id, auditBatchId);
    assert.ok (auditBatch.events.some ((event) => event.event_id === auditEventId));
    const auditEvent = await exchange.publicGetApiV2ExchangeAuditEventsEventId ({ event_id: auditEventId, engine_id: auditEngineId });
    assert.equal (auditEvent.batch_id, auditBatchId);
    const sequence = Number (auditEvent.sequence);
    const auditSequence = await exchange.publicGetApiV2ExchangeAuditSequencesEngineIdSequence ({ engine_id: auditEngineId, sequence });
    assert.equal (auditSequence.event_id, auditEventId);
}

if (credentialsConfigured && process.env.TWO_FINANCE_CCXT_E2E_TEST_REPLAY === 'true') {
    const originalMilliseconds = exchange.milliseconds;
    const fixedTimestamp = Date.now () + 10000;
    (exchange as any).milliseconds = () => fixedTimestamp;
    await exchange.fetchBalance ();
    await assert.rejects (() => exchange.fetchBalance (), AuthenticationError);
    (exchange as any).milliseconds = originalMilliseconds;
}

// ---------------------------------------------------------------------------

import twofinanceRest from '../twofinance.js';
import { ArgumentsRequired, AuthenticationError, ExchangeError } from '../base/errors.js';
import { ArrayCache, ArrayCacheBySymbolById } from '../base/ws/Cache.js';
import Client from '../base/ws/Client.js';
import type { Balances, Dict, Int, Market, Num, Order, OrderBook, OrderSide, OrderType, Str, Ticker, Trade } from '../base/types.js';

// ---------------------------------------------------------------------------

/**
 * @class twofinance
 * @augments twofinanceRest
 */
export default class twofinance extends twofinanceRest {
    describe (): any {
        return this.deepExtend (super.describe (), {
            'has': {
                'ws': true,
                'createOrderWs': false,
                'cancelOrderWs': false,
                'watchBalance': true,
                'watchMyTrades': true,
                'watchOrderBook': true,
                'watchOrders': true,
                'watchTicker': true,
                'watchTrades': true,
            },
            'options': {
                'ordersLimit': 1000,
                'tradesLimit': 1000,
                'wsSequences': {},
                'wsWalletIds': {},
                'wsToken': undefined,
            },
        });
    }

    /**
     * @ignore
     */
    marketWebSocketUrl (market: Market): string {
        const info = this.safeDict (market, 'info', {});
        const endpoints = this.safeDict (info, 'endpoints', {});
        let url = this.safeString (endpoints, 'websocket');
        if (url === undefined) {
            throw new ExchangeError (this.id + ' Market Directory route has no websocket endpoint for ' + market['symbol']);
        }
        if (url.indexOf ('https://') === 0) {
            url = 'wss://' + url.slice (8);
        } else if (url.indexOf ('http://') === 0) {
            url = 'ws://' + url.slice (7);
        } else if (url.indexOf ('/') === 0) {
            const base = this.urls['api']['public'];
            let wsBase = 'ws://' + base.slice (7);
            if (base.indexOf ('https://') === 0) {
                wsBase = 'wss://' + base.slice (8);
            }
            url = wsBase + url;
        }
        if (url.indexOf ('ws://') !== 0 && url.indexOf ('wss://') !== 0) {
            throw new ExchangeError (this.id + ' invalid Market Directory websocket endpoint for ' + market['symbol']);
        }
        return url;
    }

    /**
     * @ignore
     */
    assertChannelCapability (market: Market, channel: string) {
        const info = this.safeDict (market, 'info', {});
        const capabilities = this.safeDict (info, 'capabilities', {});
        const channels = this.safeList (capabilities, 'channels', []);
        const channelsLength = channels.length;
        if (channelsLength > 0 && !this.inArray (channel, channels)) {
            throw new ExchangeError (this.id + ' ' + channel + ' is not advertised by Market Directory for ' + market['symbol']);
        }
    }

    /**
     * @ignore
     */
    async watchPublic (market: Market, channel: string, messageHash: string, params = {}) {
        this.assertChannelCapability (market, channel);
        const symbolId = this.matchEngineSymbolId (market, params);
        if (symbolId === undefined) {
            throw new ExchangeError (this.id + ' Market Directory route has no symbol_id for ' + market['symbol']);
        }
        params = this.omit (params, [ 'symbolId', 'symbol_id' ]);
        const url = this.marketWebSocketUrl (market);
        const subscriptionHash = channel + ':' + market['id'];
        const request: Dict = {
            'method': 'subscribe',
            'params': [ symbolId.toString () + '@' + channel ],
        };
        return await this.watch (url, messageHash, this.extend (request, params), subscriptionHash);
    }

    /**
     * @method
     * @name twofinance#watchOrderBook
     * @description watches signed V3 market-data order book events
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {string} symbol unified market symbol
     * @param {int} [limit] maximum number of order book levels
     * @param {object} [params] exchange-specific parameters
     * @param {int} [params.symbolId] override the Market Directory symbol id
     * @returns {object} an [order book structure](https://docs.ccxt.com/#/?id=order-book-structure)
     */
    async watchOrderBook (symbol: string, limit: Int = undefined, params = {}): Promise<OrderBook> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const messageHash = 'orderbook:' + market['id'];
        const orderbook = await this.watchPublic (market, 'BOOK', messageHash, params);
        return orderbook.limit ();
    }

    /**
     * @method
     * @name twofinance#watchTrades
     * @description watches signed V3 public trade events
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {string} symbol unified market symbol
     * @param {int} [since] earliest trade timestamp in ms
     * @param {int} [limit] maximum number of trades
     * @param {object} [params] exchange-specific parameters
     * @param {int} [params.symbolId] override the Market Directory symbol id
     * @returns {object[]} a list of [trade structures](https://docs.ccxt.com/#/?id=trade-structure)
     */
    async watchTrades (symbol: string, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const messageHash = 'trades:' + market['id'];
        const trades = await this.watchPublic (market, 'TRADE', messageHash, params);
        if (this.newUpdates) {
            limit = trades.getLimit (market['symbol'], limit);
        }
        return this.filterBySymbolSinceLimit (trades, market['symbol'], since, limit, true);
    }

    /**
     * @method
     * @name twofinance#watchTicker
     * @description watches the latest ticker derived from signed V3 trade events
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {string} symbol unified market symbol
     * @param {object} [params] exchange-specific parameters
     * @param {int} [params.symbolId] override the Market Directory symbol id
     * @returns {object} a [ticker structure](https://docs.ccxt.com/#/?id=ticker-structure)
     */
    async watchTicker (symbol: string, params = {}): Promise<Ticker> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        return await this.watchPublic (market, 'TRADE', 'ticker:' + market['id'], params);
    }

    /**
     * @ignore
     */
    privateMarket (symbol: Str, params = {}): Market {
        const paramSymbol = this.safeString (params, 'symbol');
        if (symbol === undefined) {
            symbol = paramSymbol;
        }
        if (symbol === undefined) {
            throw new ArgumentsRequired (this.id + ' private WebSocket subscriptions require a symbol to select the authoritative Match Engine route');
        }
        return this.market (symbol);
    }

    /**
     * @ignore
     */
    async resolveWalletId (market: Market, params = {}): Promise<Int> {
        let walletId = this.safeIntegerN (params, [ 'walletId', 'wallet_id' ]);
        const info = this.safeDict (market, 'info', {});
        const engineId = this.safeString (info, 'engine_id');
        const walletIds = this.safeDict (this.options, 'wsWalletIds', {});
        if (walletId === undefined) {
            walletId = this.safeInteger2 (walletIds, engineId, market['id']);
        }
        if (walletId === undefined) {
            const balance = await this.fetchBalance ();
            const raw = this.safeDict (balance, 'info', {});
            const balances = this.safeDict2 (raw, 'balances', 'assets', {});
            const assets = Object.keys (balances);
            for (let i = 0; i < assets.length; i++) {
                const entry = this.safeDict (balances, assets[i], {});
                if (this.safeString (entry, 'engine_id') === engineId) {
                    walletId = this.safeInteger (entry, 'wallet_id');
                    break;
                }
            }
        }
        if (walletId === undefined) {
            throw new ArgumentsRequired (this.id + ' could not discover wallet_id for ' + market['symbol'] + '; pass params.walletId');
        }
        walletIds[engineId] = walletId;
        this.options['wsWalletIds'] = walletIds;
        return walletId;
    }

    /**
     * @ignore
     */
    async authenticate (url: string, params = {}) {
        const client = this.client (url);
        const messageHash = 'authenticated';
        const future = client.reusableFuture (messageHash);
        if (!(messageHash in client.subscriptions)) {
            const accessToken = this.safeString (params, 'accessToken', this.safeString (this.options, 'wsToken', this.token));
            if (accessToken === undefined) {
                throw new AuthenticationError (this.id + ' private WebSocket streams require token or options.wsToken');
            }
            this.watch (url, messageHash, {
                'message_type': 'AUTH',
                'access_token': accessToken,
            }, messageHash, {});
        }
        return await future;
    }

    /**
     * @ignore
     */
    async watchPrivate (market: Market, kind: string, params = {}) {
        const url = this.marketWebSocketUrl (market);
        const authParams = this.omit (params, [ 'symbol', 'walletId', 'wallet_id' ]);
        await this.authenticate (url, authParams);
        const walletId = await this.resolveWalletId (market, params);
        const subscriptionHash = 'private:' + market['id'];
        const messageHash = kind + ':' + market['id'];
        const request: Dict = {
            'method': 'subscribe',
            'params': [ walletId.toString () + '@PRIVATE' ],
        };
        params = this.omit (params, [ 'symbol', 'walletId', 'wallet_id', 'accessToken' ]);
        return await this.watch (url, messageHash, this.extend (request, params), subscriptionHash);
    }

    /**
     * @method
     * @name twofinance#watchOrders
     * @description watches the full order lifecycle on the account-bound private stream
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {string} symbol unified market symbol
     * @param {int} [since] earliest order timestamp in ms
     * @param {int} [limit] maximum number of orders
     * @param {object} [params] exchange-specific parameters
     * @param {string} [params.accessToken] private-stream bearer token
     * @param {int} [params.walletId] operational wallet id when it cannot be discovered from REST
     * @returns {object[]} a list of [order structures](https://docs.ccxt.com/#/?id=order-structure)
     */
    async watchOrders (symbol: Str = undefined, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Order[]> {
        await this.loadMarkets ();
        const market = this.privateMarket (symbol, params);
        const orders = await this.watchPrivate (market, 'orders', params);
        if (this.newUpdates) {
            limit = orders.getLimit (market['symbol'], limit);
        }
        return this.filterBySymbolSinceLimit (orders, market['symbol'], since, limit, true);
    }

    /**
     * @method
     * @name twofinance#watchMyTrades
     * @description watches account-bound private trade events
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {string} symbol unified market symbol
     * @param {int} [since] earliest trade timestamp in ms
     * @param {int} [limit] maximum number of trades
     * @param {object} [params] exchange-specific parameters
     * @param {string} [params.accessToken] private-stream bearer token
     * @param {int} [params.walletId] operational wallet id when it cannot be discovered from REST
     * @returns {object[]} a list of [trade structures](https://docs.ccxt.com/#/?id=trade-structure)
     */
    async watchMyTrades (symbol: Str = undefined, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const market = this.privateMarket (symbol, params);
        const trades = await this.watchPrivate (market, 'myTrades', params);
        if (this.newUpdates) {
            limit = trades.getLimit (market['symbol'], limit);
        }
        return this.filterBySymbolSinceLimit (trades, market['symbol'], since, limit, true);
    }

    /**
     * @method
     * @name twofinance#watchBalance
     * @description watches account-bound operational balance events
     * @see https://gitlab.com/2finance/2finance-matchengine
     * @param {object} [params] exchange-specific parameters
     * @param {string} params.symbol unified market symbol used to select the authoritative route
     * @param {string} [params.accessToken] private-stream bearer token
     * @param {int} [params.walletId] operational wallet id when it cannot be discovered from REST
     * @returns {object} a [balance structure](https://docs.ccxt.com/#/?id=balance-structure)
     */
    async watchBalance (params = {}): Promise<Balances> {
        await this.loadMarkets ();
        const market = this.privateMarket (undefined, params);
        return await this.watchPrivate (market, 'balance', params);
    }

    /**
     * @method
     * @name twofinance#createOrder
     * @description creates an idempotent order over REST and correlates it with private WebSocket lifecycle events
     * @see https://gitlab.com/2finance/2finance-network
     * @param {string} symbol unified market symbol
     * @param {string} type order type
     * @param {string} side buy or sell
     * @param {float} amount amount of base currency to trade
     * @param {float} [price] price per unit of base currency for limit orders
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @param {string} [params.clientOrderId] idempotent client order identifier
     * @param {string} [params.idempotencyKey] idempotency key sent to the Match Engine
     * @param {string} [params.timeInForce] GTC, IOC or FOK when supported by the market
     * @returns {object} an [order structure](https://docs.ccxt.com/#/?id=order-structure)
     */
    async createOrder (symbol: string, type: OrderType, side: OrderSide, amount: Num, price: Num = undefined, params = {}): Promise<Order> {
        const order = await super.createOrder (symbol, type, side, amount, price, params);
        if (this.orders === undefined) {
            const limit = this.safeInteger (this.options, 'ordersLimit', 1000);
            this.orders = new ArrayCacheBySymbolById (limit);
        }
        this.orders.append (order);
        return order;
    }

    /**
     * @method
     * @name twofinance#cancelOrder
     * @description queues an idempotent cancellation over REST and correlates it with private WebSocket lifecycle events
     * @see https://gitlab.com/2finance/2finance-network
     * @param {string} id order id
     * @param {string} [symbol] unified market symbol
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @param {string} [params.clientOrderId] client order identifier used for correlation
     * @param {string} [params.idempotencyKey] idempotency key sent to the Match Engine
     * @returns {object} an [order structure](https://docs.ccxt.com/#/?id=order-structure)
     */
    async cancelOrder (id: string, symbol: Str = undefined, params = {}): Promise<Order> {
        const order = await super.cancelOrder (id, symbol, params);
        if (this.orders === undefined) {
            const limit = this.safeInteger (this.options, 'ordersLimit', 1000);
            this.orders = new ArrayCacheBySymbolById (limit);
        }
        this.orders.append (order);
        return order;
    }

    /**
     * @ignore
     */
    sequenceIsValid (client: Client, message: Dict, channel: string, market: Market): boolean {
        const sequence = this.safeInteger (message, 'sequence');
        if (sequence === undefined) {
            throw new ExchangeError (this.id + ' V3 event has no sequence');
        }
        const previous = this.safeInteger (message, 'previous_sequence');
        const engineId = this.safeString (message, 'engine_id');
        const key = engineId + ':' + channel;
        const sequences = this.safeDict (this.options, 'wsSequences', {});
        const last = this.safeInteger (sequences, key);
        if (last !== undefined && sequence <= last) {
            return false;
        }
        if (last !== undefined && previous !== undefined && previous !== last) {
            const error = new ExchangeError (this.id + ' sequence gap on ' + key + ': expected previous_sequence ' + last.toString () + ', received ' + previous.toString ());
            const hashes = [ 'orderbook:', 'trades:', 'ticker:', 'orders:', 'myTrades:', 'balance:' ];
            for (let i = 0; i < hashes.length; i++) {
                client.reject (error, hashes[i] + market['id']);
            }
            delete sequences[key];
            if (channel === 'BOOK') {
                delete this.orderbooks[market['symbol']];
            }
            return false;
        }
        sequences[key] = sequence;
        this.options['wsSequences'] = sequences;
        return true;
    }

    /**
     * @ignore
     */
    handleOrderBook (client: Client, message: Dict, market: Market) {
        if (!this.sequenceIsValid (client, message, 'BOOK', market)) {
            return;
        }
        const event = this.normalizeMatchEngineEvent (message);
        let bids = this.safeList (event, 'bids');
        let asks = this.safeList (event, 'asks');
        if (bids === undefined) {
            const bidPrice = this.safeValue (event, 'best_bid_price');
            const bidAmount = this.safeValueN (event, [ 'best_bid_quantity', 'best_bid_amount' ]);
            bids = [];
            if (bidPrice !== undefined && bidAmount !== undefined) {
                bids = [ [ bidPrice, bidAmount ] ];
            }
        }
        if (asks === undefined) {
            const askPrice = this.safeValue (event, 'best_ask_price');
            const askAmount = this.safeValueN (event, [ 'best_ask_quantity', 'best_ask_amount' ]);
            asks = [];
            if (askPrice !== undefined && askAmount !== undefined) {
                asks = [ [ askPrice, askAmount ] ];
            }
        }
        const timestamp = this.matchEngineTimestamp (event);
        const parsed = this.parseOrderBook ({ 'bids': bids, 'asks': asks }, market['symbol'], timestamp);
        parsed['nonce'] = this.safeInteger (message, 'sequence');
        const orderbook = this.orderBook (parsed);
        this.orderbooks[market['symbol']] = orderbook;
        client.resolve (orderbook, 'orderbook:' + market['id']);
    }

    /**
     * @ignore
     */
    handlePublicTrade (client: Client, message: Dict, market: Market) {
        if (!this.sequenceIsValid (client, message, 'TRADE', market)) {
            return;
        }
        const trade = this.parseTrade (message, market);
        if (this.trades === undefined) {
            this.trades = {};
        }
        if (!(market['symbol'] in this.trades)) {
            this.trades[market['symbol']] = new ArrayCache (this.safeInteger (this.options, 'tradesLimit', 1000));
        }
        const stored = this.trades[market['symbol']];
        stored.append (trade);
        client.resolve (stored, 'trades:' + market['id']);
        const ticker = this.safeTicker ({
            'symbol': market['symbol'],
            'timestamp': trade['timestamp'],
            'datetime': trade['datetime'],
            'last': trade['price'],
            'close': trade['price'],
            'info': message,
        }, market);
        this.tickers[market['symbol']] = ticker;
        client.resolve (ticker, 'ticker:' + market['id']);
    }

    /**
     * @ignore
     */
    handlePrivateTrade (client: Client, message: Dict, market: Market) {
        if (!this.sequenceIsValid (client, message, 'PRIVATE', market)) {
            return;
        }
        const payload = this.safeDict (message, 'payload', {});
        let side: Str = undefined;
        if (this.orders !== undefined) {
            const bySymbol = this.safeDict (this.orders.hashmap, market['symbol'], {});
            const buyerOrderId = this.safeString (payload, 'buyer_order_id');
            const sellerOrderId = this.safeString (payload, 'seller_order_id');
            if (buyerOrderId !== undefined && (buyerOrderId in bySymbol)) {
                side = 'buy';
            } else if (sellerOrderId !== undefined && (sellerOrderId in bySymbol)) {
                side = 'sell';
            }
        }
        if (side === undefined) {
            const walletId = this.safeString (message, 'wallet_id');
            const buyerWalletId = this.safeString (payload, 'buyer_wallet_id');
            const sellerWalletId = this.safeString (payload, 'seller_wallet_id');
            if (walletId !== undefined && walletId === buyerWalletId) {
                side = 'buy';
            } else if (walletId !== undefined && walletId === sellerWalletId) {
                side = 'sell';
            }
        }
        const enriched = this.deepExtend (message, { 'payload': { 'side': side }});
        const trade = this.parseTrade (enriched, market);
        if (this.myTrades === undefined) {
            this.myTrades = new ArrayCache (this.safeInteger (this.options, 'tradesLimit', 1000));
        }
        this.myTrades.append (trade);
        client.resolve (this.myTrades, 'myTrades:' + market['id']);
    }

    /**
     * @ignore
     */
    handleOrder (client: Client, message: Dict, market: Market) {
        if (!this.sequenceIsValid (client, message, 'PRIVATE', market)) {
            return;
        }
        const event = this.normalizeMatchEngineEvent (message);
        const id = this.safeString2 (event, 'order_id', 'id');
        let merged = event;
        if (this.orders !== undefined && id !== undefined) {
            const bySymbol = this.safeDict (this.orders.hashmap, market['symbol'], {});
            let previous = this.safeDict (bySymbol, id);
            if (previous === undefined) {
                const clientOrderId = this.safeString (event, 'client_order_id');
                const cachedIds = Object.keys (bySymbol);
                for (let i = 0; i < cachedIds.length; i++) {
                    const candidate = this.safeDict (bySymbol, cachedIds[i]);
                    if (clientOrderId !== undefined && this.safeString (candidate, 'clientOrderId') === clientOrderId) {
                        previous = candidate;
                        break;
                    }
                }
            }
            if (previous !== undefined) {
                merged = this.extend ({
                    'order_id': previous['id'],
                    'client_order_id': previous['clientOrderId'],
                    'market': market['id'],
                    'side': previous['side'],
                    'order_type': previous['type'],
                    'price': previous['price'],
                    'quantity': previous['amount'],
                    'executed_quantity': previous['filled'],
                    'leaves_quantity': previous['remaining'],
                    'timestamp_ms': previous['timestamp'],
                }, event);
            }
        }
        const order = this.parseOrder (merged, market);
        if (this.orders === undefined) {
            const limit = this.safeInteger (this.options, 'ordersLimit', 1000);
            this.orders = new ArrayCacheBySymbolById (limit);
        }
        this.orders.append (order);
        client.resolve (this.orders, 'orders:' + market['id']);
    }

    /**
     * @ignore
     */
    handleBalance (client: Client, message: Dict, market: Market) {
        if (!this.sequenceIsValid (client, message, 'PRIVATE', market)) {
            return;
        }
        const payload = this.safeDict (message, 'payload', {});
        const balances = this.safeList (payload, 'balances');
        const rawBalances: Dict = {};
        if (balances !== undefined) {
            for (let i = 0; i < balances.length; i++) {
                const balance = this.safeDict (balances, i, {});
                const asset = this.safeString (balance, 'asset');
                if (asset !== undefined) {
                    rawBalances[asset] = balance;
                }
            }
        } else {
            const balance = this.safeDict (payload, 'balance', payload);
            const asset = this.safeString (balance, 'asset');
            if (asset !== undefined) {
                rawBalances[asset] = balance;
            }
        }
        const parsed = this.parseOperationalBalance ({ 'balances': rawBalances, 'event': message });
        this.balance = this.deepExtend (this.balance, parsed);
        client.resolve (this.balance, 'balance:' + market['id']);
    }

    /**
     * @ignore
     */
    handleAuthentication (client: Client, message: Dict) {
        const ok = this.safeBool (message, 'ok', this.safeString (message, 'status') === 'OK');
        if (ok) {
            const future = this.safeValue (client.futures, 'authenticated');
            future.resolve (true);
            return;
        }
        delete client.subscriptions['authenticated'];
        const error = new AuthenticationError (this.id + ' ' + this.json (message));
        client.reject (error, 'authenticated');
    }

    /**
     * @ignore
     */
    handleErrorMessage (client: Client, message: Dict): boolean {
        const reasonCode = this.safeStringN (message, [ 'reason_code', 'code' ]);
        if (reasonCode === undefined) {
            return false;
        }
        const feedback: string = this.id + ' ' + this.json (message);
        const error = new ExchangeError ((feedback as string));
        client.reject (error);
        return true;
    }

    /**
     * @ignore
     */
    handleMessage (client: Client, rawMessage) {
        let message = rawMessage;
        if (typeof rawMessage === 'string') {
            message = JSON.parse (rawMessage);
        }
        if (this.safeString (message, 'message_type') === 'AUTH_ACK') {
            this.handleAuthentication (client, message);
            return;
        }
        if (this.handleErrorMessage (client, message)) {
            return;
        }
        const schema = this.safeString (message, 'schema');
        if (schema !== 'matchengine.ws_event.v1') {
            return;
        }
        const version = this.safeInteger (message, 'version');
        if (version !== 1) {
            throw new ExchangeError (this.id + ' unsupported WebSocket event version ' + version.toString ());
        }
        const market = this.marketFromMatchEngineMessage (message);
        const eventType = this.safeString (message, 'event_type', '');
        const stream = this.safeStringUpper (message, 'stream', 'PUBLIC');
        if (eventType.indexOf ('BOOK_') === 0) {
            this.handleOrderBook (client, message, market);
        } else if (eventType.indexOf ('ORDER_') === 0) {
            this.handleOrder (client, message, market);
        } else if (eventType.indexOf ('BALANCE_') === 0) {
            this.handleBalance (client, message, market);
        } else if (eventType === 'TRADE_EXECUTED' && stream === 'PRIVATE') {
            this.handlePrivateTrade (client, message, market);
        } else if (eventType === 'TRADE_EXECUTED') {
            this.handlePublicTrade (client, message, market);
        }
    }
}

// ----------------------------------------------------------------------------

import { sha256 } from '@noble/hashes/sha2.js';
import Exchange from './abstract/twofinance.js';
import { AuthenticationError, BadSymbol, DuplicateOrderId, ExchangeError, ExchangeNotAvailable, InsufficientFunds, InvalidOrder, NetworkError, OrderNotFound, PermissionDenied, RateLimitExceeded, RequestTimeout } from './base/errors.js';
import { DECIMAL_PLACES } from './base/functions/number.js';
import { ArrayCache } from './base/ws/Cache.js';
import type { Balances, Dict, Int, Market, MarketType, Num, OHLCV, Order, OrderBook, OrderSide, OrderType, Str, Ticker, Trade, int, NullableDict } from './base/types.js';

// ----------------------------------------------------------------------------

/**
 * @class twofinance
 * @augments Exchange
 */
export default class twofinance extends Exchange {
    describe (): any {
        return this.deepExtend (super.describe (), {
            'id': 'twofinance',
            'name': '2Finance',
            'countries': [],
            'rateLimit': 100,
            'version': 'v2',
            'precisionMode': DECIMAL_PLACES,
            'has': {
                'CORS': true,
                'spot': true,
                'margin': false,
                'swap': false,
                'future': false,
                'option': false,
                'cancelOrder': true,
                'createOrder': true,
                'fetchBalance': true,
                'fetchClosedOrders': true,
                'fetchMarkets': true,
                'fetchMyTrades': true,
                'fetchOHLCV': true,
                'fetchOpenOrders': true,
                'fetchOrder': true,
                'fetchOrderBook': true,
                'fetchTicker': true,
                'fetchTime': true,
                'fetchTrades': true,
                'watchOrderBook': true,
                'watchTicker': true,
                'watchTrades': true,
            },
            'timeframes': {
                '1m': '1m',
                '5m': '5m',
                '15m': '15m',
                '1h': '1h',
                '1d': '1d',
            },
            'urls': {
                'logo': undefined,
                'api': {
                    'public': 'http://127.0.0.1:8080',
                    'private': 'http://127.0.0.1:8080',
                },
                'ws': {
                    'public': 'ws://127.0.0.1:18081/ws',
                    'private': 'ws://127.0.0.1:18081/ws',
                },
                'www': 'https://2finance.io',
                'doc': [
                    'https://gitlab.com/2finance/2finance-network',
                ],
            },
            'requiredCredentials': {
                'apiKey': true,
                'secret': true,
            },
            'api': {
                'public': {
                    'get': {
                        'api/v2/exchange/markets': 1,
                        'api/v2/exchange/markets/{market}': 1,
                        'api/v2/exchange/markets/{market}/ticker': 1,
                        'api/v2/exchange/markets/{market}/orderbook': 1,
                        'api/v2/exchange/markets/{market}/trades': 1,
                        'api/v2/exchange/markets/{market}/ohlcv': 1,
                        'api/v2/exchange/time': 1,
                        'api/v2/exchange/status': 1,
                        'api/v2/exchange/audit/batches/{batch_id}': 1,
                        'api/v2/exchange/audit/events/{event_id}': 1,
                        'api/v2/exchange/audit/sequences/{engine_id}/{sequence}': 1,
                        'api/v2/exchange/recovery/{engine_id}': 1,
                    },
                },
                'private': {
                    'get': {
                        'api/v2/exchange/account/balance': 1,
                        'api/v2/exchange/orders/{order_id}': 1,
                        'api/v2/exchange/orders/open': 1,
                        'api/v2/exchange/orders/closed': 1,
                        'api/v2/exchange/my/trades': 1,
                    },
                    'post': {
                        'api/v2/exchange/orders': 1,
                    },
                    'delete': {
                        'api/v2/exchange/orders/{order_id}': 1,
                    },
                },
            },
            'fees': {
                'trading': {
                    'maker': 0,
                    'taker': 0,
                },
            },
            'exceptions': {
                'exact': {
                    'invalid_symbol': BadSymbol,
                    'invalid_order': InvalidOrder,
                    'order_not_found': OrderNotFound,
                    'duplicate_order': DuplicateOrderId,
                    'insufficient_funds': InsufficientFunds,
                    'auth_failed': AuthenticationError,
                    'permission_denied': PermissionDenied,
                    'rate_limit': RateLimitExceeded,
                    'temporarily_unavailable': ExchangeNotAvailable,
                    'timeout': RequestTimeout,
                },
            },
            'options': {
                'fetchRetryAttempts': 2,
                'fetchRetryDelay': 250,
                'orderTransport': 'websocket',
                'orderWsTimeout': 10000,
                'accountId': undefined,
                'tradesLimit': 1000,
            },
        });
    }

    encodeMarketId (marketId: string): string {
        return encodeURIComponent (marketId);
    }

    parseMarket (market: Dict): Market {
        const id = this.safeString2 (market, 'id', 'market');
        const symbol = this.safeString (market, 'symbol', id);
        const parts = symbol.split ('/');
        const base = this.safeString (market, 'base', this.safeString (parts, 0));
        const quote = this.safeString (market, 'quote', this.safeString (parts, 1));
        const type = this.safeString (market, 'type', 'spot') as MarketType;
        const precision = this.safeDict (market, 'precision', {});
        return {
            'id': id,
            'symbol': symbol,
            'base': base,
            'quote': quote,
            'settle': undefined,
            'baseId': this.safeString (market, 'base_id', base),
            'quoteId': this.safeString (market, 'quote_id', quote),
            'settleId': undefined,
            'type': type,
            'spot': this.safeBool (market, 'spot', true),
            'margin': false,
            'swap': false,
            'future': false,
            'option': false,
            'active': this.safeBool (market, 'active', true),
            'contract': false,
            'linear': undefined,
            'inverse': undefined,
            'taker': this.safeNumber (market, 'taker'),
            'maker': this.safeNumber (market, 'maker'),
            'contractSize': undefined,
            'expiry': undefined,
            'expiryDatetime': undefined,
            'strike': undefined,
            'optionType': undefined,
            'precision': {
                'amount': this.safeInteger (precision, 'amount'),
                'price': this.safeInteger (precision, 'price'),
            },
            'limits': this.safeValue (market, 'limits', {}),
            'created': undefined,
            'info': market,
        };
    }

    async fetchMarkets (params = {}): Promise<Market[]> {
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeMarkets', params);
        const markets = this.safeList (response, 'markets', response);
        return this.parseMarkets (markets);
    }

    async fetchTime (params = {}): Promise<Int> {
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeTime', params);
        return this.safeInteger2 (response, 'timestamp_ms', 'server_time');
    }

    parseTicker (ticker: Dict, market: Market = undefined): Ticker {
        const marketId = this.safeString2 (ticker, 'market', 'symbol');
        market = this.safeMarket (marketId, market);
        const timestamp = this.safeInteger2 (ticker, 'timestamp_ms', 'timestamp');
        const last = this.safeString2 (ticker, 'last', 'close');
        return this.safeTicker ({
            'symbol': market['symbol'],
            'timestamp': timestamp,
            'datetime': this.iso8601 (timestamp),
            'high': this.safeString (ticker, 'high'),
            'low': this.safeString (ticker, 'low'),
            'bid': this.safeString (ticker, 'bid'),
            'bidVolume': this.safeString (ticker, 'bid_volume'),
            'ask': this.safeString (ticker, 'ask'),
            'askVolume': this.safeString (ticker, 'ask_volume'),
            'vwap': this.safeString (ticker, 'vwap'),
            'open': this.safeString (ticker, 'open'),
            'close': last,
            'last': last,
            'previousClose': undefined,
            'change': this.safeString (ticker, 'change'),
            'percentage': this.safeString (ticker, 'percentage'),
            'average': undefined,
            'baseVolume': this.safeString2 (ticker, 'base_volume', 'volume'),
            'quoteVolume': this.safeString (ticker, 'quote_volume'),
            'info': ticker,
        }, market);
    }

    async fetchTicker (symbol: string, params = {}): Promise<Ticker> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeMarketsMarketTicker', this.extend ({ 'market': this.encodeMarketId (market['id']) }, params));
        return this.parseTicker (response, market);
    }

    async watchTicker (symbol: string, params = {}): Promise<Ticker> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const messageHash = 'ticker:' + market['id'];
        const ticker = await this.watchMarketData ('ticker', market, messageHash, params);
        return ticker;
    }

    async fetchOrderBook (symbol: string, limit: Int = undefined, params = {}): Promise<OrderBook> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = { 'market': this.encodeMarketId (market['id']) };
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeMarketsMarketOrderbook', this.extend (request, params));
        const timestamp = this.safeInteger2 (response, 'timestamp_ms', 'timestamp');
        return this.parseOrderBook (response, market['symbol'], timestamp, 'bids', 'asks', 'price', 'amount');
    }

    async watchOrderBook (symbol: string, limit: Int = undefined, params = {}): Promise<OrderBook> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const messageHash = 'orderbook:' + market['id'];
        const orderbook = await this.watchMarketData ('orderbook', market, messageHash, params);
        return orderbook.limit ();
    }

    parseTrade (trade: Dict, market: Market = undefined): Trade {
        const marketId = this.safeString2 (trade, 'market', 'symbol');
        market = this.safeMarket (marketId, market);
        const timestamp = this.safeInteger2 (trade, 'timestamp_ms', 'timestamp');
        const price = this.safeString (trade, 'price');
        const amount = this.safeString2 (trade, 'amount', 'base_amount');
        const cost = this.safeString2 (trade, 'cost', 'quote_amount');
        const feeCost = this.safeString (trade, 'fee_amount');
        let fee = undefined;
        if (feeCost !== undefined) {
            fee = {
                'cost': feeCost,
                'currency': this.safeString (trade, 'fee_asset'),
            };
        }
        return this.safeTrade ({
            'id': this.safeString2 (trade, 'id', 'trade_id'),
            'order': this.safeString2 (trade, 'order', 'order_id'),
            'timestamp': timestamp,
            'datetime': this.iso8601 (timestamp),
            'symbol': market['symbol'],
            'type': this.safeString (trade, 'type'),
            'side': this.safeString (trade, 'side'),
            'takerOrMaker': this.safeString2 (trade, 'takerOrMaker', 'liquidity'),
            'price': price,
            'amount': amount,
            'cost': cost,
            'fee': fee,
            'info': trade,
        }, market);
    }

    async fetchTrades (symbol: string, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = { 'market': this.encodeMarketId (market['id']) };
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeMarketsMarketTrades', this.extend (request, params));
        const trades = this.safeList (response, 'trades', response);
        return this.parseTrades (trades, market, since, limit);
    }

    async watchTrades (symbol: string, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const messageHash = 'trades:' + market['id'];
        const trades = await this.watchMarketData ('trades', market, messageHash, params);
        if (this.newUpdates) {
            limit = trades.getLimit (symbol, limit);
        }
        return this.filterBySinceLimit (trades, since, limit, 'timestamp', true);
    }

    async watchMarketData (channel: string, market: Market, messageHash: string, params = {}) {
        const urls = this.urls as any;
        const ws = this.safeValue (urls, 'ws', {});
        const url = this.safeString2 (ws, 'public', 'marketData');
        if (url === undefined) {
            throw new ExchangeNotAvailable (this.id + ' public WebSocket URL is not configured');
        }
        if (url.indexOf ('ws://') === 0) {
            await this.loadHttpProxyAgent ();
        }
        const message = this.extend ({
            'op': 'subscribe',
            'channel': channel,
            'market': market['id'],
        }, params);
        return await this.watch (url, messageHash, message, messageHash);
    }

    parseOHLCV (ohlcv, market: Market = undefined): OHLCV {
        if (Array.isArray (ohlcv)) {
            return [
                this.safeInteger (ohlcv, 0),
                this.safeNumber (ohlcv, 1),
                this.safeNumber (ohlcv, 2),
                this.safeNumber (ohlcv, 3),
                this.safeNumber (ohlcv, 4),
                this.safeNumber (ohlcv, 5),
            ];
        }
        return [
            this.safeInteger2 (ohlcv, 'timestamp_ms', 'bucket_start_ms'),
            this.safeNumber (ohlcv, 'open'),
            this.safeNumber (ohlcv, 'high'),
            this.safeNumber (ohlcv, 'low'),
            this.safeNumber (ohlcv, 'close'),
            this.safeNumber (ohlcv, 'volume'),
        ];
    }

    async fetchOHLCV (symbol: string, timeframe: string = '1m', since: Int = undefined, limit: Int = undefined, params = {}): Promise<OHLCV[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = {
            'market': this.encodeMarketId (market['id']),
            'timeframe': timeframe,
        };
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const until = this.safeInteger (params, 'until');
        params = this.omit (params, 'until');
        if (until !== undefined) {
            request['until'] = until;
        }
        const response = await this.fetchWithRetry ('publicGetApiV2ExchangeMarketsMarketOhlcv', this.extend (request, params));
        const candles = this.safeList2 (response, 'ohlcv', 'candles', response);
        return this.parseOHLCVs (candles, market, timeframe, since, limit);
    }

    parseOrderStatus (status: Str): Str {
        const statuses: Dict = {
            'accepted': 'open',
            'open': 'open',
            'partially_filled': 'open',
            'filled': 'closed',
            'closed': 'closed',
            'canceled': 'canceled',
            'cancelled': 'canceled',
            'rejected': 'rejected',
            'expired': 'expired',
        };
        return this.safeString (statuses, status, status);
    }

    parseOrder (order: Dict, market: Market = undefined): Order {
        const marketId = this.safeString2 (order, 'market', 'symbol');
        market = this.safeMarket (marketId, market);
        const timestamp = this.safeInteger2 (order, 'timestamp_ms', 'created_at_ms');
        const feeCost = this.safeString (order, 'fee_amount');
        let fee = undefined;
        if (feeCost !== undefined) {
            fee = {
                'cost': feeCost,
                'currency': this.safeString (order, 'fee_asset'),
            };
        }
        return this.safeOrder ({
            'id': this.safeString2 (order, 'id', 'order_id'),
            'clientOrderId': this.safeString (order, 'client_order_id'),
            'info': order,
            'timestamp': timestamp,
            'datetime': this.iso8601 (timestamp),
            'lastTradeTimestamp': this.safeInteger (order, 'last_trade_timestamp_ms'),
            'status': this.parseOrderStatus (this.safeString (order, 'status')),
            'symbol': market['symbol'],
            'type': this.safeString (order, 'type'),
            'timeInForce': this.safeString (order, 'time_in_force'),
            'postOnly': this.safeBool (order, 'post_only'),
            'side': this.safeString (order, 'side'),
            'price': this.safeString (order, 'price'),
            'triggerPrice': undefined,
            'cost': this.safeString (order, 'cost'),
            'amount': this.safeString (order, 'amount'),
            'filled': this.safeString (order, 'filled'),
            'remaining': this.safeString (order, 'remaining'),
            'fee': fee,
            'average': this.safeString (order, 'average'),
            'trades': undefined,
        }, market);
    }

    async createOrder (symbol: string, type: OrderType, side: OrderSide, amount: Num, price: Num = undefined, params = {}): Promise<Order> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const clientOrderId = this.safeString2 (params, 'clientOrderId', 'client_order_id', this.uuid ());
        params = this.omit (params, [ 'clientOrderId', 'client_order_id' ]);
        const request: Dict = {
            'client_order_id': clientOrderId,
            'market': market['id'],
            'type': type,
            'side': side,
            'amount': this.amountToPrecision (symbol, amount),
        };
        if (price !== undefined) {
            request['price'] = this.priceToPrecision (symbol, price);
        }
        const timeInForce = this.safeString2 (params, 'timeInForce', 'time_in_force');
        params = this.omit (params, [ 'timeInForce', 'time_in_force' ]);
        if (timeInForce !== undefined) {
            request['time_in_force'] = timeInForce;
        }
        const defaultAccountId = this.safeString (this.options, 'accountId', this.apiKey);
        const accountId = this.safeString2 (params, 'accountId', 'account_id', defaultAccountId);
        params = this.omit (params, [ 'accountId', 'account_id' ]);
        request['account_id'] = accountId;
        const transport = this.safeString (this.options, 'orderTransport', 'websocket');
        const response = (transport === 'websocket') ? await this.requestOrderWs ('order.create', this.extend (request, params)) : await this.privatePostApiV2ExchangeOrders (this.extend (request, params));
        return this.parseOrder (response, market);
    }

    async cancelOrder (id: string, symbol: Str = undefined, params = {}): Promise<Order> {
        let market = undefined;
        if (symbol !== undefined) {
            await this.loadMarkets ();
            market = this.market (symbol);
        }
        const defaultAccountId = this.safeString (this.options, 'accountId', this.apiKey);
        const accountId = this.safeString2 (params, 'accountId', 'account_id', defaultAccountId);
        params = this.omit (params, [ 'accountId', 'account_id' ]);
        const request: Dict = { 'order_id': id, 'account_id': accountId };
        if (market !== undefined) {
            request['market'] = market['id'];
        }
        const transport = this.safeString (this.options, 'orderTransport', 'websocket');
        const response = (transport === 'websocket') ? await this.requestOrderWs ('order.cancel', this.extend (request, params)) : await this.privateDeleteApiV2ExchangeOrdersOrderId (this.extend ({ 'order_id': id }, params));
        return this.parseOrder (response, market);
    }

    async requestOrderWs (op: string, params = {}) {
        this.checkRequiredCredentials ();
        const urls = this.urls as any;
        const ws = this.safeValue (urls, 'ws', {});
        const url = this.safeString (ws, 'private');
        if (url === undefined) {
            throw new ExchangeNotAvailable (this.id + ' private WebSocket URL is not configured');
        }
        if (url.indexOf ('ws://') === 0) {
            await this.loadHttpProxyAgent ();
        }
        const requestId = this.uuid ();
        const timestamp = this.milliseconds ().toString ();
        const paramsBody = this.json (params);
        const signature = this.hmac (this.encode (timestamp + op + requestId + paramsBody), this.encode (this.secret), sha256);
        const message = {
            'op': op,
            'request_id': requestId,
            'api_key': this.apiKey,
            'timestamp': timestamp,
            'signature': signature,
            'payload': paramsBody,
            'params': params,
        };
        const response = await this.watch (url, requestId, message, requestId);
        return this.safeValue (response, 'order', response);
    }

    handleMessage (client, message) {
        let data = message;
        if (typeof message === 'string') {
            data = this.parseJson (message);
        }
        const requestId = this.safeString (data, 'request_id');
        if (requestId === undefined) {
            this.handleMarketDataMessage (client, data);
            return;
        }
        if (!this.safeBool (data, 'ok', false)) {
            const code = this.safeString (data, 'code', 'temporarily_unavailable');
            const feedback = this.id + ' ' + this.json (data);
            try {
                this.throwExactlyMatchedException (this.exceptions['exact'], code, feedback);
            } catch (e) {
                client.close ();
                client.reject (e, requestId);
                return;
            }
            const error = new ExchangeError (feedback);
            client.close ();
            client.reject (error, requestId);
            return;
        }
        client.close ();
        client.resolve (data, requestId);
    }

    handleMarketDataMessage (client, message) {
        const rawChannel = this.safeString2 (message, 'channel', 'topic');
        const channel = this.normalizeMarketDataChannel (rawChannel);
        if (channel === undefined) {
            return;
        }
        if (channel === 'orderbook') {
            this.handleOrderBookMessage (client, message);
        } else if (channel === 'trades') {
            this.handleTradesMessage (client, message);
        } else if (channel === 'ticker') {
            this.handleTickerMessage (client, message);
        }
    }

    normalizeMarketDataChannel (channel: Str): Str {
        if (channel === undefined) {
            return undefined;
        }
        if (channel === 'book' || channel === 'books' || channel === 'order_book' || channel === 'orderbook') {
            return 'orderbook';
        }
        if (channel === 'trade' || channel === 'trades') {
            return 'trades';
        }
        if (channel === 'ticker' || channel === 'tickers') {
            return 'ticker';
        }
        return channel;
    }

    marketDataPayload (message) {
        return this.safeValue2 (message, 'data', 'payload', message);
    }

    handleOrderBookMessage (client, message) {
        const marketId = this.safeString2 (message, 'market', 'symbol');
        const market = this.safeMarket (marketId);
        const symbol = market['symbol'];
        const data = this.marketDataPayload (message);
        const timestamp = this.safeInteger2 (data, 'timestamp_ms', 'timestamp', this.safeInteger2 (message, 'timestamp_ms', 'timestamp'));
        const snapshot = this.parseOrderBook (data, symbol, timestamp);
        let orderbook = undefined;
        if (!(symbol in this.orderbooks)) {
            orderbook = this.orderBook ();
            this.orderbooks[symbol] = orderbook;
            orderbook.reset (snapshot);
        } else {
            orderbook = this.orderbooks[symbol];
            orderbook.reset (snapshot);
        }
        const messageHash = 'orderbook:' + market['id'];
        client.resolve (orderbook, messageHash);
    }

    handleTradesMessage (client, message) {
        const marketId = this.safeString2 (message, 'market', 'symbol');
        const market = this.safeMarket (marketId);
        const symbol = market['symbol'];
        let stored = this.safeValue (this.trades, symbol);
        if (stored === undefined) {
            const limit = this.safeInteger (this.options, 'tradesLimit', 1000);
            stored = new ArrayCache (limit);
            this.trades[symbol] = stored;
        }
        const data = this.marketDataPayload (message);
        const trades = Array.isArray (data) ? data : this.safeList2 (data, 'trades', 'items', [ data ]);
        const parsed = this.parseTrades (trades, market);
        for (let i = 0; i < parsed.length; i++) {
            stored.append (parsed[i]);
        }
        const messageHash = 'trades:' + market['id'];
        client.resolve (stored, messageHash);
    }

    handleTickerMessage (client, message) {
        const marketId = this.safeString2 (message, 'market', 'symbol');
        const market = this.safeMarket (marketId);
        const data = this.marketDataPayload (message);
        const ticker = this.parseTicker (data, market);
        this.tickers[market['symbol']] = ticker;
        const messageHash = 'ticker:' + market['id'];
        client.resolve (ticker, messageHash);
    }

    async fetchOrder (id: string, symbol: Str = undefined, params = {}): Promise<Order> {
        let market = undefined;
        if (symbol !== undefined) {
            await this.loadMarkets ();
            market = this.market (symbol);
        }
        const response = await this.fetchWithRetry ('privateGetApiV2ExchangeOrdersOrderId', this.extend ({ 'order_id': id }, params));
        return this.parseOrder (response, market);
    }

    async fetchOpenOrders (symbol: Str = undefined, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Order[]> {
        await this.loadMarkets ();
        const request: Dict = {};
        let market = undefined;
        if (symbol !== undefined) {
            market = this.market (symbol);
            request['market'] = market['id'];
        }
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.fetchWithRetry ('privateGetApiV2ExchangeOrdersOpen', this.extend (request, params));
        const orders = this.safeList (response, 'orders', response);
        return this.parseOrders (orders, market, since, limit);
    }

    async fetchClosedOrders (symbol: Str = undefined, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Order[]> {
        await this.loadMarkets ();
        const request: Dict = {};
        let market = undefined;
        if (symbol !== undefined) {
            market = this.market (symbol);
            request['market'] = market['id'];
        }
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.fetchWithRetry ('privateGetApiV2ExchangeOrdersClosed', this.extend (request, params));
        const orders = this.safeList (response, 'orders', response);
        return this.parseOrders (orders, market, since, limit);
    }

    async fetchMyTrades (symbol: Str = undefined, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const request: Dict = {};
        let market = undefined;
        if (symbol !== undefined) {
            market = this.market (symbol);
            request['market'] = market['id'];
        }
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.fetchWithRetry ('privateGetApiV2ExchangeMyTrades', this.extend (request, params));
        const trades = this.safeList (response, 'trades', response);
        return this.parseTrades (trades, market, since, limit);
    }

    async fetchBalance (params = {}): Promise<Balances> {
        const response = await this.fetchWithRetry ('privateGetApiV2ExchangeAccountBalance', params);
        const balances = this.safeValue2 (response, 'balances', 'assets', response);
        const result: Dict = { 'info': response };
        const keys = Object.keys (balances);
        for (let i = 0; i < keys.length; i++) {
            const code = this.safeCurrencyCode (keys[i]);
            const balance = balances[keys[i]];
            result[code] = {
                'free': this.safeString (balance, 'free'),
                'used': this.safeString (balance, 'used'),
                'total': this.safeString (balance, 'total'),
            };
        }
        return this.safeBalance (result);
    }

    async fetchWithRetry (method, params = {}) {
        const attempts = Math.max (1, this.safeInteger (this.options, 'fetchRetryAttempts', 2));
        const delay = Math.max (0, this.safeInteger (this.options, 'fetchRetryDelay', 250));
        let lastError = undefined;
        for (let i = 0; i < attempts; i++) {
            try {
                return await this[method] (params);
            } catch (e) {
                lastError = e;
                if (!(e instanceof RequestTimeout) && !(e instanceof NetworkError) && !(e instanceof ExchangeNotAvailable)) {
                    throw e;
                }
                if (i === attempts - 1) {
                    throw e;
                }
                if (delay > 0) {
                    await this.sleep (delay);
                }
            }
        }
        throw lastError;
    }

    sign (path, api: any = 'public', method = 'GET', params = {}, headers: NullableDict = undefined, body: Str = undefined) {
        let request = '/' + this.implodeParams (path, params);
        const query = this.omit (params, this.extractParams (path));
        if (method === 'GET') {
            if (Object.keys (query).length) {
                request += '?' + this.urlencode (query);
            }
        } else if (Object.keys (query).length) {
            body = this.json (query);
        }
        const url = this.urls['api'][api] + request;
        if (api === 'private') {
            this.checkRequiredCredentials ();
            const timestamp = this.milliseconds ().toString ();
            const payload = (body === undefined) ? '' : body;
            const signature = this.hmac (this.encode (timestamp + method + request + payload), this.encode (this.secret), sha256);
            headers = {
                'X-2F-APIKEY': this.apiKey,
                'X-2F-TIMESTAMP': timestamp,
                'X-2F-SIGNATURE': signature,
                'Content-Type': 'application/json',
            };
        }
        return { 'url': url, 'method': method, 'body': body, 'headers': headers };
    }

    handleErrors (httpCode: int, reason: string, url: string, method: string, headers: Dict, body: string, response, requestHeaders, requestBody) {
        if (response === undefined) {
            return undefined;
        }
        const code = this.safeString2 (response, 'code', 'error');
        if (code !== undefined) {
            const feedback = this.id + ' ' + this.json (response);
            this.throwExactlyMatchedException (this.exceptions['exact'], code, feedback);
            throw new ExchangeError (feedback);
        }
        if (httpCode >= 400) {
            throw new ExchangeError (this.id + ' ' + body);
        }
        return undefined;
    }
}

// ----------------------------------------------------------------------------

import { sha256 } from '@noble/hashes/sha2.js';
import Exchange from './abstract/twofinance.js';
import { AuthenticationError, BadSymbol, DuplicateOrderId, ExchangeError, ExchangeNotAvailable, InsufficientFunds, InvalidOrder, MarketClosed, NetworkError, NotSupported, OrderNotFound, PermissionDenied, RateLimitExceeded, RequestTimeout } from './base/errors.js';
import Precise from './base/Precise.js';
import { TICK_SIZE } from './base/functions/number.js';
import type { Balances, Currencies, Dict, Int, Market, MarketType, Num, OHLCV, Order, OrderBook, OrderSide, OrderType, Str, Ticker, Trade, int, NullableDict } from './base/types.js';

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
            'pro': true,
            'precisionMode': TICK_SIZE,
            'has': {
                'CORS': true,
                'spot': true,
                'margin': false,
                'swap': false,
                'future': false,
                'option': false,
                'cancelOrder': true,
                'createMarketOrder': true,
                'createOrder': true,
                'fetchBalance': true,
                'fetchClosedOrders': true,
                'fetchCurrencies': true,
                'fetchMarkets': true,
                'fetchMyTrades': true,
                'fetchOHLCV': true,
                'fetchOpenOrders': true,
                'fetchOrder': true,
                'fetchOrderBook': true,
                'fetchTicker': true,
                'fetchTime': true,
                'fetchTrades': true,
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
                    'public': 'https://network.2finance.io',
                    'private': 'https://network.2finance.io',
                },
                'test': {
                    'public': 'https://dev-network.2finance.io',
                    'private': 'https://dev-network.2finance.io',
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
                        'api/v2/exchange/market-directory': 1,
                        'api/v2/exchange/markets/{base}/{quote}': 1,
                        'api/v2/exchange/markets/{base}/{quote}/ticker': 1,
                        'api/v2/exchange/markets/{base}/{quote}/orderbook': 1,
                        'api/v2/exchange/markets/{base}/{quote}/trades': 1,
                        'api/v2/exchange/markets/{base}/{quote}/ohlcv': 1,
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
                    'invalid_request': InvalidOrder,
                    'order_not_found': OrderNotFound,
                    'duplicate_order': DuplicateOrderId,
                    'insufficient_funds': InsufficientFunds,
                    'auth_failed': AuthenticationError,
                    'permission_denied': PermissionDenied,
                    'rate_limit': RateLimitExceeded,
                    'temporarily_unavailable': ExchangeNotAvailable,
                    'timeout': RequestTimeout,
                    'AUTH_EXPIRED': AuthenticationError,
                    'AUTH_EXPIRY_INVALID': AuthenticationError,
                    'AUTH_MODE_INVALID': AuthenticationError,
                    'AUTH_MODE_MISMATCH': AuthenticationError,
                    'AUTH_PAYLOAD_INVALID': AuthenticationError,
                    'AUTH_SCHEMA_INVALID': AuthenticationError,
                    'AUTHENTICATED_ORDER_TRANSPORT_REQUIRED': AuthenticationError,
                    'SIGNED_ORDER_REQUIRED': AuthenticationError,
                    'SIGNATURE_INVALID': AuthenticationError,
                    'TICKET_EXPIRED': AuthenticationError,
                    'TICKET_INVALID': AuthenticationError,
                    'TICKET_BINDING_INVALID': AuthenticationError,
                    'TICKET_ROUTE_MISMATCH': AuthenticationError,
                    'TICKET_SESSION_INVALID': AuthenticationError,
                    'REPLAY_DETECTED': InvalidOrder,
                    'IDEMPOTENCY_CONFLICT': DuplicateOrderId,
                    'IDEMPOTENCY_IN_PROGRESS': DuplicateOrderId,
                    'ACCOUNT_BINDING_MISMATCH': PermissionDenied,
                    'PERMISSION_DENIED': PermissionDenied,
                    'PRIVATE_STREAM_FORBIDDEN': PermissionDenied,
                    'SESSION_INVALID': PermissionDenied,
                    'SESSION_REVOKED': PermissionDenied,
                    'SESSION_ORDER_LIMIT_EXCEEDED': InvalidOrder,
                    'SESSION_TOTAL_LIMIT_EXCEEDED': InvalidOrder,
                    'ROUTE_BINDING_MISMATCH': BadSymbol,
                    'SYMBOL_NOT_OWNED': BadSymbol,
                    'ADMISSION_SYMBOL_DISABLED': MarketClosed,
                    'ADMISSION_ENGINE_DISABLED': ExchangeNotAvailable,
                    'ORDER_CAPACITY_EXCEEDED': ExchangeNotAvailable,
                    'ACCOUNTING_OVERFLOW': InvalidOrder,
                    'BALANCE_INSUFICIENT': InsufficientFunds,
                    'DECIMALS_INVALID_MUST_BE_BIGGER_THAN_0': InvalidOrder,
                    'FEE_INVALID_MUST_BE_BIGGER_THAN_0': InvalidOrder,
                    'INVALID_FIELD': InvalidOrder,
                    'ORDER_DECIMAL_INVALID': InvalidOrder,
                    'ORDER_ID_INVALID': InvalidOrder,
                    'ORDER_INVALID': InvalidOrder,
                    'ORDER_NOTIONAL_OVERFLOW': InvalidOrder,
                    'ORDER_PARAMETER_INVALID': InvalidOrder,
                    'ORDER_QUANTITY_INVALID': InvalidOrder,
                    'ORDER_TYPE_INVALID': InvalidOrder,
                    'ORDER_DUPLICATE': DuplicateOrderId,
                    'ORDER_NOT_FOUND': OrderNotFound,
                    'COMMAND_ID_INVALID': InvalidOrder,
                    'INSUFFICIENT_FUNDS': InsufficientFunds,
                    'INVALID_JSON': InvalidOrder,
                    'INVALID_MESSAGE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_ADD': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_BOOK': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_DELETE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_LIMIT': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_MARKET': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_MAX_VISIBLE_QUANTITY': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_MITIGATE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_MODIFY': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_REPLACE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_SLIPPAGE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_STOP': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_STOP_LIMIT': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_TIME_IN_FORCE': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_TRAILING_STOP': InvalidOrder,
                    'INVALID_MESSAGE_ORDER_TRAILING_STOP_LIMIT': InvalidOrder,
                    'INVALID_SYMBOL_ID': BadSymbol,
                    'INVALID_TRAILING_STEP_DISTANCE': InvalidOrder,
                    'PRICE_INVALID_MUST_BE_BIGGER_THAN_0': InvalidOrder,
                    'QUANTITY_TO_REDUCE_BIGGER_THAN_ORDER_QUANTITY': InvalidOrder,
                    'QUANTITY_INVALID_MUST_BE_BIGGER_THAN_0': InvalidOrder,
                    'SESSION_ID_INVALID': AuthenticationError,
                    'SIDE_INVALID': InvalidOrder,
                    'STOP_PRICE_INVALID_MUST_BE_BIGGER_THAN_0': InvalidOrder,
                    'SYMBOL_DUPLICATE': BadSymbol,
                    'SYMBOL_NOT_FOUND': BadSymbol,
                    'UNKNOWN_MESSAGE_ORDER_TIME_IN_FORCE': InvalidOrder,
                    'UNKNOWN_MESSAGE_ORDER_TYPE': InvalidOrder,
                    'UNKNOWN_ORDER_SIDE': InvalidOrder,
                    'WALLET_ID_DUPLICATED': PermissionDenied,
                    'WALLET_ID_INVALID': PermissionDenied,
                    'WALLET_NOT_FOUND': PermissionDenied,
                    'RATE_LIMIT': RateLimitExceeded,
                },
            },
            'options': {
                'fetchRetryAttempts': 2,
                'fetchRetryDelay': 250,
                'tradesLimit': 1000,
                'lastRequestTimestamp': 0,
            },
        });
    }

    /**
     * @ignore
     */
    encodeMarketId (marketId: string): string {
        return this.encodeURIComponent (marketId);
    }

    /**
     * @ignore
     */
    nextRequestTimestamp (): Int {
        const now = this.milliseconds ();
        const previous = this.safeInteger (this.options, 'lastRequestTimestamp', 0);
        const timestamp = Math.max (now, previous + 1);
        this.options['lastRequestTimestamp'] = timestamp;
        return timestamp;
    }

    /**
     * @ignore
     */
    validateMarketDirectoryList (values: any[], name: string) {
        const seen: Dict = {};
        for (let i = 0; i < values.length; i++) {
            const value = this.safeString (values, i);
            if (value === undefined || value === '' || this.safeBool (seen, value, false)) {
                throw new ExchangeError (this.id + ' invalid Market Directory: ' + name + ' must contain unique non-empty strings');
            }
            seen[value] = true;
        }
    }

    /**
     * @ignore
     */
    parseMarketDirectory (response): Dict[] {
        const schema = this.safeString (response, 'schema');
        if (schema !== '2finance.market_directory.v1') {
            throw new ExchangeError (this.id + ' unsupported market directory schema: ' + schema);
        }
        const generatedAt = this.safeString (response, 'generated_at');
        if (generatedAt === undefined || this.parse8601 (generatedAt) === undefined) {
            throw new ExchangeError (this.id + ' invalid Market Directory: generated_at must be an RFC3339 timestamp');
        }
        const markets = this.safeList (response, 'markets');
        if (markets === undefined) {
            throw new ExchangeError (this.id + ' invalid Market Directory: markets must be an array');
        }
        const engineIds: Dict = {};
        const marketIds: Dict = {};
        for (let i = 0; i < markets.length; i++) {
            const rawMarket = markets[i];
            const marketSchema = this.safeString (rawMarket, 'schema');
            const engineId = this.safeString (rawMarket, 'engine_id');
            const marketId = this.safeStringN (rawMarket, [ 'market_id', 'id', 'market', 'symbol' ]);
            const symbolId = this.safeInteger (rawMarket, 'symbol_id');
            const routeEpoch = this.safeInteger (rawMarket, 'route_epoch');
            const protocolVersion = this.safeString (rawMarket, 'protocol_version');
            const status = this.safeString (rawMarket, 'status');
            const active = this.safeBool (rawMarket, 'active', false);
            const endpoints = this.safeDict (rawMarket, 'endpoints');
            const capabilities = this.safeDict (rawMarket, 'capabilities');
            const chain = this.safeDict (rawMarket, 'chain');
            const precision = this.safeDict (rawMarket, 'precision');
            const limits = this.safeDict (rawMarket, 'limits');
            const fees = this.safeDict (rawMarket, 'fees');
            const freshness = this.safeDict (rawMarket, 'freshness');
            const requiredStrings = [ 'id', 'market_id', 'market', 'symbol', 'address', 'environment', 'base', 'quote', 'base_id', 'quote_id', 'tick_size', 'step_size', 'type' ];
            let definitionComplete = true;
            for (let j = 0; j < requiredStrings.length; j++) {
                const value = this.safeString (rawMarket, requiredStrings[j]);
                if (value === undefined || value === '') {
                    definitionComplete = false;
                }
            }
            if (marketSchema !== '2finance.market_definition.v1' || !definitionComplete || engineId === undefined || marketId === undefined || symbolId === undefined || symbolId < 1 || routeEpoch === undefined || routeEpoch < 1 || chain === undefined || endpoints === undefined || precision === undefined || limits === undefined || fees === undefined || capabilities === undefined || freshness === undefined) {
                throw new ExchangeError (this.id + ' invalid Market Directory: market definition is incomplete');
            }
            const endpointKeys = [ 'http', 'websocket', 'orderbook_snapshot', 'trades', 'recovery' ];
            for (let j = 0; j < endpointKeys.length; j++) {
                const endpoint = this.safeString (endpoints, endpointKeys[j]);
                if (endpoint === undefined || endpoint === '') {
                    throw new ExchangeError (this.id + ' invalid Market Directory: endpoint ' + endpointKeys[j] + ' is required');
                }
            }
            if (this.safeString (chain, 'id') === undefined || this.safeString (chain, 'id') === '' || this.safeString (chain, 'network') === undefined || this.safeString (chain, 'network') === '' || this.safeString (chain, 'address') === undefined || this.safeString (chain, 'address') === '') {
                throw new ExchangeError (this.id + ' invalid Market Directory: chain identity is incomplete');
            }
            const precisionKeys = [ 'amount', 'price', 'base', 'quote' ];
            for (let j = 0; j < precisionKeys.length; j++) {
                const digits = this.safeInteger (precision, precisionKeys[j]);
                if (digits === undefined || digits < 0 || digits > 18) {
                    throw new ExchangeError (this.id + ' invalid Market Directory: precision ' + precisionKeys[j] + ' is outside 0..18');
                }
            }
            const rangeKeys = [ 'amount', 'price', 'cost', 'notional' ];
            for (let j = 0; j < rangeKeys.length; j++) {
                if (this.safeDict (limits, rangeKeys[j]) === undefined) {
                    throw new ExchangeError (this.id + ' invalid Market Directory: limit ' + rangeKeys[j] + ' is required');
                }
            }
            const orderTypes = this.safeList (capabilities, 'order_types');
            const timeInForce = this.safeList (capabilities, 'time_in_force');
            const channels = this.safeList (capabilities, 'channels');
            const operations = this.safeList (capabilities, 'operations');
            if (orderTypes === undefined || timeInForce === undefined || channels === undefined || operations === undefined || this.safeValue (capabilities, 'snapshot') === undefined || this.safeValue (capabilities, 'recovery') === undefined) {
                throw new ExchangeError (this.id + ' invalid Market Directory: capability lists are required');
            }
            this.validateMarketDirectoryList (orderTypes, 'order_types');
            this.validateMarketDirectoryList (timeInForce, 'time_in_force');
            this.validateMarketDirectoryList (channels, 'channels');
            this.validateMarketDirectoryList (operations, 'operations');
            const assetPolicy = this.safeString (fees, 'asset_policy');
            const health = this.safeString (freshness, 'health');
            const lastSequence = this.safeInteger (freshness, 'last_sequence');
            const observedAt = this.safeString (freshness, 'observed_at');
            if (this.safeString (rawMarket, 'type') !== 'spot' || !this.safeBool (rawMarket, 'spot', false) || this.safeString (fees, 'maker') === undefined || this.safeString (fees, 'taker') === undefined || !this.inArray (assetPolicy, [ 'base', 'quote', 'received', 'native' ]) || !this.inArray (health, [ 'healthy', 'degraded', 'stale', 'unknown' ]) || lastSequence === undefined || lastSequence < 0 || observedAt === undefined || this.parse8601 (observedAt) === undefined) {
                throw new ExchangeError (this.id + ' invalid Market Directory: spot, fee, or freshness contract is incomplete');
            }
            if (protocolVersion !== '3' && protocolVersion !== '4') {
                throw new ExchangeError (this.id + ' unsupported Match Engine protocol version: ' + protocolVersion);
            }
            if (active !== (status === 'active')) {
                throw new ExchangeError (this.id + ' invalid Market Directory: status and active disagree for ' + marketId);
            }
            if (!this.inArray (status, [ 'pending', 'active', 'draining', 'migrating', 'halted', 'retired' ])) {
                throw new ExchangeError (this.id + ' invalid Market Directory: unsupported status ' + status);
            }
            if (active && this.safeBool (engineIds, engineId, false)) {
                throw new ExchangeError (this.id + ' invalid Market Directory: engine ' + engineId + ' controls more than one symbol');
            }
            if (active && this.safeBool (marketIds, marketId, false)) {
                throw new ExchangeError (this.id + ' invalid Market Directory: market ' + marketId + ' has more than one active route');
            }
            if (active) {
                engineIds[engineId] = true;
                marketIds[marketId] = true;
            }
        }
        return markets;
    }

    /**
     * @ignore
     */
    currentMarketRoutes (markets: Dict[]): Dict[] {
        const result: Dict[] = [];
        const marketIndexes: Dict = {};
        for (let i = 0; i < markets.length; i++) {
            const market = markets[i];
            const marketId = this.safeString2 (market, 'market_id', 'id');
            const existingIndex = this.safeInteger (marketIndexes, marketId);
            if (existingIndex === undefined) {
                marketIndexes[marketId] = result.length;
                result.push (market);
                continue;
            }
            const existing = result[existingIndex];
            const active = this.safeBool (market, 'active', false);
            const existingActive = this.safeBool (existing, 'active', false);
            const routeEpoch = this.safeInteger (market, 'route_epoch', 0);
            const existingRouteEpoch = this.safeInteger (existing, 'route_epoch', 0);
            if ((active && !existingActive) || (active === existingActive && routeEpoch > existingRouteEpoch)) {
                result[existingIndex] = market;
            }
        }
        return result;
    }

    /**
     * @method
     * @name twofinance#fetchCurrencies
     * @description fetches currencies derived from the canonical Market Directory
     * @see https://gitlab.com/2finance/2finance-sdk-client/-/blob/main/docs/market-directory.md
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object} an associative dictionary of currencies
     */
    async fetchCurrencies (params = {}): Promise<Currencies> {
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketDirectory', params);
        const markets = this.currentMarketRoutes (this.parseMarketDirectory (response));
        const result: Currencies = {};
        for (let i = 0; i < markets.length; i++) {
            const rawMarket = markets[i];
            const precision = this.safeDict (rawMarket, 'precision', {});
            const active = this.safeBool (rawMarket, 'active', true);
            const baseId = this.safeString (rawMarket, 'base_id', this.safeString (rawMarket, 'base'));
            const quoteId = this.safeString (rawMarket, 'quote_id', this.safeString (rawMarket, 'quote'));
            const baseCode = this.safeCurrencyCode (this.safeString (rawMarket, 'base'));
            const quoteCode = this.safeCurrencyCode (this.safeString (rawMarket, 'quote'));
            const currencyIds = [ baseId, quoteId ];
            const currencyCodes = [ baseCode, quoteCode ];
            const precisionKeys = [ 'base', 'quote' ];
            for (let j = 0; j < currencyCodes.length; j++) {
                const code = currencyCodes[j];
                const id = currencyIds[j];
                if (code === undefined || id === undefined) {
                    throw new ExchangeError (this.id + ' invalid Market Directory: market currency identity is missing');
                }
                const precisionDigits = this.safeInteger (precision, precisionKeys[j]);
                let precisionString = undefined;
                if (precisionDigits !== undefined) {
                    precisionString = precisionDigits.toString ();
                }
                const currencyPrecision = this.parseNumber (this.parsePrecision (precisionString), undefined);
                const existing = this.safeDict (result, code);
                if (existing !== undefined) {
                    if (existing['id'] !== id || (existing['precision'] !== undefined && currencyPrecision !== undefined && existing['precision'] !== currencyPrecision)) {
                        throw new ExchangeError (this.id + ' invalid Market Directory: inconsistent metadata for currency ' + code);
                    }
                    existing['active'] = this.safeBool (existing, 'active', false) || active;
                } else {
                    result[code] = this.safeCurrencyStructure ({
                        'id': id,
                        'code': code,
                        'name': code,
                        'active': active,
                        'deposit': false,
                        'withdraw': false,
                        'fee': undefined,
                        'precision': currencyPrecision,
                        'limits': {
                            'amount': { 'min': undefined, 'max': undefined },
                            'deposit': { 'min': undefined, 'max': undefined },
                            'withdraw': { 'min': undefined, 'max': undefined },
                        },
                        'networks': {},
                        'type': 'crypto',
                        'info': rawMarket,
                    });
                }
            }
        }
        return result;
    }

    /**
     * @ignore
     */
    matchEngineSymbolId (market: Market, params = {}): Int {
        let symbolId = this.safeInteger2 (params, 'symbolId', 'symbol_id');
        if (symbolId === undefined) {
            const info = this.safeDict (market, 'info', {});
            symbolId = this.safeInteger2 (info, 'symbol_id', 'symbolId');
        }
        if (symbolId === undefined) {
            const symbolIds = this.safeDict (this.options, 'symbolIds', {});
            symbolId = this.safeInteger2 (symbolIds, market['id'], market['symbol']);
        }
        return symbolId;
    }

    /**
     * @ignore
     */
    normalizeMatchEngineEvent (message: Dict): Dict {
        const schema = this.safeString (message, 'schema');
        const version = this.safeInteger (message, 'version', 3);
        if (schema !== undefined && (schema.indexOf ('matchengine.event.') === 0 || schema.indexOf ('matchengine.ws_event.') === 0)) {
            const supported = (schema === 'matchengine.event.v2' && version === 2) || (schema === 'matchengine.event.v3' && version === 3) || (schema === 'matchengine.ws_event.v1' && version === 1);
            if (!supported) {
                throw new ExchangeError (this.id + ' unsupported Match Engine event schema/version: ' + schema + '/' + version);
            }
        }
        const payload = this.safeDict (message, 'payload');
        if (payload === undefined) {
            return message;
        }
        const event = this.extend ({}, payload);
        const envelopeKeys = [ 'schema', 'version', 'engine_id', 'route_epoch', 'stream', 'sequence', 'previous_sequence', 'event_id', 'event_type', 'symbol_id', 'market', 'timestamp', 'timestamp_ns', 'account_id', 'wallet_id', 'correlation_id' ];
        for (let i = 0; i < envelopeKeys.length; i++) {
            const key = envelopeKeys[i];
            if (!(key in event) && (key in message)) {
                event[key] = message[key];
            }
        }
        return event;
    }

    /**
     * @ignore
     */
    matchEngineTimestamp (message: Dict): Int {
        const timestampMs = this.safeInteger (message, 'timestamp_ms');
        if (timestampMs !== undefined) {
            return timestampMs;
        }
        const timestampNs = this.safeNumber (message, 'timestamp_ns');
        if (timestampNs !== undefined) {
            return Math.floor (timestampNs / 1000000);
        }
        const rawTimestamp = this.safeValue (message, 'timestamp');
        if (typeof rawTimestamp === 'string' && rawTimestamp.indexOf ('T') >= 0) {
            return this.parse8601 (rawTimestamp);
        }
        const timestamp = this.parseNumber (rawTimestamp);
        if (timestamp === undefined) {
            return undefined;
        }
        if (timestamp > 1000000000000000) {
            return Math.floor (timestamp / 1000000);
        }
        if (timestamp < 1000000000000) {
            return Math.floor (timestamp * 1000);
        }
        return Math.floor (timestamp);
    }

    /**
     * @ignore
     */
    marketFromMatchEngineMessage (message: Dict): Market {
        const event = this.normalizeMatchEngineEvent (message);
        const marketId = this.safeStringN (event, [ 'market_id', 'market', 'symbol' ]);
        if (marketId !== undefined) {
            return this.safeMarket (marketId);
        }
        const symbolId = this.safeInteger2 (event, 'symbol_id', 'symbolId');
        if (symbolId !== undefined) {
            const engineId = this.safeString2 (event, 'engine_id', 'engineId');
            const symbols = Object.keys (this.markets);
            let candidate: Market = undefined;
            for (let i = 0; i < symbols.length; i++) {
                const market = this.markets[symbols[i]];
                const info = this.safeDict (market, 'info', {});
                const marketEngineId = this.safeString2 (info, 'engine_id', 'engineId');
                if (this.matchEngineSymbolId (market) === symbolId && (engineId === undefined || marketEngineId === engineId)) {
                    if (candidate !== undefined && engineId === undefined) {
                        throw new BadSymbol (this.id + ' ambiguous symbol_id ' + symbolId.toString () + '; engine_id is required');
                    }
                    candidate = market;
                }
            }
            if (candidate !== undefined) {
                return candidate;
            }
        }
        throw new BadSymbol (this.id + ' could not resolve market from Match Engine message');
    }

    /**
     * @ignore
     */
    parseMarket (market: Dict): Market {
        const schema = this.safeString (market, 'schema');
        if (schema !== undefined && schema !== '2finance.market_definition.v1') {
            throw new ExchangeError (this.id + ' unsupported market definition schema: ' + schema);
        }
        const id = this.safeStringN (market, [ 'market_id', 'id', 'market', 'symbol' ]);
        const rawSymbol = this.safeString (market, 'symbol', id);
        if (id === undefined || rawSymbol === undefined) {
            throw new BadSymbol (this.id + ' invalid Market Directory: market_id and symbol are required');
        }
        const parts = rawSymbol.split ('/');
        const rawBase = this.safeString (market, 'base', this.safeString (parts, 0));
        const rawQuote = this.safeString (market, 'quote', this.safeString (parts, 1));
        if (rawBase === undefined || rawQuote === undefined) {
            throw new BadSymbol (this.id + ' invalid Market Directory: base and quote are required');
        }
        const base = rawBase.toUpperCase ();
        const quote = rawQuote.toUpperCase ();
        const symbol = base + '/' + quote;
        const type = this.safeString (market, 'type', 'spot') as MarketType;
        const precision = this.safeDict (market, 'precision', {});
        const fees = this.safeDict (market, 'fees', {});
        const limits = this.safeDict (market, 'limits', {});
        const amountLimits = this.safeDict (limits, 'amount', {});
        const priceLimits = this.safeDict (limits, 'price', {});
        const costLimits = this.safeDict2 (limits, 'notional', 'cost', {});
        const amountPrecisionDigits = this.safeInteger (precision, 'amount');
        const pricePrecisionDigits = this.safeInteger (precision, 'price');
        let amountPrecisionString = undefined;
        let pricePrecisionString = undefined;
        if (amountPrecisionDigits !== undefined) {
            amountPrecisionString = amountPrecisionDigits.toString ();
        }
        if (pricePrecisionDigits !== undefined) {
            pricePrecisionString = pricePrecisionDigits.toString ();
        }
        const amountPrecision = this.safeNumber (market, 'step_size', this.parseNumber (this.parsePrecision (amountPrecisionString), undefined));
        const pricePrecision = this.safeNumber (market, 'tick_size', this.parseNumber (this.parsePrecision (pricePrecisionString), undefined));
        return this.safeMarketStructure ({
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
            'taker': this.safeNumber (fees, 'taker', this.safeNumber (market, 'taker')),
            'maker': this.safeNumber (fees, 'maker', this.safeNumber (market, 'maker')),
            'contractSize': undefined,
            'expiry': undefined,
            'expiryDatetime': undefined,
            'strike': undefined,
            'optionType': undefined,
            'precision': {
                'amount': amountPrecision,
                'price': pricePrecision,
            },
            'limits': {
                'amount': {
                    'min': this.safeNumber (amountLimits, 'min'),
                    'max': this.safeNumber (amountLimits, 'max'),
                },
                'price': {
                    'min': this.safeNumber (priceLimits, 'min'),
                    'max': this.safeNumber (priceLimits, 'max'),
                },
                'cost': {
                    'min': this.safeNumber (costLimits, 'min'),
                    'max': this.safeNumber (costLimits, 'max'),
                },
            },
            'created': undefined,
            'info': market,
        });
    }

    /**
     * @method
     * @name twofinance#fetchMarkets
     * @description retrieves spot markets and their owning Match Engine routes from the Market Directory
     * @see https://gitlab.com/2finance/2finance-sdk-client/-/blob/main/docs/market-directory.md
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object[]} an array of [market structures](https://docs.ccxt.com/#/?id=market-structure)
     */
    async fetchMarkets (params = {}): Promise<Market[]> {
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketDirectory', params);
        const markets = this.currentMarketRoutes (this.parseMarketDirectory (response));
        return this.parseMarkets (markets);
    }

    /**
     * @method
     * @name twofinance#fetchTime
     * @description fetches the Network server time used by authenticated requests
     * @see https://gitlab.com/2finance/2finance-network
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {int} the current server time in milliseconds
     */
    async fetchTime (params = {}): Promise<Int> {
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeTime', params);
        return this.safeInteger2 (response, 'timestamp_ms', 'server_time');
    }

    /**
     * @ignore
     */
    parseTicker (ticker: Dict, market: Market = undefined): Ticker {
        const marketId = this.safeStringN (ticker, [ 'market_id', 'market', 'symbol' ]);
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

    /**
     * @method
     * @name twofinance#fetchTicker
     * @description fetches the latest projected ticker for a spot market
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} symbol unified market symbol
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object} a [ticker structure](https://docs.ccxt.com/#/?id=ticker-structure)
     */
    async fetchTicker (symbol: string, params = {}): Promise<Ticker> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketsBaseQuoteTicker', this.extend ({ 'base': market['base'], 'quote': market['quote'] }, params));
        return this.parseTicker (response, market);
    }

    /**
     * @method
     * @name twofinance#fetchOrderBook
     * @description fetches a projected level-2 order book snapshot
     * @see https://gitlab.com/2finance/2finance-sdk-client/-/blob/main/docs/market-directory.md
     * @param {string} symbol unified market symbol
     * @param {int} [limit] the maximum number of order book levels to return
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object} an [order book structure](https://docs.ccxt.com/#/?id=order-book-structure)
     */
    async fetchOrderBook (symbol: string, limit: Int = undefined, params = {}): Promise<OrderBook> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = { 'base': market['base'], 'quote': market['quote'] };
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketsBaseQuoteOrderbook', this.extend (request, params));
        const timestamp = this.safeInteger2 (response, 'timestamp_ms', 'timestamp');
        return this.parseOrderBook (response, market['symbol'], timestamp, 'bids', 'asks', 'price', 'amount');
    }

    /**
     * @ignore
     */
    parseTrade (trade: Dict, market: Market = undefined): Trade {
        const rawTrade = trade;
        trade = this.normalizeMatchEngineEvent (trade);
        const marketId = this.safeString2 (trade, 'market', 'symbol');
        market = this.safeMarket (marketId, market);
        const timestamp = this.matchEngineTimestamp (trade);
        const price = this.safeString (trade, 'price');
        const amount = this.safeStringN (trade, [ 'gross_base_amount', 'amount', 'base_amount', 'quantity' ]);
        const cost = this.safeStringN (trade, [ 'gross_quote_amount', 'gross_quote', 'cost', 'quote_amount', 'quote_quantity', 'value' ]);
        const side = this.safeStringLower (trade, 'side');
        let feeCost = this.safeString (trade, 'fee_amount');
        let feeCurrency = this.safeString (trade, 'fee_asset');
        const feeAsset = this.safeValue (trade, 'fee_asset');
        if (this.safeValue (trade, 'buyer_fee_asset') !== undefined || this.safeValue (trade, 'seller_fee_asset') !== undefined || this.safeValue (trade, 'buyer_fee') !== undefined || this.safeValue (trade, 'seller_fee') !== undefined) {
            if (side === 'buy') {
                feeCost = this.safeString2 (trade, 'buyer_fee_amount', 'buyer_fee');
                feeCurrency = this.safeString (trade, 'buyer_fee_asset', market['base']);
            } else if (side === 'sell') {
                feeCost = this.safeString2 (trade, 'seller_fee_amount', 'seller_fee');
                feeCurrency = this.safeString (trade, 'seller_fee_asset', market['quote']);
            }
        } else if (feeAsset !== undefined && typeof feeAsset === 'object') {
            if (side === 'buy') {
                feeCost = this.safeString2 (trade, 'buyer_fee_amount', 'buyer_fee');
                feeCurrency = this.safeString (trade, 'base_asset', market['base']);
            } else if (side === 'sell') {
                feeCost = this.safeString2 (trade, 'seller_fee_amount', 'seller_fee');
                feeCurrency = this.safeString (trade, 'quote_asset', market['quote']);
            }
        }
        let fee = undefined;
        if (feeCost !== undefined && feeCurrency !== undefined) {
            fee = {
                'cost': feeCost,
                'currency': feeCurrency,
            };
        }
        let orderId = this.safeStringN (trade, [ 'order', 'order_id' ]);
        if (orderId === undefined) {
            orderId = (side === 'buy') ? this.safeString (trade, 'buyer_order_id') : this.safeString (trade, 'seller_order_id');
        }
        if (orderId === undefined) {
            orderId = this.safeStringN (trade, [ 'taker_order_id', 'maker_order_id' ]);
        }
        let takerOrMaker = this.safeString2 (trade, 'takerOrMaker', 'liquidity');
        const liquidity = this.safeDict (trade, 'liquidity');
        if (liquidity !== undefined && side !== undefined) {
            const liquiditySide = (side === 'buy') ? 'buyer' : 'seller';
            takerOrMaker = this.safeStringLower (liquidity, liquiditySide);
        }
        return this.safeTrade ({
            'id': this.safeString2 (trade, 'id', 'trade_id'),
            'order': orderId,
            'timestamp': timestamp,
            'datetime': this.iso8601 (timestamp),
            'symbol': market['symbol'],
            'type': this.safeStringLower (trade, 'order_type', this.safeStringLower (trade, 'type')),
            'side': side,
            'takerOrMaker': takerOrMaker,
            'price': price,
            'amount': amount,
            'cost': cost,
            'fee': fee,
            'info': rawTrade,
        }, market);
    }

    /**
     * @method
     * @name twofinance#fetchTrades
     * @description fetches public trades projected from signed Match Engine events
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} symbol unified market symbol
     * @param {int} [since] timestamp in ms of the earliest trade to fetch
     * @param {int} [limit] the maximum number of trades to return
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @param {string} [params.from_id] return trades after this exchange trade id
     * @returns {object[]} a list of [trade structures](https://docs.ccxt.com/#/?id=trade-structure)
     */
    async fetchTrades (symbol: string, since: Int = undefined, limit: Int = undefined, params = {}): Promise<Trade[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = { 'base': market['base'], 'quote': market['quote'] };
        if (since !== undefined) {
            request['since'] = since;
        }
        if (limit !== undefined) {
            request['limit'] = limit;
        }
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketsBaseQuoteTrades', this.extend (request, params));
        const trades = this.safeList (response, 'trades', response);
        return this.parseTrades (trades, market, since, limit);
    }

    /**
     * @ignore
     */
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

    /**
     * @method
     * @name twofinance#fetchOHLCV
     * @description fetches V3 candles projected from authoritative Match Engine trades
     * @see https://gitlab.com/2finance/2finance-network
     * @param {string} symbol unified market symbol
     * @param {string} [timeframe] candle interval
     * @param {int} [since] timestamp in ms of the earliest candle to fetch
     * @param {int} [limit] the maximum number of candles to return
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @param {int} [params.until] timestamp in ms of the latest candle to fetch
     * @returns {object[]} a list of [OHLCV structures](https://docs.ccxt.com/#/?id=ohlcv-structure)
     */
    async fetchOHLCV (symbol: string, timeframe: string = '1m', since: Int = undefined, limit: Int = undefined, params = {}): Promise<OHLCV[]> {
        await this.loadMarkets ();
        const market = this.market (symbol);
        const request: Dict = {
            'base': market['base'],
            'quote': market['quote'],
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
        const response = await this.requestWithRetry ('publicGetApiV2ExchangeMarketsBaseQuoteOhlcv', this.extend (request, params));
        const candles = this.safeList2 (response, 'ohlcv', 'candles', response);
        return this.parseOHLCVs (candles, market, timeframe, since, limit);
    }

    /**
     * @ignore
     */
    parseOrderStatus (status: Str): Str {
        const statuses: Dict = {
            '0': 'canceled',
            '1': 'open',
            '2': 'closed',
            '3': 'open',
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

    /**
     * @ignore
     */
    parseOrder (order: Dict, market: Market = undefined): Order {
        const rawOrder = order;
        order = this.normalizeMatchEngineEvent (order);
        const orderSnapshot = this.safeDict (order, 'order_snapshot');
        if (orderSnapshot !== undefined) {
            order = this.extend (order, orderSnapshot);
        }
        const marketId = this.safeStringN (order, [ 'market_id', 'market', 'symbol' ]);
        market = this.safeMarket (marketId, market);
        const timestamp = this.safeInteger2 (order, 'timestamp_ms', 'created_at_ms', this.matchEngineTimestamp (order));
        const feeCost = this.safeString (order, 'fee_amount');
        let fee = undefined;
        if (feeCost !== undefined) {
            fee = {
                'cost': feeCost,
                'currency': this.safeString (order, 'fee_asset'),
            };
        }
        let status = this.safeStringLower2 (order, 'status', 'order_status');
        if (status === undefined) {
            const eventType = this.safeString (order, 'event_type');
            const eventStatuses: Dict = {
                'ORDER_ACCEPTED': 'open',
                'ORDER_UPDATED': 'open',
                'ORDER_MODIFIED': 'open',
                'ORDER_REPLACED': 'open',
                'ORDER_REDUCED': 'open',
                'ORDER_EXECUTED': 'open',
                'ORDER_PARTIALLY_FILLED': 'open',
                'ORDER_FILLED': 'closed',
                'ORDER_CANCELED': 'canceled',
                'ORDER_CANCELLED': 'canceled',
                'ORDER_REJECTED': 'rejected',
                'ORDER_EXPIRED': 'expired',
            };
            status = this.safeString (eventStatuses, eventType);
        }
        return this.safeOrder ({
            'id': this.safeStringN (order, [ 'id', 'order_id', 'client_order_id' ]),
            'clientOrderId': this.safeString (order, 'client_order_id'),
            'info': rawOrder,
            'timestamp': timestamp,
            'datetime': this.iso8601 (timestamp),
            'lastTradeTimestamp': this.safeInteger (order, 'last_trade_timestamp_ms'),
            'status': this.parseOrderStatus (status),
            'symbol': market['symbol'],
            'type': this.safeStringLower2 (order, 'type', 'order_type'),
            'timeInForce': this.safeString (order, 'time_in_force'),
            'postOnly': this.safeBool (order, 'post_only'),
            'side': this.safeStringLower (order, 'side'),
            'price': this.safeString (order, 'price'),
            'triggerPrice': undefined,
            'cost': this.safeString (order, 'cost'),
            'amount': this.safeString2 (order, 'amount', 'quantity'),
            'filled': this.safeString2 (order, 'filled', 'executed_quantity'),
            'remaining': this.safeString2 (order, 'remaining', 'leaves_quantity'),
            'fee': fee,
            'average': this.safeString (order, 'average'),
            'trades': undefined,
        }, market);
    }

    /**
     * @method
     * @name twofinance#createOrder
     * @description creates an idempotent order through the authenticated Order Gateway
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} symbol unified market symbol
     * @param {string} type order type, must be allowed by the market capabilities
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
        await this.loadMarkets ();
        const market = this.market (symbol);
        if (!market['active']) {
            throw new MarketClosed (this.id + ' market ' + market['symbol'] + ' is not active');
        }
        const marketInfo = this.safeDict (market, 'info', {});
        const capabilities = this.safeDict (marketInfo, 'capabilities', {});
        const operations = this.safeList (capabilities, 'operations', []);
        const operationsLength = operations.length;
        if (operationsLength > 0 && !this.inArray ('ORDER_SUBMIT', operations)) {
            throw new NotSupported (this.id + ' createOrder() is not supported for ' + market['symbol']);
        }
        const upperType = type.toUpperCase ();
        const orderTypes = this.safeList (capabilities, 'order_types', []);
        const orderTypesLength = orderTypes.length;
        if (orderTypesLength > 0 && !this.inArray (upperType, orderTypes)) {
            throw new InvalidOrder (this.id + ' ' + type + ' orders are not supported for ' + market['symbol']);
        }
        if (upperType === 'LIMIT' && price === undefined) {
            throw new InvalidOrder (this.id + ' limit orders require a price');
        }
        const clientOrderId = this.safeString2 (params, 'clientOrderId', 'client_order_id', this.uuid ());
        params = this.omit (params, [ 'clientOrderId', 'client_order_id' ]);
        const timeInForce = this.safeString2 (params, 'timeInForce', 'time_in_force', 'GTC').toUpperCase ();
        params = this.omit (params, [ 'timeInForce', 'time_in_force' ]);
        const timeInForceValues = this.safeList (capabilities, 'time_in_force', []);
        const timeInForceValuesLength = timeInForceValues.length;
        if (timeInForceValuesLength > 0 && !this.inArray (timeInForce, timeInForceValues)) {
            throw new InvalidOrder (this.id + ' timeInForce ' + timeInForce + ' is not supported for ' + market['symbol']);
        }
        const idempotencyKey = this.safeString2 (params, 'idempotencyKey', 'idempotency_key', clientOrderId);
        params = this.omit (params, [ 'idempotencyKey', 'idempotency_key' ]);
        const request: Dict = {
            'client_order_id': clientOrderId,
            'idempotency_key': idempotencyKey,
            'market': market['id'],
            'type': type.toLowerCase (),
            'side': side.toLowerCase (),
            'amount': this.amountToPrecision (symbol, amount),
            'time_in_force': timeInForce,
        };
        if (price !== undefined) {
            request['price'] = this.priceToPrecision (symbol, price);
        }
        const paramKeys = Object.keys (params);
        const paramKeysLength = paramKeys.length;
        if (paramKeysLength > 0) {
            request['params'] = params;
        }
        const response = await this.requestWithRetry ('privatePostApiV2ExchangeOrders', request);
        return this.parseOrder (response, market);
    }

    /**
     * @method
     * @name twofinance#cancelOrder
     * @description cancels an order idempotently through the authenticated Order Gateway
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} id exchange order id
     * @param {string} [symbol] unified market symbol
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @param {string} [params.clientOrderId] client order identifier for correlation
     * @param {string} [params.idempotencyKey] idempotency key for safe retries
     * @returns {object} an [order structure](https://docs.ccxt.com/#/?id=order-structure)
     */
    async cancelOrder (id: string, symbol: Str = undefined, params = {}): Promise<Order> {
        await this.loadMarkets ();
        let market = undefined;
        if (symbol !== undefined) {
            market = this.market (symbol);
            const marketInfo = this.safeDict (market, 'info', {});
            const capabilities = this.safeDict (marketInfo, 'capabilities', {});
            const operations = this.safeList (capabilities, 'operations', []);
            const operationsLength = operations.length;
            if (operationsLength > 0 && !this.inArray ('ORDER_CANCEL', operations)) {
                throw new NotSupported (this.id + ' cancelOrder() is not supported for ' + market['symbol']);
            }
        }
        const clientOrderId = this.safeString2 (params, 'clientOrderId', 'client_order_id', id);
        const idempotencyKey = this.safeString2 (params, 'idempotencyKey', 'idempotency_key', clientOrderId + '-cancel');
        const request: Dict = {
            'order_id': this.encodeURIComponent (id),
            'client_order_id': clientOrderId,
            'idempotency_key': idempotencyKey,
        };
        if (market !== undefined) {
            request['market'] = market['id'];
        }
        params = this.omit (params, [ 'clientOrderId', 'client_order_id', 'idempotencyKey', 'idempotency_key' ]);
        const response = await this.requestWithRetry ('privateDeleteApiV2ExchangeOrdersOrderId', this.extend (request, params));
        return this.parseOrder (response, market);
    }

    /**
     * @method
     * @name twofinance#fetchOrder
     * @description fetches an order from the authenticated account projection
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} id exchange order id or client order id
     * @param {string} [symbol] unified market symbol
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object} an [order structure](https://docs.ccxt.com/#/?id=order-structure)
     */
    async fetchOrder (id: string, symbol: Str = undefined, params = {}): Promise<Order> {
        await this.loadMarkets ();
        let market = undefined;
        if (symbol !== undefined) {
            market = this.market (symbol);
        }
        const response = await this.requestWithRetry ('privateGetApiV2ExchangeOrdersOrderId', this.extend ({ 'order_id': this.encodeURIComponent (id) }, params));
        return this.parseOrder (response, market);
    }

    /**
     * @method
     * @name twofinance#fetchOpenOrders
     * @description fetches open orders from the authenticated account projection
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} [symbol] unified market symbol
     * @param {int} [since] timestamp in ms of the earliest order to fetch
     * @param {int} [limit] the maximum number of orders to return
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object[]} a list of [order structures](https://docs.ccxt.com/#/?id=order-structure)
     */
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
        const response = await this.requestWithRetry ('privateGetApiV2ExchangeOrdersOpen', this.extend (request, params));
        const orders = this.safeList (response, 'orders', response);
        return this.parseOrders (orders, market, since, limit);
    }

    /**
     * @method
     * @name twofinance#fetchClosedOrders
     * @description fetches filled, canceled, rejected and expired orders from the authenticated account projection
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {string} [symbol] unified market symbol
     * @param {int} [since] timestamp in ms of the earliest order to fetch
     * @param {int} [limit] the maximum number of orders to return
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object[]} a list of [order structures](https://docs.ccxt.com/#/?id=order-structure)
     */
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
        const response = await this.requestWithRetry ('privateGetApiV2ExchangeOrdersClosed', this.extend (request, params));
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
        const response = await this.requestWithRetry ('privateGetApiV2ExchangeMyTrades', this.extend (request, params));
        const trades = this.safeList (response, 'trades', response);
        return this.parseTrades (trades, market, since, limit);
    }

    /**
     * @method
     * @name twofinance#fetchBalance
     * @description fetches balances for the account bound to the limited API credential
     * @see https://gitlab.com/2finance/2finance-network/-/blob/main/docs/ccxt_typescript_integration_plan.md
     * @param {object} [params] extra parameters specific to the exchange API endpoint
     * @returns {object} a [balance structure](https://docs.ccxt.com/#/?id=balance-structure)
     */
    async fetchBalance (params = {}): Promise<Balances> {
        const response = await this.requestWithRetry ('privateGetApiV2ExchangeAccountBalance', params);
        return this.parseOperationalBalance (response);
    }

    /**
     * @ignore
     */
    parseOperationalBalance (response: Dict): Balances {
        const balances = this.safeValue2 (response, 'balances', 'assets', response);
        const result: Dict = { 'info': response };
        const keys = Object.keys (balances);
        for (let i = 0; i < keys.length; i++) {
            const code = this.safeCurrencyCode (keys[i]);
            const balance = balances[keys[i]];
            let free = this.safeString (balance, 'free');
            let used = this.safeString (balance, 'used');
            let total = this.safeString (balance, 'total');
            const totalOperational = this.safeString (balance, 'total_operational');
            const lockedOrders = this.safeString (balance, 'locked_orders', '0');
            const lockedWithdraw = this.safeString (balance, 'locked_withdraw', '0');
            const pendingSettlement = this.safeString (balance, 'pending_settlement', '0');
            if (totalOperational !== undefined) {
                total = totalOperational;
                used = Precise.stringAdd (Precise.stringAdd (lockedOrders, lockedWithdraw), pendingSettlement);
                free = Precise.stringSub (total, used);
            }
            result[code] = {
                'free': free,
                'used': used,
                'total': total,
            };
        }
        return this.safeBalance (result);
    }

    /**
     * @ignore
     */
    async requestWithRetry (method, params = {}) {
        const attempts = Math.max (1, this.safeInteger (this.options, 'fetchRetryAttempts', 2));
        const delay = Math.max (0, this.safeInteger (this.options, 'fetchRetryDelay', 250));
        for (let i = 0; i < attempts; i++) {
            try {
                return await this[method] (params);
            } catch (e) {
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
        throw new ExchangeError (this.id + ' request retry loop exhausted');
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
            const timestamp = this.nextRequestTimestamp ().toString ();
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
        const error = this.safeDict (response, 'error');
        const code = (error === undefined) ? this.safeStringN (response, [ 'code', 'reason_code', 'error' ]) : this.safeStringN (error, [ 'code', 'reason_code' ]);
        if (code !== undefined) {
            const feedback = this.id + ' ' + this.json (response);
            this.throwExactlyMatchedException (this.exceptions['exact'], code, feedback);
            throw new ExchangeError (feedback);
        }
        if (httpCode >= 400) {
            const feedback = this.id + ' ' + body;
            if (httpCode === 401) {
                throw new AuthenticationError (feedback);
            }
            if (httpCode === 403) {
                throw new PermissionDenied (feedback);
            }
            if (httpCode === 429) {
                throw new RateLimitExceeded (feedback);
            }
            if (httpCode >= 500) {
                throw new ExchangeNotAvailable (feedback);
            }
            throw new ExchangeError (this.id + ' ' + body);
        }
        return undefined;
    }
}

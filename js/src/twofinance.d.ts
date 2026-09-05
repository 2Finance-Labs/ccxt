import Exchange from './abstract/twofinance.js';
import type { Balances, Dict, Int, Market, Num, OHLCV, Order, OrderBook, OrderSide, OrderType, Str, Ticker, Trade, int, NullableDict } from './base/types.js';
/**
 * @class twofinance
 * @augments Exchange
 */
export default class twofinance extends Exchange {
    describe(): any;
    encodeMarketId(marketId: string): string;
    matchEngineSymbolId(market: Market, params?: {}): Int;
    matchEngineWalletId(params?: {}): Int;
    normalizeMatchEngineEvent(message: Dict): Dict;
    matchEngineTimestamp(message: Dict): Int;
    marketFromMatchEngineMessage(message: Dict): Market;
    parseMarket(market: Dict): Market;
    fetchMarkets(params?: {}): Promise<Market[]>;
    fetchTime(params?: {}): Promise<Int>;
    parseTicker(ticker: Dict, market?: Market): Ticker;
    fetchTicker(symbol: string, params?: {}): Promise<Ticker>;
    watchTicker(symbol: string, params?: {}): Promise<Ticker>;
    fetchOrderBook(symbol: string, limit?: Int, params?: {}): Promise<OrderBook>;
    watchOrderBook(symbol: string, limit?: Int, params?: {}): Promise<OrderBook>;
    parseTrade(trade: Dict, market?: Market): Trade;
    fetchTrades(symbol: string, since?: Int, limit?: Int, params?: {}): Promise<Trade[]>;
    watchTrades(symbol: string, since?: Int, limit?: Int, params?: {}): Promise<Trade[]>;
    watchMarketData(channel: string, market: Market, messageHash: string, params?: {}): Promise<any>;
    parseOHLCV(ohlcv: any, market?: Market): OHLCV;
    fetchOHLCV(symbol: string, timeframe?: string, since?: Int, limit?: Int, params?: {}): Promise<OHLCV[]>;
    parseOrderStatus(status: Str): Str;
    parseOrder(order: Dict, market?: Market): Order;
    createOrder(symbol: string, type: OrderType, side: OrderSide, amount: Num, price?: Num, params?: {}): Promise<Order>;
    cancelOrder(id: string, symbol?: Str, params?: {}): Promise<Order>;
    requestOrderWs(op: string, params?: {}): Promise<any>;
    handleMessage(client: any, message: any): void;
    handleMarketDataMessage(client: any, message: any): void;
    normalizeMarketDataChannel(channel: Str): Str;
    marketDataPayload(message: any): any;
    normalizeMatchEngineLevels(levels: any): any[];
    handleOrderBookMessage(client: any, message: any): void;
    handleTradesMessage(client: any, message: any): void;
    handleTickerMessage(client: any, message: any): void;
    fetchOrder(id: string, symbol?: Str, params?: {}): Promise<Order>;
    fetchOpenOrders(symbol?: Str, since?: Int, limit?: Int, params?: {}): Promise<Order[]>;
    fetchClosedOrders(symbol?: Str, since?: Int, limit?: Int, params?: {}): Promise<Order[]>;
    fetchMyTrades(symbol?: Str, since?: Int, limit?: Int, params?: {}): Promise<Trade[]>;
    fetchBalance(params?: {}): Promise<Balances>;
    fetchWithRetry(method: any, params?: {}): Promise<any>;
    sign(path: any, api?: any, method?: string, params?: {}, headers?: NullableDict, body?: Str): {
        url: string;
        method: string;
        body: string;
        headers: Dict;
    };
    handleErrors(httpCode: int, reason: string, url: string, method: string, headers: Dict, body: string, response: any, requestHeaders: any, requestBody: any): any;
}

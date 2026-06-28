import { implicitReturnType } from '../base/types.js';
import { Exchange as _Exchange } from '../base/Exchange.js';
interface Exchange {
    publicGetApiV1ExchangeMarkets(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeMarketsMarket(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeMarketsMarketTicker(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeMarketsMarketOrderbook(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeMarketsMarketTrades(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeMarketsMarketOhlcv(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeTime(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeStatus(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeAuditBatchesBatchId(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeAuditEventsEventId(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeAuditSequencesEngineIdSequence(params?: {}): Promise<implicitReturnType>;
    publicGetApiV1ExchangeRecoveryEngineId(params?: {}): Promise<implicitReturnType>;
    privateGetApiV1ExchangeAccountBalance(params?: {}): Promise<implicitReturnType>;
    privateGetApiV1ExchangeOrdersOrderId(params?: {}): Promise<implicitReturnType>;
    privateGetApiV1ExchangeOrdersOpen(params?: {}): Promise<implicitReturnType>;
    privateGetApiV1ExchangeOrdersClosed(params?: {}): Promise<implicitReturnType>;
    privateGetApiV1ExchangeMyTrades(params?: {}): Promise<implicitReturnType>;
    privatePostApiV1ExchangeOrders(params?: {}): Promise<implicitReturnType>;
    privateDeleteApiV1ExchangeOrdersOrderId(params?: {}): Promise<implicitReturnType>;
}
declare abstract class Exchange extends _Exchange {
}
export default Exchange;

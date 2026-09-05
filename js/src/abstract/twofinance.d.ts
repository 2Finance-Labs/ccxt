import { implicitReturnType } from '../base/types.js';
import { Exchange as _Exchange } from '../base/Exchange.js';
interface Exchange {
    publicGetApiV2ExchangeMarkets(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeMarketsMarket(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeMarketsMarketTicker(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeMarketsMarketOrderbook(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeMarketsMarketTrades(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeMarketsMarketOhlcv(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeTime(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeStatus(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeAuditBatchesBatchId(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeAuditEventsEventId(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeAuditSequencesEngineIdSequence(params?: {}): Promise<implicitReturnType>;
    publicGetApiV2ExchangeRecoveryEngineId(params?: {}): Promise<implicitReturnType>;
    privateGetApiV2ExchangeAccountBalance(params?: {}): Promise<implicitReturnType>;
    privateGetApiV2ExchangeOrdersOrderId(params?: {}): Promise<implicitReturnType>;
    privateGetApiV2ExchangeOrdersOpen(params?: {}): Promise<implicitReturnType>;
    privateGetApiV2ExchangeOrdersClosed(params?: {}): Promise<implicitReturnType>;
    privateGetApiV2ExchangeMyTrades(params?: {}): Promise<implicitReturnType>;
    privatePostApiV2ExchangeOrders(params?: {}): Promise<implicitReturnType>;
    privateDeleteApiV2ExchangeOrdersOrderId(params?: {}): Promise<implicitReturnType>;
}
declare abstract class Exchange extends _Exchange {
}
export default Exchange;

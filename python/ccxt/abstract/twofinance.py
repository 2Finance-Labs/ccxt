from ccxt.base.types import Entry


class ImplicitAPI:
    public_get_api_v2_exchange_markets = publicGetApiV2ExchangeMarkets = Entry('api/v2/exchange/markets', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_markets_market = publicGetApiV2ExchangeMarketsMarket = Entry('api/v2/exchange/markets/{market}', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_markets_market_ticker = publicGetApiV2ExchangeMarketsMarketTicker = Entry('api/v2/exchange/markets/{market}/ticker', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_markets_market_orderbook = publicGetApiV2ExchangeMarketsMarketOrderbook = Entry('api/v2/exchange/markets/{market}/orderbook', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_markets_market_trades = publicGetApiV2ExchangeMarketsMarketTrades = Entry('api/v2/exchange/markets/{market}/trades', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_markets_market_ohlcv = publicGetApiV2ExchangeMarketsMarketOhlcv = Entry('api/v2/exchange/markets/{market}/ohlcv', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_time = publicGetApiV2ExchangeTime = Entry('api/v2/exchange/time', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_status = publicGetApiV2ExchangeStatus = Entry('api/v2/exchange/status', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_audit_batches_batch_id = publicGetApiV2ExchangeAuditBatchesBatchId = Entry('api/v2/exchange/audit/batches/{batch_id}', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_audit_events_event_id = publicGetApiV2ExchangeAuditEventsEventId = Entry('api/v2/exchange/audit/events/{event_id}', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_audit_sequences_engine_id_sequence = publicGetApiV2ExchangeAuditSequencesEngineIdSequence = Entry('api/v2/exchange/audit/sequences/{engine_id}/{sequence}', 'public', 'GET', {'cost': 1})
    public_get_api_v2_exchange_recovery_engine_id = publicGetApiV2ExchangeRecoveryEngineId = Entry('api/v2/exchange/recovery/{engine_id}', 'public', 'GET', {'cost': 1})
    private_get_api_v2_exchange_account_balance = privateGetApiV2ExchangeAccountBalance = Entry('api/v2/exchange/account/balance', 'private', 'GET', {'cost': 1})
    private_get_api_v2_exchange_orders_order_id = privateGetApiV2ExchangeOrdersOrderId = Entry('api/v2/exchange/orders/{order_id}', 'private', 'GET', {'cost': 1})
    private_get_api_v2_exchange_orders_open = privateGetApiV2ExchangeOrdersOpen = Entry('api/v2/exchange/orders/open', 'private', 'GET', {'cost': 1})
    private_get_api_v2_exchange_orders_closed = privateGetApiV2ExchangeOrdersClosed = Entry('api/v2/exchange/orders/closed', 'private', 'GET', {'cost': 1})
    private_get_api_v2_exchange_my_trades = privateGetApiV2ExchangeMyTrades = Entry('api/v2/exchange/my/trades', 'private', 'GET', {'cost': 1})
    private_post_api_v2_exchange_orders = privatePostApiV2ExchangeOrders = Entry('api/v2/exchange/orders', 'private', 'POST', {'cost': 1})
    private_delete_api_v2_exchange_orders_order_id = privateDeleteApiV2ExchangeOrdersOrderId = Entry('api/v2/exchange/orders/{order_id}', 'private', 'DELETE', {'cost': 1})

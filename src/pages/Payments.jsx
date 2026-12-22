import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  RefreshCw,
  RotateCw,
} from 'lucide-react';
import paymentService from '../services/payment.service';

const PAGE_SIZE = 20;

const VIEWS = [
  { id: 'undelivered', label: 'Paid, not delivered', params: { fulfilment: 'FAILED' } },
  { id: 'all', label: 'All payments', params: {} },
];

const TYPE_LABELS = {
  EVENT: 'Event ticket',
  SESSION: 'Session',
  MEMBERSHIP: 'Membership',
  MEMBERSHIP_REQUEST: 'Membership request',
  FEATURE_REQUEST: 'Feature access',
  SERVICE: 'Service',
  SOS: 'SOS program',
  PRODUCT: 'Product',
  OTHER: 'Other',
};

const STATUS_STYLES = {
  SUCCESS: 'bg-green-100 text-green-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  FAILED: 'bg-red-100 text-red-700',
  REFUNDED: 'bg-gray-100 text-gray-700',
};

const DELIVERY = {
  DONE: { label: 'Delivered', style: 'bg-green-100 text-green-700' },
  PENDING: { label: 'In progress', style: 'bg-yellow-100 text-yellow-700' },
  PROCESSING: { label: 'In progress', style: 'bg-yellow-100 text-yellow-700' },
  FAILED: { label: 'Not delivered', style: 'bg-red-100 text-red-700' },
};

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

const formatAmount = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0);

const getCustomer = (payment) => ({
  name: payment.metadata?.buyer?.name || payment.userId?.name || 'Unknown',
  phone: payment.metadata?.buyer?.phone || payment.phone || payment.metadata?.phone || payment.userId?.phone || '',
});

function Badge({ className, children }) {
  return (
    <span className={`inline-block whitespace-nowrap text-xs px-2 py-0.5 rounded-full font-medium ${className}`}>
      {children}
    </span>
  );
}

function DeliveryCell({ payment }) {
  if (payment.status !== 'SUCCESS' || !payment.fulfilment) {
    return <span className="text-sm text-gray-400">Not tracked</span>;
  }

  const { status, lastError, nextAttemptAt } = payment.fulfilment;
  const delivery = DELIVERY[status];

  return (
    <div className="space-y-1 max-w-xs">
      <Badge className={delivery.style}>{delivery.label}</Badge>
      {status === 'FAILED' && (
        <>
          <p className="text-xs text-red-700 break-words">{lastError}</p>
          <p className="text-xs text-gray-500">
            {nextAttemptAt
              ? `Next automatic retry: ${formatDateTime(nextAttemptAt)}`
              : 'Automatic retries are over. Fix the reason and retry, or refund.'}
          </p>
        </>
      )}
    </div>
  );
}

function Payments() {
  const [view, setView] = useState(VIEWS[0].id);
  const [page, setPage] = useState(1);
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ totalPages: 1, totalCount: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  const fetchPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const { params } = VIEWS.find((item) => item.id === view);
    const result = await paymentService.getAll({ ...params, page, limit: PAGE_SIZE });

    if (result.success) {
      setPayments(result.data?.payments || []);
      setPagination(result.data?.pagination || { totalPages: 1, totalCount: 0 });
    } else {
      setPayments([]);
      setError(result.message);
    }
    setIsLoading(false);
  }, [view, page]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const changeView = (nextView) => {
    setNotice(null);
    setPage(1);
    setView(nextView);
  };

  const handleRetry = async (payment) => {
    setRetryingId(payment._id);
    setNotice(null);
    const result = await paymentService.retryFulfilment(payment._id);
    setNotice({
      ok: result.success,
      text: result.success ? `${getCustomer(payment).name}'s order was delivered.` : result.message,
    });
    setRetryingId(null);
    fetchPayments();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CreditCard className="h-6 w-6" /> Payments
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Find customers who paid but did not get their ticket, membership or access, and deliver it again.
          </p>
        </div>
        <button
          onClick={fetchPayments}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Payment views">
        {VIEWS.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={view === item.id}
            onClick={() => changeView(item.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
              view === item.id
                ? 'bg-gray-800 border-gray-800 text-white'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2 px-4 py-3 rounded-lg border text-sm ${
            notice.ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.ok ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertCircle className="h-5 w-5 shrink-0" />}
          {notice.text}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          <AlertCircle className="h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-xl shadow-sm p-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-800" />
          <span className="ml-3 text-gray-600">Loading payments...</span>
        </div>
      ) : payments.length === 0 && !error ? (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center">
          <CheckCircle2 className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-lg font-medium text-gray-900">
            {view === 'undelivered' ? 'Every tracked payment has been delivered' : 'No payments yet'}
          </p>
          {view === 'undelivered' && (
            <p className="text-sm text-gray-500 mt-1">Payments made before this check was added are not tracked here.</p>
          )}
        </div>
      ) : payments.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="block md:table w-full">
              <thead className="hidden md:table-header-group bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Customer', 'For', 'Amount', 'Payment', 'Delivery', ''].map((heading) => (
                    <th key={heading || 'actions'} className="text-left px-6 py-4 text-sm font-medium text-gray-600">
                      {heading || <span className="sr-only">Actions</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {payments.map((payment) => {
                  const customer = getCustomer(payment);
                  return (
                    <tr key={payment._id} className="block md:table-row border-b border-gray-100 align-top py-3 md:py-0">
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4">
                        <p className="font-medium text-gray-900">{customer.name}</p>
                        <p className="text-sm text-gray-600">{customer.phone}</p>
                      </td>
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4">
                        <p className="text-sm text-gray-900">{TYPE_LABELS[payment.type] || payment.type}</p>
                        <p className="text-xs text-gray-500">{payment.eventId?.name || payment.sessionId?.name || ''}</p>
                      </td>
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4 text-sm text-gray-900 whitespace-nowrap">
                        {formatAmount(payment.finalAmount)}
                      </td>
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4">
                        <Badge className={STATUS_STYLES[payment.status] || STATUS_STYLES.REFUNDED}>
                          {payment.status}
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1 whitespace-nowrap">
                          {formatDateTime(payment.purchaseDateTime)}
                        </p>
                        <p className="text-xs text-gray-400">{payment.paymentId || payment.orderId}</p>
                      </td>
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4">
                        <DeliveryCell payment={payment} />
                      </td>
                      <td className="block md:table-cell px-4 py-1.5 md:px-6 md:py-4 md:text-right empty:hidden md:empty:table-cell">
                        {payment.status === 'SUCCESS' && payment.fulfilment?.status === 'FAILED' && (
                          <button
                            onClick={() => handleRetry(payment)}
                            disabled={retryingId !== null}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg hover:bg-gray-900 disabled:opacity-50 whitespace-nowrap"
                          >
                            {retryingId === payment._id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RotateCw className="h-4 w-4" />
                            )}
                            Retry now
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 text-sm text-gray-600">
              <span>
                Page {page} of {pagination.totalPages} ({pagination.totalCount} payments)
              </span>
              <div className="flex gap-2">
                <button
                  aria-label="Previous page"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="p-2 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  aria-label="Next page"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                  className="p-2 border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default Payments;

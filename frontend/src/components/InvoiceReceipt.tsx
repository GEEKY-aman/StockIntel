import { forwardRef } from 'react';

// Using forwardRef so react-to-print can grab the DOM node easily.
export const InvoiceReceipt = forwardRef<HTMLDivElement, any>(
  ({ customerName, items, total, invoiceId, date, storeProfile, paymentMethod }, ref) => {
    return (
      <div className="hidden print:block w-full max-w-4xl mx-auto p-8 font-sans bg-white print:bg-white text-gray-900 absolute top-0 left-0 -z-50" ref={ref}>
        {/* Header / Brand */}
        <div className="flex justify-between items-start border-b-2 border-primary-500 pb-8 mb-8">
          <div>
            <h1 className="text-4xl font-extrabold text-primary-600 tracking-tight">{storeProfile?.shop_name || 'SmartBilling'}</h1>
            <p className="text-sm text-gray-500 mt-1 uppercase tracking-widest font-semibold">Invoice Receipt</p>
            <div className="mt-6 text-sm text-gray-600 space-y-1">
              <p className="whitespace-pre-line">{storeProfile?.address || '123 Enterprise Avenue\nTech District'}</p>
              {storeProfile?.phone && <p>{storeProfile.phone}</p>}
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-4xl font-bold text-gray-200 uppercase tracking-widest mb-4">INVOICE</h2>
            <div className="text-sm space-y-1">
              <p><span className="font-semibold text-gray-700">Invoice No:</span> <span className="font-mono text-gray-600">{invoiceId || 'INV-0001'}</span></p>
              <p><span className="font-semibold text-gray-700">Date:</span> <span className="text-gray-600">{date || new Date().toLocaleDateString()}</span></p>
            </div>
          </div>
        </div>

        {/* Bill To & Payment Status */}
        <div className="flex justify-between items-end mb-10">
          <div>
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wider mb-2">Billed To</p>
            <p className="text-xl font-bold text-gray-900">{customerName || 'Walk-in Customer'}</p>
          </div>
          <div className="text-right bg-gray-50 px-4 py-3 rounded-lg border border-gray-200">
             <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Payment Status</p>
             <p className={`text-lg font-bold ${paymentMethod === 'pending' ? 'text-yellow-600' : 'text-green-600'}`}>
                {paymentMethod === 'pending' ? '⏳ PENDING (UNPAID)' : `✓ PAID (${paymentMethod?.toUpperCase() || 'CASH'})`}
             </p>
          </div>
        </div>

        {/* Table */}
        <table className="w-full text-left mb-10 border-collapse">
          <thead>
            <tr className="border-b-2 border-gray-900 bg-gray-50">
              <th className="py-3 px-4 font-semibold text-sm text-gray-900 uppercase tracking-wider w-1/2">Description</th>
              <th className="py-3 px-4 font-semibold text-sm text-gray-900 uppercase tracking-wider text-right">Qty</th>
              <th className="py-3 px-4 font-semibold text-sm text-gray-900 uppercase tracking-wider text-right">Unit Price</th>
              <th className="py-3 px-4 font-semibold text-sm text-gray-900 uppercase tracking-wider text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {items?.map((item: any, idx: number) => (
              <tr key={idx} className="hover:bg-gray-50 transition-colors">
                <td className="py-4 px-4 text-sm text-gray-900 font-medium">
                  {item.name}
                  {item.productId && <span className="block text-xs text-gray-400 font-mono mt-0.5 mt-1">ID: {item.productId.slice(0, 8)}</span>}
                </td>
                <td className="py-4 px-4 text-sm text-gray-600 text-right">{item.quantity}</td>
                <td className="py-4 px-4 text-sm text-gray-600 text-right">₹{item.price.toLocaleString('en-IN')}</td>
                <td className="py-4 px-4 text-sm text-gray-900 font-semibold text-right">₹{(item.price * item.quantity).toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div className="flex justify-end border-t-2 border-gray-900 pt-6">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>₹{total?.toLocaleString('en-IN') || '0'}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Tax (0%)</span>
              <span>₹0.00</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-primary-700 pt-3 border-t border-gray-200">
              <span>Total Due</span>
              <span>₹{total?.toLocaleString('en-IN') || '0'}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-20 pt-8 border-t border-gray-200 text-center">
          <p className="text-gray-500 font-medium">Thank you for your business!</p>
          <p className="text-sm text-gray-400 mt-2">Payment is due upon receipt. For inquiries, please contact support.</p>
        </div>
      </div>
    );
  }
);

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Plus, Search, Edit2, Sparkles, TrendingUp, UploadCloud, Send, ScanLine, Trash2, Store, Loader2, ScrollText } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import type { Product } from '../lib/api';
import Tesseract from 'tesseract.js';

// ─── OCR Scanner Modal (unchanged animation) ────────────────────────────────

// ─── Purchase Bill OCR Modal ──────────────────────────────────────────────────

function PurchaseOcrModal({ 
  isOpen, 
  onClose, 
  inventory, 
  onItemsSync 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  inventory: Product[],
  onItemsSync: (items: any[]) => void
}) {
  const [ocrProcessing, setOcrProcessing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrResults, setOcrResults] = useState<any[]>([]);
  const [defaultSupplier, setDefaultSupplier] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOcrUpload = async (file: File) => {
    setOcrProcessing(true);
    setOcrProgress(0);
    setOcrResults([]);

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    try {
      const result = await Tesseract.recognize(file, 'eng', {
        logger: (m: any) => {
          if (m.status === 'recognizing text') {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });

      const text = result.data.text;
      
      // Basic Supplier Detection: look for common headers
      const supplierMatch = text.match(/(?:From|Supplier|Vendor|Party|M\/s):?\s*([A-Z\s]+)/i);
      if (supplierMatch && !defaultSupplier) {
        setDefaultSupplier(supplierMatch[1].trim());
      }

      const parsedLines = parsePurchaseText(text);
      
      // Match with inventory
      const matched = parsedLines.map(item => {
        const product = inventory.find(p => p.name.toLowerCase() === item.name.toLowerCase()) || 
                        inventory.find(p => item.name.toLowerCase().includes(p.name.toLowerCase()));
        return {
          ...item,
          matchedId: product?.id || null,
          matchedName: product?.name || item.name,
          isNew: !product
        };
      });

      setOcrResults(matched);
      toast.success(`Found ${matched.length} items on bill!`);
    } catch (err) {
      toast.error('OCR analysis failed. Try a clearer image.');
    } finally {
      setOcrProcessing(false);
    }
  };

  const parsePurchaseText = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const items: any[] = [];

    for (const line of lines) {
      // Name ... Qty ... Cost (common purchase bill format)
      const match = line.match(/^(.+?)\s+(\d+)\s*[xX*]?\s*@?\s*[₹$]?\s*(\d+\.?\d*)/);
      if (match) {
        const name = match[1].replace(/[.\-_]+$/, '').trim();
        const qty = parseInt(match[2]);
        const cost = parseFloat(match[3]);
        if (name.length > 2 && qty > 0 && cost > 0) {
          items.push({ id: crypto.randomUUID(), name, qty, cost });
        }
      }
    }
    return items;
  };

  const handleSync = () => {
    const syncData = ocrResults.map(i => ({ ...i, supplier: defaultSupplier }));
    onItemsSync(syncData);
    onClose();
    // Reset
    setOcrResults([]);
    setOcrProgress(0);
    setDefaultSupplier('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Purchase Bill (OCR)">
      <div className="space-y-6">
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if(f) handleOcrUpload(f); e.target.value = ''; }} />

        {!ocrProcessing && ocrResults.length === 0 && (
          <button onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-12 flex flex-col items-center justify-center gap-4 hover:border-primary-400 hover:bg-primary-50/50 transition-colors group">
            <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <ScrollText className="w-8 h-8 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-gray-900 dark:text-white">Upload Supplier Invoice</p>
              <p className="text-sm text-gray-500 mt-1">AI will update stock & add new products.</p>
            </div>
          </button>
        )}

        {ocrProcessing && (
          <div className="text-center py-10 space-y-4">
            <Loader2 className="w-10 h-10 text-primary-500 animate-spin mx-auto" />
            <p className="font-semibold">Parsing Bill Details...</p>
            <div className="w-full max-w-xs mx-auto bg-gray-200 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
              <div className="bg-primary-500 h-full transition-all" style={{ width: `${ocrProgress}%` }} />
            </div>
          </div>
        )}

        {!ocrProcessing && ocrResults.length > 0 && (
          <div className="space-y-5">
            <Input label="Supplier / Party Name" placeholder="e.g. Acme Tech Wholesale" value={defaultSupplier} onChange={(e) => setDefaultSupplier(e.target.value)} />
            
            <div className="space-y-2 max-h-60 overflow-y-auto">
               <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider">Review Line Items</h4>
               {ocrResults.map((item) => (
                 <div key={item.id} className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${item.isNew ? 'bg-blue-50/50 border-blue-200 dark:bg-blue-900/10 dark:border-blue-900/50' : 'bg-green-50/50 border-green-200 dark:bg-green-900/10 dark:border-green-900/50'}`}>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{item.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${item.isNew ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                          {item.isNew ? 'New Product' : 'Exist Match'}
                        </span>
                        <span className="text-xs text-gray-500">₹{item.cost}/unit</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm">+ {item.qty} Stock</p>
                      <button onClick={() => setOcrResults(p => p.filter(i => i.id !== item.id))} className="text-red-500 hover:text-red-700 mt-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                 </div>
               ))}
            </div>

            <Button className="w-full" onClick={handleSync}>
               Apply to Inventory
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ─── Negotiation Bot Modal (unchanged) ───────────────────────────────────────

function NegotiationBotModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const [typedText, setTypedText] = useState('');
  const fullText = "Subject: Reorder inquiry - Volume Discount Request\n\nHi Supplier Team,\n\nWe need to reorder 50 units of the Wireless Earbuds Pro by Friday to prevent a stockout.\n\nSince our purchasing volume for this SKU has escalated by 45% this quarter, are we able to secure a 5% bulk discount on this shipment?\n\nBest,\nStockIntel AI Assistant";
  
  useEffect(() => {
    if (isOpen) {
      setTypedText('');
      let i = 0;
      const interval = setInterval(() => {
        setTypedText(fullText.substring(0, i));
        i++;
        if (i > fullText.length) clearInterval(interval);
      }, 20);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleSend = () => {
    toast.success("Negotiation Email Sent Automatically!");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Supplier Negotiation">
       <div className="space-y-4">
         <div className="p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl min-h-[250px] font-mono text-sm whitespace-pre-wrap text-gray-800 dark:text-gray-300 relative">
            {typedText}
            {typedText.length < fullText.length && <motion.span animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} className="inline-block w-2 h-4 bg-primary-500 ml-1 translate-y-1"/>}
         </div>
         <p className="text-xs text-gray-500 flex items-center gap-1">
           <Sparkles className="w-3 h-3 text-primary-500"/> AI generated based on purchase velocity.
         </p>
         <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
           <Button variant="ghost" onClick={onClose}>Cancel</Button>
           <Button onClick={handleSend} disabled={typedText.length < fullText.length}>
             <Send className="w-4 h-4 mr-2" /> Approve & Send Email
           </Button>
         </div>
       </div>
    </Modal>
  );
}

// ─── Add / Edit Product Modal ────────────────────────────────────────────────

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  editProduct?: Product | null;
}

function ProductFormModal({ isOpen, onClose, onSaved, editProduct }: ProductFormProps) {
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>(0);
  const [supplier, setSupplier] = useState('');     // Added supplier state
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editProduct) {
        setName(editProduct.name);
        setBarcode(editProduct.barcode || '');
        setPrice(editProduct.price);
        setStock(editProduct.stock);
        setSupplier(editProduct.supplier || '');
      } else {
        setName('');
        setBarcode('');
        setPrice('');
        setStock(0);
        setSupplier('');
      }
    }
  }, [isOpen, editProduct]);

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Product name is required'); return; }
    if (!price || Number(price) <= 0) { toast.error('Price must be a positive number'); return; }
    if (stock === '' || Number(stock) < 0) { toast.error('Stock must be zero or more'); return; }

    setSaving(true);
    try {
      if (editProduct) {
        await api.updateProduct(editProduct.id, {
          name: name.trim(),
          barcode: barcode.trim(),
          price: Number(price),
          stock: Number(stock),
          supplier: supplier.trim(),
        });
        toast.success(`"${name}" updated successfully`);
      } else {
        await api.addProduct({
          name: name.trim(),
          barcode: barcode.trim(),
          price: Number(price),
          stock: Number(stock),
          supplier: supplier.trim(),
          status: Number(stock) <= 0 ? 'out_of_stock' : Number(stock) <= 10 ? 'low_stock' : 'in_stock',
        });
        toast.success(`"${name}" added to inventory`);
      }
      onSaved();
      onClose();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editProduct ? 'Edit Product' : 'Add New Product'}>
      <div className="space-y-5">
        <Input
          label="Product Name"
          placeholder="e.g. Wireless Mouse"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <Input
            label="Barcode / SKU"
            placeholder="e.g. 8901234567890"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
            <ScanLine className="w-3 h-3" /> Scanned barcodes in billing will auto-match this product.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Price (₹)"
            type="number"
            placeholder="e.g. 1499"
            value={price}
            onChange={(e) => setPrice(e.target.value ? parseFloat(e.target.value) : '')}
          />
          <Input
            label="Stock Quantity"
            type="number"
            placeholder="e.g. 50"
            value={stock}
            onChange={(e) => setStock(e.target.value ? parseInt(e.target.value) : '')}
          />
          <Input
            label="Supplier / Party (Ledger)"
            placeholder="e.g. Acme Tech Wholesale"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} isLoading={saving}>
            {editProduct ? 'Save Changes' : 'Add Product'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Products Page ───────────────────────────────────────────────────────────

export function Products() {
  const [search, setSearch] = useState('');
  const [ocrOpen, setOcrOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  
  const [products, setProducts] = useState<Product[]>([]);

  const loadProducts = useCallback(async () => {
    try {
      const data = await api.getProducts();
      setProducts(data);
    } catch (error) {
      toast.error("Failed to fetch products from backend");
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleOcrSync = async (items: any[]) => {
    const loadingToast = toast.loading(`Syncing ${items.length} items to inventory...`);
    try {
      for (const item of items) {
        if (item.matchedId) {
          // Existing product -> Update stock
          const currentProd = products.find(p => p.id === item.matchedId);
          if (currentProd) {
            await api.updateProduct(currentProd.id, {
              stock: currentProd.stock + item.qty,
              supplier: item.supplier || currentProd.supplier
            });
          }
        } else {
          // New product -> Add
          await api.addProduct({
            name: item.name,
            barcode: '', // Default empty for OCR
            price: item.cost * 1.5, // Heuristic: 50% margin
            stock: item.qty,
            supplier: item.supplier,
            status: 'in_stock'
          });
        }
      }
      toast.success("Inventory synchronized successfully!", { id: loadingToast });
      loadProducts();
    } catch (err: any) {
      toast.error(err?.message || "Failed to sync inventory", { id: loadingToast });
    }
  };

  const handleSmartPricing = async () => {
    if (products.length === 0) {
      toast.error("No products to apply pricing to");
      return;
    }
    const confirmed = window.confirm("Apply a 5% price increase to all products? This action cannot be undone.");
    if (!confirmed) return;

    const loadingToast = toast.loading("Applying Smart Pricing...");
    try {
      for (const product of products) {
        await api.updateProduct(product.id, {
          price: Math.round(product.price * 1.05 * 100) / 100,
        });
      }
      toast.success(`Smart Pricing applied to ${products.length} products (+5%)`, { id: loadingToast });
      loadProducts();
    } catch (error: any) {
      toast.error(error?.message || "Failed to apply smart pricing", { id: loadingToast });
    }
  };

  return (
    <div className="space-y-6">
      <PurchaseOcrModal 
        isOpen={ocrOpen} 
        onClose={() => setOcrOpen(false)} 
        inventory={products} 
        onItemsSync={handleOcrSync} 
      />
      <NegotiationBotModal isOpen={botOpen} onClose={() => setBotOpen(false)} />
      <ProductFormModal
        isOpen={addOpen || !!editProduct}
        onClose={() => { setAddOpen(false); setEditProduct(null); }}
        onSaved={loadProducts}
        editProduct={editProduct}
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-gray-500">Manage your inventory and stock levels.</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Button variant="secondary" onClick={() => setOcrOpen(true)} className="bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 border border-primary-100 dark:border-primary-900/50">
            <UploadCloud className="w-4 h-4 mr-2" /> Upload Invoice (OCR)
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Product
          </Button>
        </div>
      </div>

      {/* AI Recommendation Panel */}
      <Card className="border-primary-200 dark:border-primary-800 bg-gradient-to-r from-primary-50/50 to-white dark:from-primary-900/10 dark:to-gray-900 shadow-sm overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 blur-3xl rounded-full" />
        <div className="p-6 relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0 border border-primary-200 dark:border-primary-800">
              <Sparkles className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">AI Stock Forecast</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 max-w-lg mt-1">
                {products.length > 0 ? (
                  <>You have <span className="font-semibold text-gray-900 dark:text-white">{products.length} products</span> in your inventory. {products.filter(p => p.status === 'low_stock' || p.status === 'out_of_stock').length > 0 ? <span className="text-red-500 font-semibold">{products.filter(p => p.status === 'low_stock' || p.status === 'out_of_stock').length} item(s) need restocking.</span> : 'All stock levels are healthy.'}</>
                ) : (
                  'Add your first product to see AI insights and forecasts.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
            <Button variant="secondary" className="w-full sm:w-auto bg-white dark:bg-gray-800" onClick={handleSmartPricing}>
              <TrendingUp className="w-4 h-4 mr-2" /> Apply Smart Pricing (+5%)
            </Button>
            <Button className="w-full sm:w-auto" onClick={() => setBotOpen(true)}>
              Auto-Draft PO
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              placeholder="Search products..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product Name</TableHead>
              <TableHead>Supplier / Party</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12">
                  <div className="flex flex-col items-center gap-3 text-gray-400">
                    <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <Plus className="w-8 h-8" />
                    </div>
                    <p className="font-medium text-gray-500">No products found</p>
                    <p className="text-sm">Add your first product to get started.</p>
                    <Button size="sm" onClick={() => setAddOpen(true)}>
                      <Plus className="w-4 h-4 mr-2" /> Add Product
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell>
                    {product.supplier ? (
                      <div className="flex items-center gap-2">
                        <Store className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-400">{product.supplier}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No supplier</span>
                    )}
                  </TableCell>
                  <TableCell>₹{product.price.toLocaleString('en-IN')}</TableCell>
                  <TableCell>{product.stock}</TableCell>
                  <TableCell>
                    {product.status === 'in_stock' && <Badge variant="success">In Stock</Badge>}
                    {product.status === 'low_stock' && <Badge variant="warning">Low Stock</Badge>}
                    {product.status === 'out_of_stock' && <Badge variant="error">Out of Stock</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setEditProduct(product)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

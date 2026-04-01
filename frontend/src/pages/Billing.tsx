import { useState, useEffect, useRef } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Plus, Trash2, Receipt, ScanLine, Bot, Sparkles, Search, Camera, CameraOff, Printer, CheckCircle, Wallet, Upload, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '../components/ui/Modal';
import { motion } from 'framer-motion';
import { api } from '../lib/api';
import type { Product } from '../lib/api';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { useReactToPrint } from 'react-to-print';
import { InvoiceReceipt } from '../components/InvoiceReceipt';
import Tesseract from 'tesseract.js';

interface InvoiceItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  productId?: string;
}

// ─── Live Webcam Barcode Scanner ─────────────────────────────────────────────
// Opens webcam → continuously scans using native AI or fallback → matches inventory

function ScannerModal({ isOpen, onClose, onProductSelected }: {
  isOpen: boolean;
  onClose: () => void;
  onProductSelected: (product: Product) => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load products
  useEffect(() => {
    if (isOpen) {
      setScannedCode(null);
      setSearch('');
      setCameraError(null);
      setCameraActive(true);
      api.getProducts().then(setProducts).catch(() => {
        toast.error('Failed to load inventory');
      });
    } else {
      stopCamera();
    }
  }, [isOpen]);

  const startCameraAndScan = async () => {
    scanningRef.current = true;
    let html5Qr: Html5Qrcode | null = null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();

      // 1. Try Native BarcodeDetector (fast, ML-based, accurate loop)
      if ('BarcodeDetector' in window) {
        const detector = new (window as any).BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code']
        });

        const scanLoop = async () => {
          if (!scanningRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            try {
              const barcodes = await detector.detect(video);
              if (barcodes.length > 0) {
                handleSuccessfulScan(barcodes[0].rawValue);
                return; // stop loop
              }
            } catch (e) {
               // ignore occasional frame errors
            }
          }
          requestAnimationFrame(scanLoop);
        };
        scanLoop();
        return; 
      }

      // 2. Fallback: Draw video frames to hidden canvas and scan using html5-qrcode
      html5Qr = new Html5Qrcode('scanner-decode-temp', {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        verbose: false,
      });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      
      const scanFallbackLoop = async () => {
         if (!scanningRef.current) return;
         if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            
            const imgDataUrl = canvas.toDataURL('image/jpeg', 0.8);
            try {
              const file = await (await fetch(imgDataUrl)).blob();
              const result = await html5Qr!.scanFileV2(new File([file], 'frame.jpg'), false);
              if (result && result.decodedText) {
                 handleSuccessfulScan(result.decodedText);
                 return; 
              }
            } catch(e) { /* ignore no barcode found */ }
         }
         setTimeout(() => {
            requestAnimationFrame(scanFallbackLoop);
         }, 500);
      };
      scanFallbackLoop();

    } catch (err: any) {
      console.error('Camera error:', err);
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera access denied. Please allow camera permissions.'
          : 'Could not access camera. Try uploading an image instead.'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (cameraActive && isOpen && !scannedCode) {
      startCameraAndScan();
    }
    return () => {
      scanningRef.current = false;
      stopCamera();
    };
  }, [cameraActive, isOpen, scannedCode]);

  const stopCamera = () => {
    scanningRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const handleSuccessfulScan = (code: string) => {
    setScannedCode(code);
    setSearch(code);
    stopCamera();
    setCameraActive(false);

    const matched = products.find(
      p => p.barcode && p.barcode.toLowerCase() === code.toLowerCase() && p.stock > 0
    );

    if (matched) {
      toast.success(`Product found: "${matched.name}"`);
      onProductSelected(matched);
      handleClose();
    } else {
      toast.success(`Barcode: ${code} — select a product below`);
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setCameraActive(false);

    try {
      if ('BarcodeDetector' in window) {
        const detector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128', 'qr_code'] });
        const img = new Image();
        img.src = URL.createObjectURL(file);
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
        const barcodes = await detector.detect(img);
        if (barcodes.length > 0) {
           handleSuccessfulScan(barcodes[0].rawValue);
           return;
        }
      }
      
      const html5Qr = new Html5Qrcode('scanner-decode-temp', {
          formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
      });
      const result = await html5Qr.scanFileV2(file, false);
      handleSuccessfulScan(result.decodedText);
      html5Qr.clear();
      
    } catch (e) {
      toast.error("No barcode detected in the uploaded image.");
      retryCamera(); 
    }
  };

  const retryCamera = () => {
    setScannedCode(null);
    setCameraError(null);
    setSearch('');
    setCameraActive(true);
  };

  const filtered = products.filter(p =>
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
     (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()))) && p.stock > 0
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Barcode Scanner">
      <div className="space-y-4">
        <div id="scanner-decode-temp" className="hidden" />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="hidden" />

        {!scannedCode && !cameraError && cameraActive && (
          <div className="relative rounded-xl overflow-hidden border-2 border-primary-500/30 bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full"
              style={{ minHeight: '260px', objectFit: 'cover' }}
            />
            
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-[300px] h-[180px] border-2 border-green-400/60 rounded-lg relative">
                <motion.div
                  animate={{ y: [-85, 85] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear", repeatType: "reverse" }}
                  className="absolute w-full h-[2px] bg-green-400 shadow-[0_0_10px_2px_rgba(34,197,94,0.5)]"
                />
              </div>
            </div>
            <div className="absolute bottom-3 left-0 right-0 text-center">
              <span className="text-white/80 text-xs font-medium bg-black/50 px-3 py-1 rounded-full backdrop-blur-sm shadow-md">
                Scanning... Point camera at barcode
              </span>
            </div>
          </div>
        )}

        {!scannedCode && !cameraError && (
          <div className="flex justify-center">
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()} className="w-full">
              <Camera className="w-4 h-4 mr-2" /> Upload Image Instead
            </Button>
          </div>
        )}

        {cameraError && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-4 rounded-xl text-center">
            <CameraOff className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-3">{cameraError}</p>
            <div className="flex gap-2 justify-center">
               <Button size="sm" onClick={() => fileInputRef.current?.click()}>
                Upload Image Instead
              </Button>
            </div>
          </div>
        )}

        {scannedCode && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <ScanLine className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs text-green-600 dark:text-green-400 font-medium">Barcode Detected</p>
                <p className="font-mono text-sm font-bold text-green-800 dark:text-green-200">{scannedCode}</p>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={retryCamera}>
              Scan Again
            </Button>
          </div>
        )}

        <div className="relative pt-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 mt-1" />
          <Input
            placeholder="Search inventory by name or barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-6 text-gray-400 text-sm">
            {products.length === 0
              ? 'No products in your inventory. Add products first.'
              : search
                ? `No products matching "${search}" with available stock.`
                : 'Point camera at barcode or search your inventory.'}
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto space-y-2">
            {filtered.map(product => (
              <button
                key={product.id}
                onClick={() => {
                  onProductSelected(product);
                  handleClose();
                }}
                className="w-full text-left p-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all flex items-center justify-between group"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{product.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Stock: {product.stock} units{product.barcode && <span className="ml-2 font-mono text-gray-400">| {product.barcode}</span>}
                  </p>
                </div>
                <span className="text-primary-600 dark:text-primary-400 font-semibold">₹{product.price.toLocaleString('en-IN')}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

// ─── Billing Page ────────────────────────────────────────────────────────────

export function Billing() {
  const [customerName, setCustomerName] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{customer?: string, items?: string}>({});
  
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [autoChase, setAutoChase] = useState(false);
  const [inventory, setInventory] = useState<Product[]>([]);
  const [activeAutocomplete, setActiveAutocomplete] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash'|'upi'|'card'|'pending'>('cash');

  // Print/Success Modal State
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<any>(null);
  const [storeProfile, setStoreProfile] = useState<any>(null);

  // OCR Upload State
  const [isOcrOpen, setIsOcrOpen] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrProcessing, setOcrProcessing] = useState(false);
  const [ocrRawText, setOcrRawText] = useState('');
  const [ocrParsedItems, setOcrParsedItems] = useState<InvoiceItem[]>([]);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePrint = useReactToPrint({ contentRef: receiptRef } as any);

  // Load initial data
  useEffect(() => {
    api.getProducts().then(setInventory).catch(() => {});
    api.getSettings().then(setStoreProfile).catch(() => {});
  }, []);

  // ─── OCR Processing ────────────────────────────────────────────────────────
  const handleOcrUpload = async (file: File) => {
    setOcrProcessing(true);
    setOcrProgress(0);
    setOcrRawText('');
    setOcrParsedItems([]);

    // Create preview URL
    const url = URL.createObjectURL(file);
    setOcrPreviewUrl(url);

    try {
      const result = await Tesseract.recognize(file, 'eng', {
        logger: (m: any) => {
          if (m.status === 'recognizing text') {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });

      const text = result.data.text;
      setOcrRawText(text);

      // Parse the extracted text into line items
      const parsed = parseInvoiceText(text);

      // Match with inventory: find existing products that match names
      const matched = parsed.map(item => {
        const product = inventory.find(p => p.name.toLowerCase() === item.name.toLowerCase()) || 
                        inventory.find(p => item.name.toLowerCase().includes(p.name.toLowerCase()));
        if (product) {
          return { ...item, name: product.name, price: product.price, productId: product.id };
        }
        return item; // No productId means not in inventory
      });

      setOcrParsedItems(matched);

      if (matched.some(i => i.productId)) {
        const count = matched.filter(i => i.productId).length;
        toast.success(`Detected ${count} inventory item(s)!`);
      } else {
        toast.error('Could not match any items with your inventory. Please review below.');
      }
    } catch (err) {
      toast.error('OCR failed. Please try a clearer image.');
    } finally {
      setOcrProcessing(false);
    }
  };

  /** Parse OCR text into structured invoice items */
  const parseInvoiceText = (text: string): InvoiceItem[] => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const items: InvoiceItem[] = [];

    for (const line of lines) {
      // Pattern 1: "Product Name    2   x   150.00    300.00"
      // Pattern 2: "Product Name    2    150.00"
      // Pattern 3: "2 x Product Name @ 150.00"
      // We look for lines containing at least one number that could be qty and one that looks like price

      // Try: name ... qty ... price (most common receipt format)
      const match1 = line.match(/^(.+?)\s+(\d+)\s*[xX×]?\s*@?\s*[₹$]?\s*(\d+\.?\d*)/);
      if (match1) {
        const name = match1[1].replace(/[.\-_]+$/, '').trim();
        const qty = parseInt(match1[2]);
        const price = parseFloat(match1[3]);
        if (name.length > 1 && qty > 0 && price > 0 && qty < 10000 && price < 1000000) {
          items.push({ id: crypto.randomUUID(), name, price, quantity: qty });
          continue;
        }
      }

      // Try: qty x name @ price
      const match2 = line.match(/^(\d+)\s*[xX×]\s+(.+?)\s*@?\s*[₹$]?\s*(\d+\.?\d*)$/);
      if (match2) {
        const qty = parseInt(match2[1]);
        const name = match2[2].replace(/[.\-_]+$/, '').trim();
        const price = parseFloat(match2[3]);
        if (name.length > 1 && qty > 0 && price > 0 && qty < 10000 && price < 1000000) {
          items.push({ id: crypto.randomUUID(), name, price, quantity: qty });
          continue;
        }
      }

      // Try: name followed by a price-like number at end
      const match3 = line.match(/^(.{3,})\s+[₹$]?\s*(\d+\.?\d*)$/);
      if (match3) {
        const name = match3[1].replace(/[.\-_\s]+$/, '').trim();
        const price = parseFloat(match3[2]);
        // Filter out lines that look like totals, subtotals, tax etc.
        const lowerName = name.toLowerCase();
        if (
          price > 0 && price < 1000000 && name.length > 2 &&
          !lowerName.includes('total') && !lowerName.includes('subtotal') &&
          !lowerName.includes('tax') && !lowerName.includes('gst') &&
          !lowerName.includes('discount') && !lowerName.includes('amount') &&
          !lowerName.includes('change') && !lowerName.includes('cash') &&
          !lowerName.includes('paid') && !lowerName.includes('balance') &&
          !lowerName.includes('invoice') && !lowerName.includes('date') &&
          !lowerName.includes('bill')
        ) {
          items.push({ id: crypto.randomUUID(), name, price, quantity: 1 });
        }
      }
    }

    return items;
  };

  const applyOcrItems = () => {
    const validItems = ocrParsedItems.filter(i => i.productId);
    if (validItems.length === 0) {
      toast.error('No inventory items to add.');
      return;
    }
    setItems(prev => [...prev, ...validItems]);
    toast.success(`${validItems.length} item(s) sync'd with inventory and added!`);
    setIsOcrOpen(false);
    // Cleanup
    setOcrParsedItems([]);
    setOcrRawText('');
    setOcrProgress(0);
    if (ocrPreviewUrl) URL.revokeObjectURL(ocrPreviewUrl);
    setOcrPreviewUrl(null);
  };

  const addItem = () => {
    setItems([...items, { id: crypto.randomUUID(), name: '', price: 0, quantity: 1 }]);
  };

  const handleProductSelected = (product: Product) => {
    // Check if product already exists in the invoice
    const existing = items.find(i => i.productId === product.id);
    if (existing) {
      setItems(items.map(i =>
        i.productId === product.id
          ? { ...i, quantity: i.quantity + 1 }
          : i
      ));
      toast.success(`Added another "${product.name}" (qty: ${existing.quantity + 1})`);
    } else {
      setItems([...items, {
        id: crypto.randomUUID(),
        name: product.name,
        price: product.price,
        quantity: 1,
        productId: product.id,
      }]);
      toast.success(`"${product.name}" added to invoice`);
    }
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const total = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!customerName.trim()) newErrors.customer = 'Customer name is required';
    if (items.length === 0) newErrors.items = 'Add at least one item to the invoice';
    
    if (items.some(item => !item.name.trim() || item.price <= 0 || item.quantity <= 0)) {
       newErrors.items = 'Please fill out all item details correctly';
    }
    
    if (items.some(item => !item.productId)) {
       newErrors.items = 'Some items are not linked to products in your inventory. Scan or select from autocomplete.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    
    setLoading(true);
    try {
      const resp = await api.createInvoice({
        customer_name: customerName,
        status: paymentMethod === 'pending' ? 'pending' : 'paid',
        payment_method: paymentMethod === 'pending' ? undefined : paymentMethod,
        items: items.map(item => ({
          product_id: item.productId,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
        })),
      });
      toast.success('Invoice created and stock deducted!');
      
      // Save data for receipt before clearing the form
      setLastInvoice({
         id: resp.id || 'INV-' + Math.floor(Math.random() * 100000),
         customerName,
         paymentMethod,
         items: [...items],
         total: total,
         date: new Date().toLocaleDateString(),
         storeProfile
      });
      setIsSuccessOpen(true);

      setCustomerName('');
      setItems([]);
      setAutoChase(false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onProductSelected={handleProductSelected}
      />

      {/* ─── OCR Upload Modal ───────────────────────────────── */}
      <Modal isOpen={isOcrOpen} onClose={() => { setIsOcrOpen(false); setOcrRawText(''); setOcrParsedItems([]); setOcrProgress(0); if(ocrPreviewUrl) URL.revokeObjectURL(ocrPreviewUrl); setOcrPreviewUrl(null); setOcrProcessing(false); }} title="Upload Invoice (OCR)">
        <div className="space-y-5">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleOcrUpload(file);
              e.target.value = '';
            }}
          />

          {/* Upload Area */}
          {!ocrProcessing && !ocrRawText && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-10 flex flex-col items-center justify-center gap-3 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors group"
            >
              <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-gray-900 dark:text-white">Click to upload an invoice image</p>
                <p className="text-sm text-gray-500 mt-1">Supports JPG, PNG, HEIC — We'll extract items using AI OCR</p>
              </div>
            </button>
          )}

          {/* Processing State */}
          {ocrProcessing && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 mx-auto bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-spin" />
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">Analyzing invoice...</p>
                <p className="text-sm text-gray-500 mt-1">AI is reading and extracting line items</p>
              </div>
              {/* Progress Bar */}
              <div className="w-full max-w-xs mx-auto bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-primary-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${ocrProgress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-sm font-mono text-gray-500">{ocrProgress}%</p>
            </div>
          )}

          {/* Results */}
          {!ocrProcessing && ocrRawText && (
            <div className="space-y-4">
              {/* Image Preview */}
              {ocrPreviewUrl && (
                <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 max-h-48">
                  <img src={ocrPreviewUrl} alt="Uploaded Invoice" className="w-full h-48 object-contain bg-gray-50 dark:bg-gray-800" />
                </div>
              )}

              {/* Parsed Items */}
              {ocrParsedItems.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" /> Detected {ocrParsedItems.length} Item(s)
                  </h4>
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {ocrParsedItems.map((item, idx) => {
                      const isMatched = !!item.productId;
                      return (
                        <div key={item.id} className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                          isMatched 
                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                        }`}>
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            isMatched ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{item.name}</p>
                            {!isMatched && <p className="text-[10px] text-red-600 dark:text-red-400 font-bold uppercase tracking-tight mt-0.5">Not in Inventory</p>}
                          </div>
                          <span className="text-sm text-gray-600 dark:text-gray-400 tabular-nums">×{item.quantity}</span>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">₹{item.price.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => setOcrParsedItems(prev => prev.filter(i => i.id !== item.id))}
                            className="text-red-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Raw Text (collapsible) */}
              <details className="group">
                <summary className="text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">
                  View Raw OCR Text
                </summary>
                <pre className="mt-2 text-xs bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 overflow-auto max-h-40 whitespace-pre-wrap font-mono text-gray-600 dark:text-gray-400">
                  {ocrRawText}
                </pre>
              </details>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                {ocrParsedItems.some(i => i.productId) && (
                  <Button onClick={applyOcrItems} className="flex-1">
                    <Plus className="w-4 h-4 mr-2" /> Add {ocrParsedItems.filter(i => i.productId).length} Item(s) to Invoice
                  </Button>
                )}
                {!ocrParsedItems.some(i => i.productId) && (
                  <div className="flex-1 text-center p-2 rounded-lg bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 text-xs font-medium border border-red-200 dark:border-red-900/30">
                    No items match your inventory. Please scan or add them manually on the Products page first.
                  </div>
                )}
                <Button 
                  variant="secondary" 
                  onClick={() => { fileInputRef.current?.click(); }}
                  className="flex-1"
                >
                  <Upload className="w-4 h-4 mr-2" /> Try Another Image
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Receipt className="w-6 h-6 text-primary-600" /> Create Invoice
        </h1>
        <p className="text-gray-500">Bill your customers and manage transactions.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Input 
            label="Customer Name" 
            placeholder="e.g. Acme Corp" 
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            error={errors.customer}
          />
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Line Items</h3>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setIsScannerOpen(true)} className="bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-900/40">
                  <ScanLine className="w-4 h-4 mr-2" /> Scan Barcode
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setIsOcrOpen(true)} className="bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/40">
                  <Upload className="w-4 h-4 mr-2" /> Upload Invoice
                </Button>
                <Button variant="ghost" size="sm" onClick={addItem}>
                  <Plus className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </div>
            </div>
            
            {errors.items && <p className="text-sm text-red-500">{errors.items}</p>}

            {items.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl text-gray-500 text-sm">
                No items added yet. Click 'Add Item' or 'Scan' to start.
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row gap-3 items-end">
                    <div className="flex-1 w-full relative">
                      <Input 
                        placeholder="Type product name to search..." 
                        value={item.name}
                        onChange={(e) => {
                          updateItem(item.id, 'name', e.target.value);
                          setActiveAutocomplete(item.id);
                        }}
                        onFocus={() => setActiveAutocomplete(item.id)}
                        onBlur={() => setTimeout(() => setActiveAutocomplete(null), 200)}
                      />
                      {/* Autocomplete dropdown */}
                      {activeAutocomplete === item.id && item.name.length >= 1 && (() => {
                        const suggestions = inventory.filter(p =>
                          p.name.toLowerCase().includes(item.name.toLowerCase()) &&
                          p.stock > 0 &&
                          p.id !== item.productId
                        );
                        if (suggestions.length === 0) return null;
                        return (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto">
                            {suggestions.slice(0, 5).map(product => (
                              <button
                                key={product.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setItems(items.map(i => i.id === item.id ? {
                                    ...i,
                                    name: product.name,
                                    price: product.price,
                                    productId: product.id,
                                  } : i));
                                  setActiveAutocomplete(null);
                                  toast.success(`"${product.name}" — ₹${product.price} auto-filled`);
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-primary-50 dark:hover:bg-primary-900/20 flex items-center justify-between border-b last:border-0 border-gray-100 dark:border-gray-800 transition-colors"
                              >
                                <div>
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">{product.name}</p>
                                  <p className="text-xs text-gray-400">Stock: {product.stock}{product.barcode && ` · ${product.barcode}`}</p>
                                </div>
                                <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">₹{product.price.toLocaleString('en-IN')}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    <div className="w-full sm:w-32">
                      <Input 
                        type="number" 
                        placeholder="Price" 
                        value={item.price || ''}
                        onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                      />
                    </div>
                    <div className="w-full sm:w-24">
                      <Input 
                        type="number" 
                        placeholder="Qty" 
                        value={item.quantity || ''}
                        onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <Button variant="ghost" className="shrink-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-3" onClick={() => removeItem(item.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {/* Automated Dynamic Discounts */}
            {items.some(i => i.name.toLowerCase().includes('docking')) && !items.some(i => i.name.toLowerCase().includes('discount')) && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl relative overflow-hidden"
              >
                 <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-2xl rounded-full" />
                 <div className="flex items-start gap-4 relative z-10">
                   <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                     <Sparkles className="w-5 h-5" />
                   </div>
                   <div className="flex-1">
                     <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">AI Suggestion: Clear Overstocked Inventory</h4>
                     <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                       The "USB-C Docking Station" has been in the warehouse for 6 months. Apply a 15% clearance discount to incentivize this purchase?
                     </p>
                     <Button 
                       size="sm" 
                       className="mt-3 bg-blue-600 hover:bg-blue-700 text-white border-none shadow-md shadow-blue-500/20"
                       onClick={() => {
                         const dock = items.find(i => i.name.toLowerCase().includes('docking'));
                         if (dock) {
                           setItems([...items, { id: crypto.randomUUID(), name: '[Discount] 15% Clearance Offer', price: -(dock.price * 0.15), quantity: 1 }]);
                           toast.success("Applied 15% Clearance Discount");
                         }
                       }}
                     >
                       Apply 15% Discount
                     </Button>
                   </div>
                 </div>
              </motion.div>
            )}
            
            {/* Auto-Chase toggle UI */}
            <div className="mt-8 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 overflow-hidden">
              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${autoChase ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/40 dark:text-primary-400' : 'bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">Enable Auto-Chase Workflow</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Let AI handle polite email follow-ups for unpaid invoices.</p>
                  </div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only" checked={autoChase} onChange={(e) => setAutoChase(e.target.checked)} />
                  <div className={`block w-14 h-8 rounded-full transition-colors ${autoChase ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-700'}`}></div>
                  <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${autoChase ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </div>
              </label>

              {/* Collapsible settings for Auto-Chase */}
              <motion.div 
                initial={false}
                animate={{ height: autoChase ? 'auto' : 0, opacity: autoChase ? 1 : 0 }}
                className="overflow-hidden"
              >
                <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-800 grid gap-4 grid-cols-1 sm:grid-cols-2">
                   <div className="flex flex-col gap-1">
                     <span className="text-xs font-semibold uppercase text-gray-500">First Reminder</span>
                     <select className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded-md text-sm p-2">
                       <option>3 days before due date</option>
                       <option>On due date</option>
                       <option>1 day after due date</option>
                     </select>
                   </div>
                   <div className="flex flex-col gap-1">
                     <span className="text-xs font-semibold uppercase text-gray-500">Late Fee Policy</span>
                     <select className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 rounded-md text-sm p-2">
                       <option>Add 2% fee automatically</option>
                       <option>Add ₹150 flat fee automatically</option>
                       <option>Do not add late fees</option>
                     </select>
                   </div>
                </div>
              </motion.div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end pt-6 border-t border-gray-100 dark:border-gray-800 mt-6 gap-6">
              
              {/* Payment Method Selector */}
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                 <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-primary-500" /> Payment Status
                 </label>
                 <select 
                   value={paymentMethod}
                   onChange={(e) => setPaymentMethod(e.target.value as any)}
                   className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-sm p-2 w-full sm:w-56 focus:ring-2 focus:ring-primary-500 outline-none transition-shadow"
                 >
                   <option value="cash">💵 Paid in Cash</option>
                   <option value="upi">📱 Paid via UPI</option>
                   <option value="card">💳 Paid via Card</option>
                   <option value="pending">⏳ Pending (Unpaid)</option>
                 </select>
              </div>

              <div className="w-full sm:w-64 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Tax (0%)</span>
                  <span>₹0.00</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary-600 dark:text-primary-400">₹{total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button onClick={handleSubmit} isLoading={loading}>
              Create Invoice
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Hidden Invoice Receipt for useReactToPrint */}
      <div className="hidden">
         <InvoiceReceipt ref={receiptRef} {...lastInvoice} />
      </div>

      {/* Success Modal */}
      <Modal isOpen={isSuccessOpen} onClose={() => setIsSuccessOpen(false)} title="Checkout Successful">
        <div className="space-y-6 text-center py-4">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Transaction Complete</h3>
            <p className="text-gray-500 mt-2">Amount Paid: <span className="font-semibold text-gray-900 dark:text-white">₹{lastInvoice?.total?.toLocaleString('en-IN')}</span></p>
            <p className="text-sm text-gray-400 mt-1">Invoice ID: {lastInvoice?.id}</p>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800 text-left space-y-2 mt-4">
            <h4 className="font-medium text-sm text-gray-900 dark:text-white mb-3">Quick Actions</h4>
            <Button onClick={() => handlePrint()} className="w-full bg-blue-600 hover:bg-blue-700 font-semibold shadow-md active:scale-[0.98]">
              <Printer className="w-5 h-5 mr-2" /> Print & Save PDF Receipt
            </Button>
            <Button variant="secondary" onClick={() => setIsSuccessOpen(false)} className="w-full">
              Start New Invoice
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

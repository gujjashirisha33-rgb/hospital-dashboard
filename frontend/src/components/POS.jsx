import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, DollarSign, Printer, X, Tag } from 'lucide-react';
import { getMedicines } from '../api/medicines';
import { createInvoice } from '../api/billing';

export default function POS() {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [promoCode, setPromoCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [showCheckout, setShowCheckout] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch medicines
  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const data = await getMedicines();
        const normalizedMedicines = data.map((medicine) => ({
          ...medicine,
          stock: Number(medicine.stock ?? medicine.stock_quantity ?? 0),
          unit_price: Number(medicine.unit_price ?? 0),
        }));
        setMedicines(normalizedMedicines);
        
        // Extract unique categories
        const cats = ['All', ...new Set(normalizedMedicines.map(m => m.category).filter(Boolean))];
        setCategories(cats);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching medicines:', error);
        setLoading(false);
      }
    };
    
    fetchMedicines();
  }, []);

  // Filter medicines by category and search
  const filteredMedicines = medicines.filter(med => {
    const categoryMatch = selectedCategory === 'All' || med.category === selectedCategory;
    const searchMatch = med.name.toLowerCase().includes(searchTerm.toLowerCase());
    return categoryMatch && searchMatch;
  });

  // Add item to cart
  const addToCart = (medicine) => {
    const existingItem = cart.find(item => item.id === medicine.id);
    
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === medicine.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { ...medicine, quantity: 1 }]);
    }
  };

  // Update item quantity
  const updateQuantity = (medicineId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(medicineId);
    } else {
      setCart(cart.map(item =>
        item.id === medicineId
          ? { ...item, quantity }
          : item
      ));
    }
  };

  // Remove item from cart
  const removeFromCart = (medicineId) => {
    setCart(cart.filter(item => item.id !== medicineId));
  };

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
  const discountAmount = subtotal * (discount / 100);
  const total = subtotal - discountAmount;

  // Apply promo code
  const applyPromoCode = (code) => {
    const promoCodes = {
      'SAVE10': 10,
      'SAVE15': 15,
      'SAVE20': 20,
      'WELCOME5': 5,
    };
    
    if (promoCodes[code.toUpperCase()]) {
      setDiscount(promoCodes[code.toUpperCase()]);
      setPromoCode(code);
      return true;
    }
    return false;
  };

  // Handle checkout
  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty');
      return;
    }

    try {
      // Create invoice for the transaction
      const cartSummary = cart
        .map(item => `${item.name} (x${item.quantity})`)
        .join(', ');
      
      await createInvoice({
        description: `POS Sale - ${cartSummary}`,
        amount: total.toFixed(2),
      });

      // Print receipt
      printReceipt();
      
      // Clear cart
      setCart([]);
      setDiscount(0);
      setPromoCode('');
      setShowCheckout(false);
      alert('Transaction completed successfully!');
    } catch (error) {
      console.error('Error completing checkout:', error);
      alert('Error processing transaction');
    }
  };

  // Print receipt
  const printReceipt = () => {
    const receiptContent = `
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: monospace; width: 400px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            .items { margin: 20px 0; }
            .item-row { display: flex; justify-content: space-between; margin: 5px 0; }
            .totals { border-top: 2px solid #000; margin-top: 20px; padding-top: 10px; }
            .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 16px; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>HOSPITAL POS RECEIPT</h2>
            <p>${new Date().toLocaleString()}</p>
          </div>
          
          <div class="items">
            <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 10px;">
              <span>Item</span>
              <span>Qty</span>
              <span>Price</span>
              <span>Total</span>
            </div>
            ${cart.map(item => `
              <div class="item-row">
                <span>${item.name}</span>
                <span>${item.quantity}</span>
                <span>₹${item.unit_price.toFixed(2)}</span>
                <span>₹${(item.unit_price * item.quantity).toFixed(2)}</span>
              </div>
            `).join('')}
          </div>
          
          <div class="totals">
            <div class="item-row">
              <span>Subtotal:</span>
              <span>₹${subtotal.toFixed(2)}</span>
            </div>
            ${discount > 0 ? `
              <div class="item-row">
                <span>Discount (${discount}%):</span>
                <span>-₹${discountAmount.toFixed(2)}</span>
              </div>
            ` : ''}
            <div class="total-row">
              <span>TOTAL:</span>
              <span>₹${total.toFixed(2)}</span>
            </div>
            <div class="item-row">
              <span>Payment:</span>
              <span>${paymentMethod}</span>
            </div>
          </div>
          
          <div class="footer">
            <p>Thank you for your business!</p>
            <p>Receipt generated on ${new Date().toLocaleString()}</p>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '', 'width=500,height=600');
    printWindow.document.write(receiptContent);
    printWindow.document.close();
    printWindow.print();
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart className="w-8 h-8 text-teal-600" />
            Point of Sale
          </h1>
          <div className="text-right">
            <p className="text-sm text-gray-600">Items in cart: <span className="font-bold text-lg text-teal-600">{cart.length}</span></p>
            <p className="text-lg font-bold text-gray-800">₹{total.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden gap-4 p-4">
        {/* Left Sidebar - Categories */}
        <div className="w-48 bg-white rounded-lg shadow-sm border border-gray-200 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-bold text-gray-800 mb-3">Categories</h2>
          </div>
          <div className="p-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`w-full text-left px-3 py-2 rounded mb-1 text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Middle - Products */}
        <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
          {/* Search */}
          <div className="p-4 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search medicines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Products Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-3 auto-rows-max">
              {filteredMedicines.map(medicine => (
                <div
                  key={medicine.id}
                  className="bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-200 rounded-lg p-3 hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800 text-sm">{medicine.name}</p>
                      <p className="text-xs text-gray-500">{medicine.category}</p>
                    </div>
                    <span className="text-xs bg-teal-600 text-white px-2 py-1 rounded">
                      {medicine.stock}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-teal-600 text-lg">₹{medicine.unit_price.toFixed(2)}</p>
                    <button
                      onClick={() => addToCart(medicine)}
                      disabled={medicine.stock === 0}
                      className={`${
                        medicine.stock === 0
                          ? 'bg-gray-300 cursor-not-allowed'
                          : 'bg-teal-600 hover:bg-teal-700'
                      } text-white p-2 rounded transition-colors`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Cart */}
        <div className="w-80 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
          {/* Cart Header */}
          <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-teal-600 to-cyan-600">
            <h2 className="font-bold text-white flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Shopping Cart
            </h2>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <ShoppingCart className="w-12 h-12 mb-2 opacity-30" />
                <p className="text-sm">Cart is empty</p>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map(item => (
                  <div key={item.id} className="bg-gray-50 p-3 rounded border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-gray-800 text-sm">{item.name}</p>
                        <p className="text-xs text-gray-500">₹{item.unit_price.toFixed(2)} each</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 bg-white border border-gray-300 rounded">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1 text-gray-600 hover:bg-gray-200"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                          className="w-12 text-center text-sm focus:outline-none"
                        />
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1 text-gray-600 hover:bg-gray-200"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="font-bold text-teal-600">₹{(item.unit_price * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Promo Code */}
          <div className="p-3 border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                onClick={() => applyPromoCode(promoCode)}
                className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded text-sm font-medium transition-colors flex items-center gap-1"
              >
                <Tag className="w-4 h-4" />
                Apply
              </button>
            </div>
          </div>

          {/* Totals */}
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount ({discount}%):</span>
                  <span className="font-semibold">-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-teal-600 pt-2 border-t border-gray-300">
                <span>Total:</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 block mb-2">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option>Cash</option>
                <option>Card</option>
                <option>UPI</option>
                <option>Check</option>
                <option>E-Wallet</option>
              </select>
            </div>

            {/* Checkout Buttons */}
            <div className="flex gap-2">
              <button
                onClick={printReceipt}
                disabled={cart.length === 0}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-3 py-2 rounded font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
              <button
                onClick={handleCheckout}
                disabled={cart.length === 0}
                className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 text-white px-3 py-2 rounded font-bold transition-colors flex items-center justify-center gap-2"
              >
                <DollarSign className="w-4 h-4" />
                Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

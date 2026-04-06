import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lms_cart')) || []; } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem('lms_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (course) => {
    setCart(prev => prev.find(c => c.id === course.id) ? prev : [...prev, course]);
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(c => c.id !== id));
  const clearCart = () => setCart([]);
  const isInCart = (id) => cart.some(c => c.id === id);
  const total = cart.reduce((sum, c) => sum + (c.price || 0), 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, isInCart, total, count: cart.length }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

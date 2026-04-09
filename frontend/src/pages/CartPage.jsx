import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Tag, ArrowRight, Shield } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { GoogleSymbol } from '../lib/googleIcons';
import { formatBDT } from '../lib/currency';
import { applyCourseImageFallback, getCourseImageSource } from '../lib/courseArtwork';
import Footer from '../components/layout/Footer';
import './CartPage.css';

export default function CartPage() {
  const { cart, removeFromCart, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);

  const discount = couponApplied ? total * 0.1 : 0;
  const finalTotal = total - discount;

  const handleCoupon = () => {
    if (coupon.toUpperCase() === 'SAVE10') setCouponApplied(true);
  };

  return (
    <div className="page-content">
      <div className="container" style={{ paddingTop: 'var(--space-10)', paddingBottom: 'var(--space-16)' }}>
        <h1 style={{ marginBottom: 'var(--space-8)' }}>
          <ShoppingCart size={28} style={{ verticalAlign: 'middle', marginRight: '12px', color: 'var(--clr-primary)' }} />
          Shopping Cart
        </h1>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <GoogleSymbol symbol="shopping_cart" size={64} color="var(--clr-primary)" style={{ marginBottom: 'var(--space-4)' }} />
            <h2>Your cart is empty</h2>
            <p>Explore our courses and start learning today!</p>
            <Link to="/courses" className="btn btn-primary btn-lg" style={{ marginTop: 'var(--space-6)' }}>
              Browse Courses
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Items */}
            <div className="cart-items">
              <div className="cart-items-header">
                <span>{cart.length} course{cart.length !== 1 ? 's' : ''} in cart</span>
                <button className="btn btn-ghost btn-sm" onClick={clearCart}>Clear All</button>
              </div>
              {cart.map(course => (
                <div key={course.id} className="cart-item">
                  <img
                    src={getCourseImageSource(course.thumbnail, { title: course.title, category: course.category })}
                    alt={course.title}
                    className="cart-item__img"
                    onError={event => applyCourseImageFallback(event, { title: course.title, category: course.category })}
                  />
                  <div className="cart-item__info">
                    <Link to={`/courses/${course.id}`} className="cart-item__title">{course.title}</Link>
                    <p className="cart-item__instructor">{course.instructor}</p>
                    <div className="cart-item__meta">
                      <span className="text-sm text-muted">Rating: {Number(course.rating || 0).toFixed(1)}</span>
                      <span className="text-sm text-muted">({course.reviews?.toLocaleString()} reviews)</span>
                      <span className="text-sm text-muted">· {course.duration}</span>
                    </div>
                    <div className="cart-item__tags">
                      {course.tags?.slice(0,3).map(t => <span key={t} className="badge badge-primary">{t}</span>)}
                    </div>
                  </div>
                  <div className="cart-item__actions">
                    <span className="cart-item__price">{formatBDT(course.price)}</span>
                    <span className="cart-item__original">{formatBDT(course.originalPrice)}</span>
                    <button className="btn btn-ghost btn-sm cart-item__remove" onClick={() => removeFromCart(course.id)}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="cart-summary">
              <div className="cart-summary-card">
                <h3>Order Summary</h3>
                <div className="cart-summary-row">
                  <span>Subtotal ({cart.length} items)</span>
                  <span>{formatBDT(total)}</span>
                </div>
                {couponApplied && (
                  <div className="cart-summary-row cart-summary-row--discount">
                    <span>Coupon (SAVE10)</span>
                    <span>-{formatBDT(discount)}</span>
                  </div>
                )}
                <div className="cart-coupon">
                  <input
                    type="text" placeholder="Coupon code (try SAVE10)"
                    value={coupon} onChange={e => setCoupon(e.target.value)}
                    className="form-control"
                  />
                  <button className="btn btn-outline btn-sm" onClick={handleCoupon}>
                    <Tag size={14} /> Apply
                  </button>
                </div>
                {couponApplied && (
                  <p className="cart-coupon-success">
                    <GoogleSymbol symbol="check_circle" size={16} style={{ marginRight: 6 }} />
                    Coupon applied! 10% off.
                  </p>
                )}
                <hr className="divider" />
                <div className="cart-summary-row cart-summary-total">
                  <span>Total</span>
                  <span>{formatBDT(finalTotal)}</span>
                </div>
                <button
                  className="btn btn-primary btn-lg cart-checkout-btn"
                  onClick={() => {
                    if (!user) navigate('/login', { state: { from: '/cart' } });
                    else navigate('/checkout');
                  }}
                >
                  Checkout <ArrowRight size={18} />
                </button>
                <div className="cart-security">
                  <Shield size={14} /> <span>Secure checkout · 30-day moneyback guarantee</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}

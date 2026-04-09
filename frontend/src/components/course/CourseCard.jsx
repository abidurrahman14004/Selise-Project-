import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Clock, BookOpen, ShoppingCart, CheckCircle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatBDT } from '../../lib/currency';
import { applyCourseImageFallback, getCourseImageSource } from '../../lib/courseArtwork';
import './CourseCard.css';

export default function CourseCard({ course, compact = false }) {
  const { addToCart, isInCart } = useCart();
  const { user } = useAuth();

  const isEnrolled = user?.enrolledCourses?.includes(course.id);
  const inCart = isInCart(course.id);
  const discountPct = Math.round((1 - course.price / course.originalPrice) * 100);

  const handleCart = (e) => {
    e.preventDefault();
    if (!inCart && !isEnrolled) addToCart(course);
  };

  return (
    <Link to={`/courses/${course.id}`} className={`course-card${compact ? ' course-card--compact' : ''}`}>
      <div className="course-card__thumb">
        <img
          src={getCourseImageSource(course.thumbnail, { title: course.title, category: course.category })}
          alt={course.title}
          loading="lazy"
          onError={event => applyCourseImageFallback(event, { title: course.title, category: course.category })}
        />
        <span className="course-card__discount">-{discountPct}%</span>
        <div className="course-card__overlay">
          <span className="badge badge-primary">{course.category}</span>
        </div>
      </div>
      <div className="course-card__body">
        <div className="course-card__meta">
          <span className="badge badge-primary">{course.level}</span>
        </div>
        <h3 className="course-card__title">{course.title}</h3>
        <p className="course-card__instructor">{course.instructor}</p>

        <div className="course-card__rating">
          <span className="course-card__rating-num">{Number(course.rating || 0).toFixed(1)}</span>
          <span className="course-card__review-count">({course.reviews.toLocaleString()} reviews)</span>
        </div>

        {!compact && (
          <div className="course-card__stats">
            <span><Clock size={13}/> {course.duration}</span>
            <span><BookOpen size={13}/> {course.lessons} lessons</span>
            <span><Users size={13}/> {course.students.toLocaleString()}</span>
          </div>
        )}

        <div className="course-card__footer">
          <div className="course-card__pricing">
            <span className="course-card__price">{formatBDT(course.price)}</span>
            <span className="course-card__original">{formatBDT(course.originalPrice)}</span>
          </div>
          {isEnrolled ? (
            <button className="btn btn-sm course-card__action" style={{background:'var(--clr-success)',color:'white',border:'none'}} onClick={e=>e.preventDefault()}>
              <CheckCircle size={13}/> Enrolled
            </button>
          ) : (
            <button
              className={`btn btn-sm course-card__action${inCart ? ' btn-outline' : ' btn-primary'}`}
              onClick={handleCart}
            >
              <ShoppingCart size={13}/>
              {inCart ? 'In Cart' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}

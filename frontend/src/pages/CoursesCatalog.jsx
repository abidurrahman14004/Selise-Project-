import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, RefreshCw } from 'lucide-react';
import { GoogleSymbol } from '../lib/googleIcons';
import CourseCard from '../components/course/CourseCard';
import Footer from '../components/layout/Footer';
import './CoursesCatalog.css';

const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const PRICES = [
  { label: 'All', value: 'all' }, { label: 'Free', value: 'free' },
  { label: 'Paid', value: 'paid' }, { label: 'Under ৳3,000', value: 'under3000' }, { label: 'Under ৳6,000', value: 'under6000' }
];
const SORTS = [
  { label: 'Most Popular', value: 'popular' }, { label: 'Highest Rated', value: 'rating' },
  { label: 'Newest', value: 'newest' }, { label: 'Price: Low', value: 'price_asc' }, { label: 'Price: High', value: 'price_desc' }
];
const CATEGORIES = ['Web Development', 'Data Science', 'Design', 'Cloud Computing', 'Marketing', 'Mobile Dev'];

export default function CoursesCatalog() {
  const [params, setParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [localSearch, setLocalSearch] = useState(params.get('q') || '');
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const qFilter = params.get('q') || '';
  const catFilter = params.get('cat') || '';
  const levelFilter = params.get('level') || '';
  const priceFilter = params.get('price') || 'all';
  const sortBy = params.get('sort') || 'popular';

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const qp = new URLSearchParams();
        if (qFilter) qp.set('search', qFilter);
        if (catFilter) qp.set('category', catFilter);
        if (levelFilter && levelFilter !== 'All Levels') qp.set('level', levelFilter);
        qp.set('limit', '50');

        const res = await fetch(`/api/courses?${qp.toString()}`);
        const data = await res.json();
        if (data.success) {
          setCourses(data.data);
          setTotal(data.meta?.total || data.data.length);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [qFilter, catFilter, levelFilter]);

  const setFilter = (key, val) => {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val); else next.delete(key);
    setParams(next);
  };

  const filtered = useMemo(() => {
    let list = [...courses];
    if (priceFilter === 'free') list = list.filter(c => c.price === 0);
    if (priceFilter === 'paid') list = list.filter(c => c.price > 0);
    if (priceFilter === 'under3000') list = list.filter(c => Number(c.price || 0) < 3000);
    if (priceFilter === 'under6000') list = list.filter(c => Number(c.price || 0) < 6000);
    switch (sortBy) {
      case 'rating': list.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
      case 'price_asc': list.sort((a, b) => a.price - b.price); break;
      case 'price_desc': list.sort((a, b) => b.price - a.price); break;
      case 'newest': list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)); break;
      default: list.sort((a, b) => (b.students || 0) - (a.students || 0));
    }
    return list;
  }, [courses, priceFilter, sortBy]);

  const clearFilters = () => setParams({});
  const hasFilters = qFilter || catFilter || levelFilter || priceFilter !== 'all';

  return (
    <div className="catalog-page page-content">
      {/* Header */}
      <div className="catalog-header">
        <div className="container">
          <div className="catalog-header__inner">
            <div>
              <h1>Browse Courses</h1>
              <p className="text-muted">{loading ? 'Loading…' : `${filtered.length} courses${qFilter ? ` for "${qFilter}"` : ''}`}</p>
            </div>
            <div className="catalog-topbar">
              <div className="catalog-search">
                <Search size={16} />
                <input
                  type="text" placeholder="Search courses..."
                  value={localSearch} onChange={e => setLocalSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && setFilter('q', localSearch)}
                />
                {localSearch && <button onClick={() => { setLocalSearch(''); setFilter('q', ''); }}><X size={14} /></button>}
              </div>
              <div className="catalog-sort">
                <label>Sort:</label>
                <select value={sortBy} onChange={e => setFilter('sort', e.target.value)} className="form-control" style={{ width: 'auto' }}>
                  {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSidebarOpen(p => !p)}>
                <SlidersHorizontal size={16} /> {sidebarOpen ? 'Hide' : 'Show'} Filters
              </button>
            </div>
          </div>

          {/* Active Filters */}
          {hasFilters && (
            <div className="catalog-active-filters">
              {qFilter && <span className="active-filter">"{qFilter}" <button onClick={() => setFilter('q', '')}><X size={12} /></button></span>}
              {catFilter && <span className="active-filter">{catFilter} <button onClick={() => setFilter('cat', '')}><X size={12} /></button></span>}
              {levelFilter && <span className="active-filter">{levelFilter} <button onClick={() => setFilter('level', '')}><X size={12} /></button></span>}
              {priceFilter !== 'all' && <span className="active-filter">{PRICES.find(p => p.value === priceFilter)?.label} <button onClick={() => setFilter('price', 'all')}><X size={12} /></button></span>}
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear All</button>
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="container catalog-body">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="catalog-sidebar">
            <div className="filter-section">
              <h4 className="filter-title">Category</h4>
              <div className="filter-list">
                <button className={`filter-item${!catFilter ? ' active' : ''}`} onClick={() => setFilter('cat', '')}>All Categories</button>
                {CATEGORIES.map(cat => (
                  <button key={cat} className={`filter-item${catFilter === cat ? ' active' : ''}`} onClick={() => setFilter('cat', cat)}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <h4 className="filter-title">Level</h4>
              <div className="filter-list">
                {LEVELS.map(l => (
                  <button key={l} className={`filter-item${(levelFilter || 'All Levels') === l ? ' active' : ''}`} onClick={() => setFilter('level', l === 'All Levels' ? '' : l)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <h4 className="filter-title">Price</h4>
              <div className="filter-list">
                {PRICES.map(p => (
                  <button key={p.value} className={`filter-item${priceFilter === p.value ? ' active' : ''}`} onClick={() => setFilter('price', p.value)}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* Course Grid */}
        <main className="catalog-main">
          {loading ? (
            <div className="catalog-empty">
              <RefreshCw size={40} style={{ animation: 'spin 1s linear infinite', color: 'var(--clr-primary)' }} />
              <p style={{ marginTop: 'var(--space-4)', color: 'var(--clr-muted)' }}>Fetching courses…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="catalog-empty">
              <GoogleSymbol symbol="search_off" size={52} color="var(--clr-primary)" />
              <h3>No courses found</h3>
              <p>Try adjusting your filters or search terms</p>
              <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
            </div>
          ) : (
            <div className={`courses-result-grid${sidebarOpen ? '' : ' courses-result-grid--wide'}`}>
              {filtered.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}

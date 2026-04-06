import React, { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { COURSES, CATEGORIES } from '../services/mockData';
import CourseCard from '../components/course/CourseCard';
import Footer from '../components/layout/Footer';
import './CoursesCatalog.css';

const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'];
const PRICES = [{ label: 'All', value: 'all' }, { label: 'Free', value: 'free' }, { label: 'Paid', value: 'paid' }, { label: 'Under $30', value: 'under30' }, { label: 'Under $60', value: 'under60' }];
const SORTS = [{ label: 'Most Popular', value: 'popular' }, { label: 'Highest Rated', value: 'rating' }, { label: 'Newest', value: 'newest' }, { label: 'Price: Low', value: 'price_asc' }, { label: 'Price: High', value: 'price_desc' }];

export default function CoursesCatalog() {
  const [params, setParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [localSearch, setLocalSearch] = useState(params.get('q') || '');

  const qFilter = params.get('q') || '';
  const catFilter = params.get('cat') || '';
  const levelFilter = params.get('level') || '';
  const priceFilter = params.get('price') || 'all';
  const sortBy = params.get('sort') || 'popular';

  const setFilter = (key, val) => {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val); else next.delete(key);
    setParams(next);
  };

  const filtered = useMemo(() => {
    let list = [...COURSES];
    if (qFilter) list = list.filter(c => c.title.toLowerCase().includes(qFilter.toLowerCase()) || c.tags.some(t => t.toLowerCase().includes(qFilter.toLowerCase())));
    if (catFilter) list = list.filter(c => c.category === catFilter);
    if (levelFilter && levelFilter !== 'All Levels') list = list.filter(c => c.level.includes(levelFilter));
    if (priceFilter === 'free') list = list.filter(c => c.price === 0);
    if (priceFilter === 'paid') list = list.filter(c => c.price > 0);
    if (priceFilter === 'under30') list = list.filter(c => c.price < 30);
    if (priceFilter === 'under60') list = list.filter(c => c.price < 60);
    switch (sortBy) {
      case 'rating': list.sort((a,b) => b.rating - a.rating); break;
      case 'price_asc': list.sort((a,b) => a.price - b.price); break;
      case 'price_desc': list.sort((a,b) => b.price - a.price); break;
      case 'newest': list.sort((a,b) => b.id - a.id); break;
      default: list.sort((a,b) => b.students - a.students);
    }
    return list;
  }, [qFilter, catFilter, levelFilter, priceFilter, sortBy]);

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
              <p className="text-muted">{filtered.length} courses {qFilter && `for "${qFilter}"`}</p>
            </div>
            <div className="catalog-topbar">
              <div className="catalog-search">
                <Search size={16}/>
                <input
                  type="text" placeholder="Search courses..."
                  value={localSearch} onChange={e => setLocalSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && setFilter('q', localSearch)}
                />
                {localSearch && <button onClick={() => { setLocalSearch(''); setFilter('q',''); }}><X size={14}/></button>}
              </div>
              <div className="catalog-sort">
                <label>Sort:</label>
                <select value={sortBy} onChange={e => setFilter('sort', e.target.value)} className="form-control" style={{width:'auto'}}>
                  {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSidebarOpen(p=>!p)}>
                <SlidersHorizontal size={16}/> {sidebarOpen ? 'Hide' : 'Show'} Filters
              </button>
            </div>
          </div>

          {/* Active Filters */}
          {hasFilters && (
            <div className="catalog-active-filters">
              {qFilter && <span className="active-filter">"{qFilter}" <button onClick={() => setFilter('q','')}><X size={12}/></button></span>}
              {catFilter && <span className="active-filter">{catFilter} <button onClick={() => setFilter('cat','')}><X size={12}/></button></span>}
              {levelFilter && <span className="active-filter">{levelFilter} <button onClick={() => setFilter('level','')}><X size={12}/></button></span>}
              {priceFilter !== 'all' && <span className="active-filter">{PRICES.find(p=>p.value===priceFilter)?.label} <button onClick={() => setFilter('price','all')}><X size={12}/></button></span>}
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
                <button className={`filter-item${!catFilter ? ' active' : ''}`} onClick={() => setFilter('cat','')}>All Categories</button>
                {CATEGORIES.map(cat => (
                  <button key={cat.id} className={`filter-item${catFilter === cat.name ? ' active' : ''}`} onClick={() => setFilter('cat', cat.name)}>
                    <span>{cat.icon} {cat.name}</span>
                    <span className="filter-count">{cat.count}</span>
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

            <div className="filter-section">
              <h4 className="filter-title">Rating</h4>
              <div className="filter-list">
                {[4.5, 4.0, 3.5].map(r => (
                  <button key={r} className="filter-item">
                    <span className="stars">{'★'.repeat(Math.floor(r))}{'☆'.repeat(5-Math.floor(r))}</span> {r}+
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* Course Grid */}
        <main className="catalog-main">
          {filtered.length === 0 ? (
            <div className="catalog-empty">
              <div style={{fontSize:'3rem',marginBottom:'var(--space-4)'}}>🔍</div>
              <h3>No courses found</h3>
              <p>Try adjusting your filters or search terms</p>
              <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
            </div>
          ) : (
            <div className={`courses-result-grid${sidebarOpen ? '' : ' courses-result-grid--wide'}`}>
              {filtered.map(course => <CourseCard key={course.id} course={course}/>)}
            </div>
          )}
        </main>
      </div>
      <Footer/>
    </div>
  );
}

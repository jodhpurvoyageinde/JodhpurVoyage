import { getImageUrl } from '../../utils/imageHelper';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { 
  fetchAdminTours, 
  fetchAdminDestinations, 
  fetchDestinationCategories,
  deleteTour, 
  unfeatureAllTours
} from '../../services/api';

const DEFAULT_DESTINATIONS_PRESETS = [
  { name: 'Agra', region: 'inde-du-nord', slug: 'agra' },
  { name: 'Amritsar', region: 'inde-du-nord', slug: 'amritsar' },
  { name: 'Bénarès', region: 'inde-du-nord', slug: 'varanasi' },
  { name: 'Bhoutan', region: 'bhoutan', slug: 'bhoutan' },
  { name: 'Bombay', region: 'inde-du-sud', slug: 'bombay' },
  { name: 'Chennai', region: 'inde-du-sud', slug: 'chennai' },
  { name: 'Darjeeling & Sikkim', region: 'inde-de-louest', slug: 'darjeeling-sikkim' },
  { name: 'Delhi', region: 'inde-du-nord', slug: 'delhi' },
  { name: 'Goa', region: 'inde-du-sud', slug: 'goa' },
  { name: 'Gujarat', region: 'gujarat', slug: 'gujarat' },
  { name: 'Himachal Pradesh', region: 'inde-du-nord', slug: 'himachal-pradesh' },
  { name: 'Karnataka', region: 'inde-du-sud', slug: 'karnataka' },
  { name: 'Kerala', region: 'inde-du-sud', slug: 'kerala' },
  { name: 'Ladakh', region: 'ladakh', slug: 'ladakh' },
  { name: 'Madhya Pradesh', region: 'centre-est', slug: 'madhya-pradesh' },
  { name: 'Madras', region: 'inde-du-sud', slug: 'madras' },
  { name: 'Népal', region: 'nepal', slug: 'nepal' },
  { name: 'Orissa', region: 'inde-du-sud', slug: 'orissa' },
  { name: 'Rajasthan', region: 'rajasthan', slug: 'rajasthan' },
  { name: 'Rishikesh', region: 'inde-du-nord', slug: 'rishikesh' },
  { name: 'Tamil Nadu', region: 'inde-du-sud', slug: 'tamil-nadu' }
];

const AdminTours = () => {
  const navigate = useNavigate();
  const [tours, setTours] = useState([]);
  const [destinationsList, setDestinationsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [selectedFilterCategory, setSelectedFilterCategory] = useState('all');
  const [selectedFilterStatus, setSelectedFilterStatus] = useState('all');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const categoryDropdownRef = useRef(null);
  const categorySearchInputRef = useRef(null);

  const combinedCategories = useMemo(() => {
    const list = [];
    const seen = new Set();
    if (Array.isArray(destinationsList) && destinationsList.length > 0) {
      destinationsList.forEach((d) => {
        const rawName = (d.name || '').trim();
        const key = rawName.toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          list.push({
            _id: d._id,
            name: rawName,
            slug: d.slug || key.replace(/[^\w ]+/g, '').replace(/ +/g, '-'),
            region: d.region
          });
        }
      });
    }
    DEFAULT_DESTINATIONS_PRESETS.forEach((preset) => {
      const key = preset.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          _id: preset.slug,
          name: preset.name,
          slug: preset.slug,
          region: preset.region
        });
      }
    });
    list.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
    return list;
  }, [destinationsList]);



  // Dynamic pagination: 10 items without filter, 9 items with active filter
  const getItemsPerPage = (cat = selectedFilterCategory, stat = selectedFilterStatus, srch = searchTerm) => {
    const hasFilter = (cat && cat !== 'all') || (stat && stat !== 'all') || Boolean(srch && srch.trim());
    return hasFilter ? 9 : 10;
  };

  const loadTours = (page = 1, search = searchTerm, category = selectedFilterCategory, status = selectedFilterStatus) => {
    setLoading(true);
    const limit = getItemsPerPage(category, status, search);
    const catObj = combinedCategories.find(c => 
      (c.name || '').toLowerCase() === (category || '').toLowerCase() ||
      (c.slug || '').toLowerCase() === (category || '').toLowerCase() ||
      String(c._id || '') === String(category)
    );
    const isObjectId = catObj?._id && /^[0-9a-fA-F]{24}$/.test(String(catObj._id));
    const categoryId = (category && category !== 'all' && isObjectId) ? String(catObj._id) : undefined;
    const categoryName = (category && category !== 'all') ? (catObj?.name || category) : undefined;

    fetchAdminTours({
      page,
      limit: limit,
      search: (search || '').trim() || undefined,
      category: categoryName,
      categoryId: categoryId,
      status: status !== 'all' ? status : undefined
    })
      .then((res) => {
        if (res.data && res.data.tours) {
          setTours(res.data.tours);
          setTotalRecords(res.data.total !== undefined ? res.data.total : res.data.tours.length);
          setTotalPages(res.data.totalPages || 1);
          setCurrentPage(res.data.page || page);
        } else {
          const list = Array.isArray(res.data) ? res.data : [];
          setTours(list);
          setTotalRecords(list.length);
          setTotalPages(Math.ceil(list.length / limit) || 1);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setTours([]);
        setTotalRecords(0);
        setTotalPages(1);
        setLoading(false);
      });
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage !== currentPage) {
      setCurrentPage(newPage);
      loadTours(newPage, searchTerm, selectedFilterCategory, selectedFilterStatus);
    }
  };

  const getPageNumbers = (totPages, curPage) => {
    const pages = [];
    const totalP = Math.max(1, totPages || 1);
    const activeP = Math.min(Math.max(1, curPage || 1), totalP);
    if (totalP <= 7) {
      for (let i = 1; i <= totalP; i++) pages.push(i);
    } else {
      if (activeP <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalP);
      } else if (activeP >= totalP - 3) {
        pages.push(1, '...', totalP - 4, totalP - 3, totalP - 2, totalP - 1, totalP);
      } else {
        pages.push(1, '...', activeP - 1, activeP, activeP + 1, '...', totalP);
      }
    }
    return pages;
  };

  const loadDestinations = () => {
    fetchDestinationCategories()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setDestinationsList(res.data);
        } else {
          return fetchAdminDestinations().then((r) => {
            if (Array.isArray(r.data)) setDestinationsList(r.data);
          });
        }
      })
      .catch((err) => {
        console.error('Erreur chargement destinations admin:', err);
        fetchAdminDestinations().then((r) => {
          if (Array.isArray(r.data)) setDestinationsList(r.data);
        }).catch(() => {});
      });
  };

  useEffect(() => {
    loadTours();
    loadDestinations();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    if (isCategoryDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => {
        if (categorySearchInputRef.current) {
          categorySearchInputRef.current.focus();
        }
      }, 30);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCategoryDropdownOpen]);

  const handleOpenCreate = () => {
    navigate('/admin/tours/new');
  };

  const handleOpenEdit = (tour) => {
    navigate(`/admin/tours/edit/${tour._id}`);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this tour?')) return;
    try {
      await deleteTour(id);
      loadTours();
    } catch {
      alert('Error deleting tour.');
    }
  };

  const handleUnfeatureAll = async () => {
    if (!window.confirm('Voulez-vous vraiment décocher "Feature on Homepage" pour TOUS les circuits ? Aucun circuit ne sera affiché sur la page d\'accueil.')) return;
    try {
      await unfeatureAllTours();
      alert('Tous les circuits ont été retirés de la page d\'accueil avec succès !');
      loadTours();
    } catch (err) {
      alert(err.response?.data?.message || 'Erreur lors du retrait des circuits.');
    }
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    setCurrentPage(1);
    loadTours(1, val, selectedFilterCategory, selectedFilterStatus);
  };

  const handleSelectCategory = (catName) => {
    setSelectedFilterCategory(catName);
    setIsCategoryDropdownOpen(false);
    setCategorySearchQuery('');
    setCurrentPage(1);
    loadTours(1, searchTerm, catName, selectedFilterStatus);
  };

  const filteredCategoryList = combinedCategories.filter((c) =>
    (c.name || '').toLowerCase().includes(categorySearchQuery.trim().toLowerCase())
  );

  const handleStatusFilterChange = (e) => {
    const val = e.target.value;
    setSelectedFilterStatus(val);
    setCurrentPage(1);
    loadTours(1, searchTerm, selectedFilterCategory, val);
  };

  const isTourInCategory = (tour, targetCat) => {
    if (!targetCat || targetCat === 'all') return true;
    const catClean = targetCat.trim().toLowerCase();
    const tourCat = (tour.category || tour.destination || '').trim().toLowerCase();
    const tourCatId = String(tour.categoryId || '').trim().toLowerCase();

    if (catClean === 'rajasthan') {
      return (tourCat === 'rajasthan' || (tourCat.includes('rajasthan') && !tourCat.includes('gujarat')) || tourCatId === 'rajasthan' || tourCatId === '6ab2196edf6a34f9195b10c5' || tourCatId === '6ac60d86fc92c5d1638294b6') && !tourCat.includes('gujarat') && !tourCat.includes('delhi');
    }
    if (catClean === 'delhi') {
      return (tourCat === 'delhi' || tourCatId === 'delhi' || tourCatId === '6ac60d86fc92c5d1638294ba' || tourCatId === '6ab21b8f4a1fe5af024d95ff') && !tourCat.includes('rajasthan') && !tourCat.includes('himachal');
    }
    if (catClean === 'agra') {
      return tourCat === 'agra' || tourCatId === 'agra';
    }
    if (catClean === 'amritsar') {
      return tourCat === 'amritsar' || tourCat === 'punjab' || tourCat.includes('amritsar');
    }
    if (catClean === 'varanasi' || catClean === 'benares' || catClean === 'bénarès') {
      return tourCat === 'varanasi' || tourCat === 'benares' || tourCat === 'bénarès' || tourCat.includes('varanasi') || tourCat.includes('bénarès') || tourCat.includes('benares');
    }
    if (catClean === 'himachal-pradesh' || catClean === 'himachal pradesh' || catClean === 'himachal') {
      return tourCat === 'himachal pradesh' || tourCat === 'himachal' || tourCat.includes('himachal') || tourCat.includes('dharamsala') || tourCat.includes('spiti') || tourCat.includes('kinnaur');
    }
    if (catClean === 'ladakh') {
      return tourCat === 'ladakh' || tourCat.includes('ladakh');
    }
    if (catClean === 'rishikesh' || catClean === 'uttarakhand') {
      return tourCat === 'rishikesh' || tourCat.includes('rishikesh') || tourCat === 'uttarakhand' || tourCat.includes('uttarakhand');
    }
    if (catClean === 'chennai') {
      return tourCat === 'chennai' || tourCatId === 'chennai';
    }
    if (catClean === 'madras') {
      return tourCat === 'madras';
    }
    if (catClean === 'bombay' || catClean === 'mumbai') {
      return tourCat === 'bombay' || tourCat === 'mumbai';
    }
    if (catClean === 'goa') {
      return tourCat === 'goa' || tourCatId === 'goa';
    }
    if (catClean === 'karnataka') {
      return tourCat === 'karnataka' || tourCat.includes('karnataka');
    }
    if (catClean === 'kerala') {
      return tourCat === 'kerala' || tourCat.includes('kerala');
    }
    if (catClean === 'tamil-nadu' || catClean === 'tamil nadu' || catClean === 'tamil') {
      return tourCat === 'tamil nadu' || tourCat === 'tamil' || tourCat.includes('tamil');
    }
    if (catClean === 'orissa' || catClean === 'odisha') {
      return tourCat === 'orissa' || tourCat === 'odisha';
    }
    if (catClean === 'gujarat') {
      return tourCat === 'gujarat' || tourCat.includes('gujarat');
    }
    if (catClean === 'madhya-pradesh' || catClean === 'madhya pradesh' || catClean === 'madhya') {
      return tourCat === 'madhya pradesh' || tourCat === 'madhya' || tourCat.includes('madhya');
    }
    if (catClean === 'darjeeling & sikkim' || catClean === 'darjeeling-sikkim' || catClean === 'darjeeling' || catClean === 'sikkim') {
      return tourCat.includes('darjeeling') || tourCat.includes('sikkim');
    }
    if (catClean === 'nepal' || catClean === 'népal') {
      return tourCat === 'nepal' || tourCat === 'népal';
    }
    if (catClean === 'bhoutan' || catClean === 'punakha' || catClean === 'paro' || catClean === 'thimphu') {
      return tourCat === 'bhoutan' || tourCat.includes('bhoutan') || tourCat === catClean;
    }

    return tourCat === catClean || tourCatId === catClean;
  };

  const displayTours = Array.isArray(tours) ? tours : [];
  const filteredTours = displayTours.filter(t => {
    // 1. Strict Category Guard: Must match the category column, NOT transit tags or cities
    if (selectedFilterCategory && selectedFilterCategory !== 'all') {
      if (!isTourInCategory(t, selectedFilterCategory)) {
        return false;
      }
    }
    // 2. Status filter guard
    if (selectedFilterStatus && selectedFilterStatus !== 'all') {
      if (selectedFilterStatus === 'published' && t.published === false) return false;
      if (selectedFilterStatus === 'draft' && t.published !== false) return false;
    }
    // 3. Search filter guard
    if (searchTerm && searchTerm.trim()) {
      const s = searchTerm.trim().toLowerCase();
      const title = (t.title || '').toLowerCase();
      const cat = (t.category || '').toLowerCase();
      const loc = (t.location || '').toLowerCase();
      const cities = Array.isArray(t.cities) 
        ? t.cities.map(c => typeof c === 'string' ? c : c.name || '').join(' ').toLowerCase() 
        : '';
      if (!title.includes(s) && !cat.includes(s) && !loc.includes(s) && !cities.includes(s)) {
        return false;
      }
    }
    return true;
  });

  const itemsPerPage = getItemsPerPage(selectedFilterCategory, selectedFilterStatus, searchTerm);
  const effectiveTotal = (selectedFilterCategory !== 'all' || selectedFilterStatus !== 'all' || Boolean(searchTerm && searchTerm.trim()))
    ? (totalRecords > 0 && totalRecords === displayTours.length ? filteredTours.length : (filteredTours.length === 0 ? 0 : (totalRecords || filteredTours.length)))
    : (totalRecords || filteredTours.length);

  const maxPages = Math.max(1, Math.ceil(effectiveTotal / itemsPerPage));
  const activePage = Math.min(Math.max(1, currentPage), maxPages);

  const hasActiveFilters = Boolean(searchTerm.trim()) || selectedFilterCategory !== 'all' || selectedFilterStatus !== 'all';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedFilterCategory('all');
    setSelectedFilterStatus('all');
    setCurrentPage(1);
    loadTours(1, '', 'all', 'all');
  };

  return (
    <AdminLayout
      title="Tours & Travel Itineraries"
      subtitle="Manage published tour packages, linked destination categories, and connected city tags."
    >
      {/* Top Action & Summary Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '14px',
        marginBottom: '20px'
      }}>
        <div style={{
          background: '#FFFFFF',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#CCFBF1', color: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
            <i className="fas fa-route"></i>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Total Tours</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: '#0F172A' }}>{effectiveTotal}</div>
          </div>
        </div>

        <div style={{
          background: '#FFFFFF',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
            <i className="fas fa-folder-open"></i>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Categories</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: '#0F172A' }}>{combinedCategories.length}</div>
          </div>
        </div>

        <div style={{
          background: '#FFFFFF',
          borderRadius: '12px',
          padding: '16px 18px',
          border: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#E0E7FF', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
            <i className="fas fa-layer-group"></i>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Page</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: '#0F172A' }}>{activePage} / {maxPages}</div>
          </div>
        </div>
      </div>

      {/* Filter & Actions Toolbar Card */}
      <div style={{
        background: '#FFFFFF',
        borderRadius: '14px',
        padding: '16px 18px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 500px' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', minWidth: '220px', flex: '1 1 240px' }}>
            <i className="fas fa-search" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', fontSize: '0.85rem', pointerEvents: 'none' }}></i>
            <input
              type="text"
              placeholder="Search tour title, city, or slug..."
              value={searchTerm}
              onChange={handleSearchChange}
              style={{
                width: '100%',
                paddingLeft: '36px',
                paddingRight: searchTerm ? '30px' : '12px',
                fontSize: '0.88rem',
                height: '40px',
                borderRadius: '9px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#F8FAFC',
                color: '#0F172A',
                boxSizing: 'border-box',
                outline: 'none'
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setCurrentPage(1); loadTours(1, '', selectedFilterCategory, selectedFilterStatus); }}
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                title="Clear search"
              >
                <i className="fas fa-times"></i>
              </button>
            )}
          </div>

          {/* Searchable Category Dropdown */}
          <div ref={categoryDropdownRef} style={{ position: 'relative', minWidth: '200px' }}>
            <button
              type="button"
              onClick={() => {
                setIsCategoryDropdownOpen(prev => !prev);
                setCategorySearchQuery('');
              }}
              style={{
                width: '100%',
                height: '40px',
                padding: '0 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.88rem',
                fontWeight: '600',
                color: selectedFilterCategory === 'all' ? '#0F172A' : '#047857',
                backgroundColor: selectedFilterCategory === 'all' ? '#F8FAFC' : '#ECFDF5',
                border: selectedFilterCategory === 'all' ? '1px solid #CBD5E1' : '1px solid #10B981',
                borderRadius: '9px',
                outline: 'none',
                cursor: 'pointer',
                boxSizing: 'border-box'
              }}
              title="Filter by Destination / Category"
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <i className="fas fa-folder" style={{ color: '#F59E0B', fontSize: '0.88rem' }}></i>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedFilterCategory === 'all' ? 'All Categories' : selectedFilterCategory}
                </span>
              </span>
              <i className={`fas fa-chevron-${isCategoryDropdownOpen ? 'up' : 'down'}`} style={{ fontSize: '0.72rem', color: '#64748B' }}></i>
            </button>

            {isCategoryDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  minWidth: '250px',
                  width: 'max-content',
                  maxWidth: '320px',
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  boxShadow: '0 16px 32px -8px rgba(15, 23, 42, 0.18)',
                  zIndex: 9999,
                  overflow: 'hidden'
                }}
              >
                <div style={{ padding: '8px', borderBottom: '1px solid #F1F5F9', background: '#F8FAFC' }}>
                  <div style={{ position: 'relative' }}>
                    <i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.78rem', color: '#94A3B8', pointerEvents: 'none' }}></i>
                    <input
                      ref={categorySearchInputRef}
                      type="text"
                      placeholder="Search category..."
                      value={categorySearchQuery}
                      onChange={(e) => setCategorySearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 26px 7px 30px',
                        fontSize: '0.82rem',
                        border: '1px solid #CBD5E1',
                        borderRadius: '7px',
                        outline: 'none',
                        background: '#FFFFFF',
                        color: '#0F172A',
                        boxSizing: 'border-box'
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setIsCategoryDropdownOpen(false);
                        if (e.key === 'Enter' && filteredCategoryList.length > 0) {
                          handleSelectCategory(filteredCategoryList[0].name);
                        }
                      }}
                    />
                  </div>
                </div>

                <div style={{ maxHeight: '250px', overflowY: 'auto', padding: '4px 0' }}>
                  {!categorySearchQuery && (
                    <div
                      onClick={() => handleSelectCategory('all')}
                      style={{
                        padding: '8px 14px',
                        fontSize: '0.85rem',
                        fontWeight: selectedFilterCategory === 'all' ? '700' : '500',
                        color: selectedFilterCategory === 'all' ? '#0F766E' : '#334155',
                        background: selectedFilterCategory === 'all' ? '#F0FDFA' : 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid #F1F5F9'
                      }}
                    >
                      <span>All Categories</span>
                      {selectedFilterCategory === 'all' && <i className="fas fa-check" style={{ fontSize: '0.75rem', color: '#0F766E' }}></i>}
                    </div>
                  )}

                  {filteredCategoryList.length === 0 ? (
                    <div style={{ padding: '16px 12px', textAlign: 'center', color: '#94A3B8', fontSize: '0.82rem' }}>
                      No matching category found
                    </div>
                  ) : (
                    filteredCategoryList.map((c) => {
                      const isSelected = selectedFilterCategory.toLowerCase() === c.name.toLowerCase();
                      return (
                        <div
                          key={c._id || c.name}
                          onClick={() => handleSelectCategory(c.name)}
                          style={{
                            padding: '8px 14px',
                            fontSize: '0.85rem',
                            fontWeight: isSelected ? '700' : '500',
                            color: isSelected ? '#047857' : '#1E293B',
                            background: isSelected ? '#ECFDF5' : 'transparent',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <span>{c.name}</span>
                          {isSelected && <i className="fas fa-check" style={{ fontSize: '0.75rem', color: '#047857' }}></i>}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={selectedFilterStatus}
            onChange={handleStatusFilterChange}
            style={{
              height: '40px',
              padding: '0 28px 0 12px',
              fontSize: '0.88rem',
              fontWeight: '600',
              color: '#0F172A',
              backgroundColor: '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderRadius: '9px',
              outline: 'none',
              cursor: 'pointer',
              minWidth: '135px',
              boxSizing: 'border-box'
            }}
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                height: '40px',
                padding: '0 12px',
                borderRadius: '9px',
                border: '1px solid #E2E8F0',
                background: '#F1F5F9',
                color: '#475569',
                fontSize: '0.82rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <i className="fas fa-undo"></i> Reset
            </button>
          )}
        </div>

        {/* Right Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link
            to="/admin/itinerary-slider"
            className="btn btn-outline"
            style={{
              height: '40px',
              padding: '0 14px',
              borderRadius: '9px',
              background: '#F0FDFA',
              color: '#0D9488',
              borderColor: '#99F6E4',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              fontWeight: '600',
              fontSize: '0.85rem'
            }}
            title="Manage Itinerary Sliders across all tours"
          >
            <i className="fas fa-images"></i>
            <span>Itinerary Sliders</span>
          </Link>
          <button
            type="button"
            onClick={handleUnfeatureAll}
            style={{
              height: '40px',
              padding: '0 14px',
              borderRadius: '9px',
              background: '#FEF2F2',
              color: '#DC2626',
              border: '1px solid #FECACA',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              fontWeight: '600',
              fontSize: '0.85rem',
              cursor: 'pointer'
            }}
            title="Décocher tous les circuits de la page d'accueil"
          >
            <i className="fas fa-eye-slash"></i>
            <span>Retirer de l'Accueil</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
            style={{
              height: '40px',
              padding: '0 16px',
              borderRadius: '9px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              fontWeight: '600',
              fontSize: '0.88rem'
            }}
          >
            <i className="fas fa-plus"></i>
            <span>Create New Tour</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div style={{
          background: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          textAlign: 'center',
          padding: '72px 20px'
        }}>
          <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2.2rem', color: 'var(--admin-primary)' }}></i>
          <p style={{ marginTop: '14px', color: '#64748B', fontWeight: '500' }}>Loading tours...</p>
        </div>
      ) : filteredTours.length === 0 ? (
        <div style={{
          background: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          padding: '64px 20px',
          textAlign: 'center'
        }}>
          <i className="fas fa-route" style={{ fontSize: '2.8rem', color: '#CBD5E1', marginBottom: '14px', display: 'block' }}></i>
          <h3 style={{ color: '#0F172A', margin: '0 0 8px', fontSize: '1.15rem' }}>No tours found</h3>
          <p style={{ color: '#64748B', margin: '0 0 18px', fontSize: '0.9rem' }}>
            {hasActiveFilters ? 'Try clearing your search or category filters.' : 'Start by creating your first travel itinerary for the website.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={handleResetFilters}>
              <i className="fas fa-undo"></i> Reset Filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreate}>
              <i className="fas fa-plus"></i> New Tour
            </button>
          )}
        </div>
      ) : (
        <div className="admin-table-card" style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid #E2E8F0' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>Tour Package</th>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>Category</th>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>Cities</th>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>Duration</th>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569' }}>Status</th>
                  <th style={{ padding: '14px 16px', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#475569', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTours.map((t) => {
                  const rawCities = Array.isArray(t.cities) && t.cities.length > 0
                    ? t.cities.map((c) => (typeof c === 'string' ? c : c.name || ''))
                    : (t.location ? [t.location] : []);
                  const cityList = Array.from(new Set(
                    rawCities
                      .flatMap((item) => String(item || '').split(/\s*[-–—,|]+\s*/))
                      .map((s) => s.trim())
                      .filter(Boolean)
                  ));
                  const visibleCities = cityList.slice(0, 3);
                  const extraCities = cityList.length - visibleCities.length;
                  const sliderCount = Array.isArray(t.gallery) && t.gallery.length > 0 ? t.gallery.length : (t.image ? 1 : 0);

                  return (
                    <tr key={t._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <div style={{ position: 'relative', flexShrink: 0 }}>
                            <img
                              src={getImageUrl(t.image || '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg')}
                              alt={t.title}
                              onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
                              style={{
                                width: '68px',
                                height: '48px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid #E2E8F0',
                                display: 'block'
                              }}
                            />
                            {t.featured && (
                              <span
                                title="Featured on Homepage"
                                style={{
                                  position: 'absolute',
                                  top: '-6px',
                                  right: '-6px',
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  background: '#F59E0B',
                                  color: '#FFFFFF',
                                  fontSize: '0.62rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                                }}
                              >
                                <i className="fas fa-star"></i>
                              </span>
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: '700', color: '#0F172A', fontSize: '0.92rem', lineHeight: '1.35', marginBottom: '4px' }}>
                              {t.title}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748B', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                              <code style={{ background: '#F1F5F9', padding: '1px 6px', borderRadius: '5px', fontSize: '0.73rem', color: '#475569', border: '1px solid #E2E8F0' }}>
                                /{t.slug}
                              </code>
                              {t.subtitle && (
                                <span style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {t.subtitle}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.76rem',
                          fontWeight: '600',
                          background: '#FEF3C7',
                          color: '#92400E',
                          border: '1px solid #FDE68A',
                          whiteSpace: 'nowrap'
                        }}>
                          <i className="fas fa-folder" style={{ fontSize: '0.7rem' }}></i>
                          {t.category || t.region?.toUpperCase() || 'RAJASTHAN'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px', minWidth: '180px', maxWidth: '240px' }}>
                        <div
                          style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center' }}
                          title={cityList.join(' • ')}
                        >
                          {visibleCities.length > 0 ? (
                            <>
                              {visibleCities.map((cityName, i) => (
                                <span
                                  key={i}
                                  style={{
                                    fontSize: '0.72rem',
                                    background: '#EEF2FF',
                                    color: '#3730A3',
                                    border: '1px solid #C7D2FE',
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontWeight: '600',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '115px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}
                                >
                                  {cityName}
                                </span>
                              ))}
                              {extraCities > 0 && (
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    background: '#F1F5F9',
                                    color: '#475569',
                                    border: '1px solid #E2E8F0',
                                    padding: '3px 7px',
                                    borderRadius: '6px',
                                    fontWeight: '700',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  +{extraCities}
                                </span>
                              )}
                            </>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontStyle: 'italic' }}>No cities</span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', fontSize: '0.84rem', color: '#334155', fontWeight: '500' }}>
                        {t.duration || '—'}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                          <span className={`admin-status-badge ${t.published !== false ? 'status-confirme' : 'status-annule'}`}>
                            {t.published !== false ? 'Published' : 'Draft'}
                          </span>
                          {t.featured && (
                            <span className="admin-status-badge status-contacte">
                              <i className="fas fa-star"></i> Featured
                            </span>
                          )}
                          {t.cultureSafari && (
                            <span className="admin-status-badge" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }}>
                              <i className="fas fa-paw"></i> Safari
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center', justifyContent: 'flex-end' }}>
                          <Link
                            to={`/admin/itinerary-slider?tour=${t._id}`}
                            className="btn btn-sm btn-outline"
                            style={{ background: '#F0FDFA', color: '#0D9488', borderColor: '#99F6E4', padding: '5px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                            title="Manage Slider Images"
                          >
                            <i className="fas fa-images"></i>
                            <span>Slider ({sliderCount})</span>
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => handleOpenEdit(t)}
                            title="Edit Tour"
                            style={{ padding: '5px 10px' }}
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', padding: '5px 10px' }}
                            onClick={() => handleDelete(t._id)}
                            title="Delete Tour"
                          >
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {maxPages > 1 && (
            <div className="admin-pagination-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '14px 18px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748B', fontWeight: '500' }}>
                Page <strong>{activePage}</strong> of <strong>{maxPages}</strong> ({effectiveTotal} tours)
              </div>
              <div className="admin-pagination-controls">
                <button
                  type="button"
                  className="admin-page-btn admin-page-nav"
                  onClick={() => handlePageChange(activePage - 1)}
                  disabled={activePage === 1}
                  title="Previous Page"
                >
                  <i className="fas fa-chevron-left"></i> Previous
                </button>

                {getPageNumbers(maxPages, activePage).map((p, idx) => {
                  if (p === '...') {
                    return <span key={`ellipsis-${idx}`} className="admin-page-ellipsis">•••</span>;
                  }
                  return (
                    <button
                      key={`page-${p}`}
                      type="button"
                      className={`admin-page-btn ${activePage === p ? 'active' : ''}`}
                      onClick={() => handlePageChange(p)}
                    >
                      {p}
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="admin-page-btn admin-page-nav"
                  onClick={() => handlePageChange(activePage + 1)}
                  disabled={activePage === maxPages}
                  title="Next Page"
                >
                  Next <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </AdminLayout>
  );
};

export default AdminTours;

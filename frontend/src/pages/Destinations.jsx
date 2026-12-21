import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SEO from '../components/SEO';
import { fetchDestinations } from '../services/api';
import { getImageUrl } from '../utils/imageHelper';

const mapDestinationCategory = (d) => {
  const reg = (d.region || '').toLowerCase();
  const slug = (d.slug || '').toLowerCase();
  const name = (d.name || d.title || '').toLowerCase();

  if (reg === 'nepal' || slug === 'nepal' || name.includes('nepal') || name.includes('népal')) {
    return 'nepal';
  }
  if (reg === 'bhoutan' || slug === 'bhoutan' || name.includes('bhoutan')) {
    return 'bhoutan';
  }
  if (
    reg === 'inde-de-louest' ||
    reg === 'inde-du-ouest' ||
    reg === 'ouest' ||
    reg === 'gujarat' ||
    slug === 'gujarat' ||
    name.includes('gujarat') ||
    name.includes('kutch')
  ) {
    return 'ouest';
  }
  if (reg === 'ladakh' || reg === 'himalaya' || slug === 'ladakh' || name.includes('ladakh') || name.includes('himalaya')) {
    return 'ladakh';
  }
  if (reg === 'rajasthan' || slug === 'rajasthan' || name.includes('rajasthan')) {
    return 'rajasthan';
  }
  if (reg === 'inde-du-sud' || reg === 'sud' || slug === 'kerala' || slug === 'tamil-nadu' || slug === 'karnataka') {
    return 'sud';
  }
  return 'nord';
};

const Destinations = () => {
  const [activeFilter, setActiveFilter] = useState('all');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const searchKeyword = searchParams.get('search') || '';

  useEffect(() => {
    window.scrollTo(0, 0);
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);

    let isMounted = true;
    fetchDestinations()
      .then((res) => {
        if (!isMounted) return;
        const apiData = Array.isArray(res.data) ? res.data : [];
        const mapped = apiData.map((d) => ({
          _id: d._id,
          category: mapDestinationCategory(d),
          title: d.name || d.title,
          slug: d.slug,
          image: d.image || '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg',
          excerpt: d.shortDescription || d.tagline || d.excerpt || '',
          btnText: `Découvrir ${d.name || d.title}`,
          link: d.customUrl || `/category/${d.slug}`
        }));
        setDestinations(mapped);
      })
      .catch((err) => {
        console.error('Error loading destinations API:', err);
        if (isMounted) setError('Impossible de charger les destinations depuis le serveur.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredDestinations = destinations.filter((dest) => {
    let matchesFilter = false;
    if (activeFilter === 'all') {
      matchesFilter = true;
    } else if (activeFilter === 'nord') {
      matchesFilter = dest.category === 'nord' || dest.category === 'rajasthan';
    } else if (activeFilter === 'sud') {
      matchesFilter = dest.category === 'sud';
    } else if (activeFilter === 'ouest') {
      matchesFilter = dest.category === 'ouest' || dest.category === 'gujarat';
    } else {
      matchesFilter = dest.category === activeFilter;
    }
    const matchesSearch =
      !searchKeyword ||
      dest.title.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      dest.excerpt.toLowerCase().includes(searchKeyword.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <>
      <SEO pageKey="destinations" />
      <section className="destinations-hero-section">
        <img
          src={getImageUrl('/uploads/general/voyage-jaisalmer_20261220_791377.jpg')}
          onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
          alt="Destinations Banner"
          className="destinations-hero-bg"
        />
        <div className="container destinations-hero-content">
          <span className="hero-badge">Nos Régions</span>
          <h1 className="destinations-hero-title">Nos Destinations d'Exception</h1>
          <p className="destinations-hero-desc" style={{ color: '#fff', fontSize: '1.1rem', marginTop: '10px', maxWidth: '700px', marginInline: 'auto' }}>
            Explorez l'Inde du Nord, l'Inde du Sud, le Népal et le Bhoutan avec une agence réceptive locale francophone.
          </p>
        </div>
      </section>

      <section className="section-padding bg-cream">
        <div className="container">
          <div className="section-header">
            <span className="section-subtitle">Explorer</span>
            <h2 className="section-title">Où souhaitez-vous voyager ?</h2>
            <p className="section-description">
              Sélectionnez la région de vos rêves parmi nos {destinations.length || ''} destinations phares pour découvrir nos circuits et programmes sur mesure.
            </p>
          </div>

          <div className="filter-tabs">
            <button
              className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              Toutes Les Régions ({destinations.length})
            </button>
            <button
              className={`filter-btn ${activeFilter === 'nord' ? 'active' : ''}`}
              onClick={() => setActiveFilter('nord')}
            >
              Inde du Nord
            </button>
            <button
              className={`filter-btn ${activeFilter === 'sud' ? 'active' : ''}`}
              onClick={() => setActiveFilter('sud')}
            >
              Inde du Sud
            </button>
            <button
              className={`filter-btn ${activeFilter === 'ouest' ? 'active' : ''}`}
              onClick={() => setActiveFilter('ouest')}
            >
              Inde de l'Est &amp; de l'Ouest
            </button>
            <button
              className={`filter-btn ${activeFilter === 'nepal' ? 'active' : ''}`}
              onClick={() => setActiveFilter('nepal')}
            >
              Népal
            </button>
            <button
              className={`filter-btn ${activeFilter === 'bhoutan' ? 'active' : ''}`}
              onClick={() => setActiveFilter('bhoutan')}
            >
              Bhoutan
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748B' }}>
              <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '1.8rem', marginBottom: '12px', display: 'block' }}></i>
              Chargement des destinations...
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#B91C1C' }}>
              {error}
            </div>
          ) : filteredDestinations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: '#64748B' }}>
              Aucune destination trouvée pour cette sélection.
            </div>
          ) : (
            <div className="tours-grid">
              {filteredDestinations.map((dest) => (
                <div key={dest._id || dest.slug} className="tour-card" data-category={dest.category}>
                  <Link to={dest.link} className="tour-card-image-wrap" title={`Explorer ${dest.title}`}>
                    <img
                      src={getImageUrl(dest.image)}
                      alt={dest.title}
                      onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
                    />
                  </Link>
                  <div className="tour-card-body">
                    <h3 className="tour-card-title">
                      <Link to={dest.link}>{dest.title}</Link>
                    </h3>
                    <p className="tour-card-excerpt">{dest.excerpt}</p>
                    <Link to={dest.link} className="btn btn-primary btn-sm mt-auto">
                      {dest.btnText}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="cta-banner-section">
        <img
          src={getImageUrl('/uploads/gallery/image-9_20261220_7ff891.jpg')}
          onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
          alt="CTA Background"
          className="cta-bg-image"
        />
        <div className="container cta-content">
          <h2 className="cta-title">Votre voyage sur mesure en Inde &amp; Népal</h2>
          <Link to="/voyage-sur-mesure" className="btn btn-primary btn-lg">
            Créer mon voyage
          </Link>
        </div>
      </section>

      <a
        href="https://wa.me/919650698869"
        target="_blank"
        rel="noreferrer"
        className="floating-whatsapp"
        aria-label="Contactez-nous sur WhatsApp"
      >
        <i className="fab fa-whatsapp"></i>
        <span className="whatsapp-tooltip">Contactez-nous sur WhatsApp</span>
      </a>

      {showScrollTop && (
        <button
          className="scroll-to-top show"
          onClick={scrollToTop}
          aria-label="Retour en haut de page"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <i className="fas fa-chevron-up"></i>
        </button>
      )}
    </>
  );
};

export default Destinations;

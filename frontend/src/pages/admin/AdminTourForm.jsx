import { getImageUrl } from '../../utils/imageHelper';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import AdminImageUpload from '../../components/AdminImageUpload';
import RichTextEditor from '../../components/RichTextEditor';
import UploadedPhotosModal from '../../components/UploadedPhotosModal';
import {
  fetchTourBySlug,
  fetchAdminDestinations,
  fetchDestinationCategories,
  createTour,
  updateTour,
  uploadMultipleImages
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

const slugify = (text) => {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const initialForm = {
  title: '',
  slug: '',
  subtitle: '',
  duration: '14 Days / 13 Nights',
  category: 'Rajasthan',
  categoryId: '',
  cities: [],
  location: 'Rajasthan',
  region: 'rajasthan',
  theme: 'Culture & Heritage',
  badge: 'Populaire',
  rating: 4.9,
  reviewCount: 30,
  image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg',
  gallery: [],
  overview: '',
  highlights: ['Visite du Taj Mahal', 'Palais royaux de Jaipur', 'Fort de Mehrangarh à Jodhpur'],
  itinerary: [
    { day: 1, title: 'Arrivée à Delhi', description: "Accueil chaleureux par votre chauffeur privé francophone à l'aéroport et transfert à votre hôtel.", meals: 'Dîner libre', accommodation: 'Hôtel de charme 4*' },
    { day: 2, title: 'Delhi - Jaipur', description: 'Route vers la Ville Rose du Rajasthan. Découverte des bazars colorés et du Palais des Vents (Hawa Mahal).', meals: 'Petit-déjeuner inclus', accommodation: 'Haveli de patrimoine' }
  ],
  inclusions: ['Véhicule privé climatisé & chauffeur', 'Hébergements de charme & petits-déjeuners', 'Assistance francophone 24h/24'],
  exclusions: ['Vols internationaux', "Frais de visa électronique pour l'Inde", 'Pourboires et dépenses personnelles'],
  seoTitle: '',
  seoKeywords: '',
  seoDescription: '',
  metaTitle: '',
  metaKeywords: '',
  metaDescription: '',
  featured: false,
  cultureSafari: false,
  published: true
};

const cardStyle = {
  background: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  overflow: 'hidden'
};

const cardHeaderStyle = {
  padding: '14px 20px',
  borderBottom: '1px solid #F1F5F9',
  background: '#F8FAFC',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '10px',
  flexWrap: 'wrap'
};

const cardTitleStyle = {
  margin: 0,
  fontSize: '0.96rem',
  fontWeight: '700',
  color: '#0F172A',
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};

const cardBodyStyle = {
  padding: '20px'
};

const AdminTourForm = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [destinationsList, setDestinationsList] = useState([]);
  const [editingTour, setEditingTour] = useState(null);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [customCityInput, setCustomCityInput] = useState('');
  const [isSlugTouched, setIsSlugTouched] = useState(isEditMode);
  const [formData, setFormData] = useState(initialForm);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [showSliderUploadedModal, setShowSliderUploadedModal] = useState(false);
  const galleryFileInputRef = useRef(null);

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
      .catch(() => {
        fetchAdminDestinations().then((r) => {
          if (Array.isArray(r.data)) setDestinationsList(r.data);
        }).catch(() => {});
      });
  };

  useEffect(() => {
    loadDestinations();
    if (!id) return;
    fetchTourBySlug(id)
      .then((res) => {
        const tour = res.data?.tour || res.data;
        if (!tour) {
          alert('Tour not found.');
          navigate('/admin/tours');
          return;
        }
        setEditingTour(tour);
        setIsSlugTouched(true);

        let initialCities = [];
        if (Array.isArray(tour.cities) && tour.cities.length > 0) {
          initialCities = tour.cities;
        } else if (tour.cityName) {
          initialCities = [{ name: tour.cityName, slug: (tour.cityName || '').toLowerCase() }];
        } else if (tour.location) {
          const parts = tour.location.split(',').map((s) => s.trim()).filter(Boolean);
          if (parts.length > 0) {
            initialCities = parts.map((p) => ({
              name: p,
              slug: p.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-')
            }));
          }
        }

        setFormData({
          ...initialForm,
          ...tour,
          category: tour.category || tour.region || 'Rajasthan',
          categoryId: tour.categoryId || '',
          subtitle: tour.subtitle || tour.excerpt || '',
          cities: initialCities,
          featured: Boolean(tour.featured === true),
          cultureSafari: Boolean(tour.cultureSafari === true),
          published: tour.published !== false,
          seoTitle: tour.seoTitle || tour.metaTitle || '',
          metaTitle: tour.seoTitle || tour.metaTitle || '',
          seoKeywords: tour.seoKeywords || tour.metaKeywords || '',
          metaKeywords: tour.seoKeywords || tour.metaKeywords || '',
          seoDescription: tour.seoDescription || tour.metaDescription || '',
          highlights: (Array.isArray(tour.highlights) && tour.highlights.length > 0)
            ? tour.highlights
            : ['Visite du Taj Mahal', 'Palais royaux de Jaipur', 'Fort de Mehrangarh à Jodhpur'],
          gallery: Array.isArray(tour.gallery) && tour.gallery.length > 0 ? tour.gallery : (tour.image ? [tour.image] : []),
          itinerary: tour.itinerary || [],
          inclusions: tour.inclusions || [],
          exclusions: tour.exclusions || []
        });
      })
      .catch((err) => {
        console.error('Error loading tour:', err);
        alert('Error loading tour details.');
        navigate('/admin/tours');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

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

  const allDestinationsMap = useMemo(() => {
    if (Array.isArray(destinationsList) && destinationsList.length > 0) {
      return destinationsList.map((d) => ({
        _id: d._id,
        name: d.name,
        slug: d.slug || d.name.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-'),
        region: d.region || 'inde-du-nord'
      }));
    }
    return DEFAULT_DESTINATIONS_PRESETS;
  }, [destinationsList]);

  const handleToggleCityTag = (cityItem) => {
    const cityName = typeof cityItem === 'string' ? cityItem.trim() : (cityItem.name?.trim() || '');
    if (!cityName) return;

    const currentCities = Array.isArray(formData.cities) ? [...formData.cities] : [];
    const existingIndex = currentCities.findIndex((c) => (c.name || '').toLowerCase() === cityName.toLowerCase());

    if (existingIndex >= 0) {
      currentCities.splice(existingIndex, 1);
    } else {
      const matched = allDestinationsMap.find((d) => d.name.toLowerCase() === cityName.toLowerCase());
      const slug = matched?.slug || cityName.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
      const cityId = matched?._id || '';
      currentCities.push({ name: cityName, slug, cityId });
    }

    setFormData({
      ...formData,
      cities: currentCities,
      location: currentCities.map((c) => c.name).join(', ')
    });
  };

  const handleAddCustomCity = () => {
    if (!customCityInput.trim()) return;
    handleToggleCityTag(customCityInput.trim());
    setCustomCityInput('');
  };

  const handleAddItineraryDay = () => {
    const nextDay = (formData.itinerary?.length || 0) + 1;
    setFormData({
      ...formData,
      itinerary: [
        ...formData.itinerary,
        { day: nextDay, title: `Day ${nextDay} - Destination`, description: 'Daily visits, sightseeing, and cultural experiences...', meals: 'Breakfast included', accommodation: 'Heritage Hotel' }
      ]
    });
  };

  const handleRemoveItineraryDay = (index) => {
    const list = formData.itinerary.filter((_, i) => i !== index);
    setFormData({ ...formData, itinerary: list });
  };

  const handleItineraryChange = (index, field, value) => {
    const list = [...formData.itinerary];
    list[index][field] = value;
    setFormData({ ...formData, itinerary: list });
  };

  const handleAddHighlight = () => {
    setFormData((prev) => ({
      ...prev,
      highlights: [...(prev.highlights || []), '']
    }));
  };

  const handleHighlightChange = (index, value) => {
    const list = [...(formData.highlights || [])];
    list[index] = value;
    setFormData((prev) => ({ ...prev, highlights: list }));
  };

  const handleRemoveHighlight = (index) => {
    const list = [...(formData.highlights || [])];
    list.splice(index, 1);
    setFormData((prev) => ({ ...prev, highlights: list }));
  };

  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    if (!editingTour && !isSlugTouched) {
      setFormData((prev) => ({
        ...prev,
        title: newTitle,
        slug: slugify(newTitle)
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        title: newTitle
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sTitle = (formData.seoTitle || formData.metaTitle || '').trim();
      const sKeywords = (formData.seoKeywords || formData.metaKeywords || '').trim();
      const sDesc = (formData.seoDescription || formData.metaDescription || '').trim();
      const finalSlug = (formData.slug || slugify(formData.title || '')).toLowerCase().trim().replace(/^-+|-+$/g, '');

      const payload = {
        ...formData,
        slug: finalSlug,
        seoTitle: sTitle,
        metaTitle: sTitle,
        seoKeywords: sKeywords,
        metaKeywords: sKeywords,
        seoDescription: sDesc,
        metaDescription: sDesc,
        subtitle: formData.subtitle || '',
        content: formData.overview || formData.content || formData.subtitle || formData.title || 'Tour Details',
        excerpt: formData.subtitle || formData.excerpt || formData.overview || formData.title || 'Tour Excerpt'
      };
      if (editingTour) {
        await updateTour(editingTour._id, payload);
      } else {
        await createTour(payload);
      }
      navigate('/admin/tours');
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving tour.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={isEditMode ? (editingTour ? `Edit Tour: ${editingTour.title}` : 'Edit Tour') : 'Create New Tour'}
      subtitle={isEditMode ? 'Update itinerary details, gallery, SEO metadata, and visibility.' : 'Build a new travel itinerary package with gallery, highlights, day program, and SEO.'}
    >
      {/* Top Navigation Bar */}
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <Link
          to="/admin/tours"
          className="btn btn-outline btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', borderRadius: '9px', fontWeight: '600', padding: '8px 14px' }}
        >
          <i className="fas fa-arrow-left"></i>
          <span>Back to Tours List</span>
        </Link>

        {isEditMode && editingTour?.slug && (
          <a
            href={`/${editingTour.slug}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', borderRadius: '9px', color: '#0D9488', borderColor: '#99F6E4', background: '#F0FDFA', padding: '8px 14px', fontWeight: '600' }}
          >
            <i className="fas fa-external-link-alt"></i>
            <span>View Live Tour</span>
          </a>
        )}
      </div>

      {loading ? (
        <div style={{ ...cardStyle, padding: '72px 20px', textAlign: 'center' }}>
          <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2.2rem', color: 'var(--admin-primary)' }}></i>
          <p style={{ marginTop: '14px', color: '#64748B', fontWeight: '500' }}>Loading tour details...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}>
            {/* LEFT MAIN COLUMN */}
            <div style={{ flex: '1 1 660px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Card 1: Basic Information */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-info-circle" style={{ color: '#0D9488' }}></i>
                    <span>Basic Information &amp; Description</span>
                  </h3>
                </div>
                <div style={cardBodyStyle}>
                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <label className="form-label" style={{ fontWeight: '600' }}>Tour Title *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="e.g. Treasures of Rajasthan & Ganges Valley"
                      value={formData.title}
                      onChange={handleTitleChange}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: '600', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i className="fas fa-link" style={{ color: '#0D9488' }}></i>
                        <span>Slug (URL Key) *</span>
                      </label>
                      <button
                        type="button"
                        style={{
                          fontSize: '0.76rem',
                          padding: '4px 10px',
                          background: '#F1F5F9',
                          border: '1px solid #CBD5E1',
                          color: '#334155',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                        onClick={() => {
                          setIsSlugTouched(true);
                          setFormData((prev) => ({ ...prev, slug: slugify(prev.title) }));
                        }}
                      >
                        <i className="fas fa-magic" style={{ marginRight: '5px', color: '#0D9488' }}></i>
                        Auto-generate
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{
                        background: '#F8FAFC',
                        border: '1px solid #CBD5E1',
                        borderRight: 'none',
                        padding: '9px 12px',
                        borderTopLeftRadius: '8px',
                        borderBottomLeftRadius: '8px',
                        color: '#64748B',
                        fontSize: '0.88rem',
                        fontFamily: 'monospace'
                      }}>
                        /
                      </span>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="treasures-of-rajasthan-ganges-valley"
                        value={formData.slug || ''}
                        onChange={(e) => {
                          setIsSlugTouched(true);
                          const cleanVal = e.target.value
                            .toLowerCase()
                            .replace(/\s+/g, '-')
                            .replace(/[^a-z0-9-_]/g, '');
                          setFormData({ ...formData, slug: cleanVal });
                        }}
                        style={{
                          borderTopLeftRadius: 0,
                          borderBottomLeftRadius: 0,
                          fontFamily: 'monospace',
                          fontSize: '0.88rem'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '5px', flexWrap: 'wrap', gap: '8px' }}>
                      <small style={{ color: '#64748B', fontSize: '0.78rem' }}>
                        Public URL: <strong style={{ color: '#0D9488', fontFamily: 'monospace' }}>/{formData.slug || 'circuit-slug'}</strong>
                      </small>
                      {editingTour && (
                        <small style={{ color: '#D97706', fontSize: '0.75rem' }}>
                          <i className="fas fa-exclamation-triangle"></i> Changing slug updates the public URL
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: '600', margin: 0 }}>
                        Subtitle / Tagline (Aperçu du Circuit)
                      </label>
                      <span style={{ fontSize: '0.76rem', color: '#64748B', background: '#F1F5F9', padding: '2px 8px', borderRadius: '6px' }}>
                        {formData.subtitle?.length || 0} chars
                      </span>
                    </div>
                    <textarea
                      rows="3"
                      className="form-control"
                      placeholder="Short intro displayed under Aperçu du Circuit..."
                      value={formData.subtitle || ''}
                      onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <RichTextEditor
                      label="Overview & Presentation *"
                      value={formData.overview || ''}
                      onChange={(content) => setFormData((prev) => ({ ...prev, overview: content }))}
                      placeholder="Compelling description of the tour..."
                      minHeight="280px"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Media & Gallery */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-images" style={{ color: '#0D9488' }}></i>
                    <span>Cover Image &amp; Itinerary Slider Gallery ({formData.gallery?.length || 0})</span>
                  </h3>
                  {editingTour && (
                    <Link
                      to={`/admin/itinerary-slider?tour=${editingTour._id}`}
                      target="_blank"
                      style={{ fontSize: '0.8rem', color: '#0D9488', fontWeight: '600', textDecoration: 'none' }}
                    >
                      Open Slider Manager ↗
                    </Link>
                  )}
                </div>
                <div style={cardBodyStyle}>
                  <AdminImageUpload
                    label="Tour Main Banner / Cover Image"
                    value={formData.image}
                    onChange={(url) => setFormData({ ...formData, image: url })}
                    placeholder="https://... or click 'Upload from Device'"
                  />

                  <div style={{ marginTop: '18px', paddingTop: '18px', borderTop: '1px solid #F1F5F9' }}>
                    <label className="form-label" style={{ fontWeight: '600', marginBottom: '10px', display: 'block' }}>
                      Itinerary Slider Photos
                    </label>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
                      <input
                        type="file"
                        ref={galleryFileInputRef}
                        multiple
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const files = e.target.files;
                          if (!files || !files.length) return;
                          setUploadingGallery(true);
                          try {
                            const res = await uploadMultipleImages(files);
                            if (res.data?.urls?.length) {
                              setFormData((prev) => ({
                                ...prev,
                                gallery: [...(prev.gallery || []), ...res.data.urls]
                              }));
                            }
                          } catch (err) {
                            console.error('Gallery upload error:', err);
                            const msg = err.response?.data?.message || err.message || 'Error uploading slider images';
                            alert(`Error uploading slider images: ${msg}`);
                          } finally {
                            setUploadingGallery(false);
                            if (galleryFileInputRef.current) galleryFileInputRef.current.value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={uploadingGallery}
                        onClick={() => galleryFileInputRef.current?.click()}
                      >
                        {uploadingGallery ? (
                          <><i className="fas fa-spinner fa-spin"></i> Uploading...</>
                        ) : (
                          <><i className="fas fa-cloud-upload-alt"></i> Upload Multiple</>
                        )}
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={() => setShowSliderUploadedModal(true)}
                      >
                        <i className="fas fa-th"></i> Browse Library
                      </button>

                      <div style={{ display: 'flex', gap: '6px', flex: 1, minWidth: '220px' }}>
                        <input
                          type="url"
                          className="form-control"
                          placeholder="Paste photo URL..."
                          style={{ fontSize: '0.84rem' }}
                          value={galleryUrlInput}
                          onChange={(e) => setGalleryUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (galleryUrlInput.trim()) {
                                setFormData((prev) => ({
                                  ...prev,
                                  gallery: [...(prev.gallery || []), galleryUrlInput.trim()]
                                }));
                                setGalleryUrlInput('');
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => {
                            if (galleryUrlInput.trim()) {
                              setFormData((prev) => ({
                                ...prev,
                                gallery: [...(prev.gallery || []), galleryUrlInput.trim()]
                              }));
                              setGalleryUrlInput('');
                            }
                          }}
                        >
                          <i className="fas fa-plus"></i> Add
                        </button>
                      </div>

                      {formData.image && (!formData.gallery || !formData.gallery.includes(formData.image)) && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              gallery: [prev.image, ...(prev.gallery || [])]
                            }));
                          }}
                        >
                          + Include Cover
                        </button>
                      )}
                    </div>

                    <UploadedPhotosModal
                      isOpen={showSliderUploadedModal}
                      onClose={() => setShowSliderUploadedModal(false)}
                      multiple={true}
                      selectedUrls={formData.gallery || []}
                      onSelect={(url) => {
                        setFormData((prev) => {
                          const current = prev.gallery || [];
                          const exists = current.includes(url);
                          return {
                            ...prev,
                            gallery: exists ? current.filter((u) => u !== url) : [...current, url]
                          };
                        });
                      }}
                      onDeleted={(deletedUrl) => {
                        setFormData((prev) => ({
                          ...prev,
                          image: prev.image === deletedUrl ? '' : prev.image,
                          gallery: (prev.gallery || []).filter((u) => u !== deletedUrl)
                        }));
                      }}
                    />

                    {formData.gallery && formData.gallery.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: '12px' }}>
                        {formData.gallery.map((imgUrl, gIdx) => (
                          <div
                            key={gIdx}
                            style={{
                              border: gIdx === 0 ? '2px solid #0D9488' : '1px solid #CBD5E1',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              background: '#FFFFFF',
                              position: 'relative'
                            }}
                          >
                            <div style={{ position: 'relative', height: '84px', background: '#0F172A' }}>
                              <img
                                src={getImageUrl(imgUrl)}
                                alt={`Slide ${gIdx + 1}`}
                                onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                              <span style={{ position: 'absolute', top: '5px', left: '5px', background: 'rgba(0,0,0,0.72)', color: '#FFFFFF', fontSize: '0.68rem', padding: '1px 6px', borderRadius: '4px', fontWeight: '700' }}>
                                #{gIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const list = formData.gallery.filter((_, i) => i !== gIdx);
                                  setFormData({ ...formData, gallery: list });
                                }}
                                style={{
                                  position: 'absolute',
                                  top: '5px',
                                  right: '5px',
                                  background: '#EF4444',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '50%',
                                  width: '20px',
                                  height: '20px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  fontSize: '0.7rem'
                                }}
                                title="Remove photo"
                              >
                                &times;
                              </button>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 8px', background: '#F8FAFC' }}>
                              <button
                                type="button"
                                disabled={gIdx === 0}
                                onClick={() => {
                                  const list = [...formData.gallery];
                                  const temp = list[gIdx - 1];
                                  list[gIdx - 1] = list[gIdx];
                                  list[gIdx] = temp;
                                  setFormData({ ...formData, gallery: list });
                                }}
                                style={{ border: 'none', background: 'transparent', cursor: gIdx === 0 ? 'not-allowed' : 'pointer', color: gIdx === 0 ? '#CBD5E1' : '#334155', padding: '2px 4px' }}
                              >
                                <i className="fas fa-chevron-left" style={{ fontSize: '0.72rem' }}></i>
                              </button>
                              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: '600' }}>{gIdx === 0 ? 'Cover' : ''}</span>
                              <button
                                type="button"
                                disabled={gIdx === formData.gallery.length - 1}
                                onClick={() => {
                                  const list = [...formData.gallery];
                                  const temp = list[gIdx + 1];
                                  list[gIdx + 1] = list[gIdx];
                                  list[gIdx] = temp;
                                  setFormData({ ...formData, gallery: list });
                                }}
                                style={{ border: 'none', background: 'transparent', cursor: gIdx === formData.gallery.length - 1 ? 'not-allowed' : 'pointer', color: gIdx === formData.gallery.length - 1 ? '#CBD5E1' : '#334155', padding: '2px 4px' }}
                              >
                                <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem' }}></i>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.82rem', color: '#94A3B8', fontStyle: 'italic', padding: '8px 0' }}>
                        No slider photos yet. Upload or browse photos above.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card 3: Highlights */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-star" style={{ color: '#D97706' }}></i>
                    <span>Les Points Forts du Voyage ({formData.highlights?.length || 0})</span>
                  </h3>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ background: '#D97706', color: '#FFFFFF', border: 'none', padding: '6px 12px', borderRadius: '7px', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                    onClick={handleAddHighlight}
                  >
                    <i className="fas fa-plus"></i> Ajouter un Point Fort
                  </button>
                </div>
                <div style={cardBodyStyle}>
                  {(!formData.highlights || formData.highlights.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '20px', background: '#FFFBEB', borderRadius: '8px', border: '1px dashed #FCD34D', color: '#92400E', fontSize: '0.88rem' }}>
                      Aucun point fort personnalisé. Cliquez sur &quot;Ajouter un Point Fort&quot;.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {formData.highlights.map((highlight, hIdx) => (
                        <div key={hIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', padding: '8px 12px', borderRadius: '9px', border: '1px solid #E2E8F0' }}>
                          <i className="fas fa-check-circle" style={{ color: '#059669', fontSize: '1rem' }}></i>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#475569', minWidth: '58px' }}>#{hIdx + 1}</span>
                          <input
                            type="text"
                            className="form-control"
                            style={{ margin: 0, fontSize: '0.88rem' }}
                            placeholder="ex: Visite privée du Taj Mahal au lever du soleil"
                            value={highlight}
                            onChange={(e) => handleHighlightChange(hIdx, e.target.value)}
                          />
                          <button
                            type="button"
                            style={{ background: '#FEE2E2', border: 'none', color: '#DC2626', width: '34px', height: '34px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                            onClick={() => handleRemoveHighlight(hIdx)}
                            title="Supprimer"
                          >
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Card 4: Day by Day Itinerary */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-calendar-alt" style={{ color: '#0D9488' }}></i>
                    <span>Day by Day Program ({formData.itinerary?.length || 0} days)</span>
                  </h3>
                  <button type="button" className="btn btn-sm btn-outline" onClick={handleAddItineraryDay}>
                    <i className="fas fa-plus"></i> Add Day
                  </button>
                </div>
                <div style={cardBodyStyle}>
                  {(!formData.itinerary || formData.itinerary.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: '#94A3B8', fontSize: '0.88rem' }}>
                      No itinerary days yet. Click &quot;Add Day&quot; to start building the schedule.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {formData.itinerary.map((it, idx) => (
                        <div key={idx} style={{ background: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontWeight: '700', color: '#0D9488', fontSize: '0.88rem', background: '#CCFBF1', padding: '3px 10px', borderRadius: '999px' }}>
                              Day {it.day || idx + 1}
                            </span>
                            <button
                              type="button"
                              style={{ background: '#FEE2E2', border: 'none', color: '#DC2626', width: '30px', height: '30px', borderRadius: '6px', cursor: 'pointer' }}
                              onClick={() => handleRemoveItineraryDay(idx)}
                              title="Delete day"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Day title (e.g. Delhi - Jaipur)"
                            className="form-control"
                            style={{ marginBottom: '8px', background: '#FFFFFF' }}
                            value={it.title}
                            onChange={(e) => handleItineraryChange(idx, 'title', e.target.value)}
                          />
                          <textarea
                            rows="2"
                            placeholder="Sightseeing, monuments, travel details..."
                            className="form-control"
                            style={{ background: '#FFFFFF' }}
                            value={it.description}
                            onChange={(e) => handleItineraryChange(idx, 'description', e.target.value)}
                          ></textarea>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Card 5: SEO Settings */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-search" style={{ color: '#0284C7' }}></i>
                    <span>SEO Meta Settings</span>
                  </h3>
                </div>
                <div style={cardBodyStyle}>
                  <div className="form-group" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Title</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Best Jodhpur Tour Package | 5 Days Rajasthan Itinerary"
                      value={formData.seoTitle || formData.metaTitle || ''}
                      onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value, metaTitle: e.target.value })}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Keywords</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. jodhpur tour, rajasthan itinerary, jodhpur travel package"
                      value={formData.seoKeywords || formData.metaKeywords || ''}
                      onChange={(e) => setFormData({ ...formData, seoKeywords: e.target.value, metaKeywords: e.target.value })}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Description</label>
                    <textarea
                      rows="3"
                      className="form-control"
                      placeholder="Meta description for search engines..."
                      value={formData.seoDescription || formData.metaDescription || ''}
                      onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value, metaDescription: e.target.value })}
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR COLUMN */}
            <div style={{ flex: '0 1 360px', width: '100%', display: 'flex', flexDirection: 'column', gap: '20px', position: 'sticky', top: '20px' }}>
              {/* Card A: Publish & Actions */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-sliders-h" style={{ color: '#0D9488' }}></i>
                    <span>Publish &amp; Visibility</span>
                  </h3>
                </div>
                <div style={cardBodyStyle}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '0.88rem', padding: '10px 12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                      <input type="checkbox" checked={formData.published} onChange={(e) => setFormData({ ...formData, published: e.target.checked })} />
                      <span>Published (Visible on website)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '0.88rem', padding: '10px 12px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                      <input type="checkbox" checked={formData.featured} onChange={(e) => setFormData({ ...formData, featured: e.target.checked })} />
                      <span>Feature on Homepage</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: '600', fontSize: '0.88rem', color: '#B45309', padding: '10px 12px', background: '#FFFBEB', borderRadius: '8px', border: '1px solid #FDE68A' }}>
                      <input type="checkbox" checked={formData.cultureSafari || false} onChange={(e) => setFormData({ ...formData, cultureSafari: e.target.checked })} />
                      <span>Culture &amp; Safari Page</span>
                    </label>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving}
                      style={{ width: '100%', height: '44px', justifyContent: 'center', fontWeight: '600', fontSize: '0.95rem', borderRadius: '10px' }}
                    >
                      {saving ? (
                        <><i className="fas fa-spinner fa-spin"></i> Saving...</>
                      ) : isEditMode ? (
                        <><i className="fas fa-save"></i> Update Tour</>
                      ) : (
                        <><i className="fas fa-plus"></i> Create Tour</>
                      )}
                    </button>
                    <Link
                      to="/admin/tours"
                      className="btn btn-outline"
                      style={{ width: '100%', height: '40px', justifyContent: 'center', borderRadius: '10px' }}
                    >
                      Cancel
                    </Link>
                  </div>
                </div>
              </div>

              {/* Card B: Classification & Duration */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-folder-open" style={{ color: '#F59E0B' }}></i>
                    <span>Category &amp; Duration</span>
                  </h3>
                </div>
                <div style={cardBodyStyle}>
                  <div className="form-group" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>Package Category *</label>
                    <select
                      className="form-control"
                      value={formData.category || formData.region}
                      onChange={(e) => {
                        const selectedVal = e.target.value;
                        const matched = combinedCategories.find((c) =>
                          c.name.toLowerCase() === selectedVal.toLowerCase() ||
                          c.slug?.toLowerCase() === selectedVal.toLowerCase()
                        );
                        setFormData({
                          ...formData,
                          category: selectedVal,
                          categoryId: matched ? matched._id : formData.categoryId,
                          region: matched?.region || matched?.slug || selectedVal.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-')
                        });
                      }}
                    >
                      {formData.category && !combinedCategories.some((c) => c.name.toLowerCase() === formData.category.toLowerCase()) && (
                        <option value={formData.category}>
                          {formData.category} (Actuel)
                        </option>
                      )}
                      {combinedCategories.map((cat, i) => (
                        <option key={cat._id || i} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>Duration *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="e.g. 14 Days / 13 Nights"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Card C: Connected Cities */}
              <div style={cardStyle}>
                <div style={cardHeaderStyle}>
                  <h3 style={cardTitleStyle}>
                    <i className="fas fa-map-marker-alt" style={{ color: '#4F46E5' }}></i>
                    <span>Connected Cities</span>
                  </h3>
                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#4338CA', background: '#EEF2FF', padding: '2px 8px', borderRadius: '999px' }}>
                    {formData.cities?.length || 0} linked
                  </span>
                </div>
                <div style={cardBodyStyle}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '42px', padding: '10px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '9px', marginBottom: '12px', alignItems: 'center' }}>
                    {(!formData.cities || formData.cities.length === 0) ? (
                      <span style={{ color: '#94A3B8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                        No cities tagged yet.
                      </span>
                    ) : (
                      formData.cities.map((city, idx) => (
                        <span
                          key={idx}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: '#EEF2FF',
                            color: '#3730A3',
                            border: '1px solid #C7D2FE',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            fontWeight: '600'
                          }}
                        >
                          {city.name}
                          <button
                            type="button"
                            onClick={() => handleToggleCityTag(city.name)}
                            style={{ background: 'none', border: 'none', color: '#4F46E5', cursor: 'pointer', padding: 0, fontSize: '0.95rem', lineHeight: 1, fontWeight: 'bold' }}
                            title={`Remove ${city.name}`}
                          >
                            &times;
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  <select
                    className="form-control"
                    style={{ fontSize: '0.84rem', marginBottom: '8px' }}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleToggleCityTag(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">-- Choose city from database --</option>
                    {allDestinationsMap.map((d, i) => {
                      const isTagged = (formData.cities || []).some((c) => (c.name || '').toLowerCase() === (d.name || '').toLowerCase());
                      return (
                        <option key={i} value={d.name}>
                          {isTagged ? '✓ ' : '+ '} {d.name}
                        </option>
                      );
                    })}
                  </select>

                  <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add custom city..."
                      style={{ fontSize: '0.84rem' }}
                      value={customCityInput}
                      onChange={(e) => setCustomCityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomCity();
                        }
                      }}
                    />
                    <button type="button" className="btn btn-sm btn-outline" onClick={handleAddCustomCity}>
                      Add
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {allDestinationsMap.slice(0, 12).map((d, idx) => {
                      const isTagged = (formData.cities || []).some((c) => (c.name || '').toLowerCase() === (d.name || '').toLowerCase());
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleToggleCityTag(d.name)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.73rem',
                            fontWeight: '600',
                            border: isTagged ? '1px solid #0D9488' : '1px solid #CBD5E1',
                            background: isTagged ? '#0D9488' : '#FFFFFF',
                            color: isTagged ? '#FFFFFF' : '#334155',
                            cursor: 'pointer'
                          }}
                        >
                          {isTagged ? '✓ ' : '+ '} {d.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </AdminLayout>
  );
};

export default AdminTourForm;

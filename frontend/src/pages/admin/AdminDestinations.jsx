import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import AdminImageUpload from '../../components/AdminImageUpload';
import { fetchAdminDestinations, createDestination, updateDestination, deleteDestination } from '../../services/api';
import { getImageUrl } from '../../utils/imageHelper';

const PRESET_DESTINATIONS = [
  // 1. Inde du Nord
  { name: 'Rajasthan', region: 'inde-du-nord', image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg', tagline: 'Terre des Maharajas et désert du Thar' },
  { name: 'Jodhpur', region: 'inde-du-nord', image: '/uploads/destinations/dest-jodhpur_20261220_8b9f63.jpg', tagline: 'La Cité Bleue et la forteresse de Mehrangarh' },
  { name: 'Jaipur', region: 'inde-du-nord', image: '/uploads/general/jaipur-travel_20261220_3af9b3.jpg', tagline: 'La Cité Rose et les palais d\'Ambre' },
  { name: 'Udaipur', region: 'inde-du-nord', image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg', tagline: 'La Cité des Lacs et la Venise de l\'Orient' },
  { name: 'Jaisalmer', region: 'inde-du-nord', image: '/uploads/general/voyage-jaisalmer_20261220_791377.jpg', tagline: 'La Cité Dorée aux portes du désert' },
  { name: 'Pushkar', region: 'inde-du-nord', image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg', tagline: 'Le lac sacré et la foire aux chameaux' },
  { name: 'Bikaner', region: 'inde-du-nord', image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg', tagline: 'Forteresse de Junagarh et havelis sculptées' },
  { name: 'Delhi', region: 'inde-du-nord', image: '/uploads/destinations/dest-tajmahal_20261220_437b1e.jpg', tagline: 'Capitale historique et cœur culturel' },
  { name: 'Agra', region: 'inde-du-nord', image: '/uploads/destinations/dest-tajmahal_20261220_437b1e.jpg', tagline: 'Le Taj Mahal et le Fort Rouge impérial' },
  { name: 'Varanasi', region: 'inde-du-nord', image: '/uploads/destinations/dest-varanasi_20261220_961c81.jpg', tagline: 'Ville sainte sur les rives du Gange' },
  { name: 'Amritsar', region: 'inde-du-nord', image: '/uploads/destinations/dest-jodhpur_20261220_8b9f63.jpg', tagline: 'Le Temple d\'Or et la spiritualité Sikh' },
  { name: 'Himachal Pradesh', region: 'inde-du-nord', image: '/uploads/destinations/dest-himachal_20261220_3bfa19.jpg', tagline: 'Montagnes sacrées, vallées verdoyantes et sérénité' },
  { name: 'Dharamsala', region: 'inde-du-nord', image: '/uploads/destinations/dest-himachal_20261220_3bfa19.jpg', tagline: 'Résidence du Dalaï-Lama au pied de l\'Himalaya' },
  { name: 'Rishikesh', region: 'inde-du-nord', image: '/uploads/gallery/image-12_20261220_dc5d10.jpg', tagline: 'Capitale mondiale du Yoga et du Gange' },
  { name: 'Ladakh', region: 'inde-du-nord', image: '/uploads/destinations/dest-ladakh_20261220_76cf26.jpg', tagline: 'Monastères perchés et cols d\'altitude' },

  // 2. Inde du Sud
  { name: 'Kerala', region: 'inde-du-sud', image: '/uploads/destinations/dest-kerala_20261220_4dddbe.jpg', tagline: 'Lagunes des Backwaters et collines de thé' },
  { name: 'Chennai', region: 'inde-du-sud', image: '/uploads/destinations/dest-karnataka_20261220_e67814.jpg', tagline: 'Porte d\'entrée du Tamil Nadu et héritage dravidien' },
  { name: 'Tamil Nadu', region: 'inde-du-sud', image: '/uploads/destinations/dest-karnataka_20261220_e67814.jpg', tagline: 'Temples dravidiens et Pondichéry' },
  { name: 'Karnataka', region: 'inde-du-sud', image: '/uploads/gallery/image-6_20261220_b10bcb.jpg', tagline: 'Ruines de Hampi et Palais de Mysore' },
  { name: 'Goa', region: 'inde-du-sud', image: '/uploads/destinations/dest-goa_20261220_47eb26.jpg', tagline: 'Plages sous les cocotiers et églises portugaises' },
  { name: 'Bombay', region: 'inde-du-sud', image: '/uploads/gallery/image-8_20261220_e7bb77.jpg', tagline: 'Mégalopole vibrante et joyaux coloniaux' },
  { name: 'Madras', region: 'inde-du-sud', image: '/uploads/destinations/dest-karnataka_20261220_e67814.jpg', tagline: 'Plages dorées et culture du Sud' },
  { name: 'Orissa', region: 'inde-du-sud', image: '/uploads/destinations/dest-orissa_20261220_2ec6fc.jpg', tagline: 'Temple du Soleil de Konark et sanctuaires' },

  // 3. Inde de l'Est & de l'Ouest
  { name: 'Gujarat', region: 'inde-de-louest', image: '/uploads/destinations/dest-gujarat_20261220_4ccea5.png', tagline: 'Désert de sel de Kutch et lions d\'Asie' },
  { name: 'Madhya Pradesh', region: 'inde-de-louest', image: '/uploads/destinations/dest-varanasi_20261220_961c81.jpg', tagline: 'Temples érotiques de Khajuraho et parcs à tigres' },
  { name: 'Darjeeling & Sikkim', region: 'inde-de-louest', image: '/uploads/general/slide8-300x176_20261220_84f7f9.jpg', tagline: 'Plantations de thé et vue sur le Kanchenjunga' },

  // 4. Népal
  { name: 'Népal', region: 'nepal', image: '/uploads/destinations/dest-nepal_20261220_becf9c.jpg', tagline: 'Cités médiévales et sommets de l\'Himalaya' },
  { name: 'Kathmandu', region: 'nepal', image: '/uploads/destinations/dest-nepal_20261220_becf9c.jpg', tagline: 'Cités médiévales et stupas sacrées' },
  { name: 'Pokhara', region: 'nepal', image: '/uploads/destinations/dest-nepal_20261220_becf9c.jpg', tagline: 'Lacs tranquilles au pied des Annapurnas' },
  { name: 'Chitwan', region: 'nepal', image: '/uploads/general/slide8-300x176_20261220_84f7f9.jpg', tagline: 'Jungle et safaris rhinocéros' },

  // 5. Bhoutan
  { name: 'Punakha', region: 'bhoutan', image: '/uploads/general/voyage-jaisalmer_20261220_791377.jpg', tagline: 'Majestueux Dzong de Punakha' },
  { name: 'Paro', region: 'bhoutan', image: '/uploads/gallery/image-9_20261220_7ff891.jpg', tagline: 'Le monastère du Nid du Tigre' },
  { name: 'Thimphu', region: 'bhoutan', image: '/uploads/general/jaipur-travel_20261220_3af9b3.jpg', tagline: 'Capitale préservée et forteresses Dzong' }
];

const REGION_TABS = [
  { key: 'all', label: 'All Regions', icon: 'fas fa-globe-asia' },
  { key: 'inde-du-nord', label: 'Inde du Nord', icon: 'fas fa-gopuram' },
  { key: 'inde-du-sud', label: 'Inde du Sud', icon: 'fas fa-tree' },
  { key: 'inde-de-louest', label: "Inde de l'Est & de l'Ouest", icon: 'fas fa-compass' },
  { key: 'nepal', label: 'Népal', icon: 'fas fa-mountain' },
  { key: 'bhoutan', label: 'Bhoutan', icon: 'fas fa-place-of-worship' }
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

const AdminDestinations = () => {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingDest, setEditingDest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSlugTouched, setIsSlugTouched] = useState(false);

  const initialForm = {
    name: '',
    slug: '',
    region: 'inde-du-nord',
    tagline: '',
    shortDescription: '',
    fullDescription: '',
    bestTimeToVisit: "From October to April",
    image: '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg',
    highlights: ['Must-see highlight', 'Local culture & heritage', 'Dedicated private guide'],
    seoTitle: '',
    seoKeywords: '',
    seoDescription: '',
    featured: false,
    published: true
  };

  const [formData, setFormData] = useState(initialForm);

  const loadDestinations = () => {
    setLoading(true);
    fetchAdminDestinations()
      .then((res) => {
        setDestinations(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDestinations();
  }, []);

  const handleOpenCreate = () => {
    setEditingDest(null);
    setIsSlugTouched(false);
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dest) => {
    setEditingDest(dest);
    setIsSlugTouched(true);
    setFormData({
      ...initialForm,
      ...dest,
      seoTitle: dest.seoTitle || `${dest.name} — Voyage & Circuit Sur Mesure | Jodhpur Voyage`,
      seoKeywords: dest.seoKeywords || `${(dest.name || '').toLowerCase()}, voyage ${(dest.name || '').toLowerCase()}, circuit inde`,
      seoDescription: dest.seoDescription || dest.shortDescription || `${dest.name} - découvrez nos offres et circuits sur mesure avec chauffeur privé.`,
      highlights: dest.highlights && dest.highlights.length > 0 ? dest.highlights : initialForm.highlights
    });
    setIsModalOpen(true);
  };

  const handleNameChange = (e) => {
    const newName = e.target.value;
    if (!editingDest && !isSlugTouched) {
      setFormData(prev => ({
        ...prev,
        name: newName,
        slug: slugify(newName)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        name: newName
      }));
    }
  };

  const handleApplyPreset = (preset) => {
    setFormData({
      ...formData,
      name: preset.name,
      slug: preset.slug || slugify(preset.name),
      region: preset.region,
      image: preset.image,
      tagline: preset.tagline,
      shortDescription: formData.shortDescription || `Explore ${preset.name} with our private chauffeurs and expert travel advisors.`
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this destination?')) return;
    try {
      await deleteDestination(id);
      loadDestinations();
    } catch (err) {
      alert('Error deleting destination.');
    }
  };

  const handleTogglePublish = async (dest) => {
    try {
      await updateDestination(dest._id, { published: !dest.published });
      loadDestinations();
    } catch (err) {
      alert('Error updating status.');
    }
  };

  const handleToggleFeatured = async (dest) => {
    try {
      await updateDestination(dest._id, { featured: !dest.featured });
      loadDestinations();
    } catch (err) {
      alert('Error updating status.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const finalSlug = (formData.slug || slugify(formData.name || '')).toLowerCase().trim().replace(/^-+|-+$/g, '');
      const payload = {
        ...formData,
        slug: finalSlug
      };
      if (editingDest) {
        await updateDestination(editingDest._id, payload);
      } else {
        await createDestination(payload);
      }
      setIsModalOpen(false);
      loadDestinations();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving destination.');
    } finally {
      setSaving(false);
    }
  };

  const filteredDestinations = destinations.filter((dest) => {
    const reg = (dest.region || '').toLowerCase();
    const matchesRegion =
      activeTab === 'all' ||
      reg === activeTab ||
      (activeTab === 'inde-du-nord' && (reg === 'inde-du-nord' || reg === 'rajasthan' || reg === 'ladakh' || reg === 'nord')) ||
      (activeTab === 'inde-du-sud' && (reg === 'inde-du-sud' || reg === 'sud' || reg === 'kerala' || reg === 'karnataka' || reg === 'goa' || reg === 'orissa')) ||
      (activeTab === 'inde-de-louest' && (reg === 'inde-de-louest' || reg === 'inde-du-ouest' || reg === 'ouest' || reg === 'gujarat' || reg === 'centre-est' || reg.includes('est') || reg.includes('ouest'))) ||
      (activeTab === 'nepal' && (reg === 'nepal' || reg.includes('nepal'))) ||
      (activeTab === 'bhoutan' && (reg === 'bhoutan' || reg.includes('bhoutan')));

    const matchesSearch =
      !searchTerm ||
      dest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (dest.tagline && dest.tagline.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (dest.region && dest.region.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesRegion && matchesSearch;
  });

  const getRegionBadge = (region) => {
    const r = (region || '').toLowerCase();
    if (r === 'inde-du-nord' || r === 'rajasthan' || r === 'ladakh' || r === 'nord') {
      return <span className="admin-status-badge status-en-attente"><i className="fas fa-gopuram"></i> Inde du Nord</span>;
    }
    if (r === 'inde-du-sud' || r === 'sud' || r === 'kerala' || r === 'karnataka' || r === 'goa' || r === 'orissa') {
      return <span className="admin-status-badge status-confirme"><i className="fas fa-tree"></i> Inde du Sud</span>;
    }
    if (r === 'inde-de-louest' || r === 'inde-du-ouest' || r === 'ouest' || r === 'gujarat' || r === 'centre-est' || r.includes('est') || r.includes('ouest')) {
      return <span className="admin-status-badge" style={{ background: '#ECFDF5', color: '#065F46' }}><i className="fas fa-compass"></i> Inde de l'Est & de l'Ouest</span>;
    }
    if (r === 'nepal' || r.includes('nepal')) {
      return <span className="admin-status-badge" style={{ background: '#E0E7FF', color: '#3730A3' }}><i className="fas fa-mountain"></i> Népal</span>;
    }
    if (r === 'bhoutan' || r.includes('bhoutan')) {
      return <span className="admin-status-badge" style={{ background: '#FEF3C7', color: '#92400E' }}><i className="fas fa-place-of-worship"></i> Bhoutan</span>;
    }
    return <span className="admin-status-badge">{region}</span>;
  };

  return (
    <AdminLayout 
      title="Destinations & Mega-Menu Columns" 
      subtitle="Organize destinations displayed in the 5 navigation mega-menu columns and destination landing pages."
    >
      {/* Top action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div className="admin-filter-bar" style={{ margin: 0 }}>
          {REGION_TABS.map((tab) => (
            <button 
              key={tab.key}
              className={`admin-filter-chip ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <i className={tab.icon}></i>
              <span>{tab.label}</span>
              {activeTab === tab.key && (
                <span className="admin-filter-count">{filteredDestinations.length}</span>
              )}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '240px' }}>
            <i className="fas fa-search" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)' }}></i>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Search destination..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '34px', fontSize: '0.88rem', height: '38px', borderRadius: '8px' }}
            />
          </div>

          <button className="btn btn-primary" onClick={handleOpenCreate}>
            <i className="fas fa-plus"></i> Add Destination
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px' }}>
          <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2.5rem', color: 'var(--admin-primary)' }}></i>
          <p style={{ marginTop: '16px', color: 'var(--admin-text-muted)' }}>Loading destinations...</p>
        </div>
      ) : filteredDestinations.length === 0 ? (
        <div className="admin-table-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <i className="fas fa-map-marked-alt" style={{ fontSize: '3rem', color: '#CBD5E1', marginBottom: '16px', display: 'block' }}></i>
          <h3 style={{ color: 'var(--admin-text-main)', margin: '0 0 8px' }}>No destinations found</h3>
          <p style={{ color: 'var(--admin-text-muted)', margin: '0 0 16px' }}>Add your destinations to populate the mega-menu navigation.</p>
          <button className="btn btn-primary btn-sm" onClick={handleOpenCreate}>
            <i className="fas fa-plus"></i> New Destination
          </button>
        </div>
      ) : (
        <div className="admin-table-card">
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Destination</th>
                  <th>Mega-Menu Column</th>
                  <th>Best Season</th>
                  <th>Featured (Highlight)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDestinations.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <img 
                          src={getImageUrl(d.image || '/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg')} 
                          onError={(e) => { e.currentTarget.src = getImageUrl('/uploads/destinations/dest-rajasthan_20261220_05afe0.jpg'); }}
                          alt={d.name} 
                          style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #E2E8F0' }} 
                        />
                        <div>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--admin-text-main)' }}>{d.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                            {d.tagline || d.shortDescription?.substring(0, 45) + '...'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {getRegionBadge(d.region)}
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{d.bestTimeToVisit || "From October to April"}</td>
                    <td>
                      <button 
                        className={`admin-status-badge ${d.featured ? 'status-confirme' : 'status-annule'}`}
                        style={{ cursor: 'pointer', border: 'none' }}
                        onClick={() => handleToggleFeatured(d)}
                        title="Click to toggle featured card in mega-menu"
                      >
                        <i className={`fas ${d.featured ? 'fa-star' : 'fa-star-half-alt'}`}></i> {d.featured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td>
                      <button 
                        className={`admin-status-badge ${d.published !== false ? 'status-confirme' : 'status-annule'}`}
                        style={{ cursor: 'pointer', border: 'none' }}
                        onClick={() => handleTogglePublish(d)}
                        title="Click to toggle visibility"
                      >
                        <i className={`fas ${d.published !== false ? 'fa-check' : 'fa-eye-slash'}`}></i> {d.published !== false ? 'Online' : 'Hidden'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-sm btn-outline" onClick={() => handleOpenEdit(d)} title="Edit">
                          <i className="fas fa-edit"></i>
                        </button>
                        <button className="btn btn-sm" style={{ background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA' }} onClick={() => handleDelete(d._id)} title="Delete">
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}      {/* Modal Add / Edit Destination */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '780px' }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%', margin: 0, overflow: 'hidden' }}>
              <div className="modal-header">
                <h3 className="modal-title">
                  <i className="fas fa-map-marked-alt" style={{ color: 'var(--admin-primary)' }}></i>
                  <span>{editingDest ? `Edit: ${editingDest.name}` : 'Add New Destination'}</span>
                </h3>
                <button type="button" className="modal-close" onClick={() => setIsModalOpen(false)} title="Close dialog">
                  <i className="fas fa-times"></i>
                </button>
              </div>
              
              <div className="modal-body">
                {/* Quick City / Destination Preset Selector */}
                <div style={{ marginBottom: '16px', padding: '14px', background: '#F0F7F7', borderRadius: '10px', border: '1px solid #C4E3E5' }}>
                  <label className="form-label" style={{ fontWeight: '700', color: 'var(--admin-primary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                    <i className="fas fa-city"></i> Select City / Destination Preset
                    <span style={{ fontSize: '0.78rem', fontWeight: 'normal', color: '#64748B' }}>(Auto-fills city name, region, tagline & photo)</span>
                  </label>
                  
                  <select
                    className="form-control"
                    style={{ fontWeight: '600', marginBottom: '8px' }}
                    value=""
                    onChange={(e) => {
                      const selectedName = e.target.value;
                      const foundPreset = PRESET_DESTINATIONS.find(p => p.name.toLowerCase() === selectedName.toLowerCase());
                      if (foundPreset) {
                        handleApplyPreset(foundPreset);
                      }
                    }}
                  >
                    <option value="">-- Choose City / Destination from preset list --</option>
                    {PRESET_DESTINATIONS.map((preset, idx) => (
                      <option key={idx} value={preset.name}>
                        📍 {preset.name} ({preset.region.toUpperCase()})
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#475569' }}>Quick Pick:</span>
                    {PRESET_DESTINATIONS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="btn btn-sm btn-outline"
                        style={{ fontSize: '0.72rem', padding: '2px 8px', background: '#fff', borderRadius: '12px', border: '1px solid #CBD5E1' }}
                        onClick={() => handleApplyPreset(preset)}
                      >
                        + {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600' }}>Destination / City Name *</label>
                    <input 
                      type="text" 
                      required 
                      className="form-control" 
                      placeholder="e.g. Rajasthan, Pokhara, Jodhpur..." 
                      value={formData.name} 
                      onChange={handleNameChange} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600' }}>Mega-Menu Column (Region) *</label>
                    <select 
                      className="form-control" 
                      value={formData.region} 
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    >
                      <option value="inde-du-nord">1. Inde du Nord (Agra, Amritsar, Bénarès, Delhi, Himachal, Ladakh, Rajasthan...)</option>
                      <option value="inde-du-sud">2. Inde du Sud (Chennai, Goa, Karnataka, Kerala, Tamil Nadu, Bombay, Madras...)</option>
                      <option value="inde-de-louest">3. Inde de l'Est & de l'Ouest (Gujarat, Madhya Pradesh, Darjeeling & Sikkim...)</option>
                      <option value="nepal">4. Népal</option>
                      <option value="bhoutan">5. Bhoutan (Punakha, Paro, Thimphu...)</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" style={{ fontWeight: '600', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <i className="fas fa-link" style={{ color: 'var(--admin-primary)' }}></i>
                      Destination Slug (URL Key) *
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ 
                        fontSize: '0.75rem', 
                        padding: '2px 8px', 
                        background: '#F1F5F9', 
                        border: '1px solid #CBD5E1', 
                        color: '#475569', 
                        borderRadius: '4px',
                        cursor: 'pointer' 
                      }}
                      onClick={() => {
                        setIsSlugTouched(true);
                        setFormData(prev => ({ ...prev, slug: slugify(prev.name) }));
                      }}
                      title="Generate slug automatically from Destination Name"
                    >
                      <i className="fas fa-magic" style={{ marginRight: '4px', color: 'var(--admin-primary)' }}></i>
                      Auto-generate from Name
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ 
                      background: '#F8FAFC', 
                      border: '1.5px solid #CBD5E1', 
                      borderRight: 'none', 
                      padding: '8px 12px', 
                      borderTopLeftRadius: '6px', 
                      borderBottomLeftRadius: '6px', 
                      color: '#64748B', 
                      fontSize: '0.88rem',
                      fontFamily: 'monospace',
                      userSelect: 'none'
                    }}>
                      /category/
                    </span>
                    <input 
                      type="text" 
                      required 
                      className="form-control" 
                      placeholder="rajasthan" 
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <small style={{ color: '#64748B', fontSize: '0.78rem' }}>
                      Page URL: <strong style={{ color: 'var(--admin-primary)', fontFamily: 'monospace' }}>/category/{formData.slug || 'destination-slug'}</strong>
                    </small>
                    {editingDest && (
                      <small style={{ color: '#F59E0B', fontSize: '0.75rem', fontStyle: 'italic' }}>
                        <i className="fas fa-exclamation-triangle"></i> Changing slug will update public URL
                      </small>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600' }}>Tagline / Catchphrase</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. Royal Fortresses and Thar Desert" 
                      value={formData.tagline} 
                      onChange={(e) => setFormData({ ...formData, tagline: e.target.value })} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600' }}>Best Time to Visit</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. From October to end of March" 
                      value={formData.bestTimeToVisit} 
                      onChange={(e) => setFormData({ ...formData, bestTimeToVisit: e.target.value })} 
                    />
                  </div>
                </div>

                <AdminImageUpload
                  label="Destination Photo / Banner (Local Upload / Cloudinary)"
                  value={formData.image}
                  onChange={(url) => setFormData({ ...formData, image: url })}
                  placeholder="https://... or click 'Upload from Device'"
                />

                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <label className="form-label" style={{ fontWeight: '600' }}>Short Overview (Cards & Mega-Menu) *</label>
                  <textarea 
                    rows="2" 
                    required 
                    className="form-control" 
                    placeholder="Brief description of the destination..." 
                    value={formData.shortDescription} 
                    onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                  ></textarea>
                </div>

                <div className="form-group" style={{ marginBottom: '18px' }}>
                  <label className="form-label" style={{ fontWeight: '600' }}>Detailed Travel Guide & Culture</label>
                  <textarea 
                    rows="4" 
                    className="form-control" 
                    placeholder="Comprehensive content for the dedicated destination page..." 
                    value={formData.fullDescription} 
                    onChange={(e) => setFormData({ ...formData, fullDescription: e.target.value })}
                  ></textarea>
                </div>

                {/* SEO Meta Tag Settings */}
                <div style={{ background: '#F0F9FF', padding: '16px', borderRadius: '10px', marginBottom: '20px', border: '1px solid #BAE6FD' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <i className="fas fa-search" style={{ color: '#0284C7', fontSize: '1.1rem' }}></i>
                    <strong style={{ color: '#0369A1', fontSize: '0.95rem' }}>SEO Settings (Meta Title, Keywords & Description)</strong>
                  </div>

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Title (Title Tag)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. Voyage Rajasthan sur mesure | Circuits & Hôtels | Jodhpur Voyage" 
                      value={formData.seoTitle || ''} 
                      onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })} 
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Keywords (Comma separated)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. rajasthan voyage, circuit rajasthan, jodhpur voyage" 
                      value={formData.seoKeywords || ''} 
                      onChange={(e) => setFormData({ ...formData, seoKeywords: e.target.value })} 
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '0' }}>
                    <label className="form-label" style={{ fontWeight: '600', fontSize: '0.85rem' }}>SEO Meta Description</label>
                    <textarea 
                      rows="2" 
                      className="form-control" 
                      placeholder="e.g. Partez à la découverte du Rajasthan avec chauffeur privé et hébergements de charme." 
                      value={formData.seoDescription || ''} 
                      onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })} 
                    ></textarea>
                  </div>
                </div>

                {/* Options Checkboxes */}
                <div style={{ display: 'flex', gap: '24px', padding: '12px 16px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0', marginBottom: 0 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '600' }}>
                    <input 
                      type="checkbox" 
                      checked={formData.featured} 
                      onChange={(e) => setFormData({ ...formData, featured: e.target.checked })} 
                    />
                    <span>⭐ Highlighted Card in Mega-Menu</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '600' }}>
                    <input 
                      type="checkbox" 
                      checked={formData.published} 
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })} 
                    />
                    <span>✅ Online (Visible on website)</span>
                  </label>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><i className="fas fa-spinner fa-spin"></i> Saving...</> : <><i className="fas fa-save"></i> Save Destination</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDestinations;

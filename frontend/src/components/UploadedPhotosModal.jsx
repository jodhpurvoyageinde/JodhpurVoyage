import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchUploadedImages, deleteUploadedImage } from '../services/api';

const PAGE_SIZE = 16; // 4x4 grid

const formatBytes = (bytes) => {
  if (!bytes || typeof bytes !== 'number') return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const UploadedPhotosModal = ({
  isOpen,
  onClose,
  onSelect,
  onDeleted,
  selectedUrls = [],
  multiple = false
}) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deletingKey, setDeletingKey] = useState(null);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  const loadImages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchUploadedImages();
      const list = res.data?.images || [];
      setImages(list);
      setPage(1);
    } catch (err) {
      console.error('Error loading uploaded images:', err);
      setError(err.response?.data?.message || 'Failed to load uploaded photos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      loadImages();
    }
  }, [isOpen, loadImages]);

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return images;
    return images.filter(
      (img) =>
        (img.filename || '').toLowerCase().includes(q) ||
        (img.url || '').toLowerCase().includes(q)
    );
  }, [images, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  if (!isOpen) return null;

  const totalPages = Math.max(1, Math.ceil(filteredImages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleImages = filteredImages.slice(startIdx, startIdx + PAGE_SIZE);

  const handleDelete = async (e, img) => {
    e.stopPropagation();
    if (!window.confirm('Remove this image permanently from the uploads folder?')) return;

    const key = img.public_id || img.filename || img.url;
    setDeletingKey(key);
    try {
      await deleteUploadedImage({
        filename: img.filename,
        public_id: img.public_id,
        provider: img.provider
      });
      setImages((prev) => prev.filter((item) => (item.public_id || item.filename || item.url) !== key));
      if (onDeleted) onDeleted(img.url);
    } catch (err) {
      console.error('Error deleting image:', err);
      alert(err.response?.data?.message || 'Failed to delete image from folder.');
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        zIndex: 100000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <style>{`
        .jv-photo-card {
          transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
        }
        .jv-photo-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 24px rgba(15, 23, 42, 0.16) !important;
        }
        .jv-photo-card img {
          transition: transform 0.35s ease;
        }
        .jv-photo-card:hover img {
          transform: scale(1.06);
        }
        .jv-photo-card .jv-photo-overlay {
          opacity: 0;
          transition: opacity 0.2s ease;
        }
        .jv-photo-card:hover .jv-photo-overlay {
          opacity: 1;
        }
        .jv-photo-delete-btn {
          transition: transform 0.18s ease, background-color 0.18s ease;
        }
        .jv-photo-delete-btn:hover {
          transform: scale(1.12);
          background: #DC2626 !important;
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '900px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 28px 60px rgba(15, 23, 42, 0.38)'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'rgba(197, 155, 39, 0.16)',
                border: '1px solid rgba(197, 155, 39, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FBBF24',
                fontSize: '1rem'
              }}
            >
              <i className="fas fa-images"></i>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.01em' }}>
                  Uploaded Media Library
                </h4>
                <span
                  style={{
                    background: 'rgba(13, 148, 136, 0.25)',
                    border: '1px solid rgba(45, 212, 191, 0.35)',
                    color: '#5EEAD4',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 9px',
                    borderRadius: '999px'
                  }}
                >
                  {filteredImages.length} {filteredImages.length === 1 ? 'photo' : 'photos'}
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#94A3B8' }}>
                Select a photo to insert, or click <strong style={{ color: '#FCA5A5' }}>×</strong> to remove it from the folder
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={loadImages}
              disabled={loading}
              title="Refresh media list"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                color: '#F8FAFC',
                borderRadius: '8px',
                padding: '7px 12px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#CBD5E1',
                fontSize: '1.25rem',
                lineHeight: 1,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Close"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Search & Info Bar */}
        <div
          style={{
            padding: '10px 22px',
            background: '#F8FAFC',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ position: 'relative', flex: '1', minWidth: '220px', maxWidth: '340px' }}>
            <i
              className="fas fa-search"
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                fontSize: '0.8rem',
                pointerEvents: 'none'
              }}
            ></i>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by filename..."
              style={{
                width: '100%',
                padding: '7px 30px 7px 32px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                fontSize: '0.82rem',
                color: '#0F172A',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  padding: '0 2px'
                }}
              >
                &times;
              </button>
            )}
          </div>

          {multiple && selectedUrls.length > 0 && (
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#0F766E',
                background: '#CCFBF1',
                padding: '4px 10px',
                borderRadius: '999px'
              }}
            >
              <i className="fas fa-check-circle" style={{ marginRight: '5px' }}></i>
              {selectedUrls.length} selected in slider
            </span>
          )}
        </div>

        {/* Body: 4x4 Grid */}
        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1, background: '#F1F5F9' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
              <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2.2rem', color: '#0D9488', marginBottom: '12px', display: 'block' }}></i>
              <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Loading uploaded photos...</span>
            </div>
          ) : error ? (
            <div style={{ padding: '16px', background: '#FEE2E2', color: '#B91C1C', borderRadius: '10px', fontSize: '0.88rem', border: '1px solid #FECACA' }}>
              <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>
              {error}
            </div>
          ) : filteredImages.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B', background: '#FFFFFF', border: '1px dashed #CBD5E1', borderRadius: '12px' }}>
              <i className="far fa-images" style={{ fontSize: '2.6rem', color: '#94A3B8', marginBottom: '10px', display: 'block' }}></i>
              <div style={{ fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {searchQuery ? 'No matching photos found' : 'No uploaded photos found'}
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                {searchQuery ? 'Try a different filename or clear the search.' : 'Upload an image to see it here.'}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '14px'
              }}
            >
              {visibleImages.map((img) => {
                const key = img.public_id || img.filename || img.url;
                const isSelected = selectedUrls.includes(img.url);
                const isDeleting = deletingKey === key;

                return (
                  <div
                    key={key}
                    className="jv-photo-card"
                    onClick={() => {
                      if (isDeleting) return;
                      if (onSelect) onSelect(img.url);
                      if (!multiple) onClose();
                    }}
                    title={img.filename || img.url}
                    style={{
                      position: 'relative',
                      aspectRatio: '4 / 3',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: isSelected ? '2.5px solid #0D9488' : '1px solid #E2E8F0',
                      background: '#0F172A',
                      cursor: isDeleting ? 'wait' : 'pointer',
                      boxShadow: isSelected
                        ? '0 0 0 3px rgba(13, 148, 136, 0.25), 0 6px 14px rgba(15, 23, 42, 0.12)'
                        : '0 2px 8px rgba(15, 23, 42, 0.08)',
                      opacity: isDeleting ? 0.45 : 1
                    }}
                  >
                    <img
                      src={img.url}
                      alt={img.filename || 'Uploaded'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={(e) => {
                        e.currentTarget.src = '/images/dest-rajasthan.jpg';
                      }}
                    />

                    {/* Top-right cross button to remove image from folder */}
                    <button
                      type="button"
                      className="jv-photo-delete-btn"
                      onClick={(e) => handleDelete(e, img)}
                      disabled={isDeleting}
                      title="Remove image from folder"
                      style={{
                        position: 'absolute',
                        top: '7px',
                        right: '7px',
                        width: '25px',
                        height: '25px',
                        borderRadius: '50%',
                        border: '2px solid #FFFFFF',
                        background: '#EF4444',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.9rem',
                        fontWeight: 'bold',
                        lineHeight: 1,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                        zIndex: 3,
                        padding: 0
                      }}
                    >
                      {isDeleting ? <i className="fas fa-spinner fa-spin" style={{ fontSize: '0.65rem' }}></i> : '×'}
                    </button>

                    {/* Selected badge */}
                    {isSelected && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '7px',
                          left: '7px',
                          background: '#0D9488',
                          color: '#FFFFFF',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '999px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          zIndex: 2
                        }}
                      >
                        <i className="fas fa-check" style={{ fontSize: '0.62rem' }}></i> Selected
                      </span>
                    )}

                    {/* Hover gradient info bar */}
                    <div
                      className="jv-photo-overlay"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        padding: '22px 9px 7px',
                        background: 'linear-gradient(to top, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.45) 60%, transparent 100%)',
                        color: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px',
                        pointerEvents: 'none',
                        zIndex: 2
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color: '#F8FAFC'
                        }}
                      >
                        {img.filename || 'photo'}
                      </span>
                      {img.size ? (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            color: '#CBD5E1',
                            flexShrink: 0,
                            background: 'rgba(255,255,255,0.14)',
                            padding: '1px 5px',
                            borderRadius: '4px'
                          }}
                        >
                          {formatBytes(img.size)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with 4x4 pagination */}
        <div
          style={{
            padding: '13px 22px',
            background: '#FFFFFF',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 500 }}>
            {filteredImages.length > 0
              ? `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredImages.length)} of ${filteredImages.length}`
              : '0 photos'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {totalPages > 1 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginRight: '6px' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{ opacity: safePage <= 1 ? 0.45 : 1, cursor: safePage <= 1 ? 'not-allowed' : 'pointer' }}
                >
                  <i className="fas fa-chevron-left" style={{ fontSize: '0.72rem', marginRight: '4px' }}></i>
                  Prev
                </button>
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#1E293B',
                    padding: '4px 10px',
                    background: '#F1F5F9',
                    borderRadius: '6px'
                  }}
                >
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  style={{ opacity: safePage >= totalPages ? 0.45 : 1, cursor: safePage >= totalPages ? 'not-allowed' : 'pointer' }}
                >
                  Next
                  <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', marginLeft: '4px' }}></i>
                </button>
              </div>
            )}
            <button type="button" className="btn btn-sm btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadedPhotosModal;

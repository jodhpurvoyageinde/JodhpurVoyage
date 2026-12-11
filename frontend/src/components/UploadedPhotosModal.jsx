import React, { useState, useEffect, useCallback } from 'react';
import { fetchUploadedImages, deleteUploadedImage } from '../services/api';

const PAGE_SIZE = 16; // 4x4 grid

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
      loadImages();
    }
  }, [isOpen, loadImages]);

  if (!isOpen) return null;

  const totalPages = Math.max(1, Math.ceil(images.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleImages = images.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleDelete = async (e, img) => {
    e.stopPropagation();
    if (!window.confirm('Remove this image from the uploads folder?')) return;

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
        background: 'rgba(15, 23, 42, 0.65)',
        zIndex: 100000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '820px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.28)'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 20px',
            background: '#1E293B',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <i className="fas fa-th" style={{ color: '#C59B27', fontSize: '1.05rem' }}></i>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>
              All Uploaded Photos ({images.length})
            </h4>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={loadImages}
              disabled={loading}
              title="Refresh"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#FFFFFF',
                borderRadius: '6px',
                padding: '5px 10px',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                fontSize: '1.4rem',
                lineHeight: 1,
                cursor: 'pointer',
                padding: '0 4px'
              }}
              title="Close"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Body: 4x4 Grid */}
        <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '50px 20px', color: '#64748B' }}>
              <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#0D9488', marginBottom: '10px', display: 'block' }}></i>
              Loading uploaded photos...
            </div>
          ) : error ? (
            <div style={{ padding: '16px', background: '#FEE2E2', color: '#B91C1C', borderRadius: '8px', fontSize: '0.88rem' }}>
              {error}
            </div>
          ) : images.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px 20px', color: '#64748B', border: '1px dashed #CBD5E1', borderRadius: '10px' }}>
              <i className="far fa-images" style={{ fontSize: '2.4rem', color: '#94A3B8', marginBottom: '10px', display: 'block' }}></i>
              No uploaded photos found in the folder.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '12px'
              }}
            >
              {visibleImages.map((img) => {
                const key = img.public_id || img.filename || img.url;
                const isSelected = selectedUrls.includes(img.url);
                const isDeleting = deletingKey === key;

                return (
                  <div
                    key={key}
                    onClick={() => {
                      if (isDeleting) return;
                      if (onSelect) onSelect(img.url);
                      if (!multiple) onClose();
                    }}
                    title={img.filename || img.url}
                    style={{
                      position: 'relative',
                      aspectRatio: '4 / 3',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: isSelected ? '2px solid #0D9488' : '1px solid #CBD5E1',
                      background: '#0F172A',
                      cursor: isDeleting ? 'wait' : 'pointer',
                      boxShadow: isSelected ? '0 0 0 2px rgba(13, 148, 136, 0.25)' : '0 1px 3px rgba(0,0,0,0.08)',
                      opacity: isDeleting ? 0.5 : 1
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
                      onClick={(e) => handleDelete(e, img)}
                      disabled={isDeleting}
                      title="Remove image from folder"
                      style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '2px solid #FFFFFF',
                        background: '#EF4444',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem',
                        fontWeight: 'bold',
                        lineHeight: 1,
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                        zIndex: 2,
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
                          bottom: '6px',
                          left: '6px',
                          background: '#0D9488',
                          color: '#FFFFFF',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}
                      >
                        Selected
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with 4x4 pagination */}
        <div
          style={{
            padding: '12px 20px',
            background: '#F8FAFC',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
            Click a photo to {multiple ? 'add/remove it' : 'select it'}, or click <strong>×</strong> to remove from folder.
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {totalPages > 1 && (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </>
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

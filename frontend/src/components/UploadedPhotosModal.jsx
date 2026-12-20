import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  fetchUploadedImages,
  deleteUploadedImage,
  uploadImage,
  replaceUploadedImage,
  fetchImageUsages
} from '../services/api';
import { IMAGE_CATEGORIES, getImageUrl } from '../utils/imageHelper';

const PAGE_SIZE = 16;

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
  multiple = false,
  defaultCategory = 'all'
}) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deletingKey, setDeletingKey] = useState(null);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(defaultCategory || 'all');
  const [previewImage, setPreviewImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [replacingTarget, setReplacingTarget] = useState(null);

  const uploadInputRef = useRef(null);
  const replaceInputRef = useRef(null);

  const loadImages = useCallback(async (cat = activeCategory) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchUploadedImages({ category: cat });
      const list = res.data?.images || [];
      setImages(list);
      setPage(1);
    } catch (err) {
      console.error('Error loading uploaded images:', err);
      setError(err.response?.data?.message || 'Failed to load uploaded photos.');
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setPreviewImage(null);
      loadImages(activeCategory);
    }
  }, [isOpen, activeCategory, loadImages]);

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return images;
    return images.filter(
      (img) =>
        (img.filename || '').toLowerCase().includes(q) ||
        (img.category || '').toLowerCase().includes(q) ||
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

  const handleDirectUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const targetCat = activeCategory === 'all' ? 'general' : activeCategory;
    setUploading(true);
    setError('');
    try {
      await uploadImage(file, targetCat);
      await loadImages(activeCategory);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceClick = (e, img) => {
    e.stopPropagation();
    setReplacingTarget(img);
    replaceInputRef.current?.click();
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replacingTarget) return;
    try {
      await replaceUploadedImage(replacingTarget.relativePath || replacingTarget.url, file);
      await loadImages(activeCategory);
      if (previewImage?.url === replacingTarget.url) {
        setPreviewImage(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to replace image.');
    } finally {
      setReplacingTarget(null);
    }
  };

  const handleDelete = async (e, img) => {
    e.stopPropagation();
    const key = img.relativePath || img.url;
    setDeletingKey(key);
    try {
      // Check image usages first
      const usageRes = await fetchImageUsages(img.relativePath || img.url);
      const { inUse, usages } = usageRes.data || {};
      if (inUse) {
        const summary = usages.map((u) => `${u.source} (${u.count})`).join(', ');
        const proceed = window.confirm(
          `Warning: This image is currently in use (${summary}).\n\nDeleting it may break pages. Delete anyway?`
        );
        if (!proceed) {
          setDeletingKey(null);
          return;
        }
        await deleteUploadedImage({ relativePath: img.relativePath || img.url, force: true });
      } else {
        if (!window.confirm('Remove this unused image permanently from the uploads folder?')) {
          setDeletingKey(null);
          return;
        }
        await deleteUploadedImage({ relativePath: img.relativePath || img.url, force: false });
      }

      setImages((prev) => prev.filter((item) => (item.relativePath || item.url) !== key));
      if (previewImage?.url === img.url) setPreviewImage(null);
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
      <input type="file" ref={uploadInputRef} accept="image/*" onChange={handleDirectUpload} style={{ display: 'none' }} />
      <input type="file" ref={replaceInputRef} accept="image/*" onChange={handleReplaceFile} style={{ display: 'none' }} />

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '1080px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '700', color: '#0F172A' }}>
              Centralized Image Manager ({filteredImages.length})
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
              Browse, upload, preview, replace, or select images from /uploads/
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              disabled={uploading}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: 'var(--admin-primary, #E94E1B)',
                color: '#fff',
                fontWeight: '600',
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              {uploading ? 'Uploading...' : '+ Upload Image'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#F1F5F9',
                border: 'none',
                borderRadius: '8px',
                width: '34px',
                height: '34px',
                cursor: 'pointer',
                fontSize: '1.1rem',
                color: '#475569'
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Category Filter Tabs + Search */}
        <div style={{ padding: '12px 24px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {['all', ...IMAGE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  border: activeCategory === cat ? '1px solid var(--admin-primary, #E94E1B)' : '1px solid #CBD5E1',
                  background: activeCategory === cat ? 'var(--admin-primary, #E94E1B)' : '#FFFFFF',
                  color: activeCategory === cat ? '#FFFFFF' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  textTransform: 'capitalize'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by filename, category, or path..."
            style={{
              width: '100%',
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              fontSize: '0.88rem',
              outline: 'none'
            }}
          />
        </div>

        {/* Body: Grid + Optional Preview Sidebar */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '18px 24px' }}>
            {error && (
              <div style={{ padding: '10px 14px', background: '#FEE2E2', color: '#B91C1C', borderRadius: '8px', marginBottom: '12px', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            {loading ? (
              <div style={{ textAlign: 'center', padding: '48px', color: '#64748B' }}>Loading images...</div>
            ) : visibleImages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px', color: '#64748B' }}>No images found in this category.</div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                  gap: '14px'
                }}
              >
                {visibleImages.map((img) => {
                  const key = img.relativePath || img.url;
                  const isSelected = selectedUrls.includes(img.url) || selectedUrls.includes(img.relativePath);
                  return (
                    <div
                      key={key}
                      onClick={() => setPreviewImage(img)}
                      onDoubleClick={() => {
                        onSelect(img.url);
                        if (!multiple) onClose();
                      }}
                      style={{
                        border: isSelected ? '2px solid var(--admin-primary, #E94E1B)' : '1px solid #E2E8F0',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        background: '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: previewImage?.url === img.url ? '0 0 0 2px #3B82F6' : 'none'
                      }}
                    >
                      <div style={{ position: 'relative', height: '125px', background: '#F1F5F9', overflow: 'hidden' }}>
                        <img
                          src={getImageUrl(img.url)}
                          alt={img.filename}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            top: '6px',
                            left: '6px',
                            background: 'rgba(15, 23, 42, 0.72)',
                            color: '#fff',
                            fontSize: '0.68rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase'
                          }}
                        >
                          {img.category}
                        </span>
                      </div>

                      <div style={{ padding: '8px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div
                          title={img.filename}
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: '600',
                            color: '#1E293B',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {img.filename}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                          {img.width && img.height ? `${img.width}×${img.height} • ` : ''}
                          {img.ext ? `${img.ext.toUpperCase()} • ` : ''}
                          {formatBytes(img.size)}
                        </div>
                        <div style={{ display: 'flex', gap: '4px', marginTop: 'auto', paddingTop: '4px' }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelect(img.url);
                              if (!multiple) onClose();
                            }}
                            style={{
                              flex: 1,
                              padding: '4px 6px',
                              borderRadius: '5px',
                              border: 'none',
                              background: '#0F172A',
                              color: '#fff',
                              fontSize: '0.72rem',
                              fontWeight: '600',
                              cursor: 'pointer'
                            }}
                          >
                            Select
                          </button>
                          <button
                            type="button"
                            title="Replace image"
                            onClick={(e) => handleReplaceClick(e, img)}
                            style={{
                              padding: '4px 7px',
                              borderRadius: '5px',
                              border: '1px solid #CBD5E1',
                              background: '#fff',
                              color: '#334155',
                              fontSize: '0.72rem',
                              cursor: 'pointer'
                            }}
                          >
                            ↻
                          </button>
                          <button
                            type="button"
                            title="Delete image"
                            disabled={deletingKey === key}
                            onClick={(e) => handleDelete(e, img)}
                            style={{
                              padding: '4px 7px',
                              borderRadius: '5px',
                              border: '1px solid #FECACA',
                              background: '#FEF2F2',
                              color: '#DC2626',
                              fontSize: '0.72rem',
                              cursor: 'pointer'
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Preview Panel */}
          {previewImage && (
            <div
              style={{
                width: '280px',
                borderLeft: '1px solid #E2E8F0',
                padding: '18px',
                background: '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                overflowY: 'auto'
              }}
            >
              <div style={{ fontWeight: '700', fontSize: '0.9rem', color: '#0F172A' }}>Image Preview</div>
              <img
                src={getImageUrl(previewImage.url)}
                alt={previewImage.filename}
                style={{ width: '100%', maxHeight: '180px', objectFit: 'contain', borderRadius: '8px', background: '#E2E8F0' }}
              />
              <div style={{ fontSize: '0.78rem', color: '#334155', wordBreak: 'break-all' }}>
                <strong>Path:</strong> {previewImage.url}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                <strong>Category:</strong> {previewImage.category}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                <strong>Dimensions:</strong> {previewImage.width && previewImage.height ? `${previewImage.width} × ${previewImage.height} px` : 'N/A'}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                <strong>Size:</strong> {formatBytes(previewImage.size)} ({previewImage.ext?.toUpperCase()})
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelect(previewImage.url);
                  if (!multiple) onClose();
                }}
                style={{
                  marginTop: 'auto',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--admin-primary, #E94E1B)',
                  color: '#fff',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Use This Image
              </button>
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#FFFFFF'
          }}
        >
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Page {safePage} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadedPhotosModal;

import express from 'express';
import mongoose from 'mongoose';
import Tour from '../models/Tour.js';
import { isMongoConnected, memoryStore } from '../store.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

const createSlug = (text) => {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const cleanHtml = (rawStr) => {
  if (!rawStr || typeof rawStr !== 'string') return '';
  return rawStr
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/\[\/?vc_[^\]]*\]/gi, '')
    .trim();
};

const stripHtmlTags = (rawStr) => {
  if (!rawStr || typeof rawStr !== 'string') return '';
  return cleanHtml(rawStr)
    .replace(/<[^>]*>?/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const translateInclusion = (str) => {
  if (!str || typeof str !== 'string') return str;
  const s = str.trim();
  if (/private.*vehicle.*chauffeur/i.test(s)) return 'Véhicule privé climatisé & chauffeur';
  if (/charming.*hotels.*breakfast/i.test(s)) return 'Hébergements de charme & petits-déjeuners';
  if (/24\/7.*assistance/i.test(s)) return 'Assistance francophone 24h/24';
  if (/english.*guide/i.test(s)) return 'Guide francophone privé';
  return s;
};

const translateExclusion = (str) => {
  if (!str || typeof str !== 'string') return str;
  const s = str.trim();
  if (/international.*flight/i.test(s)) return 'Vols internationaux';
  if (/visa.*fee/i.test(s)) return 'Frais de visa électronique pour l\'Inde';
  if (/personal.*expense|gratuities/i.test(s)) return 'Pourboires et dépenses personnelles';
  return s;
};

const buildAdminCategoryRegex = (category) => {
  if (!category || category === 'all') return null;
  const catNorm = category.trim().toLowerCase().replace(/_/g, '-');
  let pattern;
  if (catNorm === 'rajasthan') {
    pattern = '^rajasthan|rajasthan';
  } else if (catNorm === 'gujarat') {
    pattern = '^gujarat|gujarat';
  } else if (catNorm === 'ladakh') {
    pattern = 'ladakh';
  } else if (catNorm === 'nepal' || catNorm === 'npal') {
    pattern = 'n[ée]pal';
  } else if (catNorm === 'kerala') {
    pattern = '^kerala|kerala';
  } else if (catNorm === 'karnataka') {
    pattern = 'karnataka';
  } else if (catNorm === 'tamil-nadu' || catNorm === 'tamil') {
    pattern = 'tamil';
  } else if (catNorm === 'chennai') {
    pattern = '^chennai$|\\bchennai\\b';
  } else if (catNorm === 'madras') {
    pattern = '^madras$|\\bmadras\\b';
  } else if (catNorm === 'delhi') {
    pattern = '^delhi$|\\bdelhi\\b';
  } else if (catNorm === 'agra' || catNorm === 'taj-mahal-agra') {
    pattern = '^agra$|\\bagra\\b';
  } else if (catNorm === 'delhi-agra') {
    pattern = 'delhi|agra';
  } else if (catNorm === 'varanasi' || catNorm === 'benares' || catNorm === 'bénarès') {
    pattern = 'varanasi|b[ée]nar[èe]s';
  } else if (catNorm === 'amritsar' || catNorm === 'amritsar-punjab') {
    pattern = '^amritsar$|\\bamritsar\\b';
  } else if (catNorm === 'punjab') {
    pattern = 'punjab';
  } else if (catNorm === 'goa') {
    pattern = '^goa$|\\bgoa\\b';
  } else if (catNorm === 'orissa') {
    pattern = '^orissa$|\\borissa\\b';
  } else if (catNorm === 'bhoutan' || catNorm === 'punakha' || catNorm === 'paro' || catNorm === 'thimphu') {
    pattern = 'bhoutan|punakha|paro|thimphu';
  } else if (catNorm === 'himachal' || catNorm === 'himachal-pradesh' || catNorm === 'dharamsala' || catNorm === 'dharamsala-himachal') {
    pattern = 'himachal|dharamsala|spiti|kinnaur';
  } else if (catNorm === 'rishikesh' || catNorm === 'rishikesh-uttarakhand' || catNorm === 'uttarakhand') {
    pattern = 'rishikesh|uttarakhand';
  } else if (catNorm === 'madhya-pradesh' || catNorm === 'madhya') {
    pattern = 'madhya';
  } else if (catNorm === 'bombay' || catNorm === 'mumbai') {
    pattern = 'bombay|mumbai';
  } else if (catNorm === 'darjeeling-sikkim' || catNorm === 'darjeeling' || catNorm === 'darjeeling & sikkim' || catNorm === 'darjeeling-et-sikkim') {
    pattern = 'darjeeling|sikkim';
  } else {
    const cleanCat = category.replace(/-/g, ' ');
    pattern = `^${cleanCat}$|\\b${cleanCat}\\b`;
  }
  return { pattern, catNorm };
};

const CATEGORY_ID_MAP = {
  'delhi': ['6ac60d86fc92c5d1638294ba', '6ab21b8f4a1fe5af024d95ff'],
  'rajasthan': ['6ab2196edf6a34f9195b10c5', '6ac60d86fc92c5d1638294b6'],
  'agra': ['6ab21b904a1fe5af024d9608'],
  'amritsar': ['6ab21b914a1fe5af024d9612', '6ac60d86fc92c5d1638294bc'],
  'varanasi': ['6ab21ac3bfa94bea89a588ce', '6ac60d86fc92c5d1638294bb'],
  'benares': ['6ab21ac3bfa94bea89a588ce', '6ac60d86fc92c5d1638294bb'],
  'bénarès': ['6ab21ac3bfa94bea89a588ce', '6ac60d86fc92c5d1638294bb'],
  'ladakh': ['6ab21ac3bfa94bea89a588c6', '6ac60d86fc92c5d1638294bf'],
  'gujarat': ['6ab21ac2bfa94bea89a5889d'],
  'kerala': ['6ab21ac3bfa94bea89a588d6'],
  'karnataka': ['6ab21ac2bfa94bea89a588a8'],
  'tamil-nadu': ['6ab21ac4bfa94bea89a588de'],
  'chennai': ['6ac67c791f9d93a213437c00'],
  'bombay': ['6ac68d2f1f9d93a2134382d2', '6ac68d2f70cbb5b7201099be'],
  'mumbai': ['6ac68d2f1f9d93a2134382d2', '6ac68d2f70cbb5b7201099be'],
  'goa': ['6ac790e71f9d93a21344ec90'],
  'orissa': ['6ab21ac2bfa94bea89a588bd'],
  'nepal': ['6ab21ac2bfa94bea89a588b2', '6aabba4f458ffa5c40e97f02', '6ac60d86fc92c5d1638294c8'],
  'népal': ['6ab21ac2bfa94bea89a588b2', '6aabba4f458ffa5c40e97f02', '6ac60d86fc92c5d1638294c8'],
  'bhoutan': ['6ab21ac4bfa94bea89a588f6', '6ab21ac5bfa94bea89a58906', '6ab21ac5bfa94bea89a588fe'],
  'himachal': ['6ac6aa111f9d93a21343886c', '6ac60d86fc92c5d1638294bd'],
  'himachal-pradesh': ['6ac6aa111f9d93a21343886c', '6ac60d86fc92c5d1638294bd'],
  'dharamsala-himachal': ['6ac6aa111f9d93a21343886c', '6ac60d86fc92c5d1638294bd'],
  'dharamsala': ['6ac6aa111f9d93a21343886c', '6ac60d86fc92c5d1638294bd'],
  'rishikesh': ['6ab21b914a1fe5af024d961e'],
  'rishikesh-uttarakhand': ['6ab21b914a1fe5af024d961e'],
  'madhya-pradesh': ['6ac6aa831f9d93a21343886e'],
  'darjeeling-sikkim': ['6ac6ab4f1f9d93a213438874']
};

const buildUnifiedCategoryCondition = (category, categoryId, destination) => {
  const activeCat = (category || destination || '').trim();
  const activeId = (categoryId || '').trim();

  if ((!activeCat || activeCat === 'all') && (!activeId || activeId === 'all')) {
    return null;
  }

  const norm = (activeCat || activeId).toLowerCase().replace(/_/g, '-');
  const orConditions = [];

  if (norm === 'delhi') {
    orConditions.push({ category: /^delhi$|\bdelhi\b/i });
  } else if (norm === 'rajasthan') {
    orConditions.push({ category: /^rajasthan|rajasthan/i });
  } else if (norm === 'agra' || norm === 'taj-mahal-agra') {
    orConditions.push({ category: /^agra$|\bagra\b/i });
  } else if (norm === 'delhi-agra') {
    orConditions.push({ category: /delhi|agra/i });
  } else if (norm === 'varanasi' || norm === 'benares' || norm === 'bénarès') {
    orConditions.push({ category: /varanasi|b[ée]nar[èe]s/i });
  } else if (norm === 'amritsar' || norm === 'amritsar-punjab' || norm === 'punjab') {
    orConditions.push({ category: /^amritsar$|\bamritsar\b|^punjab$/i });
  } else if (norm === 'gujarat') {
    orConditions.push({ category: /^gujarat|gujarat/i });
  } else if (norm === 'ladakh') {
    orConditions.push({ category: /ladakh/i });
  } else if (norm === 'nepal' || norm === 'npal' || norm === 'népal') {
    orConditions.push({ category: /n[ée]pal/i });
  } else if (norm === 'kerala') {
    orConditions.push({ category: /^kerala|kerala/i });
  } else if (norm === 'karnataka') {
    orConditions.push({ category: /karnataka/i });
  } else if (norm === 'tamil-nadu' || norm === 'tamil') {
    orConditions.push({ category: /tamil/i });
  } else if (norm === 'chennai') {
    orConditions.push({ category: /^chennai$|\bchennai\b/i });
  } else if (norm === 'madras') {
    orConditions.push({ category: /^madras$|\bmadras\b/i });
  } else if (norm === 'bombay' || norm === 'mumbai') {
    orConditions.push({ category: /bombay|mumbai/i });
  } else if (norm === 'goa') {
    orConditions.push({ category: /^goa$|\bgoa\b/i });
  } else if (norm === 'orissa') {
    orConditions.push({ category: /^orissa$|\borissa\b/i });
  } else if (norm === 'himachal' || norm === 'himachal-pradesh' || norm === 'dharamsala' || norm === 'dharamsala-himachal' || norm === 'spiti' || norm === 'kinnaur' || norm === 'shimla' || norm === 'manali') {
    orConditions.push({ category: /himachal|dharamsala|spiti|kinnaur/i });
  } else if (norm === 'rishikesh' || norm === 'rishikesh-uttarakhand' || norm === 'uttarakhand') {
    orConditions.push({ category: /rishikesh|uttarakhand/i });
  } else if (norm === 'madhya-pradesh' || norm === 'madhya') {
    orConditions.push({ category: /madhya/i });
  } else if (norm === 'darjeeling-sikkim' || norm === 'darjeeling' || norm === 'sikkim') {
    orConditions.push({ category: /darjeeling|sikkim/i });
  } else if (norm === 'bhoutan' || norm === 'punakha' || norm === 'paro' || norm === 'thimphu') {
    orConditions.push({ category: /bhoutan|punakha|paro|thimphu/i });
  } else if (activeCat) {
    const catClean = activeCat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    orConditions.push({ category: new RegExp(`^${catClean}$`, 'i') });
  }

  const ids = new Set();
  if (activeId && activeId !== 'all') {
    ids.add(activeId);
  }
  if (CATEGORY_ID_MAP[norm]) {
    CATEGORY_ID_MAP[norm].forEach(id => ids.add(id));
  }
  const idArray = Array.from(ids);
  if (idArray.length > 0) {
    orConditions.push({ categoryId: { $in: idArray } });
    const objIds = idArray.filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => new mongoose.Types.ObjectId(id));
    if (objIds.length > 0) {
      orConditions.push({ categoryId: { $in: objIds } });
    }
  }
  orConditions.push({ categoryId: norm });
  if (activeCat) {
    orConditions.push({ categoryId: activeCat.toLowerCase() });
  }

  const result = { $or: orConditions };

  if (norm === 'delhi') {
    return {
      $and: [
        result,
        { category: { $nin: ['Himachal Pradesh', 'Rajasthan', 'Gujarat'] } }
      ]
    };
  }
  if (norm === 'rajasthan') {
    return {
      $and: [
        result,
        { category: { $nin: ['Gujarat', 'Delhi', 'Himachal Pradesh'] } }
      ]
    };
  }

  return result;
};

const matchesUnifiedCategory = (t, category, categoryId, destination) => {
  const activeCat = (category || destination || '').trim();
  const activeId = (categoryId || '').trim();
  if ((!activeCat || activeCat === 'all') && (!activeId || activeId === 'all')) return true;

  const norm = (activeCat || activeId).toLowerCase().replace(/_/g, '-');
  const cat = (t.category || '').toLowerCase().trim();
  const catId = String(t.categoryId || '').toLowerCase().trim();

  if (norm === 'delhi') {
    return (cat === 'delhi' || catId === 'delhi' || catId === '6ac60d86fc92c5d1638294ba' || catId === '6ab21b8f4a1fe5af024d95ff') && !cat.includes('himachal') && !cat.includes('rajasthan');
  }
  if (norm === 'rajasthan') {
    return (cat === 'rajasthan' || (cat.includes('rajasthan') && !cat.includes('gujarat')) || catId === 'rajasthan' || catId === '6ab2196edf6a34f9195b10c5' || catId === '6ac60d86fc92c5d1638294b6') && !cat.includes('gujarat') && !cat.includes('delhi');
  }
  if (norm === 'agra' || norm === 'taj-mahal-agra') {
    return cat === 'agra' || catId === 'agra' || catId === '6ab21b904a1fe5af024d9608';
  }
  if (norm === 'delhi-agra') {
    return cat === 'delhi' || cat === 'agra' || catId === 'delhi' || catId === 'agra';
  }
  if (norm === 'amritsar' || norm === 'amritsar-punjab' || norm === 'punjab') {
    return cat === 'amritsar' || cat === 'punjab' || cat.includes('amritsar');
  }
  if (norm === 'varanasi' || norm === 'benares' || norm === 'bénarès') {
    return cat.includes('varanasi') || cat.includes('benares') || cat.includes('bénarès');
  }
  if (norm === 'gujarat') return cat.includes('gujarat');
  if (norm === 'ladakh') return cat.includes('ladakh');
  if (norm === 'nepal' || norm === 'npal' || norm === 'népal') return cat.includes('nepal') || cat.includes('népal');
  if (norm === 'kerala') return cat.includes('kerala');
  if (norm === 'karnataka') return cat.includes('karnataka');
  if (norm === 'tamil-nadu' || norm === 'tamil') return cat.includes('tamil');
  if (norm === 'chennai') return cat === 'chennai' || catId === 'chennai';
  if (norm === 'bombay' || norm === 'mumbai') return cat === 'bombay' || cat === 'mumbai';
  if (norm === 'goa') return cat === 'goa' || catId === 'goa';
  if (norm === 'orissa') return cat === 'orissa';
  if (norm === 'himachal' || norm === 'himachal-pradesh' || norm === 'dharamsala' || norm === 'dharamsala-himachal') return cat.includes('himachal') || cat.includes('dharamsala') || cat.includes('spiti') || cat.includes('kinnaur');
  if (norm === 'rishikesh' || norm === 'rishikesh-uttarakhand' || norm === 'uttarakhand') return cat.includes('rishikesh') || cat.includes('uttarakhand');
  if (norm === 'madhya-pradesh') return cat.includes('madhya');
  if (norm === 'darjeeling-sikkim') return cat.includes('darjeeling') || cat.includes('sikkim');
  if (norm === 'bhoutan') return cat.includes('bhoutan');

  return cat === norm || catId === norm;
};

const buildCategoryRegex = (category) => {
  return buildAdminCategoryRegex(category);
};

const normalizeTour = (tour) => {
  if (!tour) return null;
  const doc = tour && tour.toObject ? tour.toObject() : tour;

  const cleanTitle = stripHtmlTags(doc.title) || 'Circuit Touristique';
  const cleanExcerpt = stripHtmlTags(doc.subtitle || doc.excerpt || doc.overview || '').trim();

  let rawContent = doc.overview || doc.content || doc.subtitle || '';
  let cleanOverview = cleanHtml(rawContent);

  // Format connected cities array
  let cities = [];
  if (Array.isArray(doc.cities) && doc.cities.length > 0) {
    cities = doc.cities.map(c => {
      if (typeof c === 'string') {
        const clean = stripHtmlTags(c).trim();
        return { name: clean, slug: createSlug(clean) };
      }
      return {
        cityId: c.cityId || c._id || '',
        name: stripHtmlTags(c.name || ''),
        slug: c.slug ? createSlug(c.slug) : (c.name ? createSlug(c.name) : '')
      };
    }).filter(c => c.name);
  } else if (doc.cityName) {
    cities = [{
      cityId: doc.cityId || '',
      name: stripHtmlTags(doc.cityName),
      slug: createSlug(doc.cityName)
    }];
  } else if (doc.location && typeof doc.location === 'string') {
    const parts = doc.location.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length > 0) {
      cities = parts.map(p => ({
        cityId: '',
        name: stripHtmlTags(p),
        slug: createSlug(p)
      }));
    }
  }

  const validHighlights = Array.isArray(doc.highlights) && doc.highlights.length > 0
    ? doc.highlights
    : (Array.isArray(doc.tags) && doc.tags.length > 0 ? doc.tags : [
      `Circuit 100% privatif et personnalisable à ${doc.category || 'destination'}`,
      'Chauffeur privé expérimenté & véhicule climatisé',
      'Hébergements de charme avec petits-déjeuners inclus',
      'Assistance locale francophone 24h/24 et 7j/7'
    ]);

  return {
    _id: doc._id,
    title: cleanTitle,
    slug: doc.slug || (cleanTitle ? createSlug(cleanTitle) : String(doc._id)),
    customUrl: doc.customUrl || '',
    subtitle: doc.subtitle || cleanExcerpt,
    duration: doc.duration || '10 Jours / 9 Nuits',
    daysCount: doc.daysCount || 10,
    location: doc.location || (cities.length > 0 ? cities.map(c => c.name).join(', ') : 'Inde'),
    category: doc.category || doc.region || 'Rajasthan',
    categoryId: doc.categoryId || '',
    cities: cities,
    region: (doc.region || doc.category || 'rajasthan').toLowerCase().replace(/\s+/g, '-'),
    theme: doc.theme || 'Culture & Patrimoine',
    badge: doc.badge || 'Circuit Privé',
    price: doc.price || 950,
    priceUnit: doc.priceUnit || '€ / pers',
    rating: doc.rating || 4.9,
    reviewCount: doc.reviewCount || 35,
    featured: Boolean(doc.featured === true),
    cultureSafari: Boolean(doc.cultureSafari === true),
    published: doc.published !== false,
    image: doc.image || doc.coverImage || '/images/dest-rajasthan.jpg',
    gallery: Array.isArray(doc.gallery) && doc.gallery.length > 0 ? doc.gallery : [doc.image || '/images/dest-rajasthan.jpg'],
    overview: cleanOverview,
    highlights: validHighlights,
    itinerary: Array.isArray(doc.itinerary) ? doc.itinerary : [],
    inclusions: (Array.isArray(doc.inclusions) && doc.inclusions.length > 0)
      ? doc.inclusions.map(translateInclusion)
      : [
        'Véhicule privé climatisé & chauffeur',
        'Hébergements de charme & petits-déjeuners',
        'Assistance francophone 24h/24'
      ],
    exclusions: (Array.isArray(doc.exclusions) && doc.exclusions.length > 0)
      ? doc.exclusions.map(translateExclusion)
      : [
        'Vols internationaux',
        'Frais de visa électronique pour l\'Inde',
        'Pourboires et dépenses personnelles'
      ],
    faq: Array.isArray(doc.faq) ? doc.faq : [],
    seoTitle: doc.seoTitle || doc.metaTitle || (doc.duration ? `${cleanTitle} | Circuit ${doc.duration} | Jodhpur Voyage` : `${cleanTitle} — Circuit Privé | Jodhpur Voyage`),
    seoKeywords: doc.seoKeywords || doc.metaKeywords || `${cleanTitle.toLowerCase()}, circuit ${doc.category?.toLowerCase() || 'inde'}, voyage sur mesure, chauffeur prive inde`,
    seoDescription: doc.seoDescription || doc.metaDescription || cleanExcerpt || `Réservez le circuit ${cleanTitle} à ${doc.category || 'l\'Inde'} avec chauffeur privé, hébergements de charme et assistance 24h/24.`,
    metaTitle: doc.metaTitle || doc.seoTitle || (doc.duration ? `${cleanTitle} | Circuit ${doc.duration} | Jodhpur Voyage` : `${cleanTitle} — Circuit Privé | Jodhpur Voyage`),
    metaKeywords: doc.metaKeywords || doc.seoKeywords || `${cleanTitle.toLowerCase()}, circuit ${doc.category?.toLowerCase() || 'inde'}, voyage sur mesure, chauffeur prive inde`,
    metaDescription: doc.metaDescription || doc.seoDescription || cleanExcerpt || `Réservez le circuit ${cleanTitle} à ${doc.category || 'l\'Inde'} avec chauffeur privé, hébergements de charme et assistance 24h/24.`,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
};

// GET /api/tours (fetches from Tour database / Tour model)
router.get('/', async (req, res) => {
  try {
    const { region, city, category, destination, search, limit, featured, cultureSafari, categoryId, destinationId } = req.query;

    if (isMongoConnected()) {
      const conditions = [{ published: { $ne: false } }];

      if (featured !== undefined) {
        conditions.push({ featured: featured === 'true' || featured === true });
      }

      if (cultureSafari !== undefined) {
        conditions.push({ cultureSafari: cultureSafari === 'true' || cultureSafari === true });
      }

      // 1. Strict Category & CategoryId filtering (exact same unified logic across Website & Admin)
      const unifiedCatCond = buildUnifiedCategoryCondition(category, categoryId || destinationId, destination);
      if (unifiedCatCond) {
        conditions.push(unifiedCatCond);
      }

      if (region && region !== 'all') {
        const regNorm = region.toLowerCase().replace(/_/g, '-');
        let regPattern;
        if (regNorm === 'inde-du-nord' || regNorm === 'nord') {
          regPattern = 'inde[\\s-]*du[\\s-]*nord|nord|rajasthan|delhi|agra|varanasi|amritsar|dharamsala|rishikesh|ladakh|himachal|punjab|kashmir|spiti';
        } else if (regNorm === 'inde-du-sud' || regNorm === 'sud') {
          regPattern = 'inde[\\s-]*du[\\s-]*sud|sud|kerala|tamil|karnataka|goa|orissa';
        } else if (regNorm === 'inde-de-louest' || regNorm === 'inde-du-ouest' || regNorm === 'ouest') {
          regPattern = 'inde[\\s-]*d[ue][\\s-]*l?ouest|ouest|gujarat|kutch|palitana|ahmedabad|mumbai';
        } else if (regNorm === 'nepal') {
          regPattern = 'n[ée]pal|katmandou|kathmandu|chitwan|pokhara';
        } else if (regNorm === 'bhoutan') {
          regPattern = 'bhoutan|thimphu|paro|punakha';
        } else if (regNorm === 'ladakh' || regNorm === 'himalaya') {
          regPattern = 'ladakh|himalaya|spiti|zanskar|leh';
        } else if (regNorm === 'rajasthan') {
          regPattern = '^rajasthan|rajasthan|jodhpur|jaipur|udaipur|jaisalmer';
        } else if (regNorm === 'gujarat') {
          regPattern = 'gujarat|kutch|palitana';
        } else if (regNorm === 'madhya-pradesh' || regNorm === 'madhya') {
          regPattern = 'madhya[\\s-]*pradesh|madhya|khajuraho|orchha|gwalior|bandhavgarh|kanha';
        } else {
          regPattern = region.replace(/-/g, ' ');
        }
        const regRegex = new RegExp(regPattern, 'i');
        conditions.push({
          $or: [
            { category: regRegex },
            { region: regRegex },
            { location: regRegex },
            { title: regRegex }
          ]
        });
      }

      if (city && city !== 'all') {
        const rawCity = city.trim();
        const cityClean = rawCity.replace(/-/g, ' ');
        const citySlug = rawCity.toLowerCase().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
        const cityRegex = new RegExp(cityClean, 'i');
        const slugRegex = new RegExp(citySlug, 'i');
        conditions.push({
          $or: [
            { 'cities.name': cityRegex },
            { 'cities.slug': slugRegex },
            { cityName: cityRegex },
            { location: cityRegex },
            { title: cityRegex },
            { category: cityRegex }
          ]
        });
      }

      if (search && search.trim()) {
        const sRegex = new RegExp(search.trim(), 'i');
        conditions.push({
          $or: [
            { title: sRegex },
            { subtitle: sRegex },
            { overview: sRegex },
            { category: sRegex },
            { location: sRegex },
            { region: sRegex },
            { theme: sRegex },
            { badge: sRegex },
            { highlights: sRegex },
            { 'cities.name': sRegex },
            { 'itinerary.title': sRegex },
            { 'itinerary.description': sRegex },
            { seoTitle: sRegex },
            { seoKeywords: sRegex },
            { seoDescription: sRegex }
          ]
        });
      }

      const query = conditions.length > 1 ? { $and: conditions } : conditions[0];

      let tq = Tour.find(query).sort({ createdAt: -1 });
      if (limit) tq = tq.limit(Number(limit));
      let rawTours = await tq.exec();

      return res.json(rawTours.map(normalizeTour));
    }

    // Memory Store Fallback
    let list = (memoryStore.tours || []).filter((t) => t.published !== false);
    if (featured !== undefined) {
      list = list.filter((t) => t.featured === (featured === 'true' || featured === true));
    }
    if ((category && category !== 'all') || (destination && destination !== 'all') || (categoryId && categoryId !== 'all') || (destinationId && destinationId !== 'all')) {
      list = list.filter((t) => matchesUnifiedCategory(t, category, categoryId || destinationId, destination));
    }
    if (region && region !== 'all') {
      const reg = region.toLowerCase().replace(/-/g, ' ');
      list = list.filter((t) =>
        t.category?.toLowerCase().includes(reg) ||
        t.region?.toLowerCase().includes(reg) ||
        t.location?.toLowerCase().includes(reg) ||
        t.title?.toLowerCase().includes(reg)
      );
    }
    if (city && city !== 'all') {
      const c = city.toLowerCase().replace(/-/g, ' ');
      list = list.filter((t) =>
        t.cities?.some((ct) => (typeof ct === 'string' ? ct : ct.name)?.toLowerCase().includes(c) || ct.slug?.toLowerCase().includes(c)) ||
        t.location?.toLowerCase().includes(c) ||
        t.title?.toLowerCase().includes(c) ||
        t.category?.toLowerCase().includes(c)
      );
    }
    if (search && search.trim()) {
      const s = search.trim().toLowerCase();
      list = list.filter((t) =>
        t.title?.toLowerCase().includes(s) ||
        t.subtitle?.toLowerCase().includes(s) ||
        t.overview?.toLowerCase().includes(s) ||
        t.category?.toLowerCase().includes(s) ||
        t.location?.toLowerCase().includes(s)
      );
    }
    if (limit) list = list.slice(0, Number(limit));
    res.json(list.map(normalizeTour));
  } catch (error) {
    console.error('Erreur get tours:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des circuits' });
  }
});

// GET /api/tours/admin/all (All tours for Admin Panel with Server-Side Pagination)
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  try {
    const isAll = req.query.all === 'true' || req.query.all === true;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = isAll ? 0 : Math.max(1, parseInt(req.query.limit) || 10);
    const search = req.query.search ? req.query.search.trim() : '';
    const category = req.query.category && req.query.category !== 'all' ? req.query.category.trim() : '';
    const categoryId = (req.query.categoryId || req.query.destinationId || '').trim();
    const destination = req.query.destination && req.query.destination !== 'all' ? req.query.destination.trim() : '';
    const status = req.query.status && req.query.status !== 'all' ? req.query.status : '';
    const sort = req.query.sort || 'newest';

    const conditions = [];

    if (status === 'published') conditions.push({ published: true });
    else if (status === 'draft') conditions.push({ published: false });

    const unifiedCatCond = buildUnifiedCategoryCondition(category, categoryId, destination);
    if (unifiedCatCond) {
      conditions.push(unifiedCatCond);
    }

    if (search) {
      const sRegex = new RegExp(search, 'i');
      conditions.push({
        $or: [
          { title: sRegex },
          { subtitle: sRegex },
          { overview: sRegex },
          { location: sRegex },
          { category: sRegex }
        ]
      });
    }

    const query = conditions.length > 1 ? { $and: conditions } : (conditions.length === 1 ? conditions[0] : {});

    let sortObj = { createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    else if (sort === 'title_asc') sortObj = { title: 1 };
    else if (sort === 'title_desc') sortObj = { title: -1 };

    if (isMongoConnected()) {
      const total = await Tour.countDocuments(query);
      if (isAll) {
        const allTours = await Tour.find(query).sort(sortObj);
        return res.json({
          tours: allTours.map(normalizeTour),
          total,
          page: 1,
          totalPages: 1,
          limit: total
        });
      }

      const skip = (page - 1) * limit;
      const tours = await Tour.find(query).sort(sortObj).skip(skip).limit(limit);
      return res.json({
        tours: tours.map(normalizeTour),
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1,
        limit
      });
    }

    let list = [...(memoryStore.tours || [])];
    if (status === 'published') list = list.filter(t => t.published !== false);
    else if (status === 'draft') list = list.filter(t => t.published === false);
    if ((category && category !== 'all') || (destination && destination !== 'all') || (categoryId && categoryId !== 'all')) {
      list = list.filter(t => matchesUnifiedCategory(t, category, categoryId, destination));
    }
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(t => (t.title || '').toLowerCase().includes(s) || (t.subtitle || '').toLowerCase().includes(s));
    }

    const total = list.length;
    if (isAll) {
      return res.json({
        tours: list.map(normalizeTour),
        total,
        page: 1,
        totalPages: 1,
        limit: total
      });
    }

    const skip = (page - 1) * limit;
    const paged = list.slice(skip, skip + limit);
    res.json({
      tours: paged.map(normalizeTour),
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      limit
    });
  } catch (error) {
    console.error('Erreur admin tours:', error);
    res.status(500).json({ message: 'Erreur récupération circuits' });
  }
});

// GET /api/tours/:identifier
router.get('/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    const cleanId = identifier.toLowerCase();

    if (isMongoConnected()) {
      let tour;
      if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
        tour = await Tour.findById(identifier);
      }
      if (!tour) {
        const rawSlug = cleanId.replace(/^-+|-+$/g, '');
        tour = await Tour.findOne({
          $or: [
            { slug: cleanId },
            { slug: rawSlug },
            { slug: '-' + rawSlug },
            { customUrl: cleanId },
            { customUrl: `/${cleanId}` },
            { customUrl: rawSlug },
            { customUrl: `/${rawSlug}` }
          ]
        }).sort({ updatedAt: -1 });
      }
      if (!tour) {
        tour = (memoryStore.tours || []).find((t) => t.slug === cleanId || t.customUrl === cleanId || String(t._id) === identifier);
      }
      if (!tour) {
        return res.status(404).json({ message: 'Circuit non trouvé' });
      }
      return res.json(normalizeTour(tour));
    }

    const tour = (memoryStore.tours || []).find((t) => t.slug === cleanId || t.customUrl === cleanId || String(t._id) === identifier);
    if (!tour) {
      return res.status(404).json({ message: 'Circuit non trouvé' });
    }
    res.json(normalizeTour(tour));
  } catch (error) {
    console.error('Erreur get tour detail:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération du circuit' });
  }
});

// POST /api/tours
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const tourData = { ...req.body };
    if (tourData.slug) {
      tourData.slug = createSlug(tourData.slug);
    } else if (tourData.title) {
      tourData.slug = createSlug(tourData.title);
    }

    // Format connected cities array
    let formattedCities = [];
    if (Array.isArray(tourData.cities)) {
      formattedCities = tourData.cities.map(c => {
        if (typeof c === 'string') {
          const clean = stripHtmlTags(c).trim();
          return { name: clean, slug: createSlug(clean) };
        }
        return {
          cityId: c.cityId || c._id || '',
          name: stripHtmlTags(c.name || ''),
          slug: c.slug ? createSlug(c.slug) : (c.name ? createSlug(c.name) : '')
        };
      }).filter(c => c.name);
    }
    tourData.cities = formattedCities;

    // Format and sanitize highlights (Les Points Forts du Voyage)
    if (tourData.highlights !== undefined) {
      if (typeof tourData.highlights === 'string') {
        tourData.highlights = tourData.highlights
          .split(/\r?\n/)
          .map(h => stripHtmlTags(h).trim())
          .filter(Boolean);
      } else if (Array.isArray(tourData.highlights)) {
        tourData.highlights = tourData.highlights
          .map(h => (typeof h === 'string' ? stripHtmlTags(h).trim() : ''))
          .filter(Boolean);
      }
    }

    if (!tourData.image && tourData.coverImage) {
      tourData.image = tourData.coverImage;
    }
    if (!tourData.overview && tourData.content) {
      tourData.overview = tourData.content;
    }
    if (!tourData.overview && tourData.subtitle) {
      tourData.overview = tourData.subtitle;
    }
    if (!tourData.category && tourData.region) {
      tourData.category = tourData.region;
    }

    // Explicitly handle SEO / Meta tags
    const postSeoTitle = tourData.seoTitle !== undefined ? tourData.seoTitle : tourData.metaTitle;
    const postSeoKeywords = tourData.seoKeywords !== undefined ? tourData.seoKeywords : tourData.metaKeywords;
    const postSeoDesc = tourData.seoDescription !== undefined ? tourData.seoDescription : tourData.metaDescription;

    if (postSeoTitle !== undefined) {
      tourData.seoTitle = String(postSeoTitle).trim();
      tourData.metaTitle = String(postSeoTitle).trim();
    }
    if (postSeoKeywords !== undefined) {
      tourData.seoKeywords = String(postSeoKeywords).trim();
      tourData.metaKeywords = String(postSeoKeywords).trim();
    }
    if (postSeoDesc !== undefined) {
      tourData.seoDescription = String(postSeoDesc).trim();
      tourData.metaDescription = String(postSeoDesc).trim();
    }

    if (isMongoConnected()) {
      const tour = new Tour(tourData);
      const created = await tour.save();
      return res.status(201).json(normalizeTour(created));
    }

    const newTour = {
      _id: `tour_${Date.now()}`,
      ...tourData,
      createdAt: new Date().toISOString()
    };
    if (!memoryStore.tours) memoryStore.tours = [];
    memoryStore.tours.unshift(newTour);
    res.status(201).json(normalizeTour(newTour));
  } catch (error) {
    console.error('Erreur create tour:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A tour with this slug already exists. Please choose a unique slug.' });
    }
    res.status(400).json({ message: error.message || 'Erreur création circuit' });
  }
});

// PUT /api/tours/:id
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    delete updateData._id; // CRITICAL: Prevent MongoServerError for immutable _id

    if (updateData.slug) {
      updateData.slug = createSlug(updateData.slug);
    }

    // Explicitly handle SEO / Meta tags
    const putSeoTitle = updateData.seoTitle !== undefined ? updateData.seoTitle : updateData.metaTitle;
    const putSeoKeywords = updateData.seoKeywords !== undefined ? updateData.seoKeywords : updateData.metaKeywords;
    const putSeoDesc = updateData.seoDescription !== undefined ? updateData.seoDescription : updateData.metaDescription;

    if (putSeoTitle !== undefined) {
      updateData.seoTitle = String(putSeoTitle).trim();
      updateData.metaTitle = String(putSeoTitle).trim();
    }
    if (putSeoKeywords !== undefined) {
      updateData.seoKeywords = String(putSeoKeywords).trim();
      updateData.metaKeywords = String(putSeoKeywords).trim();
    }
    if (putSeoDesc !== undefined) {
      updateData.seoDescription = String(putSeoDesc).trim();
      updateData.metaDescription = String(putSeoDesc).trim();
    }

    if (updateData.cities && Array.isArray(updateData.cities)) {
      updateData.cities = updateData.cities.map(c => {
        if (typeof c === 'string') {
          const clean = stripHtmlTags(c).trim();
          return { name: clean, slug: createSlug(clean) };
        }
        return {
          cityId: c.cityId || c._id || '',
          name: stripHtmlTags(c.name || ''),
          slug: c.slug ? createSlug(c.slug) : (c.name ? createSlug(c.name) : '')
        };
      }).filter(c => c.name);
    }

    // Format and sanitize highlights (Les Points Forts du Voyage)
    if (updateData.highlights !== undefined) {
      if (typeof updateData.highlights === 'string') {
        updateData.highlights = updateData.highlights
          .split(/\r?\n/)
          .map(h => stripHtmlTags(h).trim())
          .filter(Boolean);
      } else if (Array.isArray(updateData.highlights)) {
        updateData.highlights = updateData.highlights
          .map(h => (typeof h === 'string' ? stripHtmlTags(h).trim() : ''))
          .filter(Boolean);
      }
    }

    if (updateData.coverImage && !updateData.image) {
      updateData.image = updateData.coverImage;
    }
    if (updateData.content && !updateData.overview) {
      updateData.overview = updateData.content;
    }

    if (isMongoConnected()) {
      const cleanId = String(id || '').trim();
      const queryConditions = [
        { slug: cleanId.toLowerCase() },
        { customUrl: cleanId.toLowerCase() },
        { customUrl: `/${cleanId.toLowerCase()}` }
      ];
      if (cleanId.match(/^[0-9a-fA-F]{24}$/)) {
        queryConditions.unshift({ _id: cleanId });
      }
      queryConditions.push({ _id: cleanId });

      const query = { $or: queryConditions };

      const updated = await Tour.findOneAndUpdate(
        query,
        { $set: updateData },
        { new: true, runValidators: false }
      );
      if (!updated) return res.status(404).json({ message: 'Circuit introuvable' });
      return res.json(normalizeTour(updated));
    }

    const idx = (memoryStore.tours || []).findIndex((t) => String(t._id) === id || t.slug === id.toLowerCase());
    if (idx === -1) return res.status(404).json({ message: 'Circuit introuvable' });
    memoryStore.tours[idx] = { ...memoryStore.tours[idx], ...updateData };
    res.json(normalizeTour(memoryStore.tours[idx]));
  } catch (error) {
    console.error('Erreur update tour:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A tour with this slug already exists. Please choose a unique slug.' });
    }
    res.status(400).json({ message: error.message || 'Erreur mise à jour' });
  }
});

// PUT /api/tours/:id/gallery - Update tour slider images directly
router.put('/:id/gallery', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { gallery } = req.body;

    if (!Array.isArray(gallery)) {
      return res.status(400).json({ message: 'La galerie doit être un tableau d\'URLs.' });
    }

    const cleanGallery = gallery
      .map(item => (typeof item === 'string' ? item.trim() : (item && item.url ? item.url.trim() : '')))
      .filter(Boolean);

    if (isMongoConnected()) {
      const cleanId = String(id || '').trim();
      const queryConditions = [
        { slug: cleanId.toLowerCase() },
        { customUrl: cleanId.toLowerCase() }
      ];
      if (cleanId.match(/^[0-9a-fA-F]{24}$/)) {
        queryConditions.unshift({ _id: cleanId });
      }

      const updated = await Tour.findOneAndUpdate(
        { $or: queryConditions },
        { $set: { gallery: cleanGallery } },
        { new: true, runValidators: false }
      );
      if (!updated) return res.status(404).json({ message: 'Circuit introuvable' });
      return res.json({
        message: 'Slider mis à jour avec succès',
        gallery: updated.gallery,
        tour: normalizeTour(updated)
      });
    }

    const tourIndex = (memoryStore.tours || []).findIndex(
      (t) => String(t._id) === id || t.slug === id.toLowerCase()
    );
    if (tourIndex === -1) {
      return res.status(404).json({ message: 'Circuit introuvable' });
    }
    memoryStore.tours[tourIndex].gallery = cleanGallery;
    return res.json({
      message: 'Slider mis à jour avec succès (mémoire)',
      gallery: cleanGallery,
      tour: normalizeTour(memoryStore.tours[tourIndex])
    });
  } catch (error) {
    console.error('Erreur update gallery:', error);
    res.status(500).json({ message: error.message || 'Erreur lors de la mise à jour des images du slider' });
  }
});

// DELETE /api/tours/:id
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongoConnected()) {
      let query;
      if (id && id.match(/^[0-9a-fA-F]{24}$/)) {
        query = { _id: id };
      } else {
        const cleanId = (id || '').toLowerCase();
        query = {
          $or: [
            { slug: cleanId },
            { customUrl: cleanId },
            { customUrl: `/${cleanId}` }
          ]
        };
      }

      const deleted = await Tour.findOneAndDelete(query);
      if (!deleted) return res.status(404).json({ message: 'Circuit supprimé ou non trouvé' });
      return res.json({ message: 'Circuit supprimé avec succès' });
    }

    const idx = (memoryStore.tours || []).findIndex((t) => String(t._id) === id || t.slug === id.toLowerCase());
    if (idx !== -1) {
      memoryStore.tours.splice(idx, 1);
    }
    res.json({ message: 'Circuit supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur suppression circuit' });
  }
});

// POST /api/tours/unfeature-all
router.post('/unfeature-all', protect, adminOnly, async (req, res) => {
  try {
    if (isMongoConnected()) {
      await Tour.updateMany({}, { $set: { featured: false } });
    }
    if (Array.isArray(memoryStore.tours)) {
      memoryStore.tours.forEach((t) => { t.featured = false; });
    }
    res.json({ message: 'Tous les circuits ont été retirés de la page d’accueil avec succès' });
  } catch (error) {
    console.error('Erreur unfeature all:', error);
    res.status(500).json({ message: 'Erreur lors du retrait' });
  }
});

export default router;

import { NextResponse } from 'next/server';

const geoCache = new Map();

function normalizeIndonesianQuery(raw) {
  return raw
    .replace(/grand\s*s?wisata/gi, 'Grand Wisata')
    .replace(/citra\s*widya/gi, 'Citra Widya')
    .replace(/harapan\s*indah/gi, 'Harapan Indah')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 2200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQ = (searchParams.get('q') || '').trim();
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!rawQ || rawQ.length < 2) {
      return NextResponse.json({ results: [], normalizedQuery: rawQ });
    }

    const q = normalizeIndonesianQuery(rawQ);
    const cacheKey = `${q.toLowerCase()}|${lat || ''}|${lon || ''}`;
    if (geoCache.has(cacheKey)) {
      return NextResponse.json({
        results: geoCache.get(cacheKey),
        normalizedQuery: q,
      });
    }

    const biasLon = lon || '107.0945';
    const biasLat = lat || '-6.2718';
    const queryWords = q
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    // 1. ArcGIS Geocoder (fokus POI & Alamat jalan, ambil Addr_type untuk filter wilayah luas)
    const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&singleLine=${encodeURIComponent(
      q
    )}&countryCode=IDN&location=${biasLon},${biasLat}&category=POI,Address,StreetAddress&outFields=PlaceName,Place_addr,Addr_type&maxLocations=6`;

    // 2. Photon Geocoder (OpenStreetMap cepat dengan bias koordinat pengguna)
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      q
    )}&lat=${biasLat}&lon=${biasLon}&limit=5`;

    const [arcgisRes, photonRes] = await Promise.allSettled([
      fetchWithTimeout(arcgisUrl, {}, 2200).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout(photonUrl, {}, 2200).then((r) => (r.ok ? r.json() : null)),
    ]);

    const combined = [];
    const seen = new Set();

    // Olah hasil ArcGIS
    if (arcgisRes.status === 'fulfilled' && Array.isArray(arcgisRes.value?.candidates)) {
      arcgisRes.value.candidates.forEach((cand, idx) => {
        const cLat = cand.location?.y;
        const cLon = cand.location?.x;
        if (cLat == null || cLon == null) return;

        const attr = cand.attributes || {};
        const addrType = String(attr.Addr_type || '');
        const fullAddress = cand.address || '';
        const title =
          attr.PlaceName?.trim() || fullAddress.split(',')[0]?.trim() || q;
        const subtitle =
          attr.Place_addr?.trim() ||
          fullAddress.split(',').slice(1).join(',').trim() ||
          'Indonesia';

        // Tolak hasil terlalu umum (mis. hanya nama perumahan/kecamatan/kota)
        // jika tidak mengandung kata kunci utama yang dicari user
        const isBroadArea = ['Locality', 'City', 'Subregion', 'Region', 'Postal', 'Neighborhood'].includes(
          addrType
        );
        const titleLower = title.toLowerCase();
        const matchesMainKeyword =
          queryWords.length === 0 ||
          queryWords.some((word) => titleLower.includes(word));

        if (isBroadArea && queryWords.length >= 2 && !matchesMainKeyword) {
          return;
        }

        const exactAddressQuery = subtitle && subtitle !== 'Indonesia'
          ? `${title}, ${subtitle}`
          : title;

        const key = `${titleLower}-${subtitle.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push({
            id: `arcgis-${idx}-${Date.now()}`,
            title,
            subtitle,
            lat: Number(cLat),
            lon: Number(cLon),
            // Kirim teks alamat lengkap ke Google Maps agar pin jatuh di jalan/gedung yang presisi
            mapQuery: exactAddressQuery,
            isExactMatch: matchesMainKeyword,
          });
        }
      });
    }

    // Olah hasil Photon
    if (photonRes.status === 'fulfilled' && Array.isArray(photonRes.value?.features)) {
      photonRes.value.features.forEach((feat, idx) => {
        const props = feat.properties || {};
        const [pLon, pLat] = feat.geometry?.coordinates || [];
        if (pLat == null || pLon == null) return;

        const title =
          props.name || props.street || props.district || q.split(',')[0]?.trim();
        const subtitle =
          [
            props.street && props.street !== title ? props.street : null,
            props.district || props.locality,
            props.city || props.county,
            props.state,
          ]
            .filter(Boolean)
            .join(', ') || 'Indonesia';

        const titleLower = title.toLowerCase();
        const matchesMainKeyword =
          queryWords.length === 0 ||
          queryWords.some((word) => titleLower.includes(word));

        const exactAddressQuery = subtitle && subtitle !== 'Indonesia'
          ? `${title}, ${subtitle}`
          : title;

        const key = `${titleLower}-${subtitle.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push({
            id: `photon-${props.osm_id || idx}-${idx}`,
            title,
            subtitle,
            lat: Number(pLat),
            lon: Number(pLon),
            mapQuery: exactAddressQuery,
            isExactMatch: matchesMainKeyword,
          });
        }
      });
    }

    const finalResults = combined.slice(0, 6);
    if (finalResults.length > 0) {
      geoCache.set(cacheKey, finalResults);
    }

    return NextResponse.json({
      results: finalResults,
      normalizedQuery: q,
    });
  } catch {
    return NextResponse.json({ results: [], normalizedQuery: '' });
  }
}
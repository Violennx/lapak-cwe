import { NextResponse } from 'next/server';

const geoCache = new Map();

async function fetchWithTimeout(url, options = {}, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!q || q.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const cacheKey = `${q.toLowerCase()}|${lat || ''}|${lon || ''}`;
    if (geoCache.has(cacheKey)) {
      return NextResponse.json({ results: geoCache.get(cacheKey) });
    }

    const biasLon = lon || '107.0945';
    const biasLat = lat || '-6.2718';

    // 1. ArcGIS World Geocoder (sangat cepat & akurat untuk nama tempat/toko/kampus di Indonesia)
    const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&singleLine=${encodeURIComponent(
      q
    )}&countryCode=IDN&location=${biasLon},${biasLat}&outFields=PlaceName,Place_addr&maxLocations=6`;

    // 2. Photon Geocoder (cadangan berbasis OpenStreetMap)
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      q
    )}&lat=${biasLat}&lon=${biasLon}&limit=5`;

    const [arcgisRes, photonRes] = await Promise.allSettled([
      fetchWithTimeout(arcgisUrl, {}, 2500).then((r) => (r.ok ? r.json() : null)),
      fetchWithTimeout(photonUrl, {}, 2500).then((r) => (r.ok ? r.json() : null)),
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
        const fullAddress = cand.address || '';
        const title =
          attr.PlaceName?.trim() || fullAddress.split(',')[0]?.trim() || q;
        const subtitle =
          attr.Place_addr?.trim() ||
          fullAddress.split(',').slice(1).join(',').trim() ||
          'Indonesia';

        const key = `${title.toLowerCase()}-${cLat.toFixed(3)}-${cLon.toFixed(3)}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push({
            id: `arcgis-${idx}-${Date.now()}`,
            title,
            subtitle,
            lat: Number(cLat),
            lon: Number(cLon),
            mapQuery: `${cLat},${cLon}`,
          });
        }
      });
    }

    // Olah hasil Photon jika ada tambahan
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

        const key = `${title.toLowerCase()}-${Number(pLat).toFixed(3)}-${Number(pLon).toFixed(3)}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push({
            id: `photon-${props.osm_id || idx}-${idx}`,
            title,
            subtitle,
            lat: Number(pLat),
            lon: Number(pLon),
            mapQuery: `${pLat},${pLon}`,
          });
        }
      });
    }

    const finalResults = combined.slice(0, 7);
    if (finalResults.length > 0) {
      geoCache.set(cacheKey, finalResults);
    }

    return NextResponse.json({ results: finalResults });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
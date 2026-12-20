import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { t as require_leaflet_src } from "./vendor-map-Cie7P8Ey.js";
import { $ as Layers, H as Map$1, gt as Crosshair } from "./vendor-ui-w955mjLP.js";
import { l as require_react } from "./vendor-charts-DAthJ3pN.js";
import { M as useLanguage } from "./index-QR6csA99.js";
import { i as triggerAnchorNavigation, r as getCurrentUserCoords, t as buildNavigatorLinks } from "./navigation-BBbUozqM.js";
import { t as require_jsx_runtime } from "./vendor-react-DtrXlKma.js";
// src/components/YandexCityMap.tsx
var import_leaflet_src = /* @__PURE__ */ __toESM(require_leaflet_src(), 1);
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function createCityPinIcon(plannedCount, active) {
	const baseSize = plannedCount >= 10 ? 40 : plannedCount > 1 ? 34 : 30;
	const size = active ? baseSize + 5 : baseSize;
	const ringClass = active ? "scale-110 ring-4 ring-[#FF5F00]/35 bg-[#FF5F00] text-[#111214] border-white" : "bg-[#FF5F00] text-[#111214] border-white/90 hover:scale-105";
	return import_leaflet_src.default.divIcon({
		className: "yandex-placefest-pin",
		iconSize: [size, size],
		iconAnchor: [size / 2, size / 2],
		popupAnchor: [0, -(size / 2 + 4)],
		html: `<div class="flex h-full w-full items-center justify-center rounded-full border-2 font-mono text-xs font-extrabold shadow-lg transition-transform ${ringClass}">${plannedCount}</div>`
	});
}
var YandexCityMap = ({ events, hoveredEventId, onHoverEvent, onSelectEvent, isDark }) => {
	const { lang, t, formatDate, getFormatLabel, getCityName } = useLanguage();
	const containerRef = (0, import_react.useRef)(null);
	const mapRef = (0, import_react.useRef)(null);
	const tileLayersRef = (0, import_react.useRef)([]);
	const markersLayerRef = (0, import_react.useRef)(null);
	const markersByCityRef = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const onHoverRef = (0, import_react.useRef)(onHoverEvent);
	const onSelectRef = (0, import_react.useRef)(onSelectEvent);
	const [layerMode, setLayerMode] = (0, import_react.useState)("scheme");
	(0, import_react.useEffect)(() => {
		onHoverRef.current = onHoverEvent;
		onSelectRef.current = onSelectEvent;
	}, [onHoverEvent, onSelectEvent]);
	const cityGroups = (0, import_react.useMemo)(() => {
		const groups = /* @__PURE__ */ new Map();
		for (const ev of events) {
			const baseLat = Number(ev.lat);
			const baseLng = Number(ev.lng);
			const valid = Number.isFinite(baseLat) && Number.isFinite(baseLng);
			const lat = valid ? baseLat : 55.7558;
			const lng = valid ? baseLng : 37.6173;
			const cityName = getCityName(ev);
			const key = ev.city_id ? `city:${ev.city_id}` : `coord:${cityName.toLowerCase()}:${lat.toFixed(3)},${lng.toFixed(3)}`;
			const existing = groups.get(key);
			if (existing) existing.events.push(ev);
			else groups.set(key, {
				key,
				cityName,
				lat,
				lng,
				events: [ev]
			});
		}
		return Array.from(groups.values());
	}, [events, getCityName]);
	(0, import_react.useEffect)(() => {
		const el = containerRef.current;
		if (!el || mapRef.current) return;
		const map = import_leaflet_src.default.map(el, {
			crs: import_leaflet_src.default.CRS.EPSG3395,
			center: [55.7558, 37.6173],
			zoom: 4,
			minZoom: 2,
			maxZoom: 18,
			zoomControl: true,
			attributionControl: true
		});
		map.attributionControl.setPrefix("");
		const markersLayer = import_leaflet_src.default.layerGroup().addTo(map);
		mapRef.current = map;
		markersLayerRef.current = markersLayer;
		const ro = new ResizeObserver(() => {
			map.invalidateSize({ animate: false });
		});
		ro.observe(el);
		const timer = window.setTimeout(() => {
			map.invalidateSize({ animate: false });
		}, 120);
		return () => {
			window.clearTimeout(timer);
			ro.disconnect();
			map.remove();
			mapRef.current = null;
			markersLayerRef.current = null;
			tileLayersRef.current = [];
			markersByCityRef.current.clear();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		if (!map) return;
		for (const layer of tileLayersRef.current) map.removeLayer(layer);
		tileLayersRef.current = [];
		const yandexLang = lang === "en" ? "en_US" : "ru_RU";
		const attribution = lang === "en" ? "© Yandex Maps" : "© Яндекс Карты";
		if (layerMode === "scheme") {
			const schemeLayer = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=map&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18,
				attribution
			}).addTo(map);
			tileLayersRef.current.push(schemeLayer);
		} else {
			const satLayer = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=sat&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18,
				attribution
			}).addTo(map);
			const sklLayer = import_leaflet_src.default.tileLayer(`/api/v1/map/yandex-tile?l=skl&x={x}&y={y}&z={z}&lang=${yandexLang}`, {
				minZoom: 2,
				maxZoom: 18
			}).addTo(map);
			tileLayersRef.current.push(satLayer, sklLayer);
		}
	}, [lang, layerMode]);
	const fitAllCities = () => {
		const map = mapRef.current;
		if (!map || cityGroups.length === 0) return;
		if (cityGroups.length === 1) {
			map.setView([cityGroups[0].lat, cityGroups[0].lng], 10, { animate: true });
			return;
		}
		const bounds = import_leaflet_src.default.latLngBounds(cityGroups.map((g) => [g.lat, g.lng]));
		map.fitBounds(bounds, {
			padding: [42, 42],
			maxZoom: 12,
			animate: true
		});
	};
	(0, import_react.useEffect)(() => {
		const map = mapRef.current;
		const markersLayer = markersLayerRef.current;
		if (!map || !markersLayer) return;
		markersLayer.clearLayers();
		markersByCityRef.current.clear();
		for (const group of cityGroups) {
			const count = group.events.length;
			const eventIds = new Set(group.events.map((e) => e.id));
			const isActive = hoveredEventId !== null && eventIds.has(hoveredEventId);
			const marker = import_leaflet_src.default.marker([group.lat, group.lng], { icon: createCityPinIcon(count, isActive) });
			const popupRoot = document.createElement("div");
			popupRoot.className = "p-3.5 space-y-2.5";
			const headerRow = document.createElement("div");
			headerRow.className = "border-b border-black/10 pb-2";
			const cityTitle = document.createElement("div");
			cityTitle.className = "text-sm font-bold leading-snug";
			cityTitle.textContent = group.cityName;
			headerRow.appendChild(cityTitle);
			const countMeta = document.createElement("div");
			countMeta.className = "text-[11px] font-semibold text-[#FF5F00] mt-0.5";
			countMeta.textContent = `${t.catalog.mapPlannedPrefix} ${count}`;
			headerRow.appendChild(countMeta);
			popupRoot.appendChild(headerRow);
			const listWrap = document.createElement("div");
			listWrap.className = "max-h-56 overflow-y-auto space-y-2 pr-0.5";
			for (const ev of group.events) {
				const card = document.createElement("div");
				card.className = "rounded-xl border border-black/10 p-2 space-y-1";
				const meta = document.createElement("div");
				meta.className = "text-[10px] font-medium opacity-75";
				meta.textContent = `${getFormatLabel(ev.format)} · ${formatDate(ev.start_date)}`;
				card.appendChild(meta);
				const title = document.createElement("div");
				title.className = "text-xs font-bold leading-snug";
				title.textContent = ev.title;
				card.appendChild(title);
				if (ev.venue_address) {
					const addr = document.createElement("div");
					addr.className = "text-[10px] opacity-75 leading-snug";
					addr.textContent = ev.venue_address;
					card.appendChild(addr);
				}
				const btnRow = document.createElement("div");
				btnRow.className = "mt-1.5 flex items-center gap-1.5";
				const openBtn = document.createElement("button");
				openBtn.type = "button";
				openBtn.className = "flex-1 rounded-xl bg-[#FF5F00] px-2.5 py-1.5 text-[11px] font-bold text-[#111214] cursor-pointer hover:opacity-90 transition-opacity";
				openBtn.textContent = t.catalog.mapOpenEvent;
				openBtn.addEventListener("click", (e) => {
					e.stopPropagation();
					onSelectRef.current(ev.id);
				});
				btnRow.appendChild(openBtn);
				const routeBtn = document.createElement("button");
				routeBtn.type = "button";
				routeBtn.className = "rounded-xl border border-black/15 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer hover:border-[#FF5F00] transition-colors";
				routeBtn.textContent = t.catalog.mapBuildRoute;
				routeBtn.addEventListener("click", (e) => {
					e.stopPropagation();
					const tLat = Number(ev.venue_lat ?? ev.lat);
					const tLng = Number(ev.venue_lng ?? ev.lng);
					if (!Number.isFinite(tLat) || !Number.isFinite(tLng)) return;
					getCurrentUserCoords(2500).then((coords) => {
						const links = buildNavigatorLinks({
							lat: tLat,
							lng: tLng,
							address: ev.venue_address || group.cityName,
							title: ev.title,
							fromCoords: coords
						});
						triggerAnchorNavigation(links.primaryUrl);
					});
				});
				btnRow.appendChild(routeBtn);
				card.appendChild(btnRow);
				listWrap.appendChild(card);
			}
			popupRoot.appendChild(listWrap);
			marker.bindPopup(popupRoot, {
				closeButton: true,
				maxWidth: 280
			});
			marker.on("mouseover", () => onHoverRef.current(group.events[0] ?? null));
			marker.on("mouseout", () => onHoverRef.current(null));
			marker.on("click", () => onHoverRef.current(group.events[0] ?? null));
			marker.addTo(markersLayer);
			markersByCityRef.current.set(group.key, {
				marker,
				count,
				eventIds
			});
		}
		if (cityGroups.length === 1) map.setView([cityGroups[0].lat, cityGroups[0].lng], 10);
		else if (cityGroups.length > 1) {
			const bounds = import_leaflet_src.default.latLngBounds(cityGroups.map((g) => [g.lat, g.lng]));
			map.fitBounds(bounds, {
				padding: [42, 42],
				maxZoom: 12
			});
		}
	}, [cityGroups, lang]);
	(0, import_react.useEffect)(() => {
		for (const entry of markersByCityRef.current.values()) {
			const isHovered = hoveredEventId !== null && entry.eventIds.has(hoveredEventId);
			entry.marker.setIcon(createCityPinIcon(entry.count, isHovered));
			entry.marker.setZIndexOffset(isHovered ? 1e3 : 0);
		}
	}, [hoveredEventId]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex items-center rounded-full border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 p-0.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setLayerMode("scheme"),
					className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${layerMode === "scheme" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map$1, { className: "h-3.5 w-3.5" }), t.catalog.mapScheme]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setLayerMode("hybrid"),
					className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${layerMode === "hybrid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "h-3.5 w-3.5" }), t.catalog.mapHybrid]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: fitAllCities,
				className: "inline-flex items-center gap-1.5 rounded-full border border-slate-900/12 dark:border-white/20 bg-white/55 dark:bg-white/10 px-3 py-1 text-xs font-semibold text-foreground hover:border-brand transition-colors cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "h-3.5 w-3.5 text-brand" }), t.catalog.mapFitAll]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `yandex-map-host relative h-[360px] sm:h-[440px] lg:h-[500px] w-full overflow-hidden rounded-[20px] border border-white/50 dark:border-white/20 ${isDark && layerMode === "scheme" ? "yandex-dark-tiles" : ""}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				ref: containerRef,
				className: "h-full w-full"
			})
		})]
	});
};
export { YandexCityMap };

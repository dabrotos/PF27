// src/lib/navigation.ts
function detectNavigatorPlatform() {
	if (typeof navigator === "undefined") return {
		isIOS: false,
		isAndroid: false,
		isMobile: false
	};
	const ua = navigator.userAgent || "";
	const isIOS = /iPad|iPhone|iPod/i.test(ua) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
	const isAndroid = /Android/i.test(ua);
	return {
		isIOS,
		isAndroid,
		isMobile: isIOS || isAndroid
	};
}
function getCurrentUserCoords(timeoutMs = 3500) {
	if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
	return new Promise((resolve) => {
		let settled = false;
		const timer = window.setTimeout(() => {
			if (!settled) {
				settled = true;
				resolve(null);
			}
		}, timeoutMs + 250);
		navigator.geolocation.getCurrentPosition((pos) => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			resolve({
				lat: Number(pos.coords.latitude.toFixed(6)),
				lng: Number(pos.coords.longitude.toFixed(6))
			});
		}, () => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			resolve(null);
		}, {
			enableHighAccuracy: true,
			timeout: timeoutMs,
			maximumAge: 6e4
		});
	});
}
function buildNavigatorLinks(params) {
	const toLat = Number(params.lat.toFixed(6));
	const toLng = Number(params.lng.toFixed(6));
	const label = (params.address || params.title || "Venue").trim();
	const hasFrom = Boolean(params.fromCoords && Number.isFinite(params.fromCoords.lat) && Number.isFinite(params.fromCoords.lng));
	const fromLat = hasFrom ? Number(params.fromCoords.lat.toFixed(6)) : null;
	const fromLng = hasFrom ? Number(params.fromCoords.lng.toFixed(6)) : null;
	const rtextFrom = hasFrom ? `${fromLat},${fromLng}` : "";
	const yandexWebUrl = `https://yandex.ru/maps/?rtext=${encodeURIComponent(`${rtextFrom}~${toLat},${toLng}`)}&rtt=auto`;
	const yandexNaviUri = hasFrom ? `yandexnavi://build_route_on_map?lat_from=${fromLat}&lon_from=${fromLng}&lat_to=${toLat}&lon_to=${toLng}` : `yandexnavi://build_route_on_map?lat_to=${toLat}&lon_to=${toLng}`;
	const googleMapsUrl = hasFrom ? `https://www.google.com/maps/dir/?api=1&origin=${fromLat},${fromLng}&destination=${toLat},${toLng}&travelmode=driving` : `https://www.google.com/maps/dir/?api=1&destination=${toLat},${toLng}&travelmode=driving`;
	const appleMapsUrl = hasFrom ? `https://maps.apple.com/?saddr=${fromLat},${fromLng}&daddr=${toLat},${toLng}&dirflg=d` : `https://maps.apple.com/?daddr=${toLat},${toLng}&dirflg=d`;
	const geoUri = `geo:${toLat},${toLng}?q=${toLat},${toLng}(${encodeURIComponent(label)})`;
	const { isIOS, isAndroid } = detectNavigatorPlatform();
	return {
		yandexNaviUri,
		yandexWebUrl,
		googleMapsUrl,
		appleMapsUrl,
		geoUri,
		primaryUrl: isIOS ? appleMapsUrl : isAndroid ? geoUri : yandexWebUrl
	};
}
function triggerAnchorNavigation(url) {
	if (typeof document === "undefined") return;
	if (!/^(?:https?:\/\/|yandexnavi:\/\/|geo:)/i.test(url)) return;
	const a = document.createElement("a");
	a.href = url;
	a.rel = "noopener noreferrer";
	if (/^https?:\/\//i.test(url)) a.target = "_blank";
	a.style.display = "none";
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
}
export { triggerAnchorNavigation as i, detectNavigatorPlatform as n, getCurrentUserCoords as r, buildNavigatorLinks as t };

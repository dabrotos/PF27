const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/jspdf.es.min-BfpDm3pe.js","assets/rolldown-runtime-nwr4M8im.js","assets/index-QR6csA99.js","assets/vendor-react-DtrXlKma.js","assets/vendor-charts-DAthJ3pN.js","assets/vendor-ui-w955mjLP.js","assets/index-C7jIP5jL.css"])))=>i.map(i=>d[i]);
import { L as __vitePreload } from "./index-QR6csA99.js";
// src/lib/exportUtils.ts
function sanitizeFilename(input) {
	return input.toLowerCase().replace(/[^a-zа-яё0-9_-]+/gi, "_").replace(/^_+|_+$/g, "").slice(0, 60);
}
function escapeXml(str) {
	return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function colRef(colIdx) {
	let n = colIdx + 1;
	let s = "";
	while (n > 0) {
		const rem = (n - 1) % 26;
		s = String.fromCharCode(65 + rem) + s;
		n = Math.floor((n - 1) / 26);
	}
	return s;
}
var crcTable = (() => {
	const t = /* @__PURE__ */ new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();
function crc32(bytes) {
	let c = 0xffffffff;
	for (let i = 0; i < bytes.length; i++) c = c >>> 8 ^ crcTable[(c ^ bytes[i]) & 255];
	return (c ^ 0xffffffff) >>> 0;
}
function buildZip(entries) {
	const enc = new TextEncoder();
	const localChunks = [];
	const centralChunks = [];
	let offset = 0;
	for (const entry of entries) {
		const nameBytes = enc.encode(entry.name);
		const crc = crc32(entry.data);
		const size = entry.data.length;
		const lh = new Uint8Array(30 + nameBytes.length);
		const lv = new DataView(lh.buffer);
		lv.setUint32(0, 67324752, true);
		lv.setUint16(4, 20, true);
		lv.setUint16(6, 2048, true);
		lv.setUint16(8, 0, true);
		lv.setUint16(10, 0, true);
		lv.setUint16(12, 0, true);
		lv.setUint32(14, crc, true);
		lv.setUint32(18, size, true);
		lv.setUint32(22, size, true);
		lv.setUint16(26, nameBytes.length, true);
		lv.setUint16(28, 0, true);
		lh.set(nameBytes, 30);
		localChunks.push(lh, entry.data);
		const ch = new Uint8Array(46 + nameBytes.length);
		const cv = new DataView(ch.buffer);
		cv.setUint32(0, 33639248, true);
		cv.setUint16(4, 20, true);
		cv.setUint16(6, 20, true);
		cv.setUint16(8, 2048, true);
		cv.setUint16(10, 0, true);
		cv.setUint16(12, 0, true);
		cv.setUint16(14, 0, true);
		cv.setUint32(16, crc, true);
		cv.setUint32(20, size, true);
		cv.setUint32(24, size, true);
		cv.setUint16(28, nameBytes.length, true);
		cv.setUint16(30, 0, true);
		cv.setUint16(32, 0, true);
		cv.setUint16(34, 0, true);
		cv.setUint16(36, 0, true);
		cv.setUint32(38, 0, true);
		cv.setUint32(42, offset, true);
		ch.set(nameBytes, 46);
		centralChunks.push(ch);
		offset += lh.length + size;
	}
	const centralSize = centralChunks.reduce((a, b) => a + b.length, 0);
	const eocd = /* @__PURE__ */ new Uint8Array(22);
	const ev = new DataView(eocd.buffer);
	ev.setUint32(0, 0x6054b50, true);
	ev.setUint16(4, 0, true);
	ev.setUint16(6, 0, true);
	ev.setUint16(8, entries.length, true);
	ev.setUint16(10, entries.length, true);
	ev.setUint32(12, centralSize, true);
	ev.setUint32(16, offset, true);
	ev.setUint16(20, 0, true);
	const totalLen = offset + centralSize + eocd.length;
	const out = new Uint8Array(totalLen);
	let ptr = 0;
	for (const c of localChunks) {
		out.set(c, ptr);
		ptr += c.length;
	}
	for (const c of centralChunks) {
		out.set(c, ptr);
		ptr += c.length;
	}
	out.set(eocd, ptr);
	return out;
}
function exportToExcel(filenameBase, sheetName, headers, rows) {
	const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const allRows = [headers, ...rows];
	const enc = new TextEncoder();
	const sheetRowsXml = allRows.map((row, rIdx) => {
		const cells = row.map((cell, cIdx) => {
			const ref = `${colRef(cIdx)}${rIdx + 1}`;
			if (typeof cell === "number" && Number.isFinite(cell)) return `<c r="${ref}"><v>${cell}</v></c>`;
			return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(String(cell ?? ""))}</t></is></c>`;
		}).join("");
		return `<row r="${rIdx + 1}">${cells}</row>`;
	}).join("");
	const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;
	const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
	const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(sheetName.slice(0, 31) || "Отчёт")}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;
	const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;
	const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;
	const zipBytes = buildZip([
		{
			name: "[Content_Types].xml",
			data: enc.encode(contentTypes)
		},
		{
			name: "_rels/.rels",
			data: enc.encode(rels)
		},
		{
			name: "xl/workbook.xml",
			data: enc.encode(workbook)
		},
		{
			name: "xl/_rels/workbook.xml.rels",
			data: enc.encode(wbRels)
		},
		{
			name: "xl/worksheets/sheet1.xml",
			data: enc.encode(sheet1)
		}
	]);
	const blob = new Blob([zipBytes.buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `${sanitizeFilename(filenameBase)}_${dateStamp}.xlsx`;
	a.click();
	URL.revokeObjectURL(url);
}
function exportToCsv(filenameBase, headers, rows) {
	const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const escapeCell = (val) => {
		let s = String(val ?? "");
		if (typeof val === "string" && /^\s*[=+\-@\t\r]/.test(s)) s = `'${s}`;
		if (/[";\n\r,]/.test(s)) return `"${s.replace(/"/g, "\"\"")}"`;
		return s;
	};
	const lines = [headers.map(escapeCell).join(";"), ...rows.map((r) => r.map(escapeCell).join(";"))];
	const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `${sanitizeFilename(filenameBase)}_${dateStamp}.csv`;
	a.click();
	URL.revokeObjectURL(url);
}
async function exportToPdf(filenameBase, title, subtitle, headers, rows) {
	const { jsPDF } = await __vitePreload(async () => {
		const { jsPDF } = await import("./jspdf.es.min-BfpDm3pe.js");
		return { jsPDF };
	}, __vite__mapDeps([0,1,2,3,4,5,6]));
	const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	const scale = 2;
	const width = 1120;
	const rowHeight = 36;
	const headerHeight = 110;
	const tableHeaderHeight = 40;
	const maxRowsPerPage = 22;
	const doc = new jsPDF({
		orientation: "landscape",
		unit: "pt",
		format: "a4"
	});
	const pageWidth = doc.internal.pageSize.getWidth();
	const pageHeight = doc.internal.pageSize.getHeight();
	const chunks = [];
	for (let i = 0; i < Math.max(1, rows.length); i += maxRowsPerPage) chunks.push(rows.slice(i, i + maxRowsPerPage));
	chunks.forEach((chunk, pageIdx) => {
		if (pageIdx > 0) doc.addPage();
		const totalHeight = 150 + chunk.length * rowHeight + 48;
		const canvas = document.createElement("canvas");
		canvas.width = width * scale;
		canvas.height = Math.max(520, totalHeight) * scale;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.scale(scale, scale);
		ctx.fillStyle = "#FFFFFF";
		ctx.fillRect(0, 0, width, Math.max(520, totalHeight));
		ctx.fillStyle = "#0F172A";
		ctx.font = "bold 22px Manrope, sans-serif";
		ctx.fillText(title, 36, 46);
		ctx.fillStyle = "#475569";
		ctx.font = "13px Manrope, sans-serif";
		ctx.fillText(`${subtitle} · Сформировано: ${(/* @__PURE__ */ new Date()).toLocaleString("ru-RU")} · Стр. ${pageIdx + 1}/${chunks.length}`, 36, 72);
		ctx.strokeStyle = "#E2E8F0";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(36, 90);
		ctx.lineTo(1084, 90);
		ctx.stroke();
		const tableW = 1048;
		const colW = tableW / Math.max(1, headers.length);
		ctx.fillStyle = "#F1F5F9";
		ctx.fillRect(36, headerHeight, tableW, tableHeaderHeight);
		ctx.fillStyle = "#0F172A";
		ctx.font = "bold 12px Manrope, sans-serif";
		headers.forEach((h, colIdx) => {
			ctx.fillText(String(h).slice(0, 26), 46 + colIdx * colW, 135);
		});
		ctx.font = "12px Manrope, sans-serif";
		chunk.forEach((row, rIdx) => {
			const y = 150 + rIdx * rowHeight;
			if (rIdx % 2 === 1) {
				ctx.fillStyle = "#F8FAFC";
				ctx.fillRect(36, y, tableW, rowHeight);
			}
			ctx.strokeStyle = "#E2E8F0";
			ctx.beginPath();
			ctx.moveTo(36, y + rowHeight);
			ctx.lineTo(1084, y + rowHeight);
			ctx.stroke();
			ctx.fillStyle = "#1E293B";
			row.forEach((cell, colIdx) => {
				ctx.fillText(String(cell ?? "—").slice(0, 28), 46 + colIdx * colW, y + 23);
			});
		});
		const imgData = canvas.toDataURL("image/png");
		const ratio = Math.min(pageWidth / width, pageHeight / Math.max(520, totalHeight));
		doc.addImage(imgData, "PNG", 16, 16, width * ratio - 32, Math.max(520, totalHeight) * ratio - 32);
	});
	doc.save(`${sanitizeFilename(filenameBase)}_${dateStamp}.pdf`);
}
export { exportToCsv, exportToExcel, exportToPdf };

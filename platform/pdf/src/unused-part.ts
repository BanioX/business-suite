// Origin: BanioX/Randen apps/web/src/ui/pdf/unused-part.ts @ e0f0907 — adapted: named for the suite, the edition points its bundler here
/**
 * Stands in for the optional parts of jsPDF that this package never uses: html2canvas (HTML into a
 * PDF), canvg with core-js (SVG into a PDF) and DOMPurify. An edition points its bundler at this
 * file for the three names (`resolve.alias`, as the gallery does), so about 380 kB stay out of the
 * bundle and the offline cache. Should jsPDF ever ask for one of them, it gets nothing and fails
 * with its own message. This package draws vectors and bitmaps only, never HTML or SVG.
 */
export default undefined;

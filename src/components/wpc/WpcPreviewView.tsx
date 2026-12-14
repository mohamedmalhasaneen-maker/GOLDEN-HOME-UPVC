import React from 'react';
import {
  FileText,
  Download,
  ArrowRight,
  Printer,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import jspdf from 'jspdf';
import * as htmlToImage from 'html-to-image';
import html2canvas from 'html2canvas';
import {
  CustomerInfo,
  WpcAddonId,
  WpcCalculationSummary,
  WpcDoorCalculated,
  WpcPricingConfig,
} from '../../types';
import { BRAND_LOGO_URL, GOLDEN_HOME_PHONES, WPC_ADDON_DEFS } from '../../constants';
import { getWpcAddonPrice } from '../../utils/wpcCalculations';

interface WpcPreviewViewProps {
  customer: CustomerInfo;
  summary: WpcCalculationSummary;
  pricing: WpcPricingConfig;
  quoteNumber?: string;
  formatCurrency: (value: number) => string;
  onBackToWpc: () => void;
}

const BASE_PAGE_WIDTH = 794;
const A4_MIN_HEIGHT = 1123;
const DOORS_PER_PAGE = 9;

const FALLBACK_LOGO_DATA_URL =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="136" height="136" viewBox="0 0 136 136">' +
      '<rect width="136" height="136" rx="24" fill="#141414"/>' +
      '</svg>'
  );

const TRANSPARENT_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

let cachedWpcLogoPromise: Promise<string> | null = null;

function getSafeWpcLogoDataUrl(): Promise<string> {
  if (cachedWpcLogoPromise) return cachedWpcLogoPromise;
  cachedWpcLogoPromise = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(FALLBACK_LOGO_DATA_URL);
      return;
    }
    let settled = false;
    const finish = (val: string) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = window.setTimeout(() => finish(FALLBACK_LOGO_DATA_URL), 4000);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const maxDim = 240;
        const natW = img.naturalWidth || 240;
        const natH = img.naturalHeight || 240;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const targetW = Math.max(1, Math.round(natW * scale));
        const targetH = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(FALLBACK_LOGO_DATA_URL);
          return;
        }
        ctx.fillStyle = '#141414';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        finish(dataUrl && dataUrl.startsWith('data:image/') ? dataUrl : FALLBACK_LOGO_DATA_URL);
      } catch {
        finish(FALLBACK_LOGO_DATA_URL);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      finish(FALLBACK_LOGO_DATA_URL);
    };
    img.src = BRAND_LOGO_URL;
  });
  return cachedWpcLogoPromise;
}

function getWpcAddonLabel(id: WpcAddonId): string {
  return WPC_ADDON_DEFS.find((d) => d.id === id)?.name || id;
}

export const WpcPreviewView: React.FC<WpcPreviewViewProps> = ({
  customer,
  summary,
  pricing,
  quoteNumber: quoteNumberProp,
  formatCurrency,
  onBackToWpc,
}) => {
  const [isExporting, setIsExporting] = React.useState(false);
  const [pdfError, setPdfError] = React.useState<string | null>(null);
  const [safeLogoSrc, setSafeLogoSrc] = React.useState<string>(BRAND_LOGO_URL);
  const [currentPage, setCurrentPage] = React.useState(0);

  const stageContainerRef = React.useRef<HTMLDivElement>(null);
  const exportContainerRef = React.useRef<HTMLDivElement>(null);
  const pageRefs = React.useRef<Record<number, HTMLElement | null>>({});

  const [scaleRatio, setScaleRatio] = React.useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    const initW = Math.max(200, document.documentElement?.clientWidth || window.innerWidth);
    return Math.min(1.15, initW / BASE_PAGE_WIDTH);
  });
  const [pageHeights, setPageHeights] = React.useState<Record<number, number>>({});

  React.useEffect(() => {
    let active = true;
    void getSafeWpcLogoDataUrl().then((url) => {
      if (active && url) setSafeLogoSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const fallbackWpcQuoteNumber = React.useMemo(() => {
    const today = new Date();
    const random = Math.floor(100 + Math.random() * 900);
    return `WPC-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}-${random}`;
  }, []);
  const wpcQuoteNumber = quoteNumberProp || fallbackWpcQuoteNumber;

  const doorPages = React.useMemo(() => {
    const list = summary.doorsCalculated;
    if (list.length === 0) return [[] as WpcDoorCalculated[]];
    const chunks: WpcDoorCalculated[][] = [];
    for (let i = 0; i < list.length; i += DOORS_PER_PAGE) {
      chunks.push(list.slice(i, i + DOORS_PER_PAGE));
    }
    return chunks;
  }, [summary.doorsCalculated]);

  const totalPages = doorPages.length;

  React.useEffect(() => {
    if (currentPage >= totalPages) {
      setCurrentPage(Math.max(0, totalPages - 1));
    }
  }, [totalPages, currentPage]);

  const measureAndComputeScale = React.useCallback(() => {
    const stageEl = stageContainerRef.current;
    if (!stageEl || stageEl.clientWidth === 0) return;
    const computed = window.getComputedStyle(stageEl);
    const padLeft = parseFloat(computed.paddingLeft) || 0;
    const padRight = parseFloat(computed.paddingRight) || 0;
    const availW = Math.max(200, Math.floor(stageEl.clientWidth - padLeft - padRight));

    const measuredHeights: Record<number, number> = {};
    (Object.entries(pageRefs.current) as [string, HTMLElement | null][]).forEach(([idxStr, el]) => {
      if (el && el.offsetHeight > 0) {
        measuredHeights[Number(idxStr)] = Math.max(A4_MIN_HEIGHT, el.offsetHeight);
      }
    });
    setPageHeights((prev) => ({ ...prev, ...measuredHeights }));
    setScaleRatio(availW / BASE_PAGE_WIDTH);
  }, []);

  React.useLayoutEffect(() => {
    measureAndComputeScale();
    const ro = new ResizeObserver(measureAndComputeScale);
    if (stageContainerRef.current) ro.observe(stageContainerRef.current);
    window.addEventListener('resize', measureAndComputeScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureAndComputeScale);
    };
  }, [measureAndComputeScale, summary, customer, currentPage]);

  const handleDownloadWpcPdf = async () => {
    if (isExporting) return;
    setPdfError(null);
    setIsExporting(true);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 90)));
    });

    try {
      const container = exportContainerRef.current;
      if (!container) {
        setPdfError('تعذر تجهيز قالب تصدير WPC، يرجى المحاولة مرة أخرى.');
        return;
      }

      const targets = Array.from(container.querySelectorAll<HTMLElement>('.wpc-export-page'));
      if (targets.length === 0) {
        setPdfError('لا توجد صفحات متاحة للتصدير حالياً.');
        return;
      }

      const pdf = new jspdf('p', 'mm', 'a4');
      const pdfPageW = 210;
      const pdfPageH = 297;

      for (let i = 0; i < targets.length; i++) {
        const pageEl = targets[i];
        const elW = pageEl.offsetWidth || BASE_PAGE_WIDTH;
        const elH = pageEl.offsetHeight || A4_MIN_HEIGHT;

        let imgData: string;
        try {
          imgData = await htmlToImage.toJpeg(pageEl, {
            width: elW,
            height: elH,
            quality: 0.95,
            backgroundColor: '#ffffff',
            pixelRatio: 2,
            cacheBust: false,
            imagePlaceholder: TRANSPARENT_PIXEL_PNG,
          });
        } catch {
          const canvas = await html2canvas(pageEl, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true,
            allowTaint: false,
            logging: false,
            width: elW,
            height: elH,
          });
          imgData = canvas.toDataURL('image/jpeg', 0.95);
        }

        if (i > 0) pdf.addPage();
        const renderH = Math.min(pdfPageH, (elH * pdfPageW) / elW);
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfPageW, renderH, undefined, 'FAST');
      }

      const clientNameClean = (customer.name || 'عميل').trim().replace(/\s+/g, '_');
      const blob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `عرض_سعر_أبواب_WPC_GOLDEN_HOME_${clientNameClean}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    } catch {
      setPdfError('تعذر إنشاء ملف PDF لأبواب WPC، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExporting(false);
    }
  };

  const renderWpcPage = (
    pageDoors: WpcDoorCalculated[],
    pageIdx: number,
    mode: 'screen' | 'export' | 'print'
  ) => {
    const isFirstPage = pageIdx === 0;
    const isLastPage = pageIdx === totalPages - 1;
    const displayDate = customer.date || new Date().toISOString().split('T')[0];

    return (
      <article
        key={`${mode}-wpc-page-${pageIdx}`}
        ref={
          mode === 'screen'
            ? (el) => {
                pageRefs.current[pageIdx] = el;
              }
            : undefined
        }
        dir="rtl"
        data-wpc-quote-page={pageIdx + 1}
        style={{
          width: `${BASE_PAGE_WIDTH}px`,
          height: `${A4_MIN_HEIGHT}px`,
          minHeight: `${A4_MIN_HEIGHT}px`,
          maxHeight: `${A4_MIN_HEIGHT}px`,
          padding: '22px 32px',
          overflow: 'hidden',
        }}
        className={`pdf-paper-sheet quotation-page-sheet flex flex-col justify-between bg-white text-[#0F172A] box-border ${
          mode === 'screen' ? 'border-b border-slate-200 shadow-xs' : ''
        } ${mode === 'export' ? 'wpc-export-page' : ''} ${
          mode === 'print' && !isLastPage ? 'quotation-page-break' : ''
        }`}
      >
        <div className="w-full box-border">
          {isFirstPage ? (
            <>
              {/* Brand & Customer Header */}
              <div className="flex flex-row items-stretch justify-between gap-5 pb-3 border-b-[3px] border-[#0F172A]">
                <div className="flex-1 min-w-0 flex flex-col justify-between text-right">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={
                        mode === 'export'
                          ? safeLogoSrc.startsWith('data:')
                            ? safeLogoSrc
                            : FALLBACK_LOGO_DATA_URL
                          : safeLogoSrc
                      }
                      alt="GOLDEN HOME Logo"
                      className="w-[64px] h-[64px] rounded-2xl border-2 border-[#0F172A] bg-[#141414] object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <h1 className="text-[24px] font-black text-[#0F172A] leading-tight">
                        GOLDEN HOME
                      </h1>
                      <p className="text-[#9A6E1B] font-black text-xs mt-0.5">
                        عرض سعر مستقل — أبواب WPC المقاومة للماء والرطوبة
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-bold mt-1.5 tabular-nums">
                        <span>
                          التاريخ: <strong className="font-mono text-[#0F172A]">{displayDate}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          رقم العرض: <strong className="font-mono text-[#0F172A]">{wpcQuoteNumber}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="w-[300px] shrink-0 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-right space-y-1">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <h3 className="text-[11px] font-extrabold text-slate-500">بيانات العميل</h3>
                    <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                      صفحة {pageIdx + 1} من {totalPages}
                    </span>
                  </div>
                  <div className="space-y-0.5 text-[11.5px] leading-snug">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-semibold shrink-0">اسم العميل:</span>
                      <span className="font-extrabold text-[#0F172A] text-left break-words min-w-0">
                        {customer.name?.trim() || 'عميل GOLDEN HOME الموقر'}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-semibold shrink-0">رقم الهاتف:</span>
                      <span className="font-bold text-[#0F172A] font-mono tabular-nums" dir="ltr">
                        {customer.phone?.trim() || 'غير محدد'}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-semibold shrink-0">الموقع:</span>
                      <span className="font-bold text-[#0F172A] text-left break-words min-w-0">
                        {customer.address?.trim() || 'بناءً على مقاسات العميل'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="my-2 text-right text-slate-600 leading-snug text-[11px]">
                يتشرف <strong className="text-[#0F172A] font-extrabold">GOLDEN HOME</strong> بتقديم عرض سعر مستقل تماماً لبنود <strong className="text-[#0F172A] font-extrabold">أبواب WPC</strong> بالأسعار والمواصفات المختارة أدناه (منفصل كلياً عن أي بنود شبابيك أو أبواب UPVC).
              </p>
            </>
          ) : (
            <div className="flex items-center justify-between gap-4 pb-2.5 mb-2 border-b-[3px] border-[#0F172A]">
              <div className="flex items-center gap-3">
                <img
                  src={
                    mode === 'export'
                      ? safeLogoSrc.startsWith('data:')
                        ? safeLogoSrc
                        : FALLBACK_LOGO_DATA_URL
                      : safeLogoSrc
                  }
                  alt="GOLDEN HOME Logo"
                  className="w-12 h-12 rounded-xl border-2 border-[#0F172A] bg-[#141414] object-contain"
                />
                <div>
                  <h2 className="text-lg font-black text-[#0F172A]">GOLDEN HOME · أبواب WPC</h2>
                  <p className="text-xs font-bold text-slate-600">
                    العميل: {customer.name?.trim() || 'عميل GOLDEN HOME الموقر'}
                  </p>
                </div>
              </div>
              <div className="text-left text-xs font-bold text-slate-600 tabular-nums">
                <div>
                  رقم العرض: <span className="font-mono text-[#0F172A]">{wpcQuoteNumber}</span>
                </div>
                <div>
                  صفحة {pageIdx + 1} من {totalPages}
                </div>
              </div>
            </div>
          )}

          {/* WPC Doors Table */}
          <div className="my-2 border-2 border-[#0F172A] rounded-xl overflow-hidden box-border">
            <table className="w-full table-fixed border-collapse text-right text-xs">
              <colgroup>
                <col className="w-[34px]" />
                <col className="w-[128px]" />
                <col className="w-[106px]" />
                <col className="w-[144px]" />
                <col className="w-[160px]" />
                <col className="w-[50px]" />
                <col className="w-[108px]" />
              </colgroup>
              <thead>
                <tr className="bg-[#0F172A] text-white border-b border-[#0F172A] font-extrabold text-[11px]">
                  <th className="py-2 px-1 text-center border-l border-slate-700">م</th>
                  <th className="py-2 px-2 border-l border-slate-700">بيان الباب</th>
                  <th className="py-2 px-2 text-center border-l border-slate-700">المقاس والأبعاد</th>
                  <th className="py-2 px-2 border-l border-slate-700">الباقة الأساسية</th>
                  <th className="py-2 px-2 border-l border-slate-700">الإضافات المختارة</th>
                  <th className="py-2 px-1 text-center border-l border-slate-700">العدد</th>
                  <th className="py-2 px-2 text-left">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {pageDoors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 font-bold text-sm">
                      لا توجد أبواب WPC مضافة في عرض السعر حالياً
                    </td>
                  </tr>
                ) : (
                  pageDoors.map((door, idxInPage) => {
                    const globalIdx = pageIdx * DOORS_PER_PAGE + idxInPage;
                    const isInclusive = door.packageType === 'inclusive';
                    return (
                      <tr key={door.id} className="border-b border-slate-200 align-middle">
                        <td className="py-2.5 px-1 text-center font-mono font-bold text-slate-500 border-l border-slate-100 tabular-nums">
                          {String(globalIdx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-2 border-l border-slate-100 font-extrabold text-[#0F172A] break-words">
                          {door.title}
                        </td>
                        <td className="py-2.5 px-2 text-center border-l border-slate-100 font-bold text-[#0F172A] tabular-nums">
                          <div>{door.sizePreset === 'custom' ? 'مقاس خاص' : 'قياسي'}</div>
                          <div className="font-mono text-[11px] text-slate-600" dir="ltr">
                            {door.displayWidth} × {door.displayHeight} cm
                          </div>
                          {door.standardSizePrice > 0 && (
                            <div className="text-[10px] text-amber-800 font-mono">
                              +{formatCurrency(door.standardSizePrice)}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 border-l border-slate-100 text-[10.5px] leading-snug">
                          <div className="font-extrabold text-[#0F172A]">
                            {isInclusive ? 'شامل النقل والتركيب والإكسسوارات' : 'بدون نقل أو تركيب أو إكسسوارات'}
                          </div>
                          <div className="text-slate-600 font-mono font-bold tabular-nums mt-0.5">
                            {formatCurrency(door.basePackagePrice)} / باب
                          </div>
                        </td>
                        <td className="py-2.5 px-2 border-l border-slate-100 text-[10px] leading-snug text-slate-700 font-bold">
                          {door.effectiveAddons.length > 0 ? (
                            <div className="space-y-0.5">
                              {door.effectiveAddons.map((id) => (
                                <div key={id} className="flex items-center justify-between gap-1">
                                  <span>· {getWpcAddonLabel(id)}</span>
                                  <span className="font-mono text-[#0F172A] tabular-nums whitespace-nowrap shrink-0">
                                    +{formatCurrency(getWpcAddonPrice(id, pricing))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">بدون إضافات</span>
                          )}
                        </td>
                        <td className="py-2.5 px-1 text-center font-mono font-black text-[#0F172A] border-l border-slate-100 tabular-nums">
                          {door.quantity}
                        </td>
                        <td className="py-2.5 px-2 text-left tabular-nums">
                          <div className="font-black text-[#0F172A] font-mono text-[11.5px]">
                            {formatCurrency(door.lineTotal)}
                          </div>
                          {door.quantity > 1 && (
                            <div className="text-[9.5px] text-slate-500 font-mono font-bold mt-0.5">
                              ({formatCurrency(door.unitTotal)} × {door.quantity})
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Financial Summary & Specs on Final Page */}
          {isLastPage && (
            <>
              <div className="mt-3 bg-[#0F172A] text-white rounded-xl py-3 px-4 flex items-center justify-between gap-4 print:bg-slate-100 print:text-[#0F172A] print:border-2 print:border-[#0F172A] tabular-nums">
                <div>
                  <h4 className="font-black text-[15px] leading-tight text-white print:text-[#0F172A]">
                    الإجمالي المستقل لعرض سعر أبواب WPC
                  </h4>
                  <p className="text-slate-300 print:text-slate-600 text-[10.5px] mt-0.5 font-bold">
                    عدد البنود: {summary.doorsCalculated.length} · إجمالي عدد الأبواب: {summary.totalDoorsCount} · لا يشمل أي بنود UPVC
                  </p>
                </div>
                <div className="text-left shrink-0">
                  <span className="text-[10px] text-[#FACC15] print:text-slate-600 font-extrabold block">
                    صافي إجمالي أبواب WPC
                  </span>
                  <span
                    data-testid="wpc-preview-grand-total"
                    className="text-xl font-black font-mono text-[#FACC15] print:text-[#0F172A]"
                  >
                    {formatCurrency(summary.totalPrice)}
                  </span>
                </div>
              </div>

              <div className="mt-3 border-t border-slate-200 pt-2.5 text-right terms-block">
                <h3 className="text-[10.5px] font-extrabold text-slate-500 mb-1">
                  مواصفات وضمان أبواب WPC من GOLDEN HOME
                </h3>
                <div className="grid grid-cols-2 gap-x-5 gap-y-1 text-[10.5px] text-slate-600 leading-snug">
                  <p><strong className="text-[#0F172A]">· مقاومة المياه والحشرات:</strong> أبواب WPC مقاومة للماء والرطوبة بنسبة 100% ومضادة للتسوس والنمل.</p>
                  <p><strong className="text-[#0F172A]">· العزل والمتانة:</strong> عزل حراري وصوتي ممتاز مع تحمل عالٍ للاستخدام اليومي في الغرف والحمامات.</p>
                  <p><strong className="text-[#0F172A]">· الباقة المختارة:</strong> يُطبّق النقل والتركيب والإكسسوارات وفق الباقة الموضحة لكل باب بالجدول.</p>
                  <p><strong className="text-[#0F172A]">· المعاينة الهندسية:</strong> يتم تأكيد المقاسات النهائية بالموقع قبل التشغيل والتصنيع.</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Signatures & Footer */}
        <div className="w-full pt-2 mt-2">
          {isLastPage && (
            <div className="grid grid-cols-2 gap-8 text-center text-xs font-bold border-t border-slate-200 pt-2.5 mb-2 signatures-block">
              <div>
                <p className="text-slate-500 mb-4 font-extrabold text-[10.5px]">توقيع واعتماد العميل</p>
                <div className="border-b border-dashed border-slate-400 w-44 mx-auto" />
                <p className="text-[#0F172A] text-[11.5px] font-extrabold mt-1 truncate">
                  {customer.name?.trim() || 'العميل المحترم'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 mb-4 font-extrabold text-[10.5px]">اعتماد GOLDEN HOME</p>
                <div className="border-b border-dashed border-slate-400 w-44 mx-auto" />
                <p className="text-[#0F172A] font-extrabold text-[11.5px] mt-1">إدارة شركة GOLDEN HOME</p>
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-500 font-bold tabular-nums">
            <div className="flex items-center gap-2" dir="ltr">
              <span>© {new Date().getFullYear()} GOLDEN HOME · WPC DOORS</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#0F172A]">
                {GOLDEN_HOME_PHONES[0].display} / {GOLDEN_HOME_PHONES[1].display}
              </span>
            </div>
            <div className="text-[#0F172A] font-extrabold">
              صفحة {pageIdx + 1} من {totalPages}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="wpc-quote-preview"
      data-testid="wpc-preview-view"
      className="w-full max-w-full min-w-0 box-border flex flex-col bg-white border-y border-slate-300/90 print:bg-white print:border-none"
      dir="rtl"
    >
      {/* Executive Control Bar */}
      <div className="quote-preview-header bg-[#171717] text-white border-b-2 border-[#D6AD55] px-3 py-3 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="glass-icon-dark p-1.5 rounded-lg text-[#D6AD55] shrink-0 hidden sm:inline-flex items-center justify-center">
            <FileText size={16} />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-lg font-black text-white leading-tight truncate">
              معاينة عرض سعر أبواب WPC
            </h2>
            <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-300 mt-0.5 tabular-nums">
              <span className="font-mono text-[#D6AD55] font-bold">{wpcQuoteNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{summary.totalDoorsCount} {summary.totalDoorsCount === 1 ? 'باب' : 'أبواب'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#F1DDAA] font-black">{formatCurrency(summary.totalPrice)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToWpc}
            data-testid="wpc-back-to-calc-btn"
            className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <ArrowRight size={14} />
            <span>تعديل أبواب WPC</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Printer size={14} />
            <span>طباعة</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWpcPdf}
            disabled={isExporting}
            data-testid="wpc-download-pdf-btn"
            className="min-h-[40px] px-4 sm:px-5 rounded-xl bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {isExporting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-[#171717] border-t-transparent rounded-full animate-spin shrink-0" />
                <span>جاري تجهيز PDF...</span>
              </>
            ) : (
              <>
                <Download size={15} className="shrink-0" />
                <span>تنزيل PDF أبواب WPC</span>
              </>
            )}
          </button>
        </div>
      </div>

      {pdfError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-bold text-red-800 print:hidden">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="text-red-600 shrink-0" />
            <span>{pdfError}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadWpcPdf}
              className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={12} />
              <span>إعادة المحاولة</span>
            </button>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              aria-label="إغلاق تنبيه PDF"
              className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="bg-[#171717] text-slate-200 border-b border-white/10 px-4 py-2 flex items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-white/10 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronRight size={14} />
              <span>السابق</span>
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages - 1}
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1.5 rounded-lg bg-white/10 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft size={14} />
            </button>
          </div>
          <span className="text-xs font-bold tabular-nums">
            صفحة {currentPage + 1} من {totalPages}
          </span>
        </div>
      )}

      {/* Screen Preview Stage */}
      <div
        ref={stageContainerRef}
        className="w-full max-w-full min-w-0 overflow-x-clip box-border p-0 flex flex-col items-center justify-start print:hidden"
      >
        {[Math.min(currentPage, totalPages - 1)].map((pageIdx) => {
          const naturalH = pageHeights[pageIdx] || A4_MIN_HEIGHT;
          const scaledW = Math.max(1, Math.round(BASE_PAGE_WIDTH * scaleRatio));
          const scaledH = Math.max(1, Math.ceil(naturalH * scaleRatio));
          return (
            <div
              key={`wpc-sizer-${pageIdx}`}
              dir="ltr"
              className="relative mx-auto box-border shrink-0 overflow-hidden"
              style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${BASE_PAGE_WIDTH}px`,
                  transformOrigin: '0 0',
                  transform: `scale(${scaleRatio})`,
                }}
              >
                {renderWpcPage(doorPages[pageIdx], pageIdx, 'screen')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Print Container */}
      <div className="hidden print:block quotation-print-container w-full">
        {doorPages.map((pageDoors, idx) => renderWpcPage(pageDoors, idx, 'print'))}
      </div>

      {/* Offscreen Export Container */}
      {isExporting && (
        <div
          aria-hidden="true"
          dir="ltr"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: 0,
            height: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: -50,
          }}
          className="print:hidden"
        >
          <div
            ref={exportContainerRef}
            style={{ width: `${BASE_PAGE_WIDTH}px`, backgroundColor: '#ffffff' }}
          >
            {doorPages.map((pageDoors, idx) => renderWpcPage(pageDoors, idx, 'export'))}
          </div>
        </div>
      )}
    </section>
  );
};

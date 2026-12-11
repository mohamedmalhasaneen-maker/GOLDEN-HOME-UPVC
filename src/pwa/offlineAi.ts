import { Addon, Profile } from '../types';
import { GLASS_TYPES, OPENING_TYPES } from '../constants';

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function tryCalculateQuickEstimate(
  query: string,
  profiles: Record<string, Profile>,
  addons: Record<string, Addon>
): string | null {
  // Detect dimension pattern like 120x150 or 120 × 150 or 120 * 150 or 120 في 150
  const dimMatch = query.match(/(\d+(?:\.\d+)?)\s*(?:x|\*|×|في)\s*(\d+(?:\.\d+)?)/i);
  if (!dimMatch) return null;

  const w = parseFloat(dimMatch[1]);
  const h = parseFloat(dimMatch[2]);
  if (!w || !h || w <= 0 || h <= 0) return null;

  let area = (w * h) / 10000;
  let minApplied = false;
  if (area < 1.0) {
    area = 1.0;
    minApplied = true;
  }

  const profileList = Object.values(profiles);
  const matchedProfile = profileList.find((p) => {
    const pNorm = normalizeArabic(p.name);
    return (
      (query.includes('نيولاين') && p.id === 'newline') ||
      (query.includes('بريمير') && p.id === 'premier') ||
      (query.includes('كرافت') && p.id === 'craftline') ||
      (query.includes('وينتك') && p.id === 'wintech') ||
      (query.includes('wintech') && p.id === 'wintech') ||
      (query.includes('برولاين') && p.id === 'proline') ||
      (query.includes('برو لاين') && p.id === 'proline') ||
      (query.includes('كومبن') && p.id === 'kompen') ||
      pNorm.split(' ').some((wPart) => wPart.length >= 4 && query.includes(wPart))
    );
  });

  if (matchedProfile) {
    const baseTotal = Math.round(area * matchedProfile.price);
    const withPleated = Math.round(area * (matchedProfile.price + (addons.pleated?.price || 850)));
    return [
      `حساب تقديري فوري (من البيانات المحلية المحفوظة):`,
      `• المقاس: **${w} × ${h} سم** → المساحة المحتسبة: **${area.toFixed(2)} م²**${minApplied ? ' (تم تطبيق الحد الأدنى 1.0 م²)' : ''}`,
      `• القطاع: **${matchedProfile.name}** (${matchedProfile.price.toLocaleString('en-US')} ج.م/م²)`,
      `• التكلفة الأساسية التقديرية: **${baseTotal.toLocaleString('en-US')} ج.م**`,
      `• مع سلك بليسيه للحشرات: **${withPleated.toLocaleString('en-US')} ج.م**`,
      `\nيمكنك إدخال المقاس في الحاسبة مباشرة وإضافة الزجاج أو الإكسسوارات وحفظ العرض بدون إنترنت!`
    ].join('\n');
  }

  const minP = Math.min(...profileList.map((p) => p.price));
  const maxP = Math.max(...profileList.map((p) => p.price));
  return [
    `حساب المساحة الفوري لمقاس **${w} × ${h} سم**:`,
    `• المساحة المحتسبة: **${area.toFixed(2)} م²**${minApplied ? ' (الحد الأدنى 1.0 م²)' : ''}`,
    `• التكلفة التقديرية تتراوح بين **${Math.round(area * minP).toLocaleString('en-US')} ج.م** و **${Math.round(area * maxP).toLocaleString('en-US')} ج.م** حسب نوع القطاع.`,
    `\nللحساب التفصيلي الدقيق أضف البند في الحاسبة المتاحة أمامك الآن.`
  ].join('\n');
}

export function getOfflineAiReply(
  question: string,
  profiles: Record<string, Profile>,
  addons: Record<string, Addon>
): string {
  const q = normalizeArabic(question);

  // 1. Check dimension-based calculation first
  const calcAnswer = tryCalculateQuickEstimate(q, profiles, addons);
  if (calcAnswer) {
    return `${calcAnswer}\n\n*(وضع عدم الاتصال — الإجابات الذكية المتقدمة تتطلب اتصالاً بالإنترنت)*`;
  }

  const profileLines = Object.values(profiles)
    .map((p) => `• **${p.name}**: ${p.price.toLocaleString('en-US')} ج.م / م²`)
    .join('\n');

  const addonLines = Object.values(addons)
    .slice(0, 8)
    .map((a) => {
      if (a.id === 'panda') return `• **${a.name}**: سعر المتر × 1.5`;
      return a.isFlat
        ? `• **${a.name}**: +${a.price.toLocaleString('en-US')} ج.م ${a.unit || 'للقطعة'}`
        : `• **${a.name}**: +${a.price.toLocaleString('en-US')} ج.م / م²`;
    })
    .join('\n');

  // 2. Prices & Profiles
  if (
    q.includes('سعر') ||
    q.includes('اسعار') ||
    q.includes('تكلفه') ||
    q.includes('قطاع') ||
    q.includes('بروفايل') ||
    q.includes('وينتك') ||
    q.includes('نيولاين') ||
    q.includes('بريمير') ||
    q.includes('كومبن') ||
    q.includes('كرافت') ||
    q.includes('برولاين')
  ) {
    return [
      `أهلاً بك يا فندم في **GOLDEN HOME**! هذه أحدث أسعار قطاعات UPVC المحفوظة محلياً لديك (شاملة التصنيع والإكسسوار والتركيب):`,
      profileLines,
      `\nلو حابب تحسب مقاس معين فوراً، اكتب المقاس (مثلاً: 120×150 وينتك) أو استخدم الحاسبة التفاعلية مباشرة.`,
      `*(أنت تعمل الآن في الوضع المحلي بدون إنترنت — الردود المتقدمة بالذكاء الاصطناعي تتطلب اتصالاً بالإنترنت)*`,
    ].join('\n\n');
  }

  // 3. Pleated screen vs Blackout & Addons
  if (
    q.includes('سلك') ||
    q.includes('بليسيه') ||
    q.includes('بلاك') ||
    q.includes('اضاف') ||
    q.includes('باندا') ||
    q.includes('قلاب') ||
    q.includes('دبل')
  ) {
    return [
      `إليك تفاصيل الإضافات وأنظمة السلك والبلاك أوت في **GOLDEN HOME**:`,
      `• **سلك بليسيه للحشرات**: ${addons.pleated?.price || 850} ج.م / م² — يحمي من الحشرات مع تهوية ممتازة.`,
      `• **بلاك أوت + سلك بليسيه**: ${addons.blackout?.price || 1600} ج.م / م² — باقة متكاملة لعزل الضوء الكامل والحماية من الحشرات.`,
      `• **زجاج دبل جلاس**: ${addons.doubleGlass?.price || 850} ج.م / م² — لعزل مضاعف للحرارة والصوت.`,
      `\nباقي الإضافات المحفوظة:\n${addonLines}`,
      `\n*(الرد من قاعدة المعرفة المحلية بدون إنترنت)*`,
    ].join('\n');
  }

  // 4. Glass & Opening systems
  if (q.includes('زجاج') || q.includes('فتح') || q.includes('جرار') || q.includes('مفصلي') || q.includes('ثابت')) {
    return [
      `يتوفر في **GOLDEN HOME** الخيارات التالية:`,
      `**أنواع الزجاج:** ${GLASS_TYPES.join('، ')}.`,
      `**أنظمة الفتح:** ${OPENING_TYPES.join('، ')}.`,
      `\nيمكنك تجربة أي اختيار في الحاسبة ومشاهدة الرسم الهندسي التفاعلي للشباك أو الباب مباشرة حتى بدون إنترنت!`,
    ].join('\n\n');
  }

  // 5. Inspection, Contact, Calculation how-to
  if (q.includes('معاينه') || q.includes('تواصل') || q.includes('رقم') || q.includes('هاتف') || q.includes('واتساب') || q.includes('عنوان')) {
    return [
      `نعم يا فندم! نقدم في **GOLDEN HOME** معاينة فنية مجانية لرفع المقاسات بدقة.`,
      `• أرقام المبيعات والواتساب المباشر: **01096692130** أو **01010892690**.`,
      `• يمكنك أيضاً تسجيل بيانات العميل والبنود الآن بدون إنترنت وحفظ العرض، وسيتم مزامنته تلقائياً بمجرد عودة الاتصال.`,
    ].join('\n\n');
  }

  if (q.includes('حساب') || q.includes('احسب') || q.includes('مساحه') || q.includes('ازاي') || q.includes('كيف')) {
    return [
      `طريقة حساب التكلفة في حاسبة **GOLDEN HOME**:`,
      `1️⃣ المساحة = (العرض × الارتفاع) ÷ 10000 بالمتر المربع (بحد أدنى 1.0 م² للقطعة الواحدة).`,
      `2️⃣ السعر الأساسي = المساحة × سعر المتر للقطاع المختار.`,
      `3️⃣ الإجمالي النهائي = السعر الأساسي + إضافات المتر (مثل السلك أو الدبل جلاس) + الإضافات المقطوعة للقطعة × الكمية.`,
      `\nالحاسبة تعمل بالكامل الآن بدون إنترنت ويمكنك إصدار معاينة عرض السعر PDF مباشرة!`,
    ].join('\n\n');
  }

  // Default friendly offline response
  return [
    `أهلاً بك يا فندم في **GOLDEN HOME**! أنت حالياً في **وضع العمل بدون إنترنت**، وأنا أساعدك من قاعدة المعرفة والأسعار المحفوظة محلياً:`,
    `• يمكنك السؤال عن **أسعار القطاعات** أو **سلك البليسيه والبلاك أوت** أو **أنواع الزجاج والفتح** أو كتابة مقاس مثل **(120×150 وينتك)** لحساب السعر فوراً.`,
    `• للاستشارات المتقدمة عبر الذكاء الاصطناعي يرجى إعادة الاتصال بالإنترنت، أو التواصل هاتفياً على **01096692130** / **01010892690**.`,
  ].join('\n\n');
}

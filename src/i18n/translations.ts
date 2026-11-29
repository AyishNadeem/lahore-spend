export type Lang = 'en' | 'ur';

export interface GlossaryEntry {
  termEn: string;
  termUr: string;
  plainEn: string;
  plainUr: string;
  exampleEn: string;
}

export const GLOSSARY_TERMS: GlossaryEntry[] = [
  {
    termEn: 'GS Number (Annual Development Programme)',
    termUr: 'جی ایس نمبر (سالانہ ترقیاتی پروگرام)',
    plainEn:
      'The serial number assigned to each capital scheme inside the official Punjab ADP Budget Book. It lets citizens look up the exact line item in the published PDF.',
    plainUr:
      'پنجاب کے سرکاری سالانہ ترقیاتی بجٹ (ADP) میں ہر منصوبے کو دیا جانے والا سلسلہ نمبر، جس کی مدد سے شہری اصل سرکاری دستاویز میں منصوبہ تلاش کر سکتے ہیں۔',
    exampleEn: 'Example: GS 199 (Nawaz Sharif Cancer Institute, Lahore).',
  },
  {
    termEn: 'Un-Approved Scheme / Token Allocation',
    termUr: 'غیر منظور شدہ منصوبہ / ٹوکن رقم',
    plainEn:
      'A scheme included in the budget book before formal PC-I technical approval. Spending usually starts only after the competent forum approves the PC-I.',
    plainUr:
      'ایسا منصوبہ جسے بجٹ کتاب میں شامل تو کیا گیا ہو لیکن ابھی اس کی باضابطہ تکنیکی منظوری (PC-I) باقی ہو۔ عام طور پر خرچ منظوری کے بعد شروع ہوتا ہے۔',
    exampleEn: 'Example: Revamping of OPD at Mayo Hospital (listed Un-Approved).',
  },
  {
    termEn: 'PC-I Revised (Cost Revision)',
    termUr: 'نظرثانی شدہ پی سی ون (لاگت میں تبدیلی)',
    plainEn:
      'Planning Commission Form-I is the core project blueprint. When scope, land cost, or prices change across budget years, the Total Estimated Cost is revised in a newer ADP book.',
    plainUr:
      'پی سی ون کسی ترقیاتی منصوبے کا بنیادی تخمینہ اور نقشہ ہوتا ہے۔ اگر زمین، تعمیراتی مواد یا دائرہ کار بدل جائے تو نظرثانی شدہ تخمینہ اگلے سال کے بجٹ میں شائع ہوتا ہے۔',
    exampleEn: 'Tracked in our Year-over-Year Diff tab by comparing FY 2025–26 and FY 2026–27 books.',
  },
  {
    termEn: 'Accumulated Expenditure vs. FY Provision',
    termUr: 'اب تک کا کل خرچ بمقابلہ رواں سال کا بجٹ',
    plainEn:
      'Accumulated Expenditure is what was already spent up to June 2026. FY 2026–27 Provision (Capital + Revenue) is the slice budgeted for this single fiscal year.',
    plainUr:
      'اب تک کا کل خرچ وہ رقم ہے جو جون 2026 تک خرچ ہو چکی، جبکہ رواں سال کا بجٹ صرف مالی سال 27-2026 کے لیے مختص حصہ ظاہر کرتا ہے۔',
    exampleEn: 'Shown visually in the 3-part lifecycle bar on every ADP row.',
  },
  {
    termEn: 'Throw-Forward (Remaining Cost)',
    termUr: 'بقیہ لاگت (آئندہ برسوں کا تخمینہ)',
    plainEn:
      'The remaining estimated balance needed in future years after subtracting prior expenditure and this year’s budget provision from the Total Estimated Cost.',
    plainUr:
      'منصوبے کی کل تخمینہ لاگت میں سے پچھلا خرچ اور رواں سال کا بجٹ نکالنے کے بعد وہ بقیہ رقم جو آئندہ مالی سالوں میں درکار ہوگی۔',
    exampleEn: 'Shown as the light stone segment on the right of each ADP lifecycle bar.',
  },
  {
    termEn: 'Single Stage One / Two Envelope',
    termUr: 'سنگل اسٹیج ون / ٹو انویلوپ طریقہ کار',
    plainEn:
      'Under Punjab Procurement Rules, One Envelope opens technical and price bids together; Two Envelope checks technical eligibility first before opening financial bids.',
    plainUr:
      'پنجاب پروکیورمنٹ رولز کے تحت ون انویلوپ میں فنی اور مالی بولیاں اکٹھی کھلتی ہیں، جبکہ ٹو انویلوپ میں پہلے فنی اہلیت اور بعد میں قیمت دیکھی جاتی ہے۔',
    exampleEn: 'Used across PSCA, LDA, and LWMC notices.',
  },
  {
    termEn: 'Bid Security (Earnest Money)',
    termUr: 'بڈ سیکیورٹی (زرِ ضمانت)',
    plainEn:
      'A refundable bank guarantee or deposit submitted by bidders to confirm serious participation before contract award.',
    plainUr:
      'بولی میں حصہ لینے والی کمپنیوں کی جانب سے جمع کرائی جانے والی قابلِ واپسی بینک ضمانت تاکہ سنجیدہ شرکت یقینی بنائی جا سکے۔',
    exampleEn: 'Example: PKR 150,000 for PSCA Endpoint Security tender.',
  },
  {
    termEn: 'e-PADS (Punjab e-Procurement)',
    termUr: 'ای پیڈز (پنجاب ای پروکیورمنٹ نظام)',
    plainEn:
      'The official electronic procurement system used by Punjab agencies like LDA and WASA for publishing digital tender notices and receiving online bids.',
    plainUr:
      'حکومتِ پنجاب کا سرکاری آن لائن خریداری نظام جہاں ایل ڈی اے اور واسا جیسے ادارے ٹینڈر شائع کرتے اور آن لائن بولیاں وصول کرتے ہیں۔',
    exampleEn: 'Portal: ep.punjab.gov.pk.',
  },
  {
    termEn: 'Recurrent vs. Development Budget (ADP)',
    termUr: 'روزمرہ بجٹ بمقابلہ ترقیاتی بجٹ (ADP)',
    plainEn:
      'Recurrent (Current) Expenditure pays everyday salaries, pensions, utilities, and hospital medicines. ADP Capital Schemes cover new construction, roads, drainage, and upgrades, typically only a quarter to a third of total spending.',
    plainUr:
      'روزمرہ (Recurrent) بجٹ میں تنخواہیں، پنشنز، بجلی اور اسپتالوں کی ادویات شامل ہیں، جبکہ ترقیاتی بجٹ (ADP) صرف نئی سڑکوں، عمارتوں اور نکاسی آب کے منصوبوں کے لیے ہوتا ہے۔',
    exampleEn: 'FY 2026–27 Punjab: PKR 1,962.9B Current vs. PKR 752.0B ADP.',
  },
  {
    termEn: '1st Lowest Evaluated / Responsive Bidder',
    termUr: 'پہلا کم ترین اہل بولی دہندہ',
    plainEn:
      'The firm that passed mandatory technical checks and quoted the lowest evaluated price in a published Final Evaluation Report PDF. Being lowest evaluated precedes final contract signing.',
    plainUr:
      'وہ کمپنی جس نے تکنیکی شرائط پوری کرنے کے بعد سب سے کم قیمت کی بولی دی ہو۔ حتمی معاہدہ عام طور پر اسی جائزہ رپورٹ کے بعد طے پاتا ہے۔',
    exampleEn: 'Indexed across stored evaluation PDFs in our Contractor Registry.',
  },
];

export const UI_COPY = {
  en: {
    brand: 'Lahore Spend',
    nav: {
      overview: 'Summary',
      explore: 'Explore',
      records: 'Records',
      map: 'Map',
      analytics: 'Insights',
      contractors: 'Contractors',
      tenders: 'Tenders',
      schemes: 'Schemes',
    },
    downloadCsv: 'CSV',
    kicker: 'Lahore · verified public records',
    heroTitle: 'Public money in Lahore, in plain language',
    heroLead:
      'A personal side project that puts published Lahore ADP schemes, tenders, and bid evaluations in one place so you can follow a budget line to a related contract trail when the public record allows it.',
    researchQuestionLabel: 'What this site tries to answer',
    researchQuestion:
      'For Lahore capital projects, can someone follow a published budget scheme to a related tender, and to bidder or PDF details when those are published?',
    disclaimerShort:
      'Not an investigation, accusation, or political campaign. Listing a project, cost change, or bidder does not imply wrongdoing, irregularity, or endorsement.',
    disclaimerFull:
      'Lahore Spend is an independent, non-commercial side project to help residents explore already-published Government of Punjab documents (tenders, evaluation PDFs, and ADP books). It is not affiliated with any political party, agency, or campaign. It does not investigate, allege, or imply corruption, misconduct, or wrongdoing. Neutral status labels and source links are for reading public records, not for scoring departments or firms. Always verify figures against the original PDFs and portals.',
    glossaryBtn: 'Glossary',
    printBtn: 'Print brief',
    langToggleLabel: 'اردو',
    summaryHeading: 'At a glance',
    sectorHeading: 'Spending by sector',
    mapHeading: 'Map & localities',
    insightsHeading: 'Trends & disclosure',
    tendersHeading: 'Tenders & evaluations',
    schemesHeading: 'ADP schemes ledger',
    dataNotesHeading: 'Data notes & sources',
    methodsHeading: 'Methods & scope',
    methodsLink: 'Methods',
    footerTagline: 'Independent side project · not political · not an investigation',
    statuses: {
      Advertised: 'Advertised',
      Awarded: 'Awarded',
      Budgeted: 'Budgeted',
      Published: 'Published',
      Unknown: 'Status unknown',
    },
    tehsils: {
      All: 'All Lahore Areas',
      'Lahore City': 'Lahore City Tehsil',
      'Model Town': 'Model Town Tehsil',
      Cantt: 'Cantt Tehsil',
      Shalimar: 'Shalimar Tehsil',
      Raiwind: 'Raiwind Tehsil',
      'Lahore District-Wide': 'District-Wide (Unspecified Locality)',
    } as Record<string, string>,
  },
  ur: {
    brand: 'لاہور اسپینڈ',
    nav: {
      overview: 'خلاصہ',
      explore: 'تلاش',
      records: 'ریکارڈز',
      map: 'نقشہ',
      analytics: 'تجزیہ',
      contractors: 'ٹھیکیدار',
      tenders: 'ٹینڈرز',
      schemes: 'اسکیمیں',
    },
    downloadCsv: 'CSV',
    kicker: 'لاہور · مصدقہ سرکاری ریکارڈ',
    heroTitle: 'لاہور کا سرکاری پیسہ، سادہ زبان میں',
    heroLead:
      'ایک ذاتی سائیڈ پراجیکٹ جو لاہور کے شائع شدہ ٹینڈرز، بولی جائزوں اور ADP منصوبوں کو ایک جگہ دکھاتا ہے۔',
    researchQuestionLabel: 'What this site tries to answer',
    researchQuestion:
      'For Lahore capital projects, can someone follow a published budget scheme to a related tender, and to bidder or PDF details when those are published?',
    disclaimerShort:
      'یہ کوئی تفتیش، الزام یا سیاسی مہم نہیں۔ کسی منصوبے، لاگت کی تبدیلی یا بولی دہندہ کا اندراج بدعنوانی، بے ضابطگی یا تائید نہیں بتاتا۔',
    disclaimerFull:
      'لاہور اسپینڈ ایک آزاد، غیر تجارتی سائیڈ پراجیکٹ ہے جو حکومتِ پنجاب کے پہلے سے شائع دستاویزات (ٹینڈرز، جائزہ PDFs، ADP کتابیں) عام شہریوں کے لیے سادہ شکل میں دکھاتا ہے۔ یہ کسی سیاسی جماعت، ادارے یا مہم سے وابستہ نہیں۔ یہ تفتیش نہیں کرتا اور بدعنوانی یا غلطی کا الزام نہیں لگاتا۔ غیر جانبدار حیثیت اور ماخذ لنکس صرف عوامی ریکارڈ پڑھنے کے لیے ہیں، محکمے یا کمپنیوں کو سکور کرنے کے لیے نہیں۔ ہمیشہ اصل PDF اور پورٹل سے تصدیق کریں۔',
    glossaryBtn: 'لغت',
    printBtn: 'پرنٹ',
    langToggleLabel: 'English',
    summaryHeading: 'ایک نظر میں',
    sectorHeading: 'شعبہ وار اخراجات',
    mapHeading: 'نقشہ اور علاقے',
    insightsHeading: 'رجحان اور شفافیت',
    tendersHeading: 'ٹینڈرز اور جائزے',
    schemesHeading: 'ADP اسکیمیں',
    dataNotesHeading: 'ڈیٹا نوٹس اور ذرائع',
    methodsHeading: 'Methods & scope',
    methodsLink: 'Methods',
    footerTagline: 'آزاد سائیڈ پراجیکٹ · غیر سیاسی · تفتیش نہیں',
    statuses: {
      Advertised: 'مشتہر شدہ',
      Awarded: 'ایوارڈ / منظور شدہ',
      Budgeted: 'بجٹ مختص',
      Published: 'شائع شدہ',
      Unknown: 'حیثیت غیر واضح',
    },
    tehsils: {
      All: 'پورا لاہور (تمام علاقے)',
      'Lahore City': 'تحصیل لاہور سٹی',
      'Model Town': 'تحصیل ماڈل ٹاؤن',
      Cantt: 'تحصیل کینٹ',
      Shalimar: 'تحصیل شالیمار',
      Raiwind: 'تحصیل رائیونڈ',
      'Lahore District-Wide': 'ضلع بھر (مخصوص علاقہ درج نہیں)',
    } as Record<string, string>,
  },
} as const;

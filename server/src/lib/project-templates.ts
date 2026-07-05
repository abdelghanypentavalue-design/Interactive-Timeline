export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  layout_style: 'horizontal' | 'vertical' | 'corporate' | 'exhibition' | 'museum' | 'story';
  theme: {
    primary_color: string;
    secondary_color: string;
    background_color: string;
    text_color: string;
    accent_color: string;
    font_family_en: string;
    font_family_ar: string;
    animation_style: string;
  };
  settings: {
    splash_enabled?: boolean;
    featured_carousel_enabled?: boolean;
    highlights_reel_enabled?: boolean;
    autoplay_enabled?: boolean;
  };
  categories?: Array<{ name_en: string; name_ar: string; color: string }>;
  events?: Array<{
    title_en: string;
    title_ar: string;
    description_en: string;
    description_ar: string;
    year: number;
    event_color: string;
    is_featured?: boolean;
    category_index?: number;
  }>;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'blank',
    name: 'Blank',
    description: 'Empty timeline — add your own structure',
    layout_style: 'horizontal',
    theme: {
      primary_color: '#2D1B4E',
      secondary_color: '#6B3FA0',
      background_color: '#0F0A1A',
      text_color: '#FFFFFF',
      accent_color: '#9D6FD9',
      font_family_en: 'Inter',
      font_family_ar: 'Cairo',
      animation_style: 'smooth',
    },
    settings: {},
  },
  {
    id: 'corporate',
    name: 'Corporate History',
    description: 'Company milestones, departments, and leadership story',
    layout_style: 'corporate',
    theme: {
      primary_color: '#1A2B4A',
      secondary_color: '#2E5AAC',
      background_color: '#0D1526',
      text_color: '#F5F7FA',
      accent_color: '#4A90D9',
      font_family_en: 'Inter',
      font_family_ar: 'Cairo',
      animation_style: 'smooth',
    },
    settings: { featured_carousel_enabled: true, autoplay_enabled: true },
    categories: [
      { name_en: 'Leadership', name_ar: 'القيادة', color: '#2E5AAC' },
      { name_en: 'Innovation', name_ar: 'الابتكار', color: '#4A90D9' },
    ],
    events: [
      {
        title_en: 'Company Founded',
        title_ar: 'تأسيس الشركة',
        description_en: 'The beginning of our journey.',
        description_ar: 'بداية رحلتنا.',
        year: 2010,
        event_color: '#2E5AAC',
        is_featured: true,
        category_index: 0,
      },
      {
        title_en: 'Major Product Launch',
        title_ar: 'إطلاق منتج رئيسي',
        description_en: 'A turning point for the business.',
        description_ar: 'نقطة تحول للأعمال.',
        year: 2018,
        event_color: '#4A90D9',
        category_index: 1,
      },
      {
        title_en: 'Global Expansion',
        title_ar: 'التوسع العالمي',
        description_en: 'Opening new markets worldwide.',
        description_ar: 'فتح أسواق جديدة حول العالم.',
        year: 2024,
        event_color: '#6BA3E8',
        category_index: 1,
      },
    ],
  },
  {
    id: 'museum',
    name: 'Museum & Heritage',
    description: 'Exhibitions, archives, and cultural storytelling',
    layout_style: 'museum',
    theme: {
      primary_color: '#3D2914',
      secondary_color: '#8B6914',
      background_color: '#1A1208',
      text_color: '#F5EDE0',
      accent_color: '#C9A227',
      font_family_en: 'Inter',
      font_family_ar: 'Cairo',
      animation_style: 'fade',
    },
    settings: { highlights_reel_enabled: true },
    categories: [
      { name_en: 'Exhibitions', name_ar: 'المعارض', color: '#8B6914' },
      { name_en: 'Archives', name_ar: 'الأرشيف', color: '#C9A227' },
    ],
    events: [
      {
        title_en: 'Grand Opening',
        title_ar: 'الافتتاح الكبير',
        description_en: 'Welcome visitors to our collection.',
        description_ar: 'نرحب بالزوار في مجموعتنا.',
        year: 1995,
        event_color: '#8B6914',
        is_featured: true,
        category_index: 0,
      },
      {
        title_en: 'Restoration Project',
        title_ar: 'مشروع الترميم',
        description_en: 'Preserving heritage for future generations.',
        description_ar: 'الحفاظ على التراث للأجيال القادمة.',
        year: 2015,
        event_color: '#C9A227',
        category_index: 1,
      },
    ],
  },
  {
    id: 'exhibition',
    name: 'Exhibition & Event',
    description: 'Splash intro, carousel, and booth-ready layout',
    layout_style: 'exhibition',
    theme: {
      primary_color: '#1E0A3C',
      secondary_color: '#7C3AED',
      background_color: '#0A0514',
      text_color: '#FFFFFF',
      accent_color: '#A78BFA',
      font_family_en: 'Inter',
      font_family_ar: 'Cairo',
      animation_style: 'slide',
    },
    settings: {
      splash_enabled: true,
      featured_carousel_enabled: true,
      highlights_reel_enabled: true,
      autoplay_enabled: true,
    },
    events: [
      {
        title_en: 'Opening Night',
        title_ar: 'ليلة الافتتاح',
        description_en: 'Highlights from the launch event.',
        description_ar: 'أبرز لحظات حفل الإطلاق.',
        year: 2026,
        event_color: '#7C3AED',
        is_featured: true,
      },
      {
        title_en: 'Keynote Highlights',
        title_ar: 'أبرز الكلمة الرئيسية',
        description_en: 'Speakers and announcements.',
        description_ar: 'المتحدثون والإعلانات.',
        year: 2026,
        event_color: '#A78BFA',
        is_featured: true,
      },
    ],
  },
];

export function getTemplate(id: string | undefined): ProjectTemplate | undefined {
  if (!id) return PROJECT_TEMPLATES[0];
  return PROJECT_TEMPLATES.find((t) => t.id === id);
}

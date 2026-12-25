export type ThemeId = 'madina' | 'sufi' | 'midnight' | 'broadcast' | 'modern';

export interface ThemeConfig {
  id: ThemeId;
  nameMl: string;
  nameEn: string;
  badgeMl: string;
  badgeEn: string;
  previewColor: string;
  accentColor: string;
  descriptionMl: string;
  descriptionEn: string;
  isDark: boolean;
}

export const APP_THEMES: Record<ThemeId, ThemeConfig> = {
  madina: {
    id: 'madina',
    nameMl: 'റോയൽ മദീന',
    nameEn: 'Royal Madina',
    badgeMl: 'എമറാൾഡ് & ബ്രാസ്',
    badgeEn: 'Obsidian Emerald & Brass',
    previewColor: '#0C1510',
    accentColor: '#C9A44C',
    descriptionMl: 'മസ്ജിദുന്നബവിയുടെ എമറാൾഡ് പ്രൗഢിയും പുരാതന സ്വർണ്ണ മിനുക്കവും ചേർന്ന ഫ്ലാഗ്ഷിപ്പ് ശൈലി.',
    descriptionEn: 'Flagship dark obsidian-emerald sanctuary paired with brushed antique brass.',
    isDark: true
  },
  sufi: {
    id: 'sufi',
    nameMl: 'സാൻഡൽവുഡ് ഐവറി',
    nameEn: 'Sandalwood Ivory',
    badgeMl: 'എഡിറ്റോറിയൽ ലൈറ്റ്',
    badgeEn: 'Warm Parchment Light',
    previewColor: '#F8F4EC',
    accentColor: '#9A7426',
    descriptionMl: 'ക്ലാസിക് കയ്യെഴുത്തു ഗ്രന്ഥങ്ങളുടെ തെളിമയും ചന്ദന വർണ്ണവും നിറഞ്ഞ ഡേ മോഡ്.',
    descriptionEn: 'Daylight parchment canvas inspired by heritage Kerala manuscripts.',
    isDark: false
  },
  midnight: {
    id: 'midnight',
    nameMl: 'തഹജ്ജുദ് നൈറ്റ്',
    nameEn: 'Tahajjud Midnight',
    badgeMl: 'പ്യുവർ OLED ഡാർക്ക്',
    badgeEn: 'Deep OLED & Amber',
    previewColor: '#040505',
    accentColor: '#DEB95B',
    descriptionMl: 'രാത്രി വൈകിയുള്ള ശാന്തമായ ശ്രവണത്തിനായി കണ്ണുകൾക്ക് സുഖമേകുന്ന OLED ഡാർക്ക് മോഡ്.',
    descriptionEn: 'Ultra-deep obsidian canvas engineered for serene late-night listening.',
    isDark: true
  },
  broadcast: {
    id: 'broadcast',
    nameMl: 'സ്റ്റുഡിയോ ചാർക്കോൾ',
    nameEn: 'Studio Charcoal',
    badgeMl: 'അക്കോസ്റ്റിക് സ്റ്റുഡിയോ',
    badgeEn: 'Charcoal & Vermilion',
    previewColor: '#111315',
    accentColor: '#E0474B',
    descriptionMl: 'ബ്രോഡ്കാസ്റ്റ് കൺസോളുകളുടെ മിനിമൽ ചാർക്കോൾ ഫിനിഷും ക്രിംസൺ ആക്സന്റും.',
    descriptionEn: 'Minimalist acoustic studio finish accented with warm broadcast vermilion.',
    isDark: true
  },
  modern: {
    id: 'modern',
    nameMl: 'ആർക്കിടെക്ചറൽ സ്ലേറ്റ്',
    nameEn: 'Architectural Slate',
    badgeMl: 'മിനിമൽ സ്ലേറ്റ്',
    badgeEn: 'Slate & Sapphire',
    previewColor: '#0F1726',
    accentColor: '#73A8F0',
    descriptionMl: 'ശാന്തമായ മിഡ്‌നൈറ്റ് നീലയും സിൽവർ-സഫയർ നിറങ്ങളും ചേർന്ന ആധുനിക ശൈലി.',
    descriptionEn: 'Crisp contemporary midnight slate with restrained sapphire highlights.',
    isDark: true
  }
};

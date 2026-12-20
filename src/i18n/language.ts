import { LanguageCode } from '@railmapgen/rmg-translate';

const LANGUAGE_CODES = new Set<string>(['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko']);

const isLanguageCode = (language: string | null): language is LanguageCode =>
    language !== null && LANGUAGE_CODES.has(language);

const getLanguageFromLocale = (locale: string): LanguageCode | undefined => {
    const normalizedLocale = locale.toLowerCase().replace('_', '-');
    const [primaryLanguage, ...subtags] = normalizedLocale.split('-');

    if (primaryLanguage === 'zh') {
        return subtags.some(subtag => ['tw', 'hk', 'mo', 'hant'].includes(subtag)) ? 'zh-Hant' : 'zh-Hans';
    }

    return isLanguageCode(primaryLanguage) ? primaryLanguage : undefined;
};

export const getInitialLanguage = (systemLanguages: readonly string[], savedLanguage: string | null): LanguageCode => {
    if (isLanguageCode(savedLanguage)) return savedLanguage;

    return (
        systemLanguages
            .map(getLanguageFromLocale)
            .find((language): language is LanguageCode => language !== undefined) ?? 'en'
    );
};

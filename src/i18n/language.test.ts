import { describe, expect, it } from 'vitest';
import { getInitialLanguage } from './language';

describe('getInitialLanguage', () => {
    it('uses a saved language preference when available', () => {
        expect(getInitialLanguage(['ja-JP'], 'ko')).toBe('ko');
    });

    it.each([
        ['en-US', 'en'],
        ['zh-CN', 'zh-Hans'],
        ['zh-TW', 'zh-Hant'],
        ['ja-JP', 'ja'],
        ['ko-KR', 'ko'],
    ])('maps system locale %s to %s', (locale, expected) => {
        expect(getInitialLanguage([locale], null)).toBe(expected);
    });

    it('uses the first supported language from the system preference list', () => {
        expect(getInitialLanguage(['fr-FR', 'ja-JP', 'zh-CN'], null)).toBe('ja');
    });

    it('falls back to English if no supported system language is found', () => {
        expect(getInitialLanguage(['fr-FR', 'de-DE'], null)).toBe('en');
    });
});

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CityCode, Theme } from '../../constants/constants';
import { render } from '../../test-utils';
import RmgPaletteAppClip from './rmg-palette-app-clip';

const THEME: Theme = [CityCode.Shanghai, 'line-1', '#123456', MonoColour.white];

vi.mock('@aurouscia/au-color-picker', () => ({ AuColorPicker: {} }));
vi.mock('vue', () => ({
    createApp: vi.fn(() => ({
        mount: (element: HTMLElement) => {
            element.innerHTML = '<button type="button">au picker</button>';
        },
        unmount: vi.fn(),
    })),
}));

describe('RmgPaletteAppClip', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: () =>
                    Promise.resolve([
                        {
                            id: 'line-1',
                            name: { en: 'Line 1', 'zh-Hans': '1号线' },
                            colour: '#123456',
                            fg: MonoColour.white,
                        },
                        {
                            id: 'line-2',
                            name: { en: 'Line 2', 'zh-Hans': '2号线' },
                            colour: '#654321',
                            fg: MonoColour.black,
                        },
                    ]),
            })
        );
    });

    it('loads a built-in palette and applies a selected theme', async () => {
        const onClose = vi.fn();
        const onSelect = vi.fn();
        render(<RmgPaletteAppClip isOpen defaultTheme={THEME} onClose={onClose} onSelect={onSelect} />);

        await waitFor(() => expect(screen.getByRole('button', { name: 'Line 2' })).toBeInTheDocument());
        fireEvent.click(screen.getByRole('button', { name: 'Line 2' }));
        fireEvent.click(screen.getByRole('button', { name: 'confirm' }));

        expect(onSelect).toHaveBeenCalledWith([CityCode.Shanghai, 'line-2', '#654321', MonoColour.black]);
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('mounts the au-color-picker and allows foreground selection', () => {
        const onSelect = vi.fn();
        render(
            <RmgPaletteAppClip
                isOpen
                defaultTheme={[CityCode.Other, 'other', '#1677ff', MonoColour.white]}
                onClose={vi.fn()}
                onSelect={onSelect}
            />
        );

        expect(screen.getByRole('button', { name: 'au picker' })).toBeInTheDocument();
        fireEvent.click(screen.getByText('Black'));
        fireEvent.click(screen.getByRole('button', { name: 'confirm' }));

        expect(onSelect).toHaveBeenCalledWith([CityCode.Other, 'other', '#1677ff', MonoColour.black]);
    });
});

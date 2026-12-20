import { act, fireEvent, screen, waitFor } from '@testing-library/react';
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
                            id: '001',
                            name: '上海',
                            entries: [
                                { id: 'e0', name: 'Line 1', colour: '#123456', fg: MonoColour.white },
                                { id: 'e1', name: 'Line 2', colour: '#654321', fg: MonoColour.black },
                            ],
                        },
                        {
                            id: '016',
                            name: '杭州',
                            entries: [{ id: 'e0', name: 'Line 1', colour: '#123456', fg: MonoColour.white }],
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
        expect(fetch).toHaveBeenCalledWith(
            expect.stringMatching(/palette-resources\/collections\.json$/),
            expect.objectContaining({ signal: expect.any(AbortSignal) })
        );
        fireEvent.click(screen.getByRole('button', { name: 'Line 2' }));
        fireEvent.click(screen.getByRole('button', { name: 'confirm' }));

        expect(onSelect).toHaveBeenCalledWith([CityCode.Other, '001:e1', '#654321', MonoColour.black]);
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('loads other city palettes from same-origin bundled resources', async () => {
        render(<RmgPaletteAppClip isOpen defaultTheme={THEME} onClose={vi.fn()} onSelect={vi.fn()} />);
        expect(await screen.findByRole('option', { name: '杭州' })).toBeInTheDocument();
        fireEvent.change(screen.getByRole('combobox'), { target: { value: '016' } });

        await waitFor(() =>
            expect(fetch).toHaveBeenCalledWith(
                expect.stringMatching(/palette-resources\/collections\.json$/),
                expect.objectContaining({ signal: expect.any(AbortSignal) })
            )
        );
        expect(await screen.findByRole('button', { name: 'Line 1' })).toBeInTheDocument();
    });

    it('mounts the au-color-picker and allows foreground selection', async () => {
        const onSelect = vi.fn();
        render(
            <RmgPaletteAppClip
                isOpen
                defaultTheme={[CityCode.Other, 'other', '#1677ff', MonoColour.white]}
                onClose={vi.fn()}
                onSelect={onSelect}
            />
        );

        await screen.findByRole('option', { name: '上海' });
        expect(screen.getByRole('button', { name: 'au picker' })).toBeInTheDocument();
        act(() => fireEvent.click(screen.getByText('Black')));
        fireEvent.click(screen.getByRole('button', { name: 'confirm' }));

        expect(onSelect).toHaveBeenCalledWith([CityCode.Other, 'other', '#1677ff', MonoColour.black]);
    });
});

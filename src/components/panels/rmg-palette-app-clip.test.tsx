import { act, fireEvent, render, screen } from '@testing-library/react';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CityCode, Theme } from '../../constants/constants';
import RmgPaletteAppClip from './rmg-palette-app-clip';

vi.mock('@railmapgen/rmg-components', () => ({
    RmgAppClip: ({ isOpen, children }: React.PropsWithChildren<{ isOpen: boolean }>) =>
        isOpen ? <div>{children}</div> : null,
}));

vi.mock('@chakra-ui/react', async importOriginal => {
    const actual = await importOriginal<typeof import('@chakra-ui/react')>();
    return {
        ...actual,
        CloseButton: ({ onClick }: { onClick: () => void }) => (
            <button type="button" onClick={onClick}>
                close
            </button>
        ),
    };
});

vi.mock('@railmapgen/rmg-runtime', () => ({
    default: { getAppName: () => 'rmp' },
    logger: { debug: vi.fn() },
}));

class MockBroadcastChannel {
    static instances: MockBroadcastChannel[] = [];

    onmessage: ((event: MessageEvent) => void) | null = null;
    readonly posted: unknown[] = [];

    constructor(readonly name: string) {
        MockBroadcastChannel.instances.push(this);
    }

    postMessage(message: unknown) {
        this.posted.push(message);
    }

    close() {}

    emit(message: unknown) {
        this.onmessage?.({ data: message } as MessageEvent);
    }
}

const THEME: Theme = [CityCode.Shanghai, 'line', '#123456', MonoColour.white];

describe('RmgPaletteAppClip', () => {
    beforeEach(() => {
        MockBroadcastChannel.instances = [];
        vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    });

    it('loads the palette app from the official Rail Map Generator origin', () => {
        const { container } = render(<RmgPaletteAppClip isOpen onClose={vi.fn()} onSelect={vi.fn()} />);

        expect(container.querySelector('iframe')?.getAttribute('src')).toMatch(
            /^https:\/\/railmapgen\.org\/rmg-palette\/#\/picker\?/
        );
    });

    it('posts the default theme after the iframe reports loaded', () => {
        render(<RmgPaletteAppClip isOpen defaultTheme={THEME} onClose={vi.fn()} onSelect={vi.fn()} />);

        const channel = MockBroadcastChannel.instances[0];
        act(() => channel.emit({ event: 'LOADED' }));

        expect(channel.posted).toContainEqual({ event: 'OPEN', data: THEME });
    });

    it('delivers close and selection events through the latest callbacks', () => {
        const firstClose = vi.fn();
        const firstSelect = vi.fn();
        const latestClose = vi.fn();
        const latestSelect = vi.fn();
        const { rerender } = render(<RmgPaletteAppClip isOpen onClose={firstClose} onSelect={firstSelect} />);
        rerender(<RmgPaletteAppClip isOpen onClose={latestClose} onSelect={latestSelect} />);

        const channel = MockBroadcastChannel.instances.at(-1)!;
        channel.emit({ event: 'CLOSE' });
        channel.emit({ event: 'SELECT', data: THEME });

        expect(firstClose).not.toHaveBeenCalled();
        expect(firstSelect).not.toHaveBeenCalled();
        expect(latestClose).toHaveBeenCalledOnce();
        expect(latestSelect).toHaveBeenCalledWith(THEME);

        fireEvent.click(screen.getByRole('button', { name: 'close' }));
        expect(latestClose).toHaveBeenCalledTimes(2);
    });
});

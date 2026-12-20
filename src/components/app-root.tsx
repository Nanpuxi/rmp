import { RmgErrorBoundary, RmgThemeProvider, RmgWindow } from '@railmapgen/rmg-components';
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useRootDispatch, useRootSelector } from '../redux';
import { closePaletteAppClip, onPaletteAppClipEmit } from '../redux/runtime/runtime-slice';

const PageHeader = React.lazy(() => import('./page-header/page-header'));
const EditorPage = React.lazy(() => import('./pages/editor-page'));
const RmgPaletteAppClip = React.lazy(() => import('./panels/rmg-palette-app-clip'));

export default function AppRoot() {
    const dispatch = useRootDispatch();
    const {
        paletteAppClip: { input },
        isMapOverview,
    } = useRootSelector(state => state.runtime);

    const loadingFallback = (
        <p
            style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
            }}
        >
            Rail Map Painter protocol... checked
        </p>
    );

    return (
        <RmgThemeProvider>
            <RmgWindow>
                <BrowserRouter basename={import.meta.env.BASE_URL}>
                    <React.Suspense fallback={loadingFallback}>
                        <PageHeader />
                    </React.Suspense>

                    <RmgErrorBoundary allowReset>
                        <React.Suspense fallback={loadingFallback}>
                            <Routes>
                                <Route path="/" element={<EditorPage isMapOverview={isMapOverview} />} />
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </React.Suspense>
                    </RmgErrorBoundary>
                </BrowserRouter>

                <React.Suspense fallback={null}>
                    <RmgPaletteAppClip
                        isOpen={!!input}
                        onClose={() => dispatch(closePaletteAppClip())}
                        defaultTheme={input}
                        onSelect={nextTheme => dispatch(onPaletteAppClipEmit(nextTheme))}
                    />
                </React.Suspense>
            </RmgWindow>
        </RmgThemeProvider>
    );
}

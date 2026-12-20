import { Flex, Heading, HStack, IconButton, Menu, MenuButton, MenuItem, MenuList } from '@chakra-ui/react';
import { RmgEnvBadge, RmgWindowHeader, useReadyConfig } from '@railmapgen/rmg-components';
import rmgRuntime, { RmgEnv } from '@railmapgen/rmg-runtime';
import { LANGUAGE_NAMES, LanguageCode } from '@railmapgen/rmg-translate';
import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { MdHelp, MdRedo, MdSettings, MdTranslate, MdUndo, MdRoute } from 'react-icons/md';
import { Events } from '../../constants/constants';
import { useRootDispatch, useRootSelector } from '../../redux';
import { redoAction, undoAction } from '../../redux/project-history';
import { useScreenOrientation } from '../../util/hooks';
import AboutModal from './about-modal';
import DownloadActions from './download-actions';
import { MapToggleButton } from './map-toggle-button';
import OpenActions from './open-actions';
import { SearchPopover } from './search-popover';
import SettingsModal from './settings-modal';
import { ZoomPopover } from './zoom-popover';
import { LineInfoModal } from './line-info-modal';

export default function WindowHeader() {
    const { t } = useTranslation();
    const dispatch = useRootDispatch();
    const { past, future } = useRootSelector(state => state.param);
    const isAllowAppTelemetry = rmgRuntime.isAllowAnalytics();

    const [isSettingsModalOpen, setIsSettingsModalOpen] = React.useState(false);
    const [isAboutModalOpen, setIsAboutModalOpen] = React.useState(false);
    const [isLineInfoOpen, setIsLineInfoOpen] = React.useState(false);

    const environment = useReadyConfig(rmgRuntime.getEnv);
    const isNpcEnvironment = environment === RmgEnv.DEV || (environment as string) === 'NPC';
    const badgeEnvironment = isNpcEnvironment ? ('NPC' as RmgEnv) : environment;
    const appVersion = useReadyConfig(rmgRuntime.getAppVersion);

    const orientation = useScreenOrientation();

    React.useEffect(() => {
        // environment !== RmgEnv.DEV -> wait after rmgRuntime.ready() in useReadyConfig
        if (isAllowAppTelemetry && !isNpcEnvironment)
            rmgRuntime.event(Events.APP_LOAD, { isStandaloneWindow: rmgRuntime.isStandaloneWindow() });
    }, [environment, isNpcEnvironment, isAllowAppTelemetry]);

    const handleChangeLanguage = (language: LanguageCode) => {
        rmgRuntime.setLanguage(language);
        rmgRuntime.getI18nInstance().changeLanguage(language);
    };
    const handleUndo = () => {
        dispatch(undoAction());
    };
    const handleRedo = () => {
        dispatch(redoAction());
    };

    return (
        <RmgWindowHeader>
            <Flex direction={orientation === 'landscape' ? 'row' : 'column'} width="100%">
                <HStack height="32px">
                    <Heading as="h4" size="md" whiteSpace="nowrap" overflow="hidden" textOverflow="ellipsis">
                        {t('header.about.rmp')}
                    </Heading>
                    <RmgEnvBadge
                        environment={badgeEnvironment}
                        version={appVersion}
                        popoverHeader={
                            badgeEnvironment === RmgEnv.PRD ? undefined : (
                                <Trans i18nKey="header.popoverHeader" environment={badgeEnvironment}>
                                    You&apos;re on {{ environment: badgeEnvironment }} environment!
                                </Trans>
                            )
                        }
                        popoverBody={
                            badgeEnvironment === RmgEnv.PRD ? undefined : (
                                <Trans i18nKey="header.popoverBody">
                                    This is a testing environment where we test the latest beta RMP.
                                </Trans>
                            )
                        }
                    />
                </HStack>

                <HStack overflowX="auto" ml={orientation === 'landscape' ? 'auto' : undefined}>
                    <SearchPopover />

                    <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={t('header.undo')}
                        icon={<MdUndo />}
                        isDisabled={past.length === 0}
                        onClick={handleUndo}
                    />
                    <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={t('header.redo')}
                        icon={<MdRedo />}
                        isDisabled={future.length === 0}
                        onClick={handleRedo}
                    />

                    <ZoomPopover />

                    <OpenActions />

                    <DownloadActions />

                    <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={t('header.lineInfo.title')}
                        title={t('header.lineInfo.title')}
                        icon={<MdRoute />}
                        onClick={() => setIsLineInfoOpen(true)}
                    />

                    {rmgRuntime.isStandaloneWindow() && (
                        <Menu>
                            <MenuButton as={IconButton} icon={<MdTranslate />} variant="ghost" size="sm" />
                            <MenuList>
                                {(['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko'] as LanguageCode[]).map(lang => (
                                    <MenuItem key={lang} onClick={() => handleChangeLanguage(lang)}>
                                        {LANGUAGE_NAMES[lang][lang]}
                                    </MenuItem>
                                ))}
                            </MenuList>
                        </Menu>
                    )}

                    <MapToggleButton />

                    <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={t('header.settings.title')}
                        icon={<MdSettings />}
                        onClick={() => setIsSettingsModalOpen(true)}
                    />

                    <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={t('Help')}
                        icon={<MdHelp />}
                        onClick={() => setIsAboutModalOpen(true)}
                    />
                </HStack>
            </Flex>

            <SettingsModal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} />
            <LineInfoModal isOpen={isLineInfoOpen} onClose={() => setIsLineInfoOpen(false)} />
            <AboutModal isOpen={isAboutModalOpen} onClose={() => setIsAboutModalOpen(false)} />
        </RmgWindowHeader>
    );
}

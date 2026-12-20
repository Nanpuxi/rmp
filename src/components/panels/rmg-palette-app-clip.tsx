import {
    Box,
    Button,
    FormControl,
    FormLabel,
    Grid,
    HStack,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Radio,
    RadioGroup,
    Select,
    Spinner,
    Text,
} from '@chakra-ui/react';
import { AuColorPicker } from '@aurouscia/au-color-picker';
// eslint-disable-next-line import/no-unassigned-import
import '@aurouscia/au-color-picker/style.css';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { createApp } from 'vue';
import { CityCode, Theme } from '../../constants/constants';

interface RmgPaletteAppClipProps {
    isOpen: boolean;
    onClose: () => void;
    defaultTheme?: Theme;
    onSelect: (theme: Theme) => void;
}

const PALETTE_COLLECTIONS_URL = `${import.meta.env.BASE_URL}palette-resources/collections.json`;

interface PaletteEntry {
    id: string;
    name: string;
    colour: `#${string}`;
    fg: MonoColour;
}

interface PaletteCollection {
    id: string;
    name: string;
    entries: PaletteEntry[];
}

const cityCollectionIds: Partial<Record<CityCode, string>> = {
    [CityCode.Beijing]: '000',
    [CityCode.Shanghai]: '001',
    [CityCode.Guangzhou]: '002',
    [CityCode.Foshan]: '002',
    [CityCode.Chongqing]: '005',
    [CityCode.Wuhan]: '007',
    [CityCode.Chengdu]: '011',
    [CityCode.Qingdao]: '012',
    [CityCode.Changsha]: '013',
    [CityCode.Hangzhou]: '016',
    [CityCode.Hongkong]: '017',
    [CityCode.Suzhou]: '018',
    [CityCode.Taipei]: '019',
    [CityCode.Kunming]: '040',
    [CityCode.Tokyo]: '100',
    [CityCode.Osaka]: '101',
    [CityCode.Singapore]: '151',
    [CityCode.London]: '200',
    [CityCode.Berlin]: 'rmg-berlin',
};

const getCollectionId = (theme?: Theme) =>
    theme && theme[0] !== CityCode.Other ? (cityCollectionIds[theme[0]] ?? 'other') : 'other';

function AuColorPickerBridge(props: { hex: string; onChange: (hex: string) => void }) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const onChangeRef = React.useRef(props.onChange);
    onChangeRef.current = props.onChange;

    React.useEffect(() => {
        if (!containerRef.current) return;

        const app = createApp(AuColorPicker, {
            initial: props.hex,
            panelBaseZIndex: 2000,
            showPackageName: false,
            'onUpdate:modelValue': (hex: string) => onChangeRef.current(hex),
            onChange: (hex: string) => onChangeRef.current(hex),
        });
        app.mount(containerRef.current);

        return () => app.unmount();
    }, []);

    return <div ref={containerRef} />;
}

export default function RmgPaletteAppClip(props: RmgPaletteAppClipProps) {
    const { isOpen, onClose, defaultTheme, onSelect } = props;
    const { t } = useTranslation();

    const [collections, setCollections] = React.useState<PaletteCollection[]>([]);
    const [collectionId, setCollectionId] = React.useState(getCollectionId(defaultTheme));
    const [isLoading, setIsLoading] = React.useState(false);
    const [hasCollectionLoadError, setHasCollectionLoadError] = React.useState(false);
    const [selectedTheme, setSelectedTheme] = React.useState<Theme | undefined>(defaultTheme);
    const [customHex, setCustomHex] = React.useState(defaultTheme?.[2] ?? '#1677ff');
    const [foreground, setForeground] = React.useState<MonoColour>(defaultTheme?.[3] ?? MonoColour.white);

    React.useEffect(() => {
        if (!isOpen) return;
        setCollectionId(getCollectionId(defaultTheme));
        setSelectedTheme(defaultTheme);
        setCustomHex(defaultTheme?.[2] ?? '#1677ff');
        setForeground(defaultTheme?.[3] ?? MonoColour.white);
    }, [isOpen, defaultTheme?.[0], defaultTheme?.[1], defaultTheme?.[2], defaultTheme?.[3]]);

    React.useEffect(() => {
        if (!isOpen) return;

        const controller = new AbortController();
        setIsLoading(true);
        setHasCollectionLoadError(false);
        fetch(PALETTE_COLLECTIONS_URL, { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error(`Failed to load palette: ${response.status}`);
                return response.json();
            })
            .then((loadedCollections: PaletteCollection[]) => setCollections(loadedCollections))
            .catch((error: unknown) => {
                if (error instanceof Error && error.name === 'AbortError') return;
                console.error('[rmp] Failed to load palette collections', error);
                setCollections([]);
                setHasCollectionLoadError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });

        return () => controller.abort();
    }, [isOpen]);

    const selectedCollection = collections.find(collection => collection.id === collectionId);
    const palette = selectedCollection?.entries ?? [];
    const handleApply = () => {
        if (selectedTheme) onSelect(selectedTheme);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>{t('color')}</ModalHeader>
                <ModalCloseButton />
                <ModalBody>
                    <FormControl mb={4}>
                        <FormLabel>{t('palette')}</FormLabel>
                        <Select
                            value={collectionId}
                            onChange={event => {
                                setCollectionId(event.target.value);
                                setSelectedTheme(undefined);
                            }}
                        >
                            <option value="other">{t('other')}</option>
                            {collections.map(collection => (
                                <option key={collection.id} value={collection.id}>
                                    {collection.name}
                                </option>
                            ))}
                        </Select>
                    </FormControl>

                    {collectionId === 'other' ? (
                        <FormControl>
                            <FormLabel>{t('color')}</FormLabel>
                            <HStack>
                                <Box
                                    w={10}
                                    h={10}
                                    borderRadius="md"
                                    border="1px solid"
                                    borderColor="gray.300"
                                    bg={/^#[0-9a-f]{6}$/i.test(customHex) ? customHex : '#1677ff'}
                                />
                                <AuColorPickerBridge
                                    hex={customHex}
                                    onChange={hex => {
                                        if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
                                        const nextHex = hex as `#${string}`;
                                        setCustomHex(nextHex);
                                        setSelectedTheme([CityCode.Other, 'other', nextHex, foreground]);
                                    }}
                                />
                                <RadioGroup
                                    value={foreground}
                                    onChange={value => {
                                        const nextForeground = value as MonoColour;
                                        setForeground(nextForeground);
                                        if (/^#[0-9a-f]{6}$/i.test(customHex)) {
                                            setSelectedTheme([
                                                CityCode.Other,
                                                'other',
                                                customHex as `#${string}`,
                                                nextForeground,
                                            ]);
                                        }
                                    }}
                                >
                                    <HStack>
                                        <Radio value={MonoColour.white}>White</Radio>
                                        <Radio value={MonoColour.black}>Black</Radio>
                                    </HStack>
                                </RadioGroup>
                            </HStack>
                        </FormControl>
                    ) : (
                        <>
                            {isLoading ? (
                                <HStack justify="center" py={8}>
                                    <Spinner />
                                </HStack>
                            ) : hasCollectionLoadError ? (
                                <Text color="gray.500" role="alert">
                                    {t('loadingFailed')}
                                </Text>
                            ) : palette.length === 0 ? (
                                <Text color="gray.500">{t('loadingFailed')}</Text>
                            ) : (
                                <Grid templateColumns="repeat(6, 1fr)" gap={2}>
                                    {palette.map(entry => {
                                        const theme: Theme = [
                                            CityCode.Other,
                                            `${selectedCollection?.id}:${entry.id}`,
                                            entry.colour,
                                            entry.fg ?? MonoColour.white,
                                        ];
                                        const isSelected =
                                            selectedTheme?.[0] === CityCode.Other &&
                                            selectedTheme?.[1] === theme[1] &&
                                            selectedTheme?.[2] === theme[2];
                                        return (
                                            <Button
                                                key={entry.id}
                                                aria-label={entry.name}
                                                title={entry.name}
                                                h={12}
                                                bg={entry.colour}
                                                color={entry.fg ?? MonoColour.white}
                                                border="3px solid"
                                                borderColor={isSelected ? 'blue.400' : 'transparent'}
                                                _hover={{ transform: 'scale(1.04)' }}
                                                onClick={() => setSelectedTheme(theme)}
                                            />
                                        );
                                    })}
                                </Grid>
                            )}
                        </>
                    )}
                </ModalBody>
                <ModalFooter>
                    <Button mr={3} variant="ghost" onClick={onClose}>
                        {t('cancel')}
                    </Button>
                    <Button
                        colorScheme="blue"
                        isDisabled={collectionId === 'other' ? !/^#[0-9a-f]{6}$/i.test(customHex) : !selectedTheme}
                        onClick={() => {
                            if (collectionId === 'other' && /^#[0-9a-f]{6}$/i.test(customHex)) {
                                onSelect([CityCode.Other, 'other', customHex as `#${string}`, foreground]);
                                onClose();
                            } else {
                                handleApply();
                            }
                        }}
                    >
                        {t('confirm')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
}

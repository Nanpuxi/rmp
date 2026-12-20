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
    Spinner,
    Text,
} from '@chakra-ui/react';
import { AuColorPicker } from '@aurouscia/au-color-picker';
// eslint-disable-next-line import/no-unassigned-import
import '@aurouscia/au-color-picker/style.css';
import { MonoColour } from '@railmapgen/rmg-palette-resources';
import type { PaletteEntry } from '@railmapgen/rmg-palette-resources';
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

const PALETTE_RESOURCE_URL = 'https://railmapgen.org/rmg-palette/resources';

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

    const [city, setCity] = React.useState<string>(defaultTheme?.[0] ?? CityCode.Other);
    const [palette, setPalette] = React.useState<PaletteEntry[]>([]);
    const [isLoading, setIsLoading] = React.useState(false);
    const [selectedTheme, setSelectedTheme] = React.useState<Theme | undefined>(defaultTheme);
    const [customHex, setCustomHex] = React.useState(defaultTheme?.[2] ?? '#1677ff');
    const [foreground, setForeground] = React.useState<MonoColour>(defaultTheme?.[3] ?? MonoColour.white);

    React.useEffect(() => {
        if (!isOpen) return;
        setCity(defaultTheme?.[0] ?? CityCode.Other);
        setSelectedTheme(defaultTheme);
        setCustomHex(defaultTheme?.[2] ?? '#1677ff');
        setForeground(defaultTheme?.[3] ?? MonoColour.white);
    }, [isOpen, defaultTheme?.[0], defaultTheme?.[1], defaultTheme?.[2], defaultTheme?.[3]]);

    React.useEffect(() => {
        if (!isOpen || city === CityCode.Other) {
            setPalette([]);
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);
        fetch(`${PALETTE_RESOURCE_URL}/palettes/${city}.json`, { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error(`Failed to load palette: ${response.status}`);
                return response.json();
            })
            .then((entries: PaletteEntry[]) => setPalette(entries))
            .catch(error => {
                if ((error as Error).name !== 'AbortError') setPalette([]);
            })
            .finally(() => setIsLoading(false));

        return () => controller.abort();
    }, [isOpen, city]);

    const cityOptions = Object.values(CityCode).filter(cityCode => cityCode !== CityCode.Other);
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
                        <FormLabel>{t('city')}</FormLabel>
                        <HStack>
                            <RadioGroup
                                value={city}
                                onChange={value => {
                                    setCity(value);
                                    setSelectedTheme(
                                        value === defaultTheme?.[0] && value !== CityCode.Other && defaultTheme
                                            ? defaultTheme
                                            : undefined
                                    );
                                }}
                            >
                                <HStack flexWrap="wrap" spacing={3}>
                                    {[CityCode.Other, ...cityOptions].map(cityCode => (
                                        <Radio key={cityCode} value={cityCode} size="sm">
                                            {cityCode === CityCode.Other ? t('other') : cityCode}
                                        </Radio>
                                    ))}
                                </HStack>
                            </RadioGroup>
                        </HStack>
                    </FormControl>

                    {city === CityCode.Other ? (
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
                            ) : palette.length === 0 ? (
                                <Text color="gray.500">{t('loadingFailed')}</Text>
                            ) : (
                                <Grid templateColumns="repeat(6, 1fr)" gap={2}>
                                    {palette.map(entry => {
                                        const theme: Theme = [
                                            city as CityCode,
                                            entry.id,
                                            entry.colour,
                                            entry.fg ?? MonoColour.white,
                                        ];
                                        const isSelected =
                                            selectedTheme?.[0] === city &&
                                            selectedTheme?.[1] === entry.id &&
                                            selectedTheme?.[2] === entry.colour;
                                        return (
                                            <Button
                                                key={entry.id}
                                                aria-label={entry.name?.en ?? entry.id}
                                                title={entry.name?.en ?? entry.id}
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
                        onClick={() => {
                            if (city === CityCode.Other && /^#[0-9a-f]{6}$/i.test(customHex)) {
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

import {
    Alert,
    AlertDescription,
    AlertIcon,
    AlertTitle,
    Box,
    Button,
    Card,
    CardBody,
    CardFooter,
    CloseButton,
    Flex,
    Heading,
    IconButton,
    Image,
    Input,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Spinner,
    Tab,
    TabList,
    TabPanel,
    TabPanels,
    Tabs,
    Text,
} from '@chakra-ui/react';
import { logger } from '@railmapgen/rmg-runtime';
import { nanoid } from 'nanoid';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MdCheck, MdDelete, MdDownload } from 'react-icons/md';
import { useDispatch } from 'react-redux';
import { MiscNodeId } from '../../constants/constants';
import { MiscNodeType } from '../../constants/nodes';
import { setRefreshNodes } from '../../redux/runtime/runtime-slice';
import { downloadBase64Image, fetchLocalImageList, getExtFromBase64, ImageList } from '../../util/image';
import { imageStoreIndexedDB } from '../../util/image-store-indexed-db';
export const ImagePanelModal = (props: {
    id: MiscNodeId;
    isOpen: boolean;
    onClose: () => void;
    onChange: (id: MiscNodeId, href: string, type: 'local' | 'server', hash?: string) => void;
}) => {
    const { id, isOpen, onClose, onChange } = props;
    const { t } = useTranslation();
    const graph = React.useRef(window.graph);
    const dispatch = useDispatch();

    const [activeTab, setActiveTab] = React.useState(0);
    const [loading, setLoading] = React.useState(false);
    const [localList, setLocalList] = React.useState<ImageList[]>([]);
    const [error, setError] = React.useState<string | undefined>(undefined);

    const [selected, setSelected] = React.useState<ImageList[]>([]);

    const tabs = [localList];

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>, tabId: number) => {
        void tabId;
        const file = event.target.files?.[0];
        logger.debug('File selected:', file);
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                if (typeof reader.result === 'string') {
                    const imgId = `img-l_${nanoid(10)}`;
                    imageStoreIndexedDB.save(imgId, reader.result);
                    setLocalList(prev => [...prev, { id: imgId, thumbnail: reader.result as string }]);
                }
            };
            reader.readAsDataURL(file);
        }
    };

    React.useEffect(() => {
        const runEffect = async (fetchList: () => Promise<void>) => {
            setLoading(true);
            setError(undefined);
            await fetchList();
            setSelected([]);
            setLoading(false);
        };

        if (isOpen) {
            const fetchList = async () => setLocalList(await fetchLocalImageList());
            runEffect(fetchList);
        }
    }, [isOpen, activeTab]);

    const handleChange = async () => {
        setLoading(true);
        if (selected.length > 0) {
            const imgId = selected[0].id;
            if (imgId.startsWith('img-l')) {
                onChange(id, imgId, 'local');
            }
        }
        setLoading(false);
        onClose();
    };

    const handleDelete = async (id: string) => {
        graph.current
            .filterNodes(
                (n: string, attr: any) =>
                    n.startsWith('misc_node') && attr.type === 'image' && attr['image']?.href === id
            )
            .forEach(node => {
                const attrs = graph.current.getNodeAttribute(node, MiscNodeType.Image)!;
                attrs.href = undefined;
                graph.current.mergeNodeAttributes(node, { [MiscNodeType.Image]: attrs });
            });

        if (id.startsWith('img-l')) {
            // Local image
            imageStoreIndexedDB.delete(id);
            setLocalList(prev => prev.filter(img => img.id !== id));
        }

        dispatch(setRefreshNodes());
    };

    const handleDownload = async (image: ImageList) => {
        const base64 = await imageStoreIndexedDB.get(image.id);
        if (base64) {
            const ext = getExtFromBase64(base64) ?? 'jpg';
            downloadBase64Image(base64, `image_${image.id}.${ext}`);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="3xl" scrollBehavior="inside" lockFocusAcrossFrames={false}>
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>{t(`panel.details.image.importTitle`)}</ModalHeader>
                <ModalCloseButton />

                <ModalBody>
                    <Tabs isLazy isFitted overflow="hidden" index={activeTab} onChange={idx => setActiveTab(idx)}>
                        <TabList>
                            <Tab>{t('panel.details.image.local')}</Tab>
                        </TabList>

                        <TabPanels overflow="hidden" h="100%">
                            {tabs.map((g, i) => (
                                <TabPanel key={i} overflowY="auto" h="calc(100% - 2rem - 8px)">
                                    {loading ? (
                                        <Box textAlign="center" py={10}>
                                            <Spinner size="xl" />
                                            <Text mt={4}>{t('panel.details.image.loading')}</Text>
                                        </Box>
                                    ) : (
                                        <Card mt="2">
                                            <CardBody paddingTop="0">
                                                <Flex flexWrap="wrap">
                                                    {g.map(k => (
                                                        <Flex direction="column" key={k.id}>
                                                            <Box
                                                                key={k.id}
                                                                boxSize="300px"
                                                                m="2"
                                                                border="1px solid"
                                                                borderColor="gray.200"
                                                                overflow="hidden"
                                                                borderRadius="md"
                                                            >
                                                                <Image
                                                                    id={`image_thumbnail_${k.id}`}
                                                                    src={k.thumbnail}
                                                                    boxSize="100%"
                                                                    objectFit="cover"
                                                                />
                                                            </Box>
                                                            <Flex direction="row" width="100%">
                                                                <IconButton
                                                                    m="1"
                                                                    aria-label={t('header.download.2rmg.download')}
                                                                    icon={<MdDownload />}
                                                                    colorScheme="blue"
                                                                    onClick={() => handleDownload(k)}
                                                                />
                                                                <IconButton
                                                                    m="1"
                                                                    width="100%"
                                                                    aria-label={t('panel.tools.select')}
                                                                    icon={<MdCheck />}
                                                                    colorScheme={
                                                                        selected.find(s => s.id === k.id)
                                                                            ? 'blue'
                                                                            : 'gray'
                                                                    }
                                                                    onClick={() => setSelected([k])}
                                                                />
                                                                <IconButton
                                                                    m="1"
                                                                    aria-label={t('contextMenu.delete')}
                                                                    icon={<MdDelete />}
                                                                    colorScheme="red"
                                                                    onClick={() => handleDelete(k.id)}
                                                                />
                                                            </Flex>
                                                        </Flex>
                                                    ))}
                                                </Flex>
                                            </CardBody>
                                            <CardFooter>
                                                <Flex width="100%" direction="column">
                                                    <Flex direction="row">
                                                        <Heading size="md" width="100%">
                                                            {t('panel.details.image.add')}
                                                        </Heading>
                                                        <Input
                                                            variant="flushed"
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={e => handleFileChange(e, i)}
                                                        />
                                                    </Flex>
                                                    {error && (
                                                        <Alert
                                                            status="error"
                                                            variant="left-accent"
                                                            borderRadius="md"
                                                            boxShadow="md"
                                                            position="relative"
                                                        >
                                                            <AlertIcon />
                                                            <Box flex="1">
                                                                <AlertTitle>
                                                                    {t('panel.details.image.error')}
                                                                </AlertTitle>
                                                                <AlertDescription>{error}</AlertDescription>
                                                            </Box>
                                                            <CloseButton
                                                                position="absolute"
                                                                right="8px"
                                                                top="8px"
                                                                onClick={() => setError(undefined)}
                                                            />
                                                        </Alert>
                                                    )}
                                                </Flex>
                                            </CardFooter>
                                        </Card>
                                    )}
                                </TabPanel>
                            ))}
                        </TabPanels>
                    </Tabs>
                </ModalBody>

                <ModalFooter>
                    <Button colorScheme="blue" variant="outline" mr="1" onClick={onClose}>
                        {t('close')}
                    </Button>
                    <Button
                        colorScheme="blue"
                        variant="solid"
                        mr="1"
                        onClick={handleChange}
                        isDisabled={selected.length === 0}
                    >
                        {t('apply')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

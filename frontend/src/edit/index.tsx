import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal, Spin, Form, Input, Upload, InputNumber, Select} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  EditOutlined,
  PictureOutlined,
  PlusOutlined,
  LeftOutlined,
  RightOutlined,
  DeleteOutlined,
  PlayCircleOutlined,
  CloseOutlined,
  FontSizeOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams ,useSearchParams} from 'react-router-dom';
import { get, put } from '../utils/helpers';
import ErrorPopup from '../utils/ErrorPopup';
import styles from './edit.module.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { LogoutOutlined } from '@ant-design/icons';

type TextElement = {
  id: string;
  type: 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
  layer: number;
};

type RawElement = {
  id?: unknown;
  type?: unknown;
  x?: unknown;
  y?: unknown;
  width?: unknown;
  height?: unknown;
  text?: unknown;
  fontSize?: unknown;
  color?: unknown;
  fontFamily?: unknown;
  src?: unknown;
  alt?: unknown;
  url?: unknown;
  autoplay?: unknown;
  code?: unknown;
  language?: unknown;
  layer?: unknown;
};

type ImageElement = {
  id: string;
  type: 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  src: string;
  alt: string;
  layer: number;
};

type VideoElement = {
  id: string;
  type: 'video';
  x: number;
  y: number;
  width: number;
  height: number;
  url: string;
  autoplay: boolean;
  layer: number;
};

type CodeLanguage = 'c' | 'python' | 'javascript';

type CodeElement = {
  id: string;
  type: 'code';
  x: number;
  y: number;
  width: number;
  height: number;
  code: string;
  fontSize: number;
  language: CodeLanguage;
  layer: number;
};

type SlideElement = TextElement | ImageElement | VideoElement | CodeElement;

type VideoFormValues = {
  url: string;
  autoplay: boolean;
};

type CodeFormValues = {
  code: string;
  fontSize: number;
};

type ResizeCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

type StoreResponse = {
  store?: {
    presentations?: Presentation[];
  };
};

type TitleFormValues = {
  title: string;
};

type TextFormValues = {
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
};

type ImageFormValues = {
  url?: string;
  alt: string;
};

type BackgroundType = 'solid' | 'gradient' | 'image';

type BackgroundConfig = {
  type: BackgroundType;
  solidColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientDirection?: 'to bottom' | 'to right' | 'to bottom right';
  imageUrl?: string;
};

type SlideData = {
  elements: SlideElement[];
  background?: BackgroundConfig | null;
};

type Presentation = {
  id: number | string;
  name: string;
  description?: string;
  thumbnail?: string;
  defaultBackground?: BackgroundConfig;
  slides: SlideData[];
};

type SlideCanvasProps = {
  slideNumber: number;
  elements: SlideElement[];
  variant: 'main' | 'thumb' | 'fullscreen';
  background: BackgroundConfig;
  onEditText?: (element: TextElement) => void;
  onEditImage?: (element: ImageElement) => void;
  onEditVideo?: (element: VideoElement) => void;
  onEditCode?: (element: CodeElement) => void;
  onDeleteElement?: (elementId: string) => void;
  onSelectElement?: (elementId: string | null) => void;
  selectedElementId?: string | null;
  onElementDragMouseDown?: (
  event: React.MouseEvent<HTMLDivElement>,
  element: SlideElement
) => void;
  onResizeHandleMouseDown?: (
    event: React.MouseEvent<HTMLDivElement>,
    element: SlideElement,
    corner: ResizeCorner
) => void;
};

type BackgroundFormValues = {
  currentMode: 'default' | 'custom';
  currentType: BackgroundType;
  currentSolidColor?: string;
  currentGradientFrom?: string;
  currentGradientTo?: string;
  currentGradientDirection?: 'to bottom' | 'to right' | 'to bottom right';
  currentImageUrl?: string;

  defaultType: BackgroundType;
  defaultSolidColor?: string;
  defaultGradientFrom?: string;
  defaultGradientTo?: string;
  defaultGradientDirection?: 'to bottom' | 'to right' | 'to bottom right';
  defaultImageUrl?: string;
};

const clampPercent = (value: number) => {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
};

const isHexColor = (value: string) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);

const normaliseHexColor = (value: string) => {
  const trimmed = value.trim();
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) return trimmed;
  if (trimmed.length === 4) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toLowerCase();
  }
  return trimmed.toLowerCase();
};

const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'solid',
  solidColor: '#ffffff',
};

const detectCodeLanguage = (code: string): CodeLanguage => {
  const lower = code.toLowerCase();

  if (
    /#include\s*<.*>/.test(code) ||
    /\bprintf\s*\(/.test(code) ||
    /\bscanf\s*\(/.test(code) ||
    /\bint\s+main\s*\(/.test(code) ||
    /\bmalloc\s*\(/.test(code)
  ) {
    return 'c';
  }

  if (
    /\bdef\s+\w+\s*\(/.test(code) ||
    /\bprint\s*\(/.test(code) ||
    /\bimport\s+\w+/.test(code) ||
    /\bfrom\s+\w+\s+import\b/.test(code) ||
    /\belif\b/.test(lower) ||
    /\bnone\b/.test(lower)
  ) {
    return 'python';
  }

  return 'javascript';
};

const getResolvedBackground = (
  slide: SlideData,
  presentation: Presentation
): BackgroundConfig => {
  if (slide.background) return slide.background;
  return presentation.defaultBackground || DEFAULT_BACKGROUND;
};

const getBackgroundStyle = (background: BackgroundConfig): React.CSSProperties => {
  if (background.type === 'solid') {
    return {
      background: background.solidColor || '#ffffff',
      backgroundImage: 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }

  if (background.type === 'gradient') {
    return {
      backgroundImage: `linear-gradient(${
        background.gradientDirection || 'to bottom'
      }, ${background.gradientFrom || '#ffffff'}, ${background.gradientTo || '#f3f4f6'})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }

  return {
    backgroundImage: `url(${background.imageUrl || ''})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundColor: '#ffffff',
  };
};

const normaliseSlides = (slides: unknown): SlideData[] => {
  if (!Array.isArray(slides) || slides.length === 0) {
    return [{ elements: [], background: null }];
  }

  return slides.map((slide) => {
    if (
      slide &&
      typeof slide === 'object' &&
      'elements' in slide &&
      Array.isArray((slide as SlideData).elements)
    ) {
        const rawSlide = slide as SlideData & { background?: unknown };
      return {
        background:
            rawSlide.background && typeof rawSlide.background === 'object'
            ? (rawSlide.background as BackgroundConfig)
            : null,
        elements: (slide as SlideData).elements
          .filter((element) => element && typeof element === 'object')
          .map((element) => {
                const item = element as RawElement;

                if (item.type === 'image') {
                    return {
                    id: String(item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
                    type: 'image' as const,
                    x: clampPercent(Number(item.x ?? 0)),
                    y: clampPercent(Number(item.y ?? 0)),
                    width: clampPercent(Number(item.width ?? 30)),
                    height: clampPercent(Number(item.height ?? 30)),
                    src: String(item.src ?? ''),
                    alt: String(item.alt ?? ''),
                    layer: Number(item.layer ?? 1),
                    };
                }

                if (item.type === 'video') {
                    return {
                        id: String(item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
                        type: 'video' as const,
                        x: clampPercent(Number(item.x ?? 0)),
                        y: clampPercent(Number(item.y ?? 0)),
                        width: clampPercent(Number(item.width ?? 40)),
                        height: clampPercent(Number(item.height ?? 30)),
                        url: String(item.url ?? ''),
                        autoplay: Boolean(item.autoplay ?? false),
                        layer: Number(item.layer ?? 1),
                    };
                    }
                
                if (item.type === 'code') {
                    const codeValue = String(item.code ?? '');
                    const languageValue = String(item.language ?? '');

                    const validLanguage: CodeLanguage =
                        languageValue === 'c' ||
                        languageValue === 'python' ||
                        languageValue === 'javascript'
                        ? (languageValue as CodeLanguage)
                        : detectCodeLanguage(codeValue);

                    return {
                        id: String(item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
                        type: 'code' as const,
                        x: clampPercent(Number(item.x ?? 0)),
                        y: clampPercent(Number(item.y ?? 0)),
                        width: clampPercent(Number(item.width ?? 40)),
                        height: clampPercent(Number(item.height ?? 30)),
                        code: codeValue,
                        fontSize: Number(item.fontSize ?? 1),
                        language: validLanguage,
                        layer: Number(item.layer ?? 1),
                    };
                    }

                return {
                    id: String(item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
                    type: 'text' as const,
                    x: clampPercent(Number(item.x ?? 0)),
                    y: clampPercent(Number(item.y ?? 0)),
                    width: clampPercent(Number(item.width ?? 30)),
                    height: clampPercent(Number(item.height ?? 20)),
                    text: String(item.text ?? ''),
                    fontSize: Number(item.fontSize ?? 1),
                    color: normaliseHexColor(String(item.color ?? '#111111')),
                    fontFamily: String(item.fontFamily ?? 'Arial, sans-serif'),
                    layer: Number(item.layer ?? 1),
                    };
                }),
      };
    }

    return { elements: [], background: null };
  });
};

const SlideCanvas: React.FC<SlideCanvasProps> = ({
  slideNumber,
  elements,
  variant,
  background,
  onEditText,
  onEditImage,
  onEditVideo,
  onEditCode,
  onDeleteElement,
  onSelectElement,
  selectedElementId,
  onElementDragMouseDown,
  onResizeHandleMouseDown, 
}) => {
    const renderResizeHandles = (element: SlideElement) => {
  if (variant !== 'main') return null;
  if (selectedElementId !== element.id) return null;
  if (!onResizeHandleMouseDown) return null;

  return (
    <>
      <div
        className={`${styles.moveHandle} ${styles.handleTopLeft}`}
        onMouseDown={(e) => onResizeHandleMouseDown(e, element, 'top-left')}
      />
      <div
        className={`${styles.moveHandle} ${styles.handleTopRight}`}
        onMouseDown={(e) => onResizeHandleMouseDown(e, element, 'top-right')}
      />
      <div
        className={`${styles.moveHandle} ${styles.handleBottomLeft}`}
        onMouseDown={(e) => onResizeHandleMouseDown(e, element, 'bottom-left')}
      />
      <div
        className={`${styles.moveHandle} ${styles.handleBottomRight}`}
        onMouseDown={(e) => onResizeHandleMouseDown(e, element, 'bottom-right')}
      />
    </>
  );
};

    const renderElements = () =>
    [...elements]
      .sort((a, b) => a.layer - b.layer)
      .map((element: SlideElement) => {
        const interactive = variant === 'main';

        if (element.type === 'text') {
          return (
            <div
              key={element.id}
              className={`${styles.textElement} ${
                selectedElementId === element.id ? styles.elementSelected : ''
              } ${
                variant === 'thumb'
                  ? styles.textElementThumb
                  : variant === 'fullscreen'
                    ? styles.textElementFullscreen
                    : ''
              }`}
              style={{
                left: `${element.x}%`,
                top: `${element.y}%`,
                width: `${element.width}%`,
                height: `${element.height}%`,
                zIndex: element.layer,
                color: element.color,
                fontFamily: element.fontFamily,
                fontSize:
                  variant === 'thumb'
                    ? `${Math.max(element.fontSize * 0.22, 0.14)}em`
                    : `${element.fontSize}em`,
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (interactive && onSelectElement) {
                  onSelectElement(element.id);
                }
              }}
              onDoubleClick={
                interactive && onEditText ? () => onEditText(element) : undefined
              }
              onContextMenu={
                interactive && onDeleteElement
                  ? (e) => {
                      e.preventDefault();
                      onDeleteElement(element.id);
                    }
                  : undefined
              }
              onMouseDown={
                interactive && onElementDragMouseDown
                    ? (e) => onElementDragMouseDown(e, element)
                    : undefined
                }
            >
              {element.text}
              {renderResizeHandles(element)}
            </div>
          );
        }

        if (element.type === 'image') {
          return (
            <div
              key={element.id}
              className={`${styles.imageElement} ${
                selectedElementId === element.id ? styles.elementSelected : ''
              } ${
                variant === 'thumb'
                  ? styles.imageElementThumb
                  : variant === 'fullscreen'
                    ? styles.imageElementFullscreen
                    : ''
              }`}
              style={{
                left: `${element.x}%`,
                top: `${element.y}%`,
                width: `${element.width}%`,
                height: `${element.height}%`,
                zIndex: element.layer,
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (interactive && onSelectElement) {
                  onSelectElement(element.id);
                }
              }}
              onDoubleClick={
                interactive && onEditImage ? () => onEditImage(element) : undefined
              }
              onContextMenu={
                interactive && onDeleteElement
                  ? (e) => {
                      e.preventDefault();
                      onDeleteElement(element.id);
                    }
                  : undefined
              }
              onMouseDown={
                interactive && onElementDragMouseDown
                    ? (e) => onElementDragMouseDown(e, element)
                    : undefined
                }
            >
              <img
                src={element.src}
                alt={element.alt}
                className={styles.imageContent}
              />
              {renderResizeHandles(element)}
            </div>
          );
        }

        if (element.type === 'video') {
          const finalUrl =
            element.autoplay && !element.url.includes('autoplay=1')
              ? `${element.url}${element.url.includes('?') ? '&' : '?'}autoplay=1`
              : element.url;

          return (
            <div
              key={element.id}
              className={`${styles.videoElement} ${
                selectedElementId === element.id ? styles.elementSelected : ''
              } ${
                variant === 'thumb'
                  ? styles.videoElementThumb
                  : variant === 'fullscreen'
                    ? styles.videoElementFullscreen
                    : ''
              }`}
              style={{
                left: `${element.x}%`,
                top: `${element.y}%`,
                width: `${element.width}%`,
                height: `${element.height}%`,
                zIndex: element.layer,
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (interactive && onSelectElement) {
                  onSelectElement(element.id);
                }
              }}
              onDoubleClick={
                interactive && onEditVideo ? () => onEditVideo(element) : undefined
              }
              onContextMenu={
                interactive && onDeleteElement
                  ? (e) => {
                      e.preventDefault();
                      onDeleteElement(element.id);
                    }
                  : undefined
              }
              onMouseDown={
                interactive && onElementDragMouseDown
                    ? (e) => onElementDragMouseDown(e, element)
                    : undefined
                }
            >
              {variant === 'thumb' ? (
                <div className={styles.videoThumbLabel}>Video</div>
              ) : (
                <>
                  <iframe
                    src={finalUrl}
                    title={`video-${element.id}`}
                    className={styles.videoFrame}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                />

                {interactive ? (
                    <div
                    className={styles.videoOverlay}
                    style={{
                        pointerEvents: selectedElementId === element.id ? 'auto' : 'none'
                    }}
                    />
                ) : null}
                </>
              )}
              {renderResizeHandles(element)}
            </div>
          );
        }

        return (
          <div
            key={element.id}
            className={`${styles.codeElement} ${
              selectedElementId === element.id ? styles.elementSelected : ''
            } ${
              variant === 'thumb'
                ? styles.codeElementThumb
                : variant === 'fullscreen'
                  ? styles.codeElementFullscreen
                  : ''
            }`}
            style={{
              left: `${element.x}%`,
              top: `${element.y}%`,
              width: `${element.width}%`,
              height: `${element.height}%`,
              zIndex: element.layer,
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (interactive && onSelectElement) {
                onSelectElement(element.id);
              }
            }}
            onDoubleClick={
              interactive && onEditCode ? () => onEditCode(element) : undefined
            }
            onContextMenu={
              interactive && onDeleteElement
                ? (e) => {
                    e.preventDefault();
                    onDeleteElement(element.id);
                  }
                : undefined
            }
            onMouseDown={
                interactive && onElementDragMouseDown
                    ? (e) => onElementDragMouseDown(e, element)
                    : undefined
                }
          >
            {variant === 'thumb' ? (
              <div className={styles.codeThumbLabel}>{element.language}</div>
            ) : (
              <SyntaxHighlighter
                language={element.language}
                style={oneLight}
                customStyle={{
                  margin: 0,
                  width: '100%',
                  height: '100%',
                  fontSize: `${element.fontSize}em`,
                  background: 'transparent',
                  overflow: 'auto',
                  fontFamily: 'inherit',
                }}
                wrapLongLines={false}
                showLineNumbers={false}
              >
                {element.code}
              </SyntaxHighlighter>
            )}
            {renderResizeHandles(element)}
          </div>
        );
      });

  if (variant === 'thumb') {
  return (
    <div className={styles.thumbnailCanvas}>
      <div
        className={styles.thumbCanvasInner}
        style={getBackgroundStyle(background)}
      >
        {renderElements()}
        <div className={styles.thumbCanvasNumber}>{slideNumber}</div>
      </div>
    </div>
  );
}

  if (variant === 'fullscreen') {
    return (
      <div className={styles.fullscreenSlide} style={getBackgroundStyle(background)}>
        {renderElements()}
        <div className={styles.fullscreenSlideNumber}>{slideNumber}</div>
      </div>
    );
  }

  return (
    <div className={styles.slide} style={getBackgroundStyle(background)}>
      {renderElements()}
      <div className={styles.slideNumber}>{slideNumber}</div>
    </div>
  );
};

const Edit: React.FC = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  useEffect(() => {
  setSearchParams(
    (prev) => {
      const next = new URLSearchParams(prev);
      next.set('slide', String(currentSlideIndex));
      return next;
    },
    { replace: true }
  );
}, [currentSlideIndex, setSearchParams]);
  const [previewSlideIndex, setPreviewSlideIndex] = useState(0);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false);
  const [createSlideModalOpen, setCreateSlideModalOpen] = useState(false);
  const [deleteSlideModalOpen, setDeleteSlideModalOpen] = useState(false);
  const [slidePanelOpen, setSlidePanelOpen] = useState(false);

  const [textModalOpen, setTextModalOpen] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [editingImageId, setEditingImageId] = useState<string | null>(null);
  const [savingImage, setSavingImage] = useState(false);
  const [imageForm] = Form.useForm<ImageFormValues>();
  const [imageSource, setImageSource] = useState('');
  const [deleteImageModalOpen, setDeleteImageModalOpen] = useState(false);
  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<string | null>(null);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoForm] = Form.useForm<VideoFormValues>();
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
  const [savingCode, setSavingCode] = useState(false);
  const [codeForm] = Form.useForm<CodeFormValues>();
  const [deleteCodeModalOpen, setDeleteCodeModalOpen] = useState(false);
  const [pendingDeleteCodeId, setPendingDeleteCodeId] = useState<string | null>(null);
  const [deleteVideoModalOpen, setDeleteVideoModalOpen] = useState(false);
  const [pendingDeleteVideoId, setPendingDeleteVideoId] = useState<string | null>(null);
  const [draggingSlideIndex, setDraggingSlideIndex] = useState<number | null>(null);
  const [dragOverSlideIndex, setDragOverSlideIndex] = useState<number | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  const [draggingMove, setDraggingMove] = useState<{
      elementId: string;
      startMouseX: number;
      startMouseY: number;
      startX: number;
      startY: number;
      } | null>(null);
  
  const [draggingResize, setDraggingResize] = useState<{
    elementId: string;
    corner: ResizeCorner;
    startMouseX: number;
    startMouseY: number;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    } | null>(null);
  
  const [backgroundModalOpen, setBackgroundModalOpen] = useState(false);
  const [savingBackground, setSavingBackground] = useState(false);
  const [backgroundForm] = Form.useForm<BackgroundFormValues>();
  const [backgroundImageSource, setBackgroundImageSource] = useState('');
  const [defaultBackgroundImageSource, setDefaultBackgroundImageSource] = useState('');

  const [newThumbnail, setNewThumbnail] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingThumbnail, setSavingThumbnail] = useState(false);
  const [addingSlide, setAddingSlide] = useState(false);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [savingText, setSavingText] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [titleForm] = Form.useForm<TitleFormValues>();
  const [textForm] = Form.useForm<TextFormValues>();
  const [deleteTextModalOpen, setDeleteTextModalOpen] = useState(false);
  const [pendingDeleteTextId, setPendingDeleteTextId] = useState<string | null>(null);
  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

  const FONT_FAMILIES = [
  'Arial, sans-serif',
  '"Times New Roman", serif',
  '"Courier New", monospace',
] as const;

  const clampIndex = (index: number, length: number) => {
    if (length <= 0) return 0;
    if (index < 0) return 0;
    if (index > length - 1) return length - 1;
    return index;
  };

  const loadPresentation = async (preferredIndex?: number) => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setLoading(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const foundPresentation = presentations.find(
        (item) => String(item.id) === String(presentationId)
      );

      if (!foundPresentation) {
        showError('Presentation not found');
        navigate('/dashboard');
        return;
      }

      const slides = normaliseSlides(foundPresentation.slides);

      const normalisedPresentation = {
        ...foundPresentation,
        slides,
      };

      setPresentation(normalisedPresentation);

      if (typeof preferredIndex === 'number') {
        const nextIndex = clampIndex(preferredIndex, slides.length);
        setCurrentSlideIndex(nextIndex);
        setPreviewSlideIndex(nextIndex);
      } else {
        setCurrentSlideIndex((prev) => clampIndex(prev, slides.length));
        setPreviewSlideIndex((prev) => clampIndex(prev, slides.length));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load presentation';
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  const slideFromQuery = Number(searchParams.get('slide') || 0);
  const safeIndex = Number.isNaN(slideFromQuery) ? 0 : Math.max(0, slideFromQuery);
  void loadPresentation(safeIndex);
}, [presentationId, searchParams]);

  const handleDeletePresentation = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.filter(
        (item) => String(item.id) !== String(presentationId)
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setDeleteModalOpen(false);
      navigate('/dashboard');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete presentation';
      showError(message);
    }
  };

  const openTitleModal = () => {
    if (!presentation) return;
    titleForm.setFieldsValue({ title: presentation.name });
    setTitleModalOpen(true);
  };

  const handleSaveTitle = async (values: TitleFormValues) => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setSavingTitle(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.map((item) =>
        String(item.id) === String(presentationId)
          ? {
              ...item,
              name: values.title,
            }
          : item
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setTitleModalOpen(false);
      await loadPresentation(currentSlideIndex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update title';
      showError(message);
    } finally {
      setSavingTitle(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });

  const handleThumbnailBeforeUpload = async (file: File) => {
    try {
      const base64 = await fileToBase64(file);
      setNewThumbnail(base64);
    } catch {
      showError('Failed to read thumbnail file');
    }
    return false;
  };

  const handleImageBeforeUpload = async (file: File) => {
    try {
        const base64 = await fileToBase64(file);
        setImageSource(base64);
    } catch {
        showError('Failed to read image file');
    }
    return false;
  };

  const handleLogout = () => {
  localStorage.removeItem('token');
  navigate('/');
};

  const openThumbnailModal = () => {
    setNewThumbnail(presentation?.thumbnail || '');
    setThumbnailModalOpen(true);
  };

  const handleSaveThumbnail = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setSavingThumbnail(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.map((item) =>
        String(item.id) === String(presentationId)
          ? {
              ...item,
              thumbnail: newThumbnail,
            }
          : item
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setThumbnailModalOpen(false);
      await loadPresentation(currentSlideIndex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update thumbnail';
      showError(message);
    } finally {
      setSavingThumbnail(false);
    }
  };

  const handleAddSlide = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setAddingSlide(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      let newSlideIndex = 0;

      const updatedPresentations = presentations.map((item) => {
        if (String(item.id) !== String(presentationId)) {
          return item;
        }

        const existingSlides = normaliseSlides(item.slides);
        const updatedSlides = [...existingSlides, { elements: [] }];
        newSlideIndex = updatedSlides.length - 1;

        return {
          ...item,
          slides: updatedSlides,
        };
      });

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setCreateSlideModalOpen(false);
      await loadPresentation(newSlideIndex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to add slide';
      showError(message);
    } finally {
      setAddingSlide(false);
    }
  };

  const handleDeleteSlide = async () => {
    if (!presentation) return;

    const slides = normaliseSlides(presentation.slides);

    if (slides.length === 1) {
      setDeleteSlideModalOpen(false);
      showError('You cannot delete the only slide. Please delete the presentation instead.');
      return;
    }

    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setDeletingSlide(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      let nextIndex = 0;

      const updatedPresentations = presentations.map((item) => {
        if (String(item.id) !== String(presentationId)) {
          return item;
        }

        const existingSlides = normaliseSlides(item.slides);
        const updatedSlides = existingSlides.filter(
          (_, index) => index !== currentSlideIndex
        );

        nextIndex = Math.max(currentSlideIndex - 1, 0);

        return {
          ...item,
          slides: updatedSlides,
        };
      });
      
      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setDeleteSlideModalOpen(false);
      await loadPresentation(nextIndex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete slide';
      showError(message);
    } finally {
      setDeletingSlide(false);
    }
  };

  const handleReorderSlides = async (fromIndex: number, toIndex: number) => {
  if (!presentation || !token) return;
  if (fromIndex === toIndex) return;

  try {
    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    let nextCurrentSlideIndex = currentSlideIndex;

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);
      const reorderedSlides = [...existingSlides];
      const [movedSlide] = reorderedSlides.splice(fromIndex, 1);
      reorderedSlides.splice(toIndex, 0, movedSlide);

      if (currentSlideIndex === fromIndex) {
        nextCurrentSlideIndex = toIndex;
      } else if (fromIndex < currentSlideIndex && toIndex >= currentSlideIndex) {
        nextCurrentSlideIndex = currentSlideIndex - 1;
      } else if (fromIndex > currentSlideIndex && toIndex <= currentSlideIndex) {
        nextCurrentSlideIndex = currentSlideIndex + 1;
      }

      return {
        ...item,
        slides: reorderedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setDraggingSlideIndex(null);
    setDragOverSlideIndex(null);
    await loadPresentation(nextCurrentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to reorder slides';
    showError(message);
  }
  };

  const openDeleteTextConfirm = (elementId: string) => {
  setPendingDeleteTextId(elementId);
  setDeleteTextModalOpen(true);
  };

  const handleDeleteText = async () => {
    if (!presentation || !token || !pendingDeleteTextId) return;

    try {
        const data = await get<StoreResponse>('/store', token);
        const presentations = data.store?.presentations || [];

        const updatedPresentations = presentations.map((item) => {
        if (String(item.id) !== String(presentationId)) {
            return item;
        }

        const existingSlides = normaliseSlides(item.slides);
        const updatedSlides = existingSlides.map((slide, index) => {
            if (index !== currentSlideIndex) return slide;
            return {
            ...slide,
            elements: slide.elements.filter(
                (element) => element.id !== pendingDeleteTextId
            ),
            };
        });

        return {
            ...item,
            slides: updatedSlides,
        };
        });

        await put(
        '/store',
        {
            store: {
            presentations: updatedPresentations,
            },
        },
        token
        );

        setDeleteTextModalOpen(false);
        setPendingDeleteTextId(null);
        await loadPresentation(currentSlideIndex);
    } catch (err) {
        const message =
        err instanceof Error ? err.message : 'Failed to delete text element';
        showError(message);
    }
  };

  const openAddImageModal = () => {
  setEditingImageId(null);
  setImageSource('');
  imageForm.setFieldsValue({
    url: '',
    alt: '',
  });
  setImageModalOpen(true);
  };

  const openEditImageModal = (element: ImageElement) => {
  setEditingImageId(element.id);
  setImageSource(element.src);
  imageForm.setFieldsValue({
    url: element.src.startsWith('data:') ? '' : element.src,
    alt: element.alt,
  });
  setImageModalOpen(true);
  };

  const openDeleteImageConfirm = (elementId: string) => {
  setPendingDeleteImageId(elementId);
  setDeleteImageModalOpen(true);
  };

  const handleDeleteImage = async () => {
  if (!presentation || !token || !pendingDeleteImageId) return;

  try {
    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);
      const updatedSlides = existingSlides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;
        return {
          ...slide,
          elements: slide.elements.filter(
            (element) => element.id !== pendingDeleteImageId
          ),
        };
      });

      return {
        ...item,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setDeleteImageModalOpen(false);
    setPendingDeleteImageId(null);
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to delete image element';
    showError(message);
  }
  };

  const handleSaveImage = async (values: ImageFormValues) => {
  if (!presentation) return;

  const finalSrc = (imageSource || values.url || '').trim();

  if (!finalSrc) {
    showError('Please provide an image URL or upload an image file.');
    return;
  }

  if (!values.alt.trim()) {
    showError('Please provide alt text for the image.');
    return;
  }

  try {
    if (!token) {
      navigate('/login');
      return;
    }

    setSavingImage(true);

    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);

      const updatedSlides = existingSlides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;

        if (editingImageId) {
          return {
            ...slide,
            elements: slide.elements.map((element) =>
              element.type === 'image' && element.id === editingImageId
                ? {
                    ...element,
                    src: finalSrc,
                    alt: values.alt.trim(),
                  }
                : element
            ),
          };
        }

        const nextLayer =
          slide.elements.length > 0
            ? Math.max(...slide.elements.map((element) => element.layer)) + 1
            : 1;

        const newElement: ImageElement = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: 'image',
          x: 0,
          y: 0,
          width: 30,
          height: 20,
          src: finalSrc,
          alt: values.alt.trim(),
          layer: nextLayer,
        };

        return {
          ...slide,
          elements: [...slide.elements, newElement],
        };
      });

      return {
        ...item,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setImageModalOpen(false);
    setEditingImageId(null);
    setImageSource('');
    imageForm.resetFields();
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save image element';
    showError(message);
  } finally {
    setSavingImage(false);
  }
  };

  const openAddTextModal = () => {
    setEditingTextId(null);
    textForm.setFieldsValue({
        text: '',
        fontSize: 1,
        color: '#111111',
        fontFamily: 'Arial, sans-serif',
    });
    setTextModalOpen(true);
    };

  const openEditTextModal = (element: TextElement) => {
    setEditingTextId(element.id);
    textForm.setFieldsValue({
        text: element.text,
        fontSize: element.fontSize,
        color: element.color,
        fontFamily: element.fontFamily,
    });
    setTextModalOpen(true);
    };

  const handleSaveText = async (values: TextFormValues) => {
    if (!presentation) return;

    if (!isHexColor(values.color.trim())) {
      showError('Please enter a valid HEX colour code like #fff or #111111.');
      return;
    }

    const colour = normaliseHexColor(values.color);

    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setSavingText(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.map((item) => {
        if (String(item.id) !== String(presentationId)) {
          return item;
        }

        const existingSlides = normaliseSlides(item.slides);

        const updatedSlides = existingSlides.map((slide, index) => {
          if (index !== currentSlideIndex) return slide;

          if (editingTextId) {
            return {
              ...slide,
              elements: slide.elements.map((element) =>
                element.id === editingTextId
                  ? {
                      ...element,
                      text: values.text,
                      fontSize: Number(values.fontSize),
                      color: colour,
                      fontFamily: values.fontFamily
                    }
                  : element
              ),
            };
          }

          const nextLayer =
            slide.elements.length > 0
              ? Math.max(...slide.elements.map((element) => element.layer)) + 1
              : 1;

          const newElement: TextElement = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: 'text',
            x: 0,
            y: 0,
            width: 30,
            height: 20,
            text: values.text,
            fontSize: Number(values.fontSize),
            fontFamily: values.fontFamily,
            color: colour,
            layer: nextLayer,
          };

          return {
            ...slide,
            elements: [...slide.elements, newElement],
          };
        });

        return {
          ...item,
          slides: updatedSlides,
        };
      });

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setTextModalOpen(false);
      setEditingTextId(null);
      await loadPresentation(currentSlideIndex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save text element';
      showError(message);
    } finally {
      setSavingText(false);
    }
  };

  const openAddVideoModal = () => {
  setEditingVideoId(null);
  videoForm.setFieldsValue({
    url: '',
    autoplay: false,
  });
  setVideoModalOpen(true);
  };

  const openEditVideoModal = (element: VideoElement) => {
  setEditingVideoId(element.id);
  videoForm.setFieldsValue({
    url: element.url,
    autoplay: element.autoplay,
  });
  setVideoModalOpen(true);
  };

  const openDeleteVideoConfirm = (elementId: string) => {
  setPendingDeleteVideoId(elementId);
  setDeleteVideoModalOpen(true);
  };

  const handleDeleteVideo = async () => {
  if (!presentation || !token || !pendingDeleteVideoId) return;

  try {
    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);
      const updatedSlides = existingSlides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;
        return {
          ...slide,
          elements: slide.elements.filter(
            (element) => element.id !== pendingDeleteVideoId
          ),
        };
      });

      return {
        ...item,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setDeleteVideoModalOpen(false);
    setPendingDeleteVideoId(null);
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to delete video element';
    showError(message);
  }
  };

  const handleSaveVideo = async (values: VideoFormValues) => {
  if (!presentation) return;

  const finalUrl = values.url.trim();

  if (!finalUrl) {
    showError('Please provide a YouTube embed URL.');
    return;
  }

  if (!finalUrl.includes('youtube.com/embed/')) {
    showError('Please enter a valid YouTube embed URL.');
    return;
  }

  try {
    if (!token) {
      navigate('/login');
      return;
    }

    setSavingVideo(true);

    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);

      const updatedSlides = existingSlides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;

        if (editingVideoId) {
          return {
            ...slide,
            elements: slide.elements.map((element) =>
              element.type === 'video' && element.id === editingVideoId
                ? {
                    ...element,
                    url: finalUrl,
                    autoplay: values.autoplay,
                  }
                : element
            ),
          };
        }

        const nextLayer =
          slide.elements.length > 0
            ? Math.max(...slide.elements.map((element) => element.layer)) + 1
            : 1;

        const newElement: VideoElement = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: 'video',
          x: 0,
          y: 0,
          width: 30,
          height: 20,
          url: finalUrl,
          autoplay: values.autoplay,
          layer: nextLayer,
        };

        return {
          ...slide,
          elements: [...slide.elements, newElement],
        };
      });

      return {
        ...item,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setVideoModalOpen(false);
    setEditingVideoId(null);
    videoForm.resetFields();
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save video element';
    showError(message);
  } finally {
    setSavingVideo(false);
  }
  };
  
  const openAddCodeModal = () => {
  setEditingCodeId(null);
  codeForm.setFieldsValue({
    code: '',
    fontSize: 1,
  });
  setCodeModalOpen(true);
  };

  const openEditCodeModal = (element: CodeElement) => {
  setEditingCodeId(element.id);
  codeForm.setFieldsValue({
    code: element.code,
    fontSize: element.fontSize,
  });
  setCodeModalOpen(true);
  };

  const openDeleteCodeConfirm = (elementId: string) => {
  setPendingDeleteCodeId(elementId);
  setDeleteCodeModalOpen(true);
  };

  const handleDeleteCode = async () => {
    if (!presentation || !token || !pendingDeleteCodeId) return;

    try {
        const data = await get<StoreResponse>('/store', token);
        const presentations = data.store?.presentations || [];

        const updatedPresentations = presentations.map((item) => {
        if (String(item.id) !== String(presentationId)) {
            return item;
        }

        const existingSlides = normaliseSlides(item.slides);
        const updatedSlides = existingSlides.map((slide, index) => {
            if (index !== currentSlideIndex) return slide;
            return {
            ...slide,
            elements: slide.elements.filter(
                (element) => element.id !== pendingDeleteCodeId
            ),
            };
        });

        return {
            ...item,
            slides: updatedSlides,
        };
        });

        await put(
        '/store',
        {
            store: {
            presentations: updatedPresentations,
            },
        },
        token
        );

        setDeleteCodeModalOpen(false);
        setPendingDeleteCodeId(null);
        await loadPresentation(currentSlideIndex);
    } catch (err) {
        const message =
        err instanceof Error ? err.message : 'Failed to delete code element';
        showError(message);
    }
  };

  const handleSaveCode = async (values: CodeFormValues) => {
  if (!presentation) return;

  const finalCode = values.code;

  if (!finalCode.trim()) {
    showError('Please enter some code.');
    return;
  }

  try {
    if (!token) {
      navigate('/login');
      return;
    }

    setSavingCode(true);

    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) {
        return item;
      }

      const existingSlides = normaliseSlides(item.slides);

      const updatedSlides = existingSlides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;

        if (editingCodeId) {
          return {
            ...slide,
            elements: slide.elements.map((element) =>
              element.type === 'code' && element.id === editingCodeId
                ? {
                    ...element,
                    code: finalCode,
                    fontSize: Number(values.fontSize),
                    language: detectCodeLanguage(finalCode),
                  }
                : element
            ),
          };
        }

        const nextLayer =
          slide.elements.length > 0
            ? Math.max(...slide.elements.map((element) => element.layer)) + 1
            : 1;

        const newElement: CodeElement = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: 'code',
          x: 0,
          y: 0,
          width: 30,
          height: 20,
          code: finalCode,
          fontSize: Number(values.fontSize),
          language: detectCodeLanguage(finalCode),
          layer: nextLayer,
        };

        return {
          ...slide,
          elements: [...slide.elements, newElement],
        };
      });

      return {
        ...item,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setCodeModalOpen(false);
    setEditingCodeId(null);
    codeForm.resetFields();
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save code element';
    showError(message);
  } finally {
    setSavingCode(false);
  }
  };

  const handleElementDragMouseDown = (
  event: React.MouseEvent<HTMLDivElement>,
  element: SlideElement
) => {
  if (event.button !== 0) return;

  const target = event.target as HTMLElement;
  if (target.classList.contains(styles.moveHandle)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  setSelectedElementId(element.id);

  setDraggingMove({
    elementId: element.id,
    startMouseX: event.clientX,
    startMouseY: event.clientY,
    startX: element.x,
    startY: element.y,
  });
  };

  const handleResizeHandleMouseDown = (
  event: React.MouseEvent<HTMLDivElement>,
  element: SlideElement,
  corner: ResizeCorner
) => {
  if (event.button !== 0) return;

  event.preventDefault();
  event.stopPropagation();

  setSelectedElementId(element.id);

  setDraggingResize({
    elementId: element.id,
    corner,
    startMouseX: event.clientX,
    startMouseY: event.clientY,
    startX: element.x,
    startY: element.y,
    startWidth: element.width,
    startHeight: element.height,
  });
  };

  const goToPreviousSlide = () => {
    setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
  };

  const goToNextSlide = (slidesLength: number) => {
    setCurrentSlideIndex((prev) => Math.min(prev + 1, slidesLength - 1));
  };

  const slideRef = useRef<HTMLDivElement | null>(null);


  const openPreview = () => {
  window.open(
    `/presentation/${presentationId}?slide=${currentSlideIndex}`,
    '_blank',
    'noopener,noreferrer'
  );
};

  const openBackgroundModal = () => {
  if (!presentation) return;

  const slides = normaliseSlides(presentation.slides);
  const currentSlide = slides[currentSlideIndex];
  const currentBg = currentSlide.background;
  const defaultBg = presentation.defaultBackground || DEFAULT_BACKGROUND;

  backgroundForm.setFieldsValue({
    currentMode: currentBg ? 'custom' : 'default',
    currentType: currentBg?.type || 'solid',
    currentSolidColor: currentBg?.solidColor || '#ffffff',
    currentGradientFrom: currentBg?.gradientFrom || '#ffffff',
    currentGradientTo: currentBg?.gradientTo || '#e5e7eb',
    currentGradientDirection: currentBg?.gradientDirection || 'to bottom',
    currentImageUrl: currentBg?.imageUrl || '',

    defaultType: defaultBg.type || 'solid',
    defaultSolidColor: defaultBg.solidColor || '#ffffff',
    defaultGradientFrom: defaultBg.gradientFrom || '#ffffff',
    defaultGradientTo: defaultBg.gradientTo || '#e5e7eb',
    defaultGradientDirection: defaultBg.gradientDirection || 'to bottom',
    defaultImageUrl: defaultBg.imageUrl || '',
  });

  setBackgroundImageSource(currentBg?.imageUrl || '');
  setDefaultBackgroundImageSource(defaultBg.imageUrl || '');
  setBackgroundModalOpen(true);
  };

  const buildBackgroundConfig = (
  prefix: 'current' | 'default',
  values: BackgroundFormValues,
  uploadedImage?: string
): BackgroundConfig => {
  const type = values[`${prefix}Type` as const] as BackgroundType;

  if (type === 'solid') {
    return {
      type,
      solidColor: values[`${prefix}SolidColor` as const] || '#ffffff',
    };
  }

  if (type === 'gradient') {
    return {
      type,
      gradientFrom: values[`${prefix}GradientFrom` as const] || '#ffffff',
      gradientTo: values[`${prefix}GradientTo` as const] || '#e5e7eb',
      gradientDirection:
        values[`${prefix}GradientDirection` as const] || 'to bottom',
    };
  }

  return {
    type,
    imageUrl: uploadedImage || values[`${prefix}ImageUrl` as const] || '',
  };
  };

  const handleSaveBackground = async (values: BackgroundFormValues) => {
  if (!presentation || !token) return;

  try {
    setSavingBackground(true);

    const defaultBackground = buildBackgroundConfig(
      'default',
      values,
      defaultBackgroundImageSource
    );

    const currentBackground =
      values.currentMode === 'custom'
        ? buildBackgroundConfig('current', values, backgroundImageSource)
        : null;

    const data = await get<StoreResponse>('/store', token);
    const presentations = data.store?.presentations || [];

    const updatedPresentations = presentations.map((item) => {
      if (String(item.id) !== String(presentationId)) return item;

      const existingSlides = normaliseSlides(item.slides);
      const updatedSlides = existingSlides.map((slide, index) =>
        index === currentSlideIndex
          ? { ...slide, background: currentBackground }
          : slide
      );

      return {
        ...item,
        defaultBackground,
        slides: updatedSlides,
      };
    });

    await put(
      '/store',
      {
        store: {
          presentations: updatedPresentations,
        },
      },
      token
    );

    setBackgroundModalOpen(false);
    await loadPresentation(currentSlideIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to save background';
    showError(message);
  } finally {
    setSavingBackground(false);
  }
  };

  



  useEffect(() => {
    if (!presentation) return;

    const slidesLength = presentation.slides?.length || 1;

    const handleKeyDown = (event: KeyboardEvent) => {
   

      if (event.key === 'ArrowLeft' && currentSlideIndex > 0) {
        setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
      }

      if (event.key === 'ArrowRight' && currentSlideIndex < slidesLength - 1) {
        setCurrentSlideIndex((prev) => Math.min(prev + 1, slidesLength - 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [presentation, currentSlideIndex]);

  useEffect(() => {
  if (!draggingMove || !presentation) return;

  const handleMouseMove = (event: MouseEvent) => {
    if (!slideRef.current) return;

    const rect = slideRef.current.getBoundingClientRect();
    const currentSlide = presentation.slides[currentSlideIndex];
    const target = currentSlide.elements.find((el) => el.id === draggingMove.elementId);
    if (!target) return;

    const deltaXPercent =
      ((event.clientX - draggingMove.startMouseX) / rect.width) * 100;
    const deltaYPercent =
      ((event.clientY - draggingMove.startMouseY) / rect.height) * 100;

    const nextX = Math.min(
      Math.max(0, draggingMove.startX + deltaXPercent),
      100 - target.width
    );

    const nextY = Math.min(
      Math.max(0, draggingMove.startY + deltaYPercent),
      100 - target.height
    );

    setPresentation((prev) => {
      if (!prev) return prev;

      const updatedSlides = prev.slides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;

        return {
          ...slide,
          elements: slide.elements.map((el) =>
            el.id === draggingMove.elementId
              ? { ...el, x: nextX, y: nextY }
              : el
          ),
        };
      });

      return {
        ...prev,
        slides: updatedSlides,
      };
    });
  };

  const handleMouseUp = async () => {
    setDraggingMove(null);
  };

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);

  return () => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };
}, [draggingMove, presentation, currentSlideIndex]);
  
  useEffect(() => {
  if (draggingMove !== null) return;
  if (!presentation || !token) return;

  const saveMovedElements = async () => {
    try {
      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.map((item) =>
        String(item.id) === String(presentationId)
          ? {
              ...item,
              slides: presentation.slides,
            }
          : item
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );
    } catch {
      // 不打断 UI
    }
  };

  void saveMovedElements();
}, [draggingMove, presentation, token, presentationId]);

  useEffect(() => {
  if (!draggingResize || !presentation) return;

  const handleMouseMove = (event: MouseEvent) => {
    if (!slideRef.current) return;

    const rect = slideRef.current.getBoundingClientRect();
    const currentSlide = presentation.slides[currentSlideIndex];
    const target = currentSlide.elements.find((el) => el.id === draggingResize.elementId);
    if (!target) return;

    const deltaXPercent =
      ((event.clientX - draggingResize.startMouseX) / rect.width) * 100;
    const deltaYPercent =
      ((event.clientY - draggingResize.startMouseY) / rect.height) * 100;

    let nextX = draggingResize.startX;
    let nextY = draggingResize.startY;
    let nextWidth = draggingResize.startWidth;
    let nextHeight = draggingResize.startHeight;

    if (draggingResize.corner === 'bottom-right') {
      nextWidth = draggingResize.startWidth + deltaXPercent;
      nextHeight = draggingResize.startHeight + deltaYPercent;
    }

    if (draggingResize.corner === 'bottom-left') {
      nextX = draggingResize.startX + deltaXPercent;
      nextWidth = draggingResize.startWidth - deltaXPercent;
      nextHeight = draggingResize.startHeight + deltaYPercent;
    }

    if (draggingResize.corner === 'top-right') {
      nextY = draggingResize.startY + deltaYPercent;
      nextWidth = draggingResize.startWidth + deltaXPercent;
      nextHeight = draggingResize.startHeight - deltaYPercent;
    }

    if (draggingResize.corner === 'top-left') {
      nextX = draggingResize.startX + deltaXPercent;
      nextY = draggingResize.startY + deltaYPercent;
      nextWidth = draggingResize.startWidth - deltaXPercent;
      nextHeight = draggingResize.startHeight - deltaYPercent;
    }

    nextWidth = Math.max(1, nextWidth);
    nextHeight = Math.max(1, nextHeight);

    if (nextX < 0) {
      nextWidth += nextX;
      nextX = 0;
    }

    if (nextY < 0) {
      nextHeight += nextY;
      nextY = 0;
    }

    if (nextX + nextWidth > 100) {
      nextWidth = 100 - nextX;
    }

    if (nextY + nextHeight > 100) {
      nextHeight = 100 - nextY;
    }

    nextWidth = Math.max(1, nextWidth);
    nextHeight = Math.max(1, nextHeight);
    nextX = Math.min(nextX, 100 - nextWidth);
    nextY = Math.min(nextY, 100 - nextHeight);

    setPresentation((prev) => {
      if (!prev) return prev;

      const updatedSlides = prev.slides.map((slide, index) => {
        if (index !== currentSlideIndex) return slide;

        return {
          ...slide,
          elements: slide.elements.map((el) =>
            el.id === draggingResize.elementId
              ? {
                  ...el,
                  x: nextX,
                  y: nextY,
                  width: nextWidth,
                  height: nextHeight,
                }
              : el
          ),
        };
      });

      return {
        ...prev,
        slides: updatedSlides,
      };
    });
  };

  const handleMouseUp = () => {
    setDraggingResize(null);
  };

  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);

  return () => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };
}, [draggingResize, presentation, currentSlideIndex]);
  
  useEffect(() => {
  if (draggingResize !== null) return;
  if (!presentation || !token) return;

  const saveResizedElements = async () => {
    try {
      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.map((item) =>
        String(item.id) === String(presentationId)
          ? {
              ...item,
              slides: presentation.slides,
            }
          : item
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );
    } catch {
    }
  };

  void saveResizedElements();
}, [draggingResize, presentation, token, presentationId]);

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <Spin size="large" />
      </div>
    );
  }

  if (!presentation) {
    return null;
  }

  const slides = normaliseSlides(presentation.slides);
  const currentSlide = slides[currentSlideIndex];
  const previewSlide = slides[previewSlideIndex];
  const currentBackground = getResolvedBackground(currentSlide, presentation);

  const slideCount = slides.length;
  const currentSlideNumber = currentSlideIndex + 1;
  const isFirstSlide = currentSlideIndex === 0;
  const isLastSlide = currentSlideIndex === slideCount - 1;
  const isFirstPreviewSlide = previewSlideIndex === 0;
  const isLastPreviewSlide = previewSlideIndex === slideCount - 1;

  return (
    <>
      <div className={styles.page}>
        <div className={styles.header}>
          <div className={styles.logoWrap}>
            <div className={styles.logoBox}>P</div>
            <div className={styles.logoText}>Presto</div>
          </div>

          <div className={styles.actions}>
            <Button className={styles.backBtn} onClick={() => navigate('/dashboard')}>
              Back
            </Button>

            <Button
            danger
            icon={<LogoutOutlined />}
            className={styles.logoutBtn}
            onClick={handleLogout}
          >Logout</Button>

            <Button
              danger
              className={styles.deleteBtn}
              onClick={() => setDeleteModalOpen(true)}
            >
              Delete Presentation
            </Button>
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.headingBlock}>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{presentation.name}</h1>

              <div className={styles.titleActions}>
                <Button
                  icon={<EditOutlined />}
                  className={styles.secondaryBtn}
                  onClick={openTitleModal}
                >
                  Edit Title
                </Button>

                <Button
                  icon={<PictureOutlined />}
                  className={styles.secondaryBtn}
                  onClick={openThumbnailModal}
                >
                  Update Thumbnail
                </Button>
                

                <Button
                  icon={<PlusOutlined />}
                  className={styles.secondaryBtn}
                  onClick={() => setCreateSlideModalOpen(true)}
                  loading={addingSlide}
                >
                  New Slide
                </Button>

                <Button
                  danger
                  icon={<DeleteOutlined />}
                  className={styles.deleteSlideBtn}
                  onClick={() => setDeleteSlideModalOpen(true)}
                  loading={deletingSlide}
                >
                  Delete Slide
                </Button>
              </div>
            </div>

            <p className={styles.subTitle}>
              Editing presentation • Slide {currentSlideNumber} / {slideCount}
            </p>
          </div>

          <div className={styles.editorLayout}>
            <div className={styles.toolbar}>
              <div className={styles.toolbarHeader}>
                <ToolOutlined />
                <span>Tools</span>
              </div>

              <div className={styles.toolbarGroup}>
                <div className={styles.toolbarGroupTitle}>Slide</div>
                <Button
                  icon={<PlusOutlined />}
                  className={styles.toolbarBtn}
                  onClick={() => setCreateSlideModalOpen(true)}
                  loading={addingSlide}
                  block
                >
                  New Slide
                </Button>
                <Button
                  icon={<PlayCircleOutlined />}
                  className={styles.toolbarBtn}
                  onClick={openPreview}
                  block
                >
                  Present
                </Button>
              </div>

              <div className={styles.toolbarGroup}>
                <div className={styles.toolbarGroupTitle}>Elements</div>
                <Button
                  icon={<FontSizeOutlined />}
                  className={styles.toolbarBtn}
                  onClick={openAddTextModal}
                  block
                >
                  Add Text
                </Button>
                <Button
                  icon={<PictureOutlined />}
                  className={styles.toolbarBtn}
                  onClick={openAddImageModal}
                  block
                  >
                  Add Image
                </Button>
                <Button
                    className={styles.toolbarBtn}
                    onClick={openAddVideoModal}
                    block
                    >
                    Add Video
                </Button>
                <Button
                    className={styles.toolbarBtn}
                    onClick={openAddCodeModal}
                    block
                    >
                    Add Code
                    </Button>
                <Button
                    icon={<ToolOutlined />}
                    className={styles.toolbarBtn}
                    onClick={openBackgroundModal}
                    block
                    >
                    Background
                    </Button>
                <Button
                    className={styles.toolbarBtn}
                    onClick={() => setSlidePanelOpen(true)}
                    block
                    >
                    Slides
                    </Button>
                
              </div>
            </div>

            <div className={styles.workspace}>
              <div className={styles.sidebar}>
                <div className={styles.sidebarInner}>
                  {slides.map((slide, index) => (
                    <button
                        key={index}
                        type="button"
                        className={`${styles.thumbnailItem} ${
                        index === currentSlideIndex ? styles.thumbnailItemActive : ''
                        }`}
                        onClick={() => setCurrentSlideIndex(index)}
                    >
                        <SlideCanvas
                        slideNumber={index + 1}
                        elements={slide.elements}
                        variant="thumb"
                        background={getResolvedBackground(slide, presentation)}
                        />
                        <div className={styles.thumbnailNumber}>{index + 1}</div>
                    </button>
                    ))}

                  <div className={styles.sidebarTools}>
                    <button
                      type="button"
                      className={styles.sidebarToolBtn}
                      onClick={openPreview}
                      aria-label="Play presentation"
                    >
                      <PlayCircleOutlined />
                    </button>

                    <button
                      type="button"
                      className={styles.sidebarToolBtn}
                      onClick={() => setCreateSlideModalOpen(true)}
                      aria-label="Add slide"
                    >
                      <PlusOutlined />
                    </button>
                  </div>
                </div>
              </div>

              <div className={styles.mainArea}>
                <div className={styles.main}>
                  <div
                    ref={slideRef}
                    className={styles.slideStage}
                    onClick={() => setSelectedElementId(null)}
                    >
                    {slideCount >= 2 ? (
                      <>
                        <button
                          type="button"
                          className={`${styles.navArrow} ${styles.leftArrow} ${
                            isFirstSlide ? styles.navArrowDisabled : ''
                          }`}
                          onClick={goToPreviousSlide}
                          disabled={isFirstSlide}
                          aria-label="Previous slide"
                        >
                          <LeftOutlined />
                        </button>

                        <button
                          type="button"
                          className={`${styles.navArrow} ${styles.rightArrow} ${
                            isLastSlide ? styles.navArrowDisabled : ''
                          }`}
                          onClick={() => goToNextSlide(slideCount)}
                          disabled={isLastSlide}
                          aria-label="Next slide"
                        >
                          <RightOutlined />
                        </button>
                      </>
                    ) : null}

                    <SlideCanvas
                        slideNumber={currentSlideNumber}
                        elements={currentSlide.elements}
                        variant="main"
                        background={currentBackground}
                        onEditText={openEditTextModal}
                        onEditImage={openEditImageModal}
                        onEditVideo={openEditVideoModal}
                        onEditCode={openEditCodeModal}
                        onDeleteElement={(elementId) => {
                            const target = currentSlide.elements.find((el) => el.id === elementId);
                            if (!target) return;

                            if (target.type === 'text') {
                            openDeleteTextConfirm(elementId);
                            } else if (target.type === 'image') {
                            openDeleteImageConfirm(elementId);
                            } else if (target.type === 'video') {
                            openDeleteVideoConfirm(elementId);
                            } else {
                            openDeleteCodeConfirm(elementId);
                            }
                        }}
                        selectedElementId={selectedElementId}
                        onSelectElement={setSelectedElementId}
                        onElementDragMouseDown={handleElementDragMouseDown}
                        onResizeHandleMouseDown={handleResizeHandleMouseDown}       
                        />
                    <Modal
                        title="Delete this text box?"
                        open={deleteTextModalOpen}
                        onCancel={() => {
                            setDeleteTextModalOpen(false);
                            setPendingDeleteTextId(null);
                        }}
                        footer={[
                            <Button
                            key="cancel"
                            onClick={() => {
                                setDeleteTextModalOpen(false);
                                setPendingDeleteTextId(null);
                            }}
                            >
                            Cancel
                            </Button>,
                            <Button
                            key="delete"
                            type="primary"
                            danger
                            onClick={handleDeleteText}
                            >
                            Delete
                            </Button>,
                        ]}
                        >
                        <p>This will delete the selected text box.</p>
                    </Modal>
                    <Modal
                        title="Delete this image?"
                        open={deleteImageModalOpen}
                        onCancel={() => {
                            setDeleteImageModalOpen(false);
                            setPendingDeleteImageId(null);
                        }}
                        footer={[
                            <Button
                            key="cancel"
                            onClick={() => {
                                setDeleteImageModalOpen(false);
                                setPendingDeleteImageId(null);
                            }}
                            >
                            Cancel
                            </Button>,
                            <Button
                            key="delete"
                            type="primary"
                            danger
                            onClick={handleDeleteImage}
                            >
                            Delete
                            </Button>,
                        ]}
                        >
                        <p>This will delete the selected image.</p>
                    </Modal>
                    <Modal
                        title={editingImageId ? 'Edit Image' : 'Add Image'}
                        open={imageModalOpen}
                        onCancel={() => {
                            setImageModalOpen(false);
                            setEditingImageId(null);
                            setImageSource('');
                        }}
                        footer={null}
                        >
                        <Form form={imageForm} layout="vertical" onFinish={handleSaveImage}>
                            

                            <Form.Item label="Image URL" name="url">
                            <Input placeholder="https://example.com/image.png" />
                            </Form.Item>

                            <Form.Item label="Or Upload Image">
                            <Upload
                                beforeUpload={handleImageBeforeUpload}
                                maxCount={1}
                                fileList={[] as UploadFile[]}
                                showUploadList={false}
                            >
                                <Button block>Upload Image</Button>
                            </Upload>
                            </Form.Item>

                            <Form.Item
                            label="Alt Text"
                            name="alt"
                            rules={[{ required: true, message: 'Please enter alt text' }]}
                            >
                            <Input placeholder="Describe the image" />
                            </Form.Item>

                           

                            <Form.Item style={{ marginBottom: 0 }}>
                            <Button type="primary" htmlType="submit" loading={savingImage} block>
                                Save
                            </Button>
                            </Form.Item>
                        </Form>
                        </Modal>
                    <Modal
                        title={editingVideoId ? 'Edit Video' : 'Add Video'}
                        open={videoModalOpen}
                        onCancel={() => {
                            setVideoModalOpen(false);
                            setEditingVideoId(null);
                            videoForm.resetFields();
                        }}
                        footer={null}
                        >
                        <Form form={videoForm} layout="vertical" onFinish={handleSaveVideo}>
                           

                            <Form.Item
                            label="YouTube Embed URL"
                            name="url"
                            rules={[{ required: true, message: 'Please enter a YouTube embed URL' }]}
                            >
                            <Input placeholder="https://www.youtube.com/embed/..." />
                            </Form.Item>

                            <Form.Item label="Autoplay" name="autoplay" valuePropName="checked">
                            <input type="checkbox" />
                            </Form.Item>

                           

                            <Form.Item style={{ marginBottom: 0 }}>
                            <Button type="primary" htmlType="submit" loading={savingVideo} block>
                                Save
                            </Button>
                            </Form.Item>
                        </Form>
                        </Modal>
                    <Modal
                        title="Delete this video?"
                        open={deleteVideoModalOpen}
                        onCancel={() => {
                            setDeleteVideoModalOpen(false);
                            setPendingDeleteVideoId(null);
                        }}
                        footer={[
                            <Button
                            key="cancel"
                            onClick={() => {
                                setDeleteVideoModalOpen(false);
                                setPendingDeleteVideoId(null);
                            }}
                            >
                            Cancel
                            </Button>,
                            <Button key="delete" type="primary" danger onClick={handleDeleteVideo}>
                            Delete
                            </Button>,
                        ]}
                        >
                        <p>This will delete the selected video.</p>
                        </Modal>
                    <Modal
                        title={editingCodeId ? 'Edit Code' : 'Add Code'}
                        open={codeModalOpen}
                        onCancel={() => {
                            setCodeModalOpen(false);
                            setEditingCodeId(null);
                            codeForm.resetFields();
                        }}
                        footer={null}
                        >
                        <Form form={codeForm} layout="vertical" onFinish={handleSaveCode}>
                           

                            <Form.Item
                            label="Code"
                            name="code"
                            rules={[{ required: true, message: 'Please enter code' }]}
                            >
                            <Input.TextArea rows={8} />
                            </Form.Item>

                            <Form.Item
                            label="Font Size (em)"
                            name="fontSize"
                            rules={[{ required: true, message: 'Enter font size' }]}
                            >
                            <InputNumber min={0.1} step={0.1} precision={1} style={{ width: '100%' }} />
                            </Form.Item>


                            <Form.Item style={{ marginBottom: 0 }}>
                            <Button type="primary" htmlType="submit" loading={savingCode} block>
                                Save
                            </Button>
                            </Form.Item>
                        </Form>
                        </Modal>
                    <Modal
                        title="Delete this code block?"
                        open={deleteCodeModalOpen}
                        onCancel={() => {
                            setDeleteCodeModalOpen(false);
                            setPendingDeleteCodeId(null);
                        }}
                        footer={[
                            <Button
                            key="cancel"
                            onClick={() => {
                                setDeleteCodeModalOpen(false);
                                setPendingDeleteCodeId(null);
                            }}
                            >
                            Cancel
                            </Button>,
                            <Button key="delete" type="primary" danger onClick={handleDeleteCode}>
                            Delete
                            </Button>,
                        ]}
                        >
                        <p>This will delete the selected code block.</p>
                        </Modal>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Modal
          title="Are you sure?"
          open={deleteModalOpen}
          onCancel={() => setDeleteModalOpen(false)}
          footer={[
            <Button key="no" onClick={() => setDeleteModalOpen(false)}>
              No
            </Button>,
            <Button
              key="yes"
              type="primary"
              danger
              onClick={handleDeletePresentation}
            >
              Yes
            </Button>,
          ]}
        >
          <p>This presentation will be deleted permanently.</p>
        </Modal>

        <Modal
          title="Create new slide?"
          open={createSlideModalOpen}
          onCancel={() => setCreateSlideModalOpen(false)}
          footer={[
            <Button key="cancel" onClick={() => setCreateSlideModalOpen(false)}>
              Cancel
            </Button>,
            <Button
              key="create"
              type="primary"
              loading={addingSlide}
              onClick={handleAddSlide}
            >
              Create
            </Button>,
          ]}
        >
          <p>A new slide will be added to the end of this presentation.</p>
        </Modal>

        <Modal
          title="Delete this slide?"
          open={deleteSlideModalOpen}
          onCancel={() => setDeleteSlideModalOpen(false)}
          footer={[
            <Button key="cancel" onClick={() => setDeleteSlideModalOpen(false)}>
              Cancel
            </Button>,
            <Button
              key="delete"
              type="primary"
              danger
              loading={deletingSlide}
              onClick={handleDeleteSlide}
            >
              Delete
            </Button>,
          ]}
        >
          <p>This will delete the current slide.</p>
        </Modal>

        <Modal
          title="Edit Title"
          open={titleModalOpen}
          onCancel={() => setTitleModalOpen(false)}
          footer={null}
        >
          <Form form={titleForm} layout="vertical" onFinish={handleSaveTitle}>
            <Form.Item
              label="Presentation Title"
              name="title"
              rules={[{ required: true, message: 'Please enter a title' }]}
            >
              <Input />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={savingTitle} block>
                Save
              </Button>
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title="Update Thumbnail"
          open={thumbnailModalOpen}
          onCancel={() => setThumbnailModalOpen(false)}
          footer={[
            <Button key="cancel" onClick={() => setThumbnailModalOpen(false)}>
              Cancel
            </Button>,
            <Button
              key="save"
              type="primary"
              loading={savingThumbnail}
              onClick={handleSaveThumbnail}
            >
              Save
            </Button>,
          ]}
        >
          <div className={styles.thumbnailModalBody}>
            <div className={styles.thumbnailModalPreviewWrap}>
              {newThumbnail ? (
                <div
                  className={styles.thumbnailModalPreview}
                  style={{ backgroundImage: `url(${newThumbnail})` }}
                />
              ) : (
                <div className={styles.thumbnailModalEmpty}>No thumbnail selected</div>
              )}
            </div>

            <Upload
              beforeUpload={handleThumbnailBeforeUpload}
              maxCount={1}
              fileList={[] as UploadFile[]}
              showUploadList={false}
            >
              <Button block>Upload New Thumbnail</Button>
            </Upload>
          </div>
        </Modal>

        <Modal
          title={editingTextId ? 'Edit Text Box' : 'Add Text Box'}
          open={textModalOpen}
          onCancel={() => {
            setTextModalOpen(false);
            setEditingTextId(null);
          }}
          footer={null}
        >
          <Form form={textForm} layout="vertical" onFinish={handleSaveText}>

            <Form.Item
              label="Text"
              name="text"
              rules={[{ required: true, message: 'Please enter text' }]}
            >
              <Input.TextArea rows={4} />
            </Form.Item>

            <div className={styles.formRow}>
              <Form.Item
                label="Font Size (em)"
                name="fontSize"
                className={styles.formHalf}
                rules={[{ required: true, message: 'Enter font size' }]}
              >
                <InputNumber min={0.1} step={0.1} precision={1} style={{ width: '100%' }} />
              </Form.Item>

              <Form.Item
                label="Font family"
                name="fontFamily"
                rules={[{ required: true, message: 'Please select a font family' }]}
                >
                <Select
                    options={[
                    { label: 'Arial', value: 'Arial, sans-serif' },
                    { label: 'Times New Roman', value: '"Times New Roman", serif' },
                    { label: 'Courier New', value: '"Courier New", monospace' },
                    ]}
                />
                </Form.Item>

              <Form.Item
                label="HEX Color"
                name="color"
                className={styles.formHalf}
                rules={[{ required: true, message: 'Enter HEX color' }]}
              >
                <Input placeholder="#fff or #111111" />
              </Form.Item>
            </div>

           

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={savingText} block>
                Save
              </Button>
            </Form.Item>
          </Form>
        </Modal>
        <Modal
            title="Background"
            open={backgroundModalOpen}
            onCancel={() => setBackgroundModalOpen(false)}
            onOk={() => backgroundForm.submit()}
            confirmLoading={savingBackground}
            width={760}
            >
            <Form<BackgroundFormValues>
                form={backgroundForm}
                layout="vertical"
                onFinish={handleSaveBackground}
            >
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Current slide background</div>

                <Form.Item
                label="Use background"
                name="currentMode"
                rules={[{ required: true, message: 'Please choose how this slide uses background' }]}
                >
                <Select
                    options={[
                    { label: 'Use default background', value: 'default' },
                    { label: 'Custom background for this slide', value: 'custom' },
                    ]}
                />
                </Form.Item>

                <Form.Item noStyle shouldUpdate={(prev, cur) => prev.currentMode !== cur.currentMode}>
                {({ getFieldValue }) =>
                    getFieldValue('currentMode') === 'custom' ? (
                    <>
                        <Form.Item
                        label="Current slide background type"
                        name="currentType"
                        rules={[{ required: true, message: 'Please choose current slide background type' }]}
                        >
                        <Select
                            options={[
                            { label: 'Solid colour', value: 'solid' },
                            { label: 'Gradient', value: 'gradient' },
                            { label: 'Image', value: 'image' },
                            ]}
                        />
                        </Form.Item>

                        <Form.Item noStyle shouldUpdate={(prev, cur) => prev.currentType !== cur.currentType}>
                        {({ getFieldValue }) => {
                            const currentType = getFieldValue('currentType');

                            if (currentType === 'solid') {
                            return (
                                <Form.Item
                                label="Solid colour"
                                name="currentSolidColor"
                                rules={[{ required: true, message: 'Please enter a HEX colour' }]}
                                >
                                <Input placeholder="#ffffff" />
                                </Form.Item>
                            );
                            }

                            if (currentType === 'gradient') {
                            return (
                                <>
                                <div className={styles.formRow}>
                                    <Form.Item
                                    label="Gradient from"
                                    name="currentGradientFrom"
                                    className={styles.formHalf}
                                    rules={[{ required: true, message: 'Enter start colour' }]}
                                    >
                                    <Input placeholder="#ffffff" />
                                    </Form.Item>

                                    <Form.Item
                                    label="Gradient to"
                                    name="currentGradientTo"
                                    className={styles.formHalf}
                                    rules={[{ required: true, message: 'Enter end colour' }]}
                                    >
                                    <Input placeholder="#e5e7eb" />
                                    </Form.Item>
                                </div>

                                <Form.Item
                                    label="Gradient direction"
                                    name="currentGradientDirection"
                                    rules={[{ required: true, message: 'Please choose a direction' }]}
                                >
                                    <Select
                                    options={[
                                        { label: 'Top to bottom', value: 'to bottom' },
                                        { label: 'Left to right', value: 'to right' },
                                        { label: 'Top-left to bottom-right', value: 'to bottom right' },
                                    ]}
                                    />
                                </Form.Item>
                                </>
                            );
                            }

                            return (
                            <>
                                <Form.Item label="Image URL" name="currentImageUrl">
                                <Input
                                    placeholder="https://example.com/background.jpg"
                                    onChange={(e) => setBackgroundImageSource(e.target.value)}
                                />
                                </Form.Item>

                                <Form.Item label="Or upload image">
                                <Upload
                                    accept="image/*"
                                    beforeUpload={async (file) => {
                                    try {
                                        const base64 = await fileToBase64(file);
                                        setBackgroundImageSource(base64);
                                        backgroundForm.setFieldsValue({
                                        currentImageUrl: base64,
                                        });
                                    } catch {
                                        showError('Failed to read background image file');
                                    }
                                    return false;
                                    }}
                                    maxCount={1}
                                    fileList={[]}
                                >
                                    <Button icon={<PictureOutlined />}>Upload current slide background</Button>
                                </Upload>
                                </Form.Item>
                            </>
                            );
                        }}
                        </Form.Item>
                    </>
                    ) : null
                }
                </Form.Item>

                <div
                style={{
                    marginTop: 12,
                    marginBottom: 12,
                    borderTop: '1px solid #f0f0f0',
                }}
                />

                <div style={{ fontWeight: 700, marginBottom: 12 }}>Default background</div>

                <Form.Item
                label="Default background type"
                name="defaultType"
                rules={[{ required: true, message: 'Please choose default background type' }]}
                >
                <Select
                    options={[
                    { label: 'Solid colour', value: 'solid' },
                    { label: 'Gradient', value: 'gradient' },
                    { label: 'Image', value: 'image' },
                    ]}
                />
                </Form.Item>

                <Form.Item noStyle shouldUpdate={(prev, cur) => prev.defaultType !== cur.defaultType}>
                {({ getFieldValue }) => {
                    const defaultType = getFieldValue('defaultType');

                    if (defaultType === 'solid') {
                    return (
                        <Form.Item
                        label="Default solid colour"
                        name="defaultSolidColor"
                        rules={[{ required: true, message: 'Please enter a HEX colour' }]}
                        >
                        <Input placeholder="#ffffff" />
                        </Form.Item>
                    );
                    }

                    if (defaultType === 'gradient') {
                    return (
                        <>
                        <div className={styles.formRow}>
                            <Form.Item
                            label="Default gradient from"
                            name="defaultGradientFrom"
                            className={styles.formHalf}
                            rules={[{ required: true, message: 'Enter start colour' }]}
                            >
                            <Input placeholder="#ffffff" />
                            </Form.Item>

                            <Form.Item
                            label="Default gradient to"
                            name="defaultGradientTo"
                            className={styles.formHalf}
                            rules={[{ required: true, message: 'Enter end colour' }]}
                            >
                            <Input placeholder="#e5e7eb" />
                            </Form.Item>
                        </div>

                        <Form.Item
                            label="Default gradient direction"
                            name="defaultGradientDirection"
                            rules={[{ required: true, message: 'Please choose a direction' }]}
                        >
                            <Select
                            options={[
                                { label: 'Top to bottom', value: 'to bottom' },
                                { label: 'Left to right', value: 'to right' },
                                { label: 'Top-left to bottom-right', value: 'to bottom right' },
                            ]}
                            />
                        </Form.Item>
                        </>
                    );
                    }

                    return (
                    <>
                        <Form.Item label="Default image URL" name="defaultImageUrl">
                        <Input
                            placeholder="https://example.com/default-background.jpg"
                            onChange={(e) => setDefaultBackgroundImageSource(e.target.value)}
                        />
                        </Form.Item>

                        <Form.Item label="Or upload image">
                        <Upload
                            accept="image/*"
                            beforeUpload={async (file) => {
                            try {
                                const base64 = await fileToBase64(file);
                                setDefaultBackgroundImageSource(base64);
                                backgroundForm.setFieldsValue({
                                defaultImageUrl: base64,
                                });
                            } catch {
                                showError('Failed to read default background image file');
                            }
                            return false;
                            }}
                            maxCount={1}
                            fileList={[]}
                        >
                            <Button icon={<PictureOutlined />}>Upload default background</Button>
                        </Upload>
                        </Form.Item>
                    </>
                    );
                }}
                </Form.Item>
            </Form>
            </Modal>
        <Modal
            title="Slide Control Panel"
            open={slidePanelOpen}
            onCancel={() => setSlidePanelOpen(false)}
            footer={null}
            width={520}
            closeIcon={<CloseOutlined />}
            >
            <div className={styles.slidePanelList}>
                {slides.map((slide, index) => (
                    <div
                        key={`slide-panel-${index}`}
                        draggable
                        className={`${styles.slidePanelItem} ${
                        index === currentSlideIndex ? styles.slidePanelItemActive : ''
                        } ${
                        dragOverSlideIndex === index ? styles.slidePanelItemDropTarget : ''
                        }`}
                        onDragStart={() => {
                        setDraggingSlideIndex(index);
                        }}
                        onDragOver={(e) => {
                        e.preventDefault();
                        if (draggingSlideIndex !== index) {
                            setDragOverSlideIndex(index);
                        }
                        }}
                        onDragLeave={() => {
                        setDragOverSlideIndex((prev) => (prev === index ? null : prev));
                        }}
                        onDrop={async (e) => {
                        e.preventDefault();
                        if (draggingSlideIndex === null) return;
                        await handleReorderSlides(draggingSlideIndex, index);
                        }}
                        onDragEnd={() => {
                        setDraggingSlideIndex(null);
                        setDragOverSlideIndex(null);
                        }}
                    >
                        <button
                        type="button"
                        className={styles.slidePanelButton}
                        onClick={() => {
                            setCurrentSlideIndex(index);
                            setSlidePanelOpen(false);
                        }}
                        >
                        <div className={styles.slidePanelLabel}>Slide {index + 1}</div>

                        <div className={styles.slidePanelPreview}>
                            <SlideCanvas
                            slideNumber={index + 1}
                            elements={slide.elements}
                            variant="thumb"
                            background={getResolvedBackground(slide, presentation)}
                            />
                        </div>
                        </button>
                    </div>
                    ))}
            </div>
            </Modal>

        <ErrorPopup
          open={errorOpen}
          message={errorMessage}
          onClose={() => setErrorOpen(false)}
        />
      </div>

      
    </>
  );
};

export default Edit;




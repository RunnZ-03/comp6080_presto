import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { get } from '../utils/helpers';
import styles from '../edit/edit.module.css';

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

type CodeElement = {
  id: string;
  type: 'code';
  x: number;
  y: number;
  width: number;
  height: number;
  code: string;
  fontSize: number;
  language: 'c' | 'python' | 'javascript';
  layer: number;
};

type SlideElement = TextElement | ImageElement | VideoElement | CodeElement;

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

type PresentationData = {
  id: number | string;
  name: string;
  description?: string;
  thumbnail?: string;
  defaultBackground?: BackgroundConfig;
  slides: SlideData[];
};

type StoreResponse = {
  store?: {
    presentations?: PresentationData[];
  };
};

const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'solid',
  solidColor: '#ffffff',
};

const getResolvedBackground = (
  slide: SlideData,
  presentation: PresentationData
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

const Presentation: React.FC = () => {
  const { presentationId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();  
  const navigate = useNavigate();

  const [presentation, setPresentation] = useState<PresentationData | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const token = localStorage.getItem('token');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionStage, setTransitionStage] = useState<'idle' | 'fadeOut' | 'fadeIn'>('idle');

  useEffect(() => {
    const loadPresentation = async () => {
      try {
        if (!token) {
          navigate('/login');
          return;
        }

        const data = await get<StoreResponse>('/store', token);
        const presentations = data.store?.presentations || [];

        const foundPresentation =
          presentations.find((item) => String(item.id) === String(presentationId)) || null;

        if (!foundPresentation) {
          navigate('/dashboard');
          return;
        }

        setPresentation(foundPresentation);

        const slideFromQuery = Number(searchParams.get('slide') || 0);
        const safeIndex = Number.isNaN(slideFromQuery)
          ? 0
          : Math.max(0, Math.min(slideFromQuery, foundPresentation.slides.length - 1));

        setCurrentSlideIndex(safeIndex);
      } catch {
        navigate('/dashboard');
      }
    };

    void loadPresentation();
  }, [presentationId, searchParams, token, navigate]);

  const slides = useMemo(() => {
    if (!presentation?.slides?.length) return [{ elements: [], background: null }];
    return presentation.slides;
  }, [presentation]);

  const currentSlide = slides[currentSlideIndex];

  const currentBackground =
    presentation && currentSlide
      ? getResolvedBackground(currentSlide, presentation)
      : DEFAULT_BACKGROUND;

  const changeSlideWithTransition = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= slides.length) return;
    if (nextIndex === currentSlideIndex) return;
    if (isTransitioning) return;

    setIsTransitioning(true);
    setTransitionStage('fadeOut');

    window.setTimeout(() => {
      setCurrentSlideIndex(nextIndex);
      setTransitionStage('fadeIn');

      window.setTimeout(() => {
        setTransitionStage('idle');
        setIsTransitioning(false);
      }, 250);
    }, 250);
  };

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
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        changeSlideWithTransition(currentSlideIndex - 1);
      }

      if (event.key === 'ArrowRight') {
        changeSlideWithTransition(currentSlideIndex + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSlideIndex, slides.length, isTransitioning]);

  if (!presentation || !currentSlide) {
    return null;
  }

  return (
    <div className={styles.fullscreenStage}>
      <button
        className={`${styles.fullscreenArrow} ${styles.fullscreenLeftArrow} ${
          currentSlideIndex === 0 ? styles.fullscreenArrowDisabled : ''
        }`}
        onClick={() => changeSlideWithTransition(currentSlideIndex - 1)}
        disabled={currentSlideIndex === 0 || isTransitioning}   
        aria-label="Previous slide"
      >
        <LeftOutlined />
      </button>

      <div
        className={`${styles.fullscreenSlide} ${
          transitionStage === 'fadeOut'
            ? styles.fadeOut
            : transitionStage === 'fadeIn'
              ? styles.fadeIn
              : ''
        }`}
        style={getBackgroundStyle(currentBackground)}
      >
        {currentSlide.elements
          .slice()
          .sort((a, b) => a.layer - b.layer)
          .map((element) => {
            if (element.type === 'text') {
              return (
                <div
                  key={element.id}
                  className={`${styles.textElement} ${styles.textElementFullscreen}`}
                  style={{
                    left: `${element.x}%`,
                    top: `${element.y}%`,
                    width: `${element.width}%`,
                    height: `${element.height}%`,
                    zIndex: element.layer,
                    color: element.color,
                    fontFamily: element.fontFamily,
                    fontSize: `${element.fontSize}em`,
                  }}
                >
                  {element.text}
                </div>
              );
            }

            if (element.type === 'image') {
              return (
                <div
                  key={element.id}
                  className={`${styles.imageElement} ${styles.imageElementFullscreen}`}
                  style={{
                    left: `${element.x}%`,
                    top: `${element.y}%`,
                    width: `${element.width}%`,
                    height: `${element.height}%`,
                    zIndex: element.layer,
                  }}
                >
                  <img
                    src={element.src}
                    alt={element.alt}
                    className={styles.imageContent}
                  />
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
                  className={`${styles.videoElement} ${styles.videoElementFullscreen}`}
                  style={{
                    left: `${element.x}%`,
                    top: `${element.y}%`,
                    width: `${element.width}%`,
                    height: `${element.height}%`,
                    zIndex: element.layer,
                  }}
                >
                  <iframe
                    src={finalUrl}
                    title={`video-${element.id}`}
                    className={styles.videoFrame}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              );
            }

            return (
              <div
                key={element.id}
                className={`${styles.codeElement} ${styles.codeElementFullscreen}`}
                style={{
                  left: `${element.x}%`,
                  top: `${element.y}%`,
                  width: `${element.width}%`,
                  height: `${element.height}%`,
                  zIndex: element.layer,
                  overflow: 'auto',
                  padding: '8px',
                  fontSize: `${element.fontSize}em`,
                  fontFamily: 'monospace',
                  whiteSpace: 'pre',
                  boxSizing: 'border-box',
                }}
              >
                {element.code}
              </div>
            );
          })}

        <div className={styles.fullscreenSlideNumber}>
          {currentSlideIndex + 1}
        </div>
      </div>

      <button
        className={`${styles.fullscreenArrow} ${styles.fullscreenRightArrow} ${
          currentSlideIndex === slides.length - 1 ? styles.fullscreenArrowDisabled : ''
        }`}
        onClick={() => changeSlideWithTransition(currentSlideIndex + 1)}
        disabled={currentSlideIndex === slides.length - 1 || isTransitioning}
        aria-label="Next slide"
      >
        <RightOutlined />
      </button>
    </div>
  );
};

export default Presentation;
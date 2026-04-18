import React, { useEffect, useRef, useState } from 'react';
import { Button, Modal, Spin, Form, Input, Upload } from 'antd';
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
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { get, put } from '../utils/helpers';
import ErrorPopup from '../utils/ErrorPopup';
import styles from './edit.module.css';

type Slide = Record<string, unknown>;

type Presentation = {
  id: number | string;
  name: string;
  description?: string;
  thumbnail?: string;
  slides: Slide[];
};

type StoreResponse = {
  store?: {
    presentations?: Presentation[];
  };
};

type TitleFormValues = {
  title: string;
};

type SlideCanvasProps = {
  title: string;
  description?: string;
  slideNumber: number;
  variant: 'main' | 'thumb' | 'fullscreen';
};

const SlideCanvas: React.FC<SlideCanvasProps> = ({
  title,
  description,
  slideNumber,
  variant,
}) => {
  if (variant === 'thumb') {
    return (
      <div className={styles.thumbCanvasInner}>
        <div className={styles.thumbCanvasTitle}>{title}</div>
        <div className={styles.thumbCanvasDescription}>
          {description || 'Empty slide'}
        </div>
        <div className={styles.thumbCanvasNumber}>{slideNumber}</div>
      </div>
    );
  }

  if (variant === 'fullscreen') {
    return (
      <>
        <div className={styles.fullscreenSlideContent}>
          <h2 className={styles.fullscreenSlideTitle}>{title}</h2>
          <p className={styles.fullscreenSlideDescription}>
            {description || 'Empty slide'}
          </p>
        </div>
        <div className={styles.fullscreenSlideNumber}>{slideNumber}</div>
      </>
    );
  }

  return (
    <>
      <div className={styles.slideContent}>
        <h2 className={styles.slideTitle}>{title}</h2>
        <p className={styles.slideDescription}>{description || 'Empty slide'}</p>
      </div>
      <div className={styles.slideNumber}>{slideNumber}</div>
    </>
  );
};

const Edit: React.FC = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams();

  const [loading, setLoading] = useState(true);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [previewSlideIndex, setPreviewSlideIndex] = useState(0);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false);
  const [createSlideModalOpen, setCreateSlideModalOpen] = useState(false);
  const [deleteSlideModalOpen, setDeleteSlideModalOpen] = useState(false);
  const [fullscreenPreviewOpen, setFullscreenPreviewOpen] = useState(false);

  const [newThumbnail, setNewThumbnail] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingThumbnail, setSavingThumbnail] = useState(false);
  const [addingSlide, setAddingSlide] = useState(false);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [titleForm] = Form.useForm<TitleFormValues>();

  const fullscreenRef = useRef<HTMLDivElement | null>(null);
  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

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

      const slides = foundPresentation.slides?.length ? foundPresentation.slides : [{}];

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
    void loadPresentation(0);
  }, [presentationId]);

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

        const existingSlides = item.slides?.length ? item.slides : [{}];
        const updatedSlides = [...existingSlides, {}];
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

    const slides = presentation.slides?.length ? presentation.slides : [{}];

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

        const existingSlides = item.slides?.length ? item.slides : [{}];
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

  const goToPreviousSlide = () => {
    setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
  };

  const goToNextSlide = (slidesLength: number) => {
    setCurrentSlideIndex((prev) => Math.min(prev + 1, slidesLength - 1));
  };

  const goToPreviousPreviewSlide = () => {
    setPreviewSlideIndex((prev) => Math.max(prev - 1, 0));
  };

  const goToNextPreviewSlide = (slidesLength: number) => {
    setPreviewSlideIndex((prev) => Math.min(prev + 1, slidesLength - 1));
  };

  const openPreview = () => {
    setPreviewSlideIndex(currentSlideIndex);
    setFullscreenPreviewOpen(true);
  };

  const closePreview = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setFullscreenPreviewOpen(false);
      }
    } else {
      setFullscreenPreviewOpen(false);
    }
  };

  useEffect(() => {
    if (!fullscreenPreviewOpen) return;

    const enterFullscreen = async () => {
      if (fullscreenRef.current && !document.fullscreenElement) {
        try {
          await fullscreenRef.current.requestFullscreen();
        } catch {
          return;
        }
      }
    };

    void enterFullscreen();

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenPreviewOpen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [fullscreenPreviewOpen]);

  useEffect(() => {
    if (!presentation) return;

    const slidesLength = presentation.slides?.length || 1;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (fullscreenPreviewOpen) {
        if (event.key === 'ArrowLeft' && previewSlideIndex > 0) {
          setPreviewSlideIndex((prev) => Math.max(prev - 1, 0));
        }

        if (event.key === 'ArrowRight' && previewSlideIndex < slidesLength - 1) {
          setPreviewSlideIndex((prev) => Math.min(prev + 1, slidesLength - 1));
        }

        if (event.key === 'Escape') {
          void closePreview();
        }

        return;
      }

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
  }, [presentation, currentSlideIndex, fullscreenPreviewOpen, previewSlideIndex]);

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

  const slides = presentation.slides?.length ? presentation.slides : [{}];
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

          <div className={styles.workspace}>
            <div className={styles.sidebar}>
              <div className={styles.sidebarInner}>
                {slides.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`${styles.thumbnailItem} ${
                      index === currentSlideIndex ? styles.thumbnailItemActive : ''
                    }`}
                    onClick={() => setCurrentSlideIndex(index)}
                  >
                    <div className={styles.thumbnailCanvas}>
                      <SlideCanvas
                        title={presentation.name}
                        description={presentation.description}
                        slideNumber={index + 1}
                        variant="thumb"
                      />
                    </div>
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
                <div className={styles.slide}>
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
                    title={presentation.name}
                    description={presentation.description}
                    slideNumber={currentSlideNumber}
                    variant="main"
                  />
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

        <ErrorPopup
          open={errorOpen}
          message={errorMessage}
          onClose={() => setErrorOpen(false)}
        />
      </div>

      {fullscreenPreviewOpen ? (
        <div ref={fullscreenRef} className={styles.fullscreenStage}>
          <button
            type="button"
            className={styles.fullscreenClose}
            onClick={() => void closePreview()}
            aria-label="Close preview"
          >
            <CloseOutlined />
          </button>

          <div className={styles.fullscreenSlide}>
            {slideCount >= 2 ? (
              <>
                <button
                  type="button"
                  className={`${styles.fullscreenArrow} ${styles.fullscreenLeftArrow} ${
                    isFirstPreviewSlide ? styles.fullscreenArrowDisabled : ''
                  }`}
                  onClick={goToPreviousPreviewSlide}
                  disabled={isFirstPreviewSlide}
                  aria-label="Previous preview slide"
                >
                  <LeftOutlined />
                </button>

                <button
                  type="button"
                  className={`${styles.fullscreenArrow} ${styles.fullscreenRightArrow} ${
                    isLastPreviewSlide ? styles.fullscreenArrowDisabled : ''
                  }`}
                  onClick={() => goToNextPreviewSlide(slideCount)}
                  disabled={isLastPreviewSlide}
                  aria-label="Next preview slide"
                >
                  <RightOutlined />
                </button>
              </>
            ) : null}

            <SlideCanvas
              title={presentation.name}
              description={presentation.description}
              slideNumber={previewSlideIndex + 1}
              variant="fullscreen"
            />
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Edit;
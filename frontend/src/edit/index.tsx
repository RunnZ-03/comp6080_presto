import React, { useEffect, useState } from 'react';
import { Button, Modal, Spin, Form, Input, Upload } from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  EditOutlined,
  PictureOutlined,
  PlusOutlined,
  LeftOutlined,
  RightOutlined,
  DeleteOutlined,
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

const Edit: React.FC = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams();

  const [loading, setLoading] = useState(true);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false);
  const [createSlideModalOpen, setCreateSlideModalOpen] = useState(false);
  const [deleteSlideModalOpen, setDeleteSlideModalOpen] = useState(false);
  const [newThumbnail, setNewThumbnail] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingThumbnail, setSavingThumbnail] = useState(false);
  const [addingSlide, setAddingSlide] = useState(false);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [titleForm] = Form.useForm<TitleFormValues>();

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

      const slides = foundPresentation.slides?.length
        ? foundPresentation.slides
        : [{}];

      const normalisedPresentation = {
        ...foundPresentation,
        slides,
      };

      setPresentation(normalisedPresentation);

      if (typeof preferredIndex === 'number') {
        setCurrentSlideIndex(clampIndex(preferredIndex, slides.length));
      } else {
        setCurrentSlideIndex((prev) => clampIndex(prev, slides.length));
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

  
      <ErrorPopup
        open={errorOpen}
        message={errorMessage}
        onClose={() => setErrorOpen(false)}
      />
    </div>
  );
};

export default Edit;
import React, { useEffect, useState } from 'react';
import { Button, Modal, Spin, Form, Input, Upload } from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import { EditOutlined, PictureOutlined } from '@ant-design/icons';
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
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false);
  const [newThumbnail, setNewThumbnail] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingThumbnail, setSavingThumbnail] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [titleForm] = Form.useForm<TitleFormValues>();

  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

  const loadPresentation = async () => {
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

      setPresentation(foundPresentation);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load presentation';
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPresentation();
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
      await loadPresentation();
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
      await loadPresentation();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update thumbnail';
      showError(message);
    } finally {
      setSavingThumbnail(false);
    }
  };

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

  const slideCount = presentation.slides?.length || 1;
  const firstSlideNumber = 1;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.logoWrap}>
          <div className={styles.logoBox}>P</div>
          <div className={styles.logoText}>Presto</div>
        </div>

        <div className={styles.actions}>

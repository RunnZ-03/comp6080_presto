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

type Presentation = {
  id: number | string;
  name: string;
  description?: string;
  thumbnail?: string;
  defaultBackground?: BackgroundConfig;
  slides: SlideData[];
};

type StoreResponse = {
  store?: {
    presentations?: Presentation[];
  };
};

const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'solid',
  solidColor: '#ffffff',
};

const getResolvedBackground = (
  slide: SlideData,
  presentation: Presentation

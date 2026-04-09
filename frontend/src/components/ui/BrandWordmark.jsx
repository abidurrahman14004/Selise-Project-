import React from 'react';
import { APP_NAME } from '../../lib/brand';

export default function BrandWordmark({ as: Tag = 'span', className = '', light = false }) {
  const classes = ['brand-wordmark', light ? 'brand-wordmark--light' : '', className].filter(Boolean).join(' ');
  return <Tag className={classes}>{APP_NAME}</Tag>;
}

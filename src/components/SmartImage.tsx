import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../utils/mediaStore';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallback,
  loading = 'lazy',
  fetchPriority,
}: SmartImageProps) {
  const [resolved, setResolved] = useState<string>(() =>
    src && !src.startsWith('idb://') ? src : ''
  );

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    if (!src) {
      setResolved(fallback || '');
      return;
    }

    if (!src.startsWith('idb://')) {
      setResolved(src);
      return;
    }

    resolveMediaUrl(src).then((url) => {
      if (!active) {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      objectUrl = url;
      setResolved(url || fallback || '');
    });

    return () => {
      active = false;
      if (objectUrl && objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src, fallback]);

  if (!resolved) {
    return null;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      className={className}
      onError={(e) => {
        if (fallback && e.currentTarget.src !== fallback) {
          e.currentTarget.src = fallback;
        }
      }}
    />
  );
}

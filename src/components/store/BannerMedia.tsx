import type {BannerMediaType} from '@/lib/storeTypes';
import {ResilientImage} from './ResilientImage';

interface BannerMediaProps {
  mediaType?: BannerMediaType | undefined;
  imageUrl: string;
  videoUrl?: string | undefined;
  alt: string;
  className?: string;
}

export function BannerMedia({
  mediaType = 'image',
  imageUrl,
  videoUrl,
  alt,
  className = '',
}: BannerMediaProps) {
  if (mediaType === 'video' && videoUrl && videoUrl.trim()) {
    return (
      <video
        src={videoUrl}
        poster={imageUrl || undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={alt}
        className={className}
      />
    );
  }
  return <ResilientImage src={imageUrl} alt={alt} className={className} />;
}

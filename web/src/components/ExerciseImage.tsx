import { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import type { AppSettings, Exercise } from '../types';
import {
  fetchPrivatePhoto,
  getCachedPrivatePhotoSync,
  isCloudConfigured,
} from '../services/api';

interface ExerciseImageProps {
  exercise: Exercise;
  settings: AppSettings;
  className?: string;
}

export function ExerciseImage({ exercise, settings, className = '' }: ExerciseImageProps) {
  const cachedSrc = exercise.photo_file_id ? getCachedPrivatePhotoSync(exercise.photo_file_id) : '';
  const [src, setSrc] = useState<string>(cachedSrc || exercise.photo_url || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const memCached = exercise.photo_file_id
      ? getCachedPrivatePhotoSync(exercise.photo_file_id)
      : '';
    setSrc(memCached || exercise.photo_url || '');

    const shouldUseProxy =
      isCloudConfigured(settings) &&
      Boolean(exercise.photo_file_id) &&
      (settings.usePrivatePhotoProxy || !exercise.photo_url);

    if (shouldUseProxy && !memCached) {
      let cancelled = false;
      fetchPrivatePhoto(settings, exercise.photo_file_id)
        .then((dataUrl) => {
          if (!cancelled) setSrc(dataUrl);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [exercise.photo_url, exercise.photo_file_id, settings]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-app-subtle text-app-muted ${className}`}
      >
        <Dumbbell className="h-7 w-7 opacity-50" strokeWidth={1.75} />
        <span className="mt-1.5 text-xs">尚未拍器材照</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={exercise.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

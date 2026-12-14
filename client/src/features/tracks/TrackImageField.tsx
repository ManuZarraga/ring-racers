import { trackImageLimit, type EmblematicTrackInput } from '@ring-racers/shared';
import { useRef, useState } from 'react';
import form from '../competition/Competition.module.scss';
import { CircuitImage } from './CircuitCards';
import styles from './EmblematicAdmin.module.scss';

type ImageInput = NonNullable<EmblematicTrackInput['image']>;

export function TrackImageField({
  current,
  onChange,
}: {
  current: string | null;
  onChange: (image?: ImageInput) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);

  function pick(file?: File) {
    if (!file) return;
    const version = ++selection.current;
    setError('');
    setPreview(null);
    setName('');
    onChange();
    if (!/\.(png|jpe?g|webp)$/i.test(file.name) || !file.size || file.size > trackImageLimit) {
      setError('Seleccioná una imagen PNG, JPEG o WebP de hasta 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (version !== selection.current || typeof reader.result !== 'string') return;
      const data = reader.result;
      const image = new Image();
      image.onload = () => {
        if (version !== selection.current) return;
        setName(file.name);
        setPreview(data);
        onChange({ filename: file.name, base64: data.slice(data.indexOf(',') + 1) });
      };
      image.onerror = () => {
        if (version === selection.current) setError('La imagen no se puede abrir.');
      };
      image.src = data;
    };
    reader.onerror = () => {
      if (version === selection.current) setError('No se pudo leer la imagen.');
    };
    reader.readAsDataURL(file);
  }

  return (
    <div
      className={styles.upload}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        pick(event.dataTransfer.files[0]);
      }}
    >
      <CircuitImage src={preview ?? current} />
      <label className={form.field}>
        Imagen representativa
        <input
          ref={input}
          type="file"
          accept=".png,.jpg,.jpeg,.webp"
          onChange={(event) => pick(event.target.files?.[0])}
        />
      </label>
      <small className={form.muted}>
        {name || 'Arrastrá una imagen aquí o seleccioná un archivo de hasta 10 MB.'}
      </small>
      {preview && (
        <button
          type="button"
          className={form.button}
          onClick={() => {
            ++selection.current;
            setPreview(null);
            setName('');
            onChange();
            if (input.current) input.current.value = '';
          }}
        >
          Quitar selección
        </button>
      )}
      {error && (
        <p role="alert" className={form.notice}>
          {error}
        </p>
      )}
    </div>
  );
}

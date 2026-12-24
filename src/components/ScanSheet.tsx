import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { CameraIcon, CloseIcon } from './Icons';

interface Props {
  onBarcode: (code: string) => void;
  /** A photo with no readable barcode; the app identifies the product online. */
  onPhoto: (file: File) => void;
  onClose: () => void;
}

type State = { kind: 'starting' } | { kind: 'scanning' } | { kind: 'no-live'; reason: string } | { kind: 'reading' };

function makeReader() {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
  ]);
  return new BrowserMultiFormatReader(hints);
}

export function ScanSheet({ onBarcode, onPhoto, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [state, setState] = useState<State>({ kind: 'starting' });

  const stopLive = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setState({ kind: 'no-live', reason: 'Live scanning needs a secure (https) connection. You can still take a photo.' });
      return;
    }
    makeReader()
      .decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, videoRef.current!, (result, _err, controls) => {
        if (result) {
          controls.stop();
          navigator.vibrate?.(40);
          onBarcode(result.getText());
        }
      })
      .then((controls) => {
        if (cancelled) controls.stop();
        else {
          controlsRef.current = controls;
          setState({ kind: 'scanning' });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'no-live', reason: 'The camera is off for this site. Allow camera access in Safari, or take a photo.' });
      });
    return () => {
      cancelled = true;
      stopLive();
    };
  }, []);

  async function handlePhoto(file: File) {
    stopLive();
    setState({ kind: 'reading' });
    const url = URL.createObjectURL(file);
    try {
      const result = await makeReader().decodeFromImageUrl(url);
      onBarcode(result.getText());
    } catch {
      onPhoto(file); // no barcode in the photo
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const live = state.kind === 'starting' || state.kind === 'scanning';

  return (
    <div className="scan" role="dialog" aria-modal="true" aria-label="Scan a product">
      <div className="scan-top">
        <button type="button" className="icon-btn on-dark" onClick={onClose} aria-label="Close scanner">
          <CloseIcon />
        </button>
      </div>

      <div className="scan-stage">
        <video ref={videoRef} className={live ? 'scan-video' : 'scan-video hidden'} playsInline muted />
        {live && <div className="scan-frame" aria-hidden="true" />}
        {state.kind === 'no-live' && <p className="scan-msg">{state.reason}</p>}
        {state.kind === 'reading' && <p className="scan-msg">Looking for a barcode…</p>}
      </div>

      <div className="scan-bottom">
        <p className="scan-hint">{live ? 'Point at the barcode' : ' '}</p>
        <button type="button" className="btn btn-light" onClick={() => fileRef.current?.click()}>
          <CameraIcon /> Take a photo of the product
        </button>
        <p className="scan-sub">No barcode? A photo of the front or the ingredient list works too.</p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handlePhoto(f);
          }}
        />
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import type { Product } from '../types';
import { matchPhotoText } from '../lib/search';
import { CameraIcon, CloseIcon } from './Icons';

interface Props {
  products: Product[];
  onBarcode: (code: string) => void;
  onPick: (id: string) => void;
  onClose: () => void;
}

type State =
  | { kind: 'starting' }
  | { kind: 'scanning' }
  | { kind: 'no-live'; reason: string }
  | { kind: 'reading'; step: string }
  | { kind: 'results'; matches: Product[]; text: string };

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

export function ScanSheet({ products, onBarcode, onPick, onClose }: Props) {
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

  async function onPhoto(file: File) {
    stopLive();
    const url = URL.createObjectURL(file);
    try {
      setState({ kind: 'reading', step: 'Looking for a barcode' });
      try {
        const result = await makeReader().decodeFromImageUrl(url);
        onBarcode(result.getText());
        return;
      } catch {
        /* no barcode in the photo, so read the label text */
      }
      setState({ kind: 'reading', step: 'Reading the label' });
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      const { data } = await worker.recognize(file);
      await worker.terminate();
      setState({ kind: 'results', matches: matchPhotoText(data.text, products), text: data.text.trim() });
    } catch (e) {
      setState({ kind: 'results', matches: [], text: `Couldn't read the photo: ${(e as Error).message}` });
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
        {state.kind === 'reading' && <p className="scan-msg">{state.step}…</p>}
        {state.kind === 'results' && (
          <div className="scan-results">
            {state.matches.length > 0 ? (
              <>
                <h2>Is it one of these?</h2>
                <ul>
                  {state.matches.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => onPick(p.id)}>
                        <span className="row-brand">{p.brand}</span>
                        <span className="row-name">{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h2>No match in your products</h2>
                <p>Try a photo of the barcode, or search by the product name.</p>
                {state.text && <p className="scan-ocr">Read from the photo: “{state.text.slice(0, 160)}”</p>}
              </>
            )}
          </div>
        )}
      </div>

      <div className="scan-bottom">
        <p className="scan-hint">{live ? 'Point at the barcode' : ' '}</p>
        <button type="button" className="btn btn-light" onClick={() => fileRef.current?.click()}>
          <CameraIcon /> Take a photo of the product
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onPhoto(f);
          }}
        />
      </div>
    </div>
  );
}

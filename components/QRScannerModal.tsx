import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, AlertCircle, Upload, Image as ImageIcon, Loader2 } from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (scannedText: string) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
}) => {
  const [activeMode, setActiveMode] = useState<'camera' | 'file'>('camera');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isProcessingFile, setIsProcessingFile] = useState<boolean>(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Setup camera scanner when modal opens and mode is 'camera'
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const scannerId = 'scansafe-qr-reader';

    const startScanner = async () => {
      if (activeMode !== 'camera') return;

      try {
        setIsInitializing(true);
        setErrorMessage(null);

        // Ensure DOM container exists
        await new Promise((r) => setTimeout(r, 150));

        if (!document.getElementById(scannerId)) return;

        const html5QrCode = new Html5Qrcode(scannerId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            if (isMounted) {
              onScanSuccess(decodedText);
              stopScanner();
              onClose();
            }
          },
          () => {
            // Frame parse error, normal during video feed scanning
          }
        );

        if (isMounted) {
          setIsInitializing(false);
        }
      } catch (err: any) {
        console.error('Camera initialization error:', err);
        if (isMounted) {
          setIsInitializing(false);
          setErrorMessage(
            err.message ||
              'Unable to access camera. Please allow camera permissions or upload a QR image from your file explorer.'
          );
        }
      }
    };

    if (activeMode === 'camera') {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      isMounted = false;
      stopScanner();
    };
  }, [isOpen, activeMode]);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (e) {
        console.warn('Error clearing scanner:', e);
      }
      scannerRef.current = null;
    }
  };

  const handleModeSwitch = (mode: 'camera' | 'file') => {
    if (mode === activeMode) return;
    setErrorMessage(null);
    setSelectedFileName(null);
    if (activeMode === 'camera') {
      stopScanner();
    }
    setActiveMode(mode);
  };

  const processImageFile = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (PNG, JPG, JPEG, WEBP, etc.).');
      return;
    }

    setSelectedFileName(file.name);
    setErrorMessage(null);
    setIsProcessingFile(true);

    try {
      // Create hidden/temporary Html5Qrcode instance for decoding
      const tempScanner = new Html5Qrcode('scansafe-file-decoder');
      const decodedText = await tempScanner.scanFile(file, true);
      tempScanner.clear();

      if (decodedText) {
        onScanSuccess(decodedText);
        await stopScanner();
        onClose();
      } else {
        setErrorMessage('No readable QR code found in this image. Please try another image.');
      }
    } catch (err: any) {
      console.warn('QR scan from file failed:', err);
      setErrorMessage(
        'Could not decode a valid QR code from this image. Please ensure the QR code is clearly visible, well-lit, and in focus.'
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '500px', textAlign: 'center' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.15rem' }}>
            <Camera size={20} color="var(--primary-brand, #84CC16)" />
            Scan or Upload QR Code
          </h3>
          <button
            onClick={() => {
              stopScanner();
              onClose();
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher: Camera vs File Upload */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-input)',
          borderRadius: '10px',
          padding: '4px',
          marginBottom: '1.25rem',
          border: '1px solid var(--border-input)',
          gap: '4px',
        }}>
          <button
            type="button"
            onClick={() => handleModeSwitch('camera')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeMode === 'camera' ? 'var(--primary-brand)' : 'transparent',
              color: activeMode === 'camera' ? 'var(--primary-text)' : 'var(--text-muted)',
              boxShadow: activeMode === 'camera' ? '0 2px 8px var(--brand-glow)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <Camera size={16} />
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('file')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeMode === 'file' ? 'var(--primary-brand)' : 'transparent',
              color: activeMode === 'file' ? 'var(--primary-text)' : 'var(--text-muted)',
              boxShadow: activeMode === 'file' ? '0 2px 8px var(--brand-glow)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <Upload size={16} />
            Upload File
          </button>
        </div>

        {errorMessage && (
          <div className="alert-box alert-error" style={{ textAlign: 'left', marginBottom: '1rem' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.88rem' }}>{errorMessage}</div>
          </div>
        )}

        {/* MODE 1: Camera Scanner */}
        {activeMode === 'camera' && (
          <div>
            {isInitializing && !errorMessage && (
              <div style={{ padding: '1.5rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <Loader2 size={24} className="spin" style={{ margin: '0 auto 0.5rem', display: 'block' }} />
                Accessing camera and preparing video feed...
              </div>
            )}

            <div
              id="scansafe-qr-reader"
              style={{
                width: '100%',
                minHeight: '260px',
                backgroundColor: '#000000',
                borderRadius: '10px',
                overflow: 'hidden',
                marginBottom: '1rem',
              }}
            />

            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Position the QR code inside the viewfinder box to auto-scan.
            </p>
          </div>
        )}

        {/* MODE 2: File Explorer Upload */}
        {activeMode === 'file' && (
          <div>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileInputChange}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${dragOver ? 'var(--primary-brand)' : 'var(--border-input)'}`,
                borderRadius: '14px',
                padding: '2.5rem 1.5rem',
                backgroundColor: dragOver ? 'var(--green-bg)' : 'var(--bg-input)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                backgroundColor: 'var(--green-bg)',
                border: '1px solid var(--green-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-brand)',
              }}>
                {isProcessingFile ? (
                  <Loader2 size={28} className="spin" />
                ) : (
                  <ImageIcon size={28} />
                )}
              </div>

              {isProcessingFile ? (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                    Reading QR Code from image...
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {selectedFileName}
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                    Click to browse files or drag & drop image
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Supports PNG, JPG, JPEG, WEBP, SVG
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingFile}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.85rem 1.25rem',
              }}
            >
              <Upload size={18} />
              Browse Image from File Explorer
            </button>
          </div>
        )}

        {/* Hidden container used by Html5Qrcode to parse files */}
        <div id="scansafe-file-decoder" style={{ display: 'none' }} />
      </div>
    </div>
  );
};

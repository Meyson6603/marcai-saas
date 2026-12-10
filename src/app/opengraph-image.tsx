import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #09090b 0%, #052e16 55%, #064e3b 100%)',
          color: '#f4f4f5',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 20,
              background: 'linear-gradient(135deg, #34d399, #10b981)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 42,
              fontWeight: 800,
              color: '#052e16',
            }}
          >
            M
          </div>
          <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: '-0.02em' }}>Marcaí</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.12, maxWidth: 960 }}>
            Agendamento online e recebimento via Pix direto no seu banco.
          </div>
          <div style={{ fontSize: 28, color: '#a7f3d0' }}>
            Site exclusivo para barbearias, salões de beleza, estúdios e clínicas.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 28, fontSize: 22, color: '#34d399', fontWeight: 700 }}>
          <span>• Pix e QR Code</span>
          <span>• Sinal 50% ou 100%</span>
          <span>• Painel Completo</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
